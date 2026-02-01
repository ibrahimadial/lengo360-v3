import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

interface WhatsAppMessageRequest {
  companyId: string;
  contactId?: string;
  phoneNumber: string;
  message: string;
  messageType?: 'text' | 'template';
  templateId?: string;
  templateVariables?: Record<string, string>;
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

    const requestData: WhatsAppMessageRequest = await req.json();
    const { companyId, contactId, phoneNumber, message, messageType = 'text', templateId, templateVariables } = requestData;

    if (!companyId || !phoneNumber || !message) {
      throw new Error('Missing required fields');
    }

    const { data: config, error: configError } = await supabase
      .from('crm_integration_settings')
      .select('api_credentials, is_active')
      .eq('company_id', companyId)
      .eq('integration_type', 'whatsapp')
      .maybeSingle();

    if (configError || !config) {
      throw new Error('WhatsApp integration not configured');
    }

    if (!config.is_active) {
      throw new Error('WhatsApp integration is not active');
    }

    const credentials = config.api_credentials as any;
    const { phoneNumberId, accessToken } = credentials;

    if (!phoneNumberId || !accessToken) {
      throw new Error('WhatsApp credentials are incomplete');
    }

    const cleanPhone = phoneNumber.replace(/[^0-9]/g, '');

    const whatsappApiUrl = `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`;
    const whatsappPayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: cleanPhone,
      type: 'text',
      text: {
        preview_url: false,
        body: message
      }
    };

    const whatsappResponse = await fetch(whatsappApiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(whatsappPayload),
    });

    const whatsappData = await whatsappResponse.json();

    if (!whatsappResponse.ok) {
      
      const { error: insertError } = await supabase
        .from('whatsapp_messages')
        .insert({
          company_id: companyId,
          contact_id: contactId,
          phone_number: phoneNumber,
          message_type: messageType,
          direction: 'outbound',
          content: message,
          status: 'failed',
          error_message: whatsappData.error?.message || 'Unknown error',
          created_by: user.id
        });

      if (insertError) {
      }

      throw new Error(whatsappData.error?.message || 'Failed to send WhatsApp message');
    }

    const whatsappMessageId = whatsappData.messages?.[0]?.id;

    const { data: savedMessage, error: saveError } = await supabase
      .from('whatsapp_messages')
      .insert({
        company_id: companyId,
        contact_id: contactId,
        phone_number: phoneNumber,
        message_type: messageType,
        direction: 'outbound',
        content: message,
        template_id: templateId,
        status: 'sent',
        whatsapp_message_id: whatsappMessageId,
        sent_at: new Date().toISOString(),
        created_by: user.id,
        metadata: {
          api_response: whatsappData
        }
      })
      .select()
      .single();

    if (saveError) {
      throw new Error('Message sent but failed to save to database');
    }

    if (templateId) {
      await supabase
        .from('whatsapp_templates')
        .update({ usage_count: supabase.rpc('increment', { x: 1 }) })
        .eq('id', templateId);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'WhatsApp message sent successfully',
        data: savedMessage,
        whatsapp_message_id: whatsappMessageId
      }),
      {
        status: 200,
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
        error: error.message || 'Internal server error',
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
