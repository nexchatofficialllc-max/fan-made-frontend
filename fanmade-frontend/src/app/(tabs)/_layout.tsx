import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Slot, usePathname, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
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
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        style={styles.tabBtn}
        onPress={() => router.push(path as any)}
      >
        <View style={[styles.iconWrap, isCreate && styles.createWrap, active && styles.iconWrapActive]}>
          <MaterialCommunityIcons
            name={isCreate ? "plus" : active ? activeIcon : icon}
            size={isCreate ? 26 : 24}
            color={isCreate ? "#000000" : active ? "#FFFFFF" : "#888888"}
          />
        </View>
        <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.slot}>
        <Slot />
      </View>

      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TabButton label={t("home")} icon="home-outline" activeIcon="home" path="/(tabs)" />
        <TabButton label={t("explore")} icon="magnify" activeIcon="magnify" path="/(tabs)/explore" />
        <TabButton label={t("create")} icon="plus" activeIcon="plus" path="/create/media-picker" isCreate />
        <TabButton label={t("inbox")} icon="bell-outline" activeIcon="bell" path="/(tabs)/notifications" />
        <TabButton label={t("profile")} icon="account-outline" activeIcon="account" path="/(tabs)/profile" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  slot: { flex: 1 },
  bar: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-around",
    backgroundColor: "#000000",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.10)",
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  tabBtn: { flex: 1, alignItems: "center", gap: 2, paddingVertical: 2 },
  iconWrap: { width: 44, height: 30, alignItems: "center", justifyContent: "center", borderRadius: 999 },
  iconWrapActive: { backgroundColor: "rgba(255,255,255,0.12)" },
  createWrap: { width: 48, height: 48, backgroundColor: "#FFFFFF", borderRadius: 999, marginTop: -14 },
  tabLabel: { color: "#888888", fontSize: 10, fontWeight: "700" },
  tabLabelActive: { color: "#FFFFFF" },
});