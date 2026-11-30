import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const LANGUAGES = [
  { code: "en", label: "English (US)" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" },
  { code: "ja", label: "Japanese" },
  { code: "pt", label: "Portuguese" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "ko", label: "Korean" },
  { code: "zh", label: "Chinese" },
  { code: "hi", label: "Hindi" },
  { code: "ar", label: "Arabic" },
  { code: "ru", label: "Russian" },
  { code: "tr", label: "Turkish" },
  { code: "id", label: "Indonesian" },
  { code: "nl", label: "Dutch" },
];

const TEXTS: Record<string, Record<string, string>> = {
  en: { settings: "Settings", back: "‹ Back", account: "Account", language: "Language", security: "Security & Privacy", notification: "Notification", help: "Help & Support", logout: "Log out", delete: "Delete Account", offline: "Offline - showing saved page • Tap to Retry", on: "On", off: "Off" },
  fr: { settings: "Paramètres", back: "‹ Retour", account: "Compte", language: "Langue", security: "Sécurité & Confidentialité", notification: "Notification", help: "Aide & Support", logout: "Déconnexion", delete: "Supprimer le compte", offline: "Hors ligne - page enregistrée • Appuyez pour réessayer", on: "Activé", off: "Désactivé" },
  es: { settings: "Ajustes", back: "‹ Atrás", account: "Cuenta", language: "Idioma", security: "Seguridad & Privacidad", notification: "Notificación", help: "Ayuda & Soporte", logout: "Cerrar sesión", delete: "Eliminar cuenta", offline: "Sin conexión - página guardada • Toca para reintentar", on: "Activado", off: "Desactivado" },
  ja: { settings: "設定", back: "‹ 戻る", account: "アカウント", language: "言語", security: "セキュリティ & プライバシー", notification: "通知", help: "ヘルプ & サポート", logout: "ログアウト", delete: "アカウントを削除", offline: "オフライン - 保存されたページ • タップして再試行", on: "オン", off: "オフ" },
  pt: { settings: "Configurações", back: "‹ Voltar", account: "Conta", language: "Idioma", security: "Segurança & Privacidade", notification: "Notificação", help: "Ajuda & Suporte", logout: "Sair", delete: "Excluir conta", offline: "Offline - página salva • Toque para tentar novamente", on: "Ligado", off: "Desligado" },
  de: { settings: "Einstellungen", back: "‹ Zurück", account: "Konto", language: "Sprache", security: "Sicherheit & Datenschutz", notification: "Benachrichtigung", help: "Hilfe & Support", logout: "Abmelden", delete: "Konto löschen", offline: "Offline - gespeicherte Seite • Tippen zum Wiederholen", on: "An", off: "Aus" },
  it: { settings: "Impostazioni", back: "‹ Indietro", account: "Account", language: "Lingua", security: "Sicurezza & Privacy", notification: "Notifica", help: "Aiuto & Supporto", logout: "Esci", delete: "Elimina account", offline: "Offline - pagina salvata • Tocca per riprovare", on: "Attivo", off: "Disattivo" },
  ko: { settings: "설정", back: "‹ 뒤로", account: "계정", language: "언어", security: "보안 & 개인정보", notification: "알림", help: "도움말 & 지원", logout: "로그아웃", delete: "계정 삭제", offline: "오프라인 - 저장된 페이지 • 다시 시도하려면 탭", on: "켬", off: "끔" },
  zh: { settings: "设置", back: "‹ 返回", account: "账号", language: "语言", security: "安全 & 隐私", notification: "通知", help: "帮助 & 支持", logout: "退出登录", delete: "删除账号", offline: "离线 - 已保存页面 • 点击重试", on: "开", off: "关" },
  hi: { settings: "सेटिंग्स", back: "‹ वापस", account: "खाता", language: "भाषा", security: "सुरक्षा & गोपनीयता", notification: "अधिसूचना", help: "सहायता & समर्थन", logout: "लॉग आउट", delete: "खाता हटाएं", offline: "ऑफ़लाइन - सहेजा गया पेज • पुनः प्रयास के लिए टैप करें", on: "चालू", off: "बंद" },
  ar: { settings: "الإعدادات", back: "‹ رجوع", account: "الحساب", language: "اللغة", security: "الأمان & الخصوصية", notification: "الإشعار", help: "المساعدة & الدعم", logout: "تسجيل الخروج", delete: "حذف الحساب", offline: "غير متصل - صفحة محفوظة • اضغط لإعادة المحاولة", on: "تشغيل", off: "إيقاف" },
  ru: { settings: "Настройки", back: "‹ Назад", account: "Аккаунт", language: "Язык", security: "Безопасность & Конфиденциальность", notification: "Уведомление", help: "Помощь & Поддержка", logout: "Выйти", delete: "Удалить аккаунт", offline: "Офлайн - сохранённая страница • Нажмите для повтора", on: "Вкл", off: "Выкл" },
  tr: { settings: "Ayarlar", back: "‹ Geri", account: "Hesap", language: "Dil", security: "Güvenlik & Gizlilik", notification: "Bildirim", help: "Yardım & Destek", logout: "Çıkış Yap", delete: "Hesabı Sil", offline: "Çevrimdışı - kayıtlı sayfa • Tekrar denemek için dokun", on: "Açık", off: "Kapalı" },
  id: { settings: "Pengaturan", back: "‹ Kembali", account: "Akun", language: "Bahasa", security: "Keamanan & Privasi", notification: "Notifikasi", help: "Bantuan & Dukungan", logout: "Keluar", delete: "Hapus Akun", offline: "Offline - halaman tersimpan • Ketuk untuk Coba Lagi", on: "Aktif", off: "Nonaktif" },
  nl: { settings: "Instellingen", back: "‹ Terug", account: "Account", language: "Taal", security: "Beveiliging & Privacy", notification: "Melding", help: "Hulp & Ondersteuning", logout: "Uitloggen", delete: "Account verwijderen", offline: "Offline - opgeslagen pagina • Tik om opnieuw te proberen", on: "Aan", off: "Uit" },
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