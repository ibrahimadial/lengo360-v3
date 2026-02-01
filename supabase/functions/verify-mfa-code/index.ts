import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/corsConfig.ts';

async function verifyTOTPCode(secret: string, code: string): Promise<boolean> {
  const base32Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const secretBytes: number[] = [];

  for (let i = 0; i < secret.length; i += 8) {
    let value = 0;
    for (let j = 0; j < 8 && i + j < secret.length; j++) {
      value = (value << 5) | base32Chars.indexOf(secret[i + j]);
    }
    for (let j = 4; j >= 0; j--) {
      secretBytes.push((value >> (j * 8)) & 0xFF);
    }
  }

  const timeStep = Math.floor(Date.now() / 1000 / 30);

  for (let offset = -1; offset <= 1; offset++) {
    const time = timeStep + offset;
    const timeBytes = new Uint8Array(8);
    for (let i = 7; i >= 0; i--) {
      timeBytes[i] = time & 0xFF;
    }

    const key = await crypto.subtle.importKey(
      'raw',
      new Uint8Array(secretBytes),
      { name: 'HMAC', hash: 'SHA-1' },
      false,
      ['sign']
    );

    const signature = await crypto.subtle.sign('HMAC', key, timeBytes);
    const signatureArray = new Uint8Array(signature);

    const offset_value = signatureArray[signatureArray.length - 1] & 0x0F;
    const truncated = (
      ((signatureArray[offset_value] & 0x7F) << 24) |
      ((signatureArray[offset_value + 1] & 0xFF) << 16) |
      ((signatureArray[offset_value + 2] & 0xFF) << 8) |
      (signatureArray[offset_value + 3] & 0xFF)
    );

    const otp = (truncated % 1000000).toString().padStart(6, '0');

    if (otp === code) {
      return true;
    }
  }

  return false;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { user_id, code, code_type } = await req.json();

    if (!user_id || !code) {
      return new Response(
        JSON.stringify({ error: 'Paramètres manquants' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || 'unknown';

    // Vérifier le code de récupération
    if (code_type === 'recovery') {
      const { data: recoveryCode } = await supabase
        .from('user_recovery_codes')
        .select('*')
        .eq('user_id', user_id)
        .eq('code_hash', code.toUpperCase())
        .eq('is_used', false)
        .single();

      if (recoveryCode) {
        await supabase
          .from('user_recovery_codes')
          .update({ is_used: true, used_at: new Date().toISOString() })
          .eq('id', recoveryCode.id);

        await supabase.from('mfa_verification_attempts').insert({
          user_id,
          attempt_type: 'recovery_code',
          success: true,
          ip_address: ipAddress
        });

        return new Response(
          JSON.stringify({ success: true, verified: true }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      await supabase.from('mfa_verification_attempts').insert({
        user_id,
        attempt_type: 'recovery_code',
        success: false,
        ip_address: ipAddress
      });

      return new Response(
        JSON.stringify({ success: false, error: 'Code de récupération invalide' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Vérifier le code TOTP
    const { data: totpData } = await supabase
      .from('user_totp_secrets')
      .select('encrypted_secret')
      .eq('user_id', user_id)
      .eq('is_verified', true)
      .single();

    if (!totpData) {
      return new Response(
        JSON.stringify({ error: 'MFA non configuré' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const isValid = await verifyTOTPCode(totpData.encrypted_secret, code);

    await supabase.from('mfa_verification_attempts').insert({
      user_id,
      attempt_type: 'totp',
      success: isValid,
      ip_address: ipAddress
    });

    if (isValid) {
      return new Response(
        JSON.stringify({ success: true, verified: true }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: false, error: 'Code invalide' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
