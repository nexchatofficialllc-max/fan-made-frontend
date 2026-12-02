// app/(tabs)/profile.tsx — CLEAN START — Piece 1 — Profile ONLY, no Profile-Video in here
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Animated, Dimensions, FlatList, Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useVideoPlayer, VideoView } from "expo-video";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../../lib/supabase";
import VerifiedBadge from "../../components/VerifiedBadge";
import { useRealVerified } from "../../lib/use-real-verified";

const API_URL = "https://fan-made-backend.nexchatofficialllc.workers.dev";
const { width: SCREEN_W } = Dimensions.get("window");

function BouncingDots() {
  const d1 = React.useRef(new Animated.Value(0)).current;
  const d2 = React.useRef(new Animated.Value(0)).current;
  const d3 = React.useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const bounce = (v: any, delay: number) =>
      Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: -12, duration: 300, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 300, useNativeDriver: true }), Animated.delay(200)]));
    const a1 = bounce(d1, 0);
    const a2 = bounce(d2, 150);
    const a3 = bounce(d3, 300);
    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, [d1, d2, d3]);
  return (
    <View style={styles.dotsRow}>
      <Animated.View style={[styles.dot, { transform: [{ translateY: d1 }] }]} />
      <Animated.View style={[styles.dot, { transform: [{ translateY: d2 }] }]} />
      <Animated.View style={[styles.dot, { transform: [{ translateY: d3 }] }]} />
    </View>
  );
}

// Small video thumb — expo-video, not expo-av
function VideoThumb({ uri, style }: { uri: string; style: any }) {
  const player = useVideoPlayer(uri, (p) => { p.loop = true; p.muted = true; p.pause(); });
  return <VideoView player={player} style={style} contentFit="cover" nativeControls={false} />;
}

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const viewUid = String(params.creator || params.userId || "");
  const [myUid, setMyUid] = useState("");
  const [profile, setProfile] = useState<any>(null);
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<"videos" | "reposts" | "liked">("videos");
  const { profile: realVerified, badge, days } = useRealVerified();

  useEffect(() => { loadProfile(); }, [viewUid]);

  async function loadProfile() {
    setLoading(true);
    try {
      const savedUid = (await AsyncStorage.getItem("loopa_uid")) || "";
      setMyUid(savedUid);
      const uid = viewUid || savedUid;
      if (uid) {
        const { data } = await supabase.from("profiles").select("*").eq("permanent_uid", uid).single();
        if (data) setProfile(data);
      }
      const res = await fetch(`${API_URL}/videos?userId=${uid}`);
      const d: any = await res.json().catch(() => ({}));
      const list = Array.isArray(d) ? d : d.videos ?? d.posts ?? [];
      setVideos(list);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }
  const isOwner = !viewUid || myUid === "" || viewUid === myUid;
  const displayName = profile?.display_name || profile?.username || "Loopa User";
  const bio = profile?.bio || "Welcome to Loopa. Join the loop.";
  const bannerUri = profile?.banner_url || profile?.banner || "";
  const avatarUri = profile?.avatar_url || profile?.avatar || "";
  const fansCount = profile?.fans_count ?? videos.length * 0;
  const creatorsCount = profile?.creators_count ?? 0;

  function openVideo(index: number) {
    router.push({ pathname: "/profile-video", params: { index: String(index), userId: viewUid || myUid } });
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.center}><BouncingDots /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadProfile(); }} tintColor="#FFFFFF" />}>
        {/* BANNER — 16:9 */}
        <View style={styles.bannerWrap}>
          {bannerUri ? (
            <Image source={{ uri: bannerUri }} style={styles.banner} resizeMode="cover" />
          ) : (
            <LinearGradient colors={["rgba(255,255,255,0.18)", "rgba(255,255,255,0.04)", "rgba(0,0,0,0.60)"]} style={styles.banner} />
          )}
          <View style={styles.bannerGlass}>
            <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
          </View>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <MaterialCommunityIcons name="chevron-left" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          {isOwner && (
            <TouchableOpacity onPress={() => router.push("/settings")} style={styles.settingsBtn}>
              <MaterialCommunityIcons name="cog" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>

        {/* AVATAR + NAME + VERIFIED BADGE SMOOTH */}
        <View style={styles.profileHead}>
          <View style={styles.avatarWrap}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatar} resizeMode="cover" />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarLetter}>{displayName.slice(0, 1).toUpperCase()}</Text>
              </View>
            )}
          </View>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>{displayName}</Text>
            <VerifiedBadge
              profile={{
                created_at: profile?.created_at || realVerified?.created_at,
                is_loopa_team: profile?.is_loopa_team,
                is_fami: profile?.is_fami,
                is_gold_earned: profile?.is_gold_earned,
                fans_count: profile?.fans_count,
                videos_count: videos.length,
                total_views: profile?.total_views,
                strikes: profile?.strikes,
              }}
              size={20}
              showLabel={false}
            />
          </View>
          <Text style={styles.uidText}>@{profile?.username || "loopa_user"} • {days} days in Loopa</Text>
          <Text style={styles.bio}>{bio}</Text>

          {/* STATS — Creator / Fan totals, not selectable */}
          <View style={styles.statsRow}>
            <View style={styles.stat}><Text style={styles.statNum}>{videos.length}</Text><Text style={styles.statLabel}>Videos</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.stat}><Text style={styles.statNum}>{fansCount}</Text><Text style={styles.statLabel}>Fans</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.stat}><Text style={styles.statNum}>{creatorsCount}</Text><Text style={styles.statLabel}>Creators</Text></View>
          </View>

          {isOwner && (
            <View style={styles.ownerBtns}>
              <TouchableOpacity onPress={() => router.push("/settings")} style={styles.editBtn}><Text style={styles.editBtnText}>Edit Profile</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => router.push("/(tabs)/create")} style={styles.postBtn}><Text style={styles.postBtnText}>+ Post</Text></TouchableOpacity>
            </View>
          )}
        </View>

        {/* TABS — Videos / Reposts / Liked */}
        <View style={styles.tabsRow}>
          {(["videos", "reposts", "liked"] as const).map((t) => (
            <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t === "videos" ? "Videos" : t === "reposts" ? "Reposts" : "Liked"}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
        {/* VIDEO GRID — Tap goes to Profile-Video fullscreen */}
        <View style={styles.grid}>
          {videos.length === 0 ? (
            <View style={styles.emptyGrid}>
              <Text style={styles.emptyTitle}>No videos yet</Text>
              <Text style={styles.emptySub}>{isOwner ? "Post from Create - it shows here." : "This user has no videos yet."}</Text>
              {isOwner && (
                <TouchableOpacity onPress={() => router.push("/(tabs)/create")} style={styles.emptyBtn}><Text style={styles.emptyBtnText}>+ Create Video</Text></TouchableOpacity>
              )}
            </View>
          ) : videos.map((v: any, i: number) => {
            const uri = String(v.videoUrl || v.url || "");
            return (
              <TouchableOpacity key={String(v.id || i)} onPress={() => openVideo(i)} style={styles.gridItem} activeOpacity={0.85}>
                <VideoThumb uri={uri} style={styles.gridThumb} />
                <View style={styles.gridOverlay}>
                  <MaterialCommunityIcons name="play" size={16} color="#FFFFFF" />
                  <Text style={styles.gridDesc} numberOfLines={1}>{String(v.description || v.caption || "")}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  dotsRow: { flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#FFFFFF" },
  bannerWrap: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#111111", overflow: "hidden" },
  banner: { width: "100%", height: "100%" },
  bannerGlass: { position: "absolute", left: 0, right: 0, bottom: 0, height: 60, opacity: 0.5 },
  backBtn: { position: "absolute", top: 12, left: 12, width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center" },
  settingsBtn: { position: "absolute", top: 12, right: 12, width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center" },
  profileHead: { paddingHorizontal: 18, paddingTop: 0, marginTop: -28, alignItems: "flex-start" },
  avatarWrap: { width: 92, height: 92, borderRadius: 46, borderWidth: 3, borderColor: "#000000", overflow: "hidden", backgroundColor: "#222222" },
  avatar: { width: "100%", height: "100%" },
  avatarFallback: { alignItems: "center", justifyContent: "center" },
  avatarLetter: { color: "#FFFFFF", fontSize: 32, fontWeight: "900" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 },
  name: { color: "#FFFFFF", fontSize: 24, fontWeight: "900", maxWidth: SCREEN_W - 80 },
  uidText: { color: "#AAAAAA", fontSize: 12, marginTop: 4 },
  bio: { color: "#CCCCCC", fontSize: 13, lineHeight: 19, marginTop: 8 },
  statsRow: { flexDirection: "row", alignItems: "center", marginTop: 14, gap: 14 },
  stat: { alignItems: "center" },
  statNum: { color: "#FFFFFF", fontSize: 16, fontWeight: "900" },
  statLabel: { color: "#AAAAAA", fontSize: 11, marginTop: 2 },
  statDivider: { width: 1, height: 28, backgroundColor: "rgba(255,255,255,0.15)" },
  ownerBtns: { flexDirection: "row", gap: 10, marginTop: 14 },
  editBtn: { backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 },
  editBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  postBtn: { backgroundColor: "#FFFFFF", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 },
  postBtnText: { color: "#000000", fontSize: 13, fontWeight: "900" },
  tabsRow: { flexDirection: "row", gap: 8, paddingHorizontal: 18, marginTop: 18 },
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  tabActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  tabText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  tabTextActive: { color: "#000000" },
  grid: { flexDirection: "row", flexWrap: "wrap", padding: 12, gap: 8, paddingBottom: 40 },
  gridItem: { width: (SCREEN_W - 12 * 2 - 8 * 2) / 3, aspectRatio: 9 / 16, borderRadius: 14, overflow: "hidden", backgroundColor: "#111111" },
  gridThumb: { width: "100%", height: "100%" },
  gridOverlay: { position: "absolute", left: 6, right: 6, bottom: 6, flexDirection: "row", gap: 4, alignItems: "center" },
  gridDesc: { color: "#FFFFFF", fontSize: 10, flex: 1 },
  emptyGrid: { width: "100%", alignItems: "center", paddingVertical: 30, gap: 8 },
  emptyTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  emptySub: { color: "#AAAAAA", fontSize: 12, textAlign: "center" },
  emptyBtn: { backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, marginTop: 8 },
  emptyBtnText: { color: "#000000", fontSize: 13, fontWeight: "900" },
});