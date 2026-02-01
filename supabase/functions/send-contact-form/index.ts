import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ContactFormData {
  to: string;
  subject: string;
  html: string;
  name: string;
  email: string;
  phone?: string;
  country: string;
  messageText: string;
  turnstileToken?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        {
          status: 405,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const formData: ContactFormData = await req.json();

    if (!formData.to || !formData.subject || !formData.name || !formData.email || !formData.messageText) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Champs requis manquants : to, subject, name, email, messageText"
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

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: settings, error: settingsError } = await supabase
      .from("platform_settings")
      .select("*")
      .maybeSingle();

    if (settingsError || !settings) {
      throw new Error("Paramètres de la plateforme non trouvés");
    }

    if (settings.turnstile_enabled && formData.turnstileToken) {
      if (!settings.turnstile_secret_key) {
        throw new Error("Clé secrète Turnstile manquante");
      }

      const turnstileResponse = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            secret: settings.turnstile_secret_key,
            response: formData.turnstileToken,
          }),
        }
      );

      const turnstileResult = await turnstileResponse.json();

      if (!turnstileResult.success) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Échec de la vérification de sécurité. Veuillez réessayer.",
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
    }

    if (!settings.email_provider || settings.email_provider === 'none') {
      throw new Error("Aucun fournisseur d'email actif");
    }

    if (!settings.sender_email || !settings.sender_name) {
      throw new Error("Informations d'expéditeur manquantes");
    }

    const textContent = `
Nouveau message de contact depuis Lengo360

Nom: ${formData.name}
Email: ${formData.email}
${formData.phone ? `Téléphone: ${formData.phone}` : ''}
Pays: ${formData.country}

Message:
${formData.messageText}

---
Envoyé le ${new Date().toLocaleString('fr-FR')}
    `.trim();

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
          to: formData.to,
          subject: formData.subject,
          bodyHtml: formData.html,
          bodyText: textContent,
          replyTo: formData.email,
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

      await supabase
        .from("contact_messages")
        .insert({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          country: formData.country,
          subject: formData.subject,
          message: formData.messageText,
          status: 'new'
        });

      return new Response(
        JSON.stringify({
          success: true,
          message: "Votre message a été envoyé avec succès. Nous vous répondrons dans les plus brefs délais.",
        }),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    } else if (settings.email_provider === 'amazon_ses') {
      throw new Error("Amazon SES n'est pas encore implémenté pour le formulaire de contact");
    } else {
      throw new Error(`Fournisseur d'email non supporté: ${settings.email_provider}`);
    }
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Erreur lors de l'envoi du message",
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
