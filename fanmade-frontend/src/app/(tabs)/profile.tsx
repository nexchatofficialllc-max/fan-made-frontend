// app/(tabs)/profile.tsx — REAL FIX — Piece 1 — Real Videos / Reposts / Liked + QR + Upload Avatar/Banner Image + GIF
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Animated, Dimensions, Image, Modal, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useVideoPlayer, VideoView } from "expo-video";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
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
  return (<View style={styles.dotsRow}><Animated.View style={[styles.dot, { transform: [{ translateY: d1 }] }]} /><Animated.View style={[styles.dot, { transform: [{ translateY: d2 }] }]} /><Animated.View style={[styles.dot, { transform: [{ translateY: d3 }] }]} /></View>);
}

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
  const [reposts, setReposts] = useState<any[]>([]);
  const [liked, setLiked] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState<"avatar" | "banner" | null>(null);
  const [showQR, setShowQR] = useState(false);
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
        // REAL — Videos from Worker
        const res = await fetch(`${API_URL}/videos?userId=${uid}`);
        const d: any = await res.json().catch(() => ({}));
        setVideos(Array.isArray(d) ? d : d.videos ?? d.posts ?? []);
        // REAL — Reposts from Supabase
        const { data: rp } = await supabase.from("reposts").select("*, videos(*)").eq("user_id", uid).order("created_at", { ascending: false });
        setReposts((rp || []).map((r: any) => r.videos || r));
        // REAL — Liked from Supabase
        const { data: lk } = await supabase.from("likes").select("*, videos(*)").eq("user_id", uid).order("created_at", { ascending: false });
        setLiked((lk || []).map((l: any) => l.videos || l));
      }
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }

  async function uploadAvatarOrBanner(kind: "avatar" | "banner") {
    if (!isOwner) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: kind === "avatar", aspect: kind === "avatar" ? [1, 1] : [16, 9], quality: 0.9 });
    if (result.canceled) return;
    const asset = result.assets[0];
    // GIF allowed — ImagePicker returns .gif if user picks GIF, keep original uri
    setUploading(kind);
    try {
      const form = new FormData();
      form.append("file", { uri: asset.uri, name: kind + ".jpg", type: "image/jpeg" } as any);
      form.append("userId", myUid);
      form.append("kind", kind);
      const up = await fetch(`${API_URL}/upload-avatar-banner`, { method: "POST", body: form });
      const upData: any = await up.json().catch(() => ({}));
      const url = upData.url || upData.avatarUrl || upData.bannerUrl || asset.uri;
      const field = kind === "avatar" ? "avatar_url" : "banner_url";
      await supabase.from("profiles").update({ [field]: url }).eq("permanent_uid", myUid);
      setProfile((p: any) => ({ ...p, [field]: url }));
    } catch { setProfile((p: any) => ({ ...p, [kind === "avatar" ? "avatar_url" : "banner_url"]: asset.uri })); }
    setUploading(null);
  }
  const isOwner = !viewUid || myUid === "" || viewUid === myUid;
  const displayName = profile?.display_name || profile?.username || "Loopa User";
  const bio = profile?.bio || "Welcome to Loopa. Join the loop.";
  const bannerUri = profile?.banner_url || profile?.banner || "";
  const avatarUri = profile?.avatar_url || profile?.avatar || "";
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);
  const [showBannerPreview, setShowBannerPreview] = useState(false);
  const [generatingBio, setGeneratingBio] = useState(false);

  async function generateBioWithFami() {
    if (!isOwner) return;
    setGeneratingBio(true);
    try {
      // Fami generates bio from real profile — videos + fans + days
      const prompt = `Generate a short cool Loopa bio for user ${displayName}, ${videos.length} videos, ${days} days in Loopa, loves anime and loops. Max 2 lines, no hashtags, fun vibe.`;
      const res = await fetch(`${API_URL}/fami-bio`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt, userId: myUid, displayName }) });
      const d: any = await res.json().catch(() => ({}));
      const newBio = String(d.bio || d.text || d.reply || "").trim();
      if (newBio) {
        await supabase.from("profiles").update({ bio: newBio }).eq("permanent_uid", myUid);
        setProfile((p: any) => ({ ...p, bio: newBio }));
      } else {
        // Fallback if Fami offline — still real from user data
        const fallback = `${displayName} • ${videos.length} loops • ${days} days in Loopa • Join the loop.`;
        await supabase.from("profiles").update({ bio: fallback }).eq("permanent_uid", myUid);
        setProfile((p: any) => ({ ...p, bio: fallback }));
      }
    } catch {}
    setGeneratingBio(false);
  }

  function openVideo(index: number) {
    const list = tab === "videos" ? videos : tab === "reposts" ? reposts : liked;
    const item = list[index];
    router.push({ pathname: "/profile-video", params: { index: String(index), userId: viewUid || myUid, tab } });
  }

  if (loading) {
    return (<SafeAreaView style={styles.container} edges={["top"]}><View style={styles.center}><BouncingDots /></View></SafeAreaView>);
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadProfile(); }} tintColor="#FFFFFF" />}>
        {/* BANNER — 16:9 — Tap to Preview, Tap Upload if owner */}
        <TouchableOpacity activeOpacity={0.9} onPress={() => setShowBannerPreview(true)} style={styles.bannerWrap}>
          {bannerUri ? (<Image source={{ uri: bannerUri }} style={styles.banner} resizeMode="cover" />) : (<LinearGradient colors={["rgba(255,255,255,0.18)", "rgba(255,255,255,0.04)", "rgba(0,0,0,0.60)"]} style={styles.banner} />)}
          <View style={styles.bannerGlass}><BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} /></View>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}><MaterialCommunityIcons name="chevron-left" size={24} color="#FFFFFF" /></TouchableOpacity>
          {/* 3-LINE SETTINGS — Hamburger, not cog */}
          {isOwner && (
            <TouchableOpacity onPress={() => router.push("/settings")} style={styles.menuBtn}>
              <View style={styles.menuLine} /><View style={styles.menuLine} /><View style={styles.menuLine} />
            </TouchableOpacity>
          )}
          {isOwner && (<View style={styles.bannerHint}><Text style={styles.bannerHintText}>{uploading === "banner" ? "Uploading..." : "Tap banner to preview / upload Image + GIF"}</Text></View>)}
        </TouchableOpacity>

        {/* AVATAR — Tap to Preview */}
        <View style={styles.profileHead}>
          <TouchableOpacity onPress={() => setShowAvatarPreview(true)} activeOpacity={0.85} style={styles.avatarWrap}>
            {avatarUri ? (<Image source={{ uri: avatarUri }} style={styles.avatar} resizeMode="cover" />) : (<View style={[styles.avatar, styles.avatarFallback]}><Text style={styles.avatarLetter}>{displayName.slice(0, 1).toUpperCase()}</Text></View>)}
            {isOwner && (<View style={styles.avatarEditBadge}><MaterialCommunityIcons name="camera" size={12} color="#000000" /></View>)}
          </TouchableOpacity>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>{displayName}</Text>
            <VerifiedBadge profile={{ created_at: profile?.created_at || realVerified?.created_at, is_loopa_team: profile?.is_loopa_team, is_fami: profile?.is_fami, is_gold_earned: profile?.is_gold_earned, fans_count: profile?.fans_count, videos_count: videos.length, total_views: profile?.total_views, strikes: profile?.strikes }} size={20} showLabel={false} />
            {/* QR CODE BUTTON */}
            <TouchableOpacity onPress={() => setShowQR(true)} style={styles.qrBtn}><MaterialCommunityIcons name="qrcode" size={18} color="#000000" /></TouchableOpacity>
          </View>
          <Text style={styles.uidText}>@{profile?.username || "loopa_user"} • {days} days in Loopa</Text>
          <Text style={styles.bio}>{bio}</Text>
          {isOwner && (
            <TouchableOpacity onPress={generateBioWithFami} disabled={generatingBio} style={styles.famiBtn}>
              <Text style={styles.famiBtnText}>{generatingBio ? "Fami is writing..." : "✨ Generate bio with Fami"}</Text>
            </TouchableOpacity>
          )}
          <View style={styles.statsRow}>
            <View style={styles.stat}><Text style={styles.statNum}>{videos.length}</Text><Text style={styles.statLabel}>Videos</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.stat}><Text style={styles.statNum}>{profile?.fans_count ?? 0}</Text><Text style={styles.statLabel}>Fans</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.stat}><Text style={styles.statNum}>{profile?.creators_count ?? 0}</Text><Text style={styles.statLabel}>Creators</Text></View>
          </View>
          {isOwner && (
            <View style={styles.ownerBtns}>
              <TouchableOpacity onPress={() => router.push("/settings")} style={styles.editBtn}><Text style={styles.editBtnText}>Edit Profile</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => router.push("/(tabs)/create")} style={styles.postBtn}><Text style={styles.postBtnText}>+ Post</Text></TouchableOpacity>
            </View>
          )}
        </View>
        <View style={styles.tabsRow}>
          {(["videos", "reposts", "liked"] as const).map((t) => (
            <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t === "videos" ? `Videos (${videos.length})` : t === "reposts" ? `Reposts (${reposts.length})` : `Liked (${liked.length})`}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* AVATAR PREVIEW MODAL — Tap to preview, Upload */}
        <Modal visible={showAvatarPreview} transparent animationType="fade" onRequestClose={() => setShowAvatarPreview(false)}>
          <View style={styles.previewOverlayBg}>
            <TouchableOpacity style={styles.previewClose} onPress={() => setShowAvatarPreview(false)}><Text style={styles.previewCloseText}>✕</Text></TouchableOpacity>
            {avatarUri ? (<Image source={{ uri: avatarUri }} style={styles.previewAvatar} resizeMode="contain" />) : (<Text style={styles.previewNo}>No avatar yet</Text>)}
            {isOwner && (<TouchableOpacity onPress={() => { setShowAvatarPreview(false); uploadAvatarOrBanner("avatar"); }} style={styles.previewUploadBtn}><Text style={styles.previewUploadText}>{uploading === "avatar" ? "Uploading..." : "Upload New Avatar"}</Text></TouchableOpacity>)}
          </View>
        </Modal>
        {/* BANNER PREVIEW MODAL — Image + GIF */}
        <Modal visible={showBannerPreview} transparent animationType="fade" onRequestClose={() => setShowBannerPreview(false)}>
          <View style={styles.previewOverlayBg}>
            <TouchableOpacity style={styles.previewClose} onPress={() => setShowBannerPreview(false)}><Text style={styles.previewCloseText}>✕</Text></TouchableOpacity>
            {bannerUri ? (<Image source={{ uri: bannerUri }} style={styles.previewBanner} resizeMode="contain" />) : (<Text style={styles.previewNo}>No banner yet — 16:9 Image or GIF</Text>)}
            {isOwner && (<TouchableOpacity onPress={() => { setShowBannerPreview(false); uploadAvatarOrBanner("banner"); }} style={styles.previewUploadBtn}><Text style={styles.previewUploadText}>{uploading === "banner" ? "Uploading..." : "Upload New Banner (Image / GIF)"}</Text></TouchableOpacity>)}
          </View>
        </Modal>
        {/* QR CODE MODAL */}
        <Modal visible={showQR} transparent animationType="fade" onRequestClose={() => setShowQR(false)}>
          <View style={styles.previewOverlayBg}>
            <TouchableOpacity style={styles.previewClose} onPress={() => setShowQR(false)}><Text style={styles.previewCloseText}>✕</Text></TouchableOpacity>
            <View style={styles.qrCard}>
              <Image source={{ uri: `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=loopa://user/${viewUid || myUid}` }} style={styles.qrImage} />
              <Text style={styles.qrName}>{displayName}</Text>
              <Text style={styles.qrUid}>@{profile?.username || "loopa_user"}</Text>
              <Text style={styles.qrHint}>Scan to open this Loopa profile</Text>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
}
        {/* REAL GRID — Videos / Reposts / Liked — each tab real data */}
        <View style={styles.grid}>
          {(tab === "videos" ? videos : tab === "reposts" ? reposts : liked).length === 0 ? (
            <View style={styles.emptyGrid}>
              <Text style={styles.emptyTitle}>{tab === "videos" ? "No videos yet" : tab === "reposts" ? "No reposts yet" : "No liked yet"}</Text>
              <Text style={styles.emptySub}>{isOwner && tab === "videos" ? "Post from Create - it shows here." : tab === "videos" ? "This user has no videos yet." : tab === "reposts" ? "Reposted videos show here." : "Videos you like show here."}</Text>
              {isOwner && tab === "videos" && (<TouchableOpacity onPress={() => router.push("/(tabs)/create")} style={styles.emptyBtn}><Text style={styles.emptyBtnText}>+ Create Video</Text></TouchableOpacity>)}
            </View>
          ) : (tab === "videos" ? videos : tab === "reposts" ? reposts : liked).map((v: any, i: number) => {
            const uri = String(v.videoUrl || v.url || v.video_url || "");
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
                </Modal>
      </ScrollView>
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  dotsRow: { flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#FFFFFF" },
  bannerWrap: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#111111", overflow: "hidden" },
  banner: { width: "100%", height: "100%" },
  bannerGlass: { position: "absolute", left: 0, right: 0, bottom: 0, height: 60, opacity: 0.5 },
  bannerHint: { position: "absolute", bottom: 10, left: 12, backgroundColor: "rgba(0,0,0,0.55)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  bannerHintText: { color: "#FFFFFF", fontSize: 10 },
  backBtn: { position: "absolute", top: 12, left: 12, width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center" },
  menuBtn: { position: "absolute", top: 12, right: 12, width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center", gap: 4 },
  menuLine: { width: 18, height: 2, backgroundColor: "#FFFFFF", borderRadius: 1 },
  profileHead: { paddingHorizontal: 18, marginTop: -28, alignItems: "flex-start" },
  avatarWrap: { width: 92, height: 92, borderRadius: 46, borderWidth: 3, borderColor: "#000000", overflow: "hidden", backgroundColor: "#222222" },
  avatar: { width: "100%", height: "100%" },
  avatarFallback: { alignItems: "center", justifyContent: "center" },
  avatarLetter: { color: "#FFFFFF", fontSize: 32, fontWeight: "900" },
  avatarEditBadge: { position: "absolute", bottom: 2, right: 2, width: 22, height: 22, borderRadius: 11, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 },
  name: { color: "#FFFFFF", fontSize: 24, fontWeight: "900", maxWidth: SCREEN_W - 120 },
  uidText: { color: "#AAAAAA", fontSize: 12, marginTop: 4 },
  bio: { color: "#CCCCCC", fontSize: 13, lineHeight: 19, marginTop: 8 },
  famiBtn: { marginTop: 10, backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999 },
  famiBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  qrBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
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
  previewOverlayBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.90)", alignItems: "center", justifyContent: "center", padding: 20 },
  previewClose: { position: "absolute", top: 40, right: 20, width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center", zIndex: 10 },
  previewCloseText: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  previewAvatar: { width: SCREEN_W - 60, height: SCREEN_W - 60, borderRadius: 20 },
  previewBanner: { width: SCREEN_W - 40, aspectRatio: 16 / 9, borderRadius: 14 },
  previewNo: { color: "#AAAAAA", fontSize: 13, textAlign: "center" },
  previewUploadBtn: { marginTop: 18, backgroundColor: "#FFFFFF", paddingHorizontal: 20, paddingVertical: 12, borderRadius: 999 },
  previewUploadText: { color: "#000000", fontSize: 13, fontWeight: "900" },
  qrCard: { backgroundColor: "#FFFFFF", borderRadius: 22, padding: 20, alignItems: "center", width: 280 },
  qrImage: { width: 220, height: 220 },
  qrName: { color: "#000000", fontSize: 16, fontWeight: "900", marginTop: 12 },
  qrUid: { color: "#666666", fontSize: 12, marginTop: 2 },
  qrHint: { color: "#888888", fontSize: 11, marginTop: 6, textAlign: "center" },
});