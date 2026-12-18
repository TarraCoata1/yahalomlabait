import { supabase } from "@/integrations/supabase/client";
import type { CartAttachment } from "@/lib/cart";

export const MAX_FILE_MB = 30;
export const MAX_FILES = 8;

export const ACCEPT_ATTR =
  "image/jpeg,image/jpg,image/png,image/webp,image/heic,image/heif,image/svg+xml,application/pdf,application/postscript,.ai,.eps,.heic,.heif";

const ALLOWED_EXT = [
  "jpg", "jpeg", "png", "webp", "heic", "heif", "svg", "pdf", "ai", "eps",
];

export type UploadItem = {
  id: string;
  file: File;
  previewUrl: string | null;
  progress: number;
  status: "pending" | "uploading" | "done" | "error";
  error?: string;
  path?: string;
  dimensions?: { width: number; height: number } | null;
};

export function validateFile(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXT.includes(ext)) return `סוג קובץ לא נתמך: .${ext}`;
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `הקובץ גדול מ־${MAX_FILE_MB}MB`;
  if (file.size === 0) return "קובץ ריק";
  return null;
}

export function isImage(file: File): boolean {
  return file.type.startsWith("image/") ||
    /\.(jpe?g|png|webp|heic|heif|svg)$/i.test(file.name);
}

/** Client-side pixel resolution reader for print quality feedback. */
export function readImageDimensions(url: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** Estimate maximum crisp print size (~100 DPI wall-viewing threshold). */
export function evaluatePrintQuality(
  dims: { width: number; height: number } | null | undefined,
  sizeCm: { w: number; h: number },
): { level: "excellent" | "good" | "warning"; message: string } | null {
  if (!dims) return null;
  const maxPx = Math.max(dims.width, dims.height);
  const maxCm = Math.max(sizeCm.w, sizeCm.h);
  const ppi = maxPx / (maxCm / 2.54);
  if (ppi >= 110) {
    return {
      level: "excellent",
      message: `רזולוציה מצוינת (${dims.width}×${dims.height}px) — חדות גלריה במידה ${sizeCm.w}×${sizeCm.h} ס״מ.`,
    };
  }
  if (ppi >= 65) {
    return {
      level: "good",
      message: `רזולוציה טובה (${dims.width}×${dims.height}px) — הצוות ישלח הוכחה דיגיטלית לאישור לפני הדפסה.`,
    };
  }
  return {
    level: "warning",
    message: `רזולוציה נמוכה יחסית למידה ${sizeCm.w}×${sizeCm.h} ס״מ (${dims.width}×${dims.height}px) — מומלץ לבחור מידה קטנה יותר או קובץ חד יותר.`,
  };
}

function safeName(name: string): string {
  return name.replace(/[^\w.-]+/g, "_").slice(0, 120);
}

/** Authenticated direct upload into user's own RLS-protected folder. */
export async function uploadCustomFile(
  sessionId: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const ts = Date.now();
  const rand = Math.random().toString(36).slice(2, 8);
  const path = `${sessionId}/${ts}-${rand}-${safeName(file.name)}`;

  onProgress?.(20);
  const { error } = await supabase.storage
    .from("custom-uploads")
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || undefined,
    });
  if (error) throw error;
  onProgress?.(100);
  return path;
}

/**
 * Guest upload flow via validated server endpoint `/api/guest-upload`.
 * Obtains a one-time signed upload URL so `custom-uploads` stays closed to direct `anon` writes.
 */
export async function uploadGuestCustomFile(
  sessionId: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  onProgress?.(15);
  const res = await fetch("/api/guest-upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId,
      fileName: file.name,
      fileSize: file.size,
      contentType: file.type || undefined,
    }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || "העלאת הקובץ נכשלה.");
  }

  const { path, signedUrl } = (await res.json()) as { path: string; signedUrl: string };
  onProgress?.(50);

  const putRes = await fetch(signedUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });

  if (!putRes.ok) {
    throw new Error("העלאת הקובץ לשרת נכשלה. נסו שוב.");
  }

  onProgress?.(100);
  return path;
}

export function toAttachments(items: UploadItem[]): CartAttachment[] {
  return items
    .filter((i) => i.status === "done" && i.path)
    .map((i) => ({
      path: i.path!,
      name: i.file.name,
      size: i.file.size,
      type: i.file.type,
    }));
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
