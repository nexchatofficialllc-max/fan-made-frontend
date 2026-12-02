import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { safeBack } from "../lib/safe-back";
import { supabase } from "../lib/supabase";

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const deviceName = `${Platform.OS === "ios" ? "iPhone" : "Android"} • ${Platform.Version} • This device`;

  function isValidEmail(v: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim().toLowerCase());
  }

  async function saveLogin(
    uid: string,
    userEmail: string,
    loopaName: string,
    heyloName: string
  ) {
    await AsyncStorage.setItem("loopa_uid", uid);
    await AsyncStorage.setItem("loopa_email", userEmail);
    await AsyncStorage.setItem("loopa_username", loopaName);
    await AsyncStorage.setItem("heylo_username", heyloName);
    await AsyncStorage.setItem("loopa_uid_display", `LOOPA-${loopaName.toLowerCase()}`);
    await AsyncStorage.setItem("loopa_logged_in", "1");
    await AsyncStorage.setItem("loopa_device", deviceName);
  }
  async function handleLogin() {
    setError("");
    if (!email.trim() || !isValidEmail(email)) {
      setError("Please enter a valid email.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (loginError) throw loginError;
      const user = data.user;
      if (!user) throw new Error("Login did not return user. Try again.");
      let loopaName = cleanEmail.split("@")[0].replace(/[^a-z0-9_]/g, "").slice(0, 20);
      let heyloName = loopaName;
      const { data: profile } = await supabase
        .from("profiles")
        .select("loopa_username, heylo_username")
        .eq("id", user.id)
        .single();
      if (profile?.loopa_username) loopaName = profile.loopa_username;
      if (profile?.heylo_username) heyloName = profile.heylo_username;
      await saveLogin(user.id, cleanEmail, loopaName, heyloName);
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e?.message || "Couldn't log in. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setGoogleLoading(true);
    try {
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: "loopa://auth-callback" },
      });
      if (oauthError) throw oauthError;
      if (data?.url) {
        const result: any = await WebBrowser.openAuthSessionAsync(data.url, "loopa://auth-callback");
        if (result?.type !== "success") {
          setGoogleLoading(false);
          return;
        }
        const { data: sessionData } = await supabase.auth.getSession();
        const user = sessionData?.session?.user;
        if (!user) throw new Error("Google login did not return user.");
        let gName = (user.user_metadata?.full_name || user.email?.split("@")[0] || "user")
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "")
          .slice(0, 20);
        const { data: profile } = await supabase
          .from("profiles")
          .select("loopa_username, heylo_username")
          .eq("id", user.id)
          .single();
        if (profile?.loopa_username) gName = profile.loopa_username;
        const heyloName = profile?.heylo_username || gName;
        if (!profile) {
          await supabase.from("profiles").insert({
            id: user.id,
            email: user.email || "",
            loopa_username: gName,
            heylo_username: heyloName,
            loopa_uid: `LOOPA-${gName}`,
          });
        }
        await saveLogin(user.id, user.email || "", gName, heyloName);
        router.replace("/(tabs)");
      }
    } catch (e: any) {
      setError(e?.message || "Google sign-in failed. Try again.");
    } finally {
      setGoogleLoading(false);
    }
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => safeBack(router, "/signup")}>
          <Text style={styles.back}>‹ Back</Text>
        </TouchableOpacity>

        <Animated.View entering={FadeInDown.duration(300)}>
          <Text style={styles.smallLabel}>LOOPA + HEYLO • ONE ACCOUNT</Text>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>
            Log in to Loopa + Heylo with one account. Your videos, follows, and chats stay with you.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.duration(400).delay(80)}>
          <View style={styles.glassCard}>
            <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
            <LinearGradient
              colors={["rgba(255,255,255,0.16)", "rgba(255,255,255,0.04)", "rgba(0,0,0,0.50)"]}
              locations={[0, 0.35, 1]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.topReflection} />

            <TouchableOpacity
              style={styles.googleBtn}
              activeOpacity={0.8}
              onPress={handleGoogle}
              disabled={googleLoading || loading}
            >
              {googleLoading ? (
                <ActivityIndicator color="#000000" />
              ) : (
                <Text style={styles.googleBtnText}>G  Continue with Google</Text>
              )}
            </TouchableOpacity>
            <Text style={styles.googleHint}>Log in fast with the Google you signed up with.</Text>

            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>or with email</Text>
              <View style={styles.orLine} />
            </View>

            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={(t) => { setEmail(t); setError(""); }}
              placeholder="you@email.com"
              placeholderTextColor="#AAAAAA"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />

            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordRow}>
              <TextInput
                value={password}
                onChangeText={(t) => { setPassword(t); setError(""); }}
                placeholder="Your password"
                placeholderTextColor="#AAAAAA"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.input, styles.passwordInput]}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.showButton}>
                <Text style={styles.showText}>{showPassword ? "Hide" : "Show"}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              onPress={async () => {
                if (!email.trim() || !isValidEmail(email)) {
                  setError("Enter your email first, then tap Forgot password.");
                  return;
                }
                setLoading(true);
                try {
                  const { error: resetError } = await supabase.auth.resetPasswordForEmail(
                    email.trim().toLowerCase()
                  );
                  if (resetError) throw resetError;
                  setError("Reset link sent. Check your email.");
                } catch (e: any) {
                  setError(e?.message || "Couldn't send reset link.");
                } finally {
                  setLoading(false);
                }
              }}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            {!!error && <Text style={styles.errorText}>{error}</Text>}

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              activeOpacity={0.8}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#000000" /> : <Text style={styles.buttonText}>Log In</Text>}
            </TouchableOpacity>

            <Text style={styles.deviceHint}>Logging in from: {deviceName}</Text>
            <Text style={styles.deviceHint2}>This device stays logged in. App will not forget you.</Text>

            <View style={styles.helpBox}>
              <Text style={styles.helpTitle}>Trouble logging in?</Text>
              <Text style={styles.helpText}>
                Make sure you use the same email you signed up with. If you signed up with Google, use Continue with Google, not email password.
              </Text>
            </View>
          </View>
        </Animated.View>

        <TouchableOpacity style={styles.signupLink} onPress={() => router.push("./signup")}>
          <Text style={styles.signupText}>
            Don&apos;t have an account? <Text style={styles.signupBold}>Create account</Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.signupLink} onPress={() => router.replace("/(tabs)")}>
          <Text style={styles.signupText}>
            Just want to watch? <Text style={styles.signupBold}>Continue without login</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  back: {
    color: "#FFFFFF",
    fontSize: 16,
    marginBottom: 24,
  },
  smallLabel: {
    color: "#AAAAAA",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "800",
    marginTop: 6,
    marginBottom: 10,
  },
  subtitle: {
    color: "#AAAAAA",
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 20,
  },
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
  },
  topReflection: {
    position: "absolute",
    top: 0,
    left: 28,
    right: 28,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.70)",
  },
  googleBtn: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 4,
  },
  googleBtnText: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "800",
  },
  googleHint: {
    color: "#AAAAAA",
    fontSize: 11,
    textAlign: "center",
    marginTop: 8,
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 14,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.20)",
  },
  orText: {
    color: "#AAAAAA",
    fontSize: 12,
    fontWeight: "700",
  },
  label: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
    marginTop: 8,
  },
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
  passwordRow: {
    position: "relative",
    justifyContent: "center",
  },
  passwordInput: {
    paddingRight: 60,
  },
  showButton: {
    position: "absolute",
    right: 14,
    top: 14,
  },
  showText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  forgotText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    textAlign: "right",
    marginTop: 4,
    marginBottom: 8,
  },
  errorText: {
    color: "#FFFFFF",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.30)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  button: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "800",
  },
  deviceHint: {
    color: "#AAAAAA",
    fontSize: 11,
    textAlign: "center",
    marginTop: 14,
  },
  deviceHint2: {
    color: "#AAAAAA",
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
  },
  helpBox: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.20)",
    backgroundColor: "rgba(255,255,255,0.06)",
    padding: 12,
    marginTop: 14,
  },
  helpTitle: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 4,
  },
  helpText: {
    color: "#AAAAAA",
    fontSize: 12,
    lineHeight: 17,
  },
  signupLink: {
    alignItems: "center",
    marginTop: 18,
  },
  signupText: {
    color: "#AAAAAA",
    fontSize: 14,
  },
  signupBold: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
});