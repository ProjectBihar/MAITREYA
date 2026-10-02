import type { SupabaseClient } from "@supabase/supabase-js";
import { isAllowedImageUpload } from "../media-safety";

/**
 * Shared image-upload pipeline for the admin editor.
 * Uploads to Supabase Storage and records a row in `media`,
 * rolling back both on failure.
 */

export type UploadedMedia = {
  id: string;
  storagePath: string;
  publicUrl: string | null;
};

/**
 * Storage folders the editor writes to.
 * `social` holds images that exist only for sharing — never a cover, never in
 * the body — so an article can carry a share image of its own.
 */
export type ImageFolder = "covers" | "inline" | "library" | "social";

export function makeStoragePath(fileName: string, folder: ImageFolder): string {
  const extension =
    fileName.split(".").pop()?.toLowerCase() || "jpg";
  const safeExtension = extension.replace(/[^a-z0-9]/g, "");
  const randomPart = Math.random().toString(36).slice(2);
  const timestamp = Date.now();

  return `${folder}/${timestamp}-${randomPart}.${safeExtension || "jpg"}`;
}

export async function uploadArticleImage(
  supabase: SupabaseClient,
  file: File,
  folder: ImageFolder,
  meta: {
    alt?: string | null;
    caption?: string | null;
    credit?: string | null;
  } = {}
): Promise<UploadedMedia> {
  if (!isAllowedImageUpload(file)) {
    throw new Error(
      "Only raster images (JPEG, PNG, WebP, GIF) are allowed. SVG is not permitted."
    );
  }

  const storagePath = makeStoragePath(file.name, folder);

  const { error: uploadError } = await supabase.storage
    .from("article-images")
    .upload(storagePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    throw new Error(`Image upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from("article-images")
    .getPublicUrl(storagePath);

  const { data: media, error: mediaError } = await supabase
    .from("media")
    .insert({
      filename: file.name,
      storage_path: storagePath,
      alt_text: meta.alt ?? null,
      caption: meta.caption ?? null,
      credit: meta.credit ?? null,
    })
    .select("id")
    .single();

  if (mediaError || !media) {
    await supabase.storage.from("article-images").remove([storagePath]);

    throw new Error(
      `Could not save image metadata: ${mediaError?.message || "No media record was returned."}`
    );
  }

  return {
    id: media.id as string,
    storagePath,
    publicUrl: publicUrlData.publicUrl,
  };
}

/** Best-effort cleanup used when an article save fails mid-flight. */
export async function cleanupUploadedMedia(
  supabase: SupabaseClient,
  uploaded: Array<Pick<UploadedMedia, "id" | "storagePath">>
): Promise<void> {
  for (const item of uploaded) {
    try {
      const { error: storageError } = await supabase.storage
        .from("article-images").remove([item.storagePath]);
      if (storageError) {
        console.error("Cover cleanup: storage removal failed", storageError);
        continue; // Keep its media row so the orphan remains discoverable.
      }
    } catch (error) {
      console.error("Cover cleanup: storage removal failed", error);
      continue;
    }

    try {
      const { error: rowError } = await supabase
        .from("media").delete().eq("id", item.id);
      if (rowError) console.error("Cover cleanup: metadata removal failed", rowError);
    } catch (error) {
      console.error("Cover cleanup: metadata removal failed", error);
    }
  }
}
