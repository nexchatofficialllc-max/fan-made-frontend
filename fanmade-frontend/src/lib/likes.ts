// lib/likes.ts - Real Likes - Supabase via Worker - Piece 1
const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";

export async function toggleLike(videoId: string, userId: string): Promise<{ liked: boolean; count: number }> {
  const res = await fetch(`${WORKER}/likes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ videoId, contentId: videoId, userId }),
  });
  const data = await res.json().catch(() => ({}));
  return {
    liked: Boolean(data?.liked ?? data?.isLiked ?? true),
    count: Number(data?.count ?? data?.likes ?? data?.likeCount ?? 0),
  };
}

export async function getLikeCount(videoId: string): Promise<number> {
  try {
    const res = await fetch(`${WORKER}/likes?videoId=${videoId}&contentId=${videoId}`);
    const data = await res.json();
    return Number(data?.count ?? data?.likes ?? (Array.isArray(data) ? data.length : 0));
  } catch {
    return 0;
  }
}
export async function isLiked(videoId: string, userId: string): Promise<boolean> {
  try {
    const res = await fetch(`${WORKER}/likes/check?videoId=${videoId}&contentId=${videoId}&userId=${userId}`);
    const data = await res.json();
    return Boolean(data?.liked ?? data?.isLiked ?? data?.exists ?? false);
  } catch {
    return false;
  }
}

export async function getLikedVideoIds(userId: string): Promise<string[]> {
  try {
    const res = await fetch(`${WORKER}/likes?userId=${userId}`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data?.likes || data?.likedIds || [];
    return list.map((x: any) => String(x.videoId || x.video_id || x.contentId || x.id));
  } catch {
    return [];
  }
}

export async function getTotalLikes(videoIds: string[]): Promise<number> {
  // For Profile - total likes on all your videos
  try {
    let total = 0;
    for (const id of videoIds) {
      total += await getLikeCount(id);
    }
    return total;
  } catch {
    return 0;
  }
}