// lib/comments.ts - Real Comments - Supabase via Worker - Piece 1 - Fixed for new Fami
const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";

export type Comment = {
  id: string;
  text: string;
  author_id: string;
  is_fami?: boolean;
  author?: { username?: string };
  replies?: Comment[];
};

export function isFamiMention(text: string): boolean {
  return text.toLowerCase().includes("@fami");
}

export async function getComments(contentId: string): Promise<Comment[]> {
  try {
    const res = await fetch(`${WORKER}/comments?videoId=${contentId}&contentId=${contentId}`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data?.comments || [];
    return list.map((c: any) => ({
      id: String(c.id),
      text: String(c.text || c.comment || ""),
      author_id: String(c.author_id || c.authorId || c.userId || c.user_id || "you"),
      is_fami: Boolean(c.is_fami || c.isFami || c.author_id === "fami"),
      author: { username: String(c.author?.username || c.username || c.creator || "you") },
      replies: Array.isArray(c.replies) ? c.replies.map((r: any) => ({
        id: String(r.id),
        text: String(r.text || r.comment || ""),
        author_id: String(r.author_id || r.authorId || r.userId || "you"),
        is_fami: Boolean(r.is_fami || r.author_id === "fami"),
        author: { username: String(r.author?.username || r.username || "you") },
        replies: [],
      })) : [],
    }));
  } catch {
    return [];
  }
}

export async function addComment(contentId: string, userId: string, text: string): Promise<Comment> {
  const clean = text.trim();
  if (!clean) throw new Error("Empty comment");
  const res = await fetch(`${WORKER}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contentId, videoId: contentId, userId, author_id: userId, text: clean }),
  });
  const data = await res.json().catch(() => ({}));
  const c = data?.comment || data || {};
  return {
    id: String(c.id || Date.now().toString()),
    text: String(c.text || c.comment || clean),
    author_id: String(c.author_id || c.authorId || userId),
    is_fami: Boolean(c.is_fami || false),
    author: { username: String(c.author?.username || c.username || "you") },
    replies: [],
  };
}

export async function likeComment(commentId: string, userId: string): Promise<void> {
  await fetch(`${WORKER}/comments/like`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ commentId, userId }),
  }).catch(() => {});
}

export async function replyToComment(commentId: string, userId: string, text: string): Promise<Comment> {
  const clean = text.trim();
  if (!clean) throw new Error("Empty reply");
  const res = await fetch(`${WORKER}/comments/reply`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ parentId: commentId, commentId, userId, author_id: userId, text: clean }),
  });
  const data = await res.json().catch(() => ({}));
  const c = data?.reply || data?.comment || data || {};
  return {
    id: String(c.id || Date.now().toString()),
    text: String(c.text || c.comment || clean),
    author_id: String(c.author_id || c.authorId || userId),
    is_fami: false,
    author: { username: String(c.author?.username || c.username || "you") },
    replies: [],
  };
}

// @fami in comments - User CAN chat with Fami in comments for questions
// Loopa is NOT a chat app. Heylo is the chat app. Fami chat stays in comments.
export async function askFami(
  contentId: string,
  userId: string,
  text: string,
  opts?: { videoTitle?: string; videoCaption?: string; history?: string[] }
): Promise<Comment> {
  const clean = text.trim();
  const res = await fetch(`${WORKER}/fami/comment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contentId,
      videoId: contentId,
      userId,
      text: clean,
      comment: clean,
      videoTitle: opts?.videoTitle || "",
      videoCaption: opts?.videoCaption || "",
      history: opts?.history || [],
    }),
  });
  const data = await res.json().catch(() => ({}));
  const c = data?.comment || data?.reply || data || {};
  const replyText = String(c.text || c.reply || "");
  return {
    id: String(c.id || Date.now().toString()),
    text: replyText || "I'm Fami, the helper inside Loopa made by Loop Studio. I help in edit, recommend hashtags, analyze videos, and answer questions here in comments when you tag @fami.",
    author_id: "fami",
    is_fami: true,
    author: { username: "fami" },
    replies: [],
  };
}