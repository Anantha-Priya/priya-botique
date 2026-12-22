import {
  extractCloudinaryPublicId,
  isValidCloudinaryProductImageId,
} from "../cloudinary-upload.ts";

export interface CloudinaryCleanupDependencies {
  listImageUrls(): Promise<string[]>;
  findAsset(publicId: string): Promise<{ publicId: string } | null>;
  destroyAsset(publicId: string): Promise<"ok" | "not found">;
}

export interface CloudinaryCleanupResult {
  deleted: string[];
  alreadyAbsent: string[];
  referenced: string[];
  failures: { publicId: string; reason: string }[];
}

function isReferenced(imageUrls: string[], publicId: string, cloudName: string): boolean {
  return imageUrls.some((url) => extractCloudinaryPublicId(url, cloudName) === publicId);
}

/**
 * Best effort and safe to repeat: each delete is preceded by two fresh database
 * reference checks, including one immediately before the external delete.
 */
export async function cleanupUnreferencedCloudinaryImages(
  productId: string,
  candidatePublicIds: string[],
  cloudName: string,
  dependencies: CloudinaryCleanupDependencies,
): Promise<CloudinaryCleanupResult> {
  const result: CloudinaryCleanupResult = {
    deleted: [],
    alreadyAbsent: [],
    referenced: [],
    failures: [],
  };

  for (const publicId of new Set(candidatePublicIds)) {
    if (!isValidCloudinaryProductImageId(publicId, productId)) {
      result.failures.push({ publicId, reason: "Asset ID is not scoped to this product." });
      continue;
    }

    try {
      const initialReferences = await dependencies.listImageUrls();
      if (isReferenced(initialReferences, publicId, cloudName)) {
        result.referenced.push(publicId);
        continue;
      }

      const asset = await dependencies.findAsset(publicId);
      if (asset && asset.publicId !== publicId) {
        throw new Error("Cloudinary returned a different asset ID.");
      }

      const latestReferences = await dependencies.listImageUrls();
      if (isReferenced(latestReferences, publicId, cloudName)) {
        result.referenced.push(publicId);
        continue;
      }

      if (!asset) {
        result.alreadyAbsent.push(publicId);
        continue;
      }

      const deletion = await dependencies.destroyAsset(publicId);
      if (deletion === "ok") result.deleted.push(publicId);
      else result.alreadyAbsent.push(publicId);
    } catch (error) {
      result.failures.push({
        publicId,
        reason: error instanceof Error ? error.message : "Cloudinary cleanup failed.",
      });
    }
  }

  return result;
}
