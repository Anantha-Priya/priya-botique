import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createRenderClient } from "@/lib/supabase/render-server";

export async function getAdminContext() {
  const supabase = await createClient();
  return getAdminContextFromClient(supabase);
}

export const getAdminContextForRender = cache(async () => {
  const supabase = await createRenderClient();
  return getAdminContextFromClient(supabase);
});

export async function getAdminContextFromClient(
  supabase: Awaited<ReturnType<typeof createClient>>,
) {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError && userError.name !== "AuthSessionMissingError") {
    throw new Error(`Unable to verify the current user: ${userError.message}`);
  }

  if (userError || !user) {
    return { supabase, user: null, isAdmin: false, fullName: "" };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role,full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(`Unable to verify administrator access: ${profileError.message}`);
  }

  return {
    supabase,
    user,
    isAdmin: profile?.role === "admin",
    fullName: profile?.full_name ?? "",
  };
}
