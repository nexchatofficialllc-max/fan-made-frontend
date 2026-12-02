// app/chat.tsx — Piece 1 — Real conversation
import React, { useEffect, useRef, useState } from "react";
import { Animated, FlatList, Image, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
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

type Msg = { id: string; senderUid: string; text: string; time: number; kind: string };

export default function ChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const chatId = String(params.chatId || "");
  const otherUid = String(params.otherUid || "");
  const otherName = String(params.otherName || "User");
  const otherHandle = String(params.otherHandle || "user");
  const [myUid, setMyUid] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const flatRef = useRef<FlatList>(null);

  useEffect(() => { loadMessages(); }, []);

  async function loadMessages() {
    setLoading(true);
    try {
      const savedUid = (await AsyncStorage.getItem("loopa_uid")) || "";
      setMyUid(savedUid);
      if (!savedUid || !chatId) { setMessages([]); setLoading(false); return; }
      const res = await fetch(`${API_URL}/chat?chatId=${chatId}&userId=${savedUid}`);
      const d: any = await res.json().catch(() => ({}));
      const list = Array.isArray(d) ? d : d.messages ?? d.chat ?? [];
      const mapped: Msg[] = list.map((m: any, i: number) => ({
        id: String(m.id || i),
        senderUid: String(m.senderUid || m.senderId || m.from || ""),
        text: String(m.text || m.message || ""),
        time: Number(new Date(m.time || m.createdAt || Date.now()).getTime()),
        kind: String(m.kind || m.type || "text"),
      }));
      mapped.sort((a, b) => a.time - b.time);
      setMessages(mapped);
    } catch { setMessages([]); }
    setLoading(false);
  }
  async function sendMessage() {
    const text = input.trim();
    if (!text || sending || !myUid) return;
    setSending(true);
    setInput("");
    const tempId = `temp-${Date.now()}`;
    const tempMsg: Msg = { id: tempId, senderUid: myUid, text, time: Date.now(), kind: "text" };
    setMessages((prev) => [...prev, tempMsg]);
    setTimeout(() => { flatRef.current?.scrollToEnd({ animated: true }); }, 100);
    try {
      const res = await fetch(`${API_URL}/chat/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId, userId: myUid, otherUid, text }),
      });
      const d: any = await res.json().catch(() => ({}));
      if (d?.id) {
        setMessages((prev) => prev.map((m) => m.id === tempId ? { ...m, id: String(d.id) } : m));
      }
    } catch {
      // Keep temp message - it will sync on refresh
    }
    setSending(false);
  }

  function timeText(ts: number) {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function renderMsg({ item }: { item: Msg }) {
    const mine = item.senderUid === myUid;
    return (
      <View style={[styles.msgRow, mine ? styles.msgRowMine : styles.msgRowOther]}>
        <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <Text style={styles.msgText}>{item.text}</Text>
          <Text style={styles.msgTime}>{timeText(item.time)}</Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { paddingTop: insets.top }]} edges={["top"]}>
        <View style={styles.loadingWrap}><BouncingDots /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="chevron-left" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerAvatar}><Text style={styles.headerAvatarText}>{otherName.slice(0, 1).toUpperCase()}</Text></View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>@{otherHandle}</Text>
          <Text style={styles.headerSub}>{otherName}</Text>
        </View>
        <TouchableOpacity onPress={() => router.push({ pathname: "/profile", params: { creator: otherHandle } })} style={styles.headerView}>
          <Text style={styles.headerViewText}>View</Text>
        </TouchableOpacity>
      </View>

      {messages.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>No messages yet</Text>
          <Text style={styles.emptySub}>Say hi to @{otherHandle} - real conversation, no fake messages.</Text>
        </View>
      ) : (
        <FlatList
          ref={flatRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMsg}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatRef.current?.scrollToEnd({ animated: false })}
        />
      )}

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={0}>
        <View style={styles.inputRow}>
          <TextInput value={input} onChangeText={setInput} placeholder="Message..." placeholderTextColor="#AAAAAA" style={styles.input} multiline />
          <TouchableOpacity onPress={sendMessage} style={[styles.sendBtn, !input.trim() && styles.sendBtnOff]} disabled={!input.trim() || sending}>
            <MaterialCommunityIcons name="send" size={18} color={input.trim() ? "#000000" : "#888888"} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  dotsRow: { flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#FFFFFF" },
  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.15)" },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.10)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" },
  headerAvatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", alignItems: "center", justifyContent: "center" },
  headerAvatarText: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  headerInfo: { flex: 1 },
  headerName: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  headerSub: { color: "#AAAAAA", fontSize: 12, marginTop: 1 },
  headerView: { backgroundColor: "#FFFFFF", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  headerViewText: { color: "#000000", fontSize: 12, fontWeight: "800" },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 8 },
  emptyTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  emptySub: { color: "#AAAAAA", fontSize: 13, textAlign: "center", lineHeight: 18 },
  list: { paddingHorizontal: 16, paddingVertical: 16, gap: 10, paddingBottom: 20 },
  msgRow: { flexDirection: "row", marginBottom: 8 },
  msgRowMine: { justifyContent: "flex-end" },
  msgRowOther: { justifyContent: "flex-start" },
  bubble: { maxWidth: "78%", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, overflow: "hidden", borderWidth: 1 },
  bubbleMine: { backgroundColor: "rgba(255,255,255,0.18)", borderColor: "rgba(255,255,255,0.35)", borderBottomRightRadius: 6 },
  bubbleOther: { backgroundColor: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.20)", borderBottomLeftRadius: 6 },
  msgText: { color: "#FFFFFF", fontSize: 14, lineHeight: 19 },
  msgTime: { color: "rgba(255,255,255,0.55)", fontSize: 10, marginTop: 4, textAlign: "right" },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.15)", backgroundColor: "#000000" },
  input: { flex: 1, minHeight: 46, maxHeight: 110, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12, color: "#FFFFFF", fontSize: 14 },
  sendBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  sendBtnOff: { backgroundColor: "rgba(255,255,255,0.25)" },
});