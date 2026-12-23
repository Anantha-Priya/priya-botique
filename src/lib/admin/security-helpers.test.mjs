import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../");
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return nextResolve("data:text/javascript,", context);
    if (specifier === "next/headers") {
      const source = "export async function cookies(){return globalThis.__securityTestCookies}";
      return nextResolve(`data:text/javascript,${encodeURIComponent(source)}`, context);
    }
    if (specifier.startsWith("@/")) {
      const target = path.join(root, "src", specifier.slice(2));
      return nextResolve(pathToFileURL(path.extname(target) ? target : `${target}.ts`).href, context);
    }
    if (specifier.startsWith(".") && context.parentURL?.startsWith(pathToFileURL(path.join(root, "src")).href) && !path.extname(specifier)) {
      const target = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
      return nextResolve(pathToFileURL(`${target}.ts`).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { getPostAuthPath } = await import("../auth-redirect.ts");
const { isSameSiteRequest } = await import("./is-same-site-request.ts");
const {
  createDeletePermissionToken,
  DELETE_PERMISSION_COOKIE,
  getDeletePermissionState,
} = await import("./delete-permission.ts");

test("auth redirect accepts safe internal paths and preserves their query and fragment", () => {
  assert.equal(getPostAuthPath("/products/banarasi-saree?color=red#details", false), "/products/banarasi-saree?color=red#details");
  assert.equal(getPostAuthPath("/admin/profile?tab=security", true), "/admin/profile?tab=security");
});

test("auth redirect rejects external, missing, malformed, protocol-relative, and untrusted admin targets", () => {
  for (const value of [
    "https://evil.example",
    "//evil.example/path",
    "///evil.example/path",
    "/\\evil.example/path",
    "/bad\u0000path",
    "not-a-path",
    "",
    null,
    undefined,
  ]) {
    assert.equal(getPostAuthPath(value, false), "/account", `customer redirect should reject ${String(value)}`);
    assert.equal(getPostAuthPath(value, true), "/admin/dashboard", `admin redirect should reject ${String(value)}`);
  }
  assert.equal(getPostAuthPath("/admin/products", false), "/account");
  assert.equal(getPostAuthPath("https://trusted.example/admin", true), "/admin/dashboard");
});

function withEnvironment(values, callback) {
  const keys = ["NODE_ENV", "NEXT_PUBLIC_SITE_URL", "VERCEL", "VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  Object.assign(process.env, values);
  try { return callback(); }
  finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

function requestWithOrigin(origin) {
  return { headers: new Headers(origin === null ? {} : { origin }) };
}

test("same-site request accepts the configured origin and verified Vercel deployment origin", () => {
  withEnvironment({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://shop.example.com" }, () => {
    assert.equal(isSameSiteRequest(requestWithOrigin("https://shop.example.com")), true);
    assert.equal(isSameSiteRequest(requestWithOrigin("https://shop.example.com:443")), true);
  });
  withEnvironment({ NODE_ENV: "production", VERCEL: "1", VERCEL_URL: "priya-preview.vercel.app" }, () => {
    assert.equal(isSameSiteRequest(requestWithOrigin("https://priya-preview.vercel.app")), true);
  });
});

test("same-site request rejects external, missing, incorrect, and malformed origins", () => {
  withEnvironment({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://shop.example.com" }, () => {
    for (const origin of ["https://evil.example", "http://shop.example.com", "not-an-origin", "null", "https://shop.example.com/path"]) {
      assert.equal(isSameSiteRequest(requestWithOrigin(origin)), false, `should reject origin ${origin}`);
    }
    assert.equal(isSameSiteRequest(requestWithOrigin(null)), false);
  });
});

const signingSecret = "security-test-secret-0123456789abcdef";
const previousSigningSecret = process.env.ADMIN_SIGNING_SECRET;
process.env.ADMIN_SIGNING_SECRET = signingSecret;
test.after(() => {
  if (previousSigningSecret === undefined) delete process.env.ADMIN_SIGNING_SECRET;
  else process.env.ADMIN_SIGNING_SECRET = previousSigningSecret;
});
function cookieStore(authValue = "session-a", permissionToken = undefined) {
  const values = new Map();
  if (permissionToken !== undefined) values.set(DELETE_PERMISSION_COOKIE, permissionToken);
  return {
    get: (name) => values.has(name) ? { value: values.get(name) } : undefined,
    getAll: () => [{ name: "sb-project-auth-token", value: authValue }],
  };
}

test("delete permission accepts a valid token for the same admin and login", async () => {
  globalThis.__securityTestCookies = cookieStore();
  const { token, expiresAt } = await createDeletePermissionToken("admin-1");
  globalThis.__securityTestCookies = cookieStore("session-a", token);
  assert.deepEqual(await getDeletePermissionState("admin-1"), { enabled: true, expiresAt, status: "enabled" });
});

test("delete permission rejects modified or tampered tokens", async () => {
  globalThis.__securityTestCookies = cookieStore();
  const { token } = await createDeletePermissionToken("admin-1");
  const tampered = `${token.slice(0, -1)}${token.endsWith("a") ? "b" : "a"}`;
  globalThis.__securityTestCookies = cookieStore("session-a", tampered);
  assert.deepEqual(await getDeletePermissionState("admin-1"), { enabled: false, expiresAt: null, status: "disabled" });
});

test("delete permission reports a validly signed expired token as expired", async () => {
  const now = Date.now;
  try {
    Date.now = () => 1_000;
    globalThis.__securityTestCookies = cookieStore();
    const { token, expiresAt } = await createDeletePermissionToken("admin-1");
    Date.now = now;
    globalThis.__securityTestCookies = cookieStore("session-a", token);
    assert.deepEqual(await getDeletePermissionState("admin-1"), { enabled: false, expiresAt, status: "expired" });
  } finally {
    Date.now = now;
  }
});

test("delete permission rejects tokens for a different admin or login session", async () => {
  globalThis.__securityTestCookies = cookieStore();
  const { token } = await createDeletePermissionToken("admin-1");
  globalThis.__securityTestCookies = cookieStore("session-a", token);
  assert.equal((await getDeletePermissionState("admin-2")).enabled, false);
  globalThis.__securityTestCookies = cookieStore("session-b", token);
  assert.equal((await getDeletePermissionState("admin-1")).enabled, false);
});

test("delete permission rejects missing tokens and invalid token formats", async () => {
  globalThis.__securityTestCookies = cookieStore();
  assert.deepEqual(await getDeletePermissionState("admin-1"), { enabled: false, expiresAt: null, status: "disabled" });
  for (const value of ["malformed", ".signature", "payload.", "a.b.c"]) {
    globalThis.__securityTestCookies = cookieStore("session-a", value);
    assert.equal((await getDeletePermissionState("admin-1")).enabled, false, `token ${value} must not authorize deletion`);
  }
});
