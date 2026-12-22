import "server-only";

import { timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { v2 as cloudinaryV2 } from "cloudinary";
import {
  cleanupUnreferencedCloudinaryImages,
  type CloudinaryCleanupResult,
} from "@/lib/admin/cloudinary-image-cleanup";
import { isValidCloudinaryProductImageId } from "@/lib/cloudinary-upload";

type CloudinaryClient = typeof cloudinaryV2;
export interface SignedCloudinaryUploadCandidate {
  publicId: string;
  uploadParams: {
    overwrite: boolean;
    public_id: string;
    timestamp: number;
    upload_preset: string;
  };
  uploadSignature: string;
}

export function isSignedCloudinaryUploadCandidate(
  cloudinary: CloudinaryClient,
  apiSecret: string,
  candidate: SignedCloudinaryUploadCandidate,
  productId: string,
  uploadPreset: string,
): boolean {
  if (
    candidate.publicId !== candidate.uploadParams.public_id ||
    !isValidCloudinaryProductImageId(candidate.publicId, productId) ||
    candidate.uploadParams.overwrite !== false ||
    candidate.uploadParams.upload_preset !== uploadPreset ||
    !Number.isSafeInteger(candidate.uploadParams.timestamp) ||
    Math.abs(Date.now() / 1000 - candidate.uploadParams.timestamp) > 3600
  ) {
    return false;
  }

  const expected = cloudinary.utils.api_sign_request(candidate.uploadParams, apiSecret);
  const suppliedBytes = Buffer.from(candidate.uploadSignature);
  const expectedBytes = Buffer.from(expected);
  return suppliedBytes.length === expectedBytes.length && timingSafeEqual(suppliedBytes, expectedBytes);
}

export async function cleanupCloudinaryUploads(
  supabase: SupabaseClient,
  cloudinary: CloudinaryClient,
  cloudName: string,
  apiSecret: string,
  uploadPreset: string,
  productId: string,
  candidates: SignedCloudinaryUploadCandidate[],
): Promise<CloudinaryCleanupResult> {
  const accepted: string[] = [];
  const rejected: CloudinaryCleanupResult["failures"] = [];
  for (const candidate of candidates) {
    if (!isSignedCloudinaryUploadCandidate(cloudinary, apiSecret, candidate, productId, uploadPreset)) {
      rejected.push({ publicId: candidate.publicId, reason: "Upload authorization is invalid or expired." });
    } else {
      accepted.push(candidate.publicId);
    }
  }

  const result = await cleanupUnreferencedCloudinaryImages(
    productId,
    accepted,
    cloudName,
    {
      async listImageUrls() {
        const imageUrls: string[] = [];
        const pageSize = 500;
        for (let from = 0; ; from += pageSize) {
          const { data, error } = await supabase
            .from("product_images")
            .select("image_url")
            .range(from, from + pageSize - 1);
          if (error) throw new Error(`Unable to verify product image references: ${error.message}`);
          imageUrls.push(...(data ?? []).map((row) => row.image_url));
          if (!data || data.length < pageSize) return imageUrls;
        }
      },
      async findAsset(publicId) {
        try {
          const asset = await cloudinary.api.resource(publicId, {
            resource_type: "image",
            type: "upload",
          });
          return { publicId: asset.public_id };
        } catch (error) {
          if (typeof error === "object" && error !== null && "http_code" in error && error.http_code === 404) {
            return null;
          }
          throw error;
        }
      },
      async destroyAsset(publicId) {
        const response = await cloudinary.uploader.destroy(publicId, {
          resource_type: "image",
        });
        if (response.result === "ok") return "ok";
        if (response.result === "not found") return "not found";
        throw new Error(`Cloudinary returned cleanup result: ${response.result}`);
      },
    },
  );
  result.failures.unshift(...rejected);

  for (const failure of result.failures) {
    console.error("Cloudinary upload cleanup failed", {
      productId,
      publicId: failure.publicId,
      reason: failure.reason,
    });
  }
  return result;
}
