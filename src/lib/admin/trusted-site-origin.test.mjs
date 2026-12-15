import assert from "node:assert/strict";
import test from "node:test";
import { isTrustedSiteOrigin } from "./trusted-site-origin.ts";

test("accepts the configured production site and custom domain", () => {
  const environment = {
    nodeEnv: "production",
    siteUrl: "https://shop.example.com",
  };

  assert.equal(isTrustedSiteOrigin("https://shop.example.com", environment), true);
  assert.equal(isTrustedSiteOrigin("https://www.shop.example.com", environment), false);
});

test("accepts Vercel deployment, branch, and configured production origins", () => {
  const environment = {
    nodeEnv: "production",
    vercel: "1",
    vercelUrl: "priya-git-feature.vercel.app",
    vercelBranchUrl: "priya-git-main.vercel.app",
    vercelProjectProductionUrl: "shop.example.com",
  };

  assert.equal(
    isTrustedSiteOrigin("https://priya-git-feature.vercel.app", environment),
    true,
  );
  assert.equal(
    isTrustedSiteOrigin("https://priya-git-main.vercel.app", environment),
    true,
  );
  assert.equal(
    isTrustedSiteOrigin("https://shop.example.com", environment),
    true,
  );
});

test("accepts loopback origins only in development", () => {
  const environment = { nodeEnv: "development" };

  assert.equal(isTrustedSiteOrigin("http://localhost:3000", environment), true);
  assert.equal(isTrustedSiteOrigin("http://127.0.0.1:3001", environment), true);
  assert.equal(isTrustedSiteOrigin("http://[::1]:3000", environment), true);
  assert.equal(
    isTrustedSiteOrigin("http://localhost.attacker.example", environment),
    false,
  );
  assert.equal(isTrustedSiteOrigin("https://attacker.example", environment), false);
});

test("rejects untrusted origins, malformed values, and unverified Vercel hosts", () => {
  const environment = {
    nodeEnv: "production",
    siteUrl: "https://shop.example.com",
    vercelUrl: "attacker.example",
  };

  assert.equal(isTrustedSiteOrigin("https://attacker.example", environment), false);
  assert.equal(isTrustedSiteOrigin("not-an-origin", environment), false);
  assert.equal(isTrustedSiteOrigin(null, environment), false);
  assert.equal(isTrustedSiteOrigin("http://localhost:3000", environment), false);
  assert.equal(
    isTrustedSiteOrigin(
      "https://attacker.example",
      { ...environment, vercel: "1", vercelUrl: "attacker.example/path" },
    ),
    false,
  );
});

test("does not trust a loopback site URL in production", () => {
  assert.equal(
    isTrustedSiteOrigin("http://localhost:3000", {
      nodeEnv: "production",
      siteUrl: "http://localhost:3000",
    }),
    false,
  );
});
