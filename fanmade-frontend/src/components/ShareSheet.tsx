// components/ShareSheet.tsx - Real Share
import React, { useState } from "react";
import { Modal, View, Text, Pressable, StyleSheet, Share, Alert } from "react-native";
import { BlurView } from "expo-blur";
import * as Clipboard from "expo-clipboard";

type Props = { visible?: boolean; onClose?: () => void; videoId?: string; title?: string; authorName?: string };

export default function ShareSheet({ visible = false, onClose, videoId, title, authorName }: Props) {
  const [copied, setCopied] = useState(false);
  const link = videoId ? `https://loopa.app/video/${videoId}` : "https://loopa.app";

  async function handleCopy() {
    try {
      await Clipboard.setStringAsync(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      Alert.alert("Link", link);
    }
  }

  async function handleSystemShare() {
    try {
      await Share.share({
        message: `${title ? title + " - " : ""}@${authorName || "Loopa"} on Loopa\n${link}`,
        url: link,
      });
    } catch {}
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
          <Text style={styles.title}>Share this Loop</Text>
          {title ? <Text style={styles.videoTitle} numberOfLines={2}>{title}</Text> : null}
          {authorName ? <Text style={styles.sub}>@{authorName} • Loopa</Text> : <Text style={styles.sub}>By Loop Studio — Loopa</Text>}
          <Pressable style={styles.btn} onPress={handleCopy}>
            <Text style={styles.btnText}>{copied ? "Copied ✓" : "Copy Link"}</Text>
          </Pressable>
          <Pressable style={styles.btn} onPress={handleSystemShare}>
            <Text style={styles.btnText}>Share to Heylo / Apps</Text>
          </Pressable>
          <Pressable onPress={onClose}><Text style={styles.close}>Close</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "rgba(0,0,0,0.35)", borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", overflow: "hidden", padding: 20, gap: 12 },
  title: { color: "#fff", fontSize: 18, fontWeight: "700", textAlign: "center" },
  videoTitle: { color: "#fff", fontSize: 14, fontWeight: "600", textAlign: "center" },
  sub: { color: "#aaa", fontSize: 12, textAlign: "center" },
  btn: { backgroundColor: "#fff", borderRadius: 20, paddingVertical: 12, alignItems: "center" },
  btnText: { color: "#000", fontWeight: "700" },
  close: { color: "#fff", textAlign: "center", marginTop: 6 },
});