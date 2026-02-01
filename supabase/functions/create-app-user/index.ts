import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';
import { getWelcomeEmailHTML } from '../_shared/emailTemplates.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const body = await req.json();
    console.log('📥 Request received:', JSON.stringify(body, null, 2));

    const { email, first_name, last_name, phone, company_id, department_id, role_id, is_active, requesting_user_id, employee_id } = body;

    if (!email || !first_name || !last_name || !company_id || !requesting_user_id) {
      console.error('❌ Missing required fields:', { email, first_name, last_name, company_id, requesting_user_id });
      return new Response(
        JSON.stringify({ error: 'Email, first_name, last_name, company_id et requesting_user_id sont requis' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('✅ All required fields present');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const randomPassword = Math.random().toString(36).slice(-12) + Math.random().toString(36).toUpperCase().slice(-4);

    console.log('🔍 Checking if user exists with email:', email);
    const { data: authUserCheck } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    console.log('📊 Auth user check result:', authUserCheck);

    let existingAuthUser = null;
    if (authUserCheck) {
      try {
        const { data: userData } = await supabase.auth.admin.getUserById(authUserCheck.id);
        existingAuthUser = userData?.user || null;
      } catch (e) {
        existingAuthUser = null;
      }
    }

    const { data: existingEmailProfile } = await supabase
      .from('profiles')
      .select('id, company_id, employee_id')
      .eq('email', email)
      .maybeSingle();

    if (existingAuthUser && existingEmailProfile && existingEmailProfile.employee_id === null) {
      if (existingEmailProfile.company_id !== company_id) {
        return new Response(
          JSON.stringify({ error: 'Un utilisateur avec cet email existe déjà dans une autre entreprise' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const { error: passwordError } = await supabase.auth.admin.updateUserById(
        existingEmailProfile.id,
        { password: randomPassword }
      );

      if (passwordError) {
        console.error('❌ Password update error:', passwordError);
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          first_name,
          last_name,
          phone: phone || null,
          role_id: role_id || null,
          is_active: is_active !== undefined ? is_active : true,
          employee_id: employee_id || null,
          force_password_change: true,
          temp_password: randomPassword
        })
        .eq('id', existingEmailProfile.id);

      if (updateError) {
        return new Response(
          JSON.stringify({ error: 'Erreur lors de la mise à jour du profil existant: ' + updateError.message }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      try {
        const { data: companyData } = await supabase
          .from('companies')
          .select('name')
          .eq('id', company_id)
          .maybeSingle();

        const welcomeHTML = getWelcomeEmailHTML({
          firstName: first_name,
          lastName: last_name,
          email: email,
          temporaryPassword: randomPassword,
          loginUrl: `${Deno.env.get('APP_URL') || 'https://app.lengo360.com'}/login`,
          companyName: companyData?.name
        });

        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseKey}`,
          },
          body: JSON.stringify({
            to: email,
            subject: 'Bienvenue sur Lengo360 - Vos identifiants de connexion',
            content: `Bienvenue ${first_name} ${last_name}! Un compte utilisateur a été créé pour vous sur la plateforme Lengo360.`,
            html: welcomeHTML,
            companyId: company_id
          })
        });

        if (!emailResponse.ok) {
          console.error('❌ Email sending failed');
        }
      } catch (emailError) {
        console.error('❌ Email sending error:', emailError);
      }

      return new Response(
        JSON.stringify({
          success: true,
          user: {
            id: existingEmailProfile.id,
            email,
            first_name,
            last_name,
            phone
          },
          temp_password: randomPassword,
          message: 'Utilisateur créé avec succès. Un email avec le mot de passe temporaire a été envoyé.'
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (existingAuthUser && existingEmailProfile && existingEmailProfile.employee_id !== null) {
      if (existingEmailProfile.company_id !== company_id) {
        return new Response(
          JSON.stringify({ error: 'Un utilisateur avec cet email existe déjà dans une autre entreprise' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const { error: passwordError } = await supabase.auth.admin.updateUserById(
        existingEmailProfile.id,
        { password: randomPassword }
      );

      if (passwordError) {
        console.error('❌ Password update error:', passwordError);
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          first_name,
          last_name,
          phone: phone || null,
          role_id: role_id || null,
          is_active: is_active !== undefined ? is_active : true,
          employee_id: employee_id || null,
          force_password_change: true,
          temp_password: randomPassword
        })
        .eq('id', existingEmailProfile.id);

      if (updateError) {
        return new Response(
          JSON.stringify({ error: 'Erreur lors de la mise à jour du profil existant: ' + updateError.message }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      try {
        const { data: companyData } = await supabase
          .from('companies')
          .select('name')
          .eq('id', company_id)
          .maybeSingle();

        const welcomeHTML = getWelcomeEmailHTML({
          firstName: first_name,
          lastName: last_name,
          email: email,
          temporaryPassword: randomPassword,
          loginUrl: `${Deno.env.get('APP_URL') || 'https://app.lengo360.com'}/login`,
          companyName: companyData?.name
        });

        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseKey}`,
          },
          body: JSON.stringify({
            to: email,
            subject: 'Bienvenue sur Lengo360 - Vos identifiants de connexion',
            content: `Bienvenue ${first_name} ${last_name}! Un compte utilisateur a été créé pour vous sur la plateforme Lengo360.`,
            html: welcomeHTML,
            companyId: company_id
          })
        });

        if (!emailResponse.ok) {
          console.error('❌ Email sending failed');
        }
      } catch (emailError) {
        console.error('❌ Email sending error:', emailError);
      }

      return new Response(
        JSON.stringify({
          success: true,
          user: {
            id: existingEmailProfile.id,
            email,
            first_name,
            last_name,
            phone
          },
          temp_password: randomPassword,
          message: 'Utilisateur créé avec succès. Un email avec le mot de passe temporaire a été envoyé.'
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (existingEmailProfile && !existingAuthUser) {
      if (existingEmailProfile.company_id !== company_id) {
        return new Response(
          JSON.stringify({ error: 'Un profil avec cet email existe déjà dans une autre entreprise' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    console.log('🔍 Fetching requesting user profile:', requesting_user_id);
    const { data: requestingProfile, error: profileError } = await supabase
      .from('profiles')
      .select('company_id, role:roles(is_admin)')
      .eq('id', requesting_user_id)
      .maybeSingle();

    console.log('📊 Requesting profile result:', { requestingProfile, profileError });

    if (profileError || !requestingProfile) {
      console.error('❌ Requesting profile error:', profileError?.message);
      return new Response(
        JSON.stringify({ error: 'Utilisateur demandeur non trouvé: ' + (profileError?.message || 'Profile not found') }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (requestingProfile.company_id !== company_id) {
      return new Response(
        JSON.stringify({ error: 'Vous ne pouvez créer des utilisateurs que pour votre propre entreprise' }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    let authUserId = existingEmailProfile?.id;

    if (!existingAuthUser) {
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email,
        password: randomPassword,
        email_confirm: true,
        user_metadata: {
          first_name,
          last_name,
          phone: phone || '',
          company_id
        }
      });

      if (authError) {
        let errorMessage = authError.message;
        if (errorMessage.includes('already registered') || errorMessage.includes('email already exists')) {
          errorMessage = 'Un utilisateur avec cet email existe déjà';
        }

        return new Response(
          JSON.stringify({ error: errorMessage }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (!authData.user) {
        return new Response(
          JSON.stringify({ error: 'Échec de la création de l\'utilisateur' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      authUserId = authData.user.id;
    }

    const { data: checkProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', authUserId!)
      .maybeSingle();

    if (!checkProfile) {
      const { error: profileInsertError } = await supabase
        .from('profiles')
        .insert({
          id: authUserId!,
          first_name,
          last_name,
          email,
          phone: phone || null,
          company_id,
          role_id: role_id || null,
          is_active: is_active !== undefined ? is_active : true,
          employee_id: employee_id || null,
          role: 'user',
          force_password_change: true,
          temp_password: randomPassword
        });

      if (profileInsertError) {
        console.error('❌ Profile insert error:', profileInsertError);
        if (authUserId && !existingEmailProfile) {
          await supabase.auth.admin.deleteUser(authUserId);
        }
        return new Response(
          JSON.stringify({ error: 'Erreur lors de la création du profil: ' + profileInsertError.message }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
      console.log('✅ Profile created successfully');
    } else {
      const { error: profileUpdateError } = await supabase
        .from('profiles')
        .update({
          role_id: role_id || null,
          is_active: is_active !== undefined ? is_active : true,
          employee_id: employee_id || null,
          force_password_change: true,
          temp_password: randomPassword
        })
        .eq('id', authUserId!);

      if (profileUpdateError) {
        return new Response(
          JSON.stringify({ error: 'Erreur lors de la mise à jour du profil: ' + profileUpdateError.message }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    console.log('📤 Sending email to:', email);
    console.log('📤 Company ID:', company_id);

    try {
      const emailPayload = {
        to: email,
        subject: 'Bienvenue sur Lengo360 - Vos identifiants de connexion',
        content: `Bienvenue ${first_name} ${last_name}! Un compte utilisateur a été créé pour vous sur la plateforme Lengo360.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #2563eb;">Bienvenue ${first_name} ${last_name}!</h2>
            <p>Un compte utilisateur a été créé pour vous sur la plateforme Lengo360.</p>

            <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #1f2937;">Vos identifiants de connexion :</h3>
              <p style="margin: 10px 0;"><strong>Email :</strong> ${email}</p>
              <p style="margin: 10px 0;"><strong>Mot de passe temporaire :</strong> <span style="font-family: monospace; background-color: #fff; padding: 5px 10px; border-radius: 4px; font-size: 16px;">${randomPassword}</span></p>
            </div>

            <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
              <p style="margin: 0; color: #92400e;"><strong>Important :</strong> Pour des raisons de sécurité, vous devrez changer ce mot de passe lors de votre première connexion.</p>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${Deno.env.get('APP_URL') || 'https://app.lengo360.com'}/login" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Se connecter maintenant
              </a>
            </div>

            <p style="color: #666; font-size: 14px; margin-top: 30px;">Conservez ce mot de passe en lieu sûr jusqu'à votre première connexion.</p>
            <p style="color: #666; font-size: 14px;">Si vous n'avez pas demandé la création de ce compte, veuillez contacter votre administrateur.</p>
          </div>
        `,
        companyId: company_id
      };

      console.log('📦 Email payload prepared');

      const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify(emailPayload)
      });

      console.log('📬 Email response status:', emailResponse.status);

      if (!emailResponse.ok) {
        const errorText = await emailResponse.text();
        console.error('❌ Email sending failed:', errorText);
      } else {
        const responseData = await emailResponse.json();
        console.log('✅ Email sent successfully:', responseData);
      }
    } catch (emailError) {
      console.error('❌ Email sending error:', emailError);
      console.error('Error details:', emailError?.message);
    }

    return new Response(
      JSON.stringify({
        success: true,
        user: {
          id: authUserId,
          email: email,
          first_name,
          last_name,
          phone
        },
        message: 'Utilisateur créé avec succès. Un email avec le mot de passe temporaire a été envoyé.'
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('❌ Unexpected error:', error);
    console.error('Error stack:', error?.stack);
    return new Response(
      JSON.stringify({
        error: 'Database error creating new user: ' + (error?.message || 'Unknown error'),
        details: error?.stack || 'No stack trace available'
      }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
