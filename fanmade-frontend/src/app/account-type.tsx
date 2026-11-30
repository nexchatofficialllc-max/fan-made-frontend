import React, { useState } from "react";
import { SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View, Alert } from "react-native";
import { useRouter } from "expo-router";
import { submitCreatorApplication, getMyApplication } from "../../lib/creator-application";

const CREATOR_TYPES = ["Video", "Manga", "Posts", "Mixed"];

export default function AccountTypeScreen() {
  const router = useRouter();
  const [accountType, setAccountType] = useState("");
  const [creatorType, setCreatorType] = useState("Video");
  const [bio, setBio] = useState("");
  const [sampleLink, setSampleLink] = useState("");
  const [saving, setSaving] = useState(false);

  // TODO: replace with real logged-in user id from your auth
  const userId = "current-user-id";

  async function handleContinue() {
    if (!accountType || saving) return;

    // Fan = no application, just go to watch-preferences
    if (accountType === "Fan") {
      router.push({ pathname: "./watch-preferences", params: { accountType } });
      return;
    }

    // Creator = submit application to backend
    setSaving(true);
    try {
      await submitCreatorApplication({ userId, creatorType, bio, sampleLink });
      Alert.alert("Application sent", "Your Creator application is pending. We will review it.");
      router.push({ pathname: "./watch-preferences", params: { accountType } });
    } catch (e: any) {
      if (e.message.includes("already a Creator")) {
        Alert.alert("Already Creator", "You are already a Creator.");
        router.push({ pathname: "./watch-preferences", params: { accountType } });
      } else if (e.message.includes("pending")) {
        Alert.alert("Already pending", "You already have a pending application.");
        const app = await getMyApplication(userId);
        console.log("My application:", app);
      } else {
        Alert.alert("Error", e.message);
      }
    }
    setSaving(false);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>What are you here as?</Text>
        <Text style={styles.subtitle}>Choose how you want to use LOOPA.</Text>

        <TouchableOpacity style={[styles.option, accountType === "Fan" && styles.optionSelected]} onPress={() => setAccountType("Fan")}>
          <Text style={[styles.optionTitle, accountType === "Fan" && styles.optionTextSelected]}>Fan</Text>
          <Text style={[styles.optionDescription, accountType === "Fan" && styles.optionTextSelected]}>Watch, follow, like, save, and join the community.</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.option, accountType === "Creator" && styles.optionSelected]} onPress={() => setAccountType("Creator")}>
          <Text style={[styles.optionTitle, accountType === "Creator" && styles.optionTextSelected]}>Creator</Text>
          <Text style={[styles.optionDescription, accountType === "Creator" && styles.optionTextSelected]}>Create and share videos, manga, and posts on LOOPA.</Text>
        </TouchableOpacity>

        {/* Creator application form — only when Creator is picked */}
        {accountType === "Creator" && (
          <View>
            <Text style={styles.label}>Creator type</Text>
            <View style={styles.typeRow}>
              {CREATOR_TYPES.map((t) => (
                <TouchableOpacity key={t} style={[styles.typeChip, creatorType === t && styles.typeChipActive]} onPress={() => setCreatorType(t)}>
                  <Text style={[styles.typeText, creatorType === t && styles.typeTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>Why do you want to be a Creator? (bio)</Text>
            <TextInput value={bio} onChangeText={setBio} placeholder="Tell us about you..." placeholderTextColor="#AAAAAA" style={styles.input} multiline />
            <Text style={styles.label}>Sample link</Text>
            <TextInput value={sampleLink} onChangeText={setSampleLink} placeholder="Link to your video / manga / post" placeholderTextColor="#AAAAAA" style={styles.input} autoCapitalize="none" />
          </View>
        )}

        <TouchableOpacity style={[styles.button, !accountType && styles.buttonDisabled]} disabled={!accountType || saving} onPress={handleContinue}>
          <Text style={styles.buttonText}>{saving ? "Sending..." : accountType === "Creator" ? "Submit Creator Application" : "Continue"}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  content: { padding: 20, paddingTop: 60 },
  title: { color: "#fff", fontSize: 28, fontWeight: "700", marginBottom: 10 },
  subtitle: { color: "#aaa", fontSize: 14, lineHeight: 21, marginBottom: 30 },
  option: { borderWidth: 1, borderColor: "#333", borderRadius: 16, padding: 20, marginBottom: 14 },
  optionSelected: { backgroundColor: "#fff", borderColor: "#fff" },
  optionTitle: { color: "#fff", fontSize: 19, fontWeight: "700", marginBottom: 6 },
  optionDescription: { color: "#aaa", fontSize: 14, lineHeight: 20 },
  optionTextSelected: { color: "#000" },
  label: { color: "#fff", fontSize: 13, fontWeight: "700", marginTop: 12, marginBottom: 8 },
  typeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  typeChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: "#333" },
  typeChipActive: { backgroundColor: "#fff", borderColor: "#fff" },
  typeText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  typeTextActive: { color: "#000" },
  input: { backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "#333", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: "#FFFFFF", fontSize: 14, marginBottom: 6, minHeight: 48 },
  button: { backgroundColor: "#fff", borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 16 },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "#000", fontSize: 16, fontWeight: "700" },
});