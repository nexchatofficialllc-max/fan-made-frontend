// src/lib/fami.ts — Fami: Render (Groq) first, Local Brain fallback
import { getFamiLocalReply } from "./fami-brain";

const FAMI_URL = "https://fan-made-backend-2.onrender.com";

async function callFami(path: string, body: any) {
  try {
    const res = await fetch(`${FAMI_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data: any = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Fami failed");
    return data;
  } catch (e) {
    // Render sleeping / offline → Use Local Brain, no crash
    throw e;
  }
}

export async function famiChat(comment: string, videoTitle = "", videoCaption = "", history: string[] = []) {
  try {
    const d = await callFami("/fami-chat", { comment, videoTitle, videoCaption, history });
    return d.reply || d.text || "";
  } catch {
    // Fallback: Local Brain — works instantly, no Render needed
    const local = getFamiLocalReply(comment);
    return local.reply;
  }
}

export async function famiBio(username: string, loops: string[] = [], interests: string[] = []) {
  try {
    const d = await callFami("/fami-bio", { username, loops, interests });
    return d.bio || d.text || "";
  } catch {
    return `${username} • Loopa creator • Join the loop.`;
  }
}

export async function famiHashtags(videoTitle = "", caption = "", interests: string[] = []) {
  try {
    const d = await callFami("/fami-hashtags", { videoTitle, caption, interests });
    return d.hashtags || [];
  } catch {
    return ["#loopa", "#fami", "#anime"];
  }
}

export async function famiEdit(username: string, videoTitle = "", caption = "", whatUserWants = "") {
  try {
    const d = await callFami("/fami-edit", { username, videoTitle, caption, whatUserWants });
    return d.reply || d.text || "";
  } catch {
    const local = getFamiLocalReply(`edit ${whatUserWants}`);
    return local.reply;
  }
}