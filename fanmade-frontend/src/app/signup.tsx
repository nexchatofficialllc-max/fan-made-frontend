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

const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";

export default function SignupScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loopaUsername, setLoopaUsername] = useState("");
  const [heyloUsername, setHeyloUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [humanCheck, setHumanCheck] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const deviceName = `${Platform.OS === "ios" ? "iPhone" : "Android"} • ${Platform.Version} • This device`;

  // Loopa UID preview - real UID is created on signup, never changes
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
    if (/[A-Z]/.test(p) && /[0-9]/.test(p) && /[^A-Za-z0-9]/.test(p)) {
      return { label: "Strong", color: "#FFFFFF" };
    }
    return { label: "Good", color: "#FFFFFF" };
  }

  const strength = getPasswordStrength(password);