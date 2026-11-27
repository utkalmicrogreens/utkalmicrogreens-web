// Supabase Edge Function: admin-create-staff
// Allows ONLY a verified Owner (`public.profiles.role === 'owner'`) to create
// custom staff accounts (e.g. ashutosh@utkalmicrogreens.com + password + role)
// with email_confirm: true so staff can log in immediately at /login.
//
// Deploy:
//   npx supabase functions deploy admin-create-staff --project-ref piepmkwfygkygnvvgjol
// Built-in Supabase secrets used automatically:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const VALID_STAFF_ROLES = new Set(['owner', 'manager', 'editor', 'fulfillment']);

// @ts-expect-error Deno global provided by Supabase Edge Runtime
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), {
      status: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  try {
    // @ts-expect-error Deno global
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    // @ts-expect-error Deno global
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Supabase server environment missing.' }),
        {
          status: 500,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }

    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing authorization token.' }),
        {
          status: 401,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 1. Verify caller identity & confirm caller is a genuine 'owner' in public.profiles
    const { data: callerAuth, error: callerAuthErr } =
      await adminClient.auth.getUser(jwt);
    if (callerAuthErr || !callerAuth.user) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Invalid or expired session.' }),
        {
          status: 401,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', callerAuth.user.id)
      .maybeSingle();

    if (callerProfile?.role !== 'owner') {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'Forbidden: Only an Owner can create staff accounts.',
        }),
        {
          status: 403,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }

    // 2. Validate requested staff account details
    const body = (await req.json()) as {
      email?: string;
      password?: string;
      fullName?: string;
      role?: string;
    };

    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '').trim();
    const fullName = String(body.fullName || '').trim();
    const role = String(body.role || '').trim();

    if (!email || !email.includes('@')) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Enter a valid staff email address.' }),
        {
          status: 400,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }
    if (password.length < 6) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'Staff password must be at least 6 characters.',
        }),
        {
          status: 400,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }
    if (!VALID_STAFF_ROLES.has(role)) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Invalid staff role.' }),
        {
          status: 400,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }

    // 3. Create auth user (auto-confirmed, works for any custom domain email!)
    let targetUserId: string | null = null;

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

    if (created?.user) {
      targetUserId = created.user.id;
    } else if (createErr && createErr.message.toLowerCase().includes('already')) {
      // User already exists — update their password & promote their profile role
      const { data: existingList } = await adminClient.auth.admin.listUsers();
      const found = existingList?.users?.find(
        (u) => (u.email || '').toLowerCase() === email
      );
      if (!found) {
        return new Response(
          JSON.stringify({ ok: false, error: createErr.message }),
          {
            status: 400,
            headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
          }
        );
      }
      targetUserId = found.id;
      await adminClient.auth.admin.updateUserById(found.id, {
        password,
        email_confirm: true,
      });
    } else if (createErr) {
      return new Response(
        JSON.stringify({ ok: false, error: createErr.message }),
        {
          status: 400,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!targetUserId) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Failed to provision staff user.' }),
        {
          status: 500,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }

    // 4. Upsert verified role into public.profiles
    const { error: profileErr } = await adminClient.from('profiles').upsert(
      {
        id: targetUserId,
        email,
        full_name: fullName || email.split('@')[0],
        account_kind: 'business',
        role,
      },
      { onConflict: 'id' }
    );

    if (profileErr) {
      return new Response(
        JSON.stringify({ ok: false, error: profileErr.message }),
        {
          status: 500,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({ ok: true, userId: targetUserId, email, role }),
      {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : 'Unexpected server error',
      }),
      {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      }
    );
  }
});
