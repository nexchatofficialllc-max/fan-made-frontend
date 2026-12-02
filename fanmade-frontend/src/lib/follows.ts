// lib/follows.ts - Loopa Fan / Follow - real Supabase via Worker
const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";

export async function toggleFollow(creator: string, currentUserId: string) {
  const res = await fetch(`${WORKER}/follows/toggle`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ creator, user_id: currentUserId }),
  });
  const data = await res.json().catch(() => ({}));
  return { followed: !!data.followed, count: Number(data.count || 0) };
}

export async function getFollowedCreators(currentUserId: string): Promise<string[]> {
  try {
    const res = await fetch(`${WORKER}/follows?user_id=${currentUserId}`);
    const data = await res.json().catch(() => []);
    const list = Array.isArray(data) ? data : data?.follows || data?.followed || [];
    return list.map((x: any) => String(typeof x === "string" ? x : x.creator || x.followed_id || x.target_id || "").replace("@", "")).filter(Boolean);
  } catch {
    return [];
  }
}

export async function getFans(creator: string): Promise<string[]> {
  try {
    const res = await fetch(`${WORKER}/follows?creator=${encodeURIComponent(creator)}`);
    const data = await res.json().catch(() => []);
    const list = Array.isArray(data) ? data : data?.follows || data?.fans || data?.followers || [];
    return list.map((x: any) => String(typeof x === "string" ? x : x.user_id || x.follower_id || x.userId || x.id || "")).filter(Boolean);
  } catch {
    return [];
  }
}

export async function isFollowing(creator: string, currentUserId: string): Promise<boolean> {
  try {
    const followed = await getFollowedCreators(currentUserId);
    return followed.includes(creator.replace("@", ""));
  } catch {
    return false;
  }
}

export async function getFollowCounts(creator: string, currentUserId: string) {
  // Creator = people you follow, Fan = people who follow you
  try {
    const [following, fans] = await Promise.all([
      getFollowedCreators(currentUserId),
      getFans(creator),
    ]);
    return { creatorCount: following.length, fanCount: fans.length, following, fans };
  } catch {
    return { creatorCount: 0, fanCount: 0, following: [], fans: [] };
  }
}