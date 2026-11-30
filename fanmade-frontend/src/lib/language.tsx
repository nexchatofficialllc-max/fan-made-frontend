import React, { createContext, useContext, useState } from "react";

export const LANGS = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "de", label: "Deutsch" },
  { code: "it", label: "Italiano" },
  { code: "pt", label: "Português" },
  { code: "zh", label: "中文" },
  { code: "hi", label: "हिन्दी" },
  { code: "ar", label: "العربية" },
  { code: "ru", label: "Русский" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "tr", label: "Türkçe" },
  { code: "id", label: "Bahasa Indonesia" },
  { code: "nl", label: "Nederlands" },
] as const;

export type LangCode = (typeof LANGS)[number]["code"];

const TEXTS: Record<string, Record<string, string>> = {
  en: {
    back: "Back", create: "Create", cancel: "Cancel",
    pickVideo: "Pick video from Loopa Gallery", changeVideo: "Change video from Loopa Gallery",
    suggests: "suggests", filter: "Filter", music: "Music", effect: "Effect",
    textOnVideo: "Text on video", textPlaceholder: "Add text on video...",
    tagSomeone: "Tag someone", noVideo: "No video selected", preview: "Preview",
    uploading: "Uploading...", uploaded: "Uploaded",
    selectVideoFirst: "Select video first", pickVideoMsg: "Pick a video from Loopa Gallery.",
    uploadFailed: "Upload failed", uploadFailedMsg: "Could not upload. Check internet and try again.",
    description: "Description", postBtn: "Post",
    whatAreYouHereAs: "What are you here as?", chooseHow: "Choose how you want to use LOOPA.",
    fan: "Fan", fanDesc: "Watch, follow, like, save, and join the community.",
    creator: "Creator", creatorDesc: "Create and share videos and posts on LOOPA.",
    creatorType: "Creator type", video: "Video", posts: "Posts", mixed: "Mixed",
    whyCreator: "Why do you want to be a Creator? (bio)", tellAboutYou: "Tell us about you...",
    sampleLink: "Sample link", linkPlaceholder: "Link to your video / post",
    sending: "Sending...", submitCreatorApp: "Submit Creator Application", continue: "Continue",
    appSent: "Application sent", appSentMsg: "Your Creator application is pending. We will review it.",
    alreadyCreator: "Already Creator", alreadyCreatorMsg: "You are already a Creator.",
    alreadyPending: "Already pending", alreadyPendingMsg: "You already have a pending application.",
    error: "Error", home: "Home", search: "Search", explore: "Explore", inbox: "Inbox",
    profile: "Profile", settings: "Settings", language: "Language",
  },
  fr: {
    cancel: "Annuler", pickVideo: "Choisir une vidéo depuis Loopa Gallery", changeVideo: "Changer la vidéo depuis Loopa Gallery",
    suggests: "suggère", filter: "Filtre", music: "Musique", effect: "Effet",
    textOnVideo: "Texte sur la vidéo", textPlaceholder: "Ajouter du texte sur la vidéo...",
    tagSomeone: "Identifier quelqu’un", noVideo: "Aucune vidéo sélectionnée", preview: "Aperçu",
    uploading: "Téléchargement...", uploaded: "Téléchargé",
    selectVideoFirst: "Sélectionnez d’abord une vidéo", pickVideoMsg: "Sélectionnez une vidéo depuis Loopa Gallery.",
    uploadFailed: "Échec du téléchargement", uploadFailedMsg: "Impossible de télécharger. Vérifiez Internet et réessayez.",
  },
  es: {
    cancel: "Cancelar", pickVideo: "Elegir video de Loopa Gallery", changeVideo: "Cambiar video de Loopa Gallery",
    suggests: "sugiere", filter: "Filtro", music: "Música", effect: "Efecto",
    textOnVideo: "Texto en el video", textPlaceholder: "Añadir texto en el video...",
    tagSomeone: "Etiquetar a alguien", noVideo: "Ningún video seleccionado", preview: "Vista previa",
    uploading: "Subiendo...", uploaded: "Subido",
    selectVideoFirst: "Selecciona primero un video", pickVideoMsg: "Elige un video de Loopa Gallery.",
    uploadFailed: "Error al subir", uploadFailedMsg: "No se pudo subir. Revisa Internet e inténtalo de nuevo.",
  },
  de: {
    cancel: "Abbrechen", pickVideo: "Video aus Loopa Gallery wählen", changeVideo: "Video aus Loopa Gallery ändern",
    suggests: "schlägt vor", filter: "Filter", music: "Musik", effect: "Effekt",
    textOnVideo: "Text auf Video", textPlaceholder: "Text auf Video hinzufügen...",
    tagSomeone: "Jemanden markieren", noVideo: "Kein Video ausgewählt", preview: "Vorschau",
    uploading: "Wird hochgeladen...", uploaded: "Hochgeladen",
    selectVideoFirst: "Wähle zuerst ein Video", pickVideoMsg: "Wähle ein Video aus Loopa Gallery.",
    uploadFailed: "Upload fehlgeschlagen", uploadFailedMsg: "Konnte nicht hochladen. Prüfe Internet und versuche es erneut.",
  },
  it: {
    cancel: "Annulla", pickVideo: "Scegli video da Loopa Gallery", changeVideo: "Cambia video da Loopa Gallery",
    suggests: "suggerisce", filter: "Filtro", music: "Musica", effect: "Effetto",
    textOnVideo: "Testo sul video", textPlaceholder: "Aggiungi testo sul video...",
    tagSomeone: "Tagga qualcuno", noVideo: "Nessun video selezionato", preview: "Anteprima",
    uploading: "Caricamento...", uploaded: "Caricato",
    selectVideoFirst: "Seleziona prima un video", pickVideoMsg: "Scegli un video da Loopa Gallery.",
    uploadFailed: "Caricamento non riuscito", uploadFailedMsg: "Impossibile caricare. Controlla Internet e riprova.",
  },
  pt: {
    cancel: "Cancelar", pickVideo: "Escolher vídeo da Loopa Gallery", changeVideo: "Alterar vídeo da Loopa Gallery",
    suggests: "sugere", filter: "Filtro", music: "Música", effect: "Efeito",
    textOnVideo: "Texto no vídeo", textPlaceholder: "Adicionar texto no vídeo...",
    tagSomeone: "Marcar alguém", noVideo: "Nenhum vídeo selecionado", preview: "Prévia",
    uploading: "Enviando...", uploaded: "Enviado",
    selectVideoFirst: "Selecione primeiro um vídeo", pickVideoMsg: "Escolha um vídeo da Loopa Gallery.",
    uploadFailed: "Falha no envio", uploadFailedMsg: "Não foi possível enviar. Verifique a internet e tente novamente.",
  },
  zh: {
    cancel: "取消", pickVideo: "从 Loopa Gallery 选择视频", changeVideo: "从 Loopa Gallery 更换视频",
    suggests: "推荐", filter: "滤镜", music: "音乐", effect: "特效",
    textOnVideo: "视频上的文字", textPlaceholder: "在视频上添加文字...",
    tagSomeone: "标记某人", noVideo: "还没选择视频", preview: "预览",
    uploading: "上传中...", uploaded: "已上传",
    selectVideoFirst: "请先选择视频", pickVideoMsg: "请从 Loopa Gallery 选择视频。",
    uploadFailed: "上传失败", uploadFailedMsg: "无法上传。请检查网络后重试。",
  },
  hi: {
    cancel: "रद्द करें", pickVideo: "Loopa Gallery से वीडियो चुनें", changeVideo: "Loopa Gallery से वीडियो बदलें",
    suggests: "सुझाव", filter: "फ़िल्टर", music: "संगीत", effect: "इफ़ेक्ट",
    textOnVideo: "वीडियो पर टेक्स्ट", textPlaceholder: "वीडियो पर टेक्स्ट जोड़ें...",
    tagSomeone: "किसी को टैग करें", noVideo: "अभी कोई वीडियो नहीं", preview: "प्रीव्यू",
    uploading: "अपलोड हो रहा है...", uploaded: "अपलोड हो गया",
    selectVideoFirst: "पहले वीडियो चुनें", pickVideoMsg: "Loopa Gallery से वीडियो चुनें।",
    uploadFailed: "अपलोड विफल", uploadFailedMsg: "अपलोड नहीं हो सका। इंटरनेट जांचें और फिर से प्रयास करें।",
  },
  ar: {
    cancel: "إلغاء", pickVideo: "اختر فيديو من Loopa Gallery", changeVideo: "تغيير الفيديو من Loopa Gallery",
    suggests: "يقترح", filter: "فلتر", music: "موسيقى", effect: "تأثير",
    textOnVideo: "نص على الفيديو", textPlaceholder: "أضف نصًا على الفيديو...",
    tagSomeone: "الإشارة إلى شخص", noVideo: "لم يتم اختيار فيديو بعد", preview: "معاينة",
    uploading: "جارٍ الرفع...", uploaded: "تم الرفع",
    selectVideoFirst: "اختر فيديو أولاً", pickVideoMsg: "اختر فيديو من Loopa Gallery.",
    uploadFailed: "فشل الرفع", uploadFailedMsg: "تعذر الرفع. تحقق من الإنترنت وحاول مجددًا.",
  },
  ru: {
    cancel: "Отмена", pickVideo: "Выбрать видео из Loopa Gallery", changeVideo: "Изменить видео из Loopa Gallery",
    suggests: "предлагает", filter: "Фильтр", music: "Музыка", effect: "Эффект",
    textOnVideo: "Текст на видео", textPlaceholder: "Добавить текст на видео...",
    tagSomeone: "Отметить кого-то", noVideo: "Видео ещё не выбрано", preview: "Предпросмотр",
    uploading: "Загрузка...", uploaded: "Загружено",
    selectVideoFirst: "Сначала выберите видео", pickVideoMsg: "Выберите видео из Loopa Gallery.",
    uploadFailed: "Ошибка загрузки", uploadFailedMsg: "Не удалось загрузить. Проверьте интернет и попробуйте снова.",
  },
  ja: {
    cancel: "キャンセル", pickVideo: "Loopa Gallery から動画を選ぶ", changeVideo: "Loopa Gallery から動画を変更",
    suggests: "おすすめ", filter: "フィルター", music: "音楽", effect: "エフェクト",
    textOnVideo: "動画上のテキスト", textPlaceholder: "動画にテキストを追加...",
    tagSomeone: "誰かをタグ付け", noVideo: "動画が未選択", preview: "プレビュー",
    uploading: "アップロード中...", uploaded: "アップロード完了",
    selectVideoFirst: "まず動画を選んでください", pickVideoMsg: "Loopa Gallery から動画を選んでください。",
    uploadFailed: "アップロード失敗", uploadFailedMsg: "アップロードできませんでした。インターネットを確認して再試行してください。",
  },
  ko: {
    cancel: "취소", pickVideo: "Loopa Gallery에서 동영상 선택", changeVideo: "Loopa Gallery에서 동영상 변경",
    suggests: "추천", filter: "필터", music: "음악", effect: "효과",
    textOnVideo: "동영상 위 텍스트", textPlaceholder: "동영상에 텍스트 추가...",
    tagSomeone: "누군가 태그하기", noVideo: "선택된 동영상 없음", preview: "미리보기",
    uploading: "업로드 중...", uploaded: "업로드됨",
    selectVideoFirst: "먼저 동영상을 선택하세요", pickVideoMsg: "Loopa Gallery에서 동영상을 선택하세요.",
    uploadFailed: "업로드 실패", uploadFailedMsg: "업로드할 수 없습니다. 인터넷을 확인하고 다시 시도하세요.",
  },
  tr: {
    cancel: "İptal", pickVideo: "Loopa Gallery'den video seç", changeVideo: "Loopa Gallery'den videoyu değiştir",
    suggests: "öneriyor", filter: "Filtre", music: "Müzik", effect: "Efekt",
    textOnVideo: "Videodaki metin", textPlaceholder: "Videoya metin ekle...",
    tagSomeone: "Birini etiketle", noVideo: "Video seçilmedi", preview: "Önizleme",
    uploading: "Yükleniyor...", uploaded: "Yüklendi",
    selectVideoFirst: "Önce video seç", pickVideoMsg: "Loopa Gallery'den video seç.",
    uploadFailed: "Yükleme başarısız", uploadFailedMsg: "Yüklenemedi. İnterneti kontrol edip tekrar dene.",
  },
  id: {
    cancel: "Batal", pickVideo: "Pilih video dari Loopa Gallery", changeVideo: "Ubah video dari Loopa Gallery",
    suggests: "menyarankan", filter: "Filter", music: "Musik", effect: "Efek",
    textOnVideo: "Teks di video", textPlaceholder: "Tambah teks di video...",
    tagSomeone: "Tandai seseorang", noVideo: "Belum ada video", preview: "Pratinjau",
    uploading: "Mengunggah...", uploaded: "Terunggah",
    selectVideoFirst: "Pilih video dulu", pickVideoMsg: "Pilih video dari Loopa Gallery.",
    uploadFailed: "Gagal mengunggah", uploadFailedMsg: "Tidak bisa mengunggah. Periksa internet dan coba lagi.",
  },
  nl: {
    cancel: "Annuleren", pickVideo: "Kies video uit Loopa Gallery", changeVideo: "Wijzig video uit Loopa Gallery",
    suggests: "stelt voor", filter: "Filter", music: "Muziek", effect: "Effect",
    textOnVideo: "Tekst op video", textPlaceholder: "Tekst op video toevoegen...",
    tagSomeone: "Iemand taggen", noVideo: "Geen video geselecteerd", preview: "Voorbeeld",
    uploading: "Uploaden...", uploaded: "Geüpload",
    selectVideoFirst: "Kies eerst een video", pickVideoMsg: "Kies een video uit Loopa Gallery.",
    uploadFailed: "Upload mislukt", uploadFailedMsg: "Kon niet uploaden. Controleer internet en probeer opnieuw.",
  },
};

type Ctx = { code: LangCode; setLanguage: (c: LangCode) => void; t: (k: string) => string };
const LanguageContext = createContext<Ctx>({ code: "en", setLanguage: () => {}, t: (k) => k });

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [code, setCode] = useState<LangCode>("en");
  const t = (k: string) => TEXTS[code]?.[k] ?? TEXTS["en"][k] ?? k;
  return (
    <LanguageContext.Provider value={{ code, setLanguage: setCode, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}