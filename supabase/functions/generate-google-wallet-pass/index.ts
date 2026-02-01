import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import jwt from 'npm:jsonwebtoken@9.0.2';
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
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      throw new Error('Invalid token');
    }

    const { cardId } = await req.json();

    // Get the business card
    const { data: card, error: cardError } = await supabase
      .from('virtual_business_cards')
      .select('*')
      .eq('id', cardId)
      .eq('user_id', user.id)
      .single();

    if (cardError || !card) {
      throw new Error('Business card not found');
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('first_name, last_name, phone, facebook_url, linkedin_url, avatar_url')
      .eq('id', user.id)
      .single();

    if (profileError) {
      throw new Error('Profile not found');
    }

    // Email comes from auth.users
    const userEmail = user.email || '';

    // Get company info (without city column which doesn't exist)
    const { data: company, error: companyError } = await supabase
      .from('companies')
      .select('name, email, phone, website, address, country, logo_url, slogan, description')
      .eq('id', card.company_id)
      .single();

    if (companyError) {
      throw new Error('Company not found');
    }

    // Get global wallet settings (platform certificates)
    const { data: walletSettings } = await supabase
      .from('wallet_settings')
      .select('*')
      .maybeSingle();

    if (!walletSettings?.is_google_enabled) {
      throw new Error('Google Wallet is not enabled');
    }

    if (!walletSettings.google_api_key || walletSettings.google_api_key.trim() === '') {
      throw new Error('Google Wallet API key (Service Account JSON) is not configured. Please contact the platform administrator.');
    }

    // Parse the service account credentials
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(walletSettings.google_api_key);
    } catch (e) {
      throw new Error('Invalid Google service account credentials format');
    }

    const design = card.card_design || {};
    const primaryColor = design.primaryColor || '#1a56db';

    // Build text modules for contact info
    const textModules = [];

    if (card.include_phone && profile.phone) {
      textModules.push({
        header: 'Téléphone',
        body: profile.phone,
        id: 'phone',
      });
    }

    if (card.include_email && userEmail) {
      textModules.push({
        header: 'Email',
        body: userEmail,
        id: 'email',
      });
    }

    if (card.include_website && company.website) {
      textModules.push({
        header: 'Site Web',
        body: company.website,
        id: 'website',
      });
    }

    if (card.include_address && company.address) {
      const addressParts = [company.address];
      if (company.country) addressParts.push(company.country);
      textModules.push({
        header: 'Adresse',
        body: addressParts.join(', '),
        id: 'address',
      });
    }

    // Add company description if available
    if (company.description) {
      textModules.push({
        header: 'À propos',
        body: company.description,
        id: 'about',
      });
    }

    // Build links modules for social media
    const linksModules = [];
    
    if (card.include_linkedin && profile.linkedin_url) {
      linksModules.push({
        uri: profile.linkedin_url,
        description: 'Profil LinkedIn',
        id: 'linkedin',
      });
    }

    if (card.include_facebook && profile.facebook_url) {
      linksModules.push({
        uri: profile.facebook_url,
        description: 'Page Facebook',
        id: 'facebook',
      });
    }

    // Create the pass class ID
    const classId = `${walletSettings.google_issuer_id}.business_card_${company.name.toLowerCase().replace(/\s+/g, '_')}`;

    // Create Google Wallet pass object with company branding
    const passObject = {
      id: `${walletSettings.google_issuer_id}.${card.id}`,
      classId: classId,
      state: 'ACTIVE',
      heroImage: company.logo_url ? {
        sourceUri: {
          uri: company.logo_url,
        },
        contentDescription: {
          defaultValue: {
            language: 'fr',
            value: `Logo ${company.name}`,
          },
        },
      } : undefined,
      cardTitle: {
        defaultValue: {
          language: 'fr',
          value: `${profile.first_name} ${profile.last_name}`,
        },
      },
      subheader: {
        defaultValue: {
          language: 'fr',
          value: card.card_title || 'Membre',
        },
      },
      header: {
        defaultValue: {
          language: 'fr',
          value: company.name,
        },
      },
      textModulesData: textModules,
      linksModuleData: linksModules.length > 0 ? {
        uris: linksModules,
      } : undefined,
      hexBackgroundColor: primaryColor.replace('#', ''),
      barcode: {
        type: 'QR_CODE',
        value: `BEGIN:VCARD\nVERSION:3.0\nFN:${profile.first_name} ${profile.last_name}\nORG:${company.name}\nTITLE:${card.card_title || ''}\nTEL:${profile.phone || ''}\nEMAIL:${userEmail}\nURL:${company.website || ''}\nEND:VCARD`,
        alternateText: `${profile.first_name} ${profile.last_name}`,
      },
      logo: company.logo_url ? {
        sourceUri: {
          uri: company.logo_url,
        },
        contentDescription: {
          defaultValue: {
            language: 'fr',
            value: `Logo ${company.name}`,
          },
        },
      } : undefined,
    };

    // Create JWT for Google Wallet API
    const claims = {
      iss: serviceAccount.client_email,
      aud: 'google',
      origins: [],
      typ: 'savetowallet',
      iat: Math.floor(Date.now() / 1000),
      payload: {
        genericObjects: [passObject],
      },
    };

    const jwtToken = jwt.sign(claims, serviceAccount.private_key, {
      algorithm: 'RS256',
      expiresIn: '1h',
    });

    // Generate the save URL
    const saveUrl = `https://pay.google.com/gp/v/save/${jwtToken}`;

    // Update card with generated URL and stats
    await supabase
      .from('virtual_business_cards')
      .update({
        google_wallet_url: saveUrl,
        last_generated_at: new Date().toISOString(),
      })
      .eq('id', cardId);

    return new Response(
      JSON.stringify({
        success: true,
        saveUrl,
        message: 'Google Wallet pass generated successfully',
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Unknown error',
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
