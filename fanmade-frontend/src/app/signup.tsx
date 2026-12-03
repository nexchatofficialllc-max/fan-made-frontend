// app/signup.tsx — RESTART — Screen-by-Screen — Piece 1 — Imports + State + Step 1
import React, { useState } from "react";
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { safeBack } from "../lib/safe-back";
import { supabase } from "../lib/supabase";

export default function SignupScreen() {
  const router = useRouter();
  // --- SCREEN-BY-SCREEN ---
  // Step 1 = Email + Password
  // Step 2 = Code (6-digit code sent to email)
  // Step 3 = Name / Handler (Loopa @ + Heylo name)
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Step 2 - Code
  const [code, setCode] = useState("");
  const [codeSentTo, setCodeSentTo] = useState("");

  // Step 3 - Name / Handler
  const [loopaUsername, setLoopaUsername] = useState("");
  const [heyloUsername, setHeyloUsername] = useState("");
  const [agreed, setAgreed] = useState(false);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const deviceName = `${Platform.OS === "ios" ? "iPhone" : "Android"} • ${Platform.Version} • This device`;
  const loopaUidPreview = loopaUsername.trim()
    ? `LOOPA-${loopaUsername.trim().toLowerCase().replace(/[^a-z0-9_]/g, "")}`
    : "LOOPA-...";

  function isValidEmail(v: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim().toLowerCase());
  }
  function isValidUsername(v: string) {
    return /^[a-zA-Z0-9_]{3,20}$/.test(v.trim());
  }
  function getPasswordStrength(p: string) {
    if (p.length < 6) return { label: "Too short", color: "#AAAAAA" };
    if (p.length < 8) return { label: "Okay", color: "#FFFFFF" };
    if (/[A-Z]/.test(p) && /[0-9]/.test(p) && /[^a-zA-Z0-9]/.test(p)) return { label: "Strong", color: "#FFFFFF" };
    return { label: "Good", color: "#FFFFFF" };
  }
  const strength = getPasswordStrength(password);

  async function saveLogin(uid: string, userEmail: string, loopaName: string, heyloName: string) {
    await AsyncStorage.setItem("loopa_uid", uid);
    await AsyncStorage.setItem("loopa_email", userEmail);
    await AsyncStorage.setItem("loopa_username", loopaName);
    await AsyncStorage.setItem("heylo_username", heyloName);
    await AsyncStorage.setItem("loopa_uid_display", `LOOPA-${loopaName.toLowerCase()}`);
    await AsyncStorage.setItem("loopa_logged_in", "1");
    await AsyncStorage.setItem("loopa_device", deviceName);
  }

  // --- STEP 1 → STEP 2 — Create auth user, Supabase sends 6-digit code to email ---
  async function handleStep1EmailPassword() {
    setError("");
    if (!email.trim() || !isValidEmail(email)) { setError("Please enter a valid email."); return; }
    if (!password || password.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (password !== confirmPassword) { setError("Passwords don't match."); return; }
    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data, error: authError } = await supabase.auth.signUp({ email: cleanEmail, password });
      if (authError) throw authError;
      // If email confirm is OFF, Supabase returns session at once — still go to Code screen
      // Code screen will verify, or skip if already confirmed
      setCodeSentTo(cleanEmail);
      setStep(2);
    } catch (e: any) {
      setError(e?.message || "Couldn't create account. Try again.");
    } finally { setLoading(false); }
  }
  // --- STEP 2 → STEP 3 — Verify 6-digit code sent to email ---
  async function handleVerifyCode() {
    setError("");
    const cleanCode = code.trim().replace(/\D/g, "");
    if (cleanCode.length !== 6) { setError("Enter the 6-digit code sent to your email."); return; }
    setLoading(true);
    try {
      const cleanEmail = codeSentTo || email.trim().toLowerCase();
      // Supabase OTP — type signup = code from signUp email
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanCode,
        type: "signup",
      });
      // If email confirm is OFF in Supabase, verifyOtp fails — fallback: sign in with password
      if (verifyError) {
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (loginError) throw verifyError;
        if (!loginData.user) throw verifyError;
      }
      setStep(3);
    } catch (e: any) {
      setError(e?.message || "Wrong code. Check your email and try again.");
    } finally { setLoading(false); }
  }

  async function handleResendCode() {
    setError("");
    setLoading(true);
    try {
      const cleanEmail = codeSentTo || email.trim().toLowerCase();
      const { error: resendError } = await supabase.auth.resend({ type: "signup", email: cleanEmail });
      if (resendError) throw resendError;
      setError("New code sent. Check your email.");
    } catch (e: any) {
      setError(e?.message || "Couldn't resend code.");
    } finally { setLoading(false); }
  }

  // --- STEP 3 → DONE — Save Name / Handler + Create Profile ---
  async function handleStep3CreateProfile() {
    setError("");
    if (!loopaUsername.trim() || !isValidUsername(loopaUsername)) { setError("Loopa @username must be 3-20 characters: letters, numbers, _ only."); return; }
    if (!heyloUsername.trim() || heyloUsername.trim().length < 3 || heyloUsername.trim().length > 20) { setError("Heylo Username must be 3-20 characters."); return; }
    if (!agreed) { setError("Please agree to the Terms to create your account."); return; }
    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanLoopa = loopaUsername.trim().toLowerCase();
      const cleanHeylo = heyloUsername.trim();
      // Get user from session (already verified in Step 2)
      const { data: sessionData } = await supabase.auth.getSession();
      let userId = sessionData?.session?.user?.id;
      // Fallback if session expired — sign in again with email+password
      if (!userId) {
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (loginError) throw loginError;
        userId = loginData.user?.id;
      }
      if (!userId) throw new Error("Couldn't create account. Try again.");
      const { error: profileError } = await supabase.from("profiles").insert({
        id: userId,
        email: cleanEmail,
        loopa_username: cleanLoopa,
        heylo_username: cleanHeylo,
        loopa_uid: `LOOPA-${cleanLoopa}`,
      });
      if (profileError) throw profileError;
      await supabase.from("trusted_devices").insert({ user_id: userId, device_name: deviceName });
      await saveLogin(userId, cleanEmail, cleanLoopa, cleanHeylo);
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e?.message || "Couldn't create account. Try again.");
    } finally { setLoading(false); }
  }

            async function handleGoogle() {
    setError("");
    setGoogleLoading(true);
    try {
      const redirectTo = Platform.OS === "web"
        ? `${window.location.origin}/auth-callback`
        : "loopa://auth-callback";

      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (oauthError) throw oauthError;
      if (data?.url) {
        if (Platform.OS === "web") {
          window.location.href = data.url;
          return;
        }
        const result: any = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        // Expo Go returns here with result.url = loopa://auth-callback?code=XXX
        // This is where it was stuck - we ignored result.url before
        if (result?.type === "success" && result?.url) {
          const url = result.url as string;
          const codeMatch = url.match(/code=([^&]+)/);
          const code = codeMatch ? decodeURIComponent(codeMatch[1]) : "";
          if (code) {
            const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
            if (exchangeError) throw exchangeError;
            const { data: sessionData } = await supabase.auth.getSession();
            const user = sessionData?.session?.user;
            if (user) {
              // Go to Step 3 Name / Handler
              setEmail(user.email || "");
              const gName = (user.user_metadata?.full_name || user.email?.split("@")[0] || "user").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20);
              setLoopaUsername(gName);
              setHeyloUsername(gName);
              setStep(3);
              return;
            }
          }
          // Fallback - let auth-callback handle it
          router.replace("/auth-callback" as any);
        }
        if (result?.type === "dismiss" || result?.type === "cancel") {
          setError("Google login cancelled.");
        }
      }
    } catch (e: any) {
      setError(e?.message || "Google sign-in failed. Try again.");
    } finally {
      setGoogleLoading(false);
    }
  }
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => step === 1 ? safeBack(router, "/login") : setStep((step - 1) as 1 | 2 | 3)} style={styles.backRow}>
          <Text style={styles.back}>‹ {step === 1 ? "Back" : "Back"}</Text>
        </TouchableOpacity>

        {/* Progress — 1 Email • 2 Code • 3 Name */}
        <View style={styles.progressRow}>
          <View style={[styles.progressDot, step >= 1 && styles.progressDotActive]}><Text style={styles.progressNum}>1</Text></View>
          <View style={[styles.progressLine, step >= 2 && styles.progressLineActive]} />
          <View style={[styles.progressDot, step >= 2 && styles.progressDotActive]}><Text style={styles.progressNum}>2</Text></View>
          <View style={[styles.progressLine, step >= 3 && styles.progressLineActive]} />
          <View style={[styles.progressDot, step >= 3 && styles.progressDotActive]}><Text style={styles.progressNum}>3</Text></View>
        </View>
        <Text style={styles.progressLabel}>{step === 1 ? "Step 1 of 3 — Email & Password" : step === 2 ? "Step 2 of 3 — Enter Code" : "Step 3 of 3 — Name & Handler"}</Text>

        <View>
          <Text style={styles.smallLabel}>LOOPA + HEYLO • ONE ACCOUNT</Text>
          <Text style={styles.title}>{step === 1 ? "Create your LOOPA account" : step === 2 ? "Check your email" : "Pick your name"}</Text>
          <Text style={styles.subtitle}>
            {step === 1 ? "One account, one payment, one wallet. Works in Loopa and Heylo."
            : step === 2 ? `We sent a 6-digit code to ${codeSentTo || email}. Enter it to verify your email.`
            : "This is your Loopa @ + Heylo name. Your UID never changes."}
          </Text>
        </View>

        <View style={styles.glassCard}>
          <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
          <LinearGradient colors={["rgba(255,255,255,0.16)", "rgba(255,255,255,0.04)", "rgba(0,0,0,0.50)"]} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.topReflection} />

          {/* ============ STEP 1 — EMAIL + PASSWORD ============ */}
          {step === 1 && (
            <>
              <TouchableOpacity style={styles.googleBtn} activeOpacity={0.8} onPress={handleGoogle} disabled={googleLoading || loading}>
                {googleLoading ? <ActivityIndicator color="#000000" /> : <Text style={styles.googleBtnText}>G  Continue with Google</Text>}
              </TouchableOpacity>
              <Text style={styles.googleHint}>Use your Google to create Loopa + Heylo account fast.</Text>
              <View style={styles.orRow}><View style={styles.orLine} /><Text style={styles.orText}>or with email</Text><View style={styles.orLine} /></View>
              <Text style={styles.label}>Email</Text>
              <TextInput value={email} onChangeText={(t) => { setEmail(t); setError(""); }} placeholder="you@email.com" placeholderTextColor="#666666" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={styles.input} />
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordRow}>
                <TextInput value={password} onChangeText={(t) => { setPassword(t); setError(""); }} placeholder="Create a password" placeholderTextColor="#666666" secureTextEntry={!showPassword} autoCapitalize="none" autoCorrect={false} style={[styles.input, styles.passwordInput]} />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.showButton}><Text style={styles.showText}>{showPassword ? "Hide" : "Show"}</Text></TouchableOpacity>
              </View>
              {!!password && <Text style={styles.strength}>Strength: {strength.label} • {password.length} chars</Text>}
              <Text style={styles.label}>Confirm password</Text>
              <View style={styles.passwordRow}>
                <TextInput value={confirmPassword} onChangeText={(t) => { setConfirmPassword(t); setError(""); }} placeholder="Repeat your password" placeholderTextColor="#666666" secureTextEntry={!showConfirm} autoCapitalize="none" autoCorrect={false} style={[styles.input, styles.passwordInput]} />
                <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)} style={styles.showButton}><Text style={styles.showText}>{showConfirm ? "Hide" : "Show"}</Text></TouchableOpacity>
              </View>
              {!!error && <Text style={styles.errorText}>{error}</Text>}
              <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]} activeOpacity={0.8} onPress={handleStep1EmailPassword} disabled={loading}>
                {loading ? <ActivityIndicator color="#000000" /> : <Text style={styles.buttonText}>Send Code →</Text>}
              </TouchableOpacity>
            </>
          )}

          {/* ============ STEP 2 — CODE ============ */}
          {step === 2 && (
            <>
              <Text style={styles.label}>6-digit Code</Text>
              <TextInput value={code} onChangeText={(t) => { setCode(t.replace(/[^0-9]/g, "").slice(0, 6)); setError(""); }} placeholder="123456" placeholderTextColor="#666666" keyboardType="number-pad" maxLength={6} style={[styles.input, styles.codeInput]} />
              <Text style={styles.hint}>Code sent to {codeSentTo || email}. Check spam if you don't see it.</Text>
              {!!error && <Text style={styles.errorText}>{error}</Text>}
              <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]} activeOpacity={0.8} onPress={handleVerifyCode} disabled={loading}>
                {loading ? <ActivityIndicator color="#000000" /> : <Text style={styles.buttonText}>Verify Code →</Text>}
              </TouchableOpacity>
              <TouchableOpacity onPress={handleResendCode} style={styles.resendBtn}><Text style={styles.resendText}>Resend code</Text></TouchableOpacity>
            </>
          )}

          {/* ============ STEP 3 — NAME / HANDLER ============ */}
          {step === 3 && (
            <>
              <Text style={styles.label}>Loopa @username</Text>
              <TextInput value={loopaUsername} onChangeText={(t) => { setLoopaUsername(t.replace(/\s/g, "")); setError(""); }} placeholder="@username" placeholderTextColor="#666666" autoCapitalize="none" autoCorrect={false} maxLength={20} style={styles.input} />
              <Text style={styles.hint}>This is your Loopa name. Shows as @username. 3-20 chars, letters / numbers / _</Text>
              <Text style={styles.label}>Heylo Username</Text>
              <TextInput value={heyloUsername} onChangeText={(t) => { setHeyloUsername(t); setError(""); }} placeholder="Username" placeholderTextColor="#666666" autoCapitalize="none" autoCorrect={false} maxLength={20} style={styles.input} />
              <Text style={styles.hint}>This is your Heylo name. Can be different from Loopa. Shows as Username, no @.</Text>
              <View style={styles.uidBox}>
                <Text style={styles.uidLabel}>Your Loopa UID</Text>
                <Text style={styles.uidValue}>{loopaUidPreview}</Text>
                <Text style={styles.uidHint}>Your UID is your account ID for Loopa + Heylo. It never changes.</Text>
              </View>
              <TouchableOpacity style={styles.termsRow} onPress={() => setAgreed(!agreed)} activeOpacity={0.8}>
                <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>{agreed && <Text style={styles.checkMark}>✓</Text>}</View>
                <Text style={styles.termsText}>I agree to the Terms and Privacy Policy. I know my bio is auto-generated by Fami from my Loopa + Heylo usage.</Text>
              </TouchableOpacity>
              {!!error && <Text style={styles.errorText}>{error}</Text>}
              <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]} activeOpacity={0.8} onPress={handleStep3CreateProfile} disabled={loading}>
                {loading ? <ActivityIndicator color="#000000" /> : <Text style={styles.buttonText}>Create Account</Text>}
              </TouchableOpacity>
              <Text style={styles.deviceHint}>Signing up from: {deviceName}</Text>
              <Text style={styles.deviceHint2}>This first device is trusted automatically. New devices will need Approve / Decline.</Text>
            </>
          )}
        </View>
        <TouchableOpacity style={styles.loginLink} onPress={() => router.push("./login")}>
          <Text style={styles.loginText}>Already have an account? <Text style={styles.loginBold}>Log in</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  content: { padding: 20, paddingBottom: 40 },
  backRow: { alignSelf: "flex-start", paddingVertical: 6, paddingRight: 12 },
  back: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
  progressRow: { flexDirection: "row", alignItems: "center", marginTop: 8, marginBottom: 6 },
  progressDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.05)" },
  progressDotActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  progressNum: { color: "#000000", fontSize: 13, fontWeight: "800" },
  progressLine: { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.20)", marginHorizontal: 6 },
  progressLineActive: { backgroundColor: "#FFFFFF" },
  progressLabel: { color: "#AAAAAA", fontSize: 11, fontWeight: "800", letterSpacing: 1, marginBottom: 14 },
  smallLabel: { color: "#AAAAAA", fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  title: { color: "#FFFFFF", fontSize: 28, fontWeight: "800", marginTop: 6, marginBottom: 10, letterSpacing: -0.5 },
  subtitle: { color: "#AAAAAA", fontSize: 14, lineHeight: 21, marginBottom: 20 },
  glassCard: { borderRadius: 24, padding: 18, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", backgroundColor: "rgba(0,0,0,0.35)", shadowColor: "#FFFFFF", shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  topReflection: { position: "absolute", top: 0, left: 28, right: 28, height: 1, backgroundColor: "rgba(255,255,255,0.70)" },
  googleBtn: { backgroundColor: "#FFFFFF", borderRadius: 14, paddingVertical: 15, alignItems: "center", marginTop: 4 },
  googleBtnText: { color: "#000000", fontSize: 15, fontWeight: "800" },
  googleHint: { color: "#888888", fontSize: 11, textAlign: "center", marginTop: 8 },
  orRow: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 16 },
  orLine: { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.20)" },
  orText: { color: "#AAAAAA", fontSize: 12, fontWeight: "700" },
  label: { color: "#FFFFFF", fontSize: 12, fontWeight: "700", marginBottom: 8, marginTop: 10 },
  input: { minHeight: 52, borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 14, paddingHorizontal: 16, color: "#FFFFFF", fontSize: 15, marginBottom: 6 },
  codeInput: { fontSize: 22, letterSpacing: 8, textAlign: "center", fontWeight: "800" },
  hint: { color: "#888888", fontSize: 11, lineHeight: 15, marginBottom: 6 },
  uidBox: { borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.30)", backgroundColor: "rgba(255,255,255,0.08)", padding: 12, marginTop: 8, marginBottom: 6 },
  uidLabel: { color: "#AAAAAA", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  uidValue: { color: "#FFFFFF", fontSize: 15, fontWeight: "800", marginTop: 4 },
  uidHint: { color: "#888888", fontSize: 11, lineHeight: 15, marginTop: 4 },
  passwordRow: { position: "relative", justifyContent: "center" },
  passwordInput: { paddingRight: 60 },
  showButton: { position: "absolute", right: 14, top: 14 },
  showText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  strength: { color: "#AAAAAA", fontSize: 11, marginBottom: 6 },
  termsRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 10, marginBottom: 12 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: "rgba(255,255,255,0.50)", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.05)" },
  checkboxChecked: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  checkMark: { color: "#000000", fontSize: 14, fontWeight: "900" },
  termsText: { color: "#AAAAAA", fontSize: 12, lineHeight: 17, flex: 1 },
  errorText: { color: "#FFFFFF", backgroundColor: "rgba(255,80,80,0.18)", borderWidth: 1, borderColor: "rgba(255,120,120,0.40)", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, lineHeight: 18, marginBottom: 12 },
  button: { backgroundColor: "#FFFFFF", borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 4, shadowColor: "#FFFFFF", shadowOpacity: 0.15, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#000000", fontSize: 16, fontWeight: "800" },
  resendBtn: { alignItems: "center", paddingVertical: 12, marginTop: 6 },
  resendText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  deviceHint: { color: "#888888", fontSize: 11, textAlign: "center", marginTop: 14 },
  deviceHint2: { color: "#888888", fontSize: 11, textAlign: "center", marginTop: 4, lineHeight: 15 },
  loginLink: { alignItems: "center", marginTop: 22, paddingVertical: 6 },
  loginText: { color: "#AAAAAA", fontSize: 14 },
  loginBold: { color: "#FFFFFF", fontWeight: "800" },
});