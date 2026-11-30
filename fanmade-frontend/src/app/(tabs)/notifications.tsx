import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import ChatSheet from "../../components/ChatSheet";

const initialFriends = [
  { id: "f1", name: "jake.loopa", lastMessage: "Hey! Saw your loop", time: "10:14", unread: 2, avatar: "J" },
  { id: "f2", name: "sunpathwalker", lastMessage: "Forest stroll was calm", time: "09:02", unread: 0, avatar: "S" },
  { id: "f3", name: "danceflow_", lastMessage: "New dance loop out!", time: "Yesterday", unread: 1, avatar: "D" },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [friends, setFriends] = React.useState(initialFriends);
  const [openFriend, setOpenFriend] = React.useState<(typeof initialFriends)[0] | null>(null);

  // Open chat = mark as read, no more numbers
  function openChat(f: (typeof initialFriends)[0]) {
    setFriends((prev) => prev.map((item) => item.id === f.id ? { ...item, unread: 0 } : item));
    setOpenFriend({ ...f, unread: 0 });
  }

  function closeChat() {
    setOpenFriend(null);
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]} edges={["top", "bottom"]}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
        <View>
          <Text style={styles.smallLabel}>LOOPA</Text>
          <Text style={styles.title}>Inbox</Text>
        </View>

        {/* Inbox — was Friends — Heylo Chats */}
        <Text style={styles.friendsTitle}>Inbox</Text>
        {friends.map((f) => (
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
        ))}

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* Chat opens for the friend you tapped */}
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
});