import { createClient } from 'npm:@supabase/supabase-js@2';
import bcrypt from 'npm:bcryptjs@2.4.3';
import { getSecureCorsHeaders, handleCorsPreflightAll } from '../_shared/secureCors.ts';
import { errorResponse, logError, successResponse } from '../_shared/errorResponses.ts';
import { PortalAdminLoginSchema, validateRequest } from '../_shared/schemas.ts';
import { applyRateLimit, RateLimitConfigs, getClientIP } from '../_shared/rateLimit.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin);

  // Handle CORS preflight
  const preflightResponse = handleCorsPreflightAll(req);
  if (preflightResponse) return preflightResponse;

  // Apply rate limiting
  const rateLimitResponse = await applyRateLimit(
    req,
    null,
    RateLimitConfigs.AUTH_LOGIN,
    corsHeaders
  );
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const body = await req.json();

    // Validate input
    const validation = validateRequest(PortalAdminLoginSchema, body);

    if (!validation.success) {
      logError('Portal Admin Login', 'Validation failed', {
        ip: getClientIP(req),
        errors: validation.details
      });
      return errorResponse('VALIDATION_ERROR', 400);
    }

    const { username, password } = validation.data;

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Step 1: Fetch admin credentials from platform_admin_credentials
    const { data: admin, error: fetchError } = await supabaseAdmin
      .rpc('get_portal_admin_by_username', { p_username: username });

    if (fetchError) {
      logError('Portal Admin Login', 'Database error', {
        ip: getClientIP(req),
        error: fetchError
      });
      return errorResponse('INTERNAL_ERROR', 500);
    }

    // Always return same error for invalid credentials (prevent user enumeration)
    if (!admin || admin.length === 0) {
      logError('Portal Admin Login', 'User not found', {
        ip: getClientIP(req),
        username
      });
      return errorResponse('AUTH_FAILED', 401);
    }

    const adminData = admin[0];

    // Step 2: Verify password against bcrypt hash
    const validPassword = await bcrypt.compare(password, adminData.password_hash);

    if (!validPassword) {
      logError('Portal Admin Login', 'Invalid password', {
        ip: getClientIP(req),
        username
      });
      return errorResponse('AUTH_FAILED', 401);
    }

    // Step 3: Synchronize with auth.users (ensure auth user exists)
    try {
      const { data: existingUser, error: getUserError } = await supabaseAdmin.auth.admin.getUserById(adminData.id);

      if (getUserError || !existingUser?.user) {
        // Create new auth user with the same ID
        const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
          id: adminData.id,
          email: adminData.email,
          password: password,
          email_confirm: true,
          user_metadata: {
            full_name: adminData.full_name,
            username: adminData.username,
            is_portal_admin: true,
            portal_role: adminData.role
          },
          app_metadata: {
            is_portal_admin: true,
            portal_role: adminData.role
          }
        });

        if (createError) {
          console.error('Failed to create auth user:', createError);
        }
      } else {
        // Update existing auth user to sync password and metadata
        await supabaseAdmin.auth.admin.updateUserById(adminData.id, {
          password: password,
          email: adminData.email,
          email_confirm: true,
          user_metadata: {
            full_name: adminData.full_name,
            username: adminData.username,
            is_portal_admin: true,
            portal_role: adminData.role
          },
          app_metadata: {
            is_portal_admin: true,
            portal_role: adminData.role
          }
        });
      }
    } catch (syncError) {
      console.error('Failed to sync with auth.users:', syncError);
      // Continue - authentication can still work
    }

    // Step 4: Create a proper Supabase Auth session
    let accessToken = null;
    let refreshToken = null;
    let userId = adminData.id;

    try {
      // Wait briefly for auth sync to complete
      await new Promise(resolve => setTimeout(resolve, 500));

      // Create session using email/password with anon key
      const authClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { autoRefreshToken: false, persistSession: false }
      });

      const { data: signInData, error: signInError } = await authClient.auth.signInWithPassword({
        email: adminData.email,
        password: password
      });

      if (signInError) {
        console.error('Failed to create session:', signInError);
        // Session creation failed, but we can still continue with limited functionality
      } else if (signInData?.session) {
        accessToken = signInData.session.access_token;
        refreshToken = signInData.session.refresh_token;
        userId = signInData.user.id;
      }
    } catch (sessionError) {
      console.error('Session creation error:', sessionError);
      // Continue without session
    }

    // Step 5: Update last login timestamp
    try {
      await supabaseAdmin.rpc('update_portal_admin_last_login', { p_admin_id: adminData.id });
    } catch (loginUpdateError) {
      console.error('Failed to update last_login:', loginUpdateError);
    }

    // Step 6: Return success response with admin data and session
    return successResponse(
      {
        success: true,
        admin: {
          id: adminData.id,
          username: adminData.username,
          email: adminData.email,
          full_name: adminData.full_name,
          role: adminData.role
        },
        session: accessToken && refreshToken ? {
          access_token: accessToken,
          refresh_token: refreshToken,
          user: {
            id: userId,
            email: adminData.email
          }
        } : null
      },
      200,
      corsHeaders
    );

  } catch (error) {
    logError('Portal Admin Login', error, {
      ip: getClientIP(req)
    });
    return errorResponse('INTERNAL_ERROR', 500);
  }
});
