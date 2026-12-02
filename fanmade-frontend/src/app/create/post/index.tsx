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

  // FAMI - real
  const [famiTags, setFamiTags] = useState<string[]>([]);
  const [famiLoading, setFamiLoading] = useState(false);
  const [famiAnalyze, setFamiAnalyze] = useState("");
  const [famiEditTip, setFamiEditTip] = useState("");

  return null; // Piece 2 = UI
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  // LIQUID + GLASS - base card
  glass: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    borderRadius: 24,
    shadowColor: "#FFFFFF",
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  glassBtn: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 999,
    shadowColor: "#FFFFFF",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});
