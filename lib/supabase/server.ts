import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

let serviceClient: SupabaseClient | null = null;
let anonClient: SupabaseClient | null = null;

/** Service-role client — server only. Bypasses RLS; never import in client code. */
export function supabaseAdmin(): SupabaseClient {
  if (!serviceClient) {
    const url = env.supabaseUrl();
    const key = env.supabaseServiceRoleKey();
    if (!url || !key) throw new Error("Supabase credentials missing — run in MOCK_MODE");
    serviceClient = createClient(url, key, { auth: { persistSession: false } });
  }
  return serviceClient;
}

/** Anon client for auth flows (admin login). */
export function supabaseAnon(): SupabaseClient {
  if (!anonClient) {
    const url = env.supabaseUrl();
    const key = env.supabaseAnonKey();
    if (!url || !key) throw new Error("Supabase credentials missing — run in MOCK_MODE");
    anonClient = createClient(url, key);
  }
  return anonClient;
}
