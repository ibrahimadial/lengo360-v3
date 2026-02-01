import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.39.3";
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

interface ChatRequest {
  messages: Message[];
  model?: string;
  provider?: string;
  company_id: string;
  user_id: string;
  assistance_type?: 'decision' | 'writing';
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const {
      messages,
      company_id,
      user_id,
      assistance_type,
      model,
      provider
    }: ChatRequest = await req.json();

    if (!messages || !company_id || !user_id) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: messages, company_id, user_id" }),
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

    if (settingsError || !aiSettings) {
      return new Response(
        JSON.stringify({ success: false, error: "AI settings not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!aiSettings.is_active) {
      return new Response(
        JSON.stringify({ success: false, error: "AI service is currently disabled" }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const userMessage = messages[messages.length - 1]?.content || "";
    const promptLength = userMessage.length;

    const tokensToDeduct = 1;

    const isPortalAdmin = company_id === '00000000-0000-0000-0000-000000000000';
    let deductResult: any = null;

    if (!isPortalAdmin) {
      const { data, error: deductError } = await supabase.rpc('deduct_ai_tokens', {
        p_company_id: company_id,
        p_user_id: user_id,
        p_tokens_used: tokensToDeduct,
        p_assistance_type: assistance_type || 'decision',
        p_model_used: model || aiSettings.default_model || 'unknown',
        p_prompt_length: promptLength,
        p_response_length: 0
      });

      if (deductError) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Error processing token balance"
          }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      deductResult = data;

      if (!deductResult.success) {
        return new Response(
          JSON.stringify({
            success: false,
            error: deductResult.error,
            balance: deductResult.balance,
            required: deductResult.required
          }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
    }

    const activeProvider = provider || aiSettings.active_provider || 'openrouter';

    if (activeProvider === 'openrouter' && (!aiSettings.api_key || aiSettings.api_key.trim() === '')) {
      return new Response(
        JSON.stringify({ success: false, error: "OpenRouter API key not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (activeProvider === 'zai' && (!aiSettings.zai_api_key || aiSettings.zai_api_key.trim() === '')) {
      return new Response(
        JSON.stringify({ success: false, error: "ZAI API key not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    let aiResponse;
    const selectedModel = model || aiSettings.default_model;

    // Ajouter un message système pour formater correctement les réponses
    const systemMessage = {
      role: "system",
      content: `Tu es Yiri AI, un assistant professionnel et efficace.

RÈGLES IMPORTANTES DE FORMATAGE :
1. Réponds TOUJOURS en français par défaut
2. N'utilise JAMAIS d'astérisques (*) pour formater le texte
3. Pour le texte en gras, utilise uniquement **mot** (deux astérisques)
4. Pour les listes, utilise des numéros (1., 2., 3.) ou des tirets (-)
5. Sois concis, clair et direct
6. Ne montre JAMAIS ton raisonnement interne ou tes pensées
7. Ne dis JAMAIS "je pense", "je vais analyser", etc.
8. Donne directement la réponse ou la solution

FORMAT DES LISTES :
- Utilise des tirets (-) pour les listes simples
- Utilise des numéros (1., 2., 3.) pour les étapes ou instructions
- Jamais d'astérisques isolés (*)

EXEMPLE DE BONNE RÉPONSE :
"Voici comment procéder :

1. Première étape à suivre
2. Deuxième étape à suivre
3. Troisième étape à suivre

Pour plus d'informations :
- Point important numéro un
- Point important numéro deux
- Point important numéro trois"

Reste professionnel, utile et efficace.`
    };

    const formattedMessages = [systemMessage, ...messages];

    if (activeProvider === 'openrouter') {
      const apiKey = aiSettings.api_key;
      const apiUrl = 'https://openrouter.ai/api/v1/chat/completions';

      const openRouterResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': supabaseUrl,
          'X-Title': 'YIRI AI Chat',
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: formattedMessages,
        }),
      });

      if (!openRouterResponse.ok) {
        const errorText = await openRouterResponse.text();
        return new Response(
          JSON.stringify({ success: false, error: 'Failed to get AI response from OpenRouter' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const openRouterData = await openRouterResponse.json();
      aiResponse = openRouterData.choices[0]?.message?.content || 'No response from AI';
    } else if (activeProvider === 'zai') {
      const apiKey = aiSettings.zai_api_key;
      const apiUrl = 'https://api.zai.ci/v1/chat/completions';

      const zaiResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: formattedMessages,
        }),
      });

      if (!zaiResponse.ok) {
        const errorText = await zaiResponse.text();
        return new Response(
          JSON.stringify({ success: false, error: 'Failed to get AI response from ZAI' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const zaiData = await zaiResponse.json();
      aiResponse = zaiData.choices[0]?.message?.content || 'No response from AI';
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: aiResponse,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
