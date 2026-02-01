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

    const payload = await req.json();

    const { pay_id, status, amount, message, account, order_id, reference: ref, custom_data } = payload;

    // Essayer de trouver la référence dans différents champs
    let reference = order_id || pay_id || ref;
    let purchaseId = null;

    // Si on a custom_data avec la référence
    if (custom_data) {
      try {
        const customDataObj = typeof custom_data === 'string' ? JSON.parse(custom_data) : custom_data;

        if (customDataObj.reference) {
          reference = customDataObj.reference;
        }
        if (customDataObj.purchase_id) {
          purchaseId = customDataObj.purchase_id;
        }
      } catch (e) {
      }
    }

    let purchase = null;

    // Essayer d'abord par purchase_id si on l'a
    if (purchaseId) {
      const { data, error } = await supabase
        .from('document_purchases')
        .select('*')
        .eq('id', purchaseId)
        .maybeSingle();

      if (!error && data) {
        purchase = data;
      } else {
      }
    }

    // Sinon essayer par référence
    if (!purchase && reference) {
      const { data, error } = await supabase
        .from('document_purchases')
        .select('*')
        .eq('payment_reference', reference)
        .maybeSingle();

      if (!error && data) {
        purchase = data;
      } else {
      }
    }

    if (!purchase) {

      // Log toutes les purchases récentes pour debug
      const { data: recentPurchases } = await supabase
        .from('document_purchases')
        .select('id, payment_reference, payment_status, created_at')
        .order('created_at', { ascending: false })
        .limit(10);

      throw new Error(`Purchase not found. Tried purchaseId: ${purchaseId}, reference: ${reference}`);
    }


    if (purchase.payment_status === 'completed') {
      return new Response(
        JSON.stringify({ success: true, message: 'Already processed' }),
        {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    let paymentStatus = 'pending';
    if (status === 'success' || status === 'completed' || status === 'SUCCESS') {
      paymentStatus = 'completed';
    } else if (status === 'failed' || status === 'cancelled' || status === 'FAILED' || status === 'CANCELLED') {
      paymentStatus = 'failed';
    }

    const { error: updateError } = await supabase
      .from('document_purchases')
      .update({
        payment_status: paymentStatus,
        payment_reference: pay_id || reference
      })
      .eq('id', purchase.id);

    if (updateError) {
      throw new Error('Failed to update purchase');
    }

    if (paymentStatus === 'completed') {
      const { error: accessError } = await supabase
        .from('document_access')
        .insert({
          document_id: purchase.document_id,
          company_id: purchase.company_id,
          granted_by: purchase.purchased_by,
          access_type: 'purchased'
        });

      if (accessError) {
      }

      const { error: incrementError } = await supabase.rpc('increment_document_downloads', {
        doc_id: purchase.document_id
      });

      if (incrementError) {
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Payment processed successfully',
        payment_status: paymentStatus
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
