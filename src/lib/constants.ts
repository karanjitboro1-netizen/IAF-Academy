export type SubjectCode =
  | "MATH"
  | "SCIENCE"
  | "ENGLISH"
  | "HINDI"
  | "REASONING"
  | "GK"
  | "IAF_DEFENCE";

export type DifficultyCode = "LEVEL_1" | "LEVEL_2" | "LEVEL_3" | "PROGRESSIVE";

export type ExamTrackCode = "FOUNDATION_6_9" | "NDA" | "IAF_AGNIVEER" | "AFCAT";

export type ExamTypeCode = "DAILY" | "SUNDAY_MOCK" | "SUBJECT";

export type LangMode = "en" | "hi" | "both";

export type AnswerStatus =
  | "NOT_VISITED"
  | "NOT_ANSWERED"
  | "ANSWERED"
  | "MARKED_REVIEW"
  | "ANSWERED_MARKED";

export interface SubjectMeta {
  code: SubjectCode;
  labelEn: string;
  labelHi: string;
  shortEn: string;
  shortHi: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
}

export const SUBJECTS: Record<SubjectCode, SubjectMeta> = {
  MATH: {
    code: "MATH",
    labelEn: "Mathematics",
    labelHi: "गणित",
    shortEn: "Math",
    shortHi: "गणित",
    accentBg: "bg-blue-50",
    accentText: "text-blue-700",
    accentBorder: "border-blue-200",
  },
  SCIENCE: {
    code: "SCIENCE",
    labelEn: "Science",
    labelHi: "विज्ञान",
    shortEn: "Science",
    shortHi: "विज्ञान",
    accentBg: "bg-emerald-50",
    accentText: "text-emerald-700",
    accentBorder: "border-emerald-200",
  },
  ENGLISH: {
    code: "ENGLISH",
    labelEn: "English",
    labelHi: "अंग्रेज़ी",
    shortEn: "English",
    shortHi: "अंग्रेज़ी",
    accentBg: "bg-indigo-50",
    accentText: "text-indigo-700",
    accentBorder: "border-indigo-200",
  },
  HINDI: {
    code: "HINDI",
    labelEn: "Hindi",
    labelHi: "हिंदी",
    shortEn: "Hindi",
    shortHi: "हिंदी",
    accentBg: "bg-orange-50",
    accentText: "text-orange-700",
    accentBorder: "border-orange-200",
  },
  REASONING: {
    code: "REASONING",
    labelEn: "Reasoning",
    labelHi: "तर्कशक्ति",
    shortEn: "Reasoning",
    shortHi: "तर्कशक्ति",
    accentBg: "bg-amber-50",
    accentText: "text-amber-700",
    accentBorder: "border-amber-200",
  },
  GK: {
    code: "GK",
    labelEn: "General Knowledge",
    labelHi: "सामान्य ज्ञान",
    shortEn: "GK",
    shortHi: "सा. ज्ञान",
    accentBg: "bg-cyan-50",
    accentText: "text-cyan-700",
    accentBorder: "border-cyan-200",
  },
  IAF_DEFENCE: {
    code: "IAF_DEFENCE",
    labelEn: "IAF & Defence Awareness",
    labelHi: "भारतीय वायु सेना एवं रक्षा ज्ञान",
    shortEn: "IAF & Defence",
    shortHi: "वायु सेना",
    accentBg: "bg-sky-50",
    accentText: "text-sky-800",
    accentBorder: "border-sky-300",
  },
};

export const SUBJECT_LIST: SubjectMeta[] = Object.values(SUBJECTS);

export const DIFFICULTIES: Record<
  DifficultyCode,
  { labelEn: string; labelHi: string; badgeClass: string }
> = {
  LEVEL_1: {
    labelEn: "Level 1 · Foundation",
    labelHi: "स्तर 1 · आधारभूत",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  LEVEL_2: {
    labelEn: "Level 2 · Intermediate",
    labelHi: "स्तर 2 · मध्यम",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  LEVEL_3: {
    labelEn: "Level 3 · Advanced",
    labelHi: "स्तर 3 · उन्नत",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  PROGRESSIVE: {
    labelEn: "Progressive (L1 → L3)",
    labelHi: "क्रमिक (स्तर 1 → 3)",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
};

export const EXAM_TRACKS: Record<
  ExamTrackCode,
  { labelEn: string; labelHi: string; defaultMarks: number; defaultNeg: number }
> = {
  FOUNDATION_6_9: {
    labelEn: "Foundation (Class 6–12)",
    labelHi: "फाउंडेशन (कक्षा 6–12)",
    defaultMarks: 1,
    defaultNeg: 0,
  },
  NDA: {
    labelEn: "NDA Readiness",
    labelHi: "एनडीए तैयारी",
    defaultMarks: 2.5,
    defaultNeg: 0.83,
  },
  IAF_AGNIVEER: {
    labelEn: "IAF Agniveer Vayu",
    labelHi: "वायु सेना अग्निवीर वायु",
    defaultMarks: 1,
    defaultNeg: 0.25,
  },
  AFCAT: {
    labelEn: "AFCAT Officer Track",
    labelHi: "एफकैट ऑफिसर ट्रैक",
    defaultMarks: 3,
    defaultNeg: 1,
  },
};

export const EXAM_TYPES: Record<
  ExamTypeCode,
  { labelEn: string; labelHi: string }
> = {
  DAILY: {
    labelEn: "Daily Practice Test",
    labelHi: "दैनिक अभ्यास परीक्षा",
  },
  SUNDAY_MOCK: {
    labelEn: "Sunday Full-Length Mock",
    labelHi: "रविवार पूर्ण-लंबाई मॉक टेस्ट",
  },
  SUBJECT: {
    labelEn: "Subject-Wise Test",
    labelHi: "विषय-वार परीक्षा",
  },
};

export function safeParseOptions(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((v) => String(v));
    }
  } catch {
    // Fallback below
  }
  return ["", "", "", ""];
}
