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
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { purchase_id } = await req.json();

    if (!purchase_id) {
      throw new Error('Missing purchase_id');
    }

    // Récupérer l'achat
    const { data: purchase, error: purchaseError } = await supabase
      .from('document_purchases')
      .select('*, document_templates(*)')
      .eq('id', purchase_id)
      .maybeSingle();

    if (purchaseError || !purchase) {
      throw new Error('Purchase not found');
    }

    // Si déjà complété, pas besoin de vérifier
    if (purchase.payment_status === 'completed') {
      return new Response(
        JSON.stringify({
          success: true,
          status: 'completed',
          purchase
        }),
        {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    // Récupérer les paramètres LengoPay
    const { data: lengoPaySettings, error: settingsError } = await supabase
      .from('lengo_pay_settings')
      .select('*')
      .eq('enabled', true)
      .maybeSingle();

    if (settingsError || !lengoPaySettings) {
      return new Response(
        JSON.stringify({
          success: true,
          status: purchase.payment_status,
          purchase
        }),
        {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    // Vérifier le statut avec l'API LengoPay
    try {
      const apiUrl = `${lengoPaySettings.base_url}/api/v2/payments/status`;
      const lengoPayAuth = `Basic ${lengoPaySettings.license_key}`;


      const statusResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': lengoPayAuth,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          reference: purchase.payment_reference
        })
      });

      if (statusResponse.ok) {
        const statusData = await statusResponse.json();

        // Vérifier le statut
        if (statusData.status === 'SUCCESS' || statusData.status === 'success' || statusData.status === 'completed') {
          // Mettre à jour le statut dans la base de données
          const { error: updateError } = await supabase
            .from('document_purchases')
            .update({
              payment_status: 'completed'
            })
            .eq('id', purchase_id);

          if (updateError) {
          }

          // Accorder l'accès au document
          const { error: accessError } = await supabase
            .from('document_access')
            .insert({
              document_id: purchase.document_id,
              company_id: purchase.company_id,
              granted_by: purchase.purchased_by,
              access_type: 'purchased'
            });

          if (accessError && accessError.code !== '23505') { // Ignorer les duplications
          }

          // Incrémenter le compteur de téléchargements
          const { error: incrementError } = await supabase.rpc('increment_document_downloads', {
            doc_id: purchase.document_id
          });

          if (incrementError) {
          }

          return new Response(
            JSON.stringify({
              success: true,
              status: 'completed',
              purchase: {
                ...purchase,
                payment_status: 'completed'
              }
            }),
            {
              headers: {
                ...corsHeaders,
                'Content-Type': 'application/json',
              },
            }
          );
        }
      }
    } catch (apiError) {
    }

    // Retourner le statut actuel de la DB
    return new Response(
      JSON.stringify({
        success: true,
        status: purchase.payment_status,
        purchase
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );

  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Internal server error'
      }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
