import React, { useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { Slot, usePathname, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLanguage } from "../../lib/language";

export default function TabsLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  function isActive(path: string) {
    return pathname === path || pathname.startsWith(path + "/");
  }

  function TabButton({ label, icon, activeIcon, path, isCreate }: { label: string; icon: any; activeIcon: any; path: string; isCreate?: boolean }) {
    const active = isCreate ? false : isActive(path);
    const scale = useRef(new Animated.Value(1)).current;

    function pressIn() {
      Animated.spring(scale, { toValue: 0.88, useNativeDriver: true, speed: 40, bounciness: 14 }).start();
    }
    function pressOut() {
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 16 }).start();
    }

    return (
      <Pressable
        style={styles.tabBtn}
        onPressIn={pressIn}
        onPressOut={pressOut}
        onPress={() => router.push(path as any)}
      >
        <Animated.View style={[{ transform: [{ scale }] }, styles.tabInner]}>
          {isCreate ? (
            <View style={styles.createGlass}>
              <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
              <View style={styles.glassShine} />
              <MaterialCommunityIcons name="plus" size={26} color="#000000" />
            </View>
          ) : (
            <View style={[styles.iconGlass, active && styles.iconGlassActive]}>
              <BlurView intensity={active ? 60 : 30} tint="dark" style={StyleSheet.absoluteFill} />
              <View style={styles.glassShine} />
              <MaterialCommunityIcons
                name={active ? activeIcon : icon}
                size={24}
                color={active ? "#FFFFFF" : "#AAAAAA"}
              />
            </View>
          )}
          <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
        </Animated.View>
      </Pressable>
    );
  }
  return (
    <View style={styles.container}>
      <View style={styles.slot}>
        <Slot />
      </View>

      <BlurView intensity={80} tint="dark" style={[styles.barWrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <View style={styles.barGlassShine} />
        <View style={styles.bar}>
          <TabButton label={t("home")} icon="home-outline" activeIcon="home" path="/(tabs)" />
          <TabButton label={t("explore")} icon="magnify" activeIcon="magnify" path="/(tabs)/explore" />
          <TabButton label={t("create")} icon="plus" activeIcon="plus" path="/create/media-picker" isCreate />
          <TabButton label={t("inbox")} icon="bell-outline" activeIcon="bell" path="/(tabs)/notifications" />
          <TabButton label={t("profile")} icon="account-outline" activeIcon="account" path="/(tabs)/profile" />
        </View>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  slot: { flex: 1 },
  barWrap: {
    backgroundColor: "rgba(0,0,0,0.20)",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.15)",
    overflow: "hidden",
  },
  barGlassShine: {
    position: "absolute",
    top: 0,
    left: 30,
    right: 30,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.40)",
  },
  bar: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-around",
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  tabBtn: { flex: 1, alignItems: "center" },
  tabInner: { alignItems: "center", gap: 2, paddingVertical: 2 },
  iconGlass: {
    width: 52,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    overflow: "hidden",
  },
  iconGlassActive: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderColor: "rgba(255,255,255,0.35)",
    shadowColor: "#FFFFFF",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  glassShine: {
    position: "absolute",
    top: 2,
    left: 10,
    right: 10,
    height: 8,
    backgroundColor: "rgba(255,255,255,0.25)",
    borderRadius: 999,
    opacity: 0.6,
  },
  createGlass: {
    width: 52,
    height: 52,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: -16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.60)",
    shadowColor: "#FFFFFF",
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
    overflow: "hidden",
  },
  tabLabel: { color: "#888888", fontSize: 10, fontWeight: "700" },
  tabLabelActive: { color: "#FFFFFF" },
});
