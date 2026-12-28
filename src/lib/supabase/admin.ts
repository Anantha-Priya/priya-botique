import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdminSecret } from "@/lib/env.server.ts";

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = getSupabaseAdminSecret();

  if (!url) {
    throw new Error(
      "Configure NEXT_PUBLIC_SUPABASE_URL before creating the Supabase admin client.",
    );
  }

  return createSupabaseClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
