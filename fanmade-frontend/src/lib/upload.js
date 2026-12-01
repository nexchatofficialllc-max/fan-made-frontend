// lib/upload.js — Loopa upload to R2 via Worker
// FINAL: base64 JSON -> Worker -> R2. No FormData, no blob.
import * as FileSystem from "expo-file-system/legacy";

const API_URL = "https://fan-made-backend.nexchatofficialllc.workers.dev";

async function uploadFileToR2(localUri, folder, contentType) {
  const base64 = await FileSystem.readAsStringAsync(localUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  if (!base64 || base64.length < 100) throw new Error("Could not read file");

  const ext = contentType === "video/mp4" ? "mp4" : "jpg";
  const fileName = `${folder}-${Date.now()}.${ext}`;

  const res = await fetch(`${API_URL}/upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileBase64: base64,
      fileName,
      folder,
      userId: "current-user-id",
      contentType,
    }),
  });

  const text = await res.text();
  let data = {};
  try { data = JSON.parse(text); } catch {}
  if (!res.ok) throw new Error(`Worker ${res.status}: ${data?.error || text.slice(0, 200) || "Upload failed"}`);
  const url = data.url || data.publicUrl || (data.key ? `${API_URL}/file/${data.key}` : null);
  if (!url) throw new Error("Worker OK but no url returned");
  return url;
}

export async function uploadVideoToServer(videoUri) {
  const url = await uploadFileToR2(videoUri, "videos", "video/mp4");
  return url;
}

export async function uploadThumbnailToServer(thumbnailUri) {
  const url = await uploadFileToR2(thumbnailUri, "thumbnails", "image/jpeg");
  return url;
}