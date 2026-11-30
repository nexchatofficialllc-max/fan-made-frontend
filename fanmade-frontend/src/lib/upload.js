// lib/upload.js — Loopa upload to R2 via Worker
// No keys here. Only Worker URL.

const API_URL = "https://loopa-r2.your-subdomain.workers.dev"; // <-- CHANGE THIS to your real Worker URL

export async function uploadVideoToServer(videoUri) {
  const form = new FormData();
  form.append("video", {
    uri: videoUri,
    name: "loopa-video.mp4",
    type: "video/mp4",
  });

  const res = await fetch(`${API_URL}/upload-video`, {
    method: "POST",
    body: form,
  });

  const data = await res.json();
  if (!data.success) throw new Error(data.error || "Upload failed");
  return data.fileName; // e.g. "xxxx.mp4" saved in R2 videos/
}

export async function uploadThumbnailToServer(thumbnailUri) {
  const form = new FormData();
  form.append("thumbnail", {
    uri: thumbnailUri,
    name: "thumb.jpg",
    type: "image/jpeg",
  });

  const res = await fetch(`${API_URL}/upload-thumbnail`, {
    method: "POST",
    body: form,
  });

  const data = await res.json();
  if (!data.success) throw new Error(data.error || "Thumbnail upload failed");
  return data.fileName;
}