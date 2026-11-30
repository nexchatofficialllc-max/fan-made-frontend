import React, { useEffect, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { safeBack } from "../../../lib/safe-back";
import * as MediaLibrary from "expo-media-library";
import { MaterialCommunityIcons } from "@expo/vector-icons";

type MediaType = "Images" | "Videos";

export default function MediaPickerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();
  const [activeType, setActiveType] = useState<MediaType>(params.type === "Videos" ? "Videos" : "Images");
  const [selectedMedia, setSelectedMedia] = useState<string[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaLibrary.Asset[]>([]);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [toast, setToast] = useState("");

  async function loadLoopaGallery(type: MediaType) {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    setHasPermission(status === "granted");
    if (status !== "granted") return;
    const result = await MediaLibrary.getAssetsAsync({
      mediaType: type === "Images" ? "photo" : "video",
      first: 60,
      sortBy: ["creationTime"],
    });
    setMediaItems(result.assets);
  }

  useEffect(() => {
    loadLoopaGallery(activeType);
  }, [activeType]);

  function onDone() {
    if (selectedMedia.length === 0) {
      setToast("Pick at least 1");
      setTimeout(() => setToast(""), 5000);
      return;
    }
    // FIXED - Done goes to Home, not to Create
    if (activeType === "Videos") {
      router.replace({ pathname: "/(tabs)", params: { videoUri: selectedMedia[0] } });
    } else {
      router.replace({ pathname: "/(tabs)", params: { media: JSON.stringify(selectedMedia) } });
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => safeBack(router, "/(tabs)")}
          style={styles.headerButton}
        >
          <Text style={styles.back}>‹</Text>
        </Pressable>

        <Text style={styles.title}>Choose Media</Text>

        <Pressable onPress={onDone} style={styles.doneButton}>
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>

      <View style={styles.selectionBar}>
        <Text style={styles.selectionText}>
          {selectedMedia.length} selected
        </Text>
      </View>

      <View style={styles.tabs}>
        {(["Images", "Videos"] as MediaType[]).map((type) => {
          const active = activeType === type;
          return (
            <Pressable
              key={type}
              onPress={() => setActiveType(type)}
              style={[styles.tab, active && styles.activeTab]}
            >
              <Text style={[styles.tabText, active && styles.activeTabText]}>
                {type}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {hasPermission === false ? (
        <View style={styles.emptyState}>
          <Text style={styles.heading}>No access</Text>
          <Text style={styles.subtitle}>Loopa needs access to show your Loopa Gallery.</Text>
          <Pressable style={styles.refreshBtn} onPress={() => loadLoopaGallery(activeType)}>
            <Text style={styles.refreshBtnText}>Allow</Text>
          </Pressable>
        </View>
      ) : mediaItems.length > 0 ? (
        <ScrollView
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
        >
          {mediaItems.map((item) => {
            const selected = selectedMedia.includes(item.uri);
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  setSelectedMedia((current) =>
                    selected
                      ? current.filter((uri) => uri !== item.uri)
                      : [...current, item.uri]
                  );
                }}
                style={[styles.mediaCard, selected && styles.mediaCardSelected]}
              >
                {activeType === "Images" ? (
                  <Image source={{ uri: item.uri }} style={styles.mediaImage} />
                ) : (
                  <View style={styles.videoCard}>
                    <MaterialCommunityIcons name="play" size={28} color="#FFFFFF" />
                    <Text style={styles.videoDur}>{Math.round(item.duration)}s</Text>
                    <Text style={styles.videoName} numberOfLines={1}>{item.filename}</Text>
                  </View>
                )}
                {selected && (
                  <View style={styles.selectedBadge}>
                    <Text style={styles.selectedBadgeText}>✓</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.heading}>{activeType}</Text>
          <Text style={styles.subtitle}>
            {activeType === "Images" ? "No images in Loopa Gallery yet." : "No videos in Loopa Gallery yet."}
          </Text>
          <Pressable style={styles.refreshBtn} onPress={() => loadLoopaGallery(activeType)}>
            <Text style={styles.refreshBtnText}>Refresh Gallery</Text>
          </Pressable>
        </View>
      )}

      {toast !== "" && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  header: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.08)",
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  back: {
    color: "#FFFFFF",
    fontSize: 38,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  doneButton: {
    minWidth: 58,
    alignItems: "center",
  },
  doneText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  selectionBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 2,
  },
  selectionText: {
    color: "#AAAAAA",
    fontSize: 12,
    fontWeight: "700",
  },
  tabs: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  tab: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.20)",
  },
  activeTab: {
    backgroundColor: "#FFFFFF",
  },
  tabText: {
    color: "#AAAAAA",
    fontSize: 13,
    fontWeight: "700",
  },
  activeTabText: {
    color: "#000000",
  },
  grid: {
    padding: 2,
    flexDirection: "row",
    flexWrap: "wrap",
  },
  mediaCard: {
    width: "33.333%",
    aspectRatio: 1,
    padding: 2,
    position: "relative",
  },
  mediaCardSelected: {
    opacity: 0.65,
  },
  mediaImage: {
    width: "100%",
    height: "100%",
    borderRadius: 3,
  },
  videoCard: {
    width: "100%",
    height: "100%",
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.20)",
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  videoDur: {
    color: "#AAAAAA",
    fontSize: 10,
    marginTop: 4,
  },
  videoName: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 2,
  },
  selectedBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedBadgeText: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "900",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
  },
  subtitle: {
    color: "#AAAAAA",
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
  refreshBtn: {
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 16,
  },
  refreshBtnText: {
    color: "#000000",
    fontSize: 13,
    fontWeight: "800",
  },
  toast: {
    position: "absolute",
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
  },
  toastText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "800",
  },
});