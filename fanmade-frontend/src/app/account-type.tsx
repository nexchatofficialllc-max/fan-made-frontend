import React, { useState } from "react";
import { SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useLanguage } from "../lib/language";

const API_URL = "https://fan-made-backend.nexchatofficialllc.workers.dev";

async function submitCreatorApplication(input: { userId: string; creatorType: string; bio: string; sampleLink: string }) {
  const res = await fetch(`${API_URL}/creator-application`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || data?.message || "Failed to submit application");
  return data;
}

async function getMyApplication(userId: string) {
  const res = await fetch(`${API_URL}/creator-application?userId=${encodeURIComponent(userId)}`);
  const data: any = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || data?.message || "Failed to load application");
  return data;
}

function tr(t: (k: string) => string, key: string, fallback: string) {
  const v = t(key);
  return v === key ? fallback : v;
}

// Manga removed
const CREATOR_TYPES = [
  { value: "Video", key: "video", fallback: "Video" },
  { value: "Posts", key: "posts", fallback: "Posts" },
  { value: "Mixed", key: "mixed", fallback: "Mixed" },
];

export default function AccountTypeScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const [accountType, setAccountType] = useState("");
  const [creatorType, setCreatorType] = useState("Video");
  const [bio, setBio] = useState("");
  const [sampleLink, setSampleLink] = useState("");
  const [saving, setSaving] = useState(false);

  const userId = "current-user-id";

  async function handleContinue() {
    if (!accountType || saving) return;

    if (accountType === "Fan") {
      router.push({ pathname: "./watch-preferences", params: { accountType } });
      return;
    }

    setSaving(true);
    try {
      await submitCreatorApplication({ userId, creatorType, bio, sampleLink });
      Alert.alert(tr(t, "appSent", "Application sent"), tr(t, "appSentMsg", "Your Creator application is pending. We will review it."));
      router.push({ pathname: "./watch-preferences", params: { accountType } });
    } catch (e: any) {
      if (e.message.includes("already a Creator")) {
        Alert.alert(tr(t, "alreadyCreator", "Already Creator"), tr(t, "alreadyCreatorMsg", "You are already a Creator."));
        router.push({ pathname: "./watch-preferences", params: { accountType } });
      } else if (e.message.includes("pending")) {
        Alert.alert(tr(t, "alreadyPending", "Already pending"), tr(t, "alreadyPendingMsg", "You already have a pending application."));
        const app = await getMyApplication(userId);
        console.log("My application:", app);
      } else {
        Alert.alert(tr(t, "error", "Error"), e.message);
      }
    }
    setSaving(false);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{tr(t, "whatAreYouHereAs", "What are you here as?")}</Text>
        <Text style={styles.subtitle}>{tr(t, "chooseHow", "Choose how you want to use LOOPA.")}</Text>

        <TouchableOpacity style={[styles.option, accountType === "Fan" && styles.optionSelected]} onPress={() => setAccountType("Fan")}>
          <Text style={[styles.optionTitle, accountType === "Fan" && styles.optionTextSelected]}>{tr(t, "fan", "Fan")}</Text>
          <Text style={[styles.optionDescription, accountType === "Fan" && styles.optionTextSelected]}>{tr(t, "fanDesc", "Watch, follow, like, save, and join the community.")}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.option, accountType === "Creator" && styles.optionSelected]} onPress={() => setAccountType("Creator")}>
          <Text style={[styles.optionTitle, accountType === "Creator" && styles.optionTextSelected]}>{tr(t, "creator", "Creator")}</Text>
          <Text style={[styles.optionDescription, accountType === "Creator" && styles.optionTextSelected]}>{tr(t, "creatorDesc", "Create and share videos and posts on LOOPA.")}</Text>
        </TouchableOpacity>

        {accountType === "Creator" && (
          <View>
            <Text style={styles.label}>{tr(t, "creatorType", "Creator type")}</Text>
            <View style={styles.typeRow}>
              {CREATOR_TYPES.map((ct) => (
                <TouchableOpacity key={ct.value} style={[styles.typeChip, creatorType === ct.value && styles.typeChipActive]} onPress={() => setCreatorType(ct.value)}>
                  <Text style={[styles.typeText, creatorType === ct.value && styles.typeTextActive]}>{tr(t, ct.key, ct.fallback)}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>{tr(t, "whyCreator", "Why do you want to be a Creator? (bio)")}</Text>
            <TextInput value={bio} onChangeText={setBio} placeholder={tr(t, "tellAboutYou", "Tell us about you...")} placeholderTextColor="#AAAAAA" style={styles.input} multiline />
            <Text style={styles.label}>{tr(t, "sampleLink", "Sample link")}</Text>
            <TextInput value={sampleLink} onChangeText={setSampleLink} placeholder={tr(t, "linkPlaceholder", "Link to your video / post")} placeholderTextColor="#AAAAAA" style={styles.input} autoCapitalize="none" />
          </View>
        )}

        <TouchableOpacity style={[styles.button, !accountType && styles.buttonDisabled]} disabled={!accountType || saving} onPress={handleContinue}>
          <Text style={styles.buttonText}>{saving ? tr(t, "sending", "Sending...") : accountType === "Creator" ? tr(t, "submitCreatorApp", "Submit Creator Application") : tr(t, "continue", "Continue")}</Text>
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