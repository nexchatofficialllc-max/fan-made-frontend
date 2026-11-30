import React, { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as MediaLibrary from "expo-media-library";
import { Video } from "expo-av";
import { uploadVideoToServer } from "../../lib/upload";

const FILTERS = ["Normal", "Black & White", "Warm", "Cool"];
const MUSICS = ["No music", "Loopa Sound 1", "Loopa Sound 2"];
const EFFECTS = ["None", "Sparkle", "Blur", "Zoom"];

export default function CreateTab() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [gallery, setGallery] = useState<MediaLibrary.Asset[]>([]);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [videoName, setVideoName] = useState("");

  const [filter, setFilter] = useState("Normal");
  const [music, setMusic] = useState("No music");
  const [overlayText, setOverlayText] = useState("");
  const [effect, setEffect] = useState("None");

  const [desc, setDesc] = useState("");
  const [hashtag, setHashtag] = useState("");
  const [tagged, setTagged] = useState("");
  const [posting, setPosting] = useState(false);
  const [toast, setToast] = useState("");

  async function loadLoopaGallery() {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    setHasPermission(status === "granted");
    if (status === "granted") {
      const res = await MediaLibrary.getAssetsAsync({
        mediaType: "video",
        first: 60,
        sortBy: ["creationTime"],
      });
      setGallery(res.assets);
    }
  }

  useEffect(() => {
    loadLoopaGallery();
  }, []);

  function nextFilter() {
    const i = FILTERS.indexOf(filter);
    setFilter(FILTERS[(i + 1) % FILTERS.length]);
  }
  function nextMusic() {
    const i = MUSICS.indexOf(music);
    setMusic(MUSICS[(i + 1) % MUSICS.length]);
  }
  function nextEffect() {
    const i = EFFECTS.indexOf(effect);
    setEffect(EFFECTS[(i + 1) % EFFECTS.length]);
  }

  function filterOverlayColor() {
    if (filter === "Black & White") return "rgba(255,255,255,0.15)";
    if (filter === "Warm") return "rgba(255,200,100,0.15)";
    if (filter === "Cool") return "rgba(100,200,255,0.15)";
    return "transparent";
  }

  async function onPost() {
    if (!videoUri) {
      Alert.alert("Select video first", "Pick a video from Loopa Gallery.");
      return;
    }
    setPosting(true);
    setToast("Uploading...");
    try {
      const savedFileName = await uploadVideoToServer(videoUri);
      console.log("Saved:", savedFileName, { filter, music, effect, desc, hashtag, tagged });

      // Show Uploaded for 5 seconds, then go home
      setToast("Uploaded");
      setPosting(false);
      setTimeout(() => {
        setToast("");
        router.push("/(tabs)");
      }, 5000);
    } catch (e: any) {
      setToast("");
      setPosting(false);
      Alert.alert("Upload failed", "Could not upload. Check your internet and try again.");
    }
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]} edges={["top", "bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Upload</Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)")}>
            <Text style={styles.next}>Cancel</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.stepTitle}>1. Loopa Gallery — pick video</Text>

        {hasPermission === false ? (
          <View style={styles.permissionWrap}>
            <Text style={styles.permissionText}>Loopa needs access to show your videos in Loopa Gallery.</Text>
            <TouchableOpacity style={styles.allowBtn} onPress={loadLoopaGallery}>
              <Text style={styles.allowBtnText}>Allow</Text>
            </TouchableOpacity>
          </View>
        ) : gallery.length === 0 ? (
          <View style={styles.emptyGallery}>
            <MaterialCommunityIcons name="video-off-outline" size={30} color="#AAAAAA" />
            <Text style={styles.emptyText}>No videos in Loopa Gallery yet</Text>
            <TouchableOpacity style={styles.refreshBtn} onPress={loadLoopaGallery}>
              <Text style={styles.refreshText}>Refresh Gallery</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.gallery}>
            {gallery.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.galleryItem, videoUri === item.uri && styles.galleryItemActive]}
                onPress={() => {
                  setVideoUri(item.uri);
                  setVideoName(item.filename);
                }}
              >
                <MaterialCommunityIcons name="play" size={22} color={videoUri === item.uri ? "#000000" : "#FFFFFF"} />
                <Text style={[styles.galleryText, videoUri === item.uri && styles.galleryTextActive]} numberOfLines={1}>
                  {item.filename}
                </Text>
                <Text style={[styles.galleryDur, videoUri === item.uri && styles.galleryTextActive]}>
                  {Math.round(item.duration)}s
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {videoUri && (
          <>
            <View style={styles.preview}>
              <Video source={{ uri: videoUri }} style={styles.video} shouldPlay isLooping useNativeControls resizeMode="cover" />
              <View style={[styles.filterOverlay, { backgroundColor: filterOverlayColor() }]} pointerEvents="none" />
              {overlayText !== "" && <Text style={styles.overlayText}>{overlayText}</Text>}
              <View style={styles.previewInfo}>
                <Text style={styles.previewInfoText}>{filter} • {music} • {effect}</Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>2. Add before uploading</Text>
            <View style={styles.toolsRow}>
              <TouchableOpacity style={styles.toolChipActive} onPress={nextFilter}>
                <Text style={styles.toolTextActive}>Filter: {filter}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.toolChipActive} onPress={nextMusic}>
                <Text style={styles.toolTextActive}>Music: {music}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.toolChipActive} onPress={nextEffect}>
                <Text style={styles.toolTextActive}>Effect: {effect}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Text on video</Text>
            <TextInput value={overlayText} onChangeText={setOverlayText} placeholder="Add text on video..." placeholderTextColor="#AAAAAA" style={styles.input} />

            <TouchableOpacity style={styles.famiBtn} onPress={() => setDesc(desc || "My new Loop on Loopa")}>
              <MaterialCommunityIcons name="sparkles" size={18} color="#000000" />
              <Text style={styles.famiBtnText}>Edit with Fami</Text>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>3. Description and hashtag</Text>
            <TextInput value={desc} onChangeText={setDesc} placeholder="Description" placeholderTextColor="#AAAAAA" style={styles.input} />
            <TextInput value={hashtag} onChangeText={setHashtag} placeholder="#hashtag" placeholderTextColor="#AAAAAA" style={styles.input} />
            <Text style={styles.label}>Tag someone</Text>
            <TextInput value={tagged} onChangeText={setTagged} placeholder="@username" placeholderTextColor="#AAAAAA" style={styles.input} />

            <TouchableOpacity style={styles.famiCard} onPress={() => setDesc("My new Loop on Loopa" + (hashtag ? " " + hashtag : ""))}>
              <MaterialCommunityIcons name="sparkles" size={18} color="#FFFFFF" />
              <Text style={styles.famiCardText}>Fami auto caption</Text>
            </TouchableOpacity>

            <Text style={styles.hashtagList}>Hashtag: {hashtag || "#loopa"}</Text>

            <TouchableOpacity style={styles.postBtn} onPress={onPost} disabled={posting}>
              <Text style={styles.postBtnText}>{posting ? "Uploading..." : "Post"}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {toast !== "" && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  content: { paddingHorizontal: 18, paddingBottom: 40 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 10, paddingBottom: 16 },
  back: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  title: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  next: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  stepTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "900", marginBottom: 12 },
  gallery: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  galleryItem: { width: "31%", height: 92, borderRadius: 14, alignItems: "center", justifyContent: "center", padding: 6, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  galleryItemActive: { backgroundColor: "#FFFFFF" },
  galleryText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700", textAlign: "center", marginTop: 4 },
  galleryTextActive: { color: "#000000" },
  galleryDur: { color: "#AAAAAA", fontSize: 10, marginTop: 2 },
  permissionWrap: { alignItems: "center", padding: 20, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)" },
  permissionText: { color: "#FFFFFF", fontSize: 13, textAlign: "center" },
  allowBtn: { backgroundColor: "#FFFFFF", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999, marginTop: 12 },
  allowBtnText: { color: "#000000", fontSize: 13, fontWeight: "900" },
  emptyGallery: { alignItems: "center", padding: 20, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)" },
  emptyText: { color: "#AAAAAA", fontSize: 12, marginTop: 8 },
  refreshBtn: { backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, marginTop: 12 },
  refreshText: { color: "#000000", fontSize: 12, fontWeight: "800" },
  preview: { height: 320, borderRadius: 22, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", marginTop: 16 },
  video: { width: "100%", height: "100%" },
  filterOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  overlayText: { position: "absolute", top: 40, left: 0, right: 0, textAlign: "center", color: "#FFFFFF", fontSize: 22, fontWeight: "900", textShadowColor: "#000000", textShadowRadius: 8 },
  previewInfo: { position: "absolute", bottom: 10, left: 10, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  previewInfoText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  famiBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 12, marginTop: 14 },
  famiBtnText: { color: "#000000", fontSize: 14, fontWeight: "800" },
  toolsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  toolChipActive: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 999, backgroundColor: "#FFFFFF" },
  toolTextActive: { color: "#000000", fontSize: 12, fontWeight: "700" },
  sectionTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "800", marginTop: 18, marginBottom: 10 },
  label: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", marginTop: 12, marginBottom: 8 },
  input: { backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: "#FFFFFF", fontSize: 14, marginBottom: 10 },
  famiCard: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", marginTop: 10 },
  famiCardText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  hashtagList: { color: "#AAAAAA", fontSize: 12, marginTop: 12 },
  postBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 14, alignItems: "center", marginTop: 16 },
  postBtnText: { color: "#000000", fontSize: 15, fontWeight: "900" },
  toast: { position: "absolute", bottom: 30, left: 20, right: 20, backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 12, alignItems: "center" },
  toastText: { color: "#000000", fontSize: 14, fontWeight: "800" },
});