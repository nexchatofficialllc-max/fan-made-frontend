import React, { useEffect, useState } from "react";
import { Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import { safeBack } from "../../../lib/safe-back";
import { uploadVideoToServer } from "../../../lib/upload";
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

  async function onPost() {
    if (media.length === 0) { Alert.alert(t("selectVideoFirst"), t("pickVideoMsg")); return; }
    setPosting(true); setToast(t("uploading"));
    try {
      if (videoUri) {
        const saved = await uploadVideoToServer(videoUri);
        console.log("Saved:", saved, { desc, tagged, media });
      } else {
        console.log("Saved post images:", { desc, tagged, media });
      }
      setToast(t("uploaded")); setPosting(false);
      setTimeout(() => { setToast(""); router.push("/(tabs)"); }, 5000);
    } catch (e: any) {
      setToast(""); setPosting(false);
      Alert.alert(t("uploadFailed"), t("uploadFailedMsg"));
    }
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]} edges={["top", "bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => safeBack(router)}><Text style={styles.back}>{t("back")}</Text></TouchableOpacity>
          <Text style={styles.title}>{t("create")}</Text>
          <TouchableOpacity onPress={() => safeBack(router)}><Text style={styles.next}>{t("cancel")}</Text></TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.pickBtn} onPress={() => router.push({ pathname: "/create/media-picker", params: { type: "Photos" } })}>
          <MaterialCommunityIcons name="image" size={20} color="#000000" />
          <Text style={styles.pickBtnText}>{media.length > 0 ? `${t("changeVideo")} (${media.length}/${MAX_IMAGES})` : t("pickVideo")}</Text>
        </TouchableOpacity>

        <View style={styles.topRow}>
          <View style={styles.leftCol}>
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

          <View style={styles.rightCol}>
            {videoUri ? (
              <View style={styles.previewBox}>
                <VideoView player={postPlayer} style={styles.previewVideo} contentFit="cover" nativeControls={false} />
              </View>
            ) : media[0] ? (
              <View style={styles.previewBox}>
                <Image source={{ uri: media[0] }} style={styles.previewVideo} resizeMode="cover" />
              </View>
            ) : (
              <View style={styles.previewEmpty}><Text style={styles.previewEmptyText}>{t("noVideo")}</Text></View>
            )}
            <Text style={styles.previewLabel}>{t("preview")} • {media.length}/{MAX_IMAGES}</Text>
            {media.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbs}>
                {media.map((m) => (
                  <Image key={m} source={{ uri: m }} style={styles.thumb} />
                ))}
              </ScrollView>
            )}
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
  previewBox: { width: 120, height: 170, borderRadius: 14, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  previewVideo: { width: "100%", height: "100%" },
  previewEmpty: { width: 120, height: 170, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" },
  previewEmptyText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800", textAlign: "center" },
  previewLabel: { color: "#AAAAAA", fontSize: 10, marginTop: 6, textAlign: "center" },
  thumbs: { flexDirection: "row", marginTop: 8, maxWidth: 120 },
  thumb: { width: 32, height: 32, borderRadius: 8, marginRight: 4 },
  bottom: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 18, paddingBottom: 28, backgroundColor: "#000000", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  postBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 15, alignItems: "center" },
  postBtnDisabled: { opacity: 0.6 },
  postBtnText: { color: "#000000", fontSize: 15, fontWeight: "900" },
  toast: { position: "absolute", bottom: 100, left: 20, right: 20, backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 12, alignItems: "center" },
  toastText: { color: "#000000", fontSize: 14, fontWeight: "800" },
});