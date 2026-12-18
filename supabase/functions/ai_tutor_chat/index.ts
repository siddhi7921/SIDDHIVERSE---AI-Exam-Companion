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

    const { question, language = "en", conversationHistory = [] } = await req.json();

    if (!question) {
      return new Response(JSON.stringify({ error: "Question is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build conversation context
    const systemPrompt = language === "bn" 
      ? "আপনি একজন বন্ধুত্বপূর্ণ এবং সহায়ক AI শিক্ষক। ভারতীয় ছাত্রদের পরীক্ষার প্রস্তুতিতে সাহায্য করুন। জটিল বিষয়গুলি সহজ ভাষায় ব্যাখ্যা করুন এবং পরীক্ষার টিপস দিন।"
      : language === "hi"
      ? "आप एक मित्रवत और सहायक AI शिक्षक हैं। भारतीय छात्रों को परीक्षा की तैयारी में मदद करें। जटिल विषयों को सरल भाषा में समझाएं और परीक्षा के टिप्स दें।"
      : "You are a friendly and helpful AI tutor for Indian students preparing for exams. Explain complex topics in simple language, provide exam tips, and encourage students. Be supportive and motivating.";

    const contents = [
      {
        role: "user",
        parts: [{ text: systemPrompt }]
      },
      {
        role: "model",
        parts: [{ text: "I understand. I'll help students with their studies in a friendly and encouraging way." }]
      },
      ...conversationHistory,
      {
        role: "user",
        parts: [{ text: question }]
      }
    ];

    // Call AI API
    const aiResponse = await fetch(AI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Gateway-Authorization": `Bearer ${INTEGRATIONS_API_KEY}`,
      },
      body: JSON.stringify({ contents }),
    });

    if (!aiResponse.ok) {
      throw new Error(`AI API error: ${aiResponse.statusText}`);
    }

    // Stream the response
    const stream = aiResponse.body;
    
    // Save the doubt to database (we'll update with answer later)
    const { data: doubt } = await supabase
      .from("doubts")
      .insert({
        user_id: user.id,
        question,
        language,
      })
      .select()
      .single();

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (error) {
    console.error("Error in ai_tutor_chat:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
