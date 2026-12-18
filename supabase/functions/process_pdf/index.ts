import { createClient } from "jsr:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseKey);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const OCR_API_URL = "https://app-978gse9qsmpt-api-W9z3M6eONl3L.gateway.appmedo.com/parse/image";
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

    const { materialId, fileUrl } = await req.json();

    if (!materialId || !fileUrl) {
      return new Response(JSON.stringify({ error: "Material ID and file URL are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get material details
    const { data: material, error: materialError } = await supabase
      .from("study_materials")
      .select("*")
      .eq("id", materialId)
      .single();

    if (materialError || !material) {
      return new Response(JSON.stringify({ error: "Material not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Extract text using OCR API
    const formData = new FormData();
    formData.append("url", fileUrl);
    formData.append("language", "eng");
    formData.append("isTable", "true");

    const ocrResponse = await fetch(OCR_API_URL, {
      method: "POST",
      headers: {
        "X-Gateway-Authorization": `Bearer ${INTEGRATIONS_API_KEY}`,
      },
      body: formData,
    });

    if (!ocrResponse.ok) {
      throw new Error("OCR processing failed");
    }

    const ocrData = await ocrResponse.json();
    const extractedText = ocrData.ParsedResults?.[0]?.ParsedText || "";

    if (!extractedText) {
      throw new Error("No text extracted from document");
    }

    // Generate questions using AI
    const prompt = `You are an expert exam question generator for Indian students. Based on the following study material, generate 10 important exam-oriented questions with detailed answers.

Study Material:
${extractedText}

Subject: ${material.subject || "General"}
Chapter: ${material.chapter || "N/A"}

Generate questions in the following JSON format:
[
  {
    "question": "Question text here",
    "answer": "Detailed answer here",
    "marks": 5,
    "difficulty": "medium"
  }
]

Focus on:
1. Most important concepts
2. Exam-pattern questions
3. Marks-fetching answers
4. Clear and concise explanations`;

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
      throw new Error("AI question generation failed");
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
    const jsonMatch = fullResponse.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error("Failed to parse AI response");
    }

    const questions = JSON.parse(jsonMatch[0]);

    // Insert questions into database
    const questionsToInsert = questions.map((q: any) => ({
      material_id: materialId,
      question_text: q.question,
      answer_text: q.answer,
      marks: q.marks || 5,
      difficulty: q.difficulty || "medium",
      subject: material.subject,
      chapter: material.chapter,
    }));

    const { data: insertedQuestions, error: insertError } = await supabase
      .from("questions")
      .insert(questionsToInsert)
      .select();

    if (insertError) {
      throw new Error(`Failed to save questions: ${insertError.message}`);
    }

    // Mark material as processed
    await supabase
      .from("study_materials")
      .update({ processed: true })
      .eq("id", materialId);

    return new Response(
      JSON.stringify({
        success: true,
        questionsGenerated: insertedQuestions.length,
        questions: insertedQuestions,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in process_pdf:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
