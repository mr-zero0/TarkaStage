export interface TranslateLanguage {
  code: string;
  name: string;
}

export const TRANSLATE_LANGUAGES: readonly TranslateLanguage[] = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi (हिन्दी)" },
  { code: "bn", name: "Bengali (বাংলা)" },
  { code: "te", name: "Telugu (తెలుగు)" },
  { code: "mr", name: "Marathi (मराठी)" },
  { code: "ta", name: "Tamil (தமிழ்)" },
  { code: "ur", name: "Urdu (اردو)" },
  { code: "gu", name: "Gujarati (ગુજરાતી)" },
  { code: "kn", name: "Kannada (ಕನ್ನಡ)" },
  { code: "ml", name: "Malayalam (മലയാളം)" },
  { code: "or", name: "Odia (ଓଡ଼ିଆ)" },
  { code: "pa", name: "Punjabi (ਪੰਜਾਬੀ)" },
  { code: "as", name: "Assamese (অসমীয়া)" },
  { code: "ne", name: "Nepali (नेपाली)" },
  { code: "sa", name: "Sanskrit (संस्कृतम्)" },
  { code: "sd", name: "Sindhi (سنڌي)" },
  { code: "mai", name: "Maithili (मैथिली)" },
  { code: "kok", name: "Konkani (कोंकणी)" },
  { code: "doi", name: "Dogri (डोगरी)" },
  { code: "mni-Mtei", name: "Manipuri (মৈতৈলোন্)" },
  { code: "brx", name: "Bodo (बड़ो)" },
  { code: "sat", name: "Santali (ᱥᱟᱱᱛᱟᱲᱤ)" },
  { code: "es", name: "Spanish (Español)" },
  { code: "fr", name: "French (Français)" },
  { code: "de", name: "German (Deutsch)" },
  { code: "ar", name: "Arabic (العربية)" },
  { code: "zh-CN", name: "Chinese (中文)" },
  { code: "ja", name: "Japanese (日本語)" },
  { code: "ko", name: "Korean (한국어)" },
  { code: "pt", name: "Portuguese (Português)" },
  { code: "ru", name: "Russian (Русский)" },
  { code: "it", name: "Italian (Italiano)" },
];

const COOKIE_NAME = "googtrans";
const SCRIPT_ID = "tarka-google-translate-script";
const MOUNT_ID = "google_translate_element";
const CALLBACK_NAME = "__tarkaGoogleTranslateInit";

interface GoogleTranslateConstructor {
  new (
    options: {
      pageLanguage: string;
      includedLanguages?: string;
      autoDisplay?: boolean;
    },
    containerId: string,
  ): unknown;
}

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement?: GoogleTranslateConstructor;
      };
    };
    [CALLBACK_NAME]?: () => void;
  }
}

let pendingCode: string | null = null;
let loaded = false;
let resyncTimer = 0;

export function currentTranslateLang(): string {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  if (!match) return "en";
  const decoded = decodeURIComponent(match[1]);
  const parts = decoded.split("/").filter(Boolean);
  const target = parts.length >= 2 ? parts[1] : parts[0];
  if (!target || target === "en") return "en";
  return TRANSLATE_LANGUAGES.some((item) => item.code === target) ? target : "en";
}

function setTranslateCookie(code: string): void {
  if (typeof document === "undefined") return;
  if (!code || code === "en") {
    document.cookie = `${COOKIE_NAME}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    document.cookie = `${COOKIE_NAME}=/en/en; path=/`;
    return;
  }
  document.cookie = `${COOKIE_NAME}=/en/${code}; path=/`;
}

function findCombo(): HTMLSelectElement | null {
  if (typeof document === "undefined") return null;
  const mount = document.getElementById(MOUNT_ID);
  return mount?.querySelector("select.goog-te-combo") as HTMLSelectElement | null;
}

function restoreEnglish(combo: HTMLSelectElement, allowReload: boolean): void {
  const bannerFrames = document.querySelectorAll(
    "iframe.goog-te-banner-frame, iframe.VIpgJd-ZVi9od-ORHb-OEVmcd",
  );
  for (const node of bannerFrames) {
    const frame = node as HTMLIFrameElement;
    try {
      const restore = frame.contentDocument?.querySelector(
        "button[id$='.restore'], button.VIpgJd-ZVi9od-LgbsSe",
      ) as HTMLElement | null;
      if (restore) {
        restore.click();
        return;
      }
    } catch {
      // Cross-origin frame access handled cleanly below.
    }
  }

  const hasEn = Array.from(combo.options).some((opt) => opt.value === "en");
  combo.value = hasEn ? "en" : "";
  combo.dispatchEvent(new Event("change", { bubbles: true }));

  if (
    allowReload &&
    import.meta.env.MODE !== "test" &&
    document.documentElement.classList.contains("translated-ltr")
  ) {
    window.location.reload();
  }
}

function triggerGoogleCombo(code: string, attempt = 0, pulseReset = false): boolean {
  if (typeof document === "undefined") return false;
  const combo = findCombo();
  if (!combo) {
    if (attempt < 24) {
      window.setTimeout(() => triggerGoogleCombo(code, attempt + 1, pulseReset), 150);
    }
    return false;
  }

  if (code === "en") {
    restoreEnglish(combo, !pulseReset);
    return true;
  }

  if (pulseReset && combo.value === code) {
    const resetVal = Array.from(combo.options).find((opt) => opt.value === "en")?.value ?? "";
    if (resetVal !== "" || document.querySelector("iframe.goog-te-banner-frame, iframe.VIpgJd-ZVi9od-ORHb-OEVmcd")) {
      restoreEnglish(combo, false);
    } else {
      const alt = Array.from(combo.options).find((opt) => opt.value && opt.value !== code)?.value;
      if (alt) {
        combo.value = alt;
        combo.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    window.setTimeout(() => {
      const activeCombo = findCombo();
      if (!activeCombo) return;
      activeCombo.value = code;
      activeCombo.dispatchEvent(new Event("change", { bubbles: true }));
    }, 50);
    return true;
  }

  combo.value = code;
  combo.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

export function ensureGoogleTranslateLoaded(): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  if (import.meta.env.MODE === "test") return;

  if (!document.getElementById(MOUNT_ID)) {
    const host = document.createElement("div");
    host.id = MOUNT_ID;
    host.className = "translate-mount";
    host.setAttribute("aria-hidden", "true");
    document.body.appendChild(host);
  }

  window[CALLBACK_NAME] = () => {
    const TranslateElement = window.google?.translate?.TranslateElement;
    if (!TranslateElement) return;
    new TranslateElement(
      {
        pageLanguage: "en",
        includedLanguages: TRANSLATE_LANGUAGES.map((item) => item.code).join(","),
        autoDisplay: false,
      },
      MOUNT_ID,
    );
    loaded = true;
    const active = pendingCode ?? currentTranslateLang();
    if (active && active !== "en") {
      pendingCode = null;
      triggerGoogleCombo(active);
    }
  };

  if (window.google?.translate?.TranslateElement) {
    if (!loaded) window[CALLBACK_NAME]();
    return;
  }

  if (document.getElementById(SCRIPT_ID)) return;
  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.src = `https://translate.googleapis.com/translate_a/element.js?cb=${CALLBACK_NAME}`;
  script.async = true;
  script.onerror = () => {
    // Graceful no-op when offline or blocked; cookie preference remains stored.
  };
  document.head.appendChild(script);
}

export function applyGoogleTranslate(code: string): void {
  setTranslateCookie(code);
  pendingCode = code;
  if (typeof document === "undefined") return;
  if (import.meta.env.MODE === "test") return;
  ensureGoogleTranslateLoaded();
  triggerGoogleCombo(code);
}

/**
 * Re-applies active page translation whenever dynamic SPA views (module opening, scenes, challenges)
 * render new English text that Google's initial pass or mutation watcher has not wrapped yet.
 */
export function resyncGoogleTranslate(): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const target = pendingCode ?? currentTranslateLang();
  if (!target || target === "en") return;

  window.clearTimeout(resyncTimer);
  resyncTimer = window.setTimeout(() => {
    const regions = document.querySelectorAll(
      ".theatre .opening, .theatre [data-role='card'], .lesson article.lesson, .listening .part .card-text, .carousel-dock",
    );
    const hasUntranslated = Array.from(regions).some((node) => {
      const text = node.textContent?.trim();
      return Boolean(text) && node.querySelector("font") === null;
    });
    if (hasUntranslated) {
      triggerGoogleCombo(target, 0, true);
    }
  }, 160);
}
