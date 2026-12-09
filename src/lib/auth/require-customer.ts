import "server-only";

import { redirect } from "next/navigation";
import { createRenderClient } from "@/lib/supabase/render-server";

export async function requireCustomer(
  nextPath: "/cart" | "/wishlist" | "/checkout",
) {
  const supabase = await createRenderClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
}
