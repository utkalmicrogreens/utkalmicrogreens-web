import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';

function parseEnv(source) {
  const values = {};
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || match[1].startsWith('#')) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values[match[1]] = value;
  }
  return values;
}

async function readEnv(path) {
  try {
    return parseEnv(await readFile(path, 'utf8'));
  } catch {
    return {};
  }
}

const appEnv = await readEnv('.env.local');
const credentials = process.argv.includes('--stdin')
  ? parseEnv(await readFile('/dev/stdin', 'utf8'))
  : await readEnv('.auth-role-check.local');
const url = appEnv.VITE_SUPABASE_URL;
const key = appEnv.VITE_SUPABASE_PUBLISHABLE_KEY || appEnv.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error('Missing Supabase URL or publishable key in .env.local.');
  process.exit(2);
}

const roleCases = [
  ['OWNER', 'owner'],
  ['MANAGER', 'manager'],
  ['EDITOR', 'editor'],
  ['FULFILLMENT', 'fulfillment'],
];
const selected = process.argv.includes('--staff') ? roleCases.filter(([name]) => name !== 'OWNER') : roleCases;
const missing = selected.flatMap(([name]) =>
  ['EMAIL', 'PASSWORD'].filter((field) => !credentials[`AUTH_TEST_${name}_${field}`]).map((field) => `AUTH_TEST_${name}_${field}`)
);

if (missing.length) {
  console.error(`Add the missing values to .auth-role-check.local: ${missing.join(', ')}`);
  console.error('Use dedicated test passwords; this file is ignored by Git. Do not paste passwords into chat.');
  process.exit(2);
}

let failures = 0;
for (const [name, expectedRole] of selected) {
  const email = credentials[`AUTH_TEST_${name}_EMAIL`].trim().toLowerCase();
  const password = credentials[`AUTH_TEST_${name}_PASSWORD`];
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      failures += 1;
      console.log(`${expectedRole}: FAIL — ${error?.message || 'Supabase returned no authenticated user.'}`);
      continue;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      failures += 1;
      console.log(`${expectedRole}: FAIL — sign-in succeeded, but the profile role could not be read.`);
    } else if (profile.role !== expectedRole) {
      failures += 1;
      console.log(`${expectedRole}: FAIL — authenticated account has role "${profile.role}", expected "${expectedRole}".`);
    } else {
      console.log(`${expectedRole}: PASS — authenticated and Supabase returned the expected role.`);
    }
  } catch {
    failures += 1;
    console.log(`${expectedRole}: FAIL — request failed; check network access and Supabase configuration.`);
  } finally {
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  }
}

console.log(`\n${selected.length - failures}/${selected.length} role sign-ins passed.`);
process.exitCode = failures ? 1 : 0;
