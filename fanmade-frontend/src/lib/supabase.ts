// src/lib/supabase.ts — FRONTEND ONLY — Direct, Publishable key, safe for app
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || "https://pvmxawebjsywxgylycep.supabase.co";
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

export { supabaseUrl, supabasePublishableKey };