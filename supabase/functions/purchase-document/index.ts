import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface PurchaseRequest {
  document_id: string;
  company_id: string;
  amount: number;
  currency: string;
  phone_number?: string;
}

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

    const { document_id, company_id, amount, currency, phone_number }: PurchaseRequest = await req.json();

    if (!document_id || !company_id || !amount) {
      throw new Error('Missing required fields');
    }

    if (!phone_number) {
      throw new Error('Phone number is required');
    }

    // Format phone number: remove + and spaces, ensure it starts with 224
    let cleanPhone = phone_number.replace(/[^0-9]/g, '');

    // If it doesn't start with 224, add it (assuming Guinea numbers)
    if (!cleanPhone.startsWith('224')) {
      cleanPhone = '224' + cleanPhone;
    }

    // Validate Guinea phone format (224 + 9 digits = 12 digits total)
    if (cleanPhone.length !== 12) {
      throw new Error(`Invalid phone number format. Expected: 224XXXXXXXXX (12 digits), got ${cleanPhone.length} digits: ${cleanPhone}`);
    }


    // Vérifier s'il existe un achat récent (< 15 minutes) avec le même montant pour éviter les duplications Orange Money
    // Orange Money refuse les transactions avec le même numéro et le même montant dans un court laps de temps
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const roundedAmount = Math.round(amount);

    const { data: recentPurchases, error: recentError } = await supabase
      .from('document_purchases')
      .select('*')
      .eq('purchased_by', user.id)
      .eq('payment_status', 'pending')
      .gte('created_at', fifteenMinutesAgo)
      .order('created_at', { ascending: false });


    // Vérifier s'il y a une transaction avec le même montant arrondi (dans une marge de ±2 GNF)
    const duplicateAmountPurchase = recentPurchases?.find(p => {
      const diff = Math.abs(Math.round(p.amount) - roundedAmount);
      return diff <= 2;
    });

    // Variable pour déterminer la variation à appliquer
    let amountVariation = Math.floor(Math.random() * 3); // Par défaut 0-2 GNF

    if (duplicateAmountPurchase) {

      // Si c'est exactement le même document, retourner la transaction existante
      if (duplicateAmountPurchase.document_id === document_id) {
        return new Response(
          JSON.stringify({
            success: true,
            message: 'Une transaction est déjà en cours pour ce document. Veuillez vérifier son statut.',
            reference: duplicateAmountPurchase.payment_reference,
            purchase_id: duplicateAmountPurchase.id,
            existing_transaction: true
          }),
          {
            headers: {
              ...corsHeaders,
              'Content-Type': 'application/json',
            },
          }
        );
      }

      // Si c'est un document différent mais même montant, appliquer une variation plus importante
      // Variation de 3 à 10 GNF pour éviter totalement la détection de duplicate par Orange Money
      amountVariation = 3 + Math.floor(Math.random() * 8);
    }

    const { data: document, error: docError } = await supabase
      .from('document_templates')
      .select('*')
      .eq('id', document_id)
      .maybeSingle();

    if (docError || !document) {
      throw new Error('Document not found');
    }

    const { data: company, error: companyError } = await supabase
      .from('companies')
      .select('name, country')
      .eq('id', company_id)
      .maybeSingle();

    if (companyError || !company) {
      throw new Error('Company not found');
    }

    const { data: lengoPaySettings, error: settingsError } = await supabase
      .from('lengo_pay_settings')
      .select('*')
      .eq('enabled', true)
      .maybeSingle();

    if (settingsError || !lengoPaySettings) {
      throw new Error('LengoPay not configured');
    }

    if (!lengoPaySettings.license_key || !lengoPaySettings.site_id) {
      throw new Error('LengoPay settings incomplete');
    }

    // Créer une référence unique avec timestamp précis
    const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    const reference = `DOC-${uniqueId}`;

    // Appliquer la variation au montant pour éviter la détection de transaction duplicate par Orange Money
    const finalAmount = roundedAmount + amountVariation;


    const { data: purchase, error: purchaseError } = await supabase
      .from('document_purchases')
      .insert({
        document_id,
        company_id,
        purchased_by: user.id,
        amount: finalAmount,
        currency,
        payment_method: 'lengo_pay',
        payment_reference: reference,
        payment_status: 'pending'
      })
      .select()
      .single();

    if (purchaseError) {
      throw new Error('Failed to create purchase record');
    }

    const callbackUrl = lengoPaySettings.callback_url || `${supabaseUrl}/functions/v1/lengo-pay-webhook`;

    // Extract local number (without 224 prefix) - LengoPay expects 9 digits only
    const localPhone = cleanPhone.substring(3); // Remove "224" prefix, keep 9 digits

    // Determine type_account based on phone prefix
    let type_account = 'lp-momo-gn';
    const prefix = localPhone.substring(0, 3); // Get the first 3 digits of local number
    if (['620', '621', '622', '623'].includes(prefix)) {
      type_account = 'lp-om-gn';
    } else if (['660', '661', '662', '663', '664'].includes(prefix)) {
      type_account = 'lp-momo-gn';
    }


    const lengoPayPayload = {
      amount: finalAmount.toString(),
      currency: currency || 'GNF',
      websiteid: lengoPaySettings.site_id,
      type_account: type_account,
      account: localPhone, // Send only 9 digits without country code
      callback_url: callbackUrl,
      custom_data: JSON.stringify({
        purchase_id: purchase.id,
        document_id,
        company_id,
        reference: reference,
        type: 'document_purchase'
      })
    };

    const apiUrl = `${lengoPaySettings.base_url}/api/v2/payments`;
    const lengoPayAuth = `Basic ${lengoPaySettings.license_key}`;

    const lengoPayResponse = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': lengoPayAuth,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(lengoPayPayload)
    });

    const responseText = await lengoPayResponse.text();

    if (!lengoPayResponse.ok) {
      throw new Error(`LengoPay API Error (${lengoPayResponse.status}): ${responseText}`);
    }

    const lengoPayResult = JSON.parse(responseText);

    // Récupérer le pay_id de LengoPay et le stocker dans la purchase
    const pay_id = lengoPayResult.pay_id;
    if (pay_id) {
      await supabase
        .from('document_purchases')
        .update({
          payment_reference: pay_id // Mettre à jour avec le pay_id de LengoPay
        })
        .eq('id', purchase.id);
    }

    // LengoPay peut retourner différents formats de réponse
    // Check for payment_url, url, or redirect_url
    const paymentUrl = lengoPayResult.payment_url || lengoPayResult.url || lengoPayResult.redirect_url;

    if (paymentUrl) {
      return new Response(
        JSON.stringify({
          success: true,
          payment_url: paymentUrl,
          reference: pay_id || reference,
          purchase_id: purchase.id
        }),
        {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    // Si pas d'URL mais que la requête a réussi (paiement direct)
    if (lengoPayResult.success || lengoPayResult.status === 'SUCCESS') {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Payment initiated successfully',
          reference: pay_id || reference,
          purchase_id: purchase.id,
          direct_payment: true
        }),
        {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    // Log the full response for debugging
    throw new Error(`No payment URL in response. Response: ${JSON.stringify(lengoPayResult)}`);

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
