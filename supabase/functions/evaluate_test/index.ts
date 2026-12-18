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

    const { testId, answers } = await req.json();

    // Get test details
    const { data: test } = await supabaseClient
      .from('mock_tests')
      .select('*')
      .eq('id', testId)
      .single();

    if (!test) throw new Error('Test not found');

    // Get questions
    const { data: questions } = await supabaseClient
      .from('generated_questions')
      .select('*')
      .in('id', test.question_ids);

    if (!questions) throw new Error('Questions not found');

    // Evaluate each answer using AI
    const evaluations = [];
    let totalScore = 0;

    for (const question of questions) {
      const userAnswer = answers[question.id] || '';
      
      // Call Gemini API for evaluation
      const prompt = `You are an exam evaluator. Evaluate the following answer:

Question: ${question.question_text}
Expected Answer: ${question.answer_text}
Student's Answer: ${userAnswer}
Maximum Marks: ${question.marks}

Provide:
1. Score (0 to ${question.marks})
2. Brief feedback (2-3 sentences) on what was correct, what was missing, and how to improve

Format your response as JSON:
{
  "score": <number>,
  "feedback": "<string>"
}`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [{ text: prompt }]
            }],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 500,
            }
          })
        }
      );

      const result = await response.json();
      const aiResponse = result.candidates[0].content.parts[0].text;
      
      // Parse AI response
      let evaluation;
      try {
        const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
        evaluation = jsonMatch ? JSON.parse(jsonMatch[0]) : { score: 0, feedback: 'Unable to evaluate' };
      } catch (e) {
        evaluation = { score: 0, feedback: 'Evaluation error' };
      }

      const score = Math.min(Math.max(0, evaluation.score), question.marks);
      totalScore += score;

      evaluations.push({
        questionId: question.id,
        score: score,
        maxScore: question.marks,
        feedback: evaluation.feedback,
      });
    }

    const percentage = (totalScore / test.total_marks) * 100;

    // Save test attempt
    const { data: attempt, error: attemptError } = await supabaseClient
      .from('test_attempts')
      .insert({
        test_id: testId,
        user_id: user.id,
        answers: answers,
        score: totalScore,
        feedback: {
          evaluations: evaluations,
          percentage: percentage,
        },
        completed_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (attemptError) throw attemptError;

    // Update user's exam readiness score
    const newReadiness = Math.min(100, Math.max(0, percentage));
    await supabaseClient
      .from('profiles')
      .update({ exam_readiness_score: newReadiness })
      .eq('id', user.id);

    return new Response(
      JSON.stringify({
        success: true,
        attemptId: attempt.id,
        score: totalScore,
        totalMarks: test.total_marks,
        percentage: percentage,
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
