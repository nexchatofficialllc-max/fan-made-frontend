// lib/shares.ts - Loopa Share - real Supabase via Worker
const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";

export async function addShare(videoId: string, currentUserId: string) {
  const res = await fetch(`${WORKER}/shares`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ video_id: videoId, user_id: currentUserId }),
  });
  const data = await res.json().catch(() => ({}));
  return { shared: true, count: Number(data.count || 0) };
}