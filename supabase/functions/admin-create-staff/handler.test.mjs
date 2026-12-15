import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStaffHandler } from './handler.js';

const env = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'test-only-secret',
};

function harness(options = {}) {
  const state = { created: 0, deleted: [], upserts: [], logs: [] };
  const client = {
    auth: {
      getUser: async () => options.authResult || {
        data: { user: { id: 'owner-user-id' } },
        error: null,
      },
      admin: {
        createUser: async (payload) => {
          state.created += 1;
          state.createPayload = payload;
          return options.createResult || {
            data: { user: { id: 'new-user-id' } },
            error: null,
          };
        },
        deleteUser: async (id) => {
          state.deleted.push(id);
          return { error: options.cleanupError || null };
        },
      },
    },
    from: (table) => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => options.profileResult || {
            data: { role: 'owner' },
            error: null,
          },
        }),
      }),
      upsert: async (row, upsertOptions) => {
        state.upserts.push({ table, row, upsertOptions });
        return { error: options.upsertError || null };
      },
    }),
  };
  const handler = createStaffHandler({
    getEnv: (name) => (options.missingEnv ? '' : env[name]),
    makeAdminClient: () => client,
    logger: {
      warn: (...args) => state.logs.push(['warn', ...args]),
      error: (...args) => state.logs.push(['error', ...args]),
    },
  });
  return { handler, state };
}

function request({ method = 'POST', token = 'valid-token', body } = {}) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  return new Request('https://function.test/admin-create-staff', {
    method,
    headers: method === 'POST' ? { ...headers, 'Content-Type': 'application/json' } : headers,
    body: method === 'POST' ? JSON.stringify(body ?? {
      email: 'new.staff@example.test',
      fullName: 'Test Staff',
      password: 'test-only-password',
      role: 'editor',
    }) : undefined,
  });
}

async function result(handler, req = request()) {
  const response = await handler(req);
  let body = null;
  if ((response.headers.get('content-type') || '').includes('application/json')) {
    body = await response.json();
  }
  return { response, body };
}

test('OPTIONS preflight succeeds without auth or server secrets', async () => {
  const { handler } = harness({ missingEnv: true });
  const { response } = await result(handler, request({ method: 'OPTIONS', token: null }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), '*');
  assert.match(response.headers.get('Access-Control-Allow-Headers'), /authorization/i);
});

test('non-POST method is rejected', async () => {
  const { handler } = harness();
  const { response, body } = await result(handler, request({ method: 'GET' }));
  assert.equal(response.status, 405);
  assert.equal(body.error, 'Method not allowed');
});

test('missing Supabase service configuration returns 500', async () => {
  const { handler } = harness({ missingEnv: true });
  const { response, body } = await result(handler);
  assert.equal(response.status, 500);
  assert.equal(body.error, 'Supabase server environment missing.');
});

test('missing bearer token returns 401', async () => {
  const { handler } = harness();
  const { response, body } = await result(handler, request({ token: null }));
  assert.equal(response.status, 401);
  assert.equal(body.error, 'Missing authorization token.');
});

test('invalid or expired caller session returns 401', async () => {
  const { handler } = harness({ authResult: { data: { user: null }, error: new Error('expired') } });
  const { response, body } = await result(handler);
  assert.equal(response.status, 401);
  assert.equal(body.error, 'Invalid or expired session.');
});

test('non-owner caller is rejected before creating a user', async () => {
  const { handler, state } = harness({ profileResult: { data: { role: 'manager' }, error: null } });
  const { response } = await result(handler);
  assert.equal(response.status, 403);
  assert.equal(state.created, 0);
});

test('profile lookup errors fail closed as a server error, not a role denial', async () => {
  const { handler, state } = harness({ profileResult: { data: null, error: new Error('database unavailable') } });
  const { response, body } = await result(handler);
  assert.equal(response.status, 500);
  assert.equal(body.error, 'Could not verify owner permissions.');
  assert.equal(state.created, 0);
});

test('invalid JSON returns 400', async () => {
  const { handler } = harness();
  const req = new Request('https://function.test/admin-create-staff', {
    method: 'POST',
    headers: { Authorization: 'Bearer valid-token', 'Content-Type': 'application/json' },
    body: '{',
  });
  const { response, body } = await result(handler, req);
  assert.equal(response.status, 400);
  assert.equal(body.error, 'Invalid JSON body.');
});

test('invalid email returns 400 without creating a user', async () => {
  const { handler, state } = harness();
  const { response } = await result(handler, request({ body: { email: 'bad', password: 'long-enough', role: 'editor' } }));
  assert.equal(response.status, 400);
  assert.equal(state.created, 0);
});

test('short password returns 400 without creating a user', async () => {
  const { handler, state } = harness();
  const { response, body } = await result(handler, request({ body: { email: 'new@example.test', password: 'short', role: 'editor' } }));
  assert.equal(response.status, 400);
  assert.equal(body.error, 'Staff password must be at least 6 characters.');
  assert.equal(state.created, 0);
});

test('unsupported role returns 400 without creating a user', async () => {
  const { handler, state } = harness();
  const { response } = await result(handler, request({ body: { email: 'new@example.test', password: 'long-enough', role: 'superuser' } }));
  assert.equal(response.status, 400);
  assert.equal(state.created, 0);
});

test('existing Auth email returns 409 and never changes its password', async () => {
  const { handler, state } = harness({ createResult: { data: { user: null }, error: new Error('User already registered') } });
  const { response } = await result(handler);
  assert.equal(response.status, 409);
  assert.equal(state.created, 1);
  assert.equal(state.upserts.length, 0);
  assert.equal(state.deleted.length, 0);
});

test('other Auth creation failures return 400 and stop', async () => {
  const { handler, state } = harness({ createResult: { data: { user: null }, error: new Error('Auth unavailable') } });
  const { response, body } = await result(handler);
  assert.equal(response.status, 400);
  assert.equal(body.error, 'Auth unavailable');
  assert.equal(state.upserts.length, 0);
});

test('missing created user id returns 500 and does not write a profile', async () => {
  const { handler, state } = harness({ createResult: { data: { user: null }, error: null } });
  const { response } = await result(handler);
  assert.equal(response.status, 500);
  assert.equal(state.upserts.length, 0);
});

test('profile write failure removes the just-created Auth user', async () => {
  const { handler, state } = harness({ upsertError: new Error('profile write failed') });
  const { response, body } = await result(handler);
  assert.equal(response.status, 500);
  assert.equal(body.error, 'Could not save the staff profile.');
  assert.deepEqual(state.deleted, ['new-user-id']);
});

test('successful owner request creates and profiles the requested staff account', async () => {
  const { handler, state } = harness();
  const { response, body } = await result(handler);
  assert.equal(response.status, 200);
  assert.deepEqual(body, { ok: true, userId: 'new-user-id', email: 'new.staff@example.test', role: 'editor' });
  assert.equal(state.upserts[0].row.id, 'new-user-id');
  assert.equal(state.upserts[0].row.role, 'editor');
  assert.equal(state.createPayload.email, 'new.staff@example.test');
});
