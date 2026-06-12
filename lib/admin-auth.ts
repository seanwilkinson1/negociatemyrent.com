import { cookies } from "next/headers";
import { useMock } from "@/lib/env";

/**
 * Admin auth.
 * - Real mode: Supabase email/password → access token in an httpOnly cookie,
 *   verified via supabase.auth.getUser on every request.
 * - Mock mode: password "admin" (any email) → static cookie. Local dev only.
 */

export const ADMIN_COOKIE = "nmr_admin";

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (!token) return false;

  if (useMock.db()) return token === "mock-admin-session";

  try {
    const { supabaseAnon } = await import("@/lib/supabase/server");
    const { data, error } = await supabaseAnon().auth.getUser(token);
    return !error && !!data.user;
  } catch {
    return false;
  }
}

export async function loginAdmin(email: string, password: string): Promise<string | null> {
  if (useMock.db()) {
    return password === "admin" ? "mock-admin-session" : null;
  }
  const { supabaseAnon } = await import("@/lib/supabase/server");
  const { data, error } = await supabaseAnon().auth.signInWithPassword({ email, password });
  if (error || !data.session) return null;
  return data.session.access_token;
}
