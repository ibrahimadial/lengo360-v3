import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface RequestBody {
  email: string;
  source?: string;
  turnstileToken?: string;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const { email, source = 'website', turnstileToken }: RequestBody = await req.json();

    if (!email) {
      throw new Error("L'adresse email est requise");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new Error("Adresse email invalide");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: platformSettings, error: settingsError } = await supabase
      .from('platform_settings')
      .select('turnstile_enabled, turnstile_secret_key, email_provider, elastic_email_api_key, sender_email, sender_name, platform_name, newsletter_provider, mailchimp_api_key, mailchimp_server_prefix, mailchimp_list_id')
      .maybeSingle();

    if (settingsError) {
    }

    if (platformSettings?.turnstile_enabled && platformSettings.turnstile_secret_key) {
      if (!turnstileToken) {
        throw new Error("Vérification anti-robot requise");
      }

      const turnstileValid = await verifyTurnstileToken(
        turnstileToken,
        platformSettings.turnstile_secret_key
      );

      if (!turnstileValid) {
        throw new Error("Échec de la vérification anti-robot");
      }
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '';
    const userAgent = req.headers.get('user-agent') || '';

    const { data: existingSubscriber, error: checkError } = await supabase
      .from('newsletter_subscribers')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (checkError) {
      throw new Error('Erreur lors de la vérification de l\'inscription');
    }

    if (existingSubscriber) {
      if (existingSubscriber.status === 'subscribed') {
        return new Response(
          JSON.stringify({
            success: true,
            message: 'Vous êtes déjà inscrit à notre newsletter',
            alreadySubscribed: true,
          }),
          {
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          }
        );
      } else {
        const { error: updateError } = await supabase
          .from('newsletter_subscribers')
          .update({
            status: 'subscribed',
            unsubscribed_at: null,
            updated_at: new Date().toISOString(),
          })
          .eq('email', email);

        if (updateError) {
          throw new Error('Erreur lors de la réinscription');
        }
      }
    } else {
      const { error: insertError } = await supabase
        .from('newsletter_subscribers')
        .insert({
          email,
          source,
          ip_address: ipAddress,
          user_agent: userAgent,
          status: 'subscribed',
          confirmed_at: new Date().toISOString(),
        });

      if (insertError) {
        throw new Error('Erreur lors de l\'inscription');
      }
    }

    if (platformSettings?.newsletter_provider === 'mailchimp' && platformSettings.mailchimp_api_key && platformSettings.mailchimp_server_prefix && platformSettings.mailchimp_list_id) {
      try {
        await addToMailchimp(
          platformSettings.mailchimp_api_key,
          platformSettings.mailchimp_server_prefix,
          platformSettings.mailchimp_list_id,
          email
        );
      } catch (mailchimpError) {
      }
    } else if (platformSettings?.email_provider === 'elastic_email' && platformSettings.elastic_email_api_key) {
      try {
        await sendWelcomeEmail(
          platformSettings.elastic_email_api_key,
          email,
          platformSettings.sender_email || 'noreply@lengo360.com',
          platformSettings.sender_name || 'Lengo360',
          platformSettings.platform_name || 'Lengo360'
        );
      } catch (emailError) {
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Merci pour votre inscription ! Vous recevrez bientôt nos dernières actualités.',
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Erreur lors de l\'inscription à la newsletter',
      }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});

async function sendWelcomeEmail(
  apiKey: string,
  to: string,
  fromEmail: string,
  fromName: string,
  platformName: string
) {
  const subject = `Bienvenue dans la communauté ${platformName} !`;
  
  const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;">
  <div style="background-color: #ffffff; border-radius: 10px; padding: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    <div style="text-align: center; margin-bottom: 30px;">
      <h1 style="color: #f97316; margin: 0; font-size: 28px;">Bienvenue chez ${platformName} !</h1>
    </div>
    
    <p style="font-size: 16px; margin-bottom: 20px;">Merci de vous être inscrit à notre newsletter !</p>
    
    <p style="font-size: 16px; margin-bottom: 20px;">Vous recevrez désormais nos dernières actualités, conseils et mises à jour directement dans votre boîte mail.</p>
    
    <div style="background-color: #fef3e7; border-left: 4px solid #f97316; padding: 15px; margin: 25px 0; border-radius: 5px;">
      <p style="margin: 0; font-size: 15px;"><strong>Ce que vous recevrez :</strong></p>
      <ul style="margin: 10px 0 0 0; padding-left: 20px;">
        <li>Actualités de la plateforme</li>
        <li>Conseils pour optimiser votre gestion</li>
        <li>Nouvelles fonctionnalités</li>
        <li>Événements exclusifs</li>
      </ul>
    </div>
    
    <p style="font-size: 16px; margin-bottom: 20px;">Si vous avez des questions, n'hésitez pas à nous contacter.</p>
    
    <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
      <p style="font-size: 14px; color: #666; margin: 5px 0;">À bientôt,</p>
      <p style="font-size: 14px; color: #666; margin: 5px 0;"><strong>L'équipe ${platformName}</strong></p>
    </div>
    
    <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
      <p style="font-size: 12px; color: #999;">Vous recevez cet email car vous vous êtes inscrit à notre newsletter.</p>
    </div>
  </div>
</body>
</html>`;

  const textContent = `Bienvenue chez ${platformName} !\n\nMerci de vous être inscrit à notre newsletter !\n\nVous recevrez désormais nos dernières actualités, conseils et mises à jour directement dans votre boîte mail.\n\nÀ bientôt,\nL'équipe ${platformName}`;

  const payload = {
    Recipients: {
      To: [to],
    },
    Content: {
      Body: [
        {
          ContentType: "HTML",
          Content: htmlContent,
          Charset: "utf-8",
        },
        {
          ContentType: "PlainText",
          Content: textContent,
          Charset: "utf-8",
        },
      ],
      From: fromEmail,
      FromName: fromName,
      Subject: subject,
    },
  };

  const response = await fetch('https://api.elasticemail.com/v4/emails/transactional', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-ElasticEmail-ApiKey': apiKey,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(`Erreur Elastic Email: ${response.status}`);
  }

  return await response.json();
}

async function addToMailchimp(
  apiKey: string,
  serverPrefix: string,
  listId: string,
  email: string
) {
  const emailHash = await crypto.subtle.digest(
    'MD5',
    new TextEncoder().encode(email.toLowerCase())
  ).then(buffer => Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
  );

  const url = `https://${serverPrefix}.api.mailchimp.com/3.0/lists/${listId}/members/${emailHash}`;

  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      email_address: email,
      status: 'subscribed',
      status_if_new: 'subscribed',
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(`Erreur Mailchimp: ${response.status} - ${errorData.detail || errorData.title || 'Unknown error'}`);
  }

  return await response.json();
}

async function verifyTurnstileToken(token: string, secretKey: string): Promise<boolean> {
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        secret: secretKey,
        response: token,
      }),
    });

    const data = await response.json();
    return data.success === true;
  } catch (error) {
    return false;
  }
}
