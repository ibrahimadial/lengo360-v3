import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const { user_id, requesting_user_id } = await req.json();

    if (!user_id || !requesting_user_id) {
      return new Response(
        JSON.stringify({ error: 'user_id et requesting_user_id sont requis' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: requestingProfile, error: profileError } = await supabase
      .from('profiles')
      .select('company_id, role:roles(is_admin)')
      .eq('id', requesting_user_id)
      .maybeSingle();

    if (profileError || !requestingProfile) {
      return new Response(
        JSON.stringify({ error: 'Utilisateur demandeur non trouvé' }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: targetProfile, error: targetError } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user_id)
      .maybeSingle();

    if (targetError || !targetProfile) {
      return new Response(
        JSON.stringify({ error: 'Utilisateur cible non trouvé' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (requestingProfile.company_id !== targetProfile.company_id) {
      return new Response(
        JSON.stringify({ error: 'Vous ne pouvez supprimer que les utilisateurs de votre propre entreprise' }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (user_id === requesting_user_id) {
      return new Response(
        JSON.stringify({ error: 'Vous ne pouvez pas supprimer votre propre compte' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Check if auth user exists
    const { data: authUser } = await supabase.auth.admin.getUserById(user_id);

    // Delete email verifications first
    await supabase
      .from('email_verifications')
      .delete()
      .eq('user_id', user_id);

    // Delete user sessions
    await supabase
      .from('user_sessions')
      .delete()
      .eq('user_id', user_id);

    // Delete profile
    await supabase
      .from('profiles')
      .delete()
      .eq('id', user_id);

    // Delete role
    await supabase
      .from('roles')
      .delete()
      .eq('user_id', user_id);

    // Delete auth user if exists
    if (authUser?.user) {
      const { error: deleteError } = await supabase.auth.admin.deleteUser(user_id);
      if (deleteError) {
        console.error('Error deleting auth user:', deleteError);
      }
    }

    return new Response(
      JSON.stringify({ success: true }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
