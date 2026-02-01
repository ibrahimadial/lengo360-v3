import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface RequestBody {
  testEmail: string;
  companyId: string;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "En-tête d'autorisation manquant",
        }),
        {
          status: 401,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const supabaseClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Non authentifié. Veuillez vous reconnecter.",
          details: authError?.message,
        }),
        {
          status: 401,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }


    const { testEmail, companyId }: RequestBody = await req.json();

    if (!testEmail || !companyId) {
      throw new Error("Missing required fields: testEmail and companyId are required");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(testEmail)) {
      throw new Error("Invalid email address format");
    }


    const { data: settings, error: settingsError } = await supabase
      .rpc("get_email_settings_for_sending", { p_company_id: companyId })
      .single();

    if (settingsError || !settings) {
      throw new Error("Configuration email non trouvée ou inactive. Veuillez configurer votre fournisseur d'emails.");
    }

    if (!settings.from_email || settings.from_email.trim() === "") {
      throw new Error("Email expéditeur manquant dans la configuration");
    }
    if (!settings.from_name || settings.from_name.trim() === "") {
      throw new Error("Nom expéditeur manquant dans la configuration");
    }

    const providerText = settings.active_provider === 'amazon_ses' 
      ? 'Amazon SES' 
      : settings.active_provider === 'elastic_email' 
        ? (settings.use_platform_credentials ? 'Elastic Email (Lengo360)' : 'Elastic Email (Compte personnel)')
        : 'SMTP Personnalisé';

    const emailSubject = "✅ Test de configuration Email - Lengo360";
    const emailContent = `Bonjour,

Ceci est un email de test envoyé depuis Lengo360 pour vérifier votre configuration email.

✅ Si vous recevez cet email, votre configuration est correcte !

Détails de la configuration testée:
• Fournisseur: ${providerText}
• Expéditeur: ${settings.from_name} <${settings.from_email}>

Vous pouvez maintenant utiliser cette configuration pour envoyer vos factures, devis et liens de paiement.

Cordialement,
L'équipe Lengo360`;

    const emailHTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Test Email - Lengo360</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;">
  <div style="background-color: white; padding: 30px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
    <div style="text-align: center; margin-bottom: 30px;">
      <h1 style="color: #2563eb; margin: 0; font-size: 28px;">✅ Test de Configuration Email</h1>
    </div>

    <p style="font-size: 16px;">Bonjour,</p>

    <p style="font-size: 16px;">Ceci est un email de test envoyé depuis <strong>Lengo360</strong> pour vérifier votre configuration email.</p>

    <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 20px; border-radius: 8px; margin: 25px 0; text-align: center;">
      <p style="margin: 0; font-size: 18px; font-weight: 600;">
        ✅ Configuration Email validée avec succès !
      </p>
    </div>

    <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 25px 0;">
      <h3 style="margin-top: 0; color: #1e293b; font-size: 16px;">Détails de la configuration testée:</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Fournisseur:</td>
          <td style="padding: 8px 0; font-weight: 600; font-size: 14px;">${providerText}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Expéditeur:</td>
          <td style="padding: 8px 0; font-weight: 600; font-size: 14px;">${settings.from_name} &lt;${settings.from_email}&gt;</td>
        </tr>
      </table>
    </div>

    <p style="font-size: 14px; color: #64748b;">
      Vous pouvez maintenant utiliser cette configuration pour envoyer vos factures, devis et liens de paiement à vos clients.
    </p>

    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;">

    <p style="color: #64748b; font-size: 14px; margin-bottom: 0;">
      Cordialement,<br>
      <strong style="color: #2563eb;">L'équipe Lengo360</strong>
    </p>
  </div>

  <div style="text-align: center; margin-top: 20px; color: #94a3b8; font-size: 12px;">
    <p>Ceci est un email automatique, merci de ne pas y répondre.</p>
  </div>
</body>
</html>`;


    try {
      if (settings.active_provider === 'amazon_ses') {
        await sendWithAmazonSES(settings, testEmail, emailSubject, emailContent, emailHTML);
      } else if (settings.active_provider === 'elastic_email') {
        await sendWithElasticEmail(settings, testEmail, emailSubject, emailContent, emailHTML);
      } else if (settings.active_provider === 'custom') {
        await sendWithSMTP(settings, testEmail, emailSubject, emailContent, emailHTML);
      } else {
        throw new Error(`Fournisseur d'email non supporté: ${settings.active_provider}`);
      }

      await supabase.rpc("update_smtp_test_result", {
        p_company_id: companyId,
        p_success: true,
        p_error: null,
      });


      return new Response(
        JSON.stringify({
          success: true,
          message: `Email de test envoyé avec succès à ${testEmail}. Vérifiez votre boîte de réception (et vos spams).`,
          details: {
            provider: providerText,
            from: settings.from_email,
          },
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    } catch (sendError: any) {

      const errorMessage = sendError.message || "Erreur d'envoi d'email inconnue";
      let userFriendlyError = errorMessage;

      if (errorMessage.includes("authentication failed") || errorMessage.includes("auth")) {
        userFriendlyError = "Échec d'authentification. Vérifiez vos identifiants.";
      } else if (errorMessage.includes("connect") || errorMessage.includes("timeout")) {
        userFriendlyError = "Impossible de se connecter au service d'email. Vérifiez votre configuration.";
      } else if (errorMessage.includes("TLS") || errorMessage.includes("SSL")) {
        userFriendlyError = "Erreur de chiffrement. Vérifiez vos paramètres de sécurité.";
      }

      await supabase.rpc("update_smtp_test_result", {
        p_company_id: companyId,
        p_success: false,
        p_error: userFriendlyError,
      });

      throw new Error(userFriendlyError);
    }
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Erreur lors de l'envoi de l'email de test",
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

async function sendWithAmazonSES(
  settings: any,
  to: string,
  subject: string,
  textContent: string,
  htmlContent: string
) {
  if (!settings.aws_access_key_id || !settings.aws_secret_access_key || !settings.aws_region) {
    throw new Error("Configuration Amazon SES incomplète");
  }

  const endpoint = `https://email.${settings.aws_region}.amazonaws.com`;
  const service = 'ses';
  const host = `email.${settings.aws_region}.amazonaws.com`;

  const message = {
    Destination: {
      ToAddresses: [to],
    },
    Message: {
      Body: {
        Html: {
          Charset: "UTF-8",
          Data: htmlContent,
        },
        Text: {
          Charset: "UTF-8",
          Data: textContent,
        },
      },
      Subject: {
        Charset: "UTF-8",
        Data: subject,
      },
    },
    Source: `${settings.from_name} <${settings.from_email}>`,
  };

  if (settings.reply_to && settings.reply_to.trim() !== '') {
    message['ReplyToAddresses'] = [settings.reply_to];
  }

  const params = new URLSearchParams();
  params.append('Action', 'SendEmail');
  params.append('Version', '2010-12-01');
  params.append('Source', message.Source);
  params.append('Destination.ToAddresses.member.1', to);
  params.append('Message.Subject.Data', subject);
  params.append('Message.Body.Text.Data', textContent);
  params.append('Message.Body.Html.Data', htmlContent);

  if (settings.reply_to && settings.reply_to.trim() !== '') {
    params.append('ReplyToAddresses.member.1', settings.reply_to);
  }

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.substring(0, 8);

  const canonicalUri = '/';
  const canonicalQuerystring = '';
  const canonicalHeaders = `host:${host}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-date';

  const payloadHash = await sha256(params.toString());
  const canonicalRequest = `POST\n${canonicalUri}\n${canonicalQuerystring}\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;

  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${settings.aws_region}/${service}/aws4_request`;
  const stringToSign = `${algorithm}\n${amzDate}\n${credentialScope}\n${await sha256(canonicalRequest)}`;

  const signingKey = await getSignatureKey(settings.aws_secret_access_key, dateStamp, settings.aws_region, service);
  const signature = await hmac(signingKey, stringToSign);

  const authorizationHeader = `${algorithm} Credential=${settings.aws_access_key_id}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-Amz-Date': amzDate,
      'Authorization': authorizationHeader,
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Erreur Amazon SES: ${response.status} - ${errorText}`);
  }

}

async function sendWithElasticEmail(
  settings: any,
  to: string,
  subject: string,
  textContent: string,
  htmlContent: string
) {
  if (!settings.elastic_email_api_key) {
    throw new Error("Clé API Elastic Email manquante");
  }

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
      From: settings.from_email,
      FromName: settings.from_name,
      Subject: subject,
    },
  };

  if (settings.reply_to && settings.reply_to.trim() !== '') {
    payload.Content['ReplyTo'] = settings.reply_to;
  }

  const response = await fetch('https://api.elasticemail.com/v4/emails/transactional', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-ElasticEmail-ApiKey': settings.elastic_email_api_key,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(`Erreur Elastic Email: ${response.status} - ${JSON.stringify(errorData)}`);
  }

}

async function sendWithSMTP(
  settings: any,
  to: string,
  subject: string,
  textContent: string,
  htmlContent: string
) {
  const { SMTPClient } = await import("https://deno.land/x/denomailer@1.6.0/mod.ts");

  const hostname = settings.smtp_host?.trim();
  const port = settings.smtp_port || 587;
  const username = settings.smtp_username?.trim() || '';
  const password = settings.smtp_password?.trim() || '';

  if (!hostname) {
    throw new Error("Serveur SMTP manquant");
  }

  const isLocalhost = hostname === "localhost" || hostname === "127.0.0.1";
  if (isLocalhost) {
    throw new Error("Impossible d'utiliser localhost. Utilisez un serveur SMTP accessible sur Internet.");
  }

  if (!username || !password) {
    throw new Error("Nom d'utilisateur ou mot de passe SMTP manquant");
  }

  const useTLS = settings.smtp_encryption !== "none";

  const connectionConfig: any = {
    hostname: hostname,
    port: port,
    tls: useTLS,
  };

  if (username && password) {
    connectionConfig.auth = {
      username: username,
      password: password,
    };
  }

  const client = new SMTPClient({
    connection: connectionConfig,
  });

  await client.send({
    from: `${settings.from_name} <${settings.from_email}>`,
    to: to,
    subject: subject,
    content: textContent,
    html: htmlContent,
  });

  await client.close();
}

async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hmac(key: Uint8Array, message: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(message));
  const hashArray = Array.from(new Uint8Array(signature));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function getSignatureKey(key: string, dateStamp: string, regionName: string, serviceName: string): Promise<Uint8Array> {
  const kDate = await hmacBinary(new TextEncoder().encode(`AWS4${key}`), dateStamp);
  const kRegion = await hmacBinary(kDate, regionName);
  const kService = await hmacBinary(kRegion, serviceName);
  const kSigning = await hmacBinary(kService, 'aws4_request');
  return kSigning;
}

async function hmacBinary(key: Uint8Array, message: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(message));
  return new Uint8Array(signature);
}
