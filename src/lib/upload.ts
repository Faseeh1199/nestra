"use client";

import { startTransition, useActionState, useState } from "react";
import { browserSupabase, supabaseConfigured } from "@/lib/supabase/client";
import type { ActionResult } from "@/app/actions";

/** Shrinks a photo to max 1600px JPEG in the browser (phone photos go from ~5 MB to ~300 KB). */
async function compress(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Only photos can be uploaded.");
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (blob) return blob;
  } catch { /* format the browser can't decode – fall back to the original */ }
  if (file.size > 5 * 1024 * 1024) throw new Error(`“${file.name}” is too large. Please use a photo under 5 MB.`);
  return file;
}

/** Uploads straight from the browser to Supabase Storage (into the user's own folder, enforced by storage policies). */
export async function uploadPhotos(files: File[], bucket: "listing-media" | "private-uploads" = "listing-media") {
  const sb = browserSupabase();
  if (!sb) return [];
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new Error("Please sign in to upload photos.");
  const paths: string[] = [];
  for (const f of files.slice(0, 8)) {
    const blob = await compress(f);
    const path = `${data.user.id}/${crypto.randomUUID()}.jpg`;
    const { error } = await sb.storage.from(bucket).upload(path, blob, { contentType: blob.type || "image/jpeg" });
    if (error) throw new Error(`Photo upload failed: ${error.message}`);
    paths.push(path);
  }
  return paths;
}

/**
 * Form helper: uploads every <input type=file> in the form first, replaces the files with
 * their storage paths (`<name>_paths`, JSON) and a count (`<name>_count`), then calls the server action.
 */
export function useUploadForm(action: (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>, bucket: "listing-media" | "private-uploads" = "listing-media") {
  const [state, dispatch, pending] = useActionState<ActionResult | null, FormData>(action, null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setUploading(true);
    setUploadError(null);
    (async () => {
      const fileFields = [...new Set([...fd.keys()].filter((k) => fd.getAll(k).some((v) => v instanceof File)))];
      for (const name of fileFields) {
        const files = (fd.getAll(name) as File[]).filter((f) => f.size > 0);
        fd.delete(name);
        fd.set(`${name}_count`, String(files.length));
        if (supabaseConfigured && files.length) fd.set(`${name}_paths`, JSON.stringify(await uploadPhotos(files, bucket)));
      }
      return fd;
    })()
      .then((ready) => startTransition(() => dispatch(ready)))
      .catch((err: Error) => setUploadError(err.message))
      .finally(() => setUploading(false));
  };

  return {
    state: uploadError ? ({ ok: false, error: uploadError } as ActionResult) : state,
    onSubmit,
    pending: pending || uploading,
    uploading,
  };
}
