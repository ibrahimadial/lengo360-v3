import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { action, admin_id, article_id, article_data, category_data } = await req.json();

    if (!admin_id) {
      return new Response(
        JSON.stringify({ error: 'Admin ID required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify admin exists
    const { data: admin } = await supabase
      .from('platform_admins')
      .select('id')
      .eq('id', admin_id)
      .maybeSingle();

    if (!admin) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let result;

    switch (action) {
      case 'list_articles': {
        const { data, error } = await supabase
          .from('blog_articles')
          .select('*')
          .order('created_at', { ascending: false });
        
        if (error) throw error;
        result = { articles: data };
        break;
      }

      case 'list_categories': {
        const { data, error } = await supabase
          .from('blog_categories')
          .select('*')
          .order('name');
        
        if (error) throw error;
        result = { categories: data };
        break;
      }

      case 'create_article': {
        if (!article_data) {
          return new Response(
            JSON.stringify({ error: 'Article data required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const { data, error } = await supabase
          .from('blog_articles')
          .insert([article_data])
          .select()
          .single();
        
        if (error) throw error;
        result = { article: data };
        break;
      }

      case 'update_article': {
        if (!article_id || !article_data) {
          return new Response(
            JSON.stringify({ error: 'Article ID and data required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const { data, error } = await supabase
          .from('blog_articles')
          .update(article_data)
          .eq('id', article_id)
          .select()
          .single();
        
        if (error) throw error;
        result = { article: data };
        break;
      }

      case 'delete_article': {
        if (!article_id) {
          return new Response(
            JSON.stringify({ error: 'Article ID required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const { error } = await supabase
          .from('blog_articles')
          .delete()
          .eq('id', article_id);
        
        if (error) throw error;
        result = { success: true };
        break;
      }

      case 'create_category': {
        if (!category_data) {
          return new Response(
            JSON.stringify({ error: 'Category data required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const { data, error } = await supabase
          .from('blog_categories')
          .insert([category_data])
          .select()
          .single();
        
        if (error) throw error;
        result = { category: data };
        break;
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
