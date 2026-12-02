// src/lib/whispers.ts — data only, no JSX - Real Supabase via Worker
const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";
export const MAX_WHISPER_MESSAGES = 20;

export type 【entity-Whisper¦canonical_name=Whisper】 = {
  id: string;
  commentId: string;
  sender_id: string;
  recipient_id: string;
  text: string;
  createdAt: number;
};

export async function getWhisperConversation(
  commentId: string,
  currentUserId: string,
  recipientId: string
): Promise<Whisper[]> {
  try {
    const res = await fetch(`${WORKER}/whispers?commentId=${encodeURIComponent(commentId)}&comment_id=${encodeURIComponent(commentId)}&userId=${encodeURIComponent(currentUserId)}&user_id=${encodeURIComponent(currentUserId)}&recipientId=${encodeURIComponent(recipientId)}&recipient_id=${encodeURIComponent(recipientId)}`);
    const data = await res.json().catch(() => []);
    const list = Array.isArray(data) ? data : data?.whispers || data?.messages || [];
    return list.map((w: any) => ({
      id: String(w.id),
      commentId: String(w.commentId || w.comment_id || commentId),
      sender_id: String(w.sender_id || w.senderId || ""),
      recipient_id: String(w.recipient_id || w.recipientId || ""),
      text: String(w.text || ""),
      createdAt: Number(w.createdAt || w.created_at || Date.parse(w.created_at || "") || Date.now()),
    }));
  } catch {
    return [];
  }
}

export async function sendWhisper(
  commentId: string,
  senderId: string,
  recipientId: string,
  text: string
): Promise<{ message: Whisper }> {
  const existing = await getWhisperConversation(commentId, senderId, recipientId);
  if (existing.length >= MAX_WHISPER_MESSAGES) {
    throw new Error("This Whisper hit 20 messages. Continue in Heylo.");
  }
  const clean = text.trim();
  const res = await fetch(`${WORKER}/whispers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      commentId,
      comment_id: commentId,
      senderId,
      sender_id: senderId,
      recipientId,
      recipient_id: recipientId,
      userId: senderId,
      user_id: senderId,
      text: clean,
    }),
  });
  const data = await res.json().catch(() => ({}));
  const w = data?.message || data?.whisper || data || {};
  const message: Whisper = {
    id: String(w.id || Date.now().toString()),
    commentId,
    sender_id: senderId,
    recipient_id: recipientId,
    text: clean,
    createdAt: Date.now(),
  };
  return { message };
}