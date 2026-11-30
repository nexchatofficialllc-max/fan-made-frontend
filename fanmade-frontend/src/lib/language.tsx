import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const LANGUAGES = [
  { code: "en", label: "English (US)" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" },
  { code: "ja", label: "Japanese" },
];

const TEXTS: Record<string, Record<string, string>> = {
  en: {
    settings: "Settings",
    back: "‹ Back",
    account: "Account",
    language: "Language",
    security: "Security & Privacy",
    notification: "Notification",
    help: "Help & Support",
    logout: "Log out",
    delete: "Delete Account",
    offline: "Offline - showing saved page • Tap to Retry",
    on: "On",
    off: "Off",
  },
  fr: {
    settings: "Paramètres",
    back: "‹ Retour",
    account: "Compte",
    language: "Langue",
    security: "Sécurité & Confidentialité",
    notification: "Notification",
    help: "Aide & Support",
    logout: "Déconnexion",
    delete: "Supprimer le compte",
    offline: "Hors ligne - page enregistrée • Appuyez pour réessayer",
    on: "Activé",
    off: "Désactivé",
  },
  es: {
    settings: "Ajustes",
    back: "‹ Atrás",
    account: "Cuenta",
    language: "Idioma",
    security: "Seguridad & Privacidad",
    notification: "Notificación",
    help: "Ayuda & Soporte",
    logout: "Cerrar sesión",
    delete: "Eliminar cuenta",
    offline: "Sin conexión - página guardada • Toca para reintentar",
    on: "Activado",
    off: "Desactivado",
  },
  ja: {
    settings: "設定",
    back: "‹ 戻る",
    account: "アカウント",
    language: "言語",
    security: "セキュリティ & プライバシー",
    notification: "通知",
    help: "ヘルプ & サポート",
    logout: "ログアウト",
    delete: "アカウントを削除",
    offline: "オフライン - 保存されたページ • タップして再試行",
    on: "オン",
    off: "オフ",
  },
};

type LangCtx = { code: string; t: (k: string) => string; setLanguage: (code: string) => void; label: string };
const Ctx = createContext<LangCtx>({ code: "en", t: (k) => k, setLanguage: () => {}, label: "English (US)" });

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [code, setCode] = useState("en");
  useEffect(() => {
    AsyncStorage.getItem("loopa_language_code").then((v) => { if (v) setCode(v); });
  }, []);
  async function setLanguage(c: string) {
    setCode(c);
    await AsyncStorage.setItem("loopa_language_code", c);
  }
  const t = (k: string) => TEXTS[code]?.[k] ?? TEXTS["en"][k] ?? k;
  const label = LANGUAGES.find((l) => l.code === code)?.label ?? "English (US)";
  return <Ctx.Provider value={{ code, t, setLanguage, label }}>{children}</Ctx.Provider>;
}
export function useLanguage() { return useContext(Ctx); }