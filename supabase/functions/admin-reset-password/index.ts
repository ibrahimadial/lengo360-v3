import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(
        JSON.stringify({ error: 'Configuration manquante' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseAdmin = createClient(
      supabaseUrl,
      supabaseServiceKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    const { user_id, new_password } = await req.json();

    if (!user_id || !new_password) {
      return new Response(
        JSON.stringify({ error: 'user_id et new_password sont requis' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Utiliser l'API Admin de Supabase pour changer le mot de passe
    // C'est la méthode officielle qui garantit la compatibilité
    const { data, error } = await supabaseAdmin.auth.admin.updateUserById(
      user_id,
      { password: new_password }
    );

    if (error) {
      console.error('Error updating password:', error);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Erreur lors de la mise à jour du mot de passe',
          details: error.message
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Password updated successfully for user:', user_id);

    // Récupérer les informations du profil
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('first_name, last_name, email, company_id')
      .eq('id', user_id)
      .single();

    // Forcer le changement de mot de passe à la prochaine connexion
    await supabaseAdmin
      .from('profiles')
      .update({
        force_password_change: true,
        temp_password: new_password
      })
      .eq('id', user_id);

    // Envoyer l'email avec les nouveaux identifiants
    if (profile) {
      try {
        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            to: profile.email,
            subject: 'Réinitialisation de votre mot de passe Lengo360',
            content: `Bonjour ${profile.first_name} ${profile.last_name}! Votre mot de passe a été réinitialisé.`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #2563eb;">Bonjour ${profile.first_name} ${profile.last_name}!</h2>
                <p>Votre mot de passe a été réinitialisé par un administrateur.</p>

                <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <h3 style="margin-top: 0; color: #1f2937;">Vos nouveaux identifiants de connexion :</h3>
                  <p style="margin: 10px 0;"><strong>Email :</strong> ${profile.email}</p>
                  <p style="margin: 10px 0;"><strong>Nouveau mot de passe temporaire :</strong> <span style="font-family: monospace; background-color: #fff; padding: 5px 10px; border-radius: 4px; font-size: 16px;">${new_password}</span></p>
                </div>

                <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
                  <p style="margin: 0; color: #92400e;"><strong>Important :</strong> Pour des raisons de sécurité, vous devrez changer ce mot de passe lors de votre prochaine connexion.</p>
                </div>

                <div style="text-align: center; margin: 30px 0;">
                  <a href="${Deno.env.get('APP_URL') || 'https://app.lengo360.com'}/login" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
                    Se connecter maintenant
                  </a>
                </div>

                <p style="color: #666; font-size: 14px; margin-top: 30px;">Conservez ce mot de passe en lieu sûr jusqu'à votre prochaine connexion.</p>
                <p style="color: #666; font-size: 14px;">Si vous n'avez pas demandé cette réinitialisation, veuillez contacter votre administrateur immédiatement.</p>
              </div>
            `,
            companyId: profile.company_id
          })
        });

        if (!emailResponse.ok) {
          console.error('Failed to send email notification');
        }
      } catch (emailError) {
        console.error('Error sending email notification:', emailError);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Mot de passe mis à jour avec succès. Un email a été envoyé à l\'utilisateur.',
        temp_password: new_password,
        user: {
          id: data.user.id,
          email: data.user.email
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in admin-reset-password:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Erreur lors de la réinitialisation',
        details: error.message
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
