import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../");
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/lib/cloudinary-server")) {
      const source = "export function getCloudinaryServerClient(){return globalThis.__adminRouteCloudinary()}";
      return nextResolve(`data:text/javascript,${encodeURIComponent(source)}`, context);
    }
    if (specifier.startsWith("@/lib/admin/cleanup-cloudinary-upload")) {
      const source = "export function cleanupCloudinaryUploads(){return globalThis.__adminRouteCleanup()} export function isSignedCloudinaryUploadCandidate(){return true}";
      return nextResolve(`data:text/javascript,${encodeURIComponent(source)}`, context);
    }
    if (specifier.startsWith("@/lib/admin/delete-permission")) {
      const source = "export const DELETE_PERMISSION_COOKIE='permission';export const DELETE_PERMISSION_TTL_MS=300000;export function createDeletePermissionToken(id){return globalThis.__adminRouteCreatePermissionToken(id)};export function getDeletePermissionState(id){return globalThis.__adminRoutePermissionState(id)}";
      return nextResolve(`data:text/javascript,${encodeURIComponent(source)}`, context);
    }
    if (specifier.startsWith("@/lib/supabase/env")) {
      return nextResolve("data:text/javascript,export function getSupabaseEnvironment(){return {url:'https://example.test',publishableKey:'public-key'}}", context);
    }
    if (specifier === "@supabase/supabase-js") {
      const source = "export function createClient(...args){return globalThis.__adminRouteVerifyClient(...args)}";
      return nextResolve(`data:text/javascript,${encodeURIComponent(source)}`, context);
    }
    if (specifier.startsWith("@/")) {
      const routeTest = specifier.endsWith("?admin-route-test");
      const cleanSpecifier = routeTest ? specifier.slice(0, -"?admin-route-test".length) : specifier;
      const target = path.join(root, "src", cleanSpecifier.slice(2));
      const url = pathToFileURL(path.extname(target) ? target : `${target}.ts`).href;
      return nextResolve(cleanSpecifier === "@/lib/admin/get-admin-context" ? url : `${url}?admin-route-test`, context);
    }
    if (specifier === "server-only") return nextResolve("data:text/javascript,", context);
    if (specifier === "next/cache") return nextResolve("data:text/javascript,export function revalidatePath(){};export function revalidateTag(){}", context);
    if (specifier === "next/headers") return nextResolve("data:text/javascript,export async function cookies(){return {get(){return undefined},getAll(){return []}}}", context);
    if (specifier === "next/server") return nextResolve(pathToFileURL(path.join(root, "node_modules/next/server.js")).href, context);
    if (specifier.startsWith(".") && context.parentURL?.startsWith(pathToFileURL(path.join(root, "src")).href) && !path.extname(specifier)) {
      const target = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
      return nextResolve(pathToFileURL(`${target}.ts`).href, context);
    }
    return nextResolve(specifier, context);
  },
});

let context = { user: { id: "admin-1", email: "admin@example.com" }, isAdmin: true };
let sameSite = true;
let dbCalls = [];
let dbOperations = [];
let outcomes = new Map();
let cloudinaryAsset = {
  resource_type: "image", public_id: "priya-products/11111111-1111-4111-8111-111111111111/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  secure_url: "https://res.cloudinary.com/demo/image/upload/a.jpg", format: "jpg", bytes: 1000,
};
let cloudinaryFailure = false;
let cleanupResult = { deleted: [], alreadyAbsent: [], referenced: [], failures: [] };
let deletePermission = { enabled: false, expiresAt: null, status: "disabled" };
let permissionTokenCalls = [];
let permissionToken = { token: "signed-permission-token", expiresAt: 987654321 };
let credentialResult = { data: { user: { id: "admin-1" } }, error: null };
process.env.NODE_ENV = "development";
globalThis.__adminRouteCloudinary = () => ({ client: {
  utils: { api_sign_request: () => "signed" },
  api: { resource: async () => { if (cloudinaryFailure) throw new Error("Cloudinary unavailable"); return cloudinaryAsset; } },
  uploader: { destroy: async () => ({ result: "ok" }) },
}, cloudName: "demo", apiKey: "key", apiSecret: "secret", uploadPreset: "preset" });
globalThis.__adminRouteCleanup = () => cleanupResult;
globalThis.__adminRoutePermissionState = async () => deletePermission;
globalThis.__adminRouteCreatePermissionToken = async (userId) => {
  permissionTokenCalls.push(userId);
  return permissionToken;
};
globalThis.__adminRouteVerifyClient = () => ({ auth: {
  signInWithPassword: async (credentials) => {
    globalThis.__adminRouteCredentialCalls.push(credentials);
    return credentialResult;
  },
} });
globalThis.__adminRouteCredentialCalls = [];
process.env.CLOUDINARY_CLOUD_NAME = "demo";
process.env.CLOUDINARY_API_KEY = "key";
process.env.CLOUDINARY_API_SECRET = "secret";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.test";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "key";

const routeAliases = {
  "@/lib/admin/get-admin-context": { getAdminContext: async () => context },
  "@/lib/admin/is-same-site-request": { isSameSiteRequest: () => sameSite },
  "@/lib/catalogue-cache": { revalidatePublicCatalogue() {} },
  "@/lib/cloudinary-server": { getCloudinaryServerClient: () => ({
    client: {
      utils: { api_sign_request: () => "signed" },
      api: { resource: async () => { if (cloudinaryFailure) throw new Error("Cloudinary unavailable"); return cloudinaryAsset; } },
      uploader: { destroy: async () => ({ result: "ok" }) },
    }, cloudName: "demo", apiKey: "key", apiSecret: "secret", uploadPreset: "preset",
  }) },
  "@/lib/admin/cleanup-cloudinary-upload": {
    cleanupCloudinaryUploads: async () => cleanupResult,
    isSignedCloudinaryUploadCandidate: () => true,
  },
  "@/lib/cloudinary-upload": {
    isValidCloudinaryProductImageId: (publicId, productId) => publicId.startsWith(`priya-products/${productId}/`),
    cloudinaryImageFormats: ["jpg", "png", "webp"], cloudinaryMaxImageBytes: 10_000_000,
    extractCloudinaryPublicId: () => null,
  },
};
for (const [specifier, exports] of Object.entries(routeAliases)) {
  mock.module(specifier === "@/lib/admin/get-admin-context" ? specifier : `${specifier}?admin-route-test`, { exports, cache: true });
}
const productId = "11111111-1111-4111-8111-111111111111";
const imagePublicId = `priya-products/${productId}/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`;
const imageUrl = "https://res.cloudinary.com/demo/image/upload/a.jpg";
function setResult(table, terminal, result) { outcomes.set(`${table}:${terminal}`, result); }
function supabase() {
  const db = { from(table) {
    dbCalls.push(table);
    const query = { table, op: "select" };
    for (const method of ["select", "eq", "order", "range", "update", "insert", "delete"]) {
      query[method] = () => { if (["update", "insert", "delete"].includes(method)) { query.op = method; dbOperations.push(`${table}:${method}`); } return query; };
    }
    for (const terminal of ["maybeSingle", "single"]) query[terminal] = async () => outcomes.get(`${table}:${query.op}:${terminal}`) ?? outcomes.get(`${table}:${terminal}`) ?? { data: null, error: null };
    query.then = (resolve, reject) => Promise.resolve(outcomes.get(`${table}:${query.op}:then`) ?? outcomes.get(`${table}:then`) ?? { data: [], error: null, count: 0 }).then(resolve, reject);
    return query;
  }, rpc: async (name) => outcomes.get(`rpc:${name}`) ?? { data: { id: productId, name: "Silk Stole" }, error: null } };
  return db;
}
function asAdmin() { context = { user: { id: "admin-1", email: "admin@example.com" }, isAdmin: true, supabase: supabase() }; }
function req(method, body, url = "https://shop.example.test/api") {
  const request = new Request(url, { method, headers: { "content-type": "application/json", origin: "http://localhost:3000" }, ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) });
  Object.defineProperty(request, "nextUrl", { value: new URL(url) });
  return request;
}
async function status(response, expected) { assert.equal(response.status, expected); }
async function authCases(handler, requestFactory, ...extra) {
  dbCalls = []; context = { user: null, isAdmin: false, supabase: supabase() };
  await status(await handler(requestFactory(), ...extra), 401); assert.deepEqual(dbCalls, []);
  dbCalls = []; context = { user: { id: "customer" }, isAdmin: false, supabase: supabase() };
  await status(await handler(requestFactory(), ...extra), 403); assert.deepEqual(dbCalls, []);
  asAdmin();
}
function productBody() { return { categorySlug: "accessories", name: "Silk Stole", price: 100, material: "Silk", color: "Ivory", stockQuantity: 2 }; }

const products = await import("./products/route.ts");
const product = await import("./products/[id]/route.ts");
const pin = await import("./products/[id]/pin/route.ts");
const contacts = await import("./contact-messages/route.ts");
const permission = await import("./delete-permission/route.ts");
const signature = await import("./cloudinary-signature/route.ts");
const images = await import("./product-images/route.ts");
const cleanup = await import("./product-images/cleanup/route.ts");
const verify = await import("./product-images/verify/route.ts");

test("products POST enforces auth, validates payload, creates rows and reports database errors", async () => {
  await authCases(products.POST, () => req("POST", productBody()));
  await status(await products.POST(req("POST", { name: "bad" })), 400);
  setResult("categories", "maybeSingle", { data: { id: "cat-1" }, error: null });
  setResult("products", "single", { data: { id: productId, name: "Silk Stole", slug: "silk-stole" }, error: null });
  await status(await products.POST(req("POST", productBody())), 201);
  setResult("categories", "maybeSingle", { data: null, error: { message: "db down" } });
  await status(await products.POST(req("POST", productBody())), 500);
});

test("products [id] PATCH and DELETE enforce auth and validate/update/delete safely", async () => {
  const params = { params: Promise.resolve({ id: productId }) };
  await authCases(product.PATCH, () => req("PATCH", productBody()), params);
  await status(await product.PATCH(req("PATCH", {}), params), 400);
  setResult("products", "maybeSingle", { data: { id: productId, slug: "silk-stole", attributes: {} }, error: null });
  setResult("categories", "maybeSingle", { data: { id: "cat-1" }, error: null });
  setResult("product_variants", "then", { data: [], error: null });
  outcomes.set("rpc:update_product_transaction", { data: { id: productId }, error: null });
  setResult("product_images", "then", { data: [], error: null });
  await status(await product.PATCH(req("PATCH", { ...productBody(), removeImageIds: [] }), params), 200);
  setResult("products", "maybeSingle", { data: null, error: { message: "db down" } });
  await status(await product.PATCH(req("PATCH", { ...productBody(), removeImageIds: [] }), params), 500);
  await authCases(product.DELETE, () => req("DELETE"), params);
  deletePermission = { enabled: true, expiresAt: Date.now() + 300_000, status: "enabled" };
  dbCalls = [];
  dbOperations = [];
  setResult("products", "maybeSingle", { data: { id: productId, name: "Silk Stole", product_images: [] }, error: null });
  setResult("products", "delete:then", { data: null, error: null });
  const response = await product.DELETE(req("DELETE"), params);
  await status(response, 200);
  assert.deepEqual(await response.json(), { deleted: true, id: productId });
  assert.deepEqual(dbOperations, ["products:delete"]);
});

test("products [id]/pin PATCH enforces auth, validation, success and database failure", async () => {
  const params = { params: Promise.resolve({ id: productId }) };
  await authCases(pin.PATCH, () => req("PATCH", { isPinned: true }), params);
  await status(await pin.PATCH(req("PATCH", {}), params), 400);
  setResult("products", "maybeSingle", { data: { id: productId, name: "Silk Stole", is_pinned: true }, error: null });
  await status(await pin.PATCH(req("PATCH", { isPinned: true }), params), 200);
  setResult("products", "maybeSingle", { data: null, error: { message: "db down" } });
  await status(await pin.PATCH(req("PATCH", { isPinned: true }), params), 500);
});

test("contact-messages GET/PATCH enforce auth, validate, query and handle database errors", async () => {
  await authCases(contacts.GET, () => req("GET"));
  await status(await contacts.GET(req("GET", undefined, "https://shop.example.test/api?status=nope")), 400);
  setResult("contact_messages", "then", { data: [{ id: "c1" }], error: null, count: 1 });
  await status(await contacts.GET(req("GET")), 200);
  setResult("contact_messages", "then", { data: null, error: { message: "db down" } });
  await status(await contacts.GET(req("GET")), 500);
  await authCases(contacts.PATCH, () => req("PATCH", { id: productId, status: "resolved" }));
  await status(await contacts.PATCH(req("PATCH", { id: "bad", status: "wrong" })), 400);
  setResult("contact_messages", "maybeSingle", { data: { id: productId, status: "resolved" }, error: null });
  await status(await contacts.PATCH(req("PATCH", { id: productId, status: "resolved" })), 200);
  setResult("contact_messages", "maybeSingle", { data: null, error: { message: "db down" } });
  await status(await contacts.PATCH(req("PATCH", { id: productId, status: "resolved" })), 500);
});

test("delete-permission GET/POST enforce auth, validate and enable or disable permission safely", async () => {
  await authCases(permission.GET, () => req("GET"));
  deletePermission = { enabled: false, expiresAt: null, status: "disabled" };
  await status(await permission.GET(req("GET")), 200);
  await authCases(permission.POST, () => req("POST", { action: "disable" }));
  await status(await permission.POST(req("POST", { action: "unknown" })), 400);
  await status(await permission.POST(req("POST", { action: "disable" })), 200);

  globalThis.__adminRouteCredentialCalls = [];
  permissionTokenCalls = [];
  credentialResult = { data: { user: null }, error: { message: "invalid credentials" } };
  const rejected = await permission.POST(req("POST", { action: "enable", password: "wrong-password" }));
  await status(rejected, 401);
  assert.deepEqual(await rejected.json(), { error: "Current password is incorrect." });
  assert.deepEqual(permissionTokenCalls, []);

  credentialResult = { data: { user: { id: "admin-1" } }, error: null };
  const enabled = await permission.POST(req("POST", { action: "enable", password: "correct-password" }));
  await status(enabled, 200);
  assert.deepEqual(await enabled.json(), { enabled: true, expiresAt: permissionToken.expiresAt, status: "enabled" });
  assert.deepEqual(globalThis.__adminRouteCredentialCalls, [
    { email: "admin@example.com", password: "wrong-password" },
    { email: "admin@example.com", password: "correct-password" },
  ]);
  assert.deepEqual(permissionTokenCalls, ["admin-1"]);
  assert.match(enabled.headers.get("set-cookie") ?? "", /permission=signed-permission-token/);
});

test("cloudinary-signature POST enforces auth, validates, signs and handles product lookup errors", async () => {
  await authCases(signature.POST, () => req("POST", { productId }));
  await status(await signature.POST(req("POST", {})), 400);
  setResult("products", "maybeSingle", { data: { id: productId }, error: null });
  await status(await signature.POST(req("POST", { productId })), 200);
  setResult("products", "maybeSingle", { data: null, error: { message: "db down" } });
  await status(await signature.POST(req("POST", { productId })), 500);
});

test("product-images POST enforces auth, validates Cloudinary asset and persists image", async () => {
  await authCases(images.POST, () => req("POST", { productId, publicId: imagePublicId, secureUrl: imageUrl, altText: "Silk" }));
  await status(await images.POST(req("POST", {})), 400);
  setResult("products", "maybeSingle", { data: { id: productId }, error: null });
  setResult("product_images", "then", { data: [], error: null });
  setResult("product_images", "single", { data: { id: "image-1" }, error: null });
  await status(await images.POST(req("POST", { productId, publicId: imagePublicId, secureUrl: imageUrl, altText: "Silk" })), 201);
  setResult("products", "maybeSingle", { data: null, error: { message: "db down" } });
  await status(await images.POST(req("POST", { productId, publicId: imagePublicId, secureUrl: imageUrl, altText: "Silk" })), 500);
  cloudinaryFailure = true;
  await status(await images.POST(req("POST", { productId, publicId: imagePublicId, secureUrl: imageUrl, altText: "Silk" })), 422);
  cloudinaryFailure = false;
});

test("product-images/cleanup POST enforces auth, validates and returns cleanup failures", async () => {
  await authCases(cleanup.POST, () => req("POST", { productId, candidates: [] }));
  await status(await cleanup.POST(req("POST", { productId: "bad", candidates: [] })), 400);
  cleanupResult = { deleted: [{ publicId: imagePublicId }], alreadyAbsent: [], referenced: [], failures: [{ publicId: imagePublicId, reason: "provider unavailable" }] };
  const response = await cleanup.POST(req("POST", { productId, candidates: [] }));
  await status(response, 200);
  const result = await response.json();
  assert.equal(result.deletedCount, 1);
  assert.deepEqual(result.failures, [{ publicId: imagePublicId, reason: "provider unavailable" }]);
});

test("product-images/verify POST enforces auth, validates, verifies asset and handles failures", async () => {
  await authCases(verify.POST, () => req("POST", { productId, publicId: imagePublicId }));
  await status(await verify.POST(req("POST", {})), 400);
  setResult("products", "maybeSingle", { data: { id: productId }, error: null });
  await status(await verify.POST(req("POST", { productId, publicId: imagePublicId })), 200);
  setResult("products", "maybeSingle", { data: null, error: { message: "db down" } });
  await status(await verify.POST(req("POST", { productId, publicId: imagePublicId })), 500);
  setResult("products", "maybeSingle", { data: { id: productId }, error: null });
  cloudinaryFailure = true;
  await status(await verify.POST(req("POST", { productId, publicId: imagePublicId })), 404);
  cloudinaryFailure = false;
});
