// app/profile-video.tsx — Profile fullscreen swipe — like Home, no Loopa / Creator up
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Animated, Dimensions, FlatList, Image, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Video, ResizeMode } from "expo-av";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL = "https://fan-made-backend.nexchatofficialllc.workers.dev";
const { height: SCREEN_H, width: SCREEN_W } = Dimensions.get("window");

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

export default function ProfileVideoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const startIndex = Number(params.index || 0);
  const ownerUid = String(params.userId || "");
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [myUid, setMyUid] = useState("");
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const flatRef = useRef<FlatList>(null);
  const videoRefs = useRef<any>({});

  useEffect(() => { loadVideos(); }, []);

  async function loadVideos() {
    setLoading(true);
    try {
      const savedUid = (await AsyncStorage.getItem("loopa_uid")) || ownerUid;
      setMyUid(savedUid);
      const res = await fetch(`${API_URL}/videos?userId=${ownerUid || savedUid}`);
      const d: any = await res.json().catch(() => ({}));
      const list = Array.isArray(d) ? d : d.videos ?? d.posts ?? [];
      setVideos(list);
    } catch {}
    setLoading(false);
  }
  const isOwner = myUid !== "" && ownerUid !== "" ? myUid === ownerUid : true;

  async function deleteCurrentVideo() {
    const video = videos[currentIndex];
    if (!video) return;
    if (!isOwner) { Alert.alert("Only you can delete", "This is your video, only you see Delete."); return; }
    Alert.alert(
      "Delete video?",
      "This deletes it from your Profile forever. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            const videoId = String(video.id);
            let ok = false;
            try {
              const r1 = await fetch(`${API_URL}/videos/${videoId}?userId=${myUid}`, { method: "DELETE" });
              if (r1.ok) ok = true;
            } catch {}
            if (!ok) {
              try {
                const r2 = await fetch(`${API_URL}/videos/delete`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ videoId, id: videoId, userId: myUid }),
                });
                if (r2.ok) ok = true;
              } catch {}
            }
            if (!ok) {
              try {
                const r3 = await fetch(`${API_URL}/videos`, {
                  method: "DELETE",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ videoId, id: videoId, userId: myUid }),
                });
                if (r3.ok) ok = true;
              } catch {}
            }
            setDeleting(false);
            if (!ok) { Alert.alert("Delete failed", "Try again - check internet / Worker."); return; }
            const next = videos.filter((v: any) => String(v.id) !== videoId);
            setVideos(next);
            if (next.length === 0) { router.back(); return; }
            const newIndex = Math.min(currentIndex, next.length - 1);
            setCurrentIndex(newIndex);
            setTimeout(() => { flatRef.current?.scrollToIndex({ index: newIndex, animated: false }); }, 100);
          },
        },
      ]
    );
  }

  function editCurrentVideo() {
    const video = videos[currentIndex];
    if (!video) return;
    if (!isOwner) return;
    router.push({
      pathname: "/(tabs)/create",
      params: {
        editVideoId: String(video.id),
        editVideoUrl: String(video.videoUrl || video.url || ""),
        editDescription: String(video.description || video.caption || ""),
        editHashtags: String((video.hashtags || []).join ? video.hashtags.join(" ") : video.hashtags || ""),
        editThumbnail: String(video.thumbnail || ""),
      },
    });
  }

  const onViewableChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) setCurrentIndex(viewableItems[0].index ?? 0);
  }).current;
  function renderItem({ item, index }: any) {
    const videoUrl = item.videoUrl || item.url || "";
    const isCurrent = index === currentIndex;
    return (
      <View style={styles.page}>
        <Video
          ref={(r: any) => { if (r) videoRefs.current[index] = r; }}
          source={{ uri: videoUrl }}
          style={styles.video}
          resizeMode={ResizeMode.COVER}
          shouldPlay={isCurrent && !paused}
          isLooping
          isMuted={muted}
          useNativeControls={false}
        />
        <Pressable style={styles.tapLayer} onPress={() => setPaused((p) => !p)}>
          <Pressable style={styles.tapLeft} onPress={(e: any) => { e.stopPropagation(); videoRefs.current[index]?.setPositionAsync(0); }} />
          <View style={styles.centerTap}>
            {paused && <Text style={styles.playIcon}>▶</Text>}
          </View>
          <Pressable style={styles.tapRight} onPress={(e: any) => { e.stopPropagation(); }} />
        </Pressable>

        {/* TOP BAR - No Loopa / No Creator up */}
        <View style={[styles.topRow, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.topBtn}>
            <MaterialCommunityIcons name="chevron-left" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.topRight}>
            {isOwner && (
              <>
                <TouchableOpacity onPress={editCurrentVideo} style={styles.topBtn}>
                  <MaterialCommunityIcons name="pencil" size={18} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity onPress={deleteCurrentVideo} style={[styles.topBtn, styles.deleteBtn]} disabled={deleting}>
                  {deleting ? <ActivityIndicator color="#FFFFFF" size="small" /> : <MaterialCommunityIcons name="trash-can" size={19} color="#FFFFFF" />}
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {/* BOTTOM - Description + Edit + Delete hint */}
        <View style={styles.bottomWrap}>
          <Text style={styles.desc} numberOfLines={3}>{item.description || item.caption || ""}</Text>
          <Text style={styles.hash}>{Array.isArray(item.hashtags) ? item.hashtags.join(" ") : item.hashtags || ""}</Text>
          {isOwner && (
            <View style={styles.ownerRow}>
              <TouchableOpacity onPress={editCurrentVideo} style={styles.editPill}>
                <MaterialCommunityIcons name="pencil" size={14} color="#000000" />
                <Text style={styles.editPillText}>Tap to Edit Video</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={deleteCurrentVideo} style={styles.deletePill} disabled={deleting}>
                <Text style={styles.deletePillText}>{deleting ? "Deleting..." : "Delete"}</Text>
              </TouchableOpacity>
            </View>
          )}
          <TouchableOpacity onPress={() => setMuted((m) => !m)} style={styles.soundBar}>
            <MaterialCommunityIcons name={muted ? "volume-off" : "volume-high"} size={16} color="#FFFFFF" />
            <Text style={styles.soundText}>{muted ? "Muted" : "Sound On"} • Tap video to pause</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.center}><BouncingDots /></View>
      </SafeAreaView>
    );
  }

  if (videos.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>No videos</Text>
          <Text style={styles.emptySub}>Post from Create - it shows in Profile.</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}><Text style={styles.backBtnText}>Back to Profile</Text></TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatRef}
        data={videos}
        keyExtractor={(v: any, i: number) => String(v.id || i)}
        renderItem={renderItem}
        pagingEnabled
        vertical
        showsVerticalScrollIndicator={false}
        initialScrollIndex={startIndex}
        getItemLayout={(_, i) => ({ length: SCREEN_H, offset: SCREEN_H * i, index: i })}
        onViewableItemsChanged={onViewableChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 70 }}
        onScrollToIndexFailed={(info: any) => { setTimeout(() => { flatRef.current?.scrollToIndex({ index: info.index, animated: false }); }, 200); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  dotsRow: { flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#FFFFFF" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20, gap: 10 },
  emptyTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  emptySub: { color: "rgba(255,255,255,0.65)", fontSize: 13, textAlign: "center" },
  backBtn: { backgroundColor: "#FFFFFF", paddingHorizontal: 20, paddingVertical: 11, borderRadius: 999, marginTop: 10 },
  backBtnText: { color: "#000000", fontWeight: "800" },
  page: { width: SCREEN_W, height: SCREEN_H, backgroundColor: "#000000" },
  video: { width: "100%", height: "100%" },
  tapLayer: { ...StyleSheet.absoluteFill, flexDirection: "row" },
  tapLeft: { width: "30%", height: "100%" },
  tapRight: { width: "30%", height: "100%" },
  centerTap: { flex: 1, alignItems: "center", justifyContent: "center" },
  playIcon: { color: "#FFFFFF", fontSize: 56, opacity: 0.9 },
  topRow: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14 },
  topBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center" },
  topRight: { flexDirection: "row", gap: 8 },
  deleteBtn: { backgroundColor: "rgba(255,0,0,0.55)", borderColor: "rgba(255,255,255,0.50)" },
  bottomWrap: { position: "absolute", left: 14, right: 14, bottom: 34, gap: 6 },
  desc: { color: "#FFFFFF", fontSize: 14, lineHeight: 19, fontWeight: "600" },
  hash: { color: "rgba(255,255,255,0.75)", fontSize: 12 },
  ownerRow: { flexDirection: "row", gap: 8, marginTop: 8 },
  editPill: { flexDirection: "row", gap: 6, backgroundColor: "#FFFFFF", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, alignItems: "center" },
  editPillText: { color: "#000000", fontSize: 13, fontWeight: "800" },
  deletePill: { backgroundColor: "rgba(255,0,0,0.65)", borderWidth: 1, borderColor: "rgba(255,255,255,0.40)", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, alignItems: "center" },
  deletePillText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  soundBar: { flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, alignSelf: "flex-start", marginTop: 6 },
  soundText: { color: "#FFFFFF", fontSize: 11 },
});