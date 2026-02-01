import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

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

    const { testEmail } = await req.json();

    if (!testEmail) {
      throw new Error("Email de test requis");
    }

    const { data: settings, error: settingsError } = await supabase
      .from("platform_settings")
      .select("*")
      .maybeSingle();

    if (settingsError || !settings) {
      throw new Error("Paramètres email non trouvés");
    }

    if (!settings.email_provider || settings.email_provider === 'none') {
      throw new Error("Aucun fournisseur d'email actif");
    }

    if (!settings.sender_email || !settings.sender_name) {
      throw new Error("Informations d'expéditeur manquantes");
    }

    const emailContent = `Bonjour,\n\nCeci est un email de test envoyé depuis le portail d'administration Lengo360 pour vérifier votre configuration email.\n\nSi vous recevez cet email, votre configuration est correcte !\n\nFournisseur: ${settings.email_provider}\n\nCordialement,\nL'équipe Lengo360`;

    if (settings.email_provider === 'elastic_email' || settings.email_provider === 'elastic_mail') {
      if (!settings.elastic_email_api_key) {
        throw new Error("Clé API Elastic Email manquante");
      }


      const elasticMailResponse = await fetch("https://api.elasticemail.com/v2/email/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          apikey: settings.elastic_email_api_key,
          from: settings.sender_email,
          fromName: settings.sender_name,
          to: testEmail,
          subject: "Test de configuration Elastic Email - Portail Lengo360",
          bodyText: emailContent,
        }),
      });

      const result = await elasticMailResponse.text();

      let jsonResult;
      try {
        jsonResult = JSON.parse(result);
      } catch (e) {
        throw new Error(`Réponse invalide d'Elastic Email: ${result}`);
      }

      if (!elasticMailResponse.ok || !jsonResult.success) {
        const errorMsg = jsonResult.error || result || "Erreur Elastic Email";
        throw new Error(`Elastic Email: ${errorMsg}`);
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: "Email de test envoyé avec succès via Elastic Email"
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    } else if (settings.email_provider === 'amazon_ses') {
      if (!settings.aws_access_key_id || !settings.aws_secret_access_key) {
        throw new Error("Identifiants Amazon SES manquants");
      }


      const AWS4 = {
        sign: async (request: any, credentials: any) => {
          const encoder = new TextEncoder();
          const algorithm = 'AWS4-HMAC-SHA256';
          const service = 'ses';
          const region = credentials.region;
          const date = request.datetime.substring(0, 8);
          
          const credentialScope = `${date}/${region}/${service}/aws4_request`;
          
          const getSignatureKey = async (key: string, dateStamp: string, regionName: string, serviceName: string) => {
            const kDate = await crypto.subtle.importKey(
              'raw',
              encoder.encode('AWS4' + key),
              { name: 'HMAC', hash: 'SHA-256' },
              false,
              ['sign']
            );
            const kRegion = await crypto.subtle.sign(
              'HMAC',
              kDate,
              encoder.encode(dateStamp)
            );
            const kService = await crypto.subtle.sign(
              'HMAC',
              await crypto.subtle.importKey('raw', new Uint8Array(kRegion), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
              encoder.encode(regionName)
            );
            const kSigning = await crypto.subtle.sign(
              'HMAC',
              await crypto.subtle.importKey('raw', new Uint8Array(kService), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
              encoder.encode(serviceName)
            );
            return await crypto.subtle.sign(
              'HMAC',
              await crypto.subtle.importKey('raw', new Uint8Array(kSigning), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
              encoder.encode('aws4_request')
            );
          };
          
          const canonicalRequest = `POST\n/\n\nhost:${request.hostname}\nx-amz-date:${request.datetime}\n\nhost;x-amz-date\n${request.payloadHash}`;
          
          const stringToSign = `${algorithm}\n${request.datetime}\n${credentialScope}\n${await crypto.subtle.digest('SHA-256', encoder.encode(canonicalRequest)).then(h => Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join(''))}`;
          
          const signingKey = await getSignatureKey(credentials.secretAccessKey, date, region, service);
          const signature = Array.from(new Uint8Array(await crypto.subtle.sign(
            'HMAC',
            await crypto.subtle.importKey('raw', new Uint8Array(signingKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
            encoder.encode(stringToSign)
          ))).map(b => b.toString(16).padStart(2, '0')).join('');
          
          return `${algorithm} Credential=${credentials.accessKeyId}/${credentialScope}, SignedHeaders=host;x-amz-date, Signature=${signature}`;
        }
      };

      const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
      const region = settings.aws_region || 'us-east-1';
      const endpoint = `email.${region}.amazonaws.com`;
      
      const params = new URLSearchParams({
        'Action': 'SendEmail',
        'Source': `${settings.sender_name} <${settings.sender_email}>`,
        'Destination.ToAddresses.member.1': testEmail,
        'Message.Subject.Data': 'Test de configuration Amazon SES - Portail Lengo360',
        'Message.Body.Text.Data': emailContent,
      });

      const payload = params.toString();
      const payloadHash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload)))).map(b => b.toString(16).padStart(2, '0')).join('');

      const authorization = await AWS4.sign({
        hostname: endpoint,
        datetime: timestamp,
        payloadHash: payloadHash,
      }, {
        accessKeyId: settings.aws_access_key_id,
        secretAccessKey: settings.aws_secret_access_key,
        region: region,
      });

      const sesResponse = await fetch(`https://${endpoint}/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Host': endpoint,
          'X-Amz-Date': timestamp,
          'Authorization': authorization,
        },
        body: payload,
      });

      if (!sesResponse.ok) {
        const errorText = await sesResponse.text();
        throw new Error(`Erreur SES: ${errorText}`);
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: "Email de test envoyé avec succès via Amazon SES"
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    } else {
      throw new Error(`Fournisseur d'email non supporté: ${settings.email_provider}`);
    }
  } catch (error: any) {
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || "Erreur lors de l'envoi de l'email de test" 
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
