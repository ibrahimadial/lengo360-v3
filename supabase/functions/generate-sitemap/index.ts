import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders } from '../_shared/corsConfig.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Récupérer toutes les pages actives
    const { data: pages, error } = await supabase
      .from('seo_pages')
      .select('page_path, priority, change_frequency, last_modified')
      .eq('is_active', true)
      .order('page_path');

    if (error) {
      throw error;
    }

    // Récupérer la configuration du sitemap
    const { data: config } = await supabase
      .from('seo_sitemap_config')
      .select('domain, languages')
      .eq('is_active', true)
      .maybeSingle();

    const domain = config?.domain || 'https://lengo360.com';

    // Générer le XML du sitemap
    const urlset = pages?.map(page => {
      const lastmod = new Date(page.last_modified).toISOString().split('T')[0];

      return `  <url>
    <loc>${domain}${page.page_path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${page.change_frequency}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
    }).join('\n') || '';

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlset}
</urlset>`;

    // Mettre à jour la date de dernière génération
    await supabase
      .from('seo_sitemap_config')
      .update({ last_generated: new Date().toISOString() })
      .eq('is_active', true);

    return new Response(sitemap, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=3600'
      }
    });
  } catch (error) {
    console.error('Erreur génération sitemap:', error);
    return new Response(
      JSON.stringify({ error: 'Erreur lors de la génération du sitemap' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
