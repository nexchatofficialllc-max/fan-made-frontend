import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Image, PanResponder, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { BlurView } from "expo-blur";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import CommentsSheet from "../../components/CommentsSheet";
import ShareSheet from "../../components/ShareSheet";
import { toggleSave } from "../../lib/saved";
import { useLanguage } from "../../lib/language";

const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";

function tr(t: (k: string) => string, key: string, fallback: string) {
  const v = t(key);
  return v === key ? fallback : v;
}

function formatCount(n: number) {
  if (!n) return "0";
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(".0", "") + "M";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(".0", "") + "K";
  return String(n);
}

type VideoItem = {
  id: string;
  uri: string;
  type: string;
  music: string;
  creator: string;
  title: string;
  description: string;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
};

function isImageUri(uri: string) {
  const u = uri.toLowerCase();
  return u.endsWith(".jpg") || u.endsWith(".jpeg") || u.endsWith(".png") || u.endsWith(".webp") || u.endsWith(".heic") || u.endsWith(".gif") || u.includes(".jpg") || u.includes(".jpeg") || u.includes(".png") || u.includes(".webp") || u.includes("image-") || u.includes("image");
}

function FeedVideo({ item, active, isLiked, isSaved, isFollowed, onFollow, onLike, onComment, onShare, onSave, onOpenProfile, bottomOffset }: any) {
  const { t } = useLanguage();
  const { height } = useWindowDimensions();
  const isImage = item.type === "image" || isImageUri(item.uri);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showSound, setShowSound] = useState(false);
  const [seekFlash, setSeekFlash] = useState<null | "back" | "forward">(null);
  const [showPauseIcon, setShowPauseIcon] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const flashTimer = useRef<any>(null);
  const pauseTimer = useRef<any>(null);
  const heartTimer = useRef<any>(null);
  const lastCenterTap = useRef(0);
  const centerTimer = useRef<any>(null);
  const lastSideTap = useRef(0);
  const sideTimer = useRef<any>(null);

  const player = useVideoPlayer(!isImage ? item.uri : "", (p: any) => {
    p.loop = true;
    p.muted = false;
  });

  useEffect(() => {
    if (isImage) return;
    if (active && !paused) { try { player.play(); } catch {} }
    else { try { player.pause(); } catch {} }
  }, [active, paused, player, isImage]);

  useEffect(() => {
    try { player.muted = muted; } catch {}
  }, [muted, player]);

  function doSeek(delta: number) {
    if (isImage) return;
    try {
      if (typeof (player as any).seekBy === "function") (player as any).seekBy(delta);
      else (player as any).currentTime = Math.max(0, (player as any).currentTime + delta);
    } catch {
      try { (player as any).currentTime = Math.max(0, (player as any).currentTime + delta); } catch {}
    }
    setSeekFlash(delta < 0 ? "back" : "forward");
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setSeekFlash(null), 600);
  }

  function doPauseToggle() {
    if (isImage) return;
    const next = !paused;
    setPaused(next);
    try { if (next) player.pause(); else player.play(); } catch {}
    setShowPauseIcon(true);
    if (pauseTimer.current) clearTimeout(pauseTimer.current);
    pauseTimer.current = setTimeout(() => setShowPauseIcon(false), 800);
  }

  function doLikeHeart() {
    if (!isLiked) onLike();
    setShowHeart(true);
    if (heartTimer.current) clearTimeout(heartTimer.current);
    heartTimer.current = setTimeout(() => setShowHeart(false), 900);
  }

  function handleCenterTap() {
    const now = Date.now();
    if (now - lastCenterTap.current < 300) {
      if (centerTimer.current) clearTimeout(centerTimer.current);
      lastCenterTap.current = 0;
      doLikeHeart();
      return;
    }
    lastCenterTap.current = now;
    if (centerTimer.current) clearTimeout(centerTimer.current);
    centerTimer.current = setTimeout(() => { doPauseToggle(); lastCenterTap.current = 0; }, 300);
  }

  function handleSideTap(delta: number) {
    const now = Date.now();
    if (now - lastSideTap.current < 300) {
      if (sideTimer.current) clearTimeout(sideTimer.current);
      lastSideTap.current = 0;
      doSeek(delta * 2);
      return;
    }
    lastSideTap.current = now;
    if (sideTimer.current) clearTimeout(sideTimer.current);
    sideTimer.current = setTimeout(() => { doSeek(delta); lastSideTap.current = 0; }, 300);
  }

  function handleLongPress() {
    const next = !muted;
    setMuted(next);
    try { player.muted = next; } catch {}
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    try { player.muted = next; } catch {}
  }

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 25 && Math.abs(g.dy) < 30,
      onPanResponderRelease: (_, g) => {
        if (g.dx > 80 && onOpenProfile) onOpenProfile(item.creator);
      },
    })
  ).current;

  const musicLabel = item.music && item.music !== "" ? item.music : "Original Sound";
  const soundText = musicLabel === "Original Sound" ? "♪ Original Sound" : `♫ ${musicLabel} • Loopa`;
  const likeCount = item.likes + (isLiked ? 1 : 0);
  return (
    <View style={[styles.videoPage, { height }]} {...panResponder.panHandlers}>
      {isImage ? (
        <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} resizeMode="contain" />
      ) : (
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} />
      )}
      <View style={styles.darkOverlay} />
      <View style={styles.tapZones}>
        <Pressable style={styles.tapSide} onPress={() => handleSideTap(-10)} />
        <Pressable style={styles.tapCenter} onPress={handleCenterTap} onLongPress={handleLongPress} delayLongPress={500} />
        <Pressable style={styles.tapSide} onPress={() => handleSideTap(10)} />
      </View>
      {seekFlash === "back" && (
        <View style={[styles.seekFlash, styles.seekLeft]}><Text style={styles.seekText}>◀◀ 10s</Text></View>
      )}
      {seekFlash === "forward" && (
        <View style={[styles.seekFlash, styles.seekRight]}><Text style={styles.seekText}>10s ▶▶</Text></View>
      )}
      {showPauseIcon && (
        <View style={styles.pauseOverlay}>
          <MaterialCommunityIcons name={paused ? "play" : "pause"} size={56} color="#FFFFFF" />
        </View>
      )}
      {showHeart && (
        <View style={styles.heartOverlay} pointerEvents="none">
          <MaterialCommunityIcons name="heart" size={96} color="#FFFFFF" />
        </View>
      )}
      <Pressable style={[styles.soundBar, { bottom: 152 + bottomOffset }]} onPress={() => setShowSound((s) => !s)}>
        <Text style={styles.soundBarText} numberOfLines={1}>{soundText}</Text>
        <MaterialCommunityIcons name={showSound ? "chevron-down" : "chevron-up"} size={16} color="#FFFFFF" />
      </Pressable>
      {showSound && (
        <View style={[styles.soundPanel, { bottom: 192 + bottomOffset }]}>
          <Text style={styles.soundPanelTitle}>{soundText}</Text>
          <Text style={styles.soundPanelSub}>{musicLabel === "Original Sound" ? "This video's own sound" : "Picked Loopa sound"}</Text>
          <Pressable style={styles.soundPanelBtn} onPress={toggleMute}>
            <MaterialCommunityIcons name={muted ? "volume-off" : "volume-high"} size={18} color="#000000" />
            <Text style={styles.soundPanelBtnText}>{muted ? "Unmute" : "Mute"}</Text>
          </Pressable>
        </View>
      )}
      <View style={[styles.videoInfo, { bottom: 82 + bottomOffset }]} pointerEvents="box-none">
        <View style={styles.creatorRow}>
          <Pressable onPress={() => onOpenProfile && onOpenProfile(item.creator)}>
            <Text style={styles.creator}>@{item.creator}</Text>
          </Pressable>
          <Pressable style={[styles.fanBtn, isFollowed && styles.fanBtnDone]} onPress={() => onFollow(item.creator)}>
            <Text style={[styles.fanBtnText, isFollowed && styles.fanBtnTextDone]}>{isFollowed ? "Following ✓" : "Fan"}</Text>
          </Pressable>
        </View>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>
      </View>
      <View style={[styles.actions, { bottom: 88 + bottomOffset }]}>
        <Pressable style={styles.avatarWrap} onPress={() => onOpenProfile && onOpenProfile(item.creator)}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarLetter}>{(item.creator || "L").slice(0, 1).toUpperCase()}</Text>
          </View>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={onLike}>
          <View style={[styles.glassAction, isLiked && styles.glassActionActive]}>
            <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name={isLiked ? "heart" : "heart-outline"} size={22} color="#FFFFFF" />
          </View>
          <Text style={styles.actionText}>{formatCount(likeCount)}</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={onComment}>
          <View style={styles.glassAction}>
            <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name="message-text-outline" size={22} color="#FFFFFF" />
          </View>
          <Text style={styles.actionText}>{formatCount(item.comments)}</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={onSave}>
          <View style={[styles.glassAction, isSaved && styles.glassActionActive]}>
            <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name={isSaved ? "bookmark" : "bookmark-outline"} size={22} color="#FFFFFF" />
          </View>
          <Text style={styles.actionText}>{formatCount(item.saves)}</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={onShare}>
          <View style={styles.glassAction}>
            <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name="share-variant-outline" size={22} color="#FFFFFF" />
          </View>
          <Text style={styles.actionText}>{formatCount(item.shares)}</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={() => setShowSound((s) => !s)}>
          <View style={styles.musicDisc}>
            <MaterialCommunityIcons name="music" size={19} color="#FFFFFF" />
          </View>
          <Text style={styles.actionText}>Sound</Text>
        </Pressable>
      </View>
    </View>
  );
}
export default function HomeScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"loopa" | "following">("loopa");
  const [currentUserId] = useState("current-user-id");
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [followedCreators, setFollowedCreators] = useState<string[]>([]);
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  const [shareFor, setShareFor] = useState<VideoItem | null>(null);

  const loadVideos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${WORKER}/videos`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.videos || data?.posts || [];
      const mapped: VideoItem[] = list
        .filter((p: any) => p?.videoUrl || p?.url)
        .map((p: any) => ({
          id: String(p.id ?? Date.now()),
          uri: String(p.videoUrl || p.url),
          type: String(p.type || (isImageUri(String(p.videoUrl || p.url)) ? "image" : "video")),
          music: String(p.music || "Original Sound"),
          creator: String(p.creator || p.author || p.tagged || "you").replace("@", ""),
          title: String(p.overlayText || p.desc || "Loopa video").slice(0, 80),
          description: String(p.desc || "") + (p.hashtags?.length ? " " + p.hashtags.map((h: string) => `#${h}`).join(" ") : ""),
          likes: Number(p.likes || p.likeCount || p.like_count || 0),
          comments: Number(p.comments || p.commentCount || p.comment_count || 0),
          saves: Number(p.saves || p.saveCount || p.save_count || 0),
          shares: Number(p.shares || p.shareCount || p.share_count || 0),
        }));
      setVideos(mapped);
    } catch {
      setVideos([]);
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadVideos();
    }, [loadVideos])
  );

  async function handleSave(id: string) {
    try {
      const r = await toggleSave(id, currentUserId);
      setSavedIds((p) => (r.saved ? [...p, id] : p.filter((x) => x !== id)));
    } catch {
      setSavedIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    }
  }

  function handleFollow(creator: string) {
    setFollowedCreators((p) => (p.includes(creator) ? p.filter((c) => c !== creator) : [...p, creator]));
  }

  function onScroll(e: any) {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.round(y / height);
    if (idx !== activeIndex) setActiveIndex(idx);
  }

  const shownVideos = activeTab === "following" ? videos.filter((v) => followedCreators.includes(v.creator)) : videos;

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <Text style={styles.loadingL}>L</Text>
      </View>
    );
  }
  return (
    <View style={styles.container}>
      {shownVideos.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>{activeTab === "following" ? "No followed creators yet" : tr(t, "noVideosYet", "No videos yet")}</Text>
          <Text style={styles.emptyText}>{activeTab === "following" ? "Tap Fan next to a creator's name. Then you will see only people you follow here." : tr(t, "uploadFirstVideo", "Upload your first video to Loopa.")}</Text>
        </View>
      ) : (
        <ScrollView
          pagingEnabled
          snapToInterval={height}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={100}
        >
          {shownVideos.map((item, index) => (
            <FeedVideo
              key={item.id}
              item={item}
              active={index === activeIndex}
              isLiked={likedIds.includes(item.id)}
              isSaved={savedIds.includes(item.id)}
              isFollowed={followedCreators.includes(item.creator)}
              onFollow={handleFollow}
              onLike={() => setLikedIds((p) => (p.includes(item.id) ? p.filter((x) => x !== item.id) : [...p, item.id]))}
              onComment={() => setCommentsFor(item.id)}
              onShare={() => setShareFor(item)}
              onSave={() => handleSave(item.id)}
              onOpenProfile={(creator: string) => router.push({ pathname: "/profile/[creator]", params: { creator } })}
              bottomOffset={insets.bottom}
            />
          ))}
        </ScrollView>
      )}

      <SafeAreaView pointerEvents="box-none" style={styles.uiLayer} edges={["top"]}>
        <View style={styles.topBar}>
          <View style={styles.topTabs}>
            <Pressable onPress={() => { setActiveTab("following"); setActiveIndex(0); }}>
              <Text style={[styles.topTabText, activeTab === "following" && styles.topTabTextActive]}>Following</Text>
              {activeTab === "following" && <View style={styles.topTabUnderline} />}
            </Pressable>
            <Pressable onPress={() => { setActiveTab("loopa"); setActiveIndex(0); }}>
              <Text style={[styles.topTabText, activeTab === "loopa" && styles.topTabTextActive]}>Loopa</Text>
              {activeTab === "loopa" && <View style={styles.topTabUnderline} />}
            </Pressable>
          </View>
          <Pressable style={styles.searchButton} onPress={() => router.push("/search")}>
            <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name="magnify" size={26} color="#FFFFFF" />
          </Pressable>
        </View>
      </SafeAreaView>

      {commentsFor && <CommentsSheet visible={!!commentsFor} onClose={() => setCommentsFor(null)} contentId={commentsFor} currentUserId={currentUserId} />}
      {shareFor && <ShareSheet visible={!!shareFor} onClose={() => setShareFor(null)} videoId={shareFor.id} title={shareFor.title} authorName={shareFor.creator} />}
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  videoPage: { width: "100%", height: "100%", backgroundColor: "#000000", position: "relative" },
  darkOverlay: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.16)" },
  uiLayer: { ...StyleSheet.absoluteFill, justifyContent: "space-between" },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 4, paddingLeft: 18, paddingRight: 12 },
  topTabs: { flexDirection: "row", alignItems: "center", gap: 18 },
  topTabText: { color: "rgba(255,255,255,0.60)", fontSize: 16, fontWeight: "700", textAlign: "center" },
  topTabTextActive: { color: "#FFFFFF", fontSize: 17, fontWeight: "900" },
  topTabUnderline: { height: 3, backgroundColor: "#FFFFFF", borderRadius: 2, marginTop: 4, marginHorizontal: 6 },
  searchButton: { width: 42, height: 42, alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", borderRadius: 15 },
  videoInfo: { position: "absolute", left: 18, right: 90, bottom: 105 },
  creatorRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  creator: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  fanBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#FFFFFF" },
  fanBtnDone: { backgroundColor: "rgba(0,0,0,0.45)", borderColor: "rgba(255,255,255,0.60)" },
  fanBtnText: { color: "#000000", fontSize: 11, fontWeight: "900" },
  fanBtnTextDone: { color: "#FFFFFF" },
  title: { color: "#FFFFFF", fontSize: 20, fontWeight: "900", marginBottom: 6 },
  description: { color: "rgba(255,255,255,0.82)", fontSize: 13 },
  actions: { position: "absolute", right: 8, bottom: 120, alignItems: "center", gap: 10 },
  actionButton: { alignItems: "center", minWidth: 58 },
  glassAction: { width: 44, height: 44, borderRadius: 22, overflow: "hidden", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", backgroundColor: "rgba(0,0,0,0.35)" },
  glassActionActive: { backgroundColor: "rgba(255,255,255,0.22)", borderColor: "rgba(255,255,255,0.60)" },
  actionText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700", marginTop: 3 },
  loadingWrap: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center" },
  loadingL: { color: "#888888", fontSize: 72, fontWeight: "900" },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  emptyTitle: { color: "#FFFFFF", fontSize: 22, fontWeight: "900", textAlign: "center" },
  emptyText: { color: "#AAAAAA", fontSize: 13, marginTop: 8, textAlign: "center" },
  tapZones: { ...StyleSheet.absoluteFill, flexDirection: "row" },
  tapSide: { flex: 1 },
  tapCenter: { flex: 1.2 },
  seekFlash: { position: "absolute", top: "42%", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.55)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" },
  seekLeft: { left: 24 },
  seekRight: { right: 24 },
  seekText: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
  pauseOverlay: { position: "absolute", top: "42%", alignSelf: "center", width: 88, height: 88, borderRadius: 44, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)" },
  heartOverlay: { position: "absolute", top: "38%", alignSelf: "center", width: 120, height: 120, alignItems: "center", justifyContent: "center" },
  soundBar: { position: "absolute", left: 18, right: 90, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  soundBarText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700", flex: 1 },
  soundPanel: { position: "absolute", left: 18, right: 90, padding: 14, borderRadius: 18, backgroundColor: "rgba(0,0,0,0.75)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  soundPanelTitle: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
  soundPanelSub: { color: "rgba(255,255,255,0.75)", fontSize: 12, marginTop: 4 },
  soundPanelBtn: { marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#FFFFFF", paddingVertical: 10, borderRadius: 999 },
  soundPanelBtnText: { color: "#000000", fontSize: 13, fontWeight: "900" },
  avatarWrap: { alignItems: "center", marginBottom: 2 },
  avatarCircle: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(255,255,255,0.18)", borderWidth: 1.5, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  avatarLetter: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  musicDisc: { width: 38, height: 38, borderRadius: 19, overflow: "hidden", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.40)", backgroundColor: "rgba(0,0,0,0.45)" },
});