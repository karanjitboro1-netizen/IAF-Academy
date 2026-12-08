import type { LangMode } from "./constants";

export function pickText(lang: LangMode | "en" | "hi", en: string, hi: string): string {
  if (lang === "hi") return hi || en;
  if (lang === "both") return en && hi && en !== hi ? `${en} / ${hi}` : en || hi;
  return en || hi;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Deterministic IST date formatter to avoid SSR/client locale hydration mismatches */
export function formatDateIST(iso: string | null | undefined, includeTime = false): string {
  if (!iso) return "-";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "-";
  const ist = new Date(ms + 330 * 60 * 1000);
  const dd = String(ist.getUTCDate()).padStart(2, "0");
  const mmm = MONTHS[ist.getUTCMonth()];
  const yyyy = ist.getUTCFullYear();
  if (!includeTime) return `${dd} ${mmm} ${yyyy}`;
  const hh = String(ist.getUTCHours()).padStart(2, "0");
  const min = String(ist.getUTCMinutes()).padStart(2, "0");
  return `${dd} ${mmm} ${yyyy}, ${hh}:${min}`;
}

export const UI_TEXT = {
  academyTitle: {
    en: "IAF – Indian Air Force Academy",
    hi: "IAF – भारतीय वायु सेना अकादमी",
  },
  motto: {
    en: "Touch the Sky with Glory",
    hi: "नभः स्पृशं दीप्तम्",
  },
  nav: {
    dashboard: { en: "Dashboard", hi: "डैशबोर्ड" },
    tests: { en: "Examinations", hi: "परीक्षाएँ" },
    history: { en: "Test History", hi: "परीक्षा इतिहास" },
    iafHub: { en: "IAF Awareness Hub", hi: "वायु सेना ज्ञान केंद्र" },
    admin: { en: "Mentor Panel", hi: "मेंटोर पैनल" },
    logout: { en: "Logout", hi: "लॉग आउट" },
  },
  cbt: {
    timeLeft: { en: "Time Left", hi: "शेष समय" },
    questionNo: { en: "Question", hi: "प्रश्न" },
    marksScheme: { en: "Marks", hi: "अंक" },
    saveAndNext: { en: "Save & Next", hi: "सहेजें और आगे बढ़ें" },
    markReviewNext: { en: "Mark for Review & Next", hi: "समीक्षा के लिए चिह्नित करें" },
    clearResponse: { en: "Clear Response", hi: "उत्तर साफ़ करें" },
    previous: { en: "Previous", hi: "पिछला" },
    submitTest: { en: "Submit Test", hi: "परीक्षा जमा करें" },
    questionPalette: { en: "Question Palette", hi: "प्रश्न पैलेट" },
    instructions: { en: "Instructions", hi: "निर्देश" },
    answered: { en: "Answered", hi: "उत्तरित" },
    notAnswered: { en: "Not Answered", hi: "अनुत्तरित" },
    notVisited: { en: "Not Visited", hi: "देखा नहीं गया" },
    markedReview: { en: "Marked for Review", hi: "समीक्षा हेतु चिह्नित" },
    answeredMarked: {
      en: "Answered & Marked for Review",
      hi: "उत्तरित एवं समीक्षा हेतु चिह्नित",
    },
  },
} as const;
