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

    // Get user's study materials and performance
    const { data: materials } = await supabase
      .from("study_materials")
      .select("subject, chapter")
      .eq("user_id", user.id);

    const { data: attempts } = await supabase
      .from("test_attempts")
      .select("score, feedback")
      .eq("user_id", user.id)
      .order("completed_at", { ascending: false })
      .limit(5);

    const { data: profile } = await supabase
      .from("profiles")
      .select("exam_readiness_score, preferred_language")
      .eq("id", user.id)
      .single();

    // Build context for AI
    const subjects = [...new Set(materials?.map(m => m.subject).filter(Boolean))];
    const recentPerformance = attempts?.map(a => ({
      score: a.score,
      percentage: a.feedback?.percentage || 0,
    })) || [];

    const avgPerformance = recentPerformance.length > 0
      ? recentPerformance.reduce((sum, a) => sum + a.percentage, 0) / recentPerformance.length
      : 0;

    const language = profile?.preferred_language || "en";
    const languagePrompt = language === "bn"
      ? "বাংলায় উত্তর দিন।"
      : language === "hi"
      ? "हिंदी में उत्तर दें।"
      : "Respond in English.";

    const prompt = `You are an AI study planner for Indian students. Create a personalized daily study plan based on the following information:

Subjects: ${subjects.join(", ") || "General"}
Current Exam Readiness: ${profile?.exam_readiness_score || 0}%
Recent Performance: ${avgPerformance.toFixed(1)}%
Number of Study Materials: ${materials?.length || 0}

${languagePrompt}

Generate a study plan for today in the following JSON format:
{
  "topics": [
    {
      "subject": "Subject name",
      "topic": "Specific topic to study",
      "duration": "30 minutes",
      "priority": "high/medium/low",
      "reason": "Why this topic is important today"
    }
  ],
  "motivationalMessage": "An encouraging message for the student",
  "examTip": "A useful exam strategy tip"
}

Focus on:
1. Weak areas that need improvement
2. Important exam topics
3. Balanced study schedule
4. Realistic time allocation`;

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
      throw new Error("AI plan generation failed");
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
    if (!jsonMatch) {
      throw new Error("Failed to parse AI response");
    }

    const plan = JSON.parse(jsonMatch[0]);

    // Save study plan
    const today = new Date().toISOString().split("T")[0];
    const { data: savedPlan, error: saveError } = await supabase
      .from("study_plans")
      .insert({
        user_id: user.id,
        plan_date: today,
        topics: plan,
      })
      .select()
      .single();

    if (saveError) {
      throw new Error(`Failed to save plan: ${saveError.message}`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        plan: savedPlan,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in generate_study_plan:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
