const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const VALID_STAFF_ROLES = new Set(['owner', 'manager', 'editor', 'fulfillment']);

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

/**
 * Build the request handler with injectable environment and Supabase client
 * dependencies. This keeps the deployed logic directly testable without
 * touching live Auth users.
 */
export function createStaffHandler({ getEnv, makeAdminClient, logger = console }) {
  return async function handleStaffRequest(req) {
    if (req.method === 'OPTIONS') {
      return new Response('ok', { headers: CORS_HEADERS });
    }

    if (req.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
    }

    const supabaseUrl = getEnv('SUPABASE_URL') || '';
    const serviceRoleKey = getEnv('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(
        { ok: false, error: 'Supabase server environment missing.' },
        500,
      );
    }

    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return jsonResponse(
        { ok: false, error: 'Missing authorization token.' },
        401,
      );
    }

    try {
      const adminClient = makeAdminClient(supabaseUrl, serviceRoleKey);
      const { data: callerAuth, error: callerAuthErr } =
        await adminClient.auth.getUser(jwt);
      if (callerAuthErr || !callerAuth.user) {
        return jsonResponse(
          { ok: false, error: 'Invalid or expired session.' },
          401,
        );
      }

      const { data: callerProfile, error: profileReadErr } = await adminClient
        .from('profiles')
        .select('role')
        .eq('id', callerAuth.user.id)
        .maybeSingle();

      if (profileReadErr) {
        logger.error('[admin-create-staff] Owner profile lookup failed', {
          message: profileReadErr.message,
        });
        return jsonResponse(
          { ok: false, error: 'Could not verify owner permissions.' },
          500,
        );
      }

      if (callerProfile?.role !== 'owner') {
        logger.warn('[admin-create-staff] Request denied by owner-role check', {
          role: callerProfile?.role ?? null,
        });
        return jsonResponse(
          {
            ok: false,
            error: 'Forbidden: Only an Owner can create staff accounts.',
          },
          403,
        );
      }

      let body;
      try {
        body = await req.json();
      } catch {
        return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
      }

      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '').trim();
      const fullName = String(body.fullName || '').trim();
      const role = String(body.role || '').trim();

      if (!email || !email.includes('@')) {
        return jsonResponse(
          { ok: false, error: 'Enter a valid staff email address.' },
          400,
        );
      }
      if (password.length < 6) {
        return jsonResponse(
          { ok: false, error: 'Staff password must be at least 6 characters.' },
          400,
        );
      }
      if (!VALID_STAFF_ROLES.has(role)) {
        return jsonResponse({ ok: false, error: 'Invalid staff role.' }, 400);
      }

      const { data: created, error: createErr } =
        await adminClient.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName || email.split('@')[0],
            account_kind: 'business',
          },
        });

      if (createErr) {
        if (createErr.message.toLowerCase().includes('already')) {
          return jsonResponse(
            {
              ok: false,
              error:
                'This email already has an account. Use a different email or manage its existing staff role.',
            },
            409,
          );
        }
        return jsonResponse({ ok: false, error: createErr.message }, 400);
      }

      const targetUserId = created?.user?.id;
      if (!targetUserId) {
        return jsonResponse(
          { ok: false, error: 'Failed to provision staff user.' },
          500,
        );
      }

      const { error: profileErr } = await adminClient.from('profiles').upsert(
        {
          id: targetUserId,
          email,
          full_name: fullName || email.split('@')[0],
          account_kind: 'business',
          role,
        },
        { onConflict: 'id' },
      );

      if (profileErr) {
        const { error: cleanupErr } =
          await adminClient.auth.admin.deleteUser(targetUserId);
        if (cleanupErr) {
          logger.error('[admin-create-staff] Failed to clean up new Auth user', {
            message: cleanupErr.message,
          });
        }
        return jsonResponse(
          { ok: false, error: 'Could not save the staff profile.' },
          500,
        );
      }

      return jsonResponse({ ok: true, userId: targetUserId, email, role }, 200);
    } catch (err) {
      logger.error('[admin-create-staff] Unexpected handler error', {
        message: err instanceof Error ? err.message : 'Unknown error',
      });
      return jsonResponse({ ok: false, error: 'Unexpected server error.' }, 500);
    }
  };
}
