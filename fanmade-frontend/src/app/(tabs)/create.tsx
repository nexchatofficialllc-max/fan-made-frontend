import React, { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Video } from "expo-av";
import { uploadVideoToServer } from "../../lib/upload";

const FILTERS = ["Normal", "Black & White", "Warm", "Cool"];
const MUSICS = ["No music", "Loopa Sound 1", "Loopa Sound 2"];
const EFFECTS = ["None", "Sparkle", "Blur", "Zoom"];

function parseHashtags(value: string): string[] {
  const matches = value.match(/#[a-zA-Z0-9_]+/g) ?? [];
  return matches.map((t) => t.slice(1).toLowerCase()).filter((t, i, l) => l.indexOf(t) === i).slice(0, 10);
}

function famiTagsFromText(text: string): string[] {
  const words = text.toLowerCase().replace(/#[a-zA-Z0-9_]+/g, "").split(/[^a-z0-9]+/).filter((w) => w.length >= 3).filter((w, i, l) => l.indexOf(w) === i).slice(0, 5);
  if (!words.includes("loopa")) words.push("loopa");
  return words.slice(0, 6);
}

export default function CreateTab() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ videoUri?: string; media?: string }>();

  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [filter, setFilter] = useState("Normal");
  const [music, setMusic] = useState("No music");
  const [overlayText, setOverlayText] = useState("");
  const [effect, setEffect] = useState("None");
  const [desc, setDesc] = useState("");
  const [tagged, setTagged] = useState("");
  const [posting, setPosting] = useState(false);
  const [toast, setToast] = useState("");

  // SYNC - pick comes from Media Picker, not own gallery
  useEffect(() => {
    if (params.videoUri && typeof params.videoUri === "string") setVideoUri(params.videoUri);
    if (params.media && typeof params.media === "string") {
      try {
        const arr = JSON.parse(params.media);
        if (Array.isArray(arr) && arr[0]) setVideoUri(arr[0]);
      } catch {}
    }
  }, [params.videoUri, params.media]);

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

  const hashtags = parseHashtags(desc);
  const famiTags = famiTagsFromText(desc);
  function addFamiTag(tag: string) {
    if (desc.includes(`#${tag}`)) return;
    setDesc((t) => (t.trim() === "" ? `#${tag}` : `${t.trim()} #${tag}`));
  }

  async function onPost() {
    if (!videoUri) {
      Alert.alert("Select video first", "Pick a video from Loopa Gallery.");
      return;
    }
    setPosting(true);
    setToast("Uploading...");
    try {
      const saved = await uploadVideoToServer(videoUri);
      console.log("Saved:", saved, { filter, music, effect, desc, tagged });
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
          <Text style={styles.title}>Create</Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)")}>
            <Text style={styles.next}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {/* PICK FROM THEM - no own gallery anymore */}
        <TouchableOpacity style={styles.pickBtn} onPress={() => router.push({ pathname: "/create/media-picker", params: { type: "Videos" } })}>
          <MaterialCommunityIcons name="play" size={20} color="#000000" />
          <Text style={styles.pickBtnText}>{videoUri ? "Change video from Loopa Gallery" : "Pick video from Loopa Gallery"}</Text>
        </TouchableOpacity>

        {/* TOP - LEFT = description + hashtags, RIGHT = small video preview */}
        <View style={styles.topRow}>
          <View style={styles.leftCol}>
            <Text style={styles.label}>Description</Text>
            <TextInput value={desc} onChangeText={setDesc} placeholder="Description + #hashtags" placeholderTextColor="#AAAAAA" style={styles.input} multiline />
            {hashtags.length > 0 && <Text style={styles.joinedHashtags}>{hashtags.map((h) => `#${h}`).join(" ")}</Text>}

            <Text style={styles.label}>Fami suggests</Text>
            <View style={styles.famiRow}>
              {famiTags.map((tag) => (
                <TouchableOpacity key={tag} onPress={() => addFamiTag(tag)} style={styles.famiChip}>
                  <Text style={styles.famiChipText}>#{tag} +</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Filter / Music / Effect</Text>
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
            <Text style={styles.label}>Tag someone</Text>
            <TextInput value={tagged} onChangeText={setTagged} placeholder="@username" placeholderTextColor="#AAAAAA" style={styles.input} />
          </View>

          <View style={styles.rightCol}>
            {videoUri ? (
              <View style={styles.previewBox}>
                <Video source={{ uri: videoUri }} style={styles.previewVideo} shouldPlay isLooping resizeMode="cover" />
                <View style={[styles.filterOverlay, { backgroundColor: filterOverlayColor() }]} pointerEvents="none" />
                {overlayText !== "" && <Text style={styles.overlayText}>{overlayText}</Text>}
              </View>
            ) : (
              <View style={styles.previewEmpty}>
                <Text style={styles.previewEmptyText}>No video{`\n`}picked yet</Text>
              </View>
            )}
            <Text style={styles.previewLabel}>Preview • {filter} • {music} • {effect}</Text>
          </View>
        </View>
      </ScrollView>

      {/* DOWN - Post button at bottom */}
      <View style={styles.bottom}>
        <TouchableOpacity style={[styles.postBtn, posting && styles.postBtnDisabled]} onPress={onPost} disabled={posting}>
          <Text style={styles.postBtnText}>{posting ? "Uploading..." : "Post"}</Text>
        </TouchableOpacity>
      </View>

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
  content: { paddingHorizontal: 18, paddingBottom: 110 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 10, paddingBottom: 16 },
  back: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  title: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  next: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  pickBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 12, marginBottom: 16 },
  pickBtnText: { color: "#000000", fontSize: 14, fontWeight: "800" },
  topRow: { flexDirection: "row", gap: 12 },
  leftCol: { flex: 1 },
  rightCol: { width: 120, alignItems: "center" },
  label: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", marginTop: 12, marginBottom: 8 },
  input: { backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: "#FFFFFF", fontSize: 14, marginBottom: 10 },
  joinedHashtags: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", marginTop: 4 },
  famiRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  famiChip: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  famiChipText: { color: "#000000", fontSize: 12, fontWeight: "800" },
  toolsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  toolChipActive: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 999, backgroundColor: "#FFFFFF" },
  toolTextActive: { color: "#000000", fontSize: 12, fontWeight: "700" },
  previewBox: { width: 120, height: 170, borderRadius: 14, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  previewVideo: { width: "100%", height: "100%" },
  filterOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  overlayText: { position: "absolute", top: 30, left: 0, right: 0, textAlign: "center", color: "#FFFFFF", fontSize: 16, fontWeight: "900", textShadowColor: "#000000", textShadowRadius: 8 },
  previewEmpty: { width: 120, height: 170, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" },
  previewEmptyText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800", textAlign: "center" },
  previewLabel: { color: "#AAAAAA", fontSize: 10, marginTop: 6, textAlign: "center" },
  bottom: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 18, paddingBottom: 28, backgroundColor: "#000000", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  postBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 15, alignItems: "center" },
  postBtnDisabled: { opacity: 0.6 },
  postBtnText: { color: "#000000", fontSize: 15, fontWeight: "900" },
  toast: { position: "absolute", bottom: 100, left: 20, right: 20, backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 12, alignItems: "center" },
  toastText: { color: "#000000", fontSize: 14, fontWeight: "800" },
});