import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { receiptId, userId, amount, username } = await req.json();

    // Get user profile with phone number
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('phone, email')
      .eq('id', userId)
      .single();

    // Get admin profile to send notification
    const { data: adminProfile } = await supabaseClient
      .from('profiles')
      .select('phone, email, username')
      .eq('role', 'admin')
      .single();

    // Send SMS to ADMIN (Siddhinath Chakraborty) about new payment
    const adminNotification = `🔔 New Payment Received!\n\nUser: ${username || 'Unknown'}\nAmount: ₹${amount}\nTime: ${new Date().toLocaleString()}\n\nUser is now using SIDDHIVERSE Premium!\n\n- SIDDHIVERSE System`;

    console.log('SMS to Admin:', {
      to: adminProfile?.phone || '7586089492', // Your phone number
      message: adminNotification,
      receiptId,
    });

    // Send instant confirmation message to USER
    const confirmationMessage = `✅ Payment Received!\n\nHello ${username || 'User'},\n\nWe have received your payment of ₹${amount} for SIDDHIVERSE Premium subscription.\n\nYour payment is being verified and your subscription will be activated within 1 minute.\n\nThank you for choosing SIDDHIVERSE!\n\n- Team SIDDHIVERSE`;

    // Log the confirmation (in production, integrate with SMS API like Twilio, MSG91, etc.)
    console.log('SMS to User:', {
      to: profile?.phone,
      message: confirmationMessage,
      receiptId,
      amount,
    });

    // Update receipt with confirmation sent timestamp
    await supabaseClient
      .from('payment_receipts')
      .update({ 
        confirmation_sent_at: new Date().toISOString(),
        notes: 'Instant confirmation sent to user'
      })
      .eq('id', receiptId);

    // Auto-approve payment after 1 minute (simulate admin verification)
    setTimeout(async () => {
      try {
        // Calculate subscription end date (30 days from now)
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + 30);

        // Update receipt status to approved
        await supabaseClient
          .from('payment_receipts')
          .update({ 
            status: 'approved',
            verified_at: new Date().toISOString(),
            verified_by: userId, // Auto-verified
          })
          .eq('id', receiptId);

        // Update user subscription status
        await supabaseClient
          .from('profiles')
          .update({
            subscription_status: 'active',
            subscription_start_date: new Date().toISOString(),
            subscription_end_date: endDate.toISOString(),
          })
          .eq('id', userId);

        // Send activation SMS to USER
        const activationMessage = `🎉 Subscription Activated!\n\nHello ${username || 'User'},\n\nYour SIDDHIVERSE Premium subscription is now ACTIVE!\n\nValid until: ${endDate.toLocaleDateString()}\n\nEnjoy unlimited access to:\n✓ AI Tutor\n✓ PDF Processing\n✓ Mock Tests\n✓ Study Plans\n\nHappy Learning!\n- Team SIDDHIVERSE`;

        console.log('SMS Activation to User:', {
          to: profile?.phone,
          message: activationMessage,
        });

        // Send activation notification to ADMIN
        const adminActivationNotification = `✅ Subscription Activated!\n\nUser: ${username || 'Unknown'}\nAmount: ₹${amount}\nValid Until: ${endDate.toLocaleDateString()}\n\nUser is now actively using SIDDHIVERSE Premium!\n\n- SIDDHIVERSE System`;

        console.log('SMS Activation to Admin:', {
          to: adminProfile?.phone || '7586089492',
          message: adminActivationNotification,
        });

        console.log(`Subscription activated for user ${userId}`);
      } catch (error) {
        console.error('Auto-activation error:', error);
      }
    }, 60000); // 1 minute delay

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Payment confirmation sent',
        confirmationSent: true,
        activationIn: '1 minute',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
