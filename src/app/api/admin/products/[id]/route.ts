import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDeletePermissionState } from "@/lib/admin/delete-permission";
import {
  cleanupCloudinaryUploads,
  isSignedCloudinaryUploadCandidate,
} from "@/lib/admin/cleanup-cloudinary-upload";
import { getAdminContext } from "@/lib/admin/get-admin-context";
import { isSameSiteRequest } from "@/lib/admin/is-same-site-request";
import { revalidatePublicCatalogue } from "@/lib/catalogue-cache";
import { updateProductSchema } from "@/lib/admin/product-validation";
import { getCloudinaryServerClient } from "@/lib/cloudinary-server";
import {
  cloudinaryImageFormats,
  cloudinaryMaxImageBytes,
  extractCloudinaryPublicId,
  isValidCloudinaryProductImageId,
} from "@/lib/cloudinary-upload";

const idSchema = z.string().uuid();
const uploadedImageSchema = z.object({
  publicId: z.string().min(1).max(255),
  secureUrl: z.string().url(),
  altText: z.string().trim().min(1).max(300),
  uploadParams: z.object({
    overwrite: z.boolean(),
    public_id: z.string().min(1).max(255),
    timestamp: z.number().int(),
    upload_preset: z.string().min(1).max(255),
  }),
  uploadSignature: z.string().min(1).max(128),
});

function buildVariantSku(slug: string, suffix: string): string {
  const prefix = slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-").slice(0, 24);
  const shortId = randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();
  return `${prefix}-${suffix}-${shortId}`;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid product details.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const data = parsed.data;
  const imagesParsed = z.array(uploadedImageSchema).max(20).safeParse(
    body && typeof body === "object" ? (body as { uploadedImages?: unknown }).uploadedImages ?? [] : [],
  );
  if (!imagesParsed.success) {
    return NextResponse.json({ error: "Uploaded image details are invalid." }, { status: 400 });
  }
  const uploadedImages = imagesParsed.data;
  const primaryUploadIndex = z.number().int().min(0).safeParse(
    body && typeof body === "object"
      ? (body as { primaryUploadImageIndex?: unknown }).primaryUploadImageIndex
      : undefined,
  );
  if (
    data.willUploadPrimaryImage &&
    (!primaryUploadIndex.success || primaryUploadIndex.data >= uploadedImages.length)
  ) {
    return NextResponse.json({ error: "Select a valid uploaded primary image." }, { status: 400 });
  }

  const { data: existingProduct, error: existingError } = await admin.supabase
    .from("products")
    .select("id,slug,attributes")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    return NextResponse.json({ error: "Unable to load the selected product." }, { status: 500 });
  }
  if (!existingProduct) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const { data: category, error: categoryError } = await admin.supabase
    .from("categories")
    .select("id,slug")
    .eq("slug", data.categorySlug)
    .maybeSingle();

  if (categoryError || !category) {
    return NextResponse.json({ error: "Selected category was not found." }, { status: 404 });
  }

  const productAttributes: Record<string, unknown> = {
    ...((existingProduct.attributes ?? {}) as Record<string, unknown>),
    material: data.material,
    color: data.color,
  };
  if (data.productType) productAttributes.product_type = data.productType;
  else delete productAttributes.product_type;

  // Read current rows to preserve stable variant IDs and existing attributes.
  const { data: existingVariants, error: variantsFetchError } = await admin.supabase
    .from("product_variants")
    .select("id,size,is_default,attributes")
    .eq("product_id", id);

  if (variantsFetchError) {
    return NextResponse.json(
      { error: "Unable to load the selected product variants." },
      { status: 500 },
    );
  }

  const currentVariants = existingVariants ?? [];
  const variantUpdates: Record<string, unknown>[] = [];

  if (data.categorySlug === "clothing") {
    const enabledSizes = (data.sizeStocks ?? []).filter((item) => item.enabled);
    for (let index = 0; index < enabledSizes.length; index++) {
      const item = enabledSizes[index];
      const match = currentVariants.find((v) => v.size === item.size);
      const isDefault = index === 0;

      variantUpdates.push({
        ...(match ? { id: match.id } : { sku: buildVariantSku(existingProduct.slug, item.size) }),
        size: item.size, color: data.color,
        attributes: { ...((match?.attributes ?? {}) as Record<string, unknown>), material: data.material },
        stock_quantity: item.stock, is_active: true, is_default: isDefault,
      });
    }
  } else {
    // Jewellery or accessories use one non-size variant.
    const stdVariant = currentVariants.find((v) => !v.size) ?? currentVariants[0] ?? null;
    variantUpdates.push({
      ...(stdVariant ? { id: stdVariant.id } : { sku: buildVariantSku(existingProduct.slug, "STD") }),
      size: null, color: data.color,
      attributes: { ...((stdVariant?.attributes ?? {}) as Record<string, unknown>), material: data.material },
      stock_quantity: data.stockQuantity ?? 0, is_active: true, is_default: true,
    });
  }

  const cloudinaryConfiguration = uploadedImages.length ? getCloudinaryServerClient() : null;
  if (uploadedImages.length && !cloudinaryConfiguration) {
    return NextResponse.json({ error: "Cloudinary server configuration is incomplete." }, { status: 503 });
  }
  if (cloudinaryConfiguration) {
    for (const image of uploadedImages) {
      if (
        !isValidCloudinaryProductImageId(image.publicId, id) ||
        !isSignedCloudinaryUploadCandidate(
          cloudinaryConfiguration.client,
          cloudinaryConfiguration.apiSecret,
          image,
          id,
          cloudinaryConfiguration.uploadPreset,
        )
      ) {
        return NextResponse.json({ error: "Uploaded image is not scoped to this product." }, { status: 400 });
      }
      try {
        const asset = await cloudinaryConfiguration.client.api.resource(image.publicId, {
          resource_type: "image",
          type: "upload",
        });
        if (
          asset.resource_type !== "image" ||
          asset.public_id !== image.publicId ||
          asset.secure_url !== image.secureUrl ||
          !cloudinaryImageFormats.includes(asset.format as (typeof cloudinaryImageFormats)[number]) ||
          !Number.isSafeInteger(asset.bytes) ||
          asset.bytes <= 0 ||
          asset.bytes > cloudinaryMaxImageBytes
        ) {
          return NextResponse.json({ error: "The uploaded asset does not meet the image requirements." }, { status: 422 });
        }
      } catch {
        return NextResponse.json({ error: "Cloudinary could not verify an uploaded image." }, { status: 422 });
      }
    }
  }

  const { data: rpcProduct, error: updateError } = await admin.supabase.rpc(
    "update_product_transaction",
    {
      p_product_id: id,
      p_product: {
        category_id: category.id,
        name: data.name,
        description: data.description,
        fabric: data.material,
        attributes: productAttributes,
        base_price: data.price,
        compare_at_price: data.compareAtPrice ?? null,
        is_active: data.isActive,
      },
      p_variants: variantUpdates,
      p_remove_image_ids: data.removeImageIds,
      p_primary_image_id: data.willUploadPrimaryImage ? null : data.primaryImageId ?? null,
      p_new_images: uploadedImages.map(({ secureUrl, altText }) => ({
        image_url: secureUrl,
        alt_text: altText,
      })),
      p_primary_new_image_index: data.willUploadPrimaryImage ? primaryUploadIndex.data : null,
    },
  );
  if (updateError || !rpcProduct) {
    let cleanupWarning: string | undefined;
    if (uploadedImages.length > 0 && cloudinaryConfiguration) {
      try {
        const cleanup = await cleanupCloudinaryUploads(
          admin.supabase,
          cloudinaryConfiguration.client,
          cloudinaryConfiguration.cloudName,
          cloudinaryConfiguration.apiSecret,
          cloudinaryConfiguration.uploadPreset,
          id,
          uploadedImages.map(({ publicId, uploadParams, uploadSignature }) => ({
            publicId,
            uploadParams,
            uploadSignature,
          })),
        );
        if (cleanup.failures.length > 0) {
          cleanupWarning = "Some newly uploaded images could not be cleaned up and may need a retry.";
        }
      } catch (error) {
        console.error("Cloudinary cleanup after product update failure could not finish", {
          productId: id,
          reason: error instanceof Error ? error.message : "Unknown cleanup error",
        });
        cleanupWarning = "Newly uploaded image cleanup could not finish and may need a retry.";
      }
    }
    return NextResponse.json(
      {
        error: updateError?.message ?? "Unable to update product.",
        ...(cleanupWarning ? { cleanupWarning } : {}),
      },
      { status: updateError?.code === "P0002" ? 404 : 500 },
    );
  }

  const { data: updatedImages, error: updatedImagesError } = await admin.supabase
    .from("product_images")
    .select("id,image_url,alt_text,sort_order,is_primary")
    .eq("product_id", id)
    .order("sort_order", { ascending: true });
  if (updatedImagesError) {
    return NextResponse.json({ error: "Product was saved, but its images could not be reloaded." }, { status: 500 });
  }

  revalidatePublicCatalogue();
  return NextResponse.json({ product: rpcProduct, images: updatedImages ?? [] });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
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

  const permission = await getDeletePermissionState(admin.user.id);
  if (!permission.enabled) {
    return NextResponse.json(
      {
        error:
          permission.status === "expired"
            ? "Your deletion permission has expired. Enable it again in Admin Profile."
            : "Product deletion is currently disabled.",
        code:
          permission.status === "expired"
            ? "DELETE_PERMISSION_EXPIRED"
            : "DELETE_PERMISSION_DISABLED",
      },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  if (!idSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  const { data: existingProduct, error: fetchError } = await admin.supabase
    .from("products")
    .select("id,name,product_images(id,image_url)")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json(
      { error: "Unable to load the selected product." },
      { status: 500 },
    );
  }
  if (!existingProduct) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const imageUrls = Array.from(
    new Set(
      (
        (existingProduct.product_images ?? []) as {
          id: string;
          image_url: string;
        }[]
      ).map((img) => img.image_url),
    ),
  );

  const { error: deleteError } = await admin.supabase
    .from("products")
    .delete()
    .eq("id", id);

  if (deleteError) {
    if (deleteError.code === "23503") {
      return NextResponse.json(
        {
          error:
            "This product cannot be deleted permanently because it is referenced by existing order or customer records.",
        },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: deleteError.message || "Unable to delete product." },
      { status: 500 },
    );
  }

  revalidatePublicCatalogue();

  // Safely clean up unshared Cloudinary assets after DB deletion succeeds
  const cloudinaryConfig = getCloudinaryServerClient();
  if (cloudinaryConfig && imageUrls.length > 0) {
    for (const imageUrl of imageUrls) {
      const publicId = extractCloudinaryPublicId(imageUrl, cloudinaryConfig.cloudName);
      if (!publicId) continue;

      const { count } = await admin.supabase
        .from("product_images")
        .select("id", { count: "exact", head: true })
        .eq("image_url", imageUrl);

      if ((count ?? 0) === 0) {
        await cloudinaryConfig.client.uploader
          .destroy(publicId, { resource_type: "image" })
          .catch(() => null);
      }
    }
  }

  revalidatePath("/");
  revalidatePath("/new-arrivals");
  revalidatePath("/admin/products");
  revalidatePath("/admin/new-arrivals");
  revalidatePath("/admin/dashboard");

  return NextResponse.json({ deleted: true, id });
}
