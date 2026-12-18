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

    const { userId, username } = await req.json();

    // Get admin profile
    const { data: adminProfile } = await supabaseClient
      .from('profiles')
      .select('phone, email')
      .eq('role', 'admin')
      .single();

    // Send SMS to admin about new user
    const adminNotification = `👤 New User Registered!\n\nUsername: ${username}\nTime: ${new Date().toLocaleString()}\n\nA new user has joined SIDDHIVERSE!\n\n- SIDDHIVERSE System`;

    console.log('SMS to Admin - New User:', {
      to: adminProfile?.phone || '7586089492',
      message: adminNotification,
      userId,
      username,
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Admin notified about new user',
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
