const cloudinaryHost = "res.cloudinary.com";
const maxDeliveryWidth = 2560;
const existingTransformPattern =
  /^(?:a|ar|b|c|d|e|f|fl|g|h|l|o|q|r|t|u|w|x|y)_/;

export function isCloudinaryImageUrl(imageUrl: string): boolean {
  let url: URL;

  try {
    url = new URL(imageUrl);
  } catch {
    return false;
  }

  if (url.hostname !== cloudinaryHost) return false;

  const pathParts = url.pathname.split("/");
  const uploadIndex = pathParts.indexOf("upload");

  return pathParts[2] === "image" && uploadIndex >= 0;
}

export function optimizeCloudinaryImageUrl(
  imageUrl: string,
  requestedWidth = 1600,
): string {
  if (!isCloudinaryImageUrl(imageUrl)) return imageUrl;

  const url = new URL(imageUrl);
  const pathParts = url.pathname.split("/");
  const uploadIndex = pathParts.indexOf("upload");

  const nextPathPart = pathParts[uploadIndex + 1];
  if (nextPathPart && existingTransformPattern.test(nextPathPart)) {
    return imageUrl;
  }

  const safeRequestedWidth = Number.isFinite(requestedWidth)
    ? Math.round(requestedWidth)
    : 1600;
  const width = Math.min(maxDeliveryWidth, Math.max(1, safeRequestedWidth));
  pathParts.splice(uploadIndex + 1, 0, `f_auto,q_auto,c_limit,w_${width}`);
  url.pathname = pathParts.join("/");
  return url.toString();
}

export function cloudinaryImageLoader({
  src,
  width,
}: {
  src: string;
  width: number;
}): string {
  if (!isCloudinaryImageUrl(src)) return src;

  const safeRequestedWidth = Number.isFinite(width)
    ? Math.round(width)
    : 1600;
  const deliveryWidth = Math.min(maxDeliveryWidth, Math.max(1, safeRequestedWidth));
  const url = new URL(src);
  const pathParts = url.pathname.split("/");
  const uploadIndex = pathParts.indexOf("upload");

  let nextTransformIndex = uploadIndex + 1;
  const existingTransforms: string[] = [];
  while (
    pathParts[nextTransformIndex] &&
    existingTransformPattern.test(pathParts[nextTransformIndex])
  ) {
    existingTransforms.push(pathParts[nextTransformIndex]);
    nextTransformIndex += 1;
  }

  const transformTokens = existingTransforms.flatMap((transform) =>
    transform.split(","),
  );
  const usesAutomaticFormat = transformTokens.some((token) => token.startsWith("f_"));
  const usesAutomaticQuality = transformTokens.some((token) => token.startsWith("q_"));
  const newTransform = [
    usesAutomaticFormat ? null : "f_auto",
    usesAutomaticQuality ? null : "q_auto",
    "c_limit",
    `w_${deliveryWidth}`,
  ]
    .filter(Boolean)
    .join(",");

  const simpleDeliveryTokens = new Set(["c_limit"]);
  if (
    existingTransforms.length === 1 &&
    transformTokens.every(
      (token) =>
        simpleDeliveryTokens.has(token) ||
        /^f_[a-z0-9]+$/.test(token) ||
        /^q_[a-z0-9]+$/.test(token) ||
        /^w_\d+$/.test(token),
    )
  ) {
    const format = transformTokens.find((token) => token.startsWith("f_")) ?? "f_auto";
    const quality = transformTokens.find((token) => token.startsWith("q_")) ?? "q_auto";
    pathParts[uploadIndex + 1] = `${format},${quality},c_limit,w_${deliveryWidth}`;
  } else {
    pathParts.splice(nextTransformIndex, 0, newTransform);
  }

  url.pathname = pathParts.join("/");
  return url.toString();
}
