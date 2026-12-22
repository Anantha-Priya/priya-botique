import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getAdminContext } from "@/lib/admin/get-admin-context";
import { isSameSiteRequest } from "@/lib/admin/is-same-site-request";
import { getCloudinaryServerClient } from "@/lib/cloudinary-server";
import {
  cloudinaryImageFormats,
  cloudinaryMaxImageBytes,
  isValidCloudinaryProductImageId,
} from "@/lib/cloudinary-upload";

const requestSchema = z.object({
  productId: z.string().uuid(),
  publicId: z.string().min(1).max(255),
});

export async function POST(request: NextRequest) {
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  }
  const admin = await getAdminContext();
  if (!admin.user) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }
  if (!admin.isAdmin) {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Uploaded image details are invalid." }, { status: 400 });
  }
  const { productId, publicId } = parsed.data;
  if (!isValidCloudinaryProductImageId(publicId, productId)) {
    return NextResponse.json({ error: "Uploaded image is not scoped to this product." }, { status: 400 });
  }

  const { data: product, error: productError } = await admin.supabase
    .from("products")
    .select("id")
    .eq("id", productId)
    .maybeSingle();
  if (productError || !product) {
    return NextResponse.json({ error: "The selected product was not found." }, { status: productError ? 500 : 404 });
  }

  const configuration = getCloudinaryServerClient();
  if (!configuration) {
    return NextResponse.json({ error: "Cloudinary server configuration is incomplete." }, { status: 503 });
  }
  try {
    const asset = await configuration.client.api.resource(publicId, {
      resource_type: "image",
      type: "upload",
    });
    if (
      asset.resource_type !== "image" ||
      asset.public_id !== publicId ||
      !cloudinaryImageFormats.includes(asset.format as (typeof cloudinaryImageFormats)[number]) ||
      !Number.isSafeInteger(asset.bytes) ||
      asset.bytes <= 0 ||
      asset.bytes > cloudinaryMaxImageBytes
    ) {
      return NextResponse.json({ error: "The uploaded asset does not meet the image requirements." }, { status: 422 });
    }
    return NextResponse.json({ publicId, secureUrl: asset.secure_url });
  } catch {
    return NextResponse.json({ error: "Cloudinary could not verify the uploaded image." }, { status: 404 });
  }
}
