// lib/fami-avatar.ts - Fami avatar - Upload once, then LOCKED
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const FAMI_AVATAR_KEY = "loopa_fami_avatar";
const FAMI_AVATAR_LOCKED_KEY = "loopa_fami_avatar_locked";
const WORKER = "https://fan-made-backend.nexchatofficialllc.workers.dev";

// FIXED - No local file, no require("../assets/fami-avatar.png")
// If no avatar uploaded yet, use null -> UI shows "F" letter avatar
export const DEFAULT_FAMI_AVATAR: string | null = null;

export async function getFamiAvatar(): Promise<string | null> {
  return AsyncStorage.getItem(FAMI_AVATAR_KEY);
}

export async function isFamiAvatarLocked(): Promise<boolean> {
  const v = await AsyncStorage.getItem(FAMI_AVATAR_LOCKED_KEY);
  return v === "1";
}

export async function lockFamiAvatar(): Promise<void> {
  await AsyncStorage.setItem(FAMI_AVATAR_LOCKED_KEY, "1");
}

async function makeWebAvatarPersistent(uri: string): Promise<string> {
  if (Platform.OS !== "web") {
    return uri;
  }
  if (uri.startsWith("data:")) {
    return uri;
  }
  const response = await fetch(uri);
  const blob = await response.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Unable to convert Fami avatar."));
      }
    };
    reader.onerror = () => {
      reject(new Error("Unable to read Fami avatar."));
    };
    reader.readAsDataURL(blob);
  });
}

// Upload her profile to R2 via Worker, then LOCK it - cannot change after
export async function uploadFamiAvatar(localUri: string): Promise<string> {
  const locked = await isFamiAvatarLocked();
  if (locked) throw new Error("Fami avatar is locked. Cannot change after upload.");

  // Read file as base64 for Worker /upload
  const { readAsStringAsync, EncodingType } = await import("expo-file-system/legacy");
  const isGif = localUri.toLowerCase().includes(".gif");
  const ext = isGif ? "gif" : "jpg";
  const contentType = isGif ? "image/gif" : "image/jpeg";
  const base64 = await readAsStringAsync(localUri, { encoding: EncodingType.Base64 });

  const res = await fetch(`${WORKER}/upload`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileBase64: base64,
      fileName: `fami-avatar-${Date.now()}.${ext}`,
      folder: "avatars",
      userId: "fami",
      contentType,
    }),
  });
  const text = await res.text();
  let data: any = {};
  try { data = JSON.parse(text); } catch {}
  const url = data.url || data.publicUrl || (data.key ? `${WORKER}/file/${data.key}` : null);
  if (!url) throw new Error("Upload failed - no url from Worker");

  const persistentUri = await makeWebAvatarPersistent(url);
  await AsyncStorage.setItem(FAMI_AVATAR_KEY, persistentUri);
  // LOCK AFTER UPLOAD
  await lockFamiAvatar();
  return persistentUri;
}

// Normal set - blocked if locked
export async function setFamiAvatar(uri: string): Promise<void> {
  const locked = await isFamiAvatarLocked();
  if (locked) throw new Error("Fami avatar is locked. Cannot change after upload.");
  const persistentUri = await makeWebAvatarPersistent(uri);
  await AsyncStorage.setItem(FAMI_AVATAR_KEY, persistentUri);
}

export async function clearFamiAvatar(): Promise<void> {
  const locked = await isFamiAvatarLocked();
  if (locked) throw new Error("Fami avatar is locked. Cannot clear after upload.");
  await AsyncStorage.removeItem(FAMI_AVATAR_KEY);
}