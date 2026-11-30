import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Video } from "expo-av";

const FILTERS = ["Normal", "Black & White", "Warm", "Cool"];
const MUSICS = ["No music", "Loopa Sound 1", "Loopa Sound 2"];
const EFFECTS = ["None", "Sparkle", "Blur", "Zoom"];

export default function CreateTab() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // STEP 1 — Real video selector, no mock gallery
  const [videoUri, setVideoUri] = useState<string | null>(null);

  // STEP 2 — 3 things before uploading: Filter / Music / Text + Effect
  const [filter, setFilter] = useState("Normal");
  const [music, setMusic] = useState("No music");
  const [overlayText, setOverlayText] = useState("");
  const [effect, setEffect] = useState("None");

  // STEP 3 — Description / Hashtag / Tag / Post
  const [desc, setDesc] = useState("");
  const [hashtag, setHashtag] = useState("");
  const [tagged, setTagged] = useState("");
  const [posting, setPosting] = useState(false);

  async function pickVideo() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: true,
      quality: 1,
    });
    if (!result.canceled) {
      setVideoUri(result.assets[0].uri);
    }
  }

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

  function onPost() {
    if (!videoUri) {
      Alert.alert("Select video first", "Pick a video before you post.");
      return;
    }
    setPosting(true);
    // TODO: upload videoUri + filter + music + overlayText + effect + desc + hashtag to backend / R2 here.
    setTimeout(() => {
      setPosting(false);
      Alert.alert("Posted", `Video posted with Filter: ${filter}, Music: ${music}, Effect: ${effect}`);
      router.push("/(tabs)");
    }, 800);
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

        {/* STEP 1 — VIDEO SELECTOR FIRST */}
        {!videoUri ? (
          <View style={styles.selectWrap}>
            <Text style={styles.stepTitle}>1. Select video first</Text>
            <TouchableOpacity style={styles.selectBtn} activeOpacity={0.8} onPress={pickVideo}>
              <MaterialCommunityIcons name="video-plus-outline" size={28} color="#000000" />
              <Text style={styles.selectBtnText}>Select Video</Text>
            </TouchableOpacity>
            <Text style={styles.selectHint}>Pick a real video from your phone. No fake videos.</Text>
          </View>
        ) : (
          <>
            {/* Real Preview */}
            <View style={styles.preview}>
              <Video source={{ uri: videoUri }} style={styles.video} shouldPlay isLooping useNativeControls resizeMode="cover" />
              <View style={[styles.filterOverlay, { backgroundColor: filterOverlayColor() }]} pointerEvents="none" />
              {overlayText !== "" && <Text style={styles.overlayText}>{overlayText}</Text>}
              <View style={styles.previewInfo}>
                <Text style={styles.previewInfoText}>{filter} • {music} • {effect}</Text>
              </View>
              <TouchableOpacity style={styles.changeBtn} onPress={pickVideo}>
                <Text style={styles.changeBtnText}>Change Video</Text>
              </TouchableOpacity>
            </View>

            {/* STEP 2 — 3 THINGS BEFORE UPLOADING */}
            <Text style={styles.sectionTitle}>2. Add before uploading</Text>

            <View style={styles.toolsRow}>
              <TouchableOpacity style={[styles.toolChip, styles.toolChipActive]} onPress={nextFilter}>
                <Text style={[styles.toolText, styles.toolTextActive]}>Filter: {filter}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.toolChip, styles.toolChipActive]} onPress={nextMusic}>
                <Text style={[styles.toolText, styles.toolTextActive]}>Music: {music}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.toolChip, styles.toolChipActive]} onPress={nextEffect}>
                <Text style={[styles.toolText, styles.toolTextActive]}>Effect: {effect}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Text on video</Text>
            <TextInput value={overlayText} onChangeText={setOverlayText} placeholder="Add text on video..." placeholderTextColor="#AAAAAA" style={styles.input} />

            <TouchableOpacity style={styles.famiBtn} activeOpacity={0.8} onPress={() => setDesc(desc || "My new Loop on Loopa")}>
              <MaterialCommunityIcons name="sparkles" size={18} color="#000000" />
              <Text style={styles.famiBtnText}>Edit with Fami</Text>
            </TouchableOpacity>

            {/* STEP 3 — DESCRIPTION + POST */}
            <Text style={styles.sectionTitle}>3. Description and hashtag</Text>
            <TextInput value={desc} onChangeText={setDesc} placeholder="Description — Tap to preview" placeholderTextColor="#AAAAAA" style={styles.input} />
            <TextInput value={hashtag} onChangeText={setHashtag} placeholder="#hashtag" placeholderTextColor="#AAAAAA" style={styles.input} />

            <Text style={styles.label}>Tag someone</Text>
            <TextInput value={tagged} onChangeText={setTagged} placeholder="@username" placeholderTextColor="#AAAAAA" style={styles.input} />

            <TouchableOpacity style={styles.famiCard} activeOpacity={0.8} onPress={() => setDesc("My new Loop on Loopa" + (hashtag ? " " + hashtag : ""))}>
              <MaterialCommunityIcons name="sparkles" size={18} color="#FFFFFF" />
              <Text style={styles.famiCardText}>Fami auto caption</Text>
            </TouchableOpacity>

            <Text style={styles.hashtagList}>Hashtag: {hashtag || "#loopa"}</Text>

            <TouchableOpacity style={styles.postBtn} activeOpacity={0.8} onPress={onPost} disabled={posting}>
              <Text style={styles.postBtnText}>{posting ? "Posting..." : "Post"}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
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
  selectWrap: { alignItems: "center", marginTop: 30 },
  stepTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "900", marginBottom: 16 },
  selectBtn: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 24, paddingVertical: 16 },
  selectBtnText: { color: "#000000", fontSize: 15, fontWeight: "900" },
  selectHint: { color: "#AAAAAA", fontSize: 12, marginTop: 12, textAlign: "center" },
  preview: { height: 320, borderRadius: 22, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  video: { width: "100%", height: "100%" },
  filterOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  overlayText: { position: "absolute", top: 40, left: 0, right: 0, textAlign: "center", color: "#FFFFFF", fontSize: 22, fontWeight: "900", textShadowColor: "#000000", textShadowRadius: 8 },
  previewInfo: { position: "absolute", bottom: 10, left: 10, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  previewInfoText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  changeBtn: { position: "absolute", top: 10, right: 10, backgroundColor: "#FFFFFF", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  changeBtnText: { color: "#000000", fontSize: 12, fontWeight: "800" },
  famiBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 12, marginTop: 14 },
  famiBtnText: { color: "#000000", fontSize: 14, fontWeight: "800" },
  toolsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  toolChip: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  toolChipActive: { backgroundColor: "#FFFFFF" },
  toolText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  toolTextActive: { color: "#000000" },
  sectionTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "800", marginTop: 18, marginBottom: 10 },
  label: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", marginTop: 12, marginBottom: 8 },
  input: { backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: "#FFFFFF", fontSize: 14, marginBottom: 10 },
  famiCard: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", marginTop: 10 },
  famiCardText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  hashtagList: { color: "#AAAAAA", fontSize: 12, marginTop: 12 },
  postBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 14, alignItems: "center", marginTop: 16 },
  postBtnText: { color: "#000000", fontSize: 15, fontWeight: "900" },
});