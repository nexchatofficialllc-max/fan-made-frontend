import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useLanguage } from "../../lib/language";

function tr(t: (k: string) => string, key: string, fallback: string) {
  const v = t(key);
  return v === key ? fallback : v;
}

type RealVideo = { id: string; title: string; uri: string };

const TABS = [
  { value: "Creator", key: "creator", fallback: "Creator" },
  { value: "Like", key: "like", fallback: "Like" },
  { value: "Fan", key: "fan", fallback: "Fan" },
];

export default function Profile() {
  const { t } = useLanguage();
  const router = useRouter();
  const [tab, setTab] = useState("Creator");
  const [iconTab, setIconTab] = useState("video");
  const [loading, setLoading] = useState(true);

  const [profileName, setProfileName] = useState("");
  const [profileUid, setProfileUid] = useState("");
  const [bio, setBio] = useState("");
  const [bioIndex, setBioIndex] = useState(0);
  const [myVideos, setMyVideos] = useState<RealVideo[]>([]);
  const [likedVideos, setLikedVideos] = useState<RealVideo[]>([]);
  const [repostedVideos, setRepostedVideos] = useState<RealVideo[]>([]);

  const [bannerUri, setBannerUri] = useState<string | null>(null);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      try {
        setProfileName("");
        setProfileUid("");
        setBio("");
        setMyVideos([]);
        setLikedVideos([]);
        setRepostedVideos([]);
      } catch {
        setMyVideos([]);
      }
      setLoading(false);
    }
    loadProfile();
  }, []);

  // Fami auto-generate Bio — FREE, tap to generate, tap again for next one
  function generateBio() {
    const name = profileName.trim() || "Loopa";
    const creatorTemplates = [
      `${name} | Creator on Loopa • Anime, edits & moments`,
      `Hi, I'm ${name} • Creating on Loopa • Follow for more`,
      `${name} • Loopa Creator • Daily videos, anime & vibes`,
    ];
    const fanTemplates = [
      `${name} | Fan on Loopa • Watching & supporting creators`,
      `Hi, I'm ${name} • Fan on Loopa • Here for anime & good vibes`,
      `${name} • Loopa Fan • Anime, edits & community`,
    ];
    const list = tab === "Fan" ? fanTemplates : creatorTemplates;
    const next = list[bioIndex % list.length];
    setBio(next);
    setBioIndex((p) => p + 1);
    // TODO: save bio to backend here
  }

  async function pickBanner() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });
    if (!result.canceled) {
      setBannerUri(result.assets[0].uri);
    }
  }

  async function pickAvatar() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setAvatarUri(result.assets[0].uri);
    }
  }

  function getList() {
    if (tab === "Like") return likedVideos;
    if (iconTab === "liked") return likedVideos;
    if (iconTab === "repost") return repostedVideos;
    if (iconTab === "views") return [];
    return myVideos;
  }

  const list = getList();

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <Text style={styles.loadingL}>L</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.banner} onPress={pickBanner}>
        {bannerUri ? (
          <Image source={{ uri: bannerUri }} style={styles.bannerImage} />
        ) : (
          <View style={styles.bannerPlaceholder}>
            <MaterialCommunityIcons name="image-plus-outline" size={26} color="#FFFFFF" />
            <Text style={styles.bannerHint}>{tr(t, "tapToUploadBanner", "Tap to upload banner")}</Text>
          </View>
        )}
        <View style={styles.bannerTop}>
          <Pressable style={styles.topBtn} onPress={pickBanner}>
            <MaterialCommunityIcons name="pencil-outline" size={20} color="#FFFFFF" />
          </Pressable>
          <Pressable style={styles.topBtn} onPress={() => router.push("/settings")}>
            <MaterialCommunityIcons name="cog-outline" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </Pressable>

      <View style={styles.avatarWrap}>
        <Pressable onPress={pickAvatar}>
          <View style={styles.avatarRing}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatar}>
                <MaterialCommunityIcons name="account" size={40} color="#FFFFFF" />
              </View>
            )}
          </View>
        </Pressable>
        <Text style={styles.avatarHint}>{tr(t, "tapAvatarToUpload", "Tap avatar to upload")}</Text>
        <Text style={styles.profileName}>{profileName || tr(t, "yourName", "Your Name")}</Text>
        <Text style={styles.profileUid}>{profileUid ? `UID: ${profileUid}` : `UID: —`}</Text>
      </View>

      {/* Bio — Fami auto-generate */}
      <View style={styles.bioWrap}>
        <Text style={styles.bioLabel}>{tr(t, "bio", "Bio")}</Text>
        <TextInput
          value={bio}
          onChangeText={setBio}
          placeholder={tr(t, "bioPlaceholder", "Tell about yourself...")}
          placeholderTextColor="#AAAAAA"
          style={styles.bioInput}
          multiline
        />
        <Pressable style={styles.famiBtn} onPress={generateBio}>
          <MaterialCommunityIcons name="sparkles" size={16} color="#000000" />
          <Text style={styles.famiBtnText}>{tr(t, "generateWithFami", "Generate with Fami")}</Text>
        </Pressable>
        <Text style={styles.famiHint}>{tr(t, "famiBioHint", "Tap again for another bio. You can edit it after.")}</Text>
      </View>

      <View style={styles.tabs}>
        {TABS.map((tb) => (
          <Pressable key={tb.value} style={[styles.tab, tab === tb.value && styles.tabActive]} onPress={() => setTab(tb.value)}>
            <Text style={[styles.tabText, tab === tb.value && styles.tabTextActive]}>{tr(t, tb.key, tb.fallback)}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.iconRow}>
        {[
          { id: "video", icon: "play-box-multiple-outline" },
          { id: "liked", icon: "heart-outline" },
          { id: "repost", icon: "repeat" },
          { id: "views", icon: "account-group-outline" },
        ].map((it: any) => (
          <Pressable key={it.id} style={[styles.iconBtn, iconTab === it.id && styles.iconBtnActive]} onPress={() => setIconTab(it.id)}>
            <MaterialCommunityIcons name={it.icon} size={22} color={iconTab === it.id ? "#000000" : "#FFFFFF"} />
          </Pressable>
        ))}
      </View>

      {list.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>{tab === "Like" ? tr(t, "noLikedVideosYet", "No liked videos yet") : tab === "Fan" ? tr(t, "noFansYet", "No fans yet") : tr(t, "noVideosYet", "No videos yet")}</Text>
          <Text style={styles.emptyText}>{tab === "Creator" ? tr(t, "uploadFirstVideo", "Upload your first video to Loopa.") : ""}</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {list.map((v) => (
            <Pressable key={v.id} style={styles.gridItem} onPress={() => router.push({ pathname: "/watch", params: { uri: v.uri, title: v.title } })}>
              <MaterialCommunityIcons name="play" size={22} color="#FFFFFF" />
              <Text style={styles.gridTitle} numberOfLines={1}>{v.title}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  banner: { height: 170, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", overflow: "hidden" },
  bannerImage: { width: "100%", height: "100%" },
  bannerPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 },
  bannerHint: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  bannerTop: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", justifyContent: "space-between", padding: 14, paddingTop: 50 },
  topBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(0,0,0,0.50)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", alignItems: "center", justifyContent: "center" },
  avatarWrap: { alignItems: "center", marginTop: -45 },
  avatarRing: { width: 110, height: 110, borderRadius: 55, backgroundColor: "#000000", borderWidth: 2, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: "rgba(255,255,255,0.10)", alignItems: "center", justifyContent: "center" },
  avatarImage: { width: 106, height: 106, borderRadius: 53 },
  avatarHint: { color: "#AAAAAA", fontSize: 11, marginTop: 8 },
  profileName: { color: "#FFFFFF", fontSize: 18, fontWeight: "900", marginTop: 8, textAlign: "center" },
  profileUid: { color: "#AAAAAA", fontSize: 12, marginTop: 4, textAlign: "center" },
  bioWrap: { marginHorizontal: 16, marginTop: 14 },
  bioLabel: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", marginBottom: 8 },
  bioInput: { backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: "#FFFFFF", fontSize: 14, minHeight: 56 },
  famiBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 10, marginTop: 10 },
  famiBtnText: { color: "#000000", fontSize: 13, fontWeight: "800" },
  famiHint: { color: "#AAAAAA", fontSize: 11, marginTop: 6, textAlign: "center" },
  tabs: { flexDirection: "row", gap: 8, marginHorizontal: 16, marginTop: 16, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", borderRadius: 999, padding: 4 },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 999, alignItems: "center" },
  tabActive: { backgroundColor: "#FFFFFF" },
  tabText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  tabTextActive: { color: "#000000" },
  iconRow: { flexDirection: "row", gap: 8, marginHorizontal: 16, marginTop: 14 },
  iconBtn: { flex: 1, height: 42, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", alignItems: "center", justifyContent: "center" },
  iconBtnActive: { backgroundColor: "#FFFFFF" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginHorizontal: 16, marginTop: 14 },
  gridItem: { width: "31%", aspectRatio: 1, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", alignItems: "center", justifyContent: "center", padding: 6 },
  gridTitle: { color: "#FFFFFF", fontSize: 10, fontWeight: "700", marginTop: 6, textAlign: "center" },
  emptyWrap: { alignItems: "center", marginTop: 24, paddingHorizontal: 20 },
  emptyTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800", textAlign: "center" },
  emptyText: { color: "#AAAAAA", fontSize: 12, marginTop: 6, textAlign: "center" },
  loadingWrap: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center" },
  loadingL: { color: "#888888", fontSize: 72, fontWeight: "900" },
});