const API_URL = "https://fan-made-backend.nexchatofficialllc.workers.dev";

export type CreatorApplicationInput = {
  userId: string;
  creatorType: string;
  bio: string;
  sampleLink: string;
};

export async function submitCreatorApplication(input: CreatorApplicationInput) {
  const res = await fetch(`${API_URL}/creator-application`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || data?.message || "Failed to submit application");
  }
  return data;
}

export async function getMyApplication(userId: string) {
  const res = await fetch(`${API_URL}/creator-application?userId=${encodeURIComponent(userId)}`);
  const data: any = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || data?.message || "Failed to load application");
  }
  return data;
}