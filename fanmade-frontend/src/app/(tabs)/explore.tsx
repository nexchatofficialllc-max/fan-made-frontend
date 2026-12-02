// app/(tabs)/explore.tsx — Restart Piece 1 — 16:9 + 3 min only, not random
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useVideoPlayer, VideoView } from "expo-video";
import { useWindowDimensions } from "react-native";
import CommentsSheet from "../../components/CommentsSheet";
import ShareSheet from "../../components/ShareSheet";
import { toggleSave } from "../../lib/saved";
import { useLanguage } from "../../lib/language";

const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";
const MAX_SECONDS = 180; // 3 minutes only

function tr(t: (k: string) => string, key: string, fallback: string) {
  const v = t(key);
  return v === key ? fallback : v;
}

function is16by9(v: any) {
  const w = Number(v.width || v.videoWidth || v.w || 0);
  const h = Number(v.height || v.videoHeight || v.h || 0);
  if (w > 0 && h > 0) { const r = w / h; return r >= 1.70 && r <= 1.85; }
  const ar = String(v.aspectRatio || v.aspect || "");
  if (ar.includes("16:9") || ar.includes("16/9")) return true;
  if (v.isVertical || v.orientation === "vertical") return false;
  return true;
}

function isUnder3Min(v: any) {
  const d = Number(v.duration || v.durationSec || v.length || 0);
  if (d === 0) return true;
  return d <= MAX_SECONDS;
}

function isImageUri(uri: string) {
  const u = (uri || "").toLowerCase();
  return u.endsWith(".jpg") || u.endsWith(".jpeg") || u.endsWith(".png") || u.endsWith(".webp") || u.endsWith(".gif") || u.includes("image");
}

function BouncingDots() {
  const d1 = React.useRef(new Animated.Value(0)).current;
  const d2 = React.useRef(new Animated.Value(0)).current;
  const d3 = React.useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const bounce = (v: any, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: -12, duration: 300, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay(200),
        ])
      );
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

type RealVideo = { id: string; title: string; creator: string; views: string; viewsNum: number; category: string; uri: string; type: string; likes: number; comments: number; createdAt: number; duration: number };

const CATEGORIES = [
  { value: "All", key: "catAll", fallback: "All" },
  { value: "Top", key: "catTop", fallback: "Top" },
  { value: "Top View", key: "catTopView", fallback: "Top View" },
  { value: "Recent Posts", key: "catRecent", fallback: "Recent Posts" },
  { value: "Top Creator", key: "catTopCreator", fallback: "Top Creator" },
  { value: "Video", key: "catVideo", fallback: "Video" },
  { value: "Trending", key: "catTrending", fallback: "Trending" },
];

export default function ExploreScreen() {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const [scrollY, setScrollY] = useState(0);
  const [cardLayouts, setCardLayouts] = useState<Record<string, { y: number; height: number }>>({});
  const [viewportHeight, setViewportHeight] = useState(screenHeight);
  const [videos, setVideos] = useState<RealVideo[]>([]);
  const [creators, setCreators] = useState<{ id: string; name: string; bio: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [currentUserId] = useState("current-user-id");
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  const [shareFor, setShareFor] = useState<RealVideo | null>(null);

  useEffect(() => { loadExplore(); }, []);

  async function loadExplore() {
    setLoading(true);
    setIsOffline(false);
    try {
      const res = await fetch(`${WORKER}/videos`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.videos || data?.posts || [];
      const mapped: RealVideo[] = list
        .filter((p: any) => p?.videoUrl || p?.url)
        .filter((p: any) => is16by9(p) && isUnder3Min(p))
        .map((p: any, i: number) => {
          const uri = String(p.videoUrl || p.url);
          const type = String(p.type || (isImageUri(uri) ? "image" : "video"));
          return {
            id: String(p.id ?? i),
            title: String(p.overlayText || p.desc || "Loopa video").slice(0, 80),
            creator: String(p.creator || p.author || p.tagged || "you").replace("@", ""),
            views: String(p.views || p.viewCount || 0) + " views",
            viewsNum: Number(p.views || p.viewCount || 0),
            category: String(p.category || "Anime"),
            uri,
            type,
            likes: Number(p.likes || p.likeCount || 0),
            comments: Number(p.comments || p.commentCount || 0),
            createdAt: Number(new Date(p.createdAt || p.created_at || Date.now()).getTime()),
            duration: Number(p.duration || p.durationSec || 0),
          };
        });
      setVideos(mapped);
      const seen = new Map<string, { id: string; name: string; bio: string }>();
      mapped.forEach((v) => {
        if (!seen.has(v.creator)) seen.set(v.creator, { id: v.creator, name: v.creator, bio: "@" + v.creator });
      });
      setCreators(Array.from(seen.values()));
    } catch {
      setIsOffline(true);
      setVideos([]);
    }
    setLoading(false);
  }

    // New categories = Top / Top View / Recent Posts / Top Creator / Video / Trending
  const baseFiltered = (() => {
    let list = videos.filter((item) => {
      const q = search.trim().toLowerCase();
      return !q || item.title.toLowerCase().includes(q) || item.creator.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
    if (selectedCategory === "Top") {
      list = [...list].sort((a, b) => (b.likes * 2 + b.viewsNum) - (a.likes * 2 + a.viewsNum));
    } else if (selectedCategory === "Top View") {
      list = [...list].sort((a, b) => b.viewsNum - a.viewsNum);
    } else if (selectedCategory === "Recent Posts") {
      list = [...list].sort((a, b) => b.createdAt - a.createdAt);
    } else if (selectedCategory === "Top Creator") {
      const creatorScore = new Map<string, number>();
      list.forEach((v) => creatorScore.set(v.creator, (creatorScore.get(v.creator) || 0) + v.likes));
      list = [...list].sort((a, b) => (creatorScore.get(b.creator) || 0) - (creatorScore.get(a.creator) || 0));
    } else if (selectedCategory === "Video") {
      list = list.filter((v) => v.type !== "image");
    } else if (selectedCategory === "Trending") {
      list = [...list].sort((a, b) => (b.likes + b.comments * 2) - (a.likes + a.comments * 2));
    } else {
      list = [...list].sort((a, b) => b.createdAt - a.createdAt);
    }
    return list;
  })();

  // Sections in order - follow the selected filter, not random
  const trendingTop = selectedCategory === "All" || selectedCategory === "Trending" || selectedCategory === "Top"
    ? [...baseFiltered].sort((a, b) => (b.likes * 2 + b.viewsNum) - (a.likes * 2 + a.viewsNum)).slice(0, 5)
    : baseFiltered.slice(0, 5);
  const creatorRecent = [...baseFiltered].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
  const recommended = [...baseFiltered].sort((a, b) => b.comments - a.comments).slice(0, 5);
  const trendingIds = new Set(trendingTop.map((v) => v.id));
  const exploreList = [...baseFiltered].sort((a, b) => b.createdAt - a.createdAt).filter((v) => !trendingIds.has(v.id));

  // Sections in order - NOT random
  // 1. Trending Top - most likes + views
  const trendingTop = [...baseFiltered].sort((a, b) => (b.likes * 2 + b.viewsNum) - (a.likes * 2 + a.viewsNum)).slice(0, 5);
  // 2. Creator Recent Posts - newest first, 1 per creator then rest
  const creatorRecent = [...baseFiltered].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
  // 3. Recommended Video - same category as selected, or most commented
  const recommended = [...baseFiltered].sort((a, b) => b.comments - a.comments).slice(0, 5);
  // 4. Explore - everything else, newest first
  const trendingIds = new Set(trendingTop.map((v) => v.id));
  const exploreList = [...baseFiltered].sort((a, b) => b.createdAt - a.createdAt).filter((v) => !trendingIds.has(v.id));

  const activePreviewId = baseFiltered
    .map((item) => {
      const layout = cardLayouts[item.id];
      if (!layout) return null;
      const center = layout.y + layout.height / 2;
      const visibleY = center - scrollY;
      const isVisible = visibleY >= 0 && visibleY <= viewportHeight;
      return isVisible ? { id: item.id, distance: Math.abs(visibleY - viewportHeight / 2) } : null;
    })
    .filter((x): x is { id: string; distance: number } => x !== null)
    .sort((a, b) => a.distance - b.distance)[0]?.id;

  async function handleSave(id: string) {
    try {
      const r = await toggleSave(id, currentUserId);
      setSavedIds((p) => (r.saved ? [...p, id] : p.filter((x) => x !== id)));
    } catch {
      setSavedIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    }
  }
  function renderCard(item: RealVideo) {
    const isLiked = likedIds.includes(item.id);
    const isSaved = savedIds.includes(item.id);
    return (
      <View key={item.id}>
        <View
          style={styles.card}
          onLayout={(e) => { const { y, height } = e.nativeEvent.layout; setCardLayouts((p) => ({ ...p, [item.id]: { y, height } })); }}
        >
          <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
          <LinearGradient colors={["rgba(255,255,255,0.14)", "rgba(255,255,255,0.03)", "rgba(0,0,0,0.45)"]} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
          <TouchableOpacity activeOpacity={0.82} style={styles.watchArea} onPress={() => router.push({ pathname: "/watch", params: { uri: item.uri, title: item.title, creator: item.creator } })}>
            <View style={styles.thumbnail}>
              {item.type === "image" ? <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />}
              <View style={styles.previewOverlay}>
                <MaterialCommunityIcons name={item.type === "image" ? "image" : "play"} size={24} color="#FFFFFF" />
                <Text style={styles.previewLabel}>{item.type === "image" ? "Photo • 16:9" : "Video • 16:9 • ≤3 min"}</Text>
              </View>
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.creator}>@{item.creator}</Text>
              <Text style={styles.views}>{item.views} • {item.type === "image" ? "Photo" : "Video"} • {item.likes} likes</Text>
              <View style={styles.cardBottom}><Text style={styles.tag}>{item.category.toUpperCase()}</Text></View>
            </View>
          </TouchableOpacity>
          <View style={styles.actions}>
            <TouchableOpacity onPress={() => setLikedIds((p) => (p.includes(item.id) ? p.filter((x) => x !== item.id) : [...p, item.id]))} style={[styles.actionBtn, isLiked && styles.actionBtnActive]}>
              <MaterialCommunityIcons name={isLiked ? "heart" : "heart-outline"} size={18} color="#FFFFFF" />
              <Text style={styles.actionText}>Like</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setCommentsFor(item.id)} style={styles.actionBtn}>
              <MaterialCommunityIcons name="message-text-outline" size={18} color="#FFFFFF" />
              <Text style={styles.actionText}>Comments</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShareFor(item)} style={styles.actionBtn}>
              <MaterialCommunityIcons name="share-variant-outline" size={18} color="#FFFFFF" />
              <Text style={styles.actionText}>Share</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleSave(item.id)} style={[styles.actionBtn, isSaved && styles.actionBtnActive]}>
              <MaterialCommunityIcons name={isSaved ? "bookmark" : "bookmark-outline"} size={18} color="#FFFFFF" />
              <Text style={styles.actionText}>{isSaved ? "Saved" : "Save"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <BouncingDots />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]} edges={["top", "bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false} onScroll={(e) => setScrollY(e.nativeEvent.contentOffset.y)} onLayout={(e) => setViewportHeight(e.nativeEvent.layout.height)} scrollEventThrottle={100} contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]}>
        {isOffline && (
          <View style={styles.offlineBar}>
            <Text style={styles.offlineText}>No internet — showing saved</Text>
          </View>
        )}

        <View style={styles.header}>
          <View><Text style={styles.smallText}>DISCOVER</Text><Text style={styles.title}>Explore</Text></View>
          <View style={styles.headerIcon}><BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} /><MaterialCommunityIcons name="sparkles" size={21} color="#FFFFFF" /></View>
        </View>

        <View style={styles.searchBox}>
          <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
          <MaterialCommunityIcons name="magnify" size={22} color="#FFFFFF" />
          <TextInput value={search} onChangeText={setSearch} placeholder="Search LOOPA • 16:9 • ≤3 min" placeholderTextColor="#AAAAAA" style={styles.input} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category.value;
            return (
              <TouchableOpacity key={category.value} onPress={() => setSelectedCategory(category.value)} style={[styles.category, active && styles.categoryActive]}>
                <Text style={[styles.categoryText, active && styles.categoryTextActive]}>{tr(t, category.key, category.fallback)}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Trending Top</Text>
          <Text style={styles.seeAll}>16:9 • ≤3 min</Text>
        </View>
        {trendingTop.length === 0 ? (
          <View style={styles.emptyState}><Text style={styles.emptyTitle}>No trending yet</Text><Text style={styles.emptyDescription}>Post a 16:9 video under 3 minutes to be here.</Text></View>
        ) : trendingTop.map((item) => renderCard(item))}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Creator Recent Posts</Text>
          <Text style={styles.seeAll}>Newest first</Text>
        </View>
        {creatorRecent.length === 0 ? (
          <View style={styles.emptyState}><Text style={styles.emptyTitle}>No recent posts</Text><Text style={styles.emptyDescription}>Creators will show here when they post 16:9 videos.</Text></View>
        ) : creatorRecent.map((item) => renderCard(item))}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recommended Video</Text>
          <Text style={styles.seeAll}>Most talked about</Text>
        </View>
        {recommended.length === 0 ? (
          <View style={styles.emptyState}><Text style={styles.emptyTitle}>No recommended yet</Text><Text style={styles.emptyDescription}>Videos with more comments show here.</Text></View>
        ) : recommended.map((item) => renderCard(item))}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Explore</Text>
          <Text style={styles.seeAll}>All 16:9 • ≤3 min</Text>
        </View>
        {exploreList.length === 0 && trendingTop.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>{search || selectedCategory !== "All" ? "No results found" : "No videos yet"}</Text>
            <Text style={styles.emptyDescription}>{search || selectedCategory !== "All" ? "Try another search or choose a different category." : isOffline ? "Connect to internet to load videos." : "Be the first to post a 16:9 video under 3 minutes on Loopa."}</Text>
          </View>
        ) : exploreList.map((item) => renderCard(item))}

        <View style={styles.creatorSection}>
          <Text style={styles.sectionTitle}>Creators to discover</Text>
          {creators.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No creators yet</Text>
              <Text style={styles.emptyDescription}>Creators will show here when they post.</Text>
            </View>
          ) : creators.map((c) => (
            <View key={c.id} style={styles.creatorCard}>
              <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
              <LinearGradient colors={["rgba(255,255,255,0.14)", "rgba(255,255,255,0.03)", "rgba(0,0,0,0.45)"]} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
              <View style={styles.avatar}><Text style={styles.avatarText}>{c.name.slice(0, 1).toUpperCase()}</Text></View>
              <View style={styles.creatorInfo}><Text style={styles.creatorName}>{c.name}</Text><Text style={styles.creatorDescription}>{c.bio}</Text></View>
              <TouchableOpacity onPress={() => router.push({ pathname: "/profile", params: { creator: c.id } })} style={styles.followButton}><Text style={styles.followText}>View</Text></TouchableOpacity>
            </View>
          ))}
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {commentsFor && <CommentsSheet visible={!!commentsFor} onClose={() => setCommentsFor(null)} contentId={commentsFor} currentUserId={currentUserId} />}
      {shareFor && <ShareSheet visible={!!shareFor} onClose={() => setShareFor(null)} videoId={shareFor.id} title={shareFor.title} authorName={shareFor.creator} />}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  dotsRow: { flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#FFFFFF" },
  loadingWrap: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: 18, paddingBottom: 30 },
  offlineBar: { backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", borderRadius: 12, padding: 10, marginBottom: 12, alignItems: "center" },
  offlineText: { color: "#FFFFFF", fontSize: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 12, paddingBottom: 20 },
  smallText: { color: "#AAAAAA", fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  title: { color: "#FFFFFF", fontSize: 32, fontWeight: "900", marginTop: 3 },
  headerIcon: { width: 46, height: 46, borderRadius: 23, overflow: "hidden", backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", alignItems: "center", justifyContent: "center" },
  searchBox: { height: 52, borderRadius: 18, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", overflow: "hidden", backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", gap: 8 },
  input: { flex: 1, color: "#FFFFFF", fontSize: 14 },
  categories: { paddingVertical: 18, gap: 9 },
  category: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  categoryActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  categoryText: { color: "#AAAAAA", fontSize: 12, fontWeight: "700" },
  categoryTextActive: { color: "#000000" },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 18, marginBottom: 14 },
  sectionTitle: { color: "#FFFFFF", fontSize: 21, fontWeight: "800" },
  seeAll: { color: "#AAAAAA", fontSize: 13 },
  card: { padding: 10, marginBottom: 12, borderRadius: 22, overflow: "hidden", backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)" },
  watchArea: { flexDirection: "row" },
  thumbnail: { width: 112, height: 112, borderRadius: 18, backgroundColor: "#111111", alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  previewOverlay: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.38)" },
  previewLabel: { color: "#FFFFFF", fontSize: 11, fontWeight: "700", marginTop: 8, textAlign: "center" },
  cardInfo: { flex: 1, paddingLeft: 14, paddingVertical: 5 },
  cardTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  creator: { color: "#AAAAAA", fontSize: 12, marginTop: 6 },
  views: { color: "#AAAAAA", fontSize: 11, marginTop: 6 },
  cardBottom: { marginTop: 12 },
  tag: { color: "#FFFFFF", fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.12)" },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", borderRadius: 14, paddingHorizontal: 10, paddingVertical: 7 },
  actionBtnActive: { backgroundColor: "rgba(255,255,255,0.22)", borderColor: "rgba(255,255,255,0.45)" },
  actionText: { color: "#FFFFFF", fontSize: 11, fontWeight: "600" },
  creatorSection: { marginTop: 20 },
  creatorCard: { marginTop: 14, padding: 14, borderRadius: 22, flexDirection: "row", alignItems: "center", overflow: "hidden", backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)" },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  creatorInfo: { flex: 1, paddingHorizontal: 12 },
  creatorName: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  creatorDescription: { color: "#AAAAAA", fontSize: 11, marginTop: 4 },
  followButton: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "rgba(255,255,255,0.70)" },
  followText: { color: "#000000", fontSize: 11, fontWeight: "800" },
  emptyState: { paddingVertical: 28, paddingHorizontal: 18, alignItems: "center", borderRadius: 20, backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  emptyTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  emptyDescription: { color: "#AAAAAA", fontSize: 12, marginTop: 6, textAlign: "center", lineHeight: 17 },
  bottomSpace: { height: 40 },
});