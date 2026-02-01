import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface QuickSMSRequest {
  phone: string;
  message: string;
  company_id: string;
}

interface LengoApiCredentials {
  api_key: string;
  sender_id?: string;
}

function removeAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) {
      return new Response(
        JSON.stringify({ success: false, error: 'Non authentifié' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { phone, message, company_id }: QuickSMSRequest = await req.json();

    if (!phone || !message || !company_id) {
      return new Response(
        JSON.stringify({ success: false, error: 'Numéro de téléphone, message et ID entreprise requis' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single();

    if (!profile?.company_id || profile.company_id !== company_id) {
      return new Response(
        JSON.stringify({ success: false, error: 'Non autorisé' }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: credentials } = await supabaseClient
      .from('api_credentials')
      .select('credentials')
      .eq('company_id', company_id)
      .eq('service', 'lengo_sms')
      .eq('is_active', true)
      .single();

    if (!credentials) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Identifiants API Lengo SMS non configurés',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const apiCreds: LengoApiCredentials = {
      api_key: credentials.credentials?.api_key,
      sender_id: credentials.credentials?.sender_id
    };

    if (!apiCreds.api_key) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Clé API Lengo SMS manquante',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    let phoneNumber = phone;

    if (!phoneNumber.startsWith('+')) {
      const { data: company } = await supabaseClient
        .from('companies')
        .select('country')
        .eq('id', company_id)
        .maybeSingle();

      if (company?.country) {
        const { data: countryData } = await supabaseClient
          .from('active_countries')
          .select('country_code')
          .eq('country_name', company.country)
          .maybeSingle();

        if (countryData?.country_code) {
          phoneNumber = `${countryData.country_code}${phoneNumber}`;
        } else {
          phoneNumber = `+224${phoneNumber}`;
        }
      } else {
        phoneNumber = `+224${phoneNumber}`;
      }
    }

    const formattedNumber = phoneNumber.startsWith('+') ? phoneNumber.substring(1) : phoneNumber;

    const smsPayload = {
      recipient: formattedNumber,
      sender_id: apiCreds.sender_id || 'Lengo360',
      type: 'plain',
      message: removeAccents(message),
    };

    const response = await fetch('https://app.lengosms.com/api/v3/sms/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiCreds.api_key}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(smsPayload),
    });

    const result = await response.json();

    if (result.status === 'success') {
      await supabaseClient.from('api_credentials').update({
        updated_at: new Date().toISOString(),
      }).eq('company_id', company_id).eq('service', 'lengo_sms');

      return new Response(
        JSON.stringify({
          success: true,
          message: 'SMS envoyé avec succès',
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    } else {
      return new Response(
        JSON.stringify({
          success: false,
          error: result.message || 'Erreur lors de l\'envoi du SMS',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Erreur serveur',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
