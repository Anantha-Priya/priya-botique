import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../");
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/supabase/server") {
      return nextResolve("data:text/javascript,export%20async%20function%20createClient()%7Breturn%20%7B%7D%7D", context);
    }
    if (specifier === "@/lib/supabase/render-server") {
      return nextResolve("data:text/javascript,export%20async%20function%20createRenderClient()%7Breturn%20%7B%7D%7D", context);
    }
    if (specifier.startsWith("@/")) {
      const target = path.join(root, "src", specifier.slice(2));
      return nextResolve(pathToFileURL(path.extname(target) ? target : `${target}.ts`).href, context);
    }
    if (specifier === "server-only") return nextResolve("data:text/javascript,", context);
    if (specifier === "next/server") return nextResolve(pathToFileURL(path.join(root, "node_modules/next/server.js")).href, context);
    return nextResolve(specifier, context);
  },
});

const { getAdminContextFromClient } = await import("./get-admin-context.ts?context-test");
const missingSession = { name: "AuthSessionMissingError", message: "missing" };
function client({ user = null, userError = null, profile = null, profileError = null } = {}) {
  const calls = [];
  return {
    calls,
    auth: { getUser: async () => ({ data: { user }, error: userError }) },
    from(table) {
      calls.push(table);
      return { select() { return this; }, eq() { return this; }, maybeSingle: async () => ({ data: profile, error: profileError }) };
    },
  };
}

test("missing session returns a signed-out context", async () => {
  const supabase = client({ userError: missingSession });
  assert.deepEqual(await getAdminContextFromClient(supabase), { supabase, user: null, isAdmin: false, fullName: "" });
  assert.deepEqual(supabase.calls, []);
});

test("AuthSessionMissingError is treated as no session", async () => {
  const supabase = client({ userError: missingSession });
  assert.equal((await getAdminContextFromClient(supabase)).isAdmin, false);
});

test("null user does not trigger a profile lookup", async () => {
  const supabase = client();
  assert.deepEqual(await getAdminContextFromClient(supabase), { supabase, user: null, isAdmin: false, fullName: "" });
  assert.deepEqual(supabase.calls, []);
});

test("non-admin profile is returned as authenticated but not authorized", async () => {
  const user = { id: "customer-1" };
  const supabase = client({ user, profile: { role: "customer", full_name: "Priya Customer" } });
  assert.deepEqual(await getAdminContextFromClient(supabase), { supabase, user, isAdmin: false, fullName: "Priya Customer" });
  assert.deepEqual(supabase.calls, ["profiles"]);
});

test("admin profile grants administrator context", async () => {
  const user = { id: "admin-1" };
  const supabase = client({ user, profile: { role: "admin", full_name: "Priya Admin" } });
  assert.deepEqual(await getAdminContextFromClient(supabase), { supabase, user, isAdmin: true, fullName: "Priya Admin" });
});

test("profile lookup failures throw a safe verification error", async () => {
  const supabase = client({ user: { id: "admin-1" }, profileError: { message: "database unavailable" } });
  await assert.rejects(getAdminContextFromClient(supabase), /Unable to verify administrator access: database unavailable/);
});
