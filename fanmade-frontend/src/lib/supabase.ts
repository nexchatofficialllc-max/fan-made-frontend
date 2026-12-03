// src/lib/supabase.ts — FRONTEND ONLY — Direct — reads key from .env, never hardcode in code
import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  "https://pvmxawebjsywxgylycep.supabase.co";

const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";

// Placeholder stops crash if .env not loaded yet — real key comes from .env
const safeKey = supabasePublishableKey || "sb_publishable_placeholder";

if (!supabasePublishableKey) {
  console.warn("Missing EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env — add it and restart with -c");
}

export const supabase = createClient(supabaseUrl, safeKey, {
  auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

export { supabaseUrl, supabasePublishableKey };