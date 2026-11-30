import React, { useEffect, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Video } from "expo-av";
import { safeBack } from "../../../lib/safe-back";

const MAX_IMAGES = 10;
const MAX_HASHTAGS = 10;
const MAX_HASHTAG_LENGTH = 30;

function parseHashtags(value: string): string[] {
  const matches = value.match(/#[a-zA-Z0-9_]+/g) ?? [];
  const unique = matches
    .map((tag) => tag.slice(1).toLowerCase().slice(0, MAX_HASHTAG_LENGTH))
    .filter(Boolean)
    .filter((tag, index, list) => list.indexOf(tag) === index);
  return unique.slice(0, MAX_HASHTAGS);
}

// Real Fami hashtags - made from your description words, not fake list
function famiHashtagsFromText(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/#[a-zA-Z0-9_]+/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3)
    .filter((w, i, list) => list.indexOf(w) === i)
    .slice(0, 5);
  const tags = words.map((w) => w.slice(0, MAX_HASHTAG_LENGTH));
  if (!tags.includes("loopa")) tags.push("loopa");
  return tags.slice(0, 6);
}

export default function CreatePostScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ media?: string; videoUri?: string; imageUri?: string }>();

  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [videoUri, setVideoUri] = useState("");

  useEffect(() => {
    if (params.videoUri && typeof params.videoUri === "string") setVideoUri(params.videoUri);
    if (params.imageUri && typeof params.imageUri === "string") setImages([params.imageUri]);
    if (!params.media) return;
    try {
      const media = JSON.parse(params.media);
      if (Array.isArray(media)) {
        const uris = media.filter((uri): uri is string => typeof uri === "string").slice(0, MAX_IMAGES);
        // If media is a video, put it in video preview, not image grid
        const vid = uris.find((u) => u.endsWith(".mp4") || u.includes("video"));
        if (vid) setVideoUri(vid);
        else setImages(uris);
      }
    } catch {
      console.log("LOOPA: invalid media parameter");
    }
  }, [params.media, params.videoUri, params.imageUri]);

  const hashtags = parseHashtags(text);
  const famiTags = famiHashtagsFromText(text);

  const canPost = text.trim().length > 0 || images.length > 0 || videoUri !== "";

  const pickImages = () => {
    router.push("../media-picker");
  };

  const removeImage = (uri: string) => {
    setImages((current) => current.filter((image) => image !== uri));
  };

  function addFamiTag(tag: string) {
    if (text.includes(`#${tag}`)) return;
    setText((t) => (t.trim() === "" ? `#${tag}` : `${t.trim()} #${tag}`));
  }

  const publishPost = () => {
    if (!canPost) return;
    router.push({
      pathname: "../composer",
      params: {
        media: JSON.stringify(images),
        videoUri,
        caption: text.trim(),
        hashtags: JSON.stringify(hashtags),
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => safeBack(router, "/create")} style={styles.headerButton}>
          <Text style={styles.back}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Create Post</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* TOP - LEFT = description + hashtags, RIGHT = small video preview */}
        <View style={styles.topRow}>
          {/* LEFT UP - description joined with hashtags */}
          <View style={styles.leftCol}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="What's on your mind? Add #hashtags"
              placeholderTextColor="#AAAAAA"
              multiline
              autoFocus
              textAlignVertical="top"
              style={styles.input}
              maxLength={2000}
            />
            <Text style={styles.counter}>{text.length}/2000</Text>

            {/* Joined hashtags - description + hashtags together */}
            {hashtags.length > 0 && (
              <Text style={styles.joinedHashtags}>
                {hashtags.map((h) => `#${h}`).join(" ")}
              </Text>
            )}

            {/* FAMI - real hashtags from your description */}
            <Text style={styles.famiTitle}>Fami suggests</Text>
            <View style={styles.famiRow}>
              {famiTags.map((tag) => (
                <Pressable key={tag} onPress={() => addFamiTag(tag)} style={styles.famiChip}>
                  <Text style={styles.famiChipText}>#{tag} +</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.famiHint}>Tap a hashtag to add it to your description</Text>
          </View>

          {/* RIGHT UP - small video preview */}
          <View style={styles.rightCol}>
            {videoUri ? (
              <View style={styles.previewBox}>
                <Video source={{ uri: videoUri }} style={styles.previewVideo} shouldPlay isLooping resizeMode="cover" />
              </View>
            ) : images[0] ? (
              <View style={styles.previewBox}>
                <Image source={{ uri: images[0] }} style={styles.previewVideo} />
              </View>
            ) : (
              <Pressable style={styles.previewEmpty} onPress={pickImages}>
                <Text style={styles.previewEmptyText}>+ Add{`\n`}Video / Image</Text>
              </Pressable>
            )}
            <Text style={styles.previewLabel}>Preview</Text>
          </View>
        </View>

        {/* Extra images if more than 1 */}
        {images.length > 1 && (
          <View style={styles.imageGrid}>
            {images.map((uri) => (
              <View key={uri} style={styles.imageWrapper}>
                <Image source={{ uri }} style={styles.postImage} />
                <Pressable onPress={() => removeImage(uri)} style={styles.removeButton}>
                  <Text style={styles.removeText}>×</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <View style={styles.tools}>
          <Pressable style={styles.tool} onPress={pickImages}>
            <Text style={styles.toolText}>Image / Video</Text>
          </Pressable>
          <Text style={styles.imageLimit}>{images.length}/{MAX_IMAGES} pictures {videoUri ? "• 1 video" : ""}</Text>
        </View>
      </ScrollView>

      {/* DOWN - Post button at bottom */}
      <View style={styles.bottom}>
        <Pressable onPress={publishPost} disabled={!canPost} style={[styles.postBtn, !canPost && styles.postBtnDisabled]}>
          <Text style={styles.postBtnText}>Post</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  header: { height: 64, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)" },
  headerButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  back: { color: "#FFFFFF", fontSize: 38, fontWeight: "300", lineHeight: 38 },
  headerTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  headerSpacer: { width: 44 },
  content: { padding: 18, paddingBottom: 110 },
  topRow: { flexDirection: "row", gap: 12 },
  leftCol: { flex: 1 },
  rightCol: { width: 120, alignItems: "center" },
  label: { color: "#FFFFFF", fontSize: 13, fontWeight: "800", marginBottom: 8 },
  input: { minHeight: 140, color: "#FFFFFF", fontSize: 16, lineHeight: 24, padding: 0 },
  counter: { color: "#AAAAAA", fontSize: 11, textAlign: "right", marginTop: 4 },
  joinedHashtags: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", marginTop: 10 },
  famiTitle: { color: "#FFFFFF", fontSize: 13, fontWeight: "800", marginTop: 14 },
  famiRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  famiChip: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  famiChipText: { color: "#000000", fontSize: 12, fontWeight: "800" },
  famiHint: { color: "#AAAAAA", fontSize: 11, marginTop: 6 },
  previewBox: { width: 120, height: 170, borderRadius: 14, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  previewVideo: { width: "100%", height: "100%" },
  previewEmpty: { width: 120, height: 170, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" },
  previewEmptyText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800", textAlign: "center" },
  previewLabel: { color: "#AAAAAA", fontSize: 11, marginTop: 6 },
  imageGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 18 },
  imageWrapper: { width: "48%", aspectRatio: 1, borderRadius: 14, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)" },
  postImage: { width: "100%", height: "100%" },
  removeButton: { position: "absolute", top: 7, right: 7, width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.7)" },
  removeText: { color: "#FFFFFF", fontSize: 22, lineHeight: 24 },
  tools: { marginTop: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)", flexDirection: "row", alignItems: "center", gap: 10 },
  tool: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.08)" },
  toolText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  imageLimit: { color: "#AAAAAA", fontSize: 11 },
  bottom: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 18, paddingBottom: 28, backgroundColor: "#000000", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  postBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 15, alignItems: "center" },
  postBtnDisabled: { opacity: 0.35 },
  postBtnText: { color: "#000000", fontSize: 15, fontWeight: "900" },
});