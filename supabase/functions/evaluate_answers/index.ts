import { createClient } from "jsr:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseKey);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const AI_API_URL = "https://app-978gse9qsmpt-api-VaOwP8E7dJqa.gateway.appmedo.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse";
const INTEGRATIONS_API_KEY = Deno.env.get("INTEGRATIONS_API_KEY")!;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { testId, answers } = await req.json();

    if (!testId || !answers) {
      return new Response(JSON.stringify({ error: "Test ID and answers are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get test details
    const { data: test, error: testError } = await supabase
      .from("mock_tests")
      .select("*")
      .eq("id", testId)
      .single();

    if (testError || !test) {
      return new Response(JSON.stringify({ error: "Test not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get questions
    const { data: questions, error: questionsError } = await supabase
      .from("questions")
      .select("*")
      .in("id", test.question_ids);

    if (questionsError || !questions) {
      return new Response(JSON.stringify({ error: "Questions not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Evaluate each answer
    const evaluations = [];
    let totalScore = 0;

    for (const question of questions) {
      const userAnswer = answers[question.id];
      
      if (!userAnswer) {
        evaluations.push({
          questionId: question.id,
          score: 0,
          maxScore: question.marks,
          feedback: "No answer provided",
        });
        continue;
      }

      // Use AI to evaluate the answer
      const prompt = `You are an expert exam evaluator. Evaluate the following answer and provide a score and detailed feedback.

Question: ${question.question_text}
Model Answer: ${question.answer_text}
Student Answer: ${userAnswer}
Maximum Marks: ${question.marks}

Provide your evaluation in the following JSON format:
{
  "score": <number between 0 and ${question.marks}>,
  "feedback": "Detailed feedback explaining the score, what was correct, what was missing, and suggestions for improvement"
}`;

      const aiResponse = await fetch(AI_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Gateway-Authorization": `Bearer ${INTEGRATIONS_API_KEY}`,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }]
            }
          ]
        }),
      });

      if (!aiResponse.ok) {
        throw new Error("AI evaluation failed");
      }

      // Parse streaming response
      const reader = aiResponse.body?.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");
          
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
                if (text) {
                  fullResponse += text;
                }
              } catch (e) {
                // Skip invalid JSON
              }
            }
          }
        }
      }

      // Extract JSON from response
      const jsonMatch = fullResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const evaluation = JSON.parse(jsonMatch[0]);
          evaluations.push({
            questionId: question.id,
            score: evaluation.score,
            maxScore: question.marks,
            feedback: evaluation.feedback,
          });
          totalScore += evaluation.score;
        } catch (e) {
          evaluations.push({
            questionId: question.id,
            score: 0,
            maxScore: question.marks,
            feedback: "Evaluation failed",
          });
        }
      }
    }

    const percentage = (totalScore / test.total_marks) * 100;

    // Save test attempt
    const { data: attempt, error: attemptError } = await supabase
      .from("test_attempts")
      .insert({
        test_id: testId,
        user_id: user.id,
        answers,
        score: totalScore,
        feedback: { evaluations, percentage },
      })
      .select()
      .single();

    if (attemptError) {
      throw new Error(`Failed to save attempt: ${attemptError.message}`);
    }

    // Update user's exam readiness score
    const readinessScore = Math.min(100, Math.round(percentage));
    await supabase
      .from("profiles")
      .update({ exam_readiness_score: readinessScore })
      .eq("id", user.id);

    // Check for achievements
    if (percentage >= 90) {
      await supabase.from("achievements").insert({
        user_id: user.id,
        achievement_type: "high_score",
        title: "Excellence Achieved! 🌟",
        description: `Scored ${percentage.toFixed(1)}% in ${test.title}`,
        icon: "🏆",
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        totalScore,
        maxScore: test.total_marks,
        percentage: percentage.toFixed(1),
        evaluations,
        attemptId: attempt.id,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in evaluate_answers:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
