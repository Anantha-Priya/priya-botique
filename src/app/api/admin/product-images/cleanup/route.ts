import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { cleanupCloudinaryUploads } from "@/lib/admin/cleanup-cloudinary-upload";
import { getAdminContext } from "@/lib/admin/get-admin-context";
import { isSameSiteRequest } from "@/lib/admin/is-same-site-request";
import { getCloudinaryServerClient } from "@/lib/cloudinary-server";

const requestSchema = z.object({
  productId: z.string().uuid(),
  candidates: z.array(z.object({
    publicId: z.string().min(1).max(255),
    uploadParams: z.object({
      overwrite: z.boolean(),
      public_id: z.string().min(1).max(255),
      timestamp: z.number().int(),
      upload_preset: z.string().min(1).max(255),
    }),
    uploadSignature: z.string().min(1).max(128),
  })).max(20),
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

  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Uploaded image cleanup details are invalid." }, { status: 400 });
  }

  const configuration = getCloudinaryServerClient();
  if (!configuration) {
    return NextResponse.json({ error: "Cloudinary server configuration is incomplete." }, { status: 503 });
  }

  const result = await cleanupCloudinaryUploads(
    admin.supabase,
    configuration.client,
    configuration.cloudName,
    configuration.apiSecret,
    configuration.uploadPreset,
    parsed.data.productId,
    parsed.data.candidates,
  );
  return NextResponse.json({
    deletedCount: result.deleted.length,
    alreadyAbsentCount: result.alreadyAbsent.length,
    referencedCount: result.referenced.length,
    failures: result.failures.map(({ publicId, reason }) => ({ publicId, reason })),
  });
}
