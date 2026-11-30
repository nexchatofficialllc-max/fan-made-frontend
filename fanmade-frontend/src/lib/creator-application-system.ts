const API_URL = "https://fan-made-backend.nexchatofficialllc.workers.dev";

export async function submitCreatorApplication({ userId, creatorType, bio, sampleLink }: any) {
  const res = await fetch(`${API_URL}/creator-application`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, creatorType, bio, sampleLink }),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Failed to submit");
  return json.data;
}

export async function getMyApplication(userId: string) {
  const res = await fetch(`${API_URL}/creator-application/${userId}`);
  const json = await res.json();
  return json.data;
}

export async function getMyAccountType(userId: string) {
  const res = await fetch(`${API_URL}/account-type/${userId}`);
  const json = await res.json();
  return json.account_type;
}