import React, { useEffect, useState } from "react";
import { Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import { uploadVideoToServer, uploadThumbnailToServer } from "../../../lib/upload";
import { useLanguage } from "../../../lib/language";

const MAX_IMAGES = 10;

function parseHashtags(value: string): string[] {
  const matches = value.match(/#[a-zA-Z0-9_]+/g) ?? [];
  return matches.map((t) => t.slice(1).toLowerCase()).filter((t, i, l) => l.indexOf(t) === i).slice(0, 10);
}
function famiTagsFromText(text: string): string[] {
  const words = text.toLowerCase().replace(/#[a-zA-Z0-9_]+/g, "").split(/[^a-z0-9]+/).filter((w) => w.length >= 3).filter((w, i, l) => l.indexOf(w) === i).slice(0, 5);
  if (!words.includes("loopa")) words.push("loopa");
  return words.slice(0, 6);
}
function isVideoUri(uri: string) {
  return uri.toLowerCase().endsWith(".mp4") || uri.toLowerCase().includes("video") || uri.toLowerCase().includes(".mov");
}

const FILTERS = ["None", "Bright", "Warm", "Cool", "B&W"];
const EFFECTS = ["None", "Sparkle", "Vintage", "Blur"];
const MUSICS = ["None", "Track 1", "Track 2", "Track 3"];

export default function CreatePost() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ media?: string; videoUri?: string }>();
  const { t } = useLanguage();

  const [media, setMedia] = useState<string[]>([]);
  const [desc, setDesc] = useState("");
  const [tagged, setTagged] = useState("");
  const [posting, setPosting] = useState(false);
  const [toast, setToast] = useState("");

  // EDITOR
  const [showEditor, setShowEditor] = useState(false);
  const [filter, setFilter] = useState("None");
  const [effect, setEffect] = useState("None");
  const [music, setMusic] = useState("None");
  const [overlayText, setOverlayText] = useState("");
  const [panel, setPanel] = useState<null | "filters" | "effect" | "music" | "text">(null);

  const videoUri = media.find((m) => isVideoUri(m)) ?? null;
  const postPlayer = useVideoPlayer(videoUri ?? "", (p) => { p.loop = true; p.muted = true; });

  useEffect(() => {
    if (params.media && typeof params.media === "string") {
      try {
        const arr = JSON.parse(params.media);
        if (Array.isArray(arr)) setMedia(arr.slice(0, MAX_IMAGES));
      } catch {}
    }
    if (params.videoUri && typeof params.videoUri === "string") {
      setMedia((prev) => (prev.includes(params.videoUri as string) ? prev : [params.videoUri as string, ...prev].slice(0, MAX_IMAGES)));
    }
  }, [params.media, params.videoUri]);

  useEffect(() => {
    if (videoUri) { try { postPlayer.play(); } catch {} }
    else { try { postPlayer.pause(); } catch {} }
  }, [videoUri, postPlayer]);

  const hashtags = parseHashtags(desc);
  const famiTags = famiTagsFromText(desc);
  function addFamiTag(tag: string) {
    if (desc.includes(`#${tag}`)) return;
    setDesc((prev) => (prev.trim() === "" ? `#${tag}` : `${prev.trim()} #${tag}`));
  }

  function goHome() { router.push("/(tabs)"); }

  async function onPost() {
    if (media.length === 0) { Alert.alert(t("selectVideoFirst"), t("pickVideoMsg")); return; }
    setPosting(true); setToast(t("uploading"));
    try {
      const uploaded: string[] = [];
      for (const m of media) {
        if (isVideoUri(m)) uploaded.push(await uploadVideoToServer(m));
        else uploaded.push(await uploadThumbnailToServer(m));
      }
      console.log("Saved:", uploaded, { desc, tagged, filter, effect, music, overlayText });
      setToast(t("uploaded")); setPosting(false);
      setTimeout(() => { setToast(""); goHome(); }, 5000);
    } catch (e: any) {
      setToast(""); setPosting(false);
      Alert.alert(t("uploadFailed"), e?.message || t("uploadFailedMsg"));
    }
  }

  function filterOverlayStyle() {
    if (filter === "Warm") return { backgroundColor: "rgba(255,150,0,0.18)" };
    if (filter === "Cool") return { backgroundColor: "rgba(0,150,255,0.18)" };
    if (filter === "Bright") return { backgroundColor: "rgba(255,255,255,0.12)" };
    if (filter === "B&W") return { backgroundColor: "rgba(0,0,0,0.30)" };
    return { backgroundColor: "transparent" };
  }

  // ============ EDITOR SCREEN ============
  if (showEditor) {
    return (
      <SafeAreaView style={[styles.editorContainer, { paddingTop: insets.top }]} edges={["top"]}>
        {/* VIDEO FULL */}
        <View style={styles.editorVideoWrap}>
          {videoUri ? (
            <VideoView player={postPlayer} style={styles.editorVideo} contentFit="cover" nativeControls={false} />
          ) : media[0] ? (
            <Image source={{ uri: media[0] }} style={styles.editorVideo} resizeMode="cover" />
          ) : (
            <View style={[styles.editorVideo, styles.editorEmpty]}><Text style={styles.editorEmptyText}>{t("noVideo")}</Text></View>
          )}
          <View style={[styles.filterOverlay, filterOverlayStyle()]} pointerEvents="none" />
          {effect === "Sparkle" && <Text style={styles.sparkle}>✨ ✨ ✨</Text>}
          {effect === "Vintage" && <View style={styles.vintageOverlay} pointerEvents="none" />}
          {!!overlayText && <Text style={styles.overlayText}>{overlayText}</Text>}
          {music !== "None" && <Text style={styles.musicBadge}>♫ {music}</Text>}

          {/* TOP ROW: Done left, Tools right up */}
          <View style={styles.editorTop}>
            <TouchableOpacity onPress={() => { setPanel(null); setShowEditor(false); }} style={styles.doneBtn}>
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
            <View style={styles.toolsCol}>
              <TouchableOpacity onPress={() => setPanel(panel === "filters" ? null : "filters")} style={[styles.toolBtn, panel === "filters" && styles.toolBtnActive]}>
                <MaterialCommunityIcons name="tune" size={20} color={panel === "filters" ? "#000000" : "#FFFFFF"} />
                <Text style={[styles.toolText, panel === "filters" && styles.toolTextActive]}>Filters</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setPanel(panel === "effect" ? null : "effect")} style={[styles.toolBtn, panel === "effect" && styles.toolBtnActive]}>
                <MaterialCommunityIcons name="sparkles" size={20} color={panel === "effect" ? "#000000" : "#FFFFFF"} />
                <Text style={[styles.toolText, panel === "effect" && styles.toolTextActive]}>Effect</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setPanel(panel === "music" ? null : "music")} style={[styles.toolBtn, panel === "music" && styles.toolBtnActive]}>
                <MaterialCommunityIcons name="music" size={20} color={panel === "music" ? "#000000" : "#FFFFFF"} />
                <Text style={[styles.toolText, panel === "music" && styles.toolTextActive]}>Music</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setPanel(panel === "text" ? null : "text")} style={[styles.toolBtn, panel === "text" && styles.toolBtnActive]}>
                <MaterialCommunityIcons name="format-text" size={20} color={panel === "text" ? "#000000" : "#FFFFFF"} />
                <Text style={[styles.toolText, panel === "text" && styles.toolTextActive]}>Text</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* PANEL */}
          {panel === "filters" && (
            <View style={styles.panel}>
              {FILTERS.map((f) => (
                <TouchableOpacity key={f} onPress={() => setFilter(f)} style={[styles.optionChip, filter === f && styles.optionChipActive]}>
                  <Text style={[styles.optionText, filter === f && styles.optionTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {panel === "effect" && (
            <View style={styles.panel}>
              {EFFECTS.map((e) => (
                <TouchableOpacity key={e} onPress={() => setEffect(e)} style={[styles.optionChip, effect === e && styles.optionChipActive]}>
                  <Text style={[styles.optionText, effect === e && styles.optionTextActive]}>{e}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {panel === "music" && (
            <View style={styles.panel}>
              {MUSICS.map((m) => (
                <TouchableOpacity key={m} onPress={() => setMusic(m)} style={[styles.optionChip, music === m && styles.optionChipActive]}>
                  <Text style={[styles.optionText, music === m && styles.optionTextActive]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {panel === "text" && (
            <View style={styles.panel}>
              <TextInput value={overlayText} onChangeText={setOverlayText} placeholder="Add text on video..." placeholderTextColor="#AAAAAA" style={styles.textInput} />
            </View>
          )}
        </View>
      </SafeAreaView>
    );
  }

  // ============ UPLOAD SCREEN ============
  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]} edges={["top", "bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={goHome}><Text style={styles.back}>{t("back")}</Text></TouchableOpacity>
          <Text style={styles.title}>{t("create")}</Text>
          <TouchableOpacity onPress={goHome}><Text style={styles.next}>{t("cancel")}</Text></TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.pickBtn} onPress={() => router.push({ pathname: "/create/media-picker", params: { type: "Photos" } })}>
          <MaterialCommunityIcons name="image" size={20} color="#000000" />
          <Text style={styles.pickBtnText}>{media.length > 0 ? `${t("changeVideo")} (${media.length}/${MAX_IMAGES})` : t("pickVideo")}</Text>
        </TouchableOpacity>

        {/* ARRANGED: LEFT = preview, RIGHT = description */}
        <View style={styles.topRow}>
          {/* LEFT PREVIEW — tap to edit */}
          <View style={styles.leftCol}>
            <TouchableOpacity onPress={() => setShowEditor(true)} activeOpacity={0.9} style={styles.previewBox}>
              {videoUri ? (
                <VideoView player={postPlayer} style={styles.previewVideo} contentFit="cover" nativeControls={false} />
              ) : media[0] ? (
                <Image source={{ uri: media[0] }} style={styles.previewVideo} resizeMode="cover" />
              ) : (
                <View style={styles.previewEmpty}><Text style={styles.previewEmptyText}>{t("noVideo")}</Text></View>
              )}
              <View style={[styles.filterOverlay, filterOverlayStyle()]} pointerEvents="none" />
              {!!overlayText && <Text style={styles.previewOverlayText}>{overlayText}</Text>}
              <View style={styles.tapEditBadge}><Text style={styles.tapEditText}>Tap to edit</Text></View>
            </TouchableOpacity>
            <Text style={styles.previewLabel}>{t("preview")} • {media.length}/{MAX_IMAGES}</Text>
            <Text style={styles.appliedText}>{filter !== "None" ? `Filter: ${filter}  ` : ""}{effect !== "None" ? `Effect: ${effect}  ` : ""}{music !== "None" ? `Music: ${music}` : ""}</Text>
            {media.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbs}>
                {media.map((m) => (
                  <Image key={m} source={{ uri: m }} style={styles.thumb} />
                ))}
              </ScrollView>
            )}
          </View>

          {/* RIGHT DESCRIPTION */}
          <View style={styles.rightCol}>
            <Text style={styles.label}>{t("description")}</Text>
            <TextInput value={desc} onChangeText={setDesc} placeholder={`${t("description")} + #hashtags`} placeholderTextColor="#AAAAAA" style={styles.input} multiline />
            {hashtags.length > 0 && <Text style={styles.joinedHashtags}>{hashtags.map((h) => `#${h}`).join(" ")}</Text>}

            <Text style={styles.label}>Fami {t("suggests")}</Text>
            <View style={styles.famiRow}>
              {famiTags.map((tag) => (
                <TouchableOpacity key={tag} onPress={() => addFamiTag(tag)} style={styles.famiChip}>
                  <Text style={styles.famiChipText}>#{tag} +</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>{t("tagSomeone")}</Text>
            <TextInput value={tagged} onChangeText={setTagged} placeholder="@username" placeholderTextColor="#AAAAAA" style={styles.input} />
          </View>
        </View>
      </ScrollView>

      {/* BIG BUTTON UNDER */}
      <View style={styles.bottom}>
        <TouchableOpacity style={[styles.postBtn, posting && styles.postBtnDisabled]} onPress={onPost} disabled={posting}>
          <Text style={styles.postBtnText}>{posting ? t("uploading") : t("postBtn")}</Text>
        </TouchableOpacity>
      </View>

      {toast !== "" && (<View style={styles.toast}><Text style={styles.toastText}>{toast}</Text></View>)}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  content: { paddingHorizontal: 18, paddingBottom: 120 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 10, paddingBottom: 16 },
  back: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  title: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  next: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  pickBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 12, marginBottom: 16 },
  pickBtnText: { color: "#000000", fontSize: 14, fontWeight: "800" },
  topRow: { flexDirection: "row", gap: 14, alignItems: "flex-start" },
  leftCol: { width: 150, alignItems: "center" },
  rightCol: { flex: 1 },
  label: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", marginTop: 12, marginBottom: 8 },
  input: { backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: "#FFFFFF", fontSize: 14, marginBottom: 10, minHeight: 56 },
  joinedHashtags: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", marginTop: 4 },
  famiRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  famiChip: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  famiChipText: { color: "#000000", fontSize: 12, fontWeight: "800" },
  previewBox: { width: 150, height: 220, borderRadius: 16, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", position: "relative" },
  previewVideo: { width: "100%", height: "100%" },
  previewEmpty: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
  previewEmptyText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800", textAlign: "center" },
  previewLabel: { color: "#AAAAAA", fontSize: 10, marginTop: 6, textAlign: "center" },
  appliedText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700", marginTop: 4, textAlign: "center" },
  thumbs: { flexDirection: "row", marginTop: 8, maxWidth: 150 },
  thumb: { width: 32, height: 32, borderRadius: 8, marginRight: 4 },
  tapEditBadge: { position: "absolute", bottom: 8, left: 0, right: 0, alignItems: "center" },
  tapEditText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800", backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: "hidden" },
  previewOverlayText: { position: "absolute", top: "45%", left: 0, right: 0, textAlign: "center", color: "#FFFFFF", fontSize: 16, fontWeight: "900", textShadowColor: "#000000", textShadowRadius: 4 },
  bottom: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 18, paddingBottom: 28, backgroundColor: "#000000", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  postBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 18, alignItems: "center" },
  postBtnDisabled: { opacity: 0.6 },
  postBtnText: { color: "#000000", fontSize: 17, fontWeight: "900" },
  toast: { position: "absolute", bottom: 110, left: 20, right: 20, backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 12, alignItems: "center" },
  toastText: { color: "#000000", fontSize: 14, fontWeight: "800" },
  // EDITOR
  editorContainer: { flex: 1, backgroundColor: "#000000" },
  editorVideoWrap: { flex: 1, position: "relative", backgroundColor: "#000000" },
  editorVideo: { width: "100%", height: "100%" },
  editorEmpty: { alignItems: "center", justifyContent: "center" },
  editorEmptyText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  filterOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  vintageOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(150,100,0,0.12)" },
  sparkle: { position: "absolute", top: 90, left: 0, right: 0, textAlign: "center", fontSize: 28 },
  overlayText: { position: "absolute", top: "45%", left: 0, right: 0, textAlign: "center", color: "#FFFFFF", fontSize: 26, fontWeight: "900", textShadowColor: "#000000", textShadowRadius: 6 },
  musicBadge: { position: "absolute", bottom: 120, left: 0, right: 0, textAlign: "center", color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  editorTop: { position: "absolute", top: 12, left: 12, right: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  doneBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10 },
  doneBtnText: { color: "#000000", fontSize: 15, fontWeight: "900" },
  toolsCol: { gap: 10, alignItems: "center" },
  toolBtn: { width: 62, height: 62, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.55)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center" },
  toolBtnActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  toolText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800", marginTop: 2 },
  toolTextActive: { color: "#000000" },
  panel: { position: "absolute", bottom: 30, left: 16, right: 16, flexDirection: "row", flexWrap: "wrap", gap: 8, backgroundColor: "rgba(0,0,0,0.65)", borderRadius: 18, padding: 12, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  optionChip: { backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  optionChipActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  optionText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  optionTextActive: { color: "#000000" },
  textInput: { flex: 1, color: "#FFFFFF", fontSize: 15, paddingVertical: 8, minWidth: "100%" },
});