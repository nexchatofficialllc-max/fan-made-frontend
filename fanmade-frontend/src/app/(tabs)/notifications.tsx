import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import ChatSheet from "../../components/ChatSheet";
import { useLanguage } from "../../lib/language";

function tr(t: (k: string) => string, key: string, fallback: string) {
  const v = t(key);
  return v === key ? fallback : v;
}

type RealFriend = { id: string; name: string; lastMessage: string; time: string; unread: number; avatar: string };

export default function NotificationsScreen() {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = React.useState(true);
  const [isOffline, setIsOffline] = React.useState(false);

  const [friends, setFriends] = React.useState<RealFriend[]>([]);
  const [openFriend, setOpenFriend] = React.useState<RealFriend | null>(null);

  React.useEffect(() => {
    async function loadInbox() {
      setLoading(true);
      setIsOffline(false);
      try {
        await new Promise((r) => setTimeout(r, 600));
        setFriends([]);
      } catch {
        setIsOffline(true);
        setFriends([]);
      }
      setLoading(false);
    }
    loadInbox();
    const tm = setTimeout(() => setLoading(false), 2500);
    return () => clearTimeout(tm);
  }, []);

  function openChat(f: RealFriend) {
    setFriends((prev) => prev.map((item) => item.id === f.id ? { ...item, unread: 0 } : item));
    setOpenFriend({ ...f, unread: 0 });
  }

  function closeChat() {
    setOpenFriend(null);
  }

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <Text style={styles.loadingL}>L</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]} edges={["top", "bottom"]}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
        <View>
          <Text style={styles.smallLabel}>LOOPA</Text>
          <Text style={styles.title}>{tr(t, "inbox", "Inbox")}</Text>
        </View>

        {isOffline && (
          <View style={styles.offlineBar}>
            <Text style={styles.offlineText}>{tr(t, "noInternetSaved", "No internet — showing saved")}</Text>
          </View>
        )}

        <Text style={styles.friendsTitle}>{tr(t, "inbox", "Inbox")}</Text>

        {friends.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>{tr(t, "noMessagesYet", "No messages yet")}</Text>
            <Text style={styles.emptyDescription}>{isOffline ? tr(t, "connectToLoadChats", "Connect to internet to load your chats.") : tr(t, "realChatsWillShow", "Your real chats will show here when someone messages you.")}</Text>
          </View>
        ) : (
          friends.map((f) => (
            <Pressable key={f.id} style={styles.friendCard} onPress={() => openChat(f)}>
              <View style={styles.friendAvatar}><Text style={styles.friendAvatarText}>{f.avatar}</Text></View>
              <View style={styles.friendInfo}>
                <Text style={styles.friendName}>@{f.name}</Text>
                <Text style={styles.friendLast} numberOfLines={1}>{f.lastMessage}</Text>
              </View>
              <View style={styles.friendRight}>
                <Text style={styles.friendTime}>{f.time}</Text>
                {f.unread > 0 && <View style={styles.unread}><Text style={styles.unreadText}>{f.unread}</Text></View>}
              </View>
            </Pressable>
          ))
        )}

        <View style={styles.bottomSpace} />
      </ScrollView>

      {openFriend && <ChatSheet visible={!!openFriend} onClose={closeChat} friendName={openFriend.name} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 24 },
  smallLabel: { color: "#AAAAAA", fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  title: { color: "#FFFFFF", fontSize: 32, fontWeight: "800", marginTop: 6 },
  friendsTitle: { color: "#fff", fontSize: 18, fontWeight: "800", marginTop: 24, marginBottom: 12 },
  friendCard: { flexDirection: "row", alignItems: "center", padding: 12, marginBottom: 8, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)" },
  friendAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)", alignItems: "center", justifyContent: "center" },
  friendAvatarText: { color: "#fff", fontSize: 18, fontWeight: "800" },
  friendInfo: { flex: 1, marginLeft: 12 },
  friendName: { color: "#fff", fontSize: 15, fontWeight: "700" },
  friendLast: { color: "#aaa", fontSize: 13, marginTop: 3 },
  friendRight: { alignItems: "flex-end", gap: 6 },
  friendTime: { color: "#aaa", fontSize: 11 },
  unread: { backgroundColor: "#fff", width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  unreadText: { color: "#000", fontSize: 11, fontWeight: "800" },
  bottomSpace: { height: 30 },
  loadingWrap: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center" },
  loadingL: { color: "#888888", fontSize: 72, fontWeight: "900" },
  offlineBar: { backgroundColor: "#FFFFFF", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, alignItems: "center", marginTop: 16 },
  offlineText: { color: "#000000", fontSize: 12, fontWeight: "700" },
  emptyState: { paddingVertical: 28, paddingHorizontal: 18, alignItems: "center", borderRadius: 20, backgroundColor: "rgba(0,0,0,0.35)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  emptyTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  emptyDescription: { color: "#AAAAAA", fontSize: 12, textAlign: "center", marginTop: 7, lineHeight: 18 },
});