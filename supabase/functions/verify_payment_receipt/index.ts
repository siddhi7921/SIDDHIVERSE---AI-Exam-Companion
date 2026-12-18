import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user } } = await supabaseClient.auth.getUser(token);

    if (!user) {
      throw new Error('Unauthorized');
    }

    const { receiptImageUrl, claimedAmount, receiptId } = await req.json();

    // Download the image from Supabase Storage
    const imageResponse = await fetch(receiptImageUrl);
    const imageBuffer = await imageResponse.arrayBuffer();
    const base64Image = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)));

    // Analyze receipt using Gemini Vision API
    const prompt = `You are a payment receipt verification assistant.

Analyze the uploaded payment receipt image and extract the following:
1. Paid amount
2. Receiver UPI number or UPI ID
3. Transaction ID / UTR number
4. Date of transaction
5. Payment status (Success / Completed / Failed)

The user claims they paid ₹${claimedAmount}.

Verification rules:
- Amount must be exactly ₹99 or ₹199
- Receiver must be 7586089492 (or matching UPI ID like 7586089492@paytm, 7586089492@ybl, etc.)
- Payment status must indicate Success or Completed
- Transaction must be real (not a payment request or pending payment)

If ALL conditions match:
Return:
{
  "status": "approved",
  "reason": "Valid payment receipt. Amount: ₹[amount], Receiver: 7586089492, Transaction ID: [id], Status: Success"
}

If ANY condition fails or data is missing:
Return:
{
  "status": "rejected",
  "reason": "Specific reason why rejected (e.g., 'Amount is ₹50, must be ₹99 or ₹199' or 'Receiver is 9876543210, must be 7586089492' or 'Payment status is Pending, must be Success')"
}

Be strict. Do not guess missing values. Only approve if ALL conditions are clearly met.

Respond ONLY with JSON in the exact format shown above.`;

    const visionResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: 'image/jpeg',
                  data: base64Image
                }
              }
            ]
          }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 1000,
          }
        })
      }
    );

    const visionResult = await visionResponse.json();
    const aiResponse = visionResult.candidates[0].content.parts[0].text;

    // Parse AI response
    let verification;
    try {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      verification = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch (e) {
      verification = {
        status: 'rejected',
        reason: 'Unable to analyze receipt image. Please upload a clear payment screenshot.'
      };
    }

    // Ensure we have valid status (only approved or rejected, no pending)
    if (!verification || !['approved', 'rejected'].includes(verification.status)) {
      verification = {
        status: 'rejected',
        reason: 'Receipt verification failed. Please upload a valid payment screenshot.'
      };
    }

    const finalStatus = verification.status;
    let statusMessage = '';

    if (finalStatus === 'approved') {
      statusMessage = `✅ Payment Verified: ${verification.reason} Your subscription is now active!`;
    } else {
      statusMessage = `❌ Invalid Receipt: ${verification.reason}`;
    }

    // Update receipt status
    await supabaseClient
      .from('payment_receipts')
      .update({
        status: finalStatus,
        admin_notes: verification.reason,
        notes: `AI Verification: ${finalStatus.toUpperCase()}. ${verification.reason}`,
        verified_at: finalStatus === 'approved' ? new Date().toISOString() : null,
      })
      .eq('id', receiptId);

    // If approved, activate subscription immediately
    if (finalStatus === 'approved') {
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 30);

      await supabaseClient
        .from('profiles')
        .update({
          subscription_status: 'active',
          subscription_start_date: new Date().toISOString(),
          subscription_end_date: endDate.toISOString(),
        })
        .eq('id', user.id);

      // Send activation notification to admin
      const { data: adminProfile } = await supabaseClient
        .from('profiles')
        .select('phone, username')
        .eq('role', 'admin')
        .single();

      const { data: userProfile } = await supabaseClient
        .from('profiles')
        .select('username')
        .eq('id', user.id)
        .single();

      const adminNotification = `✅ Auto-Approved Payment!\n\nUser: ${userProfile?.username}\nAmount: ₹${claimedAmount}\nVerification: AI Approved\nDetails: ${verification.reason}\n\nSubscription activated automatically!\n\n- SIDDHIVERSE System`;

      console.log('SMS to Admin - Auto-Approved:', {
        to: adminProfile?.phone || '7586089492',
        message: adminNotification,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        status: finalStatus,
        message: statusMessage,
        reason: verification.reason,
        autoApproved: finalStatus === 'approved',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message,
        message: '❌ Verification Failed: Unable to process receipt. Please try again.'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
