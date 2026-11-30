import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnvironment } from "./env";

/** Create a stateless client for data protected by the anonymous RLS policies. */
export function createPublicClient() {
  const { url, publishableKey } = getSupabaseEnvironment();

  return createSupabaseClient(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
