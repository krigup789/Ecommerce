import "server-only";
import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export type StorageBucket =
  | "product-images"
  | "category-images"
  | "collection-images"
  | "brand-logos"
  | "homepage-banners"
  | "profile-images"
  | "custom-design-references";

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function hasValidMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === "image/webp") {
    return (
      buf.toString("ascii", 0, 4) === "RIFF" &&
      buf.toString("ascii", 8, 12) === "WEBP"
    );
  }
  return false;
}

export async function uploadValidatedImage(params: {
  bucket: StorageBucket;
  file: File;
  folder: string;
}): Promise<{ path: string; publicUrl?: string }> {
  if (!ALLOWED_IMAGE_TYPES.has(params.file.type)) {
    throw new Error("Unsupported file format. Only JPG, PNG, and WebP are allowed.");
  }
  if (params.file.size > MAX_UPLOAD_BYTES) {
    throw new Error("File exceeds the 5 MB size limit.");
  }

  const buffer = Buffer.from(await params.file.arrayBuffer());
  if (!hasValidMagicBytes(buffer, params.file.type)) {
    throw new Error("Invalid image file signature.");
  }

  const safeFolder = params.folder.replace(/[^a-zA-Z0-9/_-]/g, "");
  const ext = EXT_BY_MIME[params.file.type] ?? "bin";
  const path = `${safeFolder}/${crypto.randomUUID()}.${ext}`;

  const supabase = createAdminClient();
  const { error } = await supabase.storage
    .from(params.bucket)
    .upload(path, buffer, {
      contentType: params.file.type,
      upsert: false,
    });

  if (error) throw new Error(error.message);

  const isPrivate =
    params.bucket === "profile-images" ||
    params.bucket === "custom-design-references";

  if (isPrivate) {
    return { path };
  }

  const { data } = supabase.storage.from(params.bucket).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

export async function createPrivateSignedUrl(
  bucket: "profile-images" | "custom-design-references",
  path: string,
  expiresInSeconds = 300
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}
