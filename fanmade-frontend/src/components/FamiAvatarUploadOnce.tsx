import React, { useEffect, useState } from "react";
import { Alert, Text, TouchableOpacity, StyleSheet } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { isFamiAvatarLocked, uploadFamiAvatar } from "../lib/fami-avatar";
export default function FamiAvatarUploadOnce() {
  const [done, setDone] = useState<boolean | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    (async () => {
      const locked = await isFamiAvatarLocked();
      setDone(locked);
    })();
  }, []);

  // Locked = closed forever, button never shows again
  if (done === null) return null;
  if (done) return null;
  async function onUpload() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.9,
    });
    if (res.canceled) return;
    const uri = res.assets[0].uri;
    setUploading(true);
    try {
      // Upload like before, then lib locks it forever
      await uploadFamiAvatar(uri);
      setDone(true);
      Alert.alert("Done", "Fami avatar uploaded. Button closed forever.");
    } catch (e: any) {
      Alert.alert("Failed", e?.message || "Upload failed");
    }
    setUploading(false);
  }
  return (
    <TouchableOpacity onPress={onUpload} style={styles.glassBtn} disabled={uploading}>
      <Text style={styles.btnText}>{uploading ? "Uploading..." : "Upload Fami Avatar - One Time Only"}</Text>
      <Text style={styles.sub}>After this, button closes forever</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  glassBtn: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    borderRadius: 24,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: "center",
    shadowColor: "#FFFFFF",
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  btnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  sub: { color: "rgba(255,255,255,0.6)", fontSize: 11, marginTop: 4 },
});