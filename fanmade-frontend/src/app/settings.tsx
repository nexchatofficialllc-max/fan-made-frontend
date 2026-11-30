import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLanguage } from "../lib/language";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "de", label: "Deutsch" },
  { code: "it", label: "Italiano" },
  { code: "pt", label: "Português" },
  { code: "zh", label: "中文" },
  { code: "hi", label: "हिन्दी" },
  { code: "ar", label: "العربية" },
  { code: "ru", label: "Русский" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "tr", label: "Türkçe" },
  { code: "id", label: "Bahasa Indonesia" },
  { code: "nl", label: "Nederlands" },
] as const;

type Profile = { name: string; uid: string; avatarUri: string };

export default function SettingsScreen() {
  const router = useRouter();
  const { t, code, setLanguage } = useLanguage();
  const label = LANGUAGES.find((l) => l.code === code)?.label ?? "English";
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [profile, setProfile] = useState<Profile>({ name: "Your Name", uid: "000000", avatarUri: "" });
  const [notifOn, setNotifOn] = useState(true);
  const [showLang, setShowLang] = useState(false);

  async function loadSettings() {
    setLoading(true); setLoadError(false);
    try {
      const timeout = new Promise((res) => setTimeout(res, 2500));
      const load = (async () => {
        const savedProfile = await AsyncStorage.getItem("loopa_profile");
        const savedNotif = await AsyncStorage.getItem("loopa_notifications");
        if (savedProfile) setProfile(JSON.parse(savedProfile));
        if (savedNotif !== null) setNotifOn(savedNotif === "1");
      })();
      await Promise.race([load, timeout]);
    } catch { setLoadError(true); }
    setLoading(false);
  }
  useEffect(() => { loadSettings(); }, []);

  async function toggleNotif() {
    const next = !notifOn;
    setNotifOn(next);
    await AsyncStorage.setItem("loopa_notifications", next ? "1" : "0");
  }
  async function onLogout() {
    Alert.alert(t("logout"), "Log out of Loopa?", [
      { text: "Cancel", style: "cancel" },
      { text: t("logout"), onPress: async () => { await AsyncStorage.removeItem("loopa_profile"); router.replace("/login"); } },
    ]);
  }
  async function onDelete() {
    Alert.alert(t("delete"), "Delete your Loopa account? This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: t("delete"), style: "destructive", onPress: async () => { await AsyncStorage.clear(); router.replace("/login"); } },
    ]);
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}><Text style={styles.bigL}>L</Text></SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>{t("back")}</Text></Pressable>
        <Text style={styles.title}>{t("settings")}</Text>

        {loadError && (
          <Pressable style={styles.offlineBar} onPress={loadSettings}>
            <Text style={styles.offlineText}>{t("offline")}</Text>
          </Pressable>
        )}

        <Pressable style={styles.profileCard} onPress={() => router.push("/account")}>
          <View style={styles.avatarRing}>
            {profile.avatarUri ? <Image source={{ uri: profile.avatarUri }} style={styles.avatarImg} /> : (
              <View style={styles.avatar}><MaterialCommunityIcons name="account" size={32} color="#FFFFFF" /></View>
            )}
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{profile.name}</Text>
            <Text style={styles.profileUid}>UID: {profile.uid}</Text>
          </View>
          <MaterialCommunityIcons name="check-decagram" size={22} color="#FFFFFF" />
        </Pressable>

        <Pressable style={styles.row} onPress={() => router.push("/account")}>
          <View style={styles.rowIcon}><MaterialCommunityIcons name="account-outline" size={20} color="#000000" /></View>
          <Text style={styles.rowText}>{t("account")}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <Pressable style={styles.row} onPress={() => setShowLang(true)}>
          <View style={styles.rowIcon}><MaterialCommunityIcons name="translate" size={20} color="#000000" /></View>
          <Text style={styles.rowText}>{t("language")}</Text>
          <Text style={styles.rowValue}>{label}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <Pressable style={styles.row} onPress={() => router.push("/privacy")}>
          <View style={styles.rowIcon}><MaterialCommunityIcons name="shield-check-outline" size={20} color="#000000" /></View>
          <Text style={styles.rowText}>{t("security")}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <Pressable style={styles.row} onPress={toggleNotif}>
          <View style={styles.rowIcon}><MaterialCommunityIcons name="bell-outline" size={20} color="#000000" /></View>
          <Text style={styles.rowText}>{t("notification")}</Text>
          <Text style={styles.rowValue}>{notifOn ? t("on") : t("off")}</Text>
          <View style={[styles.toggle, notifOn && styles.toggleOn]}><View style={[styles.toggleDot, notifOn && styles.toggleDotOn]} /></View>
        </Pressable>

        <Pressable style={styles.row} onPress={() => router.push("/help")}>
          <View style={styles.rowIcon}><MaterialCommunityIcons name="help-circle-outline" size={20} color="#000000" /></View>
          <Text style={styles.rowText}>{t("help")}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <Pressable style={styles.row} onPress={onLogout}>
          <View style={styles.rowIcon}><MaterialCommunityIcons name="logout" size={20} color="#000000" /></View>
          <Text style={styles.rowText}>{t("logout")}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <Pressable style={styles.deleteRow} onPress={onDelete}>
          <View style={styles.rowIcon}><MaterialCommunityIcons name="delete-outline" size={20} color="#000000" /></View>
          <Text style={styles.rowText}>{t("delete")}</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={showLang} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t("language")}</Text>
            {LANGUAGES.map((l) => (
              <Pressable key={l.code} style={styles.langRow} onPress={() => { setLanguage(l.code as any); setShowLang(false); }}>
                <Text style={styles.langText}>{l.label}</Text>
                {code === l.code && <Text style={styles.check}>✓</Text>}
              </Pressable>
            ))}
            <Pressable style={styles.closeBtn} onPress={() => setShowLang(false)}><Text style={styles.closeText}>Close</Text></Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  loadingContainer: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center" },
  bigL: { color: "#888888", fontSize: 120, fontWeight: "900" },
  content: { padding: 20, paddingBottom: 40 },
  back: { color: "#FFFFFF", fontSize: 15, marginBottom: 16 },
  title: { color: "#FFFFFF", fontSize: 30, fontWeight: "900", marginBottom: 16 },
  offlineBar: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 10, marginBottom: 12, alignItems: "center" },
  offlineText: { color: "#000000", fontSize: 12, fontWeight: "800" },
  profileCard: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", marginBottom: 16 },
  avatarRing: { width: 58, height: 58, borderRadius: 29, backgroundColor: "#000000", borderWidth: 2, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.10)", alignItems: "center", justifyContent: "center" },
  avatarImg: { width: 54, height: 54, borderRadius: 27 },
  profileInfo: { flex: 1, marginLeft: 12 },
  profileName: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  profileUid: { color: "#AAAAAA", fontSize: 12, marginTop: 3 },
  row: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", marginBottom: 10 },
  deleteRow: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)", marginBottom: 10 },
  rowIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  rowText: { flex: 1, color: "#FFFFFF", fontSize: 14, fontWeight: "700", marginLeft: 12 },
  rowValue: { color: "#AAAAAA", fontSize: 12, marginRight: 8 },
  chevron: { color: "#FFFFFF", fontSize: 20 },
  toggle: { width: 44, height: 26, borderRadius: 13, backgroundColor: "rgba(255,255,255,0.20)", padding: 2, justifyContent: "center" },
  toggleOn: { backgroundColor: "#FFFFFF" },
  toggleDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: "#AAAAAA" },
  toggleDotOn: { backgroundColor: "#000000", alignSelf: "flex-end" },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: "#111111", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 30, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  modalTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "900", marginBottom: 14 },
  langRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.10)" },
  langText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  check: { color: "#FFFFFF", fontSize: 18, fontWeight: "900" },
  closeBtn: { marginTop: 16, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, alignItems: "center" },
  closeText: { color: "#000000", fontSize: 14, fontWeight: "900" },
});