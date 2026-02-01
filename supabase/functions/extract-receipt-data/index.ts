import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.39.3";
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface ReceiptData {
  date: string;
  category: string;
  description: string;
  amount: number;
  merchant?: string;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const formData = await req.formData();
    const imageFile = formData.get("image") as File;
    const companyId = formData.get("companyId") as string;
    const userId = formData.get("userId") as string;

    if (!imageFile || !companyId || !userId) {
      return new Response(
        JSON.stringify({ error: "Image, companyId et userId requis" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: aiSettings, error: settingsError } = await supabase
      .from("ai_settings")
      .select("*")
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (settingsError || !aiSettings || !aiSettings.is_active) {
      return new Response(
        JSON.stringify({ error: "Service IA non disponible" }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const tokensToDeduct = 1;

    const { data: deductResult, error: deductError } = await supabase.rpc('deduct_ai_tokens', {
      p_company_id: companyId,
      p_user_id: userId,
      p_tokens_used: tokensToDeduct,
      p_assistance_type: 'receipt_scan',
      p_model_used: '',
      p_prompt_length: 0,
      p_response_length: 0
    });

    if (deductError) {
      return new Response(
        JSON.stringify({
          error: "Erreur lors du traitement du solde de tokens"
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!deductResult.success) {
      return new Response(
        JSON.stringify({
          error: deductResult.error || "insufficient_tokens",
          balance: deductResult.balance,
          required: deductResult.required,
          message: `Tokens insuffisants. Vous avez ${deductResult.balance} tokens mais ${deductResult.required} sont nécessaires.`
        }),
        {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const activeProvider = aiSettings.active_provider || 'openrouter';

    if (activeProvider === 'openrouter' && (!aiSettings.api_key || aiSettings.api_key.trim() === '')) {
      return new Response(
        JSON.stringify({ error: "API Key OpenRouter manquante" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const imageBytes = await imageFile.arrayBuffer();
    const base64Image = btoa(
      new Uint8Array(imageBytes).reduce(
        (data, byte) => data + String.fromCharCode(byte),
        ""
      )
    );

    const mimeType = imageFile.type || "image/jpeg";

    const systemPrompt = `Extrais UNIQUEMENT les informations essentielles de ce reçu au format JSON:

{
  "date": "YYYY-MM-DD",
  "amount": 50000,
  "description": "Description courte",
  "category": "meal",
  "merchant": "Nom du commerçant"
}

Catégories: transport, meal, accommodation, office_supplies, communication, training, entertainment, other

Règles:
- Date = date du jour si non visible
- Amount = nombre décimal du total
- Description = max 80 caractères
- Merchant = optionnel

Réponds UNIQUEMENT avec le JSON, rien d'autre.`;

    let apiResponse: Response;
    let visionModel = '';

    if (activeProvider === 'zai') {
      if (!aiSettings.zai_api_key || aiSettings.zai_api_key.trim() === '') {
        return new Response(
          JSON.stringify({ error: "Clé API Z.ai manquante" }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      visionModel = aiSettings.zai_model || 'glm-4.6v';

      if (!visionModel.endsWith('v') && !visionModel.includes('vision')) {
        if (visionModel === 'glm-4.6' || visionModel === 'glm-4.5' || visionModel === 'glm-4') {
          visionModel = visionModel + 'v';
        } else {
          return new Response(
            JSON.stringify({
              error: "Modèle incompatible pour l'analyse d'images",
              details: `Le modèle \"${visionModel}\" ne supporte pas les images. Veuillez utiliser un modèle vision comme \"glm-4.6v\" ou \"glm-4.5v\" dans Admin Portal > Paramètres IA.`
            }),
            {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }
      }

      apiResponse = await fetch(
        "https://api.z.ai/api/paas/v4/chat/completions",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${aiSettings.zai_api_key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: visionModel,
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: [
                  {
                    type: "image_url",
                    image_url: {
                      url: `data:${mimeType};base64,${base64Image}`,
                    },
                  },
                  {
                    type: "text",
                    text: "Extrait: date, montant total, marchand, catégorie. JSON uniquement.",
                  },
                ],
              },
            ],
            temperature: 0.1,
            max_tokens: 250,
          }),
        }
      );
    } else {
      visionModel = aiSettings.default_model || "google/gemini-flash-1.5";

      apiResponse = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${aiSettings.api_key}`,
            "Content-Type": "application/json",
            "HTTP-Referer": supabaseUrl,
            "X-Title": "Lengo 360 - Receipt OCR",
          },
          body: JSON.stringify({
            model: visionModel,
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: [
                  {
                    type: "image_url",
                    image_url: {
                      url: `data:${mimeType};base64,${base64Image}`,
                    },
                  },
                  {
                    type: "text",
                    text: "Extrait: date, montant total, marchand, catégorie. JSON uniquement.",
                  },
                ],
              },
            ],
            temperature: 0.1,
            max_tokens: 250,
          }),
        }
      );
    }

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();

      let errorMessage = "Erreur lors de l'analyse de l'image";
      let errorDetails = "";

      try {
        const errorJson = JSON.parse(errorText);
        errorDetails = errorJson.error?.message || errorJson.message || errorText;
      } catch {
        errorDetails = errorText;
      }

      if (apiResponse.status === 401) {
        errorMessage = "Clé API invalide ou expirée";
      } else if (apiResponse.status === 402 || apiResponse.status === 429) {
        errorMessage = "Limite API atteinte ou quota insuffisant";
      } else if (apiResponse.status === 400) {
        errorMessage = "Requête invalide - Le modèle ne supporte peut-être pas les images";
      }

      return new Response(
        JSON.stringify({
          error: errorMessage,
          details: errorDetails.substring(0, 500),
          status: apiResponse.status
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const responseData = await apiResponse.json();

    let aiResponse = "";
    let responseSource = "";

    if (activeProvider === 'zai') {
      if (responseData.choices?.[0]?.message?.content) {
        aiResponse = responseData.choices[0].message.content;
        responseSource = "choices[0].message.content";
      } else if (responseData.data?.choices?.[0]?.message?.content) {
        aiResponse = responseData.data.choices[0].message.content;
        responseSource = "data.choices[0].message.content";
      } else if (responseData.output?.text) {
        aiResponse = responseData.output.text;
        responseSource = "output.text";
      } else if (responseData.result?.content) {
        aiResponse = responseData.result.content;
        responseSource = "result.content";
      } else if (responseData.content) {
        aiResponse = responseData.content;
        responseSource = "content";
      }
    } else {
      if (responseData.choices?.[0]?.message?.content) {
        aiResponse = responseData.choices[0].message.content;
        responseSource = "choices[0].message.content";
      }
    }

    if (!aiResponse) {
      return new Response(
        JSON.stringify({
          error: "Aucune donnée extraite",
          debug: {
            provider: activeProvider,
            hasChoices: !!responseData.choices,
            hasData: !!responseData.data,
            hasOutput: !!responseData.output,
            hasResult: !!responseData.result,
            hasContent: !!responseData.content,
            choicesLength: responseData.choices?.length || 0,
            firstChoice: responseData.choices?.[0],
            fullResponse: responseData
          }
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    let extractedData: ReceiptData;
    try {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        extractedData = JSON.parse(jsonMatch[0]);
      } else {
        extractedData = JSON.parse(aiResponse);
      }
    } catch (parseError) {
      return new Response(
        JSON.stringify({
          error: "Format de réponse invalide",
          rawResponse: aiResponse
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!extractedData.date) {
      extractedData.date = new Date().toISOString().split('T')[0];
    }

    if (!extractedData.category) {
      extractedData.category = 'other';
    }

    const validCategories = [
      'transport', 'meal', 'accommodation', 'office_supplies',
      'communication', 'training', 'entertainment', 'other'
    ];
    if (!validCategories.includes(extractedData.category)) {
      extractedData.category = 'other';
    }

    const tokensUsed = responseData.usage?.total_tokens || 0;
    const modelUsed = visionModel;

    await supabase.from("company_ai_usage").insert({
      company_id: companyId,
      user_id: userId,
      model_used: modelUsed,
      tokens_used: tokensUsed,
      cost: 0,
      request_type: "receipt_ocr",
    });

    return new Response(
      JSON.stringify({
        success: true,
        data: extractedData,
        tokensUsed,
        model: modelUsed,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message || "Erreur interne" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
