import React, { useEffect, useState } from "react";
import { Alert, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as MediaLibrary from "expo-media-library/legacy";
import { useLanguage } from "../../../lib/language";

export default function MediaPicker() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ type?: string }>();
  const { t } = useLanguage();

  const [assets, setAssets] = useState<MediaLibrary.Asset[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const type = params.type === "Photos" ? "Photos" : "Videos";

  useEffect(() => {
    loadLoopaGallery();
  }, []);

  async function loadLoopaGallery() {
    setLoading(true);
    try {
      const perm = await MediaLibrary.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(t("error"), "Loopa needs gallery permission.");
        setLoading(false);
        return;
      }
      const res = await MediaLibrary.getAssetsAsync({
        mediaType: type === "Photos" ? ["photo"] : ["video"],
        first: 100,
        sortBy: ["creationTime"],
      });
      setAssets(res.assets);
    } catch (e: any) {
      Alert.alert(t("error"), e.message);
    }
    setLoading(false);
  }

  function toggleSelect(uri: string) {
    setSelected((prev) => {
      if (prev.includes(uri)) return prev.filter((u) => u !== uri);
      if (type === "Videos") return [uri];
      if (prev.length >= 10) return prev;
      return [...prev, uri];
    });
  }

  function onConfirm() {
    if (selected.length === 0) {
      Alert.alert(t("selectVideoFirst"), t("pickVideoMsg"));
      return;
    }
    if (type === "Videos") {
      router.push({ pathname: "/create/composer", params: { videoUri: selected[0] } });
    } else {
      router.push({ pathname: "/create/post", params: { media: JSON.stringify(selected) } });
    }
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push("/(tabs)")}>
          <Text style={styles.back}>{t("back")}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Loopa Gallery • {type}</Text>
        <TouchableOpacity onPress={onConfirm}>
          <Text style={styles.next}>{t("continue")}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, type === "Videos" && styles.tabActive]} onPress={() => router.push({ pathname: "/create/media-picker", params: { type: "Videos" } })}>
          <MaterialCommunityIcons name="play" size={16} color={type === "Videos" ? "#000000" : "#FFFFFF"} />
          <Text style={[styles.tabText, type === "Videos" && styles.tabTextActive]}>Videos</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, type === "Photos" && styles.tabActive]} onPress={() => router.push({ pathname: "/create/media-picker", params: { type: "Photos" } })}>
          <MaterialCommunityIcons name="image" size={16} color={type === "Photos" ? "#000000" : "#FFFFFF"} />
          <Text style={[styles.tabText, type === "Photos" && styles.tabTextActive]}>Photos</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}><Text style={styles.centerText}>Loading...</Text></View>
      ) : assets.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="sparkle" size={28} color="#888888" />
          <Text style={styles.centerText}>{t("noVideo")}</Text>
        </View>
      ) : (
        <FlatList
          data={assets}
          numColumns={3}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.grid}
          renderItem={({ item }) => {
            const isSel = selected.includes(item.uri);
            const idx = selected.indexOf(item.uri);
            return (
              <TouchableOpacity style={styles.cell} onPress={() => toggleSelect(item.uri)} activeOpacity={0.8}>
                <Image source={{ uri: item.uri }} style={styles.thumb} />
                {isSel && (
                  <View style={styles.check}>
                    <Text style={styles.checkText}>{type === "Videos" ? "✓" : idx + 1}</Text>
                  </View>
                )}
                {item.mediaType === "video" && (
                  <View style={styles.videoBadge}>
                    <MaterialCommunityIcons name="play" size={12} color="#FFFFFF" />
                    <Text style={styles.videoTime}>{Math.round(item.duration)}s</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
        />
      )}

      {selected.length > 0 && (
        <View style={styles.bottom}>
          <TouchableOpacity style={styles.confirmBtn} onPress={onConfirm}>
            <Text style={styles.confirmText}>{t("continue")} • {selected.length}</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12 },
  back: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  title: { color: "#FFFFFF", fontSize: 17, fontWeight: "900" },
  next: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  tabs: { flexDirection: "row", gap: 8, paddingHorizontal: 18, marginBottom: 12 },
  tab: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  tabActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  tabText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  tabTextActive: { color: "#000000" },
  grid: { paddingHorizontal: 6, paddingBottom: 100 },
  cell: { flex: 1 / 3, aspectRatio: 1, padding: 2, position: "relative" },
  thumb: { width: "100%", height: "100%", borderRadius: 10, backgroundColor: "rgba(255,255,255,0.08)" },
  check: { position: "absolute", top: 6, right: 6, width: 24, height: 24, borderRadius: 999, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  checkText: { color: "#000000", fontSize: 12, fontWeight: "900" },
  videoBadge: { position: "absolute", bottom: 6, left: 6, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 6, paddingVertical: 3, borderRadius: 999 },
  videoTime: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  centerText: { color: "#AAAAAA", fontSize: 14, fontWeight: "700" },
  bottom: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 18, paddingBottom: 28, backgroundColor: "#000000", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  confirmBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingVertical: 15, alignItems: "center" },
  confirmText: { color: "#000000", fontSize: 15, fontWeight: "900" },
});