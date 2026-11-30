import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Video } from "expo-av";
import { safeBack } from "../../../lib/safe-back";
import { uploadVideoToServer } from "../../../lib/upload";

export default function MediaComposerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const videoUri = typeof params.videoUri === "string" ? params.videoUri : "";
  const filter = typeof params.filter === "string" ? params.filter : "Normal";
  const music = typeof params.music === "string" ? params.music : "No music";
  const effect = typeof params.effect === "string" ? params.effect : "None";
  const desc = typeof params.desc === "string" ? params.desc : "";
  const hashtag = typeof params.hashtag === "string" ? params.hashtag : "";

  const [posting, setPosting] = useState(false);
  const [toast, setToast] = useState("");

  async function onPost() {
    if (!videoUri) {
      setToast("Pick a video first");
      setTimeout(() => setToast(""), 5000);
      return;
    }
    setPosting(true);
    setToast("Uploading...");
    try {
      const savedFileName = await uploadVideoToServer(videoUri);
      console.log("Saved:", savedFileName, { filter, music, effect, desc, hashtag });

      setToast("Uploaded");
      setPosting(false);
      setTimeout(() => {
        setToast("");
        router.push("/(tabs)");
      }, 5000);
    } catch (e) {
      setToast("");
      setPosting(false);
      setToast("Upload failed - check internet");
      setTimeout(() => setToast(""), 5000);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => safeBack(router, "/create/post")}
          style={styles.button}
        >
          <Text style={styles.back}>‹</Text>
        </Pressable>

        <Text style={styles.title}>Preview</Text>

        <Pressable style={styles.postButton} onPress={onPost} disabled={posting}>
          <Text style={styles.postText}>{posting ? "Uploading..." : "Post"}</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        {videoUri ? (
          <>
            <View style={styles.preview}>
              <Video
                source={{ uri: videoUri }}
                style={styles.video}
                shouldPlay
                isLooping
                useNativeControls
                resizeMode="cover"
              />
              <View style={styles.previewInfo}>
                <Text style={styles.previewInfoText}>{filter} • {music} • {effect}</Text>
              </View>
            </View>
            {desc !== "" && <Text style={styles.desc}>{desc} {hashtag}</Text>}
          </>
        ) : (
          <>
            <Text style={styles.heading}>No video yet</Text>
            <Text style={styles.subtitle}>
              Go back and pick a video from Loopa Gallery.
            </Text>
            <Pressable style={styles.pickBtn} onPress={() => safeBack(router, "/create/post")}>
              <Text style={styles.pickBtnText}>Pick video</Text>
            </Pressable>
          </>
        )}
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
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  header: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.08)",
  },
  button: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  back: {
    color: "#FFFFFF",
    fontSize: 38,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  postButton: {
    minWidth: 84,
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  postText: {
    color: "#000000",
    fontSize: 13,
    fontWeight: "800",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
  },
  subtitle: {
    color: "#AAAAAA",
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
  pickBtn: {
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 16,
  },
  pickBtnText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "800",
  },
  preview: {
    width: "100%",
    height: 420,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  previewInfo: {
    position: "absolute",
    bottom: 10,
    left: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  previewInfoText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  desc: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 14,
    textAlign: "center",
  },
  toast: {
    position: "absolute",
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
  },
  toastText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "800",
  },
});