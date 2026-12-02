import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useLanguage } from "../lib/language";
import { supabase } from "../lib/supabase";

function BouncingDots() {
  const d1 = React.useRef(new Animated.Value(0)).current;
  const d2 = React.useRef(new Animated.Value(0)).current;
  const d3 = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const bounce = (v: any, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: -12, duration: 300, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay(200),
        ])
      );
    };
    const a1 = bounce(d1, 0);
    const a2 = bounce(d2, 150);
    const a3 = bounce(d3, 300);
    a1.start();
    a2.start();
    a3.start();
    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [d1, d2, d3]);

  return (
    <View style={styles.dotsRow}>
      <Animated.View style={[styles.dot, { transform: [{ translateY: d1 }] }]} />
      <Animated.View style={[styles.dot, { transform: [{ translateY: d2 }] }]} />
      <Animated.View style={[styles.dot, { transform: [{ translateY: d3 }] }]} />
    </View>
  );
}

export default function AccountScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [uid, setUid] = useState("");
  const [loopaName, setLoopaName] = useState("");
  const [heyloName, setHeyloName] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  async function loadAccount() {
    setLoading(true);
    try {
      const savedEmail = await AsyncStorage.getItem("loopa_email");
      const savedUid = await AsyncStorage.getItem("loopa_uid_display") || await AsyncStorage.getItem("loopa_uid");
      const savedLoopa = await AsyncStorage.getItem("loopa_username");
      const savedHeylo = await AsyncStorage.getItem("heylo_username");
      if (savedEmail) setEmail(savedEmail);
      if (savedUid) setUid(savedUid);
      if (savedLoopa) setLoopaName(savedLoopa);
      if (savedHeylo) setHeyloName(savedHeylo);

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        if (user.email) setEmail(user.email);
        const { data: profile } = await supabase
          .from("profiles")
          .select("email, loopa_username, heylo_username, loopa_uid")
          .eq("id", user.id)
          .single();
        if (profile) {
          if (profile.email) setEmail(profile.email);
          if (profile.loopa_uid) setUid(profile.loopa_uid);
          if (profile.loopa_username) setLoopaName(profile.loopa_username);
          if (profile.heylo_username) setHeyloName(profile.heylo_username);
          await AsyncStorage.setItem("loopa_email", profile.email || user.email || "");
          await AsyncStorage.setItem("loopa_username", profile.loopa_username || "");
          await AsyncStorage.setItem("heylo_username", profile.heylo_username || "");
          await AsyncStorage.setItem("loopa_uid_display", profile.loopa_uid || "");
        }
      }
    } catch {}
    setLoading(false);
  }

  useEffect(() => { loadAccount(); }, []);

  async function copyUid() {
    if (!uid) return;
    await Clipboard.setStringAsync(uid);
    setMessage("UID copied.");
    setTimeout(() => setMessage(""), 2000);
  }

  async function saveNames() {
    setSaving(true);
    setMessage("");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not logged in.");
      const { error } = await supabase
        .from("profiles")
        .update({ loopa_username: loopaName.trim().toLowerCase(), heylo_username: heyloName.trim() })
        .eq("id", user.id);
      if (error) throw error;
      await AsyncStorage.setItem("loopa_username", loopaName.trim().toLowerCase());
      await AsyncStorage.setItem("heylo_username", heyloName.trim());
      setMessage("Saved.");
    } catch (e: any) {
      setMessage(e?.message || "Couldn't save.");
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(""), 2500);
    }
  }

  async function sendResetPassword() {
    if (!email) {
      setMessage("No email on this account.");
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
      if (error) throw error;
      Alert.alert("Reset password", `Reset link sent to ${email}. Check your email.`);
    } catch (e: any) {
      Alert.alert("Reset failed", e?.message || "Try again.");
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <BouncingDots />
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>{t("back")}</Text></Pressable>
        <Text style={styles.title}>{t("account")}</Text>
        <Text style={styles.subtitle}>Your Loopa + Heylo account. Email + UID are collected here. UID never changes.</Text>

        <View style={styles.glassCard}>
          <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={["rgba(255,255,255,0.16)", "rgba(255,255,255,0.04)", "rgba(0,0,0,0.50)"]}
            locations={[0, 0.35, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.topReflection} />

          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@email.com"
            placeholderTextColor="#AAAAAA"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          <Text style={styles.hint}>This email is used for login + reset password. Collected on signup.</Text>

          <Text style={styles.label}>Your Loopa UID</Text>
          <View style={styles.uidBox}>
            <View style={{ flex: 1 }}>
              <Text style={styles.uidValue}>{uid || "LOOPA-..."}</Text>
              <Text style={styles.uidHint}>Your account ID for Loopa + Heylo. Never changes. Copy it for support.</Text>
            </View>
            <Pressable onPress={copyUid} style={styles.copyBtn}>
              <Text style={styles.copyText}>Copy</Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Loopa @username</Text>
          <TextInput
            value={loopaName}
            onChangeText={(v) => setLoopaName(v.replace(/\s/g, ""))}
            placeholder="@username"
            placeholderTextColor="#AAAAAA"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            style={styles.input}
          />

          <Text style={styles.label}>Heylo Username</Text>
          <TextInput
            value={heyloName}
            onChangeText={setHeyloName}
            placeholder="Username"
            placeholderTextColor="#AAAAAA"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            style={styles.input}
          />

          {!!message && <Text style={styles.messageText}>{message}</Text>}

          <Pressable
            style={[styles.saveBtn, saving && styles.btnDisabled]}
            onPress={saveNames}
            disabled={saving}
          >
            {saving ? <ActivityIndicator color="#000000" /> : <Text style={styles.saveBtnText}>Save Names</Text>}
          </Pressable>
          <View style={styles.divider} />

          <Text style={styles.label}>Password</Text>
          <Text style={styles.hint}>Forgot your password? Send a reset link to your email above.</Text>
          <Pressable style={styles.resetBtn} onPress={sendResetPassword}>
            <MaterialCommunityIcons name="lock-reset" size={20} color="#000000" />
            <Text style={styles.resetBtnText}>Send Reset Password Link</Text>
          </Pressable>
          <Text style={styles.hint}>Link goes to your email. Tap it, set new password, then log in again.</Text>
        </View>

        <View style={styles.glassCard}>
          <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={["rgba(255,255,255,0.14)", "rgba(255,255,255,0.03)", "rgba(0,0,0,0.40)"]}
            locations={[0, 0.35, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.topReflection} />
          <Text style={styles.infoTitle}>How Reset Works</Text>
          <Text style={styles.infoText}>1. Tap Send Reset Password Link.</Text>
          <Text style={styles.infoText}>2. Open your email, tap the link.</Text>
          <Text style={styles.infoText}>3. Type new password, save.</Text>
          <Text style={styles.infoText}>4. Come back to Loopa, log in with new password.</Text>
          <Text style={styles.infoText}>Your UID, videos, and follows stay. Only password changes.</Text>
        </View>

        <Pressable style={styles.backToSettings} onPress={() => router.push("/settings")}>
          <Text style={styles.backToSettingsText}>Back to Settings</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  loadingContainer: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center" },
  dotsRow: { flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#FFFFFF" },
  content: { padding: 20, paddingBottom: 40 },
  back: { color: "#FFFFFF", fontSize: 15, marginBottom: 16 },
  title: { color: "#FFFFFF", fontSize: 30, fontWeight: "900", marginBottom: 6 },
  subtitle: { color: "#AAAAAA", fontSize: 13, lineHeight: 19, marginBottom: 16 },
  glassCard: {
    borderRadius: 24,
    padding: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.30)",
    backgroundColor: "rgba(0,0,0,0.35)",
    shadowColor: "#FFFFFF",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    marginBottom: 14,
  },
  topReflection: {
    position: "absolute",
    top: 0,
    left: 28,
    right: 28,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.70)",
  },
  label: { color: "#FFFFFF", fontSize: 12, fontWeight: "700", marginBottom: 8, marginTop: 8 },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.30)",
    backgroundColor: "rgba(0,0,0,0.40)",
    borderRadius: 14,
    paddingHorizontal: 16,
    color: "#FFFFFF",
    fontSize: 15,
    marginBottom: 6,
  },
  hint: { color: "#AAAAAA", fontSize: 11, lineHeight: 15, marginBottom: 6 },
  uidBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.30)",
    backgroundColor: "rgba(255,255,255,0.08)",
    padding: 12,
    marginBottom: 6,
  },
  uidValue: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  uidHint: { color: "#AAAAAA", fontSize: 11, lineHeight: 15, marginTop: 4 },
  copyBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  copyText: { color: "#000000", fontSize: 12, fontWeight: "800" },
  messageText: {
    color: "#FFFFFF",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.30)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    marginTop: 8,
    marginBottom: 8,
  },
  saveBtn: { backgroundColor: "#FFFFFF", borderRadius: 14, paddingVertical: 15, alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  saveBtnText: { color: "#000000", fontSize: 15, fontWeight: "800" },
  divider: { height: 1, backgroundColor: "rgba(255,255,255,0.20)", marginVertical: 14 },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 6,
    marginBottom: 6,
  },
  resetBtnText: { color: "#000000", fontSize: 14, fontWeight: "800" },
  infoTitle: { color: "#FFFFFF", fontSize: 14, fontWeight: "800", marginBottom: 8 },
  infoText: { color: "#AAAAAA", fontSize: 12, lineHeight: 18, marginBottom: 2 },
  backToSettings: { alignItems: "center", marginTop: 14, paddingVertical: 10 },
  backToSettingsText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
});