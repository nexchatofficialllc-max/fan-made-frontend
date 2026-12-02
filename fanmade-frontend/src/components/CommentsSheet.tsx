// components/CommentsSheet.tsx - Real Comments - Piece 1 - Fami avatar like everyone
import { useEffect, useState } from "react";
import { View, Text, FlatList, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform, Modal, Image } from "react-native";
import { getComments, addComment, likeComment, replyToComment, askFami, Comment } from "../lib/comments";
import { getFamiAvatar } from "../lib/fami-avatar";
import WhisperSheet from "./WhisperSheet";

type Props = { visible: boolean; onClose: () => void; contentId?: string; videoId?: string; currentUserId?: string; onCommentAdded?: () => void; videoTitle?: string; videoCaption?: string };

export default function CommentsSheet({ visible, onClose, contentId, videoId, currentUserId = "current-user-id", onCommentAdded, videoTitle = "", videoCaption = "" }: Props) {
  const realContentId = contentId || videoId || "";
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"comment" | "fami">("comment");
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [whisperFor, setWhisperFor] = useState<Comment | null>(null);
  const [famiAvatarUri, setFamiAvatarUri] = useState<string | null>(null);

  useEffect(() => { getFamiAvatar().then(setFamiAvatarUri).catch(() => {}); }, []);

  async function refresh() {
    if (!realContentId) return;
    const data = await getComments(realContentId);
    setComments(data);
  }

  useEffect(() => { if (visible) refresh(); }, [visible]);

  async function handleSend() {
    if (!text.trim()) return;
    try {
      if (replyTo) await replyToComment(replyTo.id, currentUserId, text);
      else if (mode === "fami") {
        const history = comments.filter((c) => c.is_fami).slice(-5).map((c) => c.text);
        await askFami(realContentId, currentUserId, text, { videoTitle, videoCaption, history });
      }
      else await addComment(realContentId, currentUserId, text);
      setText(""); setReplyTo(null); setMode("comment");
      refresh();
      try { onCommentAdded?.(); } catch {}
    } catch (e: any) { alert(e.message); }
  }
  async function handleDelete(id: string) {
    try {
      await fetch(`https://fan-made-backend.nexchatofficialllc.workers.dev/comments/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId: id, userId: currentUserId }),
      });
      refresh();
    } catch {}
  }

    function Avatar({ isFami, username }: { isFami?: boolean; username?: string }) {
    if (isFami) {
      if (famiAvatarUri) return <Image source={{ uri: famiAvatarUri }} style={styles.avatar} />;
      return <View style={[styles.avatarEmpty, { backgroundColor: "#FFFFFF" }]}><Text style={[styles.avatarLetter, { color: "#000000" }]}>F</Text></View>;
    }
    return <View style={styles.avatarEmpty}><Text style={styles.avatarLetter}>{(username || "C").charAt(0).toUpperCase()}</Text></View>;
  }
  
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Comments</Text>
            <Pressable onPress={onClose}><Text style={styles.close}>✕</Text></Pressable>
          </View>
          <FlatList
            data={comments}
            keyExtractor={(c) => c.id}
            contentContainerStyle={styles.list}
            ListEmptyComponent={<Text style={styles.empty}>No comments yet. Be first.</Text>}
            renderItem={({ item }) => (
              <View style={styles.commentRow}>
                <Avatar isFami={item.is_fami} username={item.author?.username} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.user}>{item.is_fami ? "@fami" : `@${item.author?.username ?? "Creator"}`}</Text>
                  <Text style={styles.text}>{item.text}</Text>
                  <View style={styles.actions}>
                    <Pressable onPress={() => { setReplyTo(item); setMode("comment"); }}>
                      <Text style={styles.action}>Reply</Text>
                    </Pressable>
                    {item.author_id !== currentUserId && (
                      <Pressable onPress={() => setWhisperFor(item)}>
                        <Text style={styles.action}>Whisper</Text>
                      </Pressable>
                    )}
                    {item.author_id === currentUserId && (
                      <Pressable onPress={() => handleDelete(item.id)}>
                        <Text style={[styles.action, { color: "#FF5555" }]}>Delete</Text>
                      </Pressable>
                    )}
                  </View>
                  {item.replies?.map((r) => (
                    <View key={r.id} style={styles.reply}>
                      <View style={{ flexDirection: "row", gap: 8 }}>
                        <Avatar isFami={r.is_fami} username={r.author?.username} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.user}>{r.is_fami ? "@fami" : `@${r.author?.username ?? "Creator"}`}</Text>
                          <Text style={styles.text}>{r.text}</Text>
                          {r.author_id === currentUserId && (
                            <Pressable onPress={() => handleDelete(r.id)}>
                              <Text style={[styles.action, { color: "#FF5555", marginTop: 4 }]}>Delete</Text>
                            </Pressable>
                          )}
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
                <Pressable style={styles.likeSide} onPress={async () => { await likeComment(item.id, currentUserId); refresh(); }}>
                  <Text style={{ fontSize: 22 }}>🔥</Text>
                  <Text style={styles.likeSideText}>Like</Text>
                </Pressable>
              </View>
            )}
          />
          {replyTo && <Text style={styles.replying}>Replying to @{replyTo.author?.username} • Tap to cancel</Text>}
          <View style={styles.modeRow}>
            <Pressable onPress={() => { setMode("comment"); setReplyTo(null); }} style={[styles.modeBtn, mode === "comment" && styles.modeActive]}>
              <Text style={[styles.modeText, mode === "comment" && styles.modeTextActive]}>Comment</Text>
            </Pressable>
            <Pressable onPress={() => { setMode("fami"); setReplyTo(null); }} style={[styles.modeBtn, mode === "fami" && styles.modeActive]}>
              <Text style={[styles.modeText, mode === "fami" && styles.modeTextActive]}>Ask @fami</Text>
            </Pressable>
          </View>
          <View style={styles.inputRow}>
            <TextInput value={text} onChangeText={setText} placeholder={replyTo ? "Write reply..." : mode === "fami" ? "Ask @fami..." : "Add a comment..."} placeholderTextColor="#888" style={styles.input} multiline />
            <Pressable onPress={handleSend} style={styles.sendBtn}><Text style={styles.sendText}>Send</Text></Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
      {whisperFor && (
        <WhisperSheet
          visible={!!whisperFor}
          onClose={() => setWhisperFor(null)}
          commentId={whisperFor.id}
          recipientId={whisperFor.author_id}
          recipientName={whisperFor.author?.username ?? "Creator"}
          currentUserId={currentUserId}
        />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#111", borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)", maxHeight: "90%", minHeight: "70%" },
  header: { flexDirection: "row", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.15)" },
  title: { color: "#fff", fontSize: 17, fontWeight: "700" },
  close: { color: "#fff", fontSize: 16 },
  list: { padding: 16 },
  empty: { color: "#888", textAlign: "center", marginTop: 32 },
  commentRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#222" },
  avatarEmpty: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" },
  avatarLetter: { color: "#fff", fontWeight: "800" },
  user: { color: "#fff", fontWeight: "700", fontSize: 13 },
  text: { color: "#fff", fontSize: 15, marginTop: 4 },
  actions: { flexDirection: "row", gap: 16, marginTop: 8 },
  action: { color: "#aaa", fontSize: 13 },
  reply: { marginLeft: 0, marginTop: 10, borderLeftWidth: 1, borderLeftColor: "rgba(255,255,255,0.2)", paddingLeft: 10 },
  replying: { color: "#aaa", fontSize: 12, paddingHorizontal: 16, paddingBottom: 4 },
  modeRow: { flexDirection: "row", gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  modeBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  modeActive: { backgroundColor: "#fff" },
  modeText: { color: "#fff", fontSize: 13 },
  modeTextActive: { color: "#000" },
  inputRow: { flexDirection: "row", gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.15)" },
  input: { flex: 1, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, color: "#fff", maxHeight: 100 },
  sendBtn: { backgroundColor: "#fff", borderRadius: 20, paddingHorizontal: 16, justifyContent: "center" },
  sendText: { color: "#000", fontWeight: "700" },
  likeSide: { alignItems: "center", gap: 2, paddingTop: 2 },
  likeSideText: { color: "#aaa", fontSize: 11 },
});