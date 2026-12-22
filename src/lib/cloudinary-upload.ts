export const cloudinaryImageMimeTypes = [
  "image/avif",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const cloudinaryImageFormats = ["avif", "jpg", "png", "webp"] as const;
export const cloudinaryMaxImageBytes = 10 * 1024 * 1024;
export const cloudinaryUploadPreset = "priya-product-images";

export function isAllowedCloudinaryImage(file: {
  type: string;
  size: number;
}): boolean {
  return (
    cloudinaryImageMimeTypes.some((mimeType) => mimeType === file.type) &&
    file.size > 0 &&
    file.size <= cloudinaryMaxImageBytes
  );
}

export function isValidCloudinaryProductImageId(
  publicId: string,
  productId: string,
): boolean {
  const safeProductId = productId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^priya-products/${safeProductId}/[a-f0-9]{32}$`).test(
    publicId,
  );
}

export function extractCloudinaryPublicId(imageUrl: string, cloudName: string): string | null {
  try {
    const parsed = new URL(imageUrl);
    if (parsed.hostname !== "res.cloudinary.com") return null;
    const prefix = `/${cloudName}/image/upload/`;
    const idx = parsed.pathname.indexOf(prefix);
    if (idx === -1) return null;

    const segments = parsed.pathname.slice(idx + prefix.length).split("/").filter(Boolean);
    while (segments.length > 0 && (segments[0].includes(",") || /^(f|q|w|h|c|dpr)_/.test(segments[0]))) {
      segments.shift();
    }
    if (segments.length > 0 && /^v\d+$/.test(segments[0])) segments.shift();
    if (segments.length === 0) return null;

    const joined = segments.join("/");
    const lastDot = joined.lastIndexOf(".");
    return lastDot > 0 ? joined.slice(0, lastDot) : joined;
  } catch {
    return null;
  }
}
