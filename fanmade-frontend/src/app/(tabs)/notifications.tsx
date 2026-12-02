// app/(tabs)/inbox.tsx — Restart Piece 1 — Chats + Activity: Likes, Comments, Follow, Creator Post, Recommendation
import React, { useEffect, useState } from "react";
import { Animated, FlatList, Image, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL = "https://fan-made-backend.nexchatofficialllc.workers.dev";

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

type Chat = { id: string; otherUid: string; otherName: string; otherHandle: string; otherAvatar: string; lastMessage: string; lastTime: number; unread: number };
type Activity = { id: string; kind: "like" | "comment" | "follow" | "creator_post" | "recommendation"; actorName: string; actorHandle: string; actorAvatar: string; text: string; time: number; postId: string; postThumb: string };

export default function InboxScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [myUid, setMyUid] = useState("");
  const [tab, setTab] = useState<"chats" | "activity">("chats");
  const [search, setSearch] = useState("");
  const [chats, setChats] = useState<Chat[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { loadInbox(); }, []);

  async function loadInbox() {
    setLoading(true);
    try {
      const savedUid = (await AsyncStorage.getItem("loopa_uid")) || "";
      setMyUid(savedUid);
      if (!savedUid) { setChats([]); setActivities([]); setLoading(false); return; }
      const [chatRes, actRes] = await Promise.allSettled([
        fetch(`${API_URL}/inbox?userId=${savedUid}`),
        fetch(`${API_URL}/activity?userId=${savedUid}`),
      ]);
      if (chatRes.status === "fulfilled" && chatRes.value.ok) {
        const d: any = await chatRes.value.json().catch(() => ({}));
        const list = Array.isArray(d) ? d : d.chats ?? d.conversations ?? [];
        const mapped: Chat[] = list.map((c: any, i: number) => ({
          id: String(c.id || c.chatId || i),
          otherUid: String(c.otherUid || c.otherId || ""),
          otherName: String(c.otherName || c.name || c.username || "User"),
          otherHandle: String(c.otherHandle || c.handle || c.username || "user").replace("@", ""),
          otherAvatar: String(c.otherAvatar || c.avatar || ""),
          lastMessage: String(c.lastMessage || c.last_message || c.message || ""),
          lastTime: Number(new Date(c.lastTime || c.updatedAt || Date.now()).getTime()),
          unread: Number(c.unread || 0),
        }));
        mapped.sort((a, b) => b.lastTime - a.lastTime);
        setChats(mapped);
      }
      if (actRes.status === "fulfilled" && actRes.value.ok) {
        const d: any = await actRes.value.json().catch(() => ({}));
        const list = Array.isArray(d) ? d : d.activities ?? d.notifications ?? [];
        const mapped: Activity[] = list.map((a: any, i: number) => ({
          id: String(a.id || i),
          kind: (a.kind || a.type || "like") as Activity["kind"],
          actorName: String(a.actorName || a.name || a.username || "Someone"),
          actorHandle: String(a.actorHandle || a.handle || a.username || "user").replace("@", ""),
          actorAvatar: String(a.actorAvatar || a.avatar || ""),
          text: String(a.text || a.message || a.preview || ""),
          time: Number(new Date(a.time || a.createdAt || a.created_at || Date.now()).getTime()),
          postId: String(a.postId || a.videoId || a.id || ""),
          postThumb: String(a.postThumb || a.thumbnail || a.thumb || ""),
        }));
        mapped.sort((a, b) => b.time - a.time);
        setActivities(mapped);
      }
    } catch { setChats([]); setActivities([]); }
    setLoading(false);
  }

  const filteredChats = chats.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return c.otherName.toLowerCase().includes(q) || c.otherHandle.toLowerCase().includes(q) || c.lastMessage.toLowerCase().includes(q);
  });

  const filteredActivities = activities.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return a.actorName.toLowerCase().includes(q) || a.actorHandle.toLowerCase().includes(q) || a.text.toLowerCase().includes(q);
  });

  function timeText(ts: number) {
    const d = new Date(ts);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return d.toLocaleDateString([], { day: "numeric", month: "short" });
  }

  function activityIcon(kind: Activity["kind"]) {
    if (kind === "like") return "heart";
    if (kind === "comment") return "message-text";
    if (kind === "follow") return "account-plus";
    if (kind === "creator_post") return "play-box-multiple";
    return "sparkles";
  }

  function activityTitle(kind: Activity["kind"]) {
    if (kind === "like") return "Liked your video";
    if (kind === "comment") return "Commented on your video";
    if (kind === "follow") return "Followed you";
    if (kind === "creator_post") return "Creator just posted";
    return "Recommended for you";
  }

  function openChat(chat: Chat) {
    setChats((prev) => prev.map((item) => item.id === chat.id ? { ...item, unread: 0 } : item));
    router.push({ pathname: "/chat", params: { chatId: chat.id, otherUid: chat.otherUid, otherName: chat.otherName, otherHandle: chat.otherHandle } });
  }

  function openActivity(a: Activity) {
    if (a.kind === "follow" || a.kind === "recommendation") {
      router.push({ pathname: "/profile", params: { creator: a.actorHandle } });
      return;
    }
    if (a.postId) router.push({ pathname: "/profile-video", params: { index: "0", userId: myUid } });
  }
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
          <Text style={styles.emptySub}>Login to see your Inbox.</Text>
          <TouchableOpacity onPress={() => router.push("/login")} style={styles.emptyBtn}><Text style={styles.emptyBtnText}>Go to Login</Text></TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]} edges={["top", "bottom"]}>
      <View style={styles.content}>
        <Text style={styles.smallLabel}>LOOPA</Text>
        <Text style={styles.title}>Inbox</Text>

        <View style={styles.searchBox}>
          <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
          <MaterialCommunityIcons name="magnify" size={20} color="#FFFFFF" />
          <TextInput value={search} onChangeText={setSearch} placeholder={tab === "chats" ? "Search chats" : "Search activity"} placeholderTextColor="#AAAAAA" style={styles.input} />
        </View>

        <View style={styles.tabRow}>
          <TouchableOpacity onPress={() => setTab("chats")} style={[styles.tabBtn, tab === "chats" && styles.tabBtnActive]}>
            <Text style={[styles.tabText, tab === "chats" && styles.tabTextActive]}>Chats • {chats.length}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTab("activity")} style={[styles.tabBtn, tab === "activity" && styles.tabBtnActive]}>
            <Text style={[styles.tabText, tab === "activity" && styles.tabTextActive]}>Activity • {activities.length}</Text>
          </TouchableOpacity>
        </View>

        {tab === "chats" ? (
          filteredChats.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No messages yet</Text>
              <Text style={styles.emptyDescription}>Your real conversations will show here when someone messages you. No fake messages.</Text>
              <TouchableOpacity onPress={() => router.push("/(tabs)/explore")} style={styles.emptyBtn}><Text style={styles.emptyBtnText}>Explore Creators</Text></TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={filteredChats}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 120 }}
              refreshing={refreshing}
              onRefresh={async () => { setRefreshing(true); await loadInbox(); setRefreshing(false); }}
              renderItem={({ item }) => (
                <Pressable style={styles.friendCard} onPress={() => openChat(item)}>
                  {item.otherAvatar ? <Image source={{ uri: item.otherAvatar }} style={styles.friendAvatarImg} /> : <View style={styles.friendAvatar}><Text style={styles.friendAvatarText}>{item.otherName.slice(0, 1).toUpperCase()}</Text></View>}
                  <View style={styles.friendInfo}>
                    <Text style={styles.friendName}>@{item.otherHandle}</Text>
                    <Text style={styles.friendLast} numberOfLines={1}>{item.lastMessage || "Start chatting..."}</Text>
                  </View>
                  <View style={styles.friendRight}>
                    <Text style={styles.friendTime}>{timeText(item.lastTime)}</Text>
                    {item.unread > 0 && <View style={styles.unread}><Text style={styles.unreadText}>{item.unread}</Text></View>}
                  </View>
                </Pressable>
              )}
            />
          )
        ) : (
          filteredActivities.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No activity yet</Text>
              <Text style={styles.emptyDescription}>Likes, comments, follows, creator posts and recommendations will show here.</Text>
            </View>
          ) : (
            <FlatList
              data={filteredActivities}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 120 }}
              refreshing={refreshing}
              onRefresh={async () => { setRefreshing(true); await loadInbox(); setRefreshing(false); }}
              renderItem={({ item }) => (
                <Pressable style={styles.friendCard} onPress={() => openActivity(item)}>
                  {item.actorAvatar ? <Image source={{ uri: item.actorAvatar }} style={styles.friendAvatarImg} /> : <View style={styles.friendAvatar}><Text style={styles.friendAvatarText}>{item.actorName.slice(0, 1).toUpperCase()}</Text></View>}
                  <View style={styles.friendInfo}>
                    <Text style={styles.friendName}>@{item.actorHandle} • {activityTitle(item.kind)}</Text>
                    <Text style={styles.friendLast} numberOfLines={2}>{item.text || activityTitle(item.kind)}</Text>
                  </View>
                  <View style={styles.friendRight}>
                    <MaterialCommunityIcons name={activityIcon(item.kind)} size={20} color="#FFFFFF" />
                    <Text style={styles.friendTime}>{timeText(item.time)}</Text>
                  </View>
                </Pressable>
              )}
            />
          )
        )}
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  dotsRow: { flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#FFFFFF" },
  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20, gap: 10 },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 24 },
  smallLabel: { color: "#AAAAAA", fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  title: { color: "#FFFFFF", fontSize: 32, fontWeight: "800", marginTop: 6 },
  searchBox: { height: 52, borderRadius: 18, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", overflow: "hidden", backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", gap: 8, marginTop: 16 },
  input: { flex: 1, color: "#FFFFFF", fontSize: 14 },
  tabRow: { flexDirection: "row", gap: 8, marginTop: 16, marginBottom: 14 },
  tabBtn: { flex: 1, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", backgroundColor: "rgba(255,255,255,0.08)", paddingVertical: 10, alignItems: "center" },
  tabBtnActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  tabText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  tabTextActive: { color: "#000000" },
  friendCard: { flexDirection: "row", alignItems: "center", padding: 12, marginBottom: 8, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)" },
  friendAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", alignItems: "center", justifyContent: "center" },
  friendAvatarImg: { width: 48, height: 48, borderRadius: 24 },
  friendAvatarText: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  friendInfo: { flex: 1, marginLeft: 12 },
  friendName: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  friendLast: { color: "#AAAAAA", fontSize: 13, marginTop: 3, lineHeight: 17 },
  friendRight: { alignItems: "flex-end", gap: 6, marginLeft: 8 },
  friendTime: { color: "#AAAAAA", fontSize: 11 },
  unread: { backgroundColor: "#FFFFFF", width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  unreadText: { color: "#000000", fontSize: 11, fontWeight: "800" },
  emptyState: { paddingVertical: 28, paddingHorizontal: 18, alignItems: "center", borderRadius: 20, backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", gap: 6 },
  emptyTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800", textAlign: "center" },
  emptySub: { color: "#AAAAAA", fontSize: 12, textAlign: "center", lineHeight: 17 },
  emptyDescription: { color: "#AAAAAA", fontSize: 12, textAlign: "center", lineHeight: 18 },
  emptyBtn: { backgroundColor: "#FFFFFF", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999, marginTop: 8 },
  emptyBtnText: { color: "#000000", fontWeight: "800", fontSize: 13 },
});