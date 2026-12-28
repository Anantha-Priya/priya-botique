import "server-only";

import { v2 as cloudinary } from "cloudinary";
import { getCloudinaryConfiguration } from "@/lib/env.server.ts";
import { cloudinaryUploadPreset } from "@/lib/cloudinary-upload";

export function getCloudinaryServerClient() {
  const configuration = getCloudinaryConfiguration();
  if (!configuration) return null;
  const { cloudName, apiKey, apiSecret } = configuration;

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return {
    client: cloudinary,
    cloudName,
    apiKey,
    apiSecret,
    uploadPreset:
      process.env.CLOUDINARY_UPLOAD_PRESET?.trim() || cloudinaryUploadPreset,
  };
}
