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

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user } } = await supabaseClient.auth.getUser(token);

    if (!user) {
      throw new Error('Unauthorized');
    }

    const { materialId, difficulty, questionCount } = await req.json();

    // Get study material
    const { data: material } = await supabaseClient
      .from('study_materials')
      .select('title, subject, chapter')
      .eq('id', materialId)
      .single();

    // Get questions from this material
    const { data: questions } = await supabaseClient
      .from('generated_questions')
      .select('*')
      .eq('material_id', materialId)
      .eq('difficulty', difficulty)
      .limit(questionCount);

    if (!questions || questions.length === 0) {
      throw new Error('No questions available for this material and difficulty');
    }

    // Calculate total marks
    const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);

    // Create mock test
    const { data: test, error: testError } = await supabaseClient
      .from('mock_tests')
      .insert({
        user_id: user.id,
        title: `${material?.title || 'Mock Test'} - ${difficulty}`,
        difficulty: difficulty,
        total_marks: totalMarks,
        duration_minutes: questionCount * 2, // 2 minutes per question
        question_ids: questions.map(q => q.id),
      })
      .select()
      .single();

    if (testError) throw testError;

    return new Response(
      JSON.stringify({
        success: true,
        test: test,
        questionCount: questions.length,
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
