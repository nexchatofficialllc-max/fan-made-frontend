// app/google-login.tsx — Google INSIDE Loopa — WebView, never leaves app
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { supabase } from "../lib/supabase";

export default function GoogleLoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const googleUrl = params.url as string;
  const [loading, setLoading] = useState(true);

  // WebView sees loopa://auth-callback?code=XXX — catch it inside app
  function handleNavChange(nav: any) {
    const url = nav.url as string;
    if (url.startsWith("loopa://auth-callback")) {
      // Extract code from URL
      const codeMatch = url.match(/code=([^&]+)/);
      const code = codeMatch ? decodeURIComponent(codeMatch[1]) : "";
      if (code) {
        finishGoogle(code);
      }
    }
  }

  async function finishGoogle(code: string) {
    try {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) throw error;
      // Go to auth-callback to check profile → Step 3 Name/Handler or Home
      router.replace("/auth-callback");
    } catch (e: any) {
      router.replace("/signup");
    }
  }

  if (!googleUrl) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.text}>No Google URL. Go back.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>‹ Back</Text></TouchableOpacity>
        <Text style={styles.title}>Continue with Google</Text>
        <View style={{ width: 40 }} />
      </View>
      {loading && <ActivityIndicator color="#FFFFFF" style={{ marginTop: 20 }} />}
      <WebView
        source={{ uri: googleUrl }}
        onNavigationStateChange={handleNavChange}
        onLoadEnd={() => setLoading(false)}
        style={{ flex: 1, backgroundColor: "#FFFFFF" }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 },
  back: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
  title: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  text: { color: "#FFFFFF", fontSize: 15, textAlign: "center", marginTop: 40 },
});