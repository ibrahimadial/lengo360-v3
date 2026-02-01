import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

function generateSecureToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    const supabaseAdmin = createClient(
      supabaseUrl ?? '',
      supabaseServiceKey ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    const { user_id, send_via } = await req.json();

    if (!user_id) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'user_id est requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!send_via || !['email', 'sms', 'both'].includes(send_via)) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'send_via doit être email, sms ou both' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, company_id, first_name, last_name, phone')
      .eq('id', user_id)
      .maybeSingle();


    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ status: 'error', message: 'Utilisateur introuvable' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: authUser, error: authError } = await supabaseAdmin
      .from('user_profiles_with_email')
      .select('email')
      .eq('id', user_id)
      .maybeSingle();


    if (authError || !authUser || !authUser.email) {
      return new Response(
        JSON.stringify({
          status: 'error',
          message: 'Email utilisateur introuvable',
          details: authError?.message || 'User email not found'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }


    const userProfile = {
      ...profile,
      email: authUser.email,
      full_name: `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Utilisateur'
    };

    const resetToken = generateSecureToken();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1);


    await supabaseAdmin
      .from('password_reset_tokens')
      .delete()
      .eq('user_id', user_id);

    const { error: tokenError } = await supabaseAdmin
      .from('password_reset_tokens')
      .insert({
        user_id: user_id,
        token: resetToken,
        expires_at: expiresAt.toISOString(),
        used: false
      });

    if (tokenError) {
      return new Response(
        JSON.stringify({
          status: 'error',
          message: 'Erreur lors de la création du token de réinitialisation',
          details: tokenError.message
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }


    let emailSent = false;
    let smsSent = false;
    let emailError = '';
    let smsError = '';

    if (send_via === 'email' || send_via === 'both') {
      const { data: platformSettings } = await supabaseAdmin
        .from('platform_settings')
        .select('elastic_email_api_key, sender_email, sender_name, platform_name')
        .limit(1)
        .single();

      if (!platformSettings?.elastic_email_api_key || !platformSettings?.sender_email) {
        emailError = 'Configuration email manquante (Elastic Email API key ou sender email)';
      } else {
        try {
          const appUrl = Deno.env.get('APP_URL') || 'https://app.lengo360.com';
          const resetUrl = `${appUrl}/reset-password?token=${resetToken}`;
          const platformName = platformSettings.platform_name || 'Lengo360';

          const htmlContent = `
            <!DOCTYPE html>
            <html lang="fr">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Réinitialisation de mot de passe</title>
            </head>
            <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f7fa; padding: 40px 0;">
                <tr>
                  <td align="center">
                    <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); overflow: hidden;">
                      <tr>
                        <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;">
                          <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600;">Réinitialisation de mot de passe</h1>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 40px 30px;">
                          <p style="margin: 0 0 20px 0; font-size: 16px; color: #333333; line-height: 1.6;">
                            Bonjour <strong style="color: #667eea;">${userProfile.full_name}</strong>,
                          </p>
                          <p style="margin: 0 0 20px 0; font-size: 15px; color: #555555; line-height: 1.6;">
                            Vous avez reçu cet email car une demande de réinitialisation de mot de passe a été effectuée pour votre compte.
                          </p>
                          <p style="margin: 0 0 30px 0; font-size: 15px; color: #555555; line-height: 1.6;">
                            Pour créer un nouveau mot de passe, cliquez sur le bouton ci-dessous :
                          </p>
                          <table width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td align="center" style="padding: 20px 0;">
                                <a href="${resetUrl}" style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);">
                                  Réinitialiser mon mot de passe
                                </a>
                              </td>
                            </tr>
                          </table>
                          <p style="margin: 30px 0 10px 0; font-size: 14px; color: #777777; line-height: 1.6;">
                            Ou copiez et collez ce lien dans votre navigateur :
                          </p>
                          <p style="margin: 0 0 30px 0; padding: 15px; background-color: #f8f9fa; border-left: 4px solid #667eea; border-radius: 4px; word-break: break-all; font-size: 13px; color: #555555;">
                            ${resetUrl}
                          </p>
                          <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fff3cd; border-left: 4px solid #ffc107; border-radius: 4px; padding: 15px; margin: 20px 0;">
                            <tr>
                              <td style="font-size: 14px; color: #856404; line-height: 1.6;">
                                <strong>⚠️ Important :</strong> Ce lien est valide pendant <strong>1 heure</strong> seulement.
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 30px; background-color: #f8f9fa; border-top: 1px solid #e9ecef;">
                          <p style="margin: 0 0 10px 0; font-size: 13px; color: #888888; line-height: 1.5;">
                            <strong>Vous n'avez pas demandé cette réinitialisation ?</strong>
                          </p>
                          <p style="margin: 0; font-size: 13px; color: #888888; line-height: 1.5;">
                            Ignorez simplement cet email et votre mot de passe restera inchangé. Si vous avez des inquiétudes concernant la sécurité de votre compte, veuillez contacter immédiatement votre administrateur.
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 20px 30px; background-color: #f1f3f5; text-align: center;">
                          <p style="margin: 0; font-size: 12px; color: #999999;">
                            © ${new Date().getFullYear()} ${platformName}. Tous droits réservés.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
            </html>
          `;

          const payload = {
            Recipients: {
              To: [userProfile.email],
            },
            Content: {
              Body: [
                {
                  ContentType: "HTML",
                  Content: htmlContent,
                  Charset: "utf-8",
                }
              ],
              From: platformSettings.sender_email,
              FromName: platformSettings.sender_name || 'Lengo360',
              Subject: 'Réinitialisation de votre mot de passe',
            },
          };

          const elasticResponse = await fetch('https://api.elasticemail.com/v4/emails/transactional', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-ElasticEmail-ApiKey': platformSettings.elastic_email_api_key,
            },
            body: JSON.stringify(payload),
          });

          if (elasticResponse.ok) {
            emailSent = true;
          } else {
            const errorData = await elasticResponse.json().catch(() => ({ error: 'Unknown error' }));
            emailError = `Erreur lors de l'envoi de l'email: ${JSON.stringify(errorData)}`;
          }
        } catch (error: any) {
          emailError = `Erreur technique lors de l'envoi de l'email: ${error.message}`;
        }
      }
    }

    if (send_via === 'sms' || send_via === 'both') {
      if (!userProfile.phone) {
        smsError = 'Aucun numéro de téléphone associé à cet utilisateur';
      } else {
        const { data: credentials } = await supabaseAdmin
          .from('api_credentials')
          .select('credentials')
          .eq('company_id', userProfile.company_id)
          .eq('service', 'lengo_sms')
          .eq('is_active', true)
          .single();

        if (!credentials) {
          smsError = 'Configuration SMS manquante (API Lengo SMS non configurée dans SMS Marketing)';
        } else {
          const apiCreds = { api_key: credentials.credentials?.api_key, sender_id: credentials.credentials?.sender_id };

          if (!apiCreds.api_key) {
            smsError = 'Configuration SMS manquante (Clé API Lengo SMS non trouvée)';
          } else {
            try {
              let phoneNumber = userProfile.phone;

              if (!phoneNumber.startsWith('+')) {
                const { data: company } = await supabaseAdmin
                  .from('companies')
                  .select('country')
                  .eq('id', userProfile.company_id)
                  .maybeSingle();

                if (company?.country) {
                  const { data: countryData } = await supabaseAdmin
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

              const appUrl = Deno.env.get('APP_URL') || 'https://app.lengo360.com';
              const resetUrl = `${appUrl}/reset-password?token=${resetToken}`;

              const smsPayload = {
                recipient: formattedNumber,
                sender_id: apiCreds.sender_id || 'Lengo360',
                type: 'plain',
                message: `Bonjour ${userProfile.full_name}, cliquez sur ce lien pour reinitialiser votre mot de passe: ${resetUrl}. Valide 1h.`,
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
                smsSent = true;
                await supabaseAdmin.from('api_credentials').update({
                  updated_at: new Date().toISOString(),
                }).eq('company_id', userProfile.company_id).eq('service', 'lengo_sms');
              } else {
                smsError = `Erreur lors de l'envoi du SMS: ${result.message || 'Erreur inconnue'}`;
              }
            } catch (error: any) {
              smsError = `Erreur technique lors de l'envoi du SMS: ${error.message}`;
            }
          }
        }
      }
    }

    return new Response(
      JSON.stringify({
        status: 'success',
        message: 'Lien de réinitialisation envoyé avec succès',
        email_sent: emailSent,
        sms_sent: smsSent,
        email_error: emailError || null,
        sms_error: smsError || null
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ status: 'error', message: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
