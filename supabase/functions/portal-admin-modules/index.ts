import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const { admin_id, action, company_id, module_code } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    if (!admin_id) {
      return new Response(
        JSON.stringify({ error: 'Admin ID required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: admin, error: adminError } = await supabase
      .from('platform_admin_credentials')
      .select('id')
      .eq('id', admin_id)
      .eq('is_active', true)
      .maybeSingle();

    if (adminError || !admin) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (action === 'list_modules') {
      const { data: modules, error: modulesError } = await supabase
        .from('available_modules')
        .select('*')
        .order('module_name');

      if (modulesError) throw modulesError;

      return new Response(
        JSON.stringify({ modules }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (action === 'list_company_modules') {
      if (!company_id) {
        return new Response(
          JSON.stringify({ error: 'Company ID required' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const { data: companyModules, error: cmError } = await supabase
        .from('company_modules')
        .select('*')
        .eq('company_id', company_id);

      if (cmError) throw cmError;

      return new Response(
        JSON.stringify({ company_modules: companyModules }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (action === 'toggle_module') {
      if (!company_id || !module_code) {
        return new Response(
          JSON.stringify({ error: 'Company ID and module code required' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const { data: existingModule, error: checkError } = await supabase
        .from('company_modules')
        .select('*')
        .eq('company_id', company_id)
        .eq('module_code', module_code)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existingModule) {
        const { error: updateError } = await supabase
          .from('company_modules')
          .update({ is_enabled: !existingModule.is_enabled })
          .eq('id', existingModule.id);

        if (updateError) throw updateError;

        return new Response(
          JSON.stringify({ success: true, enabled: !existingModule.is_enabled }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      } else {
        const { error: insertError } = await supabase
          .from('company_modules')
          .insert({
            company_id,
            module_code,
            is_enabled: true,
            enabled_by: admin_id
          });

        if (insertError) throw insertError;

        return new Response(
          JSON.stringify({ success: true, enabled: true }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      {
        status: 400,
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
