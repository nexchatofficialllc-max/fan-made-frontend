// lib/verified-badge.ts — Piece 1 — Verified Badge Rules
// GREY = New user — 0 to 29 days
// PURPLE = Long-time user — 30+ days
// BLUE = Only Loopa Team + Fami — never for normal users
// GOLD = Earned — must earn it, never automatic by time

export type BadgeType = "grey" | "purple" | "blue" | "gold";

export type VerifiedProfile = {
  created_at?: string | null;
  is_loopa_team?: boolean | null;
  is_fami?: boolean | null;
  is_gold_earned?: boolean | null;
  fans_count?: number | null;
  videos_count?: number | null;
  total_views?: number | null;
  strikes?: number | null;
};

export function daysSinceJoined(created_at?: string | null) {
  if (!created_at) return 0;
  const joined = new Date(created_at).getTime();
  const now = Date.now();
  if (!joined || now < joined) return 0;
  return Math.floor((now - joined) / (1000 * 60 * 60 * 24));
}

export function meetsGoldRule(p: VerifiedProfile) {
  const days = daysSinceJoined(p.created_at);
  const fans = p.fans_count || 0;
  const videos = p.videos_count || 0;
  const views = p.total_views || 0;
  const strikes = p.strikes || 0;
  // GOLD must be EARNED — all must be true
  if (days < 90) return false;
  if (fans < 1000) return false;
  if (videos < 30) return false;
  if (views < 50000) return false;
  if (strikes > 0) return false;
  return true;
}

export function getVerifiedBadge(p: VerifiedProfile): BadgeType {
  // BLUE first — only Team + Fami can ever be blue
  if (p.is_fami) return "blue";
  if (p.is_loopa_team) return "blue";
  // GOLD next — only if earned + approved
  if (p.is_gold_earned && meetsGoldRule(p)) return "gold";
  // PURPLE — long-time user
  if (daysSinceJoined(p.created_at) >= 30) return "purple";
  // GREY — new user
  return "grey";
}

export function getBadgeConfig(type: BadgeType) {
  if (type === "blue") return { color: "#00D4FF", bg: "rgba(0,212,255,0.18)", label: "Loopa Team", desc: "Loopa Team or Fami only" };
  if (type === "gold") return { color: "#FFB800", bg: "rgba(255,184,0,0.18)", label: "Gold Verified", desc: "Earned — 90 days + 1K Fans + 30 Videos + 50K Views" };
  if (type === "purple") return { color: "#A78BFA", bg: "rgba(167,139,250,0.18)", label: "Long-time User", desc: "30+ days in Loopa" };
  return { color: "#AAAAAA", bg: "rgba(255,255,255,0.14)", label: "New User", desc: "Welcome to Loopa — 0-29 days" };
}

export function getBadgeEmoji(type: BadgeType) {
  if (type === "blue") return "✓";
  if (type === "gold") return "★";
  if (type === "purple") return "✓";
  return "✓";
}