import React, { useEffect, useState } from "react";
import { Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import { uploadVideoToServer, uploadThumbnailToServer } from "../../../lib/upload";
import { useLanguage } from "../../../lib/language";

const MAX_IMAGES = 10;
const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";

function parseHashtags(value: string): string[] {
  const matches = value.match(/#[a-zA-Z0-9_]+/g) ?? [];
  return matches.map((t) => t.slice(1).toLowerCase()).filter((t, i, l) => l.indexOf(t) === i).slice(0, 10);
}
function famiTagsFromText(text: string): string[] {
  const words = text.toLowerCase().replace(/#[a-zA-Z0-9_]+/g, "").split(/[^a-z0-9]+/).filter((w) => w.length >= 3).filter((w, i, l) => l.indexOf(w) === i).slice(0, 5);
  if (!words.includes("loopa")) words.push("loopa");
  return words.slice(0, 6);
}
function isImageUri(uri: string) {
  const u = uri.toLowerCase().split("?")[0];
  return u.endsWith(".jpg") || u.endsWith(".jpeg") || u.endsWith(".png") || u.endsWith(".webp") || u.endsWith(".heic") || u.endsWith(".gif") || u.includes("image");
}
function isVideoUri(uri: string) { return !!uri && !isImageUri(uri); }

const FILTERS = ["None", "Bright", "Warm", "Cool", "B&W"];
const EFFECTS = ["None", "Sparkle", "Vintage", "Blur"];

type LoopaTrack = { id: string; title: string; artist: string; url: string | null };
const FALLBACK_MUSIC: LoopaTrack[] = [
  { id: "original", title: "Original Sound", artist: "Your video sound", url: null },
  { id: "loopa-vibe", title: "Loopa Sound 1", artist: "Loopa", url: `${WORKER}/music/loopa-vibe` },
  { id: "loopa-chill", title: "Loopa Sound 2", artist: "Loopa", url: `${WORKER}/music/loopa-chill` },
  { id: "loopa-beat", title: "Loopa Beat", artist: "Loopa", url: `${WORKER}/music/loopa-beat` },
  { id: "loopa-anime", title: "Loopa Anime", artist: "Loopa", url: `${WORKER}/music/loopa-anime` },
];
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
  const [showEditor, setShowEditor] = useState(false);
  const [filter, setFilter] = useState("None");
  const [effect, setEffect] = useState("None");
  const [music, setMusic] = useState("Original Sound");
  const [overlayText, setOverlayText] = useState("");
  const [panel, setPanel] = useState<null | "filters" | "effect" | "music" | "text">(null);
  const [loopaMusic, setLoopaMusic] = useState<LoopaTrack[]>(FALLBACK_MUSIC);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${WORKER}/music`);
        const data = await res.json();
        const list = data?.music || data?.tracks || data;
        if (Array.isArray(list) && list.length > 0) {
          setLoopaMusic([
            { id: "original", title: "Original Sound", artist: "Your video sound", url: null },
            ...list.map((m: any, i: number) => ({ id: String(m.id ?? i), title: String(m.title ?? m.name ?? `Loopa Sound ${i + 1}`), artist: String(m.artist ?? "Loopa"), url: String(m.url ?? m.file ?? `${WORKER}/music/${m.id ?? i}`) })),
          ]);
        }
      } catch {}
    })();
  }, []);

  const videoUri = media.find((m) => isVideoUri(m)) ?? null;
  const postPlayer = useVideoPlayer(videoUri ?? "", (p) => { p.loop = true; p.muted = true; });
  const selectedTrack = loopaMusic.find((m) => m.title === music) ?? loopaMusic[0];
  const musicUrl = selectedTrack?.url ?? null;
  const musicPlayer = useVideoPlayer(musicUrl ?? "", (p) => { p.loop = true; p.muted = false; });

  useEffect(() => {
    if (params.media && typeof params.media === "string") {
      try {
        const arr = JSON.parse(params.media);
        if (Array.isArray(arr)) {
          const uris = arr.map((it: any) => typeof it === "string" ? it : it?.uri).filter(Boolean);
          setMedia(uris.slice(0, MAX_IMAGES));
        }
      } catch {}
    }
    if (params.videoUri && typeof params.videoUri === "string") {
      setMedia((prev) => (prev.includes(params.videoUri as string) ? prev : [params.videoUri as string, ...prev].slice(0, MAX_IMAGES)));
    }
  }, [params.media, params.videoUri]);

  useEffect(() => {
    try {
      if (showEditor) {
        if (music === "Original Sound") { postPlayer.muted = false; try { musicPlayer.pause(); } catch {} }
        else { postPlayer.muted = true; if (musicUrl) { try { musicPlayer.play(); } catch {} } }
      } else {
        postPlayer.muted = true;
        try { musicPlayer.pause(); } catch {}
      }
    } catch {}
  }, [showEditor, music, musicUrl, postPlayer, musicPlayer]);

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
  function openEditor() {
    setPanel(null);
    setShowEditor(true);
    if (music === "Original Sound") { try { postPlayer.muted = false; postPlayer.play(); } catch {} }
  }
  async function onPost() {
    if (media.length === 0) { Alert.alert(t("selectVideoFirst"), t("pickVideoMsg")); return; }
    setPosting(true); setToast(t("uploading"));
    try {
      try { musicPlayer.pause(); } catch {}
      const fileUrls: string[] = [];
      for (const m of media) {
        const uploaded = isVideoUri(m) ? await uploadVideoToServer(m) : await uploadThumbnailToServer(m);
        const rawUrl = typeof uploaded === "string" ? uploaded : uploaded?.url || uploaded?.fileUrl || uploaded?.key || "";
        console.log("UPLOAD RESULT:", JSON.stringify(uploaded)?.slice(0, 500));
        if (!rawUrl) continue;
        const fileUrl = rawUrl.startsWith("http") ? rawUrl : `${WORKER}/file?key=${encodeURIComponent(rawUrl)}`;
        fileUrls.push(fileUrl);
      }
      if (fileUrls.length === 0) {
        setPosting(false); setToast("");
        Alert.alert("Upload failed", "Worker gave no file URL. Upload did not save.");
        return;
      }
      for (const fileUrl of fileUrls) {
        const post = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          url: fileUrl, videoUrl: fileUrl, thumbnail: fileUrl,
          type: isVideoUri(fileUrl) || fileUrl.includes("video") ? "video" : "image",
          desc, hashtags, filter, music, effect, overlayText, tagged,
          createdAt: new Date().toISOString(),
        };
        const saveRes = await fetch(`${WORKER}/posts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(post) });
        const saveText = await saveRes.text();
        console.log("SAVE /posts:", saveRes.status, saveText.slice(0, 500));
        if (!saveRes.ok) {
          setPosting(false); setToast("");
          Alert.alert("Save failed", saveText.slice(0, 300) || "Worker did not save post");
          return;
        }
        try { await fetch(`${WORKER}/videos`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(post) }); } catch {}
      }
      setToast(t("uploaded")); setPosting(false);
      setTimeout(() => { setToast(""); goHome(); }, 1000);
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
  if (showEditor) {
    return (
      <SafeAreaView style={[styles.editorContainer, { paddingTop: insets.top }]} edges={["top"]}>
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
          <Text style={styles.musicBadge}>{music === "Original Sound" ? "♪ Original Sound" : `♫ ${music} • Loopa`}</Text>
          <View style={styles.editorTop}>
            <TouchableOpacity onPress={() => { setPanel(null); try { musicPlayer.pause(); } catch {}; setShowEditor(false); }} style={styles.doneBtn}>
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
            <ScrollView style={[styles.panel, styles.musicPanel]} showsVerticalScrollIndicator={false}>
              <Text style={styles.panelTitle}>Loopa Music</Text>
              {loopaMusic.map((m) => (
                <TouchableOpacity key={m.id} onPress={() => setMusic(m.title)} style={[styles.musicRow, music === m.title && styles.optionChipActive]}>
                  <MaterialCommunityIcons name={m.title === "Original Sound" ? "volume-high" : "music"} size={18} color={music === m.title ? "#000000" : "#FFFFFF"} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.musicTitle, music === m.title && styles.optionTextActive]}>{m.title}</Text>
                    <Text style={[styles.musicArtist, music === m.title && styles.optionTextActive]}>{m.artist}</Text>
                  </View>
                  {music === m.title && <Text style={styles.check}>✓</Text>}
                </TouchableOpacity>
              ))}
            </ScrollView>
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
        <View style={styles.topRow}>
          <View style={styles.leftCol}>
            <View style={styles.previewBox}>
              {videoUri ? (
                <VideoView player={postPlayer} style={styles.previewVideo} contentFit="cover" nativeControls={false} />
              ) : media[0] ? (
                <Image source={{ uri: media[0] }} style={styles.previewVideo} resizeMode="cover" />
              ) : (
                <View style={styles.previewEmpty}><Text style={styles.previewEmptyText}>{t("noVideo")}</Text></View>
              )}
              <View style={[styles.filterOverlay, filterOverlayStyle()]} pointerEvents="none" />
              {!!overlayText && <Text style={styles.previewOverlayText}>{overlayText}</Text>}
              <TouchableOpacity onPress={openEditor} activeOpacity={0.8} style={styles.tapLayer}>
                <Text style={styles.tapEditText}>Tap to edit • Sound on</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.previewLabel}>{t("preview")} • {media.length}/{MAX_IMAGES}</Text>
            <Text style={styles.appliedText}>{filter !== "None" ? `Filter: ${filter}  ` : ""}{effect !== "None" ? `Effect: ${effect}  ` : ""}{music !== "Original Sound" ? `Music: ${music}` : "Original Sound"}</Text>
            {media.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbs}>
                {media.map((m) => (
                  <Image key={m} source={{ uri: m }} style={styles.thumb} />
                ))}
              </ScrollView>
            )}
          </View>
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
  tapLayer: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, justifyContent: "flex-end", alignItems: "center", paddingBottom: 8 },
  tapEditText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800", backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: "hidden" },
  previewOverlayText: { position: "absolute", top: "45%", left: 0, right: 0, textAlign: "center", color: "#FFFFFF", fontSize: 16, fontWeight: "900", textShadowColor: "#000000", textShadowRadius: 4 },
  bottom: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 18, paddingBottom: 28, backgroundColor: "#000000", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  postBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 18, alignItems: "center" },
  postBtnDisabled: { opacity: 0.6 },
  postBtnText: { color: "#000000", fontSize: 17, fontWeight: "900" },
  toast: { position: "absolute", bottom: 110, left: 20, right: 20, backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 12, alignItems: "center" },
  toastText: { color: "#000000", fontSize: 14, fontWeight: "800" },
  editorContainer: { flex: 1, backgroundColor: "#000000" },
  editorVideoWrap: { flex: 1, position: "relative" },
  editorVideo: { width: "100%", height: "100%" },
  editorEmpty: { alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.08)" },
  editorEmptyText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  filterOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  sparkle: { position: "absolute", top: 80, left: 0, right: 0, textAlign: "center", fontSize: 28 },
  vintageOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(255,200,100,0.15)" },
  overlayText: { position: "absolute", top: "45%", left: 0, right: 0, textAlign: "center", color: "#FFFFFF", fontSize: 24, fontWeight: "900", textShadowColor: "#000000", textShadowRadius: 6 },
  musicBadge: { position: "absolute", bottom: 100, left: 14, color: "#FFFFFF", fontSize: 13, fontWeight: "800", backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, overflow: "hidden" },
  editorTop: { position: "absolute", top: 14, left: 0, right: 0, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingHorizontal: 14 },
  doneBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10 },
  doneBtnText: { color: "#000000", fontSize: 15, fontWeight: "900" },
  toolsCol: { gap: 10, alignItems: "center" },
  toolBtn: { backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8, alignItems: "center", minWidth: 62 },
  toolBtnActive: { backgroundColor: "#FFFFFF" },
  toolText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800", marginTop: 2 },
  toolTextActive: { color: "#000000" },
  panel: { position: "absolute", bottom: 20, left: 14, right: 14, backgroundColor: "rgba(0,0,0,0.75)", borderRadius: 16, padding: 14, flexDirection: "row", flexWrap: "wrap", gap: 8 },
  optionChip: { backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  optionChipActive: { backgroundColor: "#FFFFFF" },
  optionText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  optionTextActive: { color: "#000000" },
  musicPanel: { flexDirection: "column", maxHeight: 280 },
  panelTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "900", marginBottom: 8 },
  musicRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 12 },
  musicTitle: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  musicArtist: { color: "#AAAAAA", fontSize: 12 },
  check: { color: "#000000", fontSize: 16, fontWeight: "900" },
  textInput: { flex: 1, backgroundColor: "rgba(255,255,255,0.10)", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: "#FFFFFF", fontSize: 14, minWidth: "100%" },
});