// lib/use-real-verified.ts — REAL — Reads real joined date from Supabase
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";
import { getVerifiedBadge, getBadgeConfig, daysSinceJoined, VerifiedProfile, BadgeType } from "./verified-badge";

export function useRealVerified() {
  const [profile, setProfile] = useState<VerifiedProfile | null>(null);
  const [badge, setBadge] = useState<BadgeType>("grey");
  const [days, setDays] = useState(0);
  const [loading, setLoading] = useState(true);
  const [uid, setUid] = useState("");

  useEffect(() => { loadReal(); }, []);

  async function loadReal() {
    setLoading(true);
    try {
      const savedUid = (await AsyncStorage.getItem("loopa_uid")) || "";
      setUid(savedUid);
      if (!savedUid) { setLoading(false); return; }
      const { data, error } = await supabase
        .from("profiles")
        .select("created_at, is_loopa_team, is_fami, is_gold_earned, fans_count, videos_count, total_views, strikes")
        .eq("permanent_uid", savedUid)
        .single();
      if (error || !data) {
        setProfile({ created_at: new Date().toISOString() });
        setBadge("grey");
        setDays(0);
        setLoading(false);
        return;
      }
      const real: VerifiedProfile = {
        created_at: data.created_at,
        is_loopa_team: data.is_loopa_team,
        is_fami: data.is_fami,
        is_gold_earned: data.is_gold_earned,
        fans_count: data.fans_count,
        videos_count: data.videos_count,
        total_views: data.total_views,
        strikes: data.strikes,
      };
      setProfile(real);
      setBadge(getVerifiedBadge(real));
      setDays(daysSinceJoined(real.created_at));
    } catch { setBadge("grey"); setDays(0); }
    setLoading(false);
  }
  return { profile, badge, badgeConfig: getBadgeConfig(badge), days, uid, loading, reload: loadReal };
}