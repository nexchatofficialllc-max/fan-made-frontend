// lib/saved.ts - Loopa Save - real Supabase via Worker
const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";

export async function toggleSave(videoId: string, currentUserId: string) {
  const res = await fetch(`${WORKER}/saved/toggle`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ video_id: videoId, user_id: currentUserId }),
  });
  const data = await res.json().catch(() => ({}));
  return { saved: !!data.saved, count: Number(data.count || 0) };
}

export async function getSavedVideoIds(currentUserId: string): Promise<string[]> {
  try {
    const res = await fetch(`${WORKER}/saved?user_id=${currentUserId}`);
    const data = await res.json().catch(() => []);
    const list = Array.isArray(data) ? data : data?.saved || data?.saves || [];
    return list.map((x: any) => String(typeof x === "string" ? x : x.video_id || x.content_id || x.id || "")).filter(Boolean);
  } catch {
    return [];
  }
}

export async function isSaved(contentId: string, currentUserId?: string): Promise<boolean> {
  if (!currentUserId) return false;
  const ids = await getSavedVideoIds(currentUserId);
  return ids.includes(contentId);
}