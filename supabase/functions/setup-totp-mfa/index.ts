import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

const generateTOTPSecret = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let secret = '';
  // ✅ SÉCURITÉ: Utilisation de crypto.getRandomValues() au lieu de Math.random()
  const randomValues = new Uint8Array(32);
  crypto.getRandomValues(randomValues);

  for (let i = 0; i < 32; i++) {
    secret += chars[randomValues[i] % chars.length];
  }
  return secret;
};

const generateRecoveryCodes = (): string[] => {
  const codes: string[] = [];
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  // ✅ SÉCURITÉ: Utilisation de crypto.getRandomValues() au lieu de Math.random()
  const randomValues = new Uint8Array(80); // 10 codes * 8 caractères
  crypto.getRandomValues(randomValues);

  for (let i = 0; i < 10; i++) {
    let code = '';
    for (let j = 0; j < 8; j++) {
      code += chars[randomValues[i * 8 + j] % chars.length];
    }
    codes.push(code);
  }

  return codes;
};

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

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: 'Authorization header manquant' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return new Response(
        JSON.stringify({ success: false, error: 'Utilisateur non authentifié' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const { action, code } = body;

    if (action === 'generate') {
      const secret = generateTOTPSecret();
      const recoveryCodes = generateRecoveryCodes();

      // Check if user is a platform admin
      console.log('User ID:', user.id);
      console.log('User Email:', user.email);

      const { data: portalAdmin, error: portalError } = await supabase
        .from('platform_admin_credentials')
        .select('email, username')
        .eq('id', user.id)
        .maybeSingle();

      console.log('Portal Admin Query Error:', portalError);
      console.log('Portal Admin Data:', portalAdmin);

      let accountName = user.email || 'user';

      if (portalAdmin) {
        // For portal admins, use the portal email
        accountName = portalAdmin.email;
        console.log('Using portal admin email:', accountName);
      } else {
        // For regular users, check profiles
        const { data: profile } = await supabase
          .from('profiles')
          .select('email')
          .eq('id', user.id)
          .maybeSingle();

        console.log('Profile Data:', profile);

        if (profile?.email) {
          accountName = profile.email;
          console.log('Using profile email:', accountName);
        } else {
          console.log('Using default user email:', accountName);
        }
      }

      const issuer = 'Lengo360';
      const otpauthUrl = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(accountName)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;

      console.log('Generated TOTP Secret:', secret);
      console.log('Generated OTPAuth URL:', otpauthUrl);
      console.log('Final Account Name:', accountName);

      await supabase
        .from('user_totp_secrets')
        .upsert({
          user_id: user.id,
          encrypted_secret: secret,
          is_active: true,
          account_name: accountName,
          created_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        });

      const recoveryCodesData = recoveryCodes.map(code => ({
        user_id: user.id,
        code_hash: code,
        is_used: false
      }));

      await supabase.from('user_recovery_codes').delete().eq('user_id', user.id);
      await supabase.from('user_recovery_codes').insert(recoveryCodesData);

      return new Response(
        JSON.stringify({
          success: true,
          secret,
          qrCodeUrl: otpauthUrl,
          recoveryCodes
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'verify') {
      if (!code) {
        return new Response(
          JSON.stringify({ success: false, error: 'Code manquant' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: totpData } = await supabase
        .from('user_totp_secrets')
        .select('encrypted_secret')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!totpData) {
        return new Response(
          JSON.stringify({ success: false, error: 'TOTP non configuré' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const isValid = await verifyTOTPCode(totpData.encrypted_secret, code);

      if (isValid) {
        await supabase
          .from('user_totp_secrets')
          .update({
            verified_at: new Date().toISOString(),
            is_active: true,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id);

        await supabase
          .from('user_mfa_settings')
          .upsert({
            user_id: user.id,
            totp_enabled: true,
            preferred_method: 'totp',
            setup_completed: true,
            last_verified_at: new Date().toISOString(),
            verification_count: 1,
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'user_id'
          });

        return new Response(
          JSON.stringify({ success: true, verified: true }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      await supabase.from('mfa_verification_attempts').insert({
        user_id: user.id,
        method: 'totp',
        success: false,
        ip_address: req.headers.get('x-forwarded-for') || 'unknown'
      });

      return new Response(
        JSON.stringify({ success: false, verified: false, error: 'Code invalide' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'disable') {
      await supabase
        .from('user_mfa_settings')
        .update({
          totp_enabled: false,
          sms_enabled: false,
          email_enabled: false,
          setup_completed: false,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      await supabase.from('user_totp_secrets').delete().eq('user_id', user.id);
      await supabase.from('user_recovery_codes').delete().eq('user_id', user.id);

      return new Response(
        JSON.stringify({ success: true }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: false, error: 'Action invalide' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in setup-totp-mfa:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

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
    let time = timeStep + offset;
    const timeBytes = new Uint8Array(8);
    for (let i = 7; i >= 0; i--) {
      timeBytes[i] = time & 0xFF;
      time = time >> 8;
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
