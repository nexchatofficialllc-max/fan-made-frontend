// app/(tabs)/profile.tsx — Bubble Liquid Glass — Piece 1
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
import * as VideoThumbnails from "expo-video-thumbnails";

const API_URL = "https://fan-made-backend.nexchatofficialllc.workers.dev";
const USER_ID = "current-user-id";

type VideoItem = { id: string; uri: string; thumbnail?: string; likes?: number; title?: string };
type Viewer = { id: string; name: string; avatar?: string; time?: string };

// Bubble + Liquid + Glass — no flat
function BubbleGlass({ children, style }: any) {
  return (
    <View style={[styles.bubble, style]}>
      <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={styles.bubbleShine} />
      <View style={styles.bubbleContent}>{children}</View>
    </View>
  );
}
async function uploadImageToR2(localUri: string, folder: "avatars" | "banners"): Promise<string> {
  const base64 = await FileSystem.readAsStringAsync(localUri, { encoding: FileSystem.EncodingType.Base64 });
  const res = await fetch(`${API_URL}/upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileBase64: base64, fileName: `${folder}-${USER_ID}-${Date.now()}.jpg`, folder, userId: USER_ID, contentType: "image/jpeg" }),
  });
  const text = await res.text();
  let data: any = {};
  try { data = JSON.parse(text); } catch {}
  const url = data.url || data.publicUrl || (data.key ? `${API_URL}/file/${data.key}` : null);
  if (!url) throw new Error("No url from Worker");
  return url;
}

// Thumbnail — image = itself, video = frame at 1 sec
const thumbCache: Record<string, string> = {};
function AutoThumb({ item }: { item: VideoItem }) {
  const [thumb, setThumb] = useState<string | null>(item.thumbnail || null);
  useEffect(() => {
    let alive = true;
    async function make() {
      if (item.thumbnail) return;
      if (thumbCache[item.id]) { setThumb(thumbCache[item.id]); return; }
      if (item.uri.includes(".jpg") || item.uri.includes(".png") || item.uri.includes(".webp")) { thumbCache[item.id] = item.uri; setThumb(item.uri); return; }
      // Try many parts of video — never leave it black
      const tries = [500, 1000, 2000, 3000, 5000];
      for (const t of tries) {
        try {
          const res = await VideoThumbnails.getThumbnailAsync(item.uri, { time: t });
          if (alive && res.uri) { thumbCache[item.id] = res.uri; setThumb(res.uri); return; }
        } catch {}
        if (!alive) return;
      }
    }
    make();
    return () => { alive = false; };
  }, [item.id]);
  if (thumb) return <Image source={{ uri: thumb }} style={styles.videoThumb} />;
  // No black — bubble grey + play, while it tries again
  return (
    <View style={[styles.videoThumb, styles.videoThumbEmpty, { backgroundColor: "#2A2A2A" }]}>
      <Text style={styles.autoThumbText}>Loopa</Text>
      <MaterialCommunityIcons name="play" size={26} color="#FFFFFF" />
    </View>
  );
}

function ProfileVideoPlayer({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => { p.loop = true; p.play(); });
  return <VideoView style={styles.videoPlayer} player={player} allowsFullscreen allowsPictureInPicture contentFit="contain" nativeControls />;
}
export default function Profile() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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

  
  async function pickBanner() {
    setShowSettings(false);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8, allowsEditing: true, aspect: [16, 9] });
    if (res.canceled || !res.assets[0]) return;
    const old = banner;
    setUploadingBanner(true);
    try {
      const url = await uploadImageToR2(res.assets[0].uri, "banners");
      setBanner(url);
      await fetch(`${API_URL}/profile/banner`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: USER_ID, banner: url }) });
    } catch (e: any) { setBanner(old); Alert.alert("Upload failed", e?.message || "Unknown"); }
    setUploadingBanner(false);
  }

  async function pickAvatar() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8, allowsEditing: true, aspect: [1, 1] });
    if (res.canceled || !res.assets[0]) return;
    const old = avatar;
    setUploadingAvatar(true);
    try {
      const url = await uploadImageToR2(res.assets[0].uri, "avatars");
      setAvatar(url);
      await fetch(`${API_URL}/profile/avatar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: USER_ID, avatar: url }) });
    } catch (e: any) { setAvatar(old); Alert.alert("Upload failed", e?.message || "Unknown"); }
    setUploadingAvatar(false);
  }
  async function loadRealProfile() {
    setLoading(true);
    try {
      const [vRes, rRes, lRes, viewRes, profRes, followingRes, followersRes] = await Promise.allSettled([
        fetch(`${API_URL}/videos?userId=${USER_ID}`),
        fetch(`${API_URL}/reposts?userId=${USER_ID}`),
        fetch(`${API_URL}/likes?userId=${USER_ID}`),
        fetch(`${API_URL}/profile-views?userId=${USER_ID}`),
        fetch(`${API_URL}/profile?userId=${USER_ID}`),
        fetch(`${API_URL}/following?userId=${USER_ID}`),
        fetch(`${API_URL}/followers?userId=${USER_ID}`),
      ]);
      if (vRes.status === "fulfilled" && vRes.value.ok) { const d: any = await vRes.value.json(); const list = Array.isArray(d) ? d : d.videos ?? []; setVideos(list); }
      if (rRes.status === "fulfilled" && rRes.value.ok) { const d: any = await rRes.value.json(); setReposts(Array.isArray(d) ? d : d.reposts ?? []); }
      if (lRes.status === "fulfilled" && lRes.value.ok) { const d: any = await lRes.value.json(); const list = Array.isArray(d) ? d : d.likes ?? []; setLiked(list); setLikeCount(list.reduce((s: number, v: any) => s + (v.likes ?? 1), 0)); }
      if (viewRes.status === "fulfilled" && viewRes.value.ok) { const d: any = await viewRes.value.json(); const list = Array.isArray(d) ? d : d.viewers ?? []; setViewers(list); }
      // Creator = people YOU follow
      if (followingRes.status === "fulfilled" && followingRes.value.ok) { const d: any = await followingRes.value.json(); const list = Array.isArray(d) ? d : d.following ?? []; setCreatorCount(list.length); }
      // Fan = people who follow YOU
      if (followersRes.status === "fulfilled" && followersRes.value.ok) { const d: any = await followersRes.value.json(); const list = Array.isArray(d) ? d : d.followers ?? []; setFanCount(list.length); }
      if (profRes.status === "fulfilled" && profRes.value.ok) { const d: any = await profRes.value.json(); if (d.name) setName(d.name); if (d.uid) setUid(d.uid); if (d.bio) setBio(d.bio); if (d.banner) setBanner(d.banner); if (d.avatar) setAvatar(d.avatar); if (typeof d.fans === "number") setFanCount(d.fans); if (typeof d.following === "number") setCreatorCount(d.following); if (typeof d.totalLikes === "number") setLikeCount(d.totalLikes); if (typeof d.likedPublic === "boolean") setLikedPublic(d.likedPublic); if (typeof d.repostFriendsOnly === "boolean") setRepostFriendsOnly(d.repostFriendsOnly); }
    } catch {}
    setLoading(false);
  }
  async function copyShareLink() { await Clipboard.setStringAsync(shareLink); setCopied(true); setTimeout(() => setCopied(false), 2000); }
  async function scanQR() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { Alert.alert("Camera needed", "Allow camera to scan QR"); return; }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!res.canceled) { setShowShare(false); Alert.alert("Scanned", "QR scan opened camera."); }
  }

  function openBioEdit() { setBioDraft(bio); setBioEditing(true); }
  async function saveBioDone() {
    setBio(bioDraft); setBioEditing(false);
    await fetch(`${API_URL}/profile/bio`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: USER_ID, bio: bioDraft }) }).catch(() => {});
  }
  function generateWithFami() {
    const bios = ["Creating moments that feel like Loopa. Follow for more.", "Video lover. Reposting what I love. Creating what I feel.", "New here, making my own lane. Watch, like, follow."];
    setBioDraft(bios[bioIndex % bios.length]); setBioIndex((i) => i + 1);
  }
  async function toggleLikedPrivacy() {
    const next = !likedPublic; setLikedPublic(next);
    await fetch(`${API_URL}/profile/privacy`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: USER_ID, likedPublic: next }) }).catch(() => {});
  }
  async function toggleRepostPrivacy() {
    const next = !repostFriendsOnly; setRepostFriendsOnly(next);
    await fetch(`${API_URL}/profile/privacy`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: USER_ID, repostFriendsOnly: next }) }).catch(() => {});
  }

  const currentList = tab === "videos" ? videos : tab === "reposts" ? reposts : liked;
  function renderVideo({ item }: { item: VideoItem }) {
    return (
      <TouchableOpacity style={[styles.videoCell, { borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.28)", overflow: "hidden", shadowColor: "#FFFFFF", shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 5 }]} onPress={() => { setShowVideoShare(false); setOpenVideo(item); }}>
        <AutoThumb item={item} />
        <View style={styles.videoLikes}><MaterialCommunityIcons name="fire" size={12} color="#FF6A00" /><Text style={styles.videoLikesText}>{item.likes ?? 0}</Text></View>
        <View style={{ position: "absolute", top: 0, left: 8, right: 8, height: 18, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.14)" }} />
      </TouchableOpacity>
    );
  }
  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* TOP — QR left, 3-line right */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => setShowShare(true)} style={styles.iconGlass}>
            <MaterialCommunityIcons name="qrcode-scan" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowSettings((s) => !s)} style={styles.iconGlass}>
            <MaterialCommunityIcons name="menu" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        {showSettings && (
          <BubbleGlass style={{ marginHorizontal: 16, marginBottom: 8 }}>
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
          </BubbleGlass>
        )}
        {/* BANNER — Bubble */}
        <BubbleGlass style={{ marginHorizontal: 16, padding: 0, overflow: "hidden" }}>
          <View style={{ height: 150 }}>
            {banner ? <Image key={banner} source={{ uri: banner }} style={styles.banner} resizeMode="cover" /> : <View style={styles.bannerEmpty} />}
            <TouchableOpacity onPress={pickBanner} style={styles.bannerTap} activeOpacity={0.9}>
              {uploadingBanner ? <ActivityIndicator color="#FFFFFF" /> : !banner ? <Text style={styles.bannerText}>Tap to upload banner</Text> : null}
            </TouchableOpacity>
          </View>
        </BubbleGlass>
        {/* AVATAR — small, overlapping, NOT inside banner */}
        <View style={styles.avatarWrap}>
          <View style={[styles.avatarBox, { shadowColor: "#FFFFFF", shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8 }]}>
            <TouchableOpacity onPress={() => avatar && setShowAvatarPreview(true)} activeOpacity={0.9} style={[styles.avatarBtn, { borderWidth: 2, borderColor: "rgba(255,255,255,0.6)" }]}>
              {avatar ? <Image key={avatar} source={{ uri: avatar }} style={styles.avatar} /> : <View style={styles.avatarEmpty}><MaterialCommunityIcons name="account" size={30} color="#FFFFFF" /></View>}
              {uploadingAvatar && <View style={styles.avatarLoading}><ActivityIndicator color="#FFFFFF" /></View>}
            </TouchableOpacity>
            <TouchableOpacity onPress={pickAvatar} style={styles.avatarPlus}>
              <Text style={styles.avatarPlusText}>+</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.tapAvatar}>{uploadingAvatar ? "Uploading..." : "Tap avatar to preview • Tap + to upload"}</Text>
        </View>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.uid}>UID: {uid}</Text>

        {/* BIO — Bubble */}
        <Text style={styles.sectionLabel}>Bio</Text>
        {!bioEditing ? (
          <BubbleGlass style={{ marginHorizontal: 16 }}>
            <TouchableOpacity onPress={openBioEdit}>
              <Text style={styles.bioText}>{bio || "Tap to write your bio..."}</Text>
              <Text style={styles.bioTapHint}>Tap to edit</Text>
            </TouchableOpacity>
          </BubbleGlass>
        ) : (
          <BubbleGlass style={{ marginHorizontal: 16 }}>
            <View style={styles.bioEditTop}>
              <TouchableOpacity onPress={saveBioDone} style={styles.doneBtn}><Text style={styles.doneBtnText}>Done</Text></TouchableOpacity>
              <TouchableOpacity onPress={generateWithFami} style={styles.famiBtnSmall}><Text style={styles.famiBtnSmallText}>✦ Generate with Fami</Text></TouchableOpacity>
            </View>
            <TextInput value={bioDraft} onChangeText={setBioDraft} placeholder="Type what you want..." placeholderTextColor="#AAAAAA" style={styles.bioInput} multiline autoFocus />
          </BubbleGlass>
        )}

        {/* STATS — Bubble */}
        <BubbleGlass style={{ marginHorizontal: 16, marginTop: 16 }}>
          <View style={{ flexDirection: "row" }}>
            <View style={styles.stat}><Text style={styles.statNum}>{creatorCount}</Text><Text style={styles.statLabel}>Creator</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.stat}><Text style={styles.statNum}>{likeCount}</Text><Text style={styles.statLabel}>Like</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.stat}><Text style={styles.statNum}>{fanCount}</Text><Text style={styles.statLabel}>Fan</Text></View>
          </View>
        </BubbleGlass>

        {/* PRIVACY — Bubble */}
        <BubbleGlass style={{ marginHorizontal: 16, marginTop: 12 }}>
          <View style={styles.privacyRow}>
            <View><Text style={styles.privacyTitle}>Liked videos</Text><Text style={styles.privacySub}>{likedPublic ? "Public — everyone can see" : "Private — only you"}</Text></View>
            <TouchableOpacity onPress={toggleLikedPrivacy} style={[styles.toggle, likedPublic && styles.toggleOn]}><Text style={styles.toggleText}>{likedPublic ? "Public" : "Private"}</Text></TouchableOpacity>
          </View>
          <View style={styles.privacyDivider} />
          <View style={styles.privacyRow}>
            <View><Text style={styles.privacyTitle}>Reposts</Text><Text style={styles.privacySub}>{repostFriendsOnly ? "Friends only can see what you repost" : "Everyone can see"}</Text></View>
            <TouchableOpacity onPress={toggleRepostPrivacy} style={[styles.toggle, repostFriendsOnly && styles.toggleOn]}><Text style={styles.toggleText}>{repostFriendsOnly ? "Friends" : "Everyone"}</Text></TouchableOpacity>
          </View>
        </BubbleGlass>
        <Text style={styles.sectionLabel}>Viewed your account</Text>
        {viewers.length === 0 ? <Text style={styles.emptySmall}>{loading ? "Loading..." : "No views yet"}</Text> : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.viewersRow}>
            {viewers.map((v) => (
              <TouchableOpacity key={v.id} style={styles.viewer} onPress={() => router.push({ pathname: "/(tabs)/profile", params: { userId: v.id } })}>
                <View style={{ borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", padding: 2, backgroundColor: "rgba(255,255,255,0.08)" }}>
                  {v.avatar ? <Image source={{ uri: v.avatar }} style={styles.viewerAvatar} /> : <View style={[styles.viewerAvatar, styles.viewerAvatarEmpty]}><MaterialCommunityIcons name="account" size={20} color="#FFFFFF" /></View>}
                </View>
                <Text style={styles.viewerName} numberOfLines={1}>{v.name}</Text>
                {!!v.time && <Text style={styles.viewerTime}>{v.time}</Text>}
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
        {/* TABS — Bubble */}
        <BubbleGlass style={{ marginHorizontal: 16, marginTop: 16 }}>
          <View style={{ flexDirection: "row" }}>
            {([{ key: "videos", label: "Videos", icon: "play-box-multiple" }, { key: "reposts", label: "Reposts", icon: "repeat" }, { key: "liked", label: "Liked", icon: "fire" }] as const).map((tb) => (
              <TouchableOpacity key={tb.key} onPress={() => setTab(tb.key)} style={[styles.realTab, tab === tb.key && styles.realTabActive]}>
                <MaterialCommunityIcons name={tb.icon as any} size={18} color={tab === tb.key ? "#000000" : "#FFFFFF"} />
                <Text style={[styles.realTabText, tab === tb.key && styles.realTabTextActive]}>{tb.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </BubbleGlass>
        {!likedPublic && tab === "liked" && <Text style={styles.privateNote}>🔒 Your liked videos are private — only you can see them.</Text>}
        {repostFriendsOnly && tab === "reposts" && <Text style={styles.privateNote}>👥 Your reposts are friends only.</Text>}

        {currentList.length === 0 ? (
          <View style={styles.noVideos}><Text style={styles.noVideosTitle}>No {tab} yet</Text><Text style={styles.noVideosSub}>{tab === "videos" ? "Upload your first video to Loopa." : tab === "reposts" ? "Videos you repost will show here — friends only." : "Videos you like will show here."}</Text>
            {tab === "videos" && <TouchableOpacity onPress={() => router.push("/create/media-picker")} style={styles.uploadBtn}><Text style={styles.uploadBtnText}>Upload video</Text></TouchableOpacity>}
          </View>
        ) : <FlatList data={currentList} numColumns={3} scrollEnabled={false} keyExtractor={(i) => i.id} renderItem={renderVideo} contentContainerStyle={styles.videoGrid} />}
      </ScrollView>
      {/* AVATAR PREVIEW — tap avatar to preview */}
      <Modal visible={showAvatarPreview} transparent animationType="fade" onRequestClose={() => setShowAvatarPreview(false)}>
        <Pressable style={styles.previewOverlay} onPress={() => setShowAvatarPreview(false)}>
          {avatar && <Image source={{ uri: avatar }} style={styles.previewImage} resizeMode="contain" />}
          <Text style={styles.previewHint}>Tap anywhere to close • Tap + on profile to upload</Text>
        </Pressable>
      </Modal>

      {/* PROFILE VIDEO PLACE — plays HERE only, NOT Home */}
      <Modal visible={!!openVideo} animationType="slide" onRequestClose={() => setOpenVideo(null)}>
        <View style={styles.videoPlace}>
          <View style={styles.videoPlaceTop}>
            <TouchableOpacity onPress={() => setOpenVideo(null)} style={styles.videoPlaceClose}><Text style={styles.videoPlaceCloseText}>✕</Text></TouchableOpacity>
            <Text style={styles.videoPlaceTitle}>Profile video • Not Home</Text>
            <TouchableOpacity onPress={() => setShowVideoShare(true)} style={styles.videoPlaceShare}><MaterialCommunityIcons name="share-variant" size={20} color="#FFFFFF" /></TouchableOpacity>
          </View>
          {openVideo && (
            <View style={styles.videoPlacePlayer}>
              <ProfileVideoPlayer key={openVideo.uri} uri={openVideo.uri} />
              <Text style={styles.videoPlaceName}>{openVideo.title || "Loopa video"}</Text>
              <Text style={styles.videoPlaceSub}>Plays in Profile only</Text>
            </View>
          )}
          {showVideoShare && (
            <BubbleGlass style={{ marginHorizontal: 16, marginBottom: 20 }}>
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
            </BubbleGlass>
          )}
          {!showVideoShare && (
            <TouchableOpacity style={styles.videoPlaceShareBar} onPress={() => setShowVideoShare(true)}>
              <Text style={styles.videoPlaceShareBarText}>Share • Download • Repost</Text>
            </TouchableOpacity>
          )}
        </View>
      </Modal>
