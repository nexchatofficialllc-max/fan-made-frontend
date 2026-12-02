// app/(tabs)/profile.tsx — Bubble Liquid Glass — Restart Piece 1
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Animated, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Clipboard from "expo-clipboard";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFollowCounts } from "../../lib/follows";
import { getTotalLikes } from "../../lib/likes";

const API_URL = "https://fan-made-backend.nexchatofficialllc.workers.dev";

function BubbleGlass({ children, style }: any) {
  return (
    <View style={[styles.bubble, style]}>
      <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={styles.bubbleShine} />
      <View style={styles.bubbleContent}>{children}</View>
    </View>
  );
}

function BouncingDots() {
  const d1 = React.useRef(new Animated.Value(0)).current;
  const d2 = React.useRef(new Animated.Value(0)).current;
  const d3 = React.useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const bounce = (v: any, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: -12, duration: 300, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay(200),
        ])
      );
    const a1 = bounce(d1, 0);
    const a2 = bounce(d2, 150);
    const a3 = bounce(d3, 300);
    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, [d1, d2, d3]);
  return (
    <View style={styles.dotsRow}>
      <Animated.View style={[styles.dot, { transform: [{ translateY: d1 }] }]} />
      <Animated.View style={[styles.dot, { transform: [{ translateY: d2 }] }]} />
      <Animated.View style={[styles.dot, { transform: [{ translateY: d3 }] }]} />
    </View>
  );
}

export default function Profile() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [myUid, setMyUid] = useState("");
  const [banner, setBanner] = useState<string | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [name, setName] = useState("Your Name");
  const [handle, setHandle] = useState("you");
  const [uid, setUid] = useState("—");
  const [bio, setBio] = useState("");
  const [creatorCount, setCreatorCount] = useState(0);
  const [likeCount, setLikeCount] = useState(0);
  const [fanCount, setFanCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [videos, setVideos] = useState<any[]>([]);
  const [tab, setTab] = useState<"videos" | "reposts" | "liked">("videos");
  const [showShare, setShowShare] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editName, setEditName] = useState("");
  const [editHandle, setEditHandle] = useState("");
  const [editBio, setEditBio] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [famiLoading, setFamiLoading] = useState(false);
  const shareLink = `https://loopa.app/@${uid === "—" ? handle : uid}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(shareLink)}`;

  useEffect(() => { loadRealProfile(); }, []);

  async function loadRealProfile() {
    setLoading(true);
    try {
      const savedUid = (await AsyncStorage.getItem("loopa_uid")) || (await AsyncStorage.getItem("permanent_uid")) || "";
      const savedName = (await AsyncStorage.getItem("loopa_name")) || "";
      const savedHandle = (await AsyncStorage.getItem("loopa_handle")) || "";
      const savedAvatar = (await AsyncStorage.getItem("loopa_avatar")) || "";
      const savedBanner = (await AsyncStorage.getItem("loopa_banner")) || "";
      const savedBio = (await AsyncStorage.getItem("loopa_bio")) || "";
      if (savedUid) { setMyUid(savedUid); setUid(savedUid); }
      if (savedName) setName(savedName);
      if (savedHandle) setHandle(savedHandle);
      if (savedAvatar) setAvatar(savedAvatar);
      if (savedBanner) setBanner(savedBanner);
      if (savedBio) setBio(savedBio);
      if (!savedUid) { setLoading(false); return; }

      const [profRes, vRes] = await Promise.allSettled([
        fetch(`${API_URL}/profile?userId=${savedUid}`),
        fetch(`${API_URL}/videos?userId=${savedUid}`),
      ]);
      let myVideoIds: string[] = [];
      if (vRes.status === "fulfilled" && vRes.value.ok) {
        const d: any = await vRes.value.json();
        const list = Array.isArray(d) ? d : d.videos ?? d.posts ?? [];
        setVideos(list);
        myVideoIds = list.map((v: any) => String(v.id));
      }
      if (profRes.status === "fulfilled" && profRes.value.ok) {
        const d: any = await profRes.value.json();
        const p = d.profile || d;
        if (p.permanent_uid) { setUid(String(p.permanent_uid)); setMyUid(String(p.permanent_uid)); }
        if (p.name) setName(p.name);
        if (p.username) { setHandle(String(p.username).replace("@", "")); if (!p.name) setName(p.username); }
        if (p.bio) setBio(p.bio);
        if (p.banner) setBanner(p.banner);
        if (p.avatar) setAvatar(p.avatar);
      }
      try {
        const counts = await getFollowCounts(savedHandle || savedUid, savedUid);
        setCreatorCount(counts.creatorCount);
        setFanCount(counts.fanCount);
      } catch {}
      try { if (myVideoIds.length > 0) setLikeCount(await getTotalLikes(myVideoIds)); } catch {}
    } catch {}
    setLoading(false);
  }

  async function saveProfileToWorker(patch: any) {
    if (!myUid) return;
    await fetch(`${API_URL}/profile`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: myUid, ...patch }) }).catch(() => {});
  }

  async function uploadImageToR2(localUri: string, folder: "avatars" | "banners"): Promise<string> {
    const isGif = localUri.toLowerCase().includes(".gif");
    const ext = isGif ? "gif" : "jpg";
    const contentType = isGif ? "image/gif" : "image/jpeg";
    const base64 = await FileSystem.readAsStringAsync(localUri, { encoding: FileSystem.EncodingType.Base64 });
    const res = await fetch(`${API_URL}/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileBase64: base64, fileName: `${folder}-${myUid || "user"}-${Date.now()}.${ext}`, folder, userId: myUid, contentType }),
    });
    const text = await res.text();
    let data: any = {};
    try { data = JSON.parse(text); } catch {}
    const url = data.url || data.publicUrl || (data.key ? `${API_URL}/file/${data.key}` : null);
    if (!url) throw new Error("No url from Worker");
    return url;
  }

  async function pickBanner() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1, allowsEditing: true, aspect: [16, 9] });
    if (res.canceled || !res.assets[0]) return;
    const old = banner;
    setUploadingBanner(true);
    try { const url = await uploadImageToR2(res.assets[0].uri, "banners"); setBanner(url); await AsyncStorage.setItem("loopa_banner", url); await saveProfileToWorker({ banner: url }); }
    catch (e: any) { setBanner(old); Alert.alert("Upload failed", e?.message || "Unknown"); }
    setUploadingBanner(false);
  }

  async function pickAvatar() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8, allowsEditing: true, aspect: [1, 1] });
    if (res.canceled || !res.assets[0]) return;
    const old = avatar;
    setUploadingAvatar(true);
    try { const url = await uploadImageToR2(res.assets[0].uri, "avatars"); setAvatar(url); await AsyncStorage.setItem("loopa_avatar", url); await saveProfileToWorker({ avatar: url }); }
    catch (e: any) { setAvatar(old); Alert.alert("Upload failed", e?.message || "Unknown"); }
    setUploadingAvatar(false);
  }
  function openEdit() { setEditName(name); setEditHandle(handle); setEditBio(bio); setShowEdit(true); }

  async function generateWithFami() {
    if (famiLoading) return;
    setFamiLoading(true);
    try {
      const res = await fetch(`${API_URL}/fami/bio`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName || name, handle: editHandle || handle, currentBio: editBio, uid }),
      });
      const data: any = await res.json().catch(() => ({}));
      const newBio = data?.bio || data?.text || "";
      if (newBio) { setEditBio(newBio); }
      else { throw new Error("No bio"); }
    } catch {
      const base = (editName || name || "Loopa creator").trim();
      const h = (editHandle || handle || "loopa").trim();
      setEditBio(`${base} • @${h} • Creating moments that feel like Loopa. Watch, like, follow for more.`);
    } finally { setFamiLoading(false); }
  }

  async function saveEditDone() {
    setSavingEdit(true);
    const newName = editName.trim() || name;
    const newHandle = editHandle.trim().replace("@", "") || handle;
    const newBio = editBio.trim();
    setName(newName); setHandle(newHandle); setBio(newBio);
    await AsyncStorage.setItem("loopa_name", newName);
    await AsyncStorage.setItem("loopa_handle", newHandle);
    await AsyncStorage.setItem("loopa_bio", newBio);
    await saveProfileToWorker({ name: newName, username: newHandle, bio: newBio });
    setSavingEdit(false); setShowEdit(false);
  }

  async function copyShareLink() { await Clipboard.setStringAsync(shareLink); setCopied(true); setTimeout(() => setCopied(false), 2000); }

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { paddingTop: insets.top }]} edges={["top"]}>
        <View style={styles.loadingWrap}><BouncingDots /></View>
      </SafeAreaView>
    );
  }

  if (!myUid) {
    return (
      <SafeAreaView style={[styles.container, { paddingTop: insets.top }]} edges={["top"]}>
        <View style={styles.loadingWrap}>
          <Text style={styles.emptyTitle}>Not logged in</Text>
          <Text style={styles.emptySub}>Login to see your Profile. Profile does not post.</Text>
          <TouchableOpacity onPress={() => router.push("/login")} style={styles.emptyBtn}><Text style={styles.emptyBtnText}>Go to Login</Text></TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => setShowShare(true)} style={styles.iconGlass}>
            <MaterialCommunityIcons name="qrcode-scan" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/settings")} style={styles.iconGlass}>
            <MaterialCommunityIcons name="menu" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* BANNER GIF 16:9 */}
        <BubbleGlass style={{ marginHorizontal: 16, padding: 0, overflow: "hidden" }}>
          <View style={styles.bannerBox}>
            {banner ? <Image key={banner} source={{ uri: banner }} style={styles.banner} resizeMode="cover" /> : <View style={styles.bannerEmpty} />}
            <TouchableOpacity onPress={pickBanner} style={styles.bannerTap} activeOpacity={0.9}>
              {uploadingBanner ? <ActivityIndicator color="#FFFFFF" /> : !banner ? <Text style={styles.bannerText}>Tap to upload banner GIF • 16:9</Text> : <Text style={styles.bannerChange}>Change banner GIF</Text>}
            </TouchableOpacity>
          </View>
        </BubbleGlass>

        <View style={styles.avatarWrap}>
          <View style={styles.avatarBox}>
            <TouchableOpacity onPress={() => avatar && setShowAvatarPreview(true)} activeOpacity={0.9} style={[styles.avatarBtn, { borderWidth: 2, borderColor: "rgba(255,255,255,0.6)" }]}>
              {avatar ? <Image key={avatar} source={{ uri: avatar }} style={styles.avatar} /> : <View style={styles.avatarEmpty}><MaterialCommunityIcons name="account" size={30} color="#FFFFFF" /></View>}
              {uploadingAvatar && <View style={styles.avatarLoading}><ActivityIndicator color="#FFFFFF" /></View>}
            </TouchableOpacity>
            <TouchableOpacity onPress={pickAvatar} style={styles.avatarPlus}><Text style={styles.avatarPlusText}>+</Text></TouchableOpacity>
          </View>
          <Text style={styles.tapAvatar}>{uploadingAvatar ? "Uploading..." : "Tap avatar to preview • Tap + to upload"}</Text>
        </View>
        <View style={styles.nameRow}>
          <Text style={styles.name}>{name}</Text>
          <TouchableOpacity onPress={openEdit} style={styles.pencilBtn}><MaterialCommunityIcons name="pencil" size={14} color="#FFFFFF" /></TouchableOpacity>
        </View>
        <Text style={styles.handle}>@{handle}</Text>
        <Text style={styles.uid}>UID: {uid}</Text>

        <Text style={styles.sectionLabel}>Bio</Text>
        <BubbleGlass style={{ marginHorizontal: 16 }}>
          <TouchableOpacity onPress={openEdit}>
            <Text style={styles.bioText}>{bio || "Tap to write your bio..."}</Text>
            <Text style={styles.bioTapHint}>Tap to edit • Generate with Fami inside</Text>
          </TouchableOpacity>
        </BubbleGlass>

        <BubbleGlass style={{ marginHorizontal: 16, marginTop: 16 }}>
          <View style={{ flexDirection: "row" }}>
            <View style={styles.stat}><Text style={styles.statNum}>{creatorCount}</Text><Text style={styles.statLabel}>Creator</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.stat}><Text style={styles.statNum}>{likeCount}</Text><Text style={styles.statLabel}>Like</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.stat}><Text style={styles.statNum}>{fanCount}</Text><Text style={styles.statLabel}>Fan</Text></View>
          </View>
        </BubbleGlass>

        <View style={styles.tabRow}>
          <TouchableOpacity onPress={() => setTab("videos")} style={[styles.tabBtn, tab === "videos" && styles.tabBtnActive]}>
            <Text style={[styles.tabText, tab === "videos" && styles.tabTextActive]}>Videos</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTab("reposts")} style={[styles.tabBtn, tab === "reposts" && styles.tabBtnActive]}>
            <Text style={[styles.tabText, tab === "reposts" && styles.tabTextActive]}>Reposts</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTab("liked")} style={[styles.tabBtn, tab === "liked" && styles.tabBtnActive]}>
            <Text style={[styles.tabText, tab === "liked" && styles.tabTextActive]}>Liked</Text>
          </TouchableOpacity>
        </View>

        {tab === "videos" && (
          <View style={styles.gridWrap}>
            {videos.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No videos yet</Text>
                <Text style={styles.emptySub}>Post from Create - it shows here, not from Profile.</Text>
                <TouchableOpacity onPress={() => router.push("/(tabs)/create")} style={styles.emptyBtn}>
                  <Text style={styles.emptyBtnText}>Go to Create</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.grid}>
                {videos.map((v: any, i: number) => (
                  <TouchableOpacity
                    key={String(v.id || i)}
                    style={styles.gridItem}
                    onPress={() => router.push({ pathname: "/profile-video", params: { index: String(i), userId: myUid } })}
                  >
                    <Image source={{ uri: v.thumbnail || v.videoUrl || v.url }} style={styles.gridThumb} resizeMode="cover" />
                    <View style={styles.gridOverlay}><Text style={styles.gridPlay}>▶</Text></View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {tab === "reposts" && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No reposts yet</Text>
            <Text style={styles.emptySub}>Videos you repost will show here.</Text>
          </View>
        )}

        {tab === "liked" && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No liked videos yet</Text>
            <Text style={styles.emptySub}>Videos you like will show here.</Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={showEdit} animationType="slide" onRequestClose={() => setShowEdit(false)}>
        <SafeAreaView style={styles.editWrap} edges={["top"]}>
          <View style={styles.editTop}>
            <TouchableOpacity onPress={() => setShowEdit(false)}><Text style={styles.editCancel}>Cancel</Text></TouchableOpacity>
            <Text style={styles.editTitle}>Edit Profile</Text>
            <TouchableOpacity onPress={saveEditDone} style={styles.doneBtn}><Text style={styles.doneBtnText}>{savingEdit ? "Saving..." : "Done"}</Text></TouchableOpacity>
          </View>
          <ScrollView style={{ padding: 16 }}>
            <Text style={styles.editLabel}>Name</Text>
            <TextInput value={editName} onChangeText={setEditName} placeholder="Your Name" placeholderTextColor="#888" style={styles.editInput} />
            <Text style={styles.editLabel}>Handler</Text>
            <TextInput value={editHandle} onChangeText={setEditHandle} placeholder="you" placeholderTextColor="#888" style={styles.editInput} autoCapitalize="none" />
            <Text style={styles.editLabel}>Bio</Text>
            <TouchableOpacity onPress={generateWithFami} style={styles.famiBtnSmall}><Text style={styles.famiBtnSmallText}>{famiLoading ? "Fami is writing..." : "✦ Generate with Fami"}</Text></TouchableOpacity>
            <TextInput value={editBio} onChangeText={setEditBio} placeholder="Type what you want..." placeholderTextColor="#888" style={[styles.editInput, { height: 120, textAlignVertical: "top" }]} multiline />
            <Text style={styles.editHint}>Fami writes from your name + handle - not mock bios.</Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={showShare} transparent animationType="fade" onRequestClose={() => setShowShare(false)}>
        <Pressable style={styles.previewOverlay} onPress={() => setShowShare(false)}>
          <View style={styles.qrBox} onStartShouldSetResponder={() => true}>
            <Text style={styles.qrTitle}>Share Profile</Text>
            <Image source={{ uri: qrUrl }} style={{ width: 220, height: 220, borderRadius: 16, backgroundColor: "#fff" }} />
            <Text style={styles.qrLink}>{shareLink}</Text>
            <TouchableOpacity onPress={copyShareLink} style={styles.qrBtn}><Text style={styles.qrBtnText}>{copied ? "Copied ✓" : "Copy Link"}</Text></TouchableOpacity>
            <Text style={styles.previewHint}>Tap anywhere to close</Text>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={showAvatarPreview} transparent animationType="fade" onRequestClose={() => setShowAvatarPreview(false)}>
        <Pressable style={styles.previewOverlay} onPress={() => setShowAvatarPreview(false)}>
          {avatar && <Image source={{ uri: avatar }} style={styles.previewImage} resizeMode="contain" />}
          <Text style={styles.previewHint}>Tap anywhere to close • Tap + on profile to upload</Text>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  dotsRow: { flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#FFFFFF" },
  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20, gap: 10 },
  bubble: { borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.28)", overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)" },
  bubbleShine: { position: "absolute", top: 0, left: 16, right: 16, height: 18, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.14)" },
  bubbleContent: { padding: 14 },
  topBar: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 8 },
  iconGlass: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", alignItems: "center", justifyContent: "center" },
  bannerBox: { width: "100%", aspectRatio: 16 / 9 },
  banner: { width: "100%", height: "100%" },
  bannerEmpty: { width: "100%", height: "100%", backgroundColor: "rgba(255,255,255,0.08)" },
  bannerTap: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  bannerText: { color: "#FFFFFF", fontWeight: "700" },
  bannerChange: { color: "#FFFFFF", fontSize: 11, backgroundColor: "rgba(0,0,0,0.5)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, position: "absolute", bottom: 8, right: 8 },
  avatarWrap: { alignItems: "center", marginTop: -30 },
  avatarBox: { shadowColor: "#FFFFFF", shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  avatarBtn: { width: 84, height: 84, borderRadius: 42, overflow: "hidden", backgroundColor: "#222" },
  avatar: { width: "100%", height: "100%" },
  avatarEmpty: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarLoading: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  avatarPlus: { position: "absolute", bottom: 0, right: 0, width: 26, height: 26, borderRadius: 13, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  avatarPlusText: { color: "#000000", fontWeight: "800", fontSize: 16 },
  tapAvatar: { color: "rgba(255,255,255,0.60)", fontSize: 11, marginTop: 6 },
  nameRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 10 },
  name: { color: "#FFFFFF", fontSize: 22, fontWeight: "800", textAlign: "center" },
  pencilBtn: { width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.15)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", alignItems: "center", justifyContent: "center" },
  handle: { color: "rgba(255,255,255,0.70)", fontSize: 14, textAlign: "center", marginTop: 2 },
  uid: { color: "rgba(255,255,255,0.60)", fontSize: 12, textAlign: "center", marginTop: 2 },
  sectionLabel: { color: "#FFFFFF", fontSize: 14, fontWeight: "700", marginLeft: 16, marginTop: 16, marginBottom: 8 },
  bioText: { color: "#FFFFFF", fontSize: 14, lineHeight: 20 },
  bioTapHint: { color: "rgba(255,255,255,0.50)", fontSize: 11, marginTop: 6 },
  stat: { flex: 1, alignItems: "center" },
  statNum: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  statLabel: { color: "rgba(255,255,255,0.65)", fontSize: 12, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.15)" },
  tabRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, marginTop: 18, marginBottom: 12 },
  tabBtn: { flex: 1, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", backgroundColor: "rgba(255,255,255,0.08)", paddingVertical: 9, alignItems: "center" },
  tabBtnActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  tabText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  tabTextActive: { color: "#000000" },
  gridWrap: { paddingHorizontal: 16, paddingBottom: 20 },
  emptyBox: { alignItems: "center", padding: 20, gap: 8, borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", backgroundColor: "rgba(255,255,255,0.06)" },
  emptyTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  emptySub: { color: "rgba(255,255,255,0.65)", fontSize: 12, textAlign: "center", lineHeight: 17 },
  emptyBtn: { backgroundColor: "#FFFFFF", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999, marginTop: 6 },
  emptyBtnText: { color: "#000000", fontWeight: "800", fontSize: 13 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  gridItem: { width: "31.5%", aspectRatio: 9 / 16, borderRadius: 12, overflow: "hidden", backgroundColor: "#222" },
  gridThumb: { width: "100%", height: "100%" },
  gridOverlay: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.25)" },
  gridPlay: { color: "#FFFFFF", fontSize: 20 },
  editWrap: { flex: 1, backgroundColor: "#000000" },
  editTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.15)" },
  editCancel: { color: "#FFFFFF", fontSize: 15 },
  editTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  doneBtn: { backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999 },
  doneBtnText: { color: "#000000", fontWeight: "800", fontSize: 14 },
  editLabel: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", marginTop: 16, marginBottom: 6 },
  editInput: { backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, color: "#FFFFFF", fontSize: 15 },
  famiBtnSmall: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", marginBottom: 8 },
  famiBtnSmallText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  editHint: { color: "rgba(255,255,255,0.55)", fontSize: 11, marginTop: 10, lineHeight: 15 },
  previewOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", alignItems: "center", justifyContent: "center", padding: 20 },
  previewImage: { width: 300, height: 300, borderRadius: 150 },
  previewHint: { color: "#FFFFFF", fontSize: 12, marginTop: 16, textAlign: "center" },
  qrBox: { backgroundColor: "#111", borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", padding: 20, alignItems: "center", gap: 12 },
  qrTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  qrLink: { color: "rgba(255,255,255,0.70)", fontSize: 12 },
  qrBtn: { backgroundColor: "#FFFFFF", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999 },
  qrBtnText: { color: "#000000", fontWeight: "800" },
});