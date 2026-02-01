import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface ActivateUserRequest {
  user_id: string;
}

function generateSecurePassword(length: number = 10): string {
  const uppercase = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lowercase = 'abcdefghijkmnpqrstuvwxyz';
  const numbers = '23456789';
  const symbols = '@#$%&*';

  const allChars = uppercase + lowercase + numbers + symbols;

  let password = '';
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];

  for (let i = 4; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }

  return password.split('').sort(() => Math.random() - 0.5).join('');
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
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const {
      data: { user: authUser },
    } = await supabaseClient.auth.getUser();

    if (!authUser) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Non authentifié' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('company_id, role')
      .eq('id', authUser.id)
      .single();

    if (!profile?.company_id) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Entreprise non trouvée' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { user_id }: ActivateUserRequest = await req.json();

    if (!user_id) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Données invalides' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const password = generateSecurePassword(12);

    const { data: targetUser } = await supabaseClient
      .from('profiles')
      .select('id, full_name, phone, company_id')
      .eq('id', user_id)
      .eq('company_id', profile.company_id)
      .single();

    if (!targetUser) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Utilisateur non trouvé' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!targetUser.phone) {
      return new Response(
        JSON.stringify({
          status: 'error',
          message: 'Numéro de téléphone manquant',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { error: updateError } = await adminClient.auth.admin.updateUserById(
      user_id,
      { password }
    );

    if (updateError) {
      return new Response(
        JSON.stringify({
          status: 'error',
          message: `Erreur lors de la mise à jour du mot de passe: ${updateError.message}`,
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    await supabaseClient
      .from('profiles')
      .update({
        is_active: true,
        force_password_change: true,
        temp_password: password,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user_id);

    const { data: credentials } = await supabaseClient
      .from('api_credentials')
      .select('credentials')
      .eq('company_id', profile.company_id)
      .eq('service', 'lengo_sms')
      .eq('is_active', true)
      .maybeSingle();

    if (credentials) {
      const apiCreds = { api_key: credentials.credentials?.api_key, sender_id: credentials.credentials?.sender_id };

      if (apiCreds.api_key) {
        const { data: company } = await supabaseClient
          .from('companies')
          .select('country, name')
          .eq('id', profile.company_id)
          .single();

        let phoneNumber = targetUser.phone;

        if (!phoneNumber.startsWith('+')) {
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

        const formattedNumber = phoneNumber.startsWith('+')
          ? phoneNumber.substring(1)
          : phoneNumber;

        const message = `Bonjour ${targetUser.full_name},\n\nVotre compte a été activé.\n\nVotre mot de passe temporaire est: ${password}\n\nVeuillez changer votre mot de passe lors de votre première connexion.\n\n${company?.name || 'Lengo360'}`;

        const smsPayload = {
          recipient: formattedNumber,
          sender_id: apiCreds.sender_id || 'Lengo360',
          type: 'plain',
          message,
        };

        try {
          const smsResponse = await fetch('https://app.lengosms.com/api/v3/sms/send', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiCreds.api_key}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(smsPayload),
          });

          const smsResult = await smsResponse.json();

          return new Response(
            JSON.stringify({
              status: 'success',
              message: 'Utilisateur activé avec succès',
              sms_sent: smsResult.status === 'success',
            }),
            {
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        } catch (smsError) {
          return new Response(
            JSON.stringify({
              status: 'success',
              message: 'Utilisateur activé, mais SMS non envoyé',
              sms_error: smsError instanceof Error ? smsError.message : 'Erreur SMS',
            }),
            {
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }
      }
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        message: 'Utilisateur activé (SMS non configuré)',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        status: 'error',
        message: error instanceof Error ? error.message : 'Erreur serveur',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
