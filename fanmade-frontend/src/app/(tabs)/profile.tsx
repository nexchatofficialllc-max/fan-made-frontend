import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Clipboard from "expo-clipboard";
import { useVideoPlayer, VideoView } from "expo-video";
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

// If video has no thumbnail, pick any place from the video as thumbnail
function getThumb(item: VideoItem) {
  if (item.thumbnail) return item.thumbnail;
  if (item.uri && (item.uri.includes(".jpg") || item.uri.includes(".png") || item.uri.includes(".webp"))) return item.uri;
  // No thumbnail -> use video frame. We show video frame placeholder with play, the viewer loads the video frame.
  return null;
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
  const [bioEditing, setBioEditing] = useState(false);
  const [bioDraft, setBioDraft] = useState("");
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
  const [showSettings, setShowSettings] = useState(false);
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);
  const [openVideo, setOpenVideo] = useState<VideoItem | null>(null);
  const [likedPublic, setLikedPublic] = useState(true);
  const [repostFriendsOnly, setRepostFriendsOnly] = useState(true);
  const [showVideoShare, setShowVideoShare] = useState(false);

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
      if (profRes.status === "fulfilled" && profRes.value.ok) { const d: any = await profRes.value.json(); if (d.name) setName(d.name); if (d.uid) setUid(d.uid); if (d.bio) setBio(d.bio); if (d.banner) setBanner(d.banner); if (d.avatar) setAvatar(d.avatar); if (typeof d.fans === "number") setFanCount(d.fans); if (typeof d.totalLikes === "number") setLikeCount(d.totalLikes); if (typeof d.likedPublic === "boolean") setLikedPublic(d.likedPublic); if (typeof d.repostFriendsOnly === "boolean") setRepostFriendsOnly(d.repostFriendsOnly); }
    } catch {}
    setLoading(false);
  }
  async function pickBanner() {
    setShowSettings(false);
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
    if (!res.canceled) { setShowShare(false); Alert.alert("Scanned", "QR scan opened camera."); }
  }

  function openBioEdit() { setBioDraft(bio); setBioEditing(true); }
  async function saveBioDone() {
    setBio(bioDraft);
    setBioEditing(false);
    await fetch(`${API_URL}/profile/bio`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: USER_ID, bio: bioDraft }) }).catch(() => {});
  }
  function generateWithFami() {
    const next = FAMI_BIOS[bioIndex % FAMI_BIOS.length];
    setBioDraft(next);
    setBioIndex((i) => i + 1);
  }
  async function toggleLikedPrivacy() {
    const next = !likedPublic;
    setLikedPublic(next);
    await fetch(`${API_URL}/profile/privacy`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: USER_ID, likedPublic: next }) }).catch(() => {});
  }
  async function toggleRepostPrivacy() {
    const next = !repostFriendsOnly;
    setRepostFriendsOnly(next);
    await fetch(`${API_URL}/profile/privacy`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: USER_ID, repostFriendsOnly: next }) }).catch(() => {});
  }

  const currentList = tab === "videos" ? videos : tab === "reposts" ? reposts : liked;

  function renderVideo({ item }: { item: VideoItem }) {
    const thumb = getThumb(item);
    return (
      <TouchableOpacity style={styles.videoCell} onPress={() => setOpenVideo(item)}>
        {thumb ? (
          <Image source={{ uri: thumb }} style={styles.videoThumb} />
        ) : (
          <View style={[styles.videoThumb, styles.videoThumbEmpty]}>
            <Text style={styles.autoThumbText}>Auto</Text>
            <MaterialCommunityIcons name="play" size={26} color="#FFFFFF" />
          </View>
        )}
        <View style={styles.videoLikes}><MaterialCommunityIcons name="fire" size={12} color="#FF6A00" /><Text style={styles.videoLikesText}>{item.likes ?? 0}</Text></View>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* TOP — QR left, 3-line settings right */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => setShowShare(true)} style={styles.iconGlass}>
            <MaterialCommunityIcons name="qrcode-scan" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowSettings((s) => !s)} style={styles.iconGlass}>
            <MaterialCommunityIcons name="menu" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        {showSettings && (
          <View style={styles.settingsMenu}>
            <TouchableOpacity onPress={pickBanner} style={styles.settingsBtn}>
              <MaterialCommunityIcons name="image-plus" size={18} color="#FFFFFF" />
              <Text style={styles.settingsText}>{banner ? "Change banner" : "Upload banner"}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setShowSettings(false); router.push("/(tabs)/profile/edit"); }} style={styles.settingsBtn}>
              <MaterialCommunityIcons name="pencil" size={18} color="#FFFFFF" />
              <Text style={styles.settingsText}>Edit profile</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setShowSettings(false); router.push("/settings"); }} style={styles.settingsBtn}>
              <MaterialCommunityIcons name="cog" size={18} color="#FFFFFF" />
              <Text style={styles.settingsText}>Settings</Text>
            </TouchableOpacity>
          </View>
        )}
        {/* BANNER */}
        <View style={styles.bannerWrap}>
          {banner ? <Image key={banner} source={{ uri: banner }} style={styles.banner} resizeMode="cover" /> : <View style={styles.bannerEmpty} />}
          <TouchableOpacity onPress={pickBanner} style={styles.bannerTap} activeOpacity={0.9}>
            {uploadingBanner ? <ActivityIndicator color="#FFFFFF" /> : !banner ? <Text style={styles.bannerText}>Tap to upload banner</Text> : null}
          </TouchableOpacity>
        </View>
        {/* AVATAR — small, overlapping banner, NOT inside */}
        <View style={styles.avatarWrap}>
          <View style={styles.avatarBox}>
            <TouchableOpacity onPress={() => avatar && setShowAvatarPreview(true)} activeOpacity={0.9} style={styles.avatarBtn}>
              {avatar ? <Image key={avatar} source={{ uri: avatar }} style={styles.avatar} /> : <View style={styles.avatarEmpty}><MaterialCommunityIcons name="account" size={30} color="#FFFFFF" /></View>}
              {uploadingAvatar && <View style={styles.avatarLoading}><ActivityIndicator color="#FFFFFF" /></View>}
            </TouchableOpacity>
            {/* + = upload only */}
            <TouchableOpacity onPress={pickAvatar} style={styles.avatarPlus}>
              <Text style={styles.avatarPlusText}>+</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.tapAvatar}>{uploadingAvatar ? "Uploading..." : "Tap avatar to preview • Tap + to upload"}</Text>
        </View>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.uid}>UID: {uid}</Text>

        {/* BIO — press bio to type, Done left, Generate with Fami right up */}
        <Text style={styles.sectionLabel}>Bio</Text>
        {!bioEditing ? (
          <TouchableOpacity onPress={openBioEdit} style={styles.bioGlass}>
            <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
            <Text style={styles.bioText}>{bio || "Tap to write your bio..."}</Text>
            <Text style={styles.bioTapHint}>Tap to edit</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.bioEditBox}>
            <View style={styles.bioEditTop}>
              <TouchableOpacity onPress={saveBioDone} style={styles.doneBtn}>
                <Text style={styles.doneBtnText}>Done</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={generateWithFami} style={styles.famiBtnSmall}>
                <Text style={styles.famiBtnSmallText}>✦ Generate with Fami</Text>
              </TouchableOpacity>
            </View>
            <BlurView intensity={30} tint="dark" style={styles.bioGlassEdit}>
              <TextInput value={bioDraft} onChangeText={setBioDraft} placeholder="Type what you want..." placeholderTextColor="#AAAAAA" style={styles.bioInput} multiline autoFocus />
            </BlurView>
          </View>
        )}

        <View style={styles.statsGlass}>
          <View style={styles.stat}><Text style={styles.statNum}>{creatorCount}</Text><Text style={styles.statLabel}>Creator</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.stat}><Text style={styles.statNum}>{likeCount}</Text><Text style={styles.statLabel}>Like</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.stat}><Text style={styles.statNum}>{fanCount}</Text><Text style={styles.statLabel}>Fan</Text></View>
        </View>

        {/* PRIVACY — your right */}
        <View style={styles.privacyBox}>
          <View style={styles.privacyRow}>
            <View>
              <Text style={styles.privacyTitle}>Liked videos</Text>
              <Text style={styles.privacySub}>{likedPublic ? "Public — everyone can see" : "Private — only you"}</Text>
            </View>
            <TouchableOpacity onPress={toggleLikedPrivacy} style={[styles.toggle, likedPublic && styles.toggleOn]}>
              <Text style={styles.toggleText}>{likedPublic ? "Public" : "Private"}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.privacyDivider} />
          <View style={styles.privacyRow}>
            <View>
              <Text style={styles.privacyTitle}>Reposts</Text>
              <Text style={styles.privacySub}>{repostFriendsOnly ? "Friends only can see what you repost" : "Everyone can see"}</Text>
            </View>
            <TouchableOpacity onPress={toggleRepostPrivacy} style={[styles.toggle, repostFriendsOnly && styles.toggleOn]}>
              <Text style={styles.toggleText}>{repostFriendsOnly ? "Friends" : "Everyone"}</Text>
            </TouchableOpacity>
          </View>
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
          {([{ key: "videos", label: "Videos", icon: "play-box-multiple" }, { key: "reposts", label: "Reposts", icon: "repeat" }, { key: "liked", label: "Liked", icon: "fire" }] as const).map((tb) => (
            <TouchableOpacity key={tb.key} onPress={() => setTab(tb.key)} style={[styles.realTab, tab === tb.key && styles.realTabActive]}>
              <MaterialCommunityIcons name={tb.icon as any} size={18} color={tab === tb.key ? "#000000" : "#FFFFFF"} />
              <Text style={[styles.realTabText, tab === tb.key && styles.realTabTextActive]}>{tb.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {!likedPublic && tab === "liked" && (
          <Text style={styles.privateNote}>🔒 Your liked videos are private — only you can see them.</Text>
        )}
        {repostFriendsOnly && tab === "reposts" && (
          <Text style={styles.privateNote}>👥 Your reposts are friends only.</Text>
        )}
        {currentList.length === 0 ? (
          <View style={styles.noVideos}><Text style={styles.noVideosTitle}>No {tab} yet</Text><Text style={styles.noVideosSub}>{tab === "videos" ? "Upload your first video to Loopa." : tab === "reposts" ? "Videos you repost will show here — friends only." : "Videos you like will show here."}</Text>
            {tab === "videos" && <TouchableOpacity onPress={() => router.push("/create/media-picker")} style={styles.uploadBtn}><Text style={styles.uploadBtnText}>Upload video</Text></TouchableOpacity>}
          </View>
        ) : <FlatList data={currentList} numColumns={3} scrollEnabled={false} keyExtractor={(i) => i.id} renderItem={renderVideo} contentContainerStyle={styles.videoGrid} />}
      </ScrollView>

      {/* AVATAR PREVIEW — tap avatar to preview, not upload */}
      <Modal visible={showAvatarPreview} transparent animationType="fade" onRequestClose={() => setShowAvatarPreview(false)}>
        <Pressable style={styles.previewOverlay} onPress={() => setShowAvatarPreview(false)}>
          {avatar && <Image source={{ uri: avatar }} style={styles.previewImage} resizeMode="contain" />}
          <Text style={styles.previewHint}>Tap anywhere to close • Tap + on profile to upload</Text>
        </Pressable>
      </Modal>

      {/* PROFILE VIDEO PLACE — only this user's videos, NOT Home feed */}
      <Modal visible={!!openVideo} animationType="slide" onRequestClose={() => setOpenVideo(null)}>
        <View style={styles.videoPlace}>
          <View style={styles.videoPlaceTop}>
            <TouchableOpacity onPress={() => setOpenVideo(null)} style={styles.videoPlaceClose}><Text style={styles.videoPlaceCloseText}>✕</Text></TouchableOpacity>
            <Text style={styles.videoPlaceTitle}>Your video • Profile only</Text>
            <TouchableOpacity onPress={() => setShowVideoShare(true)} style={styles.videoPlaceShare}><MaterialCommunityIcons name="share-variant" size={20} color="#FFFFFF" /></TouchableOpacity>
          </View>
          {openVideo && (
            <View style={styles.videoPlacePlayer}>
              <Text style={styles.videoPlaceName}>{openVideo.title || "Loopa video"}</Text>
              <Text style={styles.videoPlaceSub}>Tap share to see Download • Repost • Friends • Other apps</Text>
            </View>
          )}
          {/* VIDEO SHARE — Download + Repost close together */}
          {showVideoShare && (
            <View style={styles.videoShareBox}>
              <Text style={styles.videoShareTitle}>Share this video</Text>
              <View style={styles.videoShareRow}>
                <TouchableOpacity style={styles.shareBigBtn} onPress={() => { setShowVideoShare(false); Alert.alert("Download", "Video will download to your phone."); }}>
                  <MaterialCommunityIcons name="download" size={20} color="#000000" />
                  <Text style={styles.shareBigBtnText}>Download</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.repostBtn} onPress={() => { setShowVideoShare(false); Alert.alert("Reposted", "Reposted — friends only can see it."); }}>
                  <MaterialCommunityIcons name="repeat" size={20} color="#FFFFFF" />
                  <Text style={styles.repostBtnText}>Repost</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.shareRowBtn} onPress={() => { setShowVideoShare(false); Alert.alert("Friends", "Share to your friends list."); }}>
                <MaterialCommunityIcons name="account-group" size={20} color="#FFFFFF" />
                <Text style={styles.shareRowBtnText}>Share to your friends</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.shareRowBtn} onPress={() => { setShowVideoShare(false); Alert.alert("Share", "Share to different apps."); }}>
                <MaterialCommunityIcons name="share-variant-outline" size={20} color="#FFFFFF" />
                <Text style={styles.shareRowBtnText}>Share to different apps</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowVideoShare(false)}><Text style={styles.videoShareCancel}>Cancel</Text></TouchableOpacity>
            </View>
          )}
          {!showVideoShare && (
            <TouchableOpacity style={styles.videoPlaceShareBar} onPress={() => setShowVideoShare(true)}>
              <Text style={styles.videoPlaceShareBarText}>Share • Download • Repost</Text>
            </TouchableOpacity>
          )}
        </View>
      </Modal>

      {/* SHARE PROFILE — QR + scanner + small link to copy under button */}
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
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  iconGlass: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  settingsMenu: { marginHorizontal: 16, backgroundColor: "#111111", borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", padding: 6, marginBottom: 8 },
  settingsBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 10 },
  settingsText: { color: "#FFFFFF", fontSize: 14 },
  bannerWrap: { height: 150, marginHorizontal: 16, borderRadius: 18, overflow: "hidden", backgroundColor: "#141414", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  banner: { width: "100%", height: "100%" },
  bannerEmpty: { flex: 1, backgroundColor: "#141414" },
  bannerTap: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  bannerText: { color: "#CCCCCC", fontSize: 14 },
  avatarWrap: { paddingHorizontal: 20, marginTop: -34, marginBottom: 8 },
  avatarBox: { width: 72, height: 72 },
  avatarBtn: { width: 68, height: 68, borderRadius: 34, overflow: "hidden", borderWidth: 2, borderColor: "#000000", backgroundColor: "#222222" },
  avatar: { width: "100%", height: "100%" },
  avatarEmpty: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarLoading: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  avatarPlus: { position: "absolute", right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#000000" },
  avatarPlusText: { color: "#000000", fontSize: 18, fontWeight: "800", lineHeight: 20 },
  tapAvatar: { color: "#888888", fontSize: 11, marginTop: 6 },
  name: { color: "#FFFFFF", fontSize: 20, fontWeight: "800", paddingHorizontal: 20, marginTop: 4 },
  uid: { color: "#999999", fontSize: 12, paddingHorizontal: 20, marginTop: 2 },
  sectionLabel: { color: "#AAAAAA", fontSize: 12, fontWeight: "700", paddingHorizontal: 20, marginTop: 16, marginBottom: 8 },
  bioGlass: { marginHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.08)", padding: 12, overflow: "hidden" },
  bioText: { color: "#FFFFFF", fontSize: 14, lineHeight: 20 },
  bioTapHint: { color: "#777777", fontSize: 11, marginTop: 6 },
  bioEditBox: { marginHorizontal: 16 },
  bioEditTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  doneBtn: { backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  doneBtnText: { color: "#000000", fontSize: 14, fontWeight: "800" },
  famiBtnSmall: { backgroundColor: "#222222", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  famiBtnSmallText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  bioGlassEdit: { borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden", minHeight: 84 },
  bioInput: { color: "#FFFFFF", fontSize: 14, lineHeight: 20, padding: 12, minHeight: 84, textAlignVertical: "top" },
  statsGlass: { flexDirection: "row", marginHorizontal: 16, marginTop: 16, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", borderRadius: 16, paddingVertical: 14 },
  stat: { flex: 1, alignItems: "center" },
  statNum: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  statLabel: { color: "#AAAAAA", fontSize: 12, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.12)" },
  privacyBox: { marginHorizontal: 16, marginTop: 12, backgroundColor: "#111111", borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", borderRadius: 14, paddingHorizontal: 12 },
  privacyRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12 },
  privacyTitle: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  privacySub: { color: "#999999", fontSize: 11, marginTop: 2 },
  toggle: { backgroundColor: "#222222", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  toggleOn: { backgroundColor: "#FFFFFF" },
  toggleText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  privacyDivider: { height: 1, backgroundColor: "rgba(255,255,255,0.10)" },
  viewersRow: { paddingHorizontal: 16 },
  viewer: { width: 62, alignItems: "center", marginRight: 10 },
  viewerAvatar: { width: 48, height: 48, borderRadius: 24 },
  viewerAvatarEmpty: { backgroundColor: "#222222", alignItems: "center", justifyContent: "center" },
  viewerName: { color: "#FFFFFF", fontSize: 11, marginTop: 4 },
  viewerTime: { color: "#777777", fontSize: 10 },
  emptySmall: { color: "#777777", fontSize: 12, paddingHorizontal: 20 },
  realTabs: { flexDirection: "row", marginHorizontal: 16, marginTop: 16, backgroundColor: "#111111", borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", borderRadius: 14, padding: 4 },
  realTab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 9, borderRadius: 10 },
  realTabActive: { backgroundColor: "#FFFFFF" },
  realTabText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  realTabTextActive: { color: "#000000" },
  privateNote: { color: "#AAAAAA", fontSize: 12, paddingHorizontal: 20, marginTop: 8 },
  // Fix — keep toggle text readable when ON
  toggleOn: { backgroundColor: "#333333", borderColor: "#FFFFFF" },
  noVideos: { alignItems: "center", paddingHorizontal: 20, paddingVertical: 28 },
  noVideosTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  noVideosSub: { color: "#999999", fontSize: 12, textAlign: "center", marginTop: 6, lineHeight: 18 },
  uploadBtn: { backgroundColor: "#FFFFFF", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20, marginTop: 12 },
  uploadBtnText: { color: "#000000", fontSize: 13, fontWeight: "800" },
  videoGrid: { paddingHorizontal: 16, paddingTop: 12, gap: 6 },
  videoCell: { flex: 1 / 3, aspectRatio: 0.75, borderRadius: 10, overflow: "hidden", backgroundColor: "#141414", margin: 3 },
  videoThumb: { width: "100%", height: "100%" },
  videoThumbEmpty: { backgroundColor: "#1A1A1A", alignItems: "center", justifyContent: "center", gap: 4 },
  autoThumbText: { color: "#888888", fontSize: 10, fontWeight: "700" },
  videoLikes: { position: "absolute", left: 6, bottom: 6, flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 6, paddingVertical: 3, borderRadius: 10 },
  videoLikesText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  previewOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.9)", alignItems: "center", justifyContent: "center", padding: 20 },
  previewImage: { width: 300, height: 300, borderRadius: 150 },
  previewHint: { color: "#AAAAAA", fontSize: 12, marginTop: 16, textAlign: "center" },
  videoPlace: { flex: 1, backgroundColor: "#000000", paddingTop: 50 },
  videoPlaceTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  videoPlaceClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" },
  videoPlaceCloseText: { color: "#FFFFFF", fontSize: 16 },
  videoPlaceTitle: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  videoPlaceShare: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" },
  videoPlacePlayer: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  videoPlaceName: { color: "#FFFFFF", fontSize: 18, fontWeight: "800", textAlign: "center" },
  videoPlaceSub: { color: "#999999", fontSize: 12, textAlign: "center", marginTop: 8, lineHeight: 18 },
  videoShareBox: { marginHorizontal: 16, marginBottom: 20, backgroundColor: "#111111", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", borderRadius: 16, padding: 14 },
  videoShareTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "800", marginBottom: 12 },
  videoShareRow: { flexDirection: "row", gap: 10 },
  shareBigBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#FFFFFF", paddingVertical: 12, borderRadius: 12 },
  shareBigBtnText: { color: "#000000", fontSize: 14, fontWeight: "800" },
  repostBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#222222", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", paddingVertical: 12, borderRadius: 12 },
  repostBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  shareRowBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12 },
  shareRowBtnText: { color: "#FFFFFF", fontSize: 14 },
  videoShareCancel: { color: "#999999", fontSize: 13, textAlign: "center", marginTop: 6 },
  videoPlaceShareBar: { marginHorizontal: 16, marginBottom: 20, backgroundColor: "#FFFFFF", paddingVertical: 13, borderRadius: 20, alignItems: "center" },
  videoPlaceShareBarText: { color: "#000000", fontSize: 14, fontWeight: "800" },
  shareOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.7)", alignItems: "center", justifyContent: "flex-end", padding: 16, paddingBottom: 32 },
  shareCard: { width: "100%", backgroundColor: "#111111", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", borderRadius: 20, padding: 16 },
  shareTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  shareTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  shareClose: { width: 30, height: 30, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" },
  shareCloseText: { color: "#FFFFFF", fontSize: 14 },
  qrBox: { alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 14, paddingVertical: 16, marginTop: 14 },
  qrName: { color: "#000000", fontSize: 13, fontWeight: "700", marginTop: 8 },
  scanBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#222222", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", paddingVertical: 12, borderRadius: 12, marginTop: 12 },
  scanBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  shareLinkLabel: { color: "#AAAAAA", fontSize: 12, marginTop: 14, marginBottom: 6 },
  shareLinkBox: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  shareLinkText: { color: "#FFFFFF", fontSize: 12, flex: 1 },
  copyText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800", marginLeft: 8 },
});