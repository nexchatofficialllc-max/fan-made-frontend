import React from "react";
import { useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useWindowDimensions } from "react-native";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import CommentsSheet from "../../components/CommentsSheet";
import ShareSheet from "../../components/ShareSheet";
import { toggleSave } from "../../lib/saved";
import { useLanguage } from "../../lib/language";

const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";

function tr(t: (k: string) => string, key: string, fallback: string) {
  const v = t(key);
  return v === key ? fallback : v;
}

const CATEGORIES = [
  { value: "All", key: "catAll", fallback: "All" },
  { value: "Anime", key: "catAnime", fallback: "Anime" },
  { value: "Animation", key: "catAnimation", fallback: "Animation" },
  { value: "Drawing", key: "catDrawing", fallback: "Drawing" },
  { value: "Music", key: "catMusic", fallback: "Music" },
  { value: "Gaming", key: "catGaming", fallback: "Gaming" },
];

type RealVideo = { id: string; title: string; creator: string; views: string; category: string; uri: string; type: string; likes: number; comments: number };

function isImageUri(uri: string) {
  const u = (uri || "").toLowerCase();
  return u.endsWith(".jpg") || u.endsWith(".jpeg") || u.endsWith(".png") || u.endsWith(".webp") || u.endsWith(".heic") || u.endsWith(".gif") || u.includes(".jpg") || u.includes(".jpeg") || u.includes(".png") || u.includes(".webp") || u.includes("image-") || u.includes("image");
}

function DiscoverPreview({ uri, type, active }: { uri: string; type: string; active: boolean }) {
  const { t } = useLanguage();
  const [finished, setFinished] = React.useState(false);
  const isImage = type === "image" || isImageUri(uri);
  const player = useVideoPlayer(!isImage ? uri : "", (videoPlayer) => { videoPlayer.loop = false; videoPlayer.muted = true; });
  React.useEffect(() => {
    if (isImage) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (active && !finished) {
      try { player.currentTime = 0; player.play(); } catch {}
      timer = setTimeout(() => { player.pause(); setFinished(true); }, 5000);
    } else { player.pause(); }
    return () => { if (timer) clearTimeout(timer); player.pause(); };
  }, [active, finished, player, isImage]);
  return (
    <View style={styles.thumbnail}>
      {isImage ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      )}
      {isImage ? (
        <View style={styles.previewOverlay}>
          <MaterialCommunityIcons name="image" size={24} color="#FFFFFF" />
          <Text style={styles.previewLabel}>{tr(t, "imagePreview", "Photo")}</Text>
        </View>
      ) : (!active || finished ? (
        <View style={styles.previewOverlay}>
          <MaterialCommunityIcons name="play" size={24} color="#FFFFFF" />
          <Text style={styles.previewLabel}>{finished ? tr(t, "previewEnded", "Preview ended · Tap to watch") : tr(t, "videoPreview", "Video preview")}</Text>
        </View>
      ) : null)}
    </View>
  );
}
export default function ExploreScreen() {
  const { t } = useLanguage();
  const [search, setSearch] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState("All");
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const [scrollY, setScrollY] = React.useState(0);
  const [cardLayouts, setCardLayouts] = React.useState<Record<string, { y: number; height: number }>>({});
  const [viewportHeight, setViewportHeight] = React.useState(screenHeight);

  const [videos, setVideos] = React.useState<RealVideo[]>([]);
  const [creators, setCreators] = React.useState<{ id: string; name: string; bio: string }[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isOffline, setIsOffline] = React.useState(false);

  React.useEffect(() => {
    async function loadExplore() {
      setLoading(true);
      setIsOffline(false);
      try {
        const res = await fetch(`${WORKER}/videos`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : data?.videos || data?.posts || [];
        const mapped: RealVideo[] = list
          .filter((p: any) => p?.videoUrl || p?.url)
          .map((p: any, i: number) => {
            const uri = String(p.videoUrl || p.url);
            const type = String(p.type || (isImageUri(uri) ? "image" : "video"));
            return {
              id: String(p.id ?? i),
              title: String(p.overlayText || p.desc || "Loopa video").slice(0, 80),
              creator: String(p.creator || p.author || p.tagged || "you").replace("@", ""),
              views: String(p.views || p.viewCount || 0) + " views",
              category: String(p.category || "Anime"),
              uri,
              type,
              likes: Number(p.likes || p.likeCount || 0),
              comments: Number(p.comments || p.commentCount || 0),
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
    loadExplore();
  }, []);

  const [currentUserId] = React.useState("current-user-id");
  const [likedIds, setLikedIds] = React.useState<string[]>([]);
  const [savedIds, setSavedIds] = React.useState<string[]>([]);
  const [commentsFor, setCommentsFor] = React.useState<string | null>(null);
  const [shareFor, setShareFor] = React.useState<RealVideo | null>(null);

  const filteredTrending = videos.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || item.title.toLowerCase().includes(query) || item.creator.toLowerCase().includes(query) || item.category.toLowerCase().includes(query);
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const activePreviewId = filteredTrending
    .map((item) => {
      const layout = cardLayouts[item.id];
      if (!layout) return null;
      const center = layout.y + layout.height / 2;
      const visibleY = center - scrollY;
      const isVisible = visibleY >= 0 && visibleY <= viewportHeight;
      return isVisible ? { id: item.id, distance: Math.abs(visibleY - viewportHeight / 2) } : null;
    })
    .filter((item): item is { id: string; distance: number } => item !== null)
    .sort((a, b) => a.distance - b.distance)[0]?.id;

  async function handleSave(id: string) {
    try {
      const r = await toggleSave(id, currentUserId);
      setSavedIds((p) => (r.saved ? [...p, id] : p.filter((x) => x !== id)));
    } catch {
      setSavedIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <Text style={styles.loadingL}>L</Text>
      </View>
    );
  }
  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]} edges={["top", "bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false} onScroll={(e) => setScrollY(e.nativeEvent.contentOffset.y)} onLayout={(e) => setViewportHeight(e.nativeEvent.layout.height)} scrollEventThrottle={100} contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]}>
        {isOffline && (
          <View style={styles.offlineBar}>
            <Text style={styles.offlineText}>{tr(t, "noInternetSaved", "No internet — showing saved")}</Text>
          </View>
        )}

        <View>
          <View style={styles.header}>
            <View><Text style={styles.smallText}>{tr(t, "discover", "DISCOVER")}</Text><Text style={styles.title}>{tr(t, "explore", "Explore")}</Text></View>
            <View style={styles.headerIcon}><BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} /><MaterialCommunityIcons name="sparkles" size={21} color="#FFFFFF" /></View>
          </View>
        </View>

        <View>
          <View style={styles.searchBox}>
            <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name="magnify" size={22} color="#FFFFFF" />
            <TextInput value={search} onChangeText={setSearch} placeholder={tr(t, "searchLoopa", "Search LOOPA")} placeholderTextColor="#AAAAAA" style={styles.input} />
          </View>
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
          <Text style={styles.sectionTitle}>{tr(t, "trending", "Trending")}</Text>
          <TouchableOpacity><Text style={styles.seeAll}>{tr(t, "seeAll", "See all")}</Text></TouchableOpacity>
        </View>

        {filteredTrending.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>{search || selectedCategory !== "All" ? tr(t, "noResults", "No results found") : tr(t, "noVideosYet", "No videos yet")}</Text>
            <Text style={styles.emptyDescription}>{search || selectedCategory !== "All" ? tr(t, "tryAnother", "Try another search or choose a different category.") : isOffline ? tr(t, "connectToLoad", "Connect to internet to load videos.") : tr(t, "beFirst", "Be the first to post a video on Loopa.")}</Text>
          </View>
        )}
        {filteredTrending.map((item) => {
          const isLiked = likedIds.includes(item.id);
          const isSaved = savedIds.includes(item.id);
          return (
          <View key={item.id}>
            <View style={styles.card}
              onLayout={(e) => { const { y, height } = e.nativeEvent.layout; setCardLayouts((p) => ({ ...p, [item.id]: { y, height } })); }}
            >
              <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
              <LinearGradient colors={["rgba(255,255,255,0.14)", "rgba(255,255,255,0.03)", "rgba(0,0,0,0.45)"]} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
              <TouchableOpacity activeOpacity={0.82} style={styles.watchArea} onPress={() => router.push({ pathname: "/watch", params: { uri: item.uri, title: item.title, creator: item.creator } })}>
                <DiscoverPreview uri={item.uri} type={item.type} active={activePreviewId === item.id} />
                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.creator}>@{item.creator}</Text>
                  <Text style={styles.views}>{item.views} • {item.type === "image" ? "Photo" : "Video"}</Text>
                  <View style={styles.cardBottom}><Text style={styles.tag}>{item.category.toUpperCase()}</Text></View>
                </View>
              </TouchableOpacity>

              <View style={styles.actions}>
                <TouchableOpacity onPress={() => setLikedIds((p) => (p.includes(item.id) ? p.filter((x) => x !== item.id) : [...p, item.id]))} style={[styles.actionBtn, isLiked && styles.actionBtnActive]}>
                  <MaterialCommunityIcons name={isLiked ? "heart" : "heart-outline"} size={18} color="#FFFFFF" />
                  <Text style={styles.actionText}>{tr(t, "like", "Like")}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setCommentsFor(item.id)} style={styles.actionBtn}>
                  <MaterialCommunityIcons name="message-text-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.actionText}>{tr(t, "comments", "Comments")}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShareFor(item)} style={styles.actionBtn}>
                  <MaterialCommunityIcons name="share-variant-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.actionText}>{tr(t, "share", "Share")}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleSave(item.id)} style={[styles.actionBtn, isSaved && styles.actionBtnActive]}>
                  <MaterialCommunityIcons name={isSaved ? "bookmark" : "bookmark-outline"} size={18} color="#FFFFFF" />
                  <Text style={styles.actionText}>{isSaved ? tr(t, "saved", "Saved") : tr(t, "save", "Save")}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
          );
        })}

        <View>
          <View style={styles.creatorSection}>
            <Text style={styles.sectionTitle}>{tr(t, "creatorsToDiscover", "Creators to discover")}</Text>
            {creators.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>{tr(t, "noCreatorsYet", "No creators yet")}</Text>
                <Text style={styles.emptyDescription}>{tr(t, "creatorsWillShow", "Creators will show here when they post.")}</Text>
              </View>
            ) : creators.map((c) => (
              <View key={c.id} style={styles.creatorCard}>
                <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
                <LinearGradient colors={["rgba(255,255,255,0.14)", "rgba(255,255,255,0.03)", "rgba(0,0,0,0.45)"]} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
                <View style={styles.avatar}><Text style={styles.avatarText}>{c.name.slice(0, 1).toUpperCase()}</Text></View>
                <View style={styles.creatorInfo}><Text style={styles.creatorName}>{c.name}</Text><Text style={styles.creatorDescription}>{c.bio}</Text></View>
                <TouchableOpacity style={styles.followButton}><Text style={styles.followText}>{tr(t, "view", "View")}</Text></TouchableOpacity>
              </View>
            ))}
          </View>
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
  scroll: { paddingHorizontal: 18, paddingBottom: 30 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 12, paddingBottom: 20 },
  smallText: { color: "#AAAAAA", fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  title: { color: "#FFFFFF", fontSize: 32, fontWeight: "900", marginTop: 3 },
  headerIcon: { width: 46, height: 46, borderRadius: 23, overflow: "hidden", backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", alignItems: "center", justifyContent: "center" },
  icon: { color: "#FFFFFF", fontSize: 21 },
  searchBox: { height: 52, borderRadius: 18, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", overflow: "hidden", backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", gap: 8 },
  searchIcon: { color: "#FFFFFF", fontSize: 25, marginRight: 8 },
  input: { flex: 1, color: "#FFFFFF", fontSize: 14 },
  categories: { paddingVertical: 18, gap: 9 },
  category: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  categoryActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  categoryText: { color: "#AAAAAA", fontSize: 12, fontWeight: "700" },
  categoryTextActive: { color: "#000000" },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8, marginBottom: 14 },
  sectionTitle: { color: "#FFFFFF", fontSize: 21, fontWeight: "800" },
  seeAll: { color: "#AAAAAA", fontSize: 13 },
  card: { padding: 10, marginBottom: 12, borderRadius: 22, overflow: "hidden", backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)" },
  watchArea: { flexDirection: "row" },
  previewOverlay: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.38)" },
  previewLabel: { color: "#FFFFFF", fontSize: 11, fontWeight: "700", marginTop: 8, textAlign: "center" },
  thumbnail: { width: 112, height: 112, borderRadius: 18, backgroundColor: "#111111", alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  play: { color: "#FFFFFF", fontSize: 22 },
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
  emptyDescription: { color: "#AAAAAA", fontSize: 12, textAlign: "center", marginTop: 7, lineHeight: 18 },
  bottomSpace: { height: 35 },
  loadingWrap: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center" },
  loadingL: { color: "#888888", fontSize: 72, fontWeight: "900" },
  offlineBar: { backgroundColor: "#FFFFFF", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, alignItems: "center", marginBottom: 12 },
  offlineText: { color: "#000000", fontSize: 12, fontWeight: "700" },
});