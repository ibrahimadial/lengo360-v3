import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface RequestBody {
  companyId: string;
  to: string;
  subject: string;
  content: string;
  html?: string;
  replyTo?: string;
  inReplyTo?: string;
  source?: 'crm' | 'campaign' | 'manual' | 'integration';
  campaignId?: string;
  attachments?: Array<{
    filename: string;
    content: string;
    encoding?: string;
  }>;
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
      throw new Error("Missing authorization header");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const token = authHeader.replace("Bearer ", "").trim();

    // Vérifier si c'est un appel avec le service role key (depuis une autre edge function)
    const isServiceRoleCall = token === supabaseServiceKey.trim();

    // Si ce n'est pas un appel service role, vérifier l'authentification utilisateur
    if (!isServiceRoleCall) {
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);

      if (authError || !user) {
        console.error("Auth error:", authError?.message);
        throw new Error("Unauthorized: " + (authError?.message || "Invalid token"));
      }
    } else {
      console.log("Service role call detected - bypassing user auth");
    }

    const { companyId, to, subject, content, html, replyTo, inReplyTo, source, campaignId, attachments }: RequestBody = await req.json();

    if (!companyId || !to || !subject || !content) {
      throw new Error("Missing required fields: companyId, to, subject, and content are required");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      throw new Error("Invalid recipient email address format");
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

    const htmlContent = html || content.split("\n").map((line) =>
      line.trim() ? `<p>${line}</p>` : "<br>"
    ).join("");

    // Si le HTML est déjà complet, ne pas ajouter de wrapper
    let fullHtml = htmlContent;
    if (!htmlContent.includes('<!DOCTYPE html>') && !htmlContent.includes('<html')) {
      fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background-color: #ffffff;">
    ${htmlContent}
  </div>
</body>
</html>`;
    }

    const effectiveReplyTo = replyTo || settings.reply_to;


    let messageId = null;

    try {
      if (settings.active_provider === 'amazon_ses') {
        messageId = await sendWithAmazonSES(settings, to, subject, content, fullHtml, effectiveReplyTo, attachments);
      } else if (settings.active_provider === 'elastic_email') {
        messageId = await sendWithElasticEmail(settings, to, subject, content, fullHtml, effectiveReplyTo, attachments);
      } else if (settings.active_provider === 'custom') {
        messageId = await sendWithSMTP(settings, to, subject, content, fullHtml, effectiveReplyTo, inReplyTo, attachments);
      } else {
        throw new Error(`Fournisseur d'email non supporté: ${settings.active_provider}`);
      }

      const emailData: any = {
        company_id: companyId,
        from_email: settings.from_email,
        to_email: to,
        subject: subject,
        body: content,
        direction: "outbound",
        status: "sent",
        sent_at: new Date().toISOString(),
        source: source || 'manual',
      };

      if (campaignId) {
        emailData.campaign_id = campaignId;
      }

      const { error: insertError } = await supabase
        .from("crm_emails")
        .insert(emailData);

      if (insertError) {
      }


      return new Response(
        JSON.stringify({
          success: true,
          message: "Email envoyé avec succès",
          messageId: messageId,
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    } catch (sendError: any) {
      throw new Error(sendError.message || "Erreur d'envoi d'email");
    }
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Erreur lors de l'envoi de l'email",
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
  htmlContent: string,
  replyTo?: string,
  attachments?: any[]
) {
  if (!settings.aws_access_key_id || !settings.aws_secret_access_key || !settings.aws_region) {
    throw new Error("Configuration Amazon SES incomplète");
  }

  const endpoint = `https://email.${settings.aws_region}.amazonaws.com`;
  const service = 'ses';
  const host = `email.${settings.aws_region}.amazonaws.com`;

  const message: any = {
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

  if (replyTo && replyTo.trim() !== '') {
    message['ReplyToAddresses'] = [replyTo];
  }

  const params = new URLSearchParams();
  params.append('Action', 'SendEmail');
  params.append('Version', '2010-12-01');
  params.append('Source', message.Source);
  params.append('Destination.ToAddresses.member.1', to);
  params.append('Message.Subject.Data', subject);
  params.append('Message.Body.Text.Data', textContent);
  params.append('Message.Body.Html.Data', htmlContent);

  if (replyTo && replyTo.trim() !== '') {
    params.append('ReplyToAddresses.member.1', replyTo);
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

  return `ses-${Date.now()}`;
}

async function sendWithElasticEmail(
  settings: any,
  to: string,
  subject: string,
  textContent: string,
  htmlContent: string,
  replyTo?: string,
  attachments?: any[]
) {
  if (!settings.elastic_email_api_key) {
    throw new Error("Clé API Elastic Email manquante");
  }

  const payload: any = {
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

  if (replyTo && replyTo.trim() !== '') {
    payload.Content['ReplyTo'] = replyTo;
  }

  if (attachments && attachments.length > 0) {
    payload.Content['Attachments'] = attachments;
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

  const result = await response.json();
  return result.TransactionID || `elastic-${Date.now()}`;
}

async function sendWithSMTP(
  settings: any,
  to: string,
  subject: string,
  textContent: string,
  htmlContent: string,
  replyTo?: string,
  inReplyTo?: string,
  attachments?: any[]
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

  const mailOptions: any = {
    from: `${settings.from_name} <${settings.from_email}>`,
    to: to,
    subject: subject,
    content: textContent,
    html: htmlContent,
  };

  if (replyTo && replyTo.trim() !== '') {
    mailOptions.replyTo = replyTo;
  }

  if (inReplyTo) {
    mailOptions.inReplyTo = inReplyTo;
    mailOptions.references = inReplyTo;
  }

  if (attachments && attachments.length > 0) {
    mailOptions.attachments = attachments;
  }

  await client.send(mailOptions);
  await client.close();

  return `smtp-${Date.now()}`;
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
