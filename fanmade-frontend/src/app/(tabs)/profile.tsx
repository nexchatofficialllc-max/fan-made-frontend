import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Clipboard from "expo-clipboard";
import { useLanguage } from "../../lib/language";

const API_URL = "https://fan-made-backend.nexchatofficialllc.workers.dev";
const USER_ID = "current-user-id";

type VideoItem = { id: string; uri: string; thumbnail?: string; likes?: number; title?: string };
type Viewer = { id: string; name: string; avatar?: string; time?: string };

const FAMI_BIOS = [
  "Creating moments that feel like Loopa. Follow for more.",
  "Video lover. Reposting what I love. Creating what I feel.",
  "New here, making my own lane. Watch, like, follow.",
];

// FINAL: base64 JSON -> Worker -> R2. No FormData, no blob.
async function uploadImageToR2(localUri: string, folder: "avatars" | "banners"): Promise<string> {
  const base64 = await FileSystem.readAsStringAsync(localUri, { encoding: FileSystem.EncodingType.Base64 });
  if (!base64 || base64.length < 100) throw new Error("Could not read image file");
  const res = await fetch(`${API_URL}/upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileBase64: base64,
      fileName: `${folder}-${USER_ID}-${Date.now()}.jpg`,
      folder,
      userId: USER_ID,
      contentType: "image/jpeg",
    }),
  });
  const text = await res.text();
  let data: any = {};
  try { data = JSON.parse(text); } catch {}
  if (!res.ok) throw new Error(`Worker ${res.status}: ${data?.error || text.slice(0, 200) || "no message"}`);
  const url = data.url || data.publicUrl || (data.key ? `${API_URL}/file/${data.key}` : null);
  if (!url) throw new Error(`Worker OK but no url returned: ${text.slice(0, 200)}`);
  return url;
}

export default function Profile() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [banner, setBanner] = useState<string | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [name, setName] = useState("Your Name");
  const [uid, setUid] = useState("—");
  const [bio, setBio] = useState("");
  const [bioIndex, setBioIndex] = useState(0);
  const [creatorCount, setCreatorCount] = useState(0);
  const [likeCount, setLikeCount] = useState(0);
  const [fanCount, setFanCount] = useState(0);
  const [tab, setTab] = useState<"videos" | "reposts" | "liked">("videos");
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [reposts, setReposts] = useState<VideoItem[]>([]);
  const [liked, setLiked] = useState<VideoItem[]>([]);
  const [viewers, setViewers] = useState<Viewer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showShare, setShowShare] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showBannerMenu, setShowBannerMenu] = useState(false);

  const shareLink = `https://loopa.app/@${uid === "—" ? "you" : uid}`;

  useEffect(() => { loadRealProfile(); }, []);

  async function loadRealProfile() {
    setLoading(true);
    try {
      const [vRes, rRes, lRes, viewRes, profRes] = await Promise.allSettled([
        fetch(`${API_URL}/videos?userId=${USER_ID}`),
        fetch(`${API_URL}/reposts?userId=${USER_ID}`),
        fetch(`${API_URL}/likes?userId=${USER_ID}`),
        fetch(`${API_URL}/profile-views?userId=${USER_ID}`),
        fetch(`${API_URL}/profile?userId=${USER_ID}`),
      ]);
      if (vRes.status === "fulfilled" && vRes.value.ok) { const d: any = await vRes.value.json(); const list = Array.isArray(d) ? d : d.videos ?? []; setVideos(list); setCreatorCount(list.length); }
      if (rRes.status === "fulfilled" && rRes.value.ok) { const d: any = await rRes.value.json(); setReposts(Array.isArray(d) ? d : d.reposts ?? []); }
      if (lRes.status === "fulfilled" && lRes.value.ok) { const d: any = await lRes.value.json(); const list = Array.isArray(d) ? d : d.likes ?? []; setLiked(list); setLikeCount(list.reduce((s: number, v: any) => s + (v.likes ?? 1), 0)); }
      if (viewRes.status === "fulfilled" && viewRes.value.ok) { const d: any = await viewRes.value.json(); const list = Array.isArray(d) ? d : d.viewers ?? []; setViewers(list); setFanCount(list.length); }
      if (profRes.status === "fulfilled" && profRes.value.ok) { const d: any = await profRes.value.json(); if (d.name) setName(d.name); if (d.uid) setUid(d.uid); if (d.bio) setBio(d.bio); if (d.banner) setBanner(d.banner); if (d.avatar) setAvatar(d.avatar); if (typeof d.fans === "number") setFanCount(d.fans); if (typeof d.totalLikes === "number") setLikeCount(d.totalLikes); }
    } catch {}
    setLoading(false);
  }
  async function pickBanner() {
    setShowBannerMenu(false);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8, allowsEditing: true, aspect: [16, 9] });
    if (res.canceled || !res.assets[0]) return;
    const oldBanner = banner;
    setUploadingBanner(true);
    try {
      const r2Url = await uploadImageToR2(res.assets[0].uri, "banners");
      setBanner(r2Url);
      await fetch(`${API_URL}/profile/banner`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: USER_ID, banner: r2Url }) });
    } catch (e: any) {
      setBanner(oldBanner);
      Alert.alert("Upload failed", e?.message || "Unknown error");
    }
    setUploadingBanner(false);
  }

  async function pickAvatar() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8, allowsEditing: true, aspect: [1, 1] });
    if (res.canceled || !res.assets[0]) return;
    const oldAvatar = avatar;
    setUploadingAvatar(true);
    try {
      const r2Url = await uploadImageToR2(res.assets[0].uri, "avatars");
      setAvatar(r2Url);
      await fetch(`${API_URL}/profile/avatar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: USER_ID, avatar: r2Url }) });
    } catch (e: any) {
      setAvatar(oldAvatar);
      Alert.alert("Upload failed", e?.message || "Unknown error");
    }
    setUploadingAvatar(false);
  }

  async function copyShareLink() {
    await Clipboard.setStringAsync(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function scanQR() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { Alert.alert("Camera needed", "Allow camera to scan QR code"); return; }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!res.canceled) { setShowShare(false); Alert.alert("Scanned", "QR scan opened camera. Paste link to open profile."); }
  }

  function generateWithFami() { const next = FAMI_BIOS[bioIndex % FAMI_BIOS.length]; setBio(next); setBioIndex((i) => i + 1); }
  async function saveBio(text: string) { setBio(text); await fetch(`${API_URL}/profile/bio`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: USER_ID, bio: text }) }).catch(() => {}); }
  const currentList = tab === "videos" ? videos : tab === "reposts" ? reposts : liked;

  function renderVideo({ item }: { item: VideoItem }) {
    const thumb = item.thumbnail;
    return (
      <TouchableOpacity style={styles.videoCell} onPress={() => router.push({ pathname: "/(tabs)", params: { videoId: item.id } })}>
        {thumb ? (
          <Image source={{ uri: thumb }} style={styles.videoThumb} />
        ) : (
          <View style={[styles.videoThumb, styles.videoThumbEmpty]}>
            <MaterialCommunityIcons name="play" size={28} color="#FFFFFF" />
          </View>
        )}
        <View style={styles.videoLikes}><MaterialCommunityIcons name="heart" size={12} color="#FFFFFF" /><Text style={styles.videoLikesText}>{item.likes ?? 0}</Text></View>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* BANNER — simple */}
        <View style={styles.bannerWrap}>
          {banner ? <Image key={banner} source={{ uri: banner }} style={styles.banner} resizeMode="cover" /> : <View style={styles.bannerEmpty} />}
          <View style={styles.bannerShade} />
          <View style={styles.bannerTopRow}>
            {/* 3-LINE SETTINGS = banner menu */}
            <TouchableOpacity onPress={() => setShowBannerMenu((s) => !s)} style={styles.iconGlass}>
              <MaterialCommunityIcons name="menu" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            {/* SHARE = QR + scanner */}
            <TouchableOpacity onPress={() => setShowShare(true)} style={styles.iconGlass}>
              <MaterialCommunityIcons name="qrcode-scan" size={19} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          {showBannerMenu && (
            <View style={styles.bannerMenu}>
              <TouchableOpacity onPress={pickBanner} style={styles.bannerMenuBtn}>
                <MaterialCommunityIcons name="image-plus" size={18} color="#FFFFFF" />
                <Text style={styles.bannerMenuText}>{banner ? "Change banner" : "Upload banner"}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setShowBannerMenu(false); router.push("/(tabs)/profile/edit"); }} style={styles.bannerMenuBtn}>
                <MaterialCommunityIcons name="pencil" size={18} color="#FFFFFF" />
                <Text style={styles.bannerMenuText}>Edit profile</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setShowBannerMenu(false); router.push("/settings"); }} style={styles.bannerMenuBtn}>
                <MaterialCommunityIcons name="cog" size={18} color="#FFFFFF" />
                <Text style={styles.bannerMenuText}>Settings</Text>
              </TouchableOpacity>
            </View>
          )}
          <TouchableOpacity onPress={pickBanner} style={styles.bannerTap} activeOpacity={0.9}>
            {uploadingBanner ? <ActivityIndicator color="#FFFFFF" /> : !banner ? <Text style={styles.bannerText}>Tap to upload banner</Text> : null}
          </TouchableOpacity>
        </View>
        {/* AVATAR — shows YOUR uploaded image, + opens phone folder */}
        <View style={styles.avatarWrap}>
          <TouchableOpacity onPress={pickAvatar} activeOpacity={0.9} style={styles.avatarBtn}>
            {avatar ? <Image key={avatar} source={{ uri: avatar }} style={styles.avatar} /> : <View style={styles.avatarEmpty}><MaterialCommunityIcons name="account" size={44} color="#FFFFFF" /></View>}
            {uploadingAvatar && <View style={styles.avatarLoading}><ActivityIndicator color="#FFFFFF" /></View>}
            <View style={styles.avatarPlus}><Text style={styles.avatarPlusText}>+</Text></View>
          </TouchableOpacity>
        </View>
        <Text style={styles.tapAvatar}>{uploadingAvatar ? "Uploading avatar..." : uploadingBanner ? "Uploading banner..." : "Tap + to pick from phone"}</Text>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.uid}>UID: {uid}</Text>
        <Text style={styles.sectionLabel}>Bio</Text>
        <BlurView intensity={30} tint="dark" style={styles.bioGlass}><TextInput value={bio} onChangeText={saveBio} placeholder="Tell about yourself..." placeholderTextColor="#AAAAAA" style={styles.bioInput} multiline /></BlurView>
        <TouchableOpacity onPress={generateWithFami} style={styles.famiBtn}><Text style={styles.famiBtnText}>? Generate with Fami</Text></TouchableOpacity>
        <Text style={styles.famiHint}>Tap again for another bio. You can edit it after.</Text>
        <View style={styles.statsGlass}>
          <View style={styles.stat}><Text style={styles.statNum}>{creatorCount}</Text><Text style={styles.statLabel}>Creator</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.stat}><Text style={styles.statNum}>{likeCount}</Text><Text style={styles.statLabel}>Like</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.stat}><Text style={styles.statNum}>{fanCount}</Text><Text style={styles.statLabel}>Fan</Text></View>
        </View>
        <Text style={styles.sectionLabel}>Viewed your account</Text>
        {viewers.length === 0 ? <Text style={styles.emptySmall}>{loading ? "Loading..." : "No views yet"}</Text> : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.viewersRow}>
            {viewers.map((v) => (
              <TouchableOpacity key={v.id} style={styles.viewer} onPress={() => router.push({ pathname: "/(tabs)/profile", params: { userId: v.id } })}>
                {v.avatar ? <Image source={{ uri: v.avatar }} style={styles.viewerAvatar} /> : <View style={[styles.viewerAvatar, styles.viewerAvatarEmpty]}><MaterialCommunityIcons name="account" size={20} color="#FFFFFF" /></View>}
                <Text style={styles.viewerName} numberOfLines={1}>{v.name}</Text>
                {!!v.time && <Text style={styles.viewerTime}>{v.time}</Text>}
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
        <View style={styles.realTabs}>
          {([{ key: "videos", label: "Videos", icon: "play-box-multiple" }, { key: "reposts", label: "Reposts", icon: "repeat" }, { key: "liked", label: "Liked", icon: "heart" }] as const).map((tb) => (
            <TouchableOpacity key={tb.key} onPress={() => setTab(tb.key)} style={[styles.realTab, tab === tb.key && styles.realTabActive]}>
              <MaterialCommunityIcons name={tb.icon as any} size={18} color={tab === tb.key ? "#000000" : "#FFFFFF"} />
              <Text style={[styles.realTabText, tab === tb.key && styles.realTabTextActive]}>{tb.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {currentList.length === 0 ? (
          <View style={styles.noVideos}><Text style={styles.noVideosTitle}>No {tab} yet</Text><Text style={styles.noVideosSub}>{tab === "videos" ? "Upload your first video to Loopa." : tab === "reposts" ? "Videos you repost will show here." : "Videos you like will show here."}</Text>
            {tab === "videos" && <TouchableOpacity onPress={() => router.push("/create/media-picker")} style={styles.uploadBtn}><Text style={styles.uploadBtnText}>Upload video</Text></TouchableOpacity>}
          </View>
        ) : <FlatList data={currentList} numColumns={3} scrollEnabled={false} keyExtractor={(i) => i.id} renderItem={renderVideo} contentContainerStyle={styles.videoGrid} />}
      </ScrollView>

      {/* SHARE — QR + scanner + small link to copy under button */}
      {showShare && (
        <View style={styles.shareOverlay}>
          <View style={styles.shareCard}>
            <View style={styles.shareTop}>
              <Text style={styles.shareTitle}>Share profile</Text>
              <TouchableOpacity onPress={() => setShowShare(false)} style={styles.shareClose}><Text style={styles.shareCloseText}>✕</Text></TouchableOpacity>
            </View>
            <View style={styles.qrBox}>
              <MaterialCommunityIcons name="qrcode" size={110} color="#000000" />
              <Text style={styles.qrName}>@{uid === "—" ? "you" : uid}</Text>
            </View>
            <TouchableOpacity onPress={scanQR} style={styles.scanBtn}>
              <MaterialCommunityIcons name="qrcode-scan" size={18} color="#FFFFFF" />
              <Text style={styles.scanBtnText}>Scan QR code</Text>
            </TouchableOpacity>
            <Text style={styles.shareLinkLabel}>Your profile link — tap to copy</Text>
            <TouchableOpacity onPress={copyShareLink} style={styles.shareLinkBox}>
              <Text style={styles.shareLinkText} numberOfLines={1}>{shareLink}</Text>
              <Text style={styles.copyText}>{copied ? "Copied ✓" : "Copy"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  bannerWrap: { height: 180, backgroundColor: "#111111", overflow: "hidden", position: "relative" },
  banner: { width: "100%", height: "100%" },
  bannerEmpty: { width: "100%", height: "100%", backgroundColor: "#0A0A0A" },
  bannerShade: { position: "absolute", top: 0, left: 0, right: 0, height: 56, backgroundColor: "rgba(0,0,0,0.25)" },
  bannerTopRow: { position: "absolute", top: 12, left: 12, right: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center", zIndex: 2 },
  iconGlass: { width: 38, height: 38, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center" },
  bannerMenu: { position: "absolute", top: 58, left: 12, backgroundColor: "rgba(0,0,0,0.85)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", borderRadius: 16, padding: 8, zIndex: 3, minWidth: 170 },
  bannerMenuBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 8 },
  bannerMenuText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  bannerTap: { position: "absolute", left: 0, right: 0, bottom: 18, alignItems: "center", zIndex: 1 },
  bannerText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  avatarWrap: { alignItems: "center", marginTop: -56, zIndex: 3 },
  avatarBtn: { width: 116, height: 116, borderRadius: 999, borderWidth: 4, borderColor: "#FFFFFF", overflow: "hidden", backgroundColor: "#1A1A1A", position: "relative" },
  avatar: { width: "100%", height: "100%" },
  avatarEmpty: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" },
  avatarLoading: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  avatarPlus: { position: "absolute", bottom: 4, right: 4, width: 28, height: 28, borderRadius: 999, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#000000" },
  avatarPlusText: { color: "#000000", fontSize: 18, fontWeight: "900", lineHeight: 20 },
  tapAvatar: { textAlign: "center", color: "#AAAAAA", fontSize: 13, marginTop: 10 },
  name: { textAlign: "center", color: "#FFFFFF", fontSize: 24, fontWeight: "900", marginTop: 8 },
  uid: { textAlign: "center", color: "#AAAAAA", fontSize: 14, marginTop: 4 },
  sectionLabel: { color: "#FFFFFF", fontSize: 16, fontWeight: "800", marginTop: 22, marginLeft: 18, marginBottom: 10 },
  bioGlass: { marginHorizontal: 18, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", overflow: "hidden" },
  bioInput: { color: "#FFFFFF", fontSize: 15, padding: 16, minHeight: 56 },
  famiBtn: { marginHorizontal: 18, marginTop: 10, backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 13, alignItems: "center" },
  famiBtnText: { color: "#000000", fontSize: 15, fontWeight: "900" },
  famiHint: { textAlign: "center", color: "#888888", fontSize: 12, marginTop: 8 },
  statsGlass: { flexDirection: "row", marginHorizontal: 18, marginTop: 18, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", paddingVertical: 14, overflow: "hidden" },
  stat: { flex: 1, alignItems: "center" },
  statNum: { color: "#FFFFFF", fontSize: 18, fontWeight: "900" },
  statLabel: { color: "#AAAAAA", fontSize: 12, fontWeight: "700", marginTop: 2 },
  statDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.15)" },
  emptySmall: { color: "#888888", fontSize: 13, marginLeft: 18 },
  viewersRow: { paddingLeft: 18, marginTop: 4 },
  viewer: { width: 64, alignItems: "center", marginRight: 12 },
  viewerAvatar: { width: 56, height: 56, borderRadius: 999 },
  viewerAvatarEmpty: { backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", alignItems: "center", justifyContent: "center" },
  viewerName: { color: "#FFFFFF", fontSize: 11, fontWeight: "700", marginTop: 6, textAlign: "center" },
  viewerTime: { color: "#888888", fontSize: 10 },
  realTabs: { flexDirection: "row", gap: 8, marginHorizontal: 18, marginTop: 18 },
  realTab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  realTabActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  realTabText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  realTabTextActive: { color: "#000000" },
  noVideos: { alignItems: "center", marginTop: 28, paddingHorizontal: 30 },
  noVideosTitle: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  noVideosSub: { color: "#AAAAAA", fontSize: 14, marginTop: 8, textAlign: "center" },
  uploadBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 20, paddingVertical: 12, marginTop: 14 },
  uploadBtnText: { color: "#000000", fontSize: 14, fontWeight: "900" },
  videoGrid: { paddingHorizontal: 12, paddingTop: 14 },
  videoCell: { flex: 1 / 3, aspectRatio: 0.75, padding: 3, position: "relative" },
  videoThumb: { width: "100%", height: "100%", borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)" },
  videoThumbEmpty: { alignItems: "center", justifyContent: "center" },
  videoLikes: { position: "absolute", bottom: 8, left: 8, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 6, paddingVertical: 3, borderRadius: 999 },
  videoLikesText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  shareOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.70)", alignItems: "center", justifyContent: "flex-end", padding: 18 },
  shareCard: { width: "100%", backgroundColor: "#111111", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", borderRadius: 24, padding: 18 },
  shareTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  shareTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "900" },
  shareClose: { width: 32, height: 32, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.10)", alignItems: "center", justifyContent: "center" },
  shareCloseText: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
  qrBox: { alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 18, paddingVertical: 18, marginTop: 16 },
  qrName: { color: "#000000", fontSize: 13, fontWeight: "800", marginTop: 8 },
  scanBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#000000", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", paddingVertical: 13, borderRadius: 999, marginTop: 12 },
  scanBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
  shareLinkLabel: { color: "#AAAAAA", fontSize: 12, fontWeight: "700", marginTop: 14, textAlign: "center" },
  shareLinkBox: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 12, marginTop: 8 },
  shareLinkText: { color: "#FFFFFF", fontSize: 13, flex: 1, marginRight: 8 },
  copyText: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
});