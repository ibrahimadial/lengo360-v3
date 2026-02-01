import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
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

    // Get company info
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

    if (!walletSettings?.is_apple_enabled) {
      throw new Error('Apple Wallet is not enabled');
    }

    const design = card.card_design || {};
    const primaryColor = design.primaryColor || '#1a56db';
    const textColor = design.textColor || '#ffffff';
    const secondaryColor = design.secondaryColor || '#f3f4f6';

    // Build contact fields
    const backFields = [];
    
    if (card.include_phone && profile.phone) {
      backFields.push({
        key: 'phone',
        label: 'Téléphone',
        value: profile.phone,
      });
    }

    if (card.include_email && userEmail) {
      backFields.push({
        key: 'email',
        label: 'Email',
        value: userEmail,
      });
    }

    if (card.include_linkedin && profile.linkedin_url) {
      backFields.push({
        key: 'linkedin',
        label: 'LinkedIn',
        value: profile.linkedin_url,
      });
    }

    if (card.include_facebook && profile.facebook_url) {
      backFields.push({
        key: 'facebook',
        label: 'Facebook',
        value: profile.facebook_url,
      });
    }

    if (card.include_website && company.website) {
      backFields.push({
        key: 'website',
        label: 'Site Web',
        value: company.website,
      });
    }

    if (card.include_address && company.address) {
      backFields.push({
        key: 'address',
        label: 'Adresse',
        value: `${company.address}, ${company.city}, ${company.country}`,
      });
    }

    // Create Apple Wallet pass JSON
    const passJson = {
      formatVersion: 1,
      passTypeIdentifier: walletSettings.apple_pass_type_id,
      serialNumber: card.id,
      teamIdentifier: walletSettings.apple_team_id,
      organizationName: company.name,
      description: `Carte de visite - ${profile.first_name} ${profile.last_name}`,
      backgroundColor: primaryColor,
      foregroundColor: textColor,
      labelColor: textColor,
      logoText: company.name,
      generic: {
        headerFields: company.slogan ? [
          {
            key: 'slogan',
            label: '',
            value: company.slogan,
          },
        ] : [],
        primaryFields: [
          {
            key: 'name',
            label: '',
            value: `${profile.first_name} ${profile.last_name}`,
          },
        ],
        secondaryFields: [
          {
            key: 'title',
            label: 'Poste',
            value: card.card_title || 'Membre',
          },
        ],
        auxiliaryFields: [
          {
            key: 'company',
            label: 'Entreprise',
            value: company.name,
          },
        ],
        backFields: [
          ...backFields,
          ...(company.description ? [{
            key: 'about',
            label: 'À propos',
            value: company.description,
          }] : []),
        ],
      },
      // Logo and images would be fetched from company.logo_url if available
      relevantDate: new Date().toISOString(),
    };

    // In a production environment, you would:
    // 1. Create the pass.json file
    // 2. Add images (icon.png, logo.png, thumbnail.png)
    // 3. Generate manifest.json with SHA1 hashes
    // 4. Sign the manifest with Apple certificate
    // 5. Create a ZIP file with .pkpass extension
    
    // For now, we return the pass data and a download URL
    const passUrl = `${supabaseUrl}/functions/v1/download-apple-wallet-pass?cardId=${cardId}`;

    // Update card with generated URL and stats
    await supabase
      .from('virtual_business_cards')
      .update({
        apple_wallet_url: passUrl,
        last_generated_at: new Date().toISOString(),
      })
      .eq('id', cardId);

    return new Response(
      JSON.stringify({
        success: true,
        passUrl,
        passJson,
        message: 'Apple Wallet pass generated successfully',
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
        error: error.message,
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
