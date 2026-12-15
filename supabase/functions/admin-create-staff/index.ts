// Supabase Edge Function: admin-create-staff
// The handler is kept in a dependency-injected module so it can be tested
// without touching live Supabase Auth users.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createStaffHandler } from './handler.js';

// @ts-expect-error Deno global provided by Supabase Edge Runtime
Deno.serve(
  createStaffHandler({
    // @ts-expect-error Deno global provided by Supabase Edge Runtime
    getEnv: (name: string) => Deno.env.get(name),
    makeAdminClient: (url: string, serviceRoleKey: string) =>
      createClient(url, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      }),
  }),
);
