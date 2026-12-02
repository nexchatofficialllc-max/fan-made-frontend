export async function getFans(creator: string): Promise<string[]> {
  try {
    const res = await fetch(`${WORKER}/follows?creator=${encodeURIComponent(creator)}`);
    const data = await res.json().catch(() => []);
    const list = Array.isArray(data) ? data : data?.follows || data?.fans || [];
    return list.map((x: any) => String(typeof x === "string" ? x : x.user_id || x.follower_id || x.userId || "")).filter(Boolean);
  } catch {
    return [];
  }
}