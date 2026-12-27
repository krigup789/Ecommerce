import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { logAdminAction } from "@/lib/auth/audit";
import {
  uploadValidatedImage,
  type StorageBucket,
} from "@/lib/storage/upload";

const ADMIN_BUCKETS = new Set<StorageBucket>([
  "product-images",
  "category-images",
  "collection-images",
  "brand-logos",
  "homepage-banners",
]);

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    const formData = await req.formData();
    const file = formData.get("file");
    const bucket = String(formData.get("bucket") ?? "product-images") as StorageBucket;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }
    if (!ADMIN_BUCKETS.has(bucket)) {
      return NextResponse.json({ error: "Invalid storage bucket" }, { status: 400 });
    }

    const result = await uploadValidatedImage({
      bucket,
      file,
      folder: "uploads",
    });

    await logAdminAction({
      actorId: admin.id,
      action: "ASSET_UPLOAD",
      entityType: "StorageObject",
      entityId: result.path,
      metadata: { bucket, mime: file.type, size: file.size },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
