import { supabase } from "@/integrations/supabase/client";

export const PRINT_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const PRINT_UPLOAD_ACCEPT = "image/png,image/jpeg,image/webp,image/gif";
export const PRINT_DPI_WARN = 150;
export const PRINT_DPI_MIN = 100;

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export interface PrintUploadResult {
  url: string;
  width: number;
  height: number;
  name: string;
}

export function getPrintDpiStatus(dpi: number) {
  if (!dpi || dpi < PRINT_DPI_MIN) return "blocked" as const;
  if (dpi < PRINT_DPI_WARN) return "warning" as const;
  return "ok" as const;
}

/** Only render customer-supplied links when they are real http(s) URLs. */
export function safePrintArtworkUrl(url?: string | null) {
  if (!url) return null;
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function readPrintImageSize(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
      URL.revokeObjectURL(objectUrl);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("We could not read that image. Try a PNG, JPG or WEBP."));
    };
    image.src = objectUrl;
  });
}

export function validatePrintFile(file: File) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Artwork must be a PNG, JPG, WEBP or GIF image.");
  }
  if (file.size > PRINT_UPLOAD_MAX_BYTES) {
    throw new Error("Keep artwork under 5MB so it uploads quickly.");
  }
}

export async function uploadPrintArtwork(file: File, folder = "artwork"): Promise<PrintUploadResult> {
  validatePrintFile(file);
  const { width, height } = await readPrintImageSize(file);
  const extension =
    file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ||
    (file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg");
  const path = `sb/print-uploads/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${extension}`;
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, { cacheControl: "3600", upsert: false });
  if (error) throw error;
  const url = supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  return { url, width, height, name: file.name };
}
