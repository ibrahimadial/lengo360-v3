import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface ConversionRequest {
  from: string;
  to: string;
  amount: number;
  rateType?: 'buy' | 'sell' | 'mid';
}

interface CurrencyAPIProvider {
  id: string;
  provider: string;
  api_key: string | null;
  api_url: string;
  monthly_limit: number | null;
  requests_count: number;
  settings: {
    requires_key: boolean;
    response_format: string;
    key_parameter?: string;
    authentication?: string;
    supported_currencies?: string[];
  };
}

async function getActiveProvider(supabase: any): Promise<CurrencyAPIProvider | null> {
  const { data, error } = await supabase
    .from("currency_api_settings")
    .select("*")
    .eq("is_active", true)
    .order("provider")
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data;
}

async function getPlatformSettings(supabase: any) {
  const { data, error } = await supabase
    .from("platform_settings")
    .select("use_separate_rates, default_rate_type")
    .single();

  if (error) {
    return { use_separate_rates: false, default_rate_type: 'mid' };
  }

  return data || { use_separate_rates: false, default_rate_type: 'mid' };
}

async function getStoredRate(supabase: any, from: string, to: string, rateType: string) {
  const { data, error } = await supabase
    .from("currency_exchange_rates")
    .select("rate, buy_rate, sell_rate")
    .eq("from_currency", from)
    .eq("to_currency", to)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  switch (rateType) {
    case 'buy':
      return data.buy_rate || data.rate;
    case 'sell':
      return data.sell_rate || data.rate;
    default:
      return data.rate;
  }
}

async function convertWithExchangeRateAPI(from: string, to: string, amount: number, provider: CurrencyAPIProvider) {
  const apiUrl = `${provider.api_url}/${from}`;
  const response = await fetch(apiUrl);

  if (!response.ok) {
    throw new Error("API Error");
  }

  const data = await response.json();

  if (!data.rates || !data.rates[to]) {
    throw new Error(`Currency ${to} not supported`);
  }

  const rate = data.rates[to];
  const convertedAmount = Math.round(amount * rate * 100) / 100;

  return { rate, convertedAmount };
}

async function convertWithOpenExchangeRates(from: string, to: string, amount: number, provider: CurrencyAPIProvider) {
  if (!provider.api_key) {
    throw new Error("API key required for Open Exchange Rates");
  }

  const keyParam = provider.settings.key_parameter || "app_id";
  const apiUrl = `${provider.api_url}?${keyParam}=${provider.api_key}&base=${from}`;

  const response = await fetch(apiUrl);

  if (!response.ok) {
    throw new Error("API Error");
  }

  const data = await response.json();

  if (!data.rates || !data.rates[to]) {
    throw new Error(`Currency ${to} not supported`);
  }

  const rate = data.rates[to];
  const convertedAmount = Math.round(amount * rate * 100) / 100;

  return { rate, convertedAmount };
}

async function convertWithFrankfurter(from: string, to: string, amount: number, provider: CurrencyAPIProvider) {
  if (provider.settings.supported_currencies &&
      (!provider.settings.supported_currencies.includes(from) ||
       !provider.settings.supported_currencies.includes(to))) {
    throw new Error(`Currency pair ${from}/${to} not supported by Frankfurter`);
  }

  const apiUrl = `${provider.api_url}?from=${from}&to=${to}&amount=${amount}`;
  const response = await fetch(apiUrl);

  if (!response.ok) {
    throw new Error("API Error");
  }

  const data = await response.json();

  if (!data.rates || !data.rates[to]) {
    throw new Error(`Currency ${to} not supported`);
  }

  const convertedAmount = data.rates[to];
  const rate = convertedAmount / amount;

  return { rate, convertedAmount: Math.round(convertedAmount * 100) / 100 };
}

async function convertCurrency(from: string, to: string, amount: number, provider: CurrencyAPIProvider) {
  switch (provider.provider) {
    case "exchangerateapi":
      return await convertWithExchangeRateAPI(from, to, amount, provider);
    case "openexchangerates":
      return await convertWithOpenExchangeRates(from, to, amount, provider);
    case "frankfurter":
      return await convertWithFrankfurter(from, to, amount, provider);
    default:
      return await convertWithExchangeRateAPI(from, to, amount, provider);
  }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  try {
    const { from, to, amount, rateType }: ConversionRequest = await req.json();

    if (!from || !to || !amount) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Param\u00e8tres manquants: from, to, amount requis",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (from === to) {
      return new Response(
        JSON.stringify({
          success: true,
          result: amount,
          rate: 1,
          from,
          to,
          rateType: rateType || 'mid',
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const platformSettings = await getPlatformSettings(supabase);
    const effectiveRateType = rateType || platformSettings.default_rate_type || 'mid';

    const storedRate = await getStoredRate(supabase, from, to, effectiveRateType);

    if (storedRate && platformSettings.use_separate_rates) {
      const convertedAmount = Math.round(amount * storedRate * 100) / 100;

      return new Response(
        JSON.stringify({
          success: true,
          result: convertedAmount,
          rate: storedRate,
          from,
          to,
          original_amount: amount,
          rateType: effectiveRateType,
          source: 'stored',
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const provider = await getActiveProvider(supabase);

    if (!provider) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Aucun fournisseur d'API de conversion actif",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (provider.monthly_limit && provider.requests_count >= provider.monthly_limit) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Limite mensuelle de requ\u00eates atteinte pour le fournisseur actif",
        }),
        {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }


    const { rate, convertedAmount } = await convertCurrency(from, to, amount, provider);

    await supabase.rpc("increment_api_request_count", {
      p_provider: provider.provider,
    });

    return new Response(
      JSON.stringify({
        success: true,
        result: convertedAmount,
        rate,
        from,
        to,
        original_amount: amount,
        rateType: effectiveRateType,
        provider: provider.provider,
        source: 'api',
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Erreur interne",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
