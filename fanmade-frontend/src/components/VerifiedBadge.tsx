// components/VerifiedBadge.tsx — CLEAN START — Piece 2 — Smooth
import React, { useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { getVerifiedBadge, getBadgeConfig, getBadgeEmoji, VerifiedProfile } from "../lib/verified-badge";

export default function VerifiedBadge({ profile, size = 18, showLabel = false }: { profile: VerifiedProfile; size?: number; showLabel?: boolean }) {
  const [showInfo, setShowInfo] = useState(false);
  const type = getVerifiedBadge(profile);
  const cfg = getBadgeConfig(type);
  const emoji = getBadgeEmoji(type);
  return (
    <>
      <Animated.View entering={FadeIn.duration(300).delay(120).withInitialValues({ opacity: 0 })}>
        <Animated.View entering={ZoomIn.duration(350).delay(120).withInitialValues({ transform: [{ scale: 0.5 }] })}>
          <TouchableOpacity onPress={() => setShowInfo(true)} activeOpacity={0.8} style={[styles.row, { height: size + 6 }]}>
            <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: cfg.color, shadowColor: cfg.color, shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 8 }]}>
              <Text style={[styles.check, { fontSize: size * 0.62, lineHeight: size }]}>{emoji}</Text>
            </View>
            {showLabel ? <Text style={[styles.label, { color: cfg.color, fontSize: size * 0.66 }]}>{cfg.label}</Text> : null}
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
      <Modal visible={showInfo} transparent animationType="fade" onRequestClose={() => setShowInfo(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowInfo(false)}>
          <Animated.View entering={ZoomIn.duration(280).withInitialValues({ transform: [{ scale: 0.85 }], opacity: 0 })}>
            <View style={styles.card}>
              <View style={[styles.bigBadge, { backgroundColor: cfg.color, shadowColor: cfg.color }]}>
                <Text style={styles.bigCheck}>{emoji}</Text>
              </View>
              <Text style={[styles.bigLabel, { color: cfg.color }]}>{cfg.label}</Text>
              <Text style={styles.bigDesc}>{cfg.desc}</Text>
              <Text style={styles.listTitle}>How Verified Works:</Text>
              <Text style={styles.listText}>• Grey = New user 0-29 days</Text>
              <Text style={styles.listText}>• Purple = Long-time user 30+ days</Text>
              <Text style={styles.listText}>• Blue = Only Loopa Team + Fami</Text>
              <Text style={styles.listText}>• Gold = Earned — 90 days + 1K Fans + 30 Videos + 50K Views + 0 Strikes</Text>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setShowInfo(false)}>
                <Text style={styles.closeText}>Close</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  badge: { alignItems: "center", justifyContent: "center" },
  check: { color: "#000000", fontWeight: "900", textAlign: "center" },
  label: { fontWeight: "800", marginLeft: 6 },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.70)", alignItems: "center", justifyContent: "center", padding: 20 },
  card: { width: "100%", maxWidth: 340, backgroundColor: "#111111", borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)", padding: 20, alignItems: "center" },
  bigBadge: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", shadowOpacity: 0.9, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, elevation: 10 },
  bigCheck: { color: "#000000", fontSize: 28, fontWeight: "900" },
  bigLabel: { fontSize: 18, fontWeight: "900", marginTop: 12 },
  bigDesc: { color: "#AAAAAA", fontSize: 12, lineHeight: 17, textAlign: "center", marginTop: 6 },
  listTitle: { color: "#FFFFFF", fontSize: 13, fontWeight: "800", marginTop: 14, alignSelf: "flex-start" },
  listText: { color: "#AAAAAA", fontSize: 12, lineHeight: 18, marginTop: 4, alignSelf: "flex-start" },
  closeBtn: { marginTop: 16, backgroundColor: "#FFFFFF", paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20 },
  closeText: { color: "#000000", fontSize: 13, fontWeight: "900" },
});