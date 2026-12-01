import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLanguage } from "../../lib/language";

function tr(t: (k: string) => string, key: string, fallback: string) {
  const v = t(key);
  return v === key ? fallback : v;
}

type RealVideo = { id: string; type: string; title: string; creator: string; category: string; uri: string };
type RealCreator = { id: string; name: string; handle: string; bio: string };

export default function SearchScreen() {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [realVideos, setRealVideos] = useState<RealVideo[]>([]);
  const [realCreators, setRealCreators] = useState<RealCreator[]>([]);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const q = query.trim().toLowerCase();
  const isSearching = q.length > 0;
  const hasResults = realVideos.length > 0 || realCreators.length > 0;

  useEffect(() => {
    async function searchReal() {
      if (!isSearching) {
        setRealVideos([]);
        setRealCreators([]);
        return;
      }
      setLoading(true);
      try {
        setRealVideos([]);
        setRealCreators([]);
      } catch {
        setRealVideos([]);
        setRealCreators([]);
      }
      setLoading(false);
    }
    searchReal();
  }, [q]);

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]} edges={["top", "bottom"]}>
      <View style={[styles.content, { paddingBottom: 120 + insets.bottom }]}>
        <View>
          <Text style={styles.smallLabel}>LOOPA</Text>
          <Text style={styles.title}>{tr(t, "search", "Search")}</Text>
        </View>

        <View style={styles.searchBox}>
          <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />
          <LinearGradient colors={["rgba(255,255,255,0.14)", "rgba(255,255,255,0.03)", "rgba(0,0,0,0.35)"]} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.glassShine} />
          <MaterialCommunityIcons name="magnify" size={24} color="#FFFFFF" />
          <TextInput value={query} onChangeText={setQuery} placeholder={tr(t, "searchLoopa", "Search LOOPA")} placeholderTextColor="#888888" style={styles.input} autoCapitalize="none" autoCorrect={false} returnKeyType="search" />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")} hitSlop={10}>
              <MaterialCommunityIcons name="close-circle" size={22} color="#AAAAAA" />
            </Pressable>
          )}
        </View>

        {!isSearching && <Text style={styles.hint}>{tr(t, "searchHint", "Search creators, videos, posts and more.")}</Text>}

        <ScrollView showsVerticalScrollIndicator={false} style={styles.results}>
          {isSearching && loading && (
            <View style={styles.loadingWrap}>
              <Text style={styles.loadingL}>L</Text>
            </View>
          )}

          {isSearching && !loading && !hasResults && (
            <View style={styles.empty}>
              <MaterialCommunityIcons name="magnify" size={32} color="#FFFFFF" />
              <Text style={styles.emptyTitle}>{tr(t, "noResultsFor", "No results for")} "{query}"</Text>
              <Text style={styles.emptyText}>{tr(t, "tryAnotherName", "Try another name or title.")}</Text>
            </View>
          )}

          {realCreators.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>{tr(t, "creators", "Creators")}</Text>
              {realCreators.map((c) => (
                <Pressable key={c.id} style={styles.creatorCard} onPress={() => router.push("/profile")}>
                  <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
                  <View style={styles.glassShine} />
                  <View style={styles.creatorAvatar}>
                    <Text style={styles.creatorAvatarText}>{c.name[0].toUpperCase()}</Text>
                  </View>
                  <View style={styles.creatorInfo}>
                    <Text style={styles.creatorName}>{c.name}</Text>
                    <Text style={styles.creatorHandle}>{c.handle} • {c.bio}</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={22} color="#AAAAAA" />
                </Pressable>
              ))}
            </>
          )}
          {realVideos.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>{tr(t, "videos", "Videos")}</Text>
              {realVideos.map((item) => (
                <Pressable key={item.id} style={styles.videoCard} onPress={() => router.push({ pathname: "/watch", params: { uri: item.uri, title: item.title, creator: item.creator } })}>
                  <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />
                  <View style={styles.glassShine} />
                  <View style={styles.videoThumb}>
                    <MaterialCommunityIcons name="play" size={24} color="#FFFFFF" />
                  </View>
                  <View style={styles.videoInfo}>
                    <Text style={styles.videoTitle}>{item.title}</Text>
                    <Text style={styles.videoMeta}>{item.creator} • {item.category}</Text>
                    <Text style={styles.videoTag}>{item.type.toUpperCase()}</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={22} color="#AAAAAA" />
                </Pressable>
              ))}
            </>
          )}
          <View style={styles.bottomSpace} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 24 },
  smallLabel: { color: "#AAAAAA", fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  title: { color: "#FFFFFF", fontSize: 32, fontWeight: "800", marginTop: 6, marginBottom: 24 },
  searchBox: { height: 52, borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", backgroundColor: "rgba(255,255,255,0.04)", flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10 },
  input: { flex: 1, color: "#FFFFFF", fontSize: 16 },
  hint: { color: "#AAAAAA", fontSize: 13, marginTop: 12 },
  results: { flex: 1, marginTop: 16 },
  sectionTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "800", marginTop: 16, marginBottom: 10 },
  glassShine: { position: "absolute", top: 2, left: 12, right: 12, height: 8, backgroundColor: "rgba(255,255,255,0.20)", borderRadius: 999, opacity: 0.5 },
  creatorCard: { flexDirection: "row", alignItems: "center", padding: 12, marginBottom: 8, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.04)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", overflow: "hidden" },
  creatorAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  creatorAvatarText: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  creatorInfo: { flex: 1, marginLeft: 12 },
  creatorName: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  creatorHandle: { color: "#AAAAAA", fontSize: 12, marginTop: 3 },
  videoCard: { flexDirection: "row", alignItems: "center", padding: 10, marginBottom: 8, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.04)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", overflow: "hidden" },
  videoThumb: { width: 64, height: 64, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "#111111", borderWidth: 1, borderColor: "rgba(255,255,255,0.20)" },
  videoInfo: { flex: 1, marginLeft: 12 },
  videoTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  videoMeta: { color: "#AAAAAA", fontSize: 12, marginTop: 4 },
  videoTag: { color: "#FFFFFF", fontSize: 9, fontWeight: "800", letterSpacing: 1, marginTop: 6 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 40, paddingHorizontal: 20 },
  emptyTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "700", textAlign: "center", marginTop: 12 },
  emptyText: { color: "#AAAAAA", fontSize: 14, textAlign: "center", marginTop: 8, maxWidth: 300, lineHeight: 20 },
  loadingWrap: { alignItems: "center", justifyContent: "center", paddingVertical: 40 },
  loadingL: { color: "#888888", fontSize: 56, fontWeight: "900" },
  bottomSpace: { height: 20 },
});