import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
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

type VideoItem = {
  id: string;
  uri: string;
  type: string;
  creator: string;
  title: string;
  description: string;
};

function isImageUri(uri: string) {
  const u = uri.toLowerCase();
  return u.endsWith(".jpg") || u.endsWith(".jpeg") || u.endsWith(".png") || u.endsWith(".webp") || u.endsWith(".heic") || u.endsWith(".gif") || u.includes(".jpg") || u.includes(".jpeg") || u.includes(".png") || u.includes(".webp") || u.includes("image-") || u.includes("image");
}

function FeedVideo({ item, active, isLiked, isSaved, onLike, onComment, onShare, onSave, bottomOffset }: any) {
  const { t } = useLanguage();
  const { height } = useWindowDimensions();
  const isImage = item.type === "image" || isImageUri(item.uri);
  const player = useVideoPlayer(!isImage ? item.uri : "", (p: any) => {
    p.loop = true;
    p.muted = true;
  });

  useEffect(() => {
    if (isImage) return;
    if (active) player.play();
    else player.pause();
  }, [active, player, isImage]);
  return (
    <View style={[styles.videoPage, { height }]}>
      {isImage ? (
        <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      )}
      <View style={styles.darkOverlay} />
      <View style={[styles.videoInfo, { bottom: 105 + bottomOffset }]}>
        <Text style={styles.creator}>@{item.creator}</Text>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>
      </View>
      <View style={[styles.actions, { bottom: 120 + bottomOffset }]}>
        <Pressable style={styles.actionButton} onPress={onLike}>
          <View style={[styles.glassAction, isLiked && styles.glassActionActive]}>
            <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name={isLiked ? "heart" : "heart-outline"} size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.actionText}>{tr(t, "like", "Like")}</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={onComment}>
          <View style={styles.glassAction}>
            <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name="message-text-outline" size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.actionText}>{tr(t, "comment", "Comment")}</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={onShare}>
          <View style={styles.glassAction}>
            <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name="share-variant-outline" size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.actionText}>{tr(t, "share", "Share")}</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={onSave}>
          <View style={[styles.glassAction, isSaved && styles.glassActionActive]}>
            <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name={isSaved ? "bookmark" : "bookmark-outline"} size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.actionText}>{isSaved ? tr(t, "saved", "Saved") : tr(t, "save", "Save")}</Text>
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
  const [currentUserId] = useState("current-user-id");
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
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
          creator: String(p.creator || p.author || p.tagged || "you").replace("@", ""),
          title: String(p.overlayText || p.desc || "Loopa video").slice(0, 80),
          description: String(p.desc || "") + (p.hashtags?.length ? " " + p.hashtags.map((h: string) => `#${h}`).join(" ") : ""),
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

  const onViewableItemsChanged = React.useRef(({ viewableItems }: any) => {
    const firstVisible = viewableItems[0];
    if (firstVisible?.index != null) setActiveIndex(firstVisible.index);
  }).current;

  const viewabilityConfig = React.useRef({ itemVisiblePercentThreshold: 70 }).current;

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
    <View style={styles.container}>
      {videos.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>{tr(t, "noVideosYet", "No videos yet")}</Text>
          <Text style={styles.emptyText}>{tr(t, "uploadFirstVideo", "Upload your first video to Loopa.")}</Text>
        </View>
      ) : (
        <FlatList
          data={videos}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <FeedVideo
              item={item}
              active={index === activeIndex}
              isLiked={likedIds.includes(item.id)}
              isSaved={savedIds.includes(item.id)}
              onLike={() => setLikedIds((p) => (p.includes(item.id) ? p.filter((x) => x !== item.id) : [...p, item.id]))}
              onComment={() => setCommentsFor(item.id)}
              onShare={() => setShareFor(item)}
              onSave={() => handleSave(item.id)}
              bottomOffset={insets.bottom}
            />
          )}
          pagingEnabled
          snapToInterval={height}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
        />
      )}

      <SafeAreaView pointerEvents="box-none" style={styles.uiLayer} edges={["top"]}>
        <View style={styles.topBar}>
          <View style={styles.topTabs}>
            <Pressable style={[styles.topTabButton, styles.topTabActive]}>
              <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
              <MaterialCommunityIcons name="home-outline" size={27} color="#FFFFFF" />
            </Pressable>
          </View>
          <Pressable style={styles.searchButton} onPress={() => router.push("/search")}>
            <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
            <MaterialCommunityIcons name="magnify" size={29} color="#FFFFFF" />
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
  topTabs: { flexDirection: "row", alignItems: "center", gap: 12 },
  topTabButton: { minWidth: 42, minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: 15, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", backgroundColor: "rgba(0,0,0,0.35)" },
  topTabActive: { borderColor: "rgba(255,255,255,0.70)", backgroundColor: "rgba(255,255,255,0.18)" },
  searchButton: { width: 42, height: 42, alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", borderRadius: 15 },
  videoInfo: { position: "absolute", left: 18, right: 90, bottom: 105 },
  creator: { color: "#FFFFFF", fontSize: 15, fontWeight: "800", marginBottom: 8 },
  title: { color: "#FFFFFF", fontSize: 22, fontWeight: "900", marginBottom: 6 },
  description: { color: "rgba(255,255,255,0.82)", fontSize: 13 },
  actions: { position: "absolute", right: 12, bottom: 120, alignItems: "center", gap: 18 },
  actionButton: { alignItems: "center", minWidth: 58 },
  glassAction: { width: 52, height: 52, borderRadius: 26, overflow: "hidden", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", backgroundColor: "rgba(0,0,0,0.35)" },
  glassActionActive: { backgroundColor: "rgba(255,255,255,0.22)", borderColor: "rgba(255,255,255,0.60)" },
  actionText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700", marginTop: 3 },
  loadingWrap: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center" },
  loadingL: { color: "#888888", fontSize: 72, fontWeight: "900" },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  emptyTitle: { color: "#FFFFFF", fontSize: 22, fontWeight: "900" },
  emptyText: { color: "#AAAAAA", fontSize: 13, marginTop: 8, textAlign: "center" },
});