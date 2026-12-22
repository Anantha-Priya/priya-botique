import assert from "node:assert/strict";
import test from "node:test";
import { cleanupUnreferencedCloudinaryImages } from "./cloudinary-image-cleanup.ts";

// Unit tests use mocked product-image references and Cloudinary API results.

const productId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const makePublicId = (suffix) => `priya-products/${productId}/${suffix.repeat(32)}`;
const cloudName = "test-cloud";
const imageUrl = (publicId) =>
  `https://res.cloudinary.com/${cloudName}/image/upload/v123/${publicId}.jpg`;

function mockedDependencies({ urls = [], assets = [], destroy = async () => "ok", onList } = {}) {
  return {
    listImageUrls: async () => {
      onList?.();
      return typeof urls === "function" ? urls() : urls;
    },
    findAsset: async (publicId) => assets.includes(publicId) ? { publicId } : null,
    destroyAsset: destroy,
  };
}

test("mocked reference checks delete only unreferenced assets and preserve existing image records", async () => {
  const retained = makePublicId("b");
  const orphan = makePublicId("c");
  const deleted = [];
  const result = await cleanupUnreferencedCloudinaryImages(
    productId,
    [retained, orphan],
    cloudName,
    mockedDependencies({
      urls: [imageUrl(retained)],
      assets: [retained, orphan],
      destroy: async (publicId) => { deleted.push(publicId); return "ok"; },
    }),
  );

  assert.deepEqual(deleted, [orphan]);
  assert.deepEqual(result.referenced, [retained]);
  assert.deepEqual(result.deleted, [orphan]);
});

test("a Cloudinary delete failure is reported without claiming the asset was removed", async () => {
  const publicId = makePublicId("d");
  const result = await cleanupUnreferencedCloudinaryImages(
    productId,
    [publicId],
    cloudName,
    mockedDependencies({
      assets: [publicId],
      destroy: async () => { throw new Error("Cloudinary unavailable"); },
    }),
  );

  assert.equal(result.deleted.length, 0);
  assert.deepEqual(result.failures, [{ publicId, reason: "Cloudinary unavailable" }]);
});

test("partial uploads clean up assets that exist and safely accept already absent assets", async () => {
  const uploaded = makePublicId("e");
  const failedRequestAsset = makePublicId("f");
  const deleted = [];
  const result = await cleanupUnreferencedCloudinaryImages(
    productId,
    [uploaded, failedRequestAsset],
    cloudName,
    mockedDependencies({
      assets: [uploaded],
      destroy: async (publicId) => { deleted.push(publicId); return "ok"; },
    }),
  );

  assert.deepEqual(deleted, [uploaded]);
  assert.deepEqual(result.deleted, [uploaded]);
  assert.deepEqual(result.alreadyAbsent, [failedRequestAsset]);
});

test("cleanup rechecks references immediately before delete and preserves a newly referenced primary image", async () => {
  const publicId = makePublicId("a");
  let listCount = 0;
  let destroyCalls = 0;
  const result = await cleanupUnreferencedCloudinaryImages(
    productId,
    [publicId],
    cloudName,
    mockedDependencies({
      assets: [publicId],
      onList: () => { listCount += 1; },
      urls: () => listCount >= 2 ? [imageUrl(publicId)] : [],
      destroy: async () => { destroyCalls += 1; return "ok"; },
    }),
  );

  assert.equal(destroyCalls, 0);
  assert.deepEqual(result.referenced, [publicId]);
});

test("cleanup retries are idempotent and deduplicate candidate IDs", async () => {
  const publicId = makePublicId("9");
  let assetExists = true;
  let attempts = 0;
  const dependencies = {
    listImageUrls: async () => [],
    findAsset: async (id) => assetExists ? { publicId: id } : null,
    destroyAsset: async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("temporary delete failure");
      assetExists = false;
      return "ok";
    },
  };

  const first = await cleanupUnreferencedCloudinaryImages(
    productId, [publicId, publicId], cloudName, dependencies,
  );
  const retry = await cleanupUnreferencedCloudinaryImages(
    productId, [publicId], cloudName, dependencies,
  );
  const repeated = await cleanupUnreferencedCloudinaryImages(
    productId, [publicId], cloudName, dependencies,
  );

  assert.equal(attempts, 2);
  assert.equal(first.failures.length, 1);
  assert.deepEqual(retry.deleted, [publicId]);
  assert.deepEqual(repeated.alreadyAbsent, [publicId]);
});
