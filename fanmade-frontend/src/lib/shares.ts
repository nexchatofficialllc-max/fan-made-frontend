// lib/shares.ts - Loopa Share - real Supabase via Worker
const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";

export async function addShare(videoId: string, currentUserId: string) {
  const res = await fetch(`${WORKER}/shares`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      videoId,
      video_id: videoId,
      contentId: videoId,
      userId: currentUserId,
      user_id: currentUserId,
      sharer_id: currentUserId,
      sharerId: currentUserId,
      method: "share",
    }),
  });
  const data = await res.json().catch(() => ({}));
  return { shared: true, count: Number(data.count || data.shares || 0) };
}