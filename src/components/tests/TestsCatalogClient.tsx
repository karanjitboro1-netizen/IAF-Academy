"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Clock, Filter, Play, RotateCcw } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  DIFFICULTIES,
  EXAM_TRACKS,
  EXAM_TYPES,
  SUBJECTS,
  SUBJECT_LIST,
  type DifficultyCode,
  type ExamTrackCode,
  type ExamTypeCode,
  type SubjectCode,
} from "@/lib/constants";

export interface CatalogExam {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  type: string;
  subjectFilter: string | null;
  examTrack: string;
  difficulty: string;
  durationMinutes: number;
  marksPerCorrect: number;
  negativeMarks: number;
  scheduledDate: string | null;
  questionCount: number;
  inProgressAttemptId: string | null;
  attemptCount: number;
  bestPercentage: number | null;
}

export function TestsCatalogClient({ exams }: { exams: CatalogExam[] }) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [examList, setExamList] = useState<CatalogExam[]>(exams);
  const [typeTab, setTypeTab] = useState<string>("ALL");
  const [subjectFilter, setSubjectFilter] = useState<string>("ALL");
  const [startingId, setStartingId] = useState<string | null>(null);
  const [catalogBanner, setCatalogBanner] = useState(false);
  const lastCatalogFetchAtRef = useRef<number>(Date.now());

  useEffect(() => {
    setExamList(exams);
    lastCatalogFetchAtRef.current = Date.now();
  }, [exams]);

  useEffect(() => {
    let active = true;

    async function fetchLatestExams(showBanner: boolean) {
      lastCatalogFetchAtRef.current = Date.now();
      try {
        const res = await fetch("/api/exams", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.exams)) {
          setExamList(data.exams);
          if (showBanner) setCatalogBanner(true);
        }
      } catch {
        // Keep current catalog safely on transient network interruption
      }
    }

    const onUpdated = () => {
      fetchLatestExams(true);
      router.refresh();
    };
    const onVisibility = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastCatalogFetchAtRef.current >= 30_000
      ) {
        fetchLatestExams(false);
      }
    };

    window.addEventListener("iaf:catalog-updated", onUpdated);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      window.removeEventListener("iaf:catalog-updated", onUpdated);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router]);

  const filtered = useMemo(() => {
    return examList.filter((e) => {
      if (typeTab !== "ALL" && e.type !== typeTab) return false;
      if (subjectFilter !== "ALL" && e.subjectFilter !== subjectFilter) {
        return false;
      }
      return true;
    });
  }, [examList, typeTab, subjectFilter]);

  async function startExam(examId: string, forceNew = false) {
    setStartingId(examId);
    try {
      const res = await fetch("/api/attempts/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId, forceNew, preferredLang: lang }),
      });
      const data = await res.json();
      if (res.ok && data.attemptId) {
        router.push(`/exam/${data.attemptId}`);
      } else {
        alert(data.error || t("Could not start examination.", "परीक्षा शुरू नहीं हो सकी।"));
        setStartingId(null);
      }
    } catch {
      alert(
        t(
          "Internet connection required for Online Examination.",
          "ऑनलाइन परीक्षा शुरू करने के लिए इंटरनेट कनेक्शन आवश्यक है।"
        )
      );
      setStartingId(null);
    }
  }

  const tabs = [
    { key: "ALL", en: "All Examinations", hi: "सभी परीक्षाएँ" },
    { key: "DAILY", en: "Daily Practice", hi: "दैनिक अभ्यास" },
    { key: "SUNDAY_MOCK", en: "Sunday Full-Length Mocks", hi: "रविवार मॉक टेस्ट" },
    { key: "SUBJECT", en: "Subject-Wise Tests", hi: "विषय-वार परीक्षा" },
  ];

  return (
    <div className="space-y-6">
      {catalogBanner && (
        <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs sm:text-sm font-medium flex items-center justify-between gap-2">
          <span>
            {t(
              "New examination published! Catalog refreshed automatically.",
              "नई परीक्षा प्रकाशित हुई! सूची स्वचालित रूप से अपडेट हो गई है।"
            )}
          </span>
          <button
            type="button"
            onClick={() => setCatalogBanner(false)}
            className="text-xs font-semibold text-sky-700 underline"
          >
            {t("Dismiss", "बंद करें")}
          </button>
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t("Examination Center", "ऑनलाइन परीक्षा केंद्र")}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {t(
              "Choose a Daily Practice Test, Sunday Full-Length Mock, or Subject-Wise CBT.",
              "दैनिक अभ्यास, रविवार पूर्ण-लंबाई मॉक या विषय-वार कंप्यूटर आधारित परीक्षा चुनें।"
            )}
          </p>
        </div>
      </div>

      {/* Type Tabs & Subject Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setTypeTab(tab.key);
                if (tab.key !== "SUBJECT") setSubjectFilter("ALL");
              }}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                typeTab === tab.key
                  ? "bg-[#0B2545] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {t(tab.en, tab.hi)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="ALL">{t("All Subjects", "सभी विषय")}</option>
            {SUBJECT_LIST.map((s) => (
              <option key={s.code} value={s.code}>
                {t(s.labelEn, s.labelHi)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Exams Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          {t("No matching tests found.", "कोई परीक्षा नहीं मिली।")}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((exam) => {
            const typeMeta = EXAM_TYPES[exam.type as ExamTypeCode];
            const diffMeta = DIFFICULTIES[exam.difficulty as DifficultyCode];
            const trackMeta = EXAM_TRACKS[exam.examTrack as ExamTrackCode];
            const subjMeta = exam.subjectFilter
              ? SUBJECTS[exam.subjectFilter as SubjectCode]
              : null;

            return (
              <div
                key={exam.id}
                className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-xs hover:border-sky-300 transition"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 text-sky-800">
                      {typeMeta ? t(typeMeta.labelEn, typeMeta.labelHi) : exam.type}
                    </span>
                    {subjMeta && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${subjMeta.accentBg} ${subjMeta.accentText} ${subjMeta.accentBorder}`}
                      >
                        {t(subjMeta.shortEn, subjMeta.shortHi)}
                      </span>
                    )}
                    {diffMeta && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${diffMeta.badgeClass}`}
                      >
                        {t(diffMeta.labelEn, diffMeta.labelHi)}
                      </span>
                    )}
                  </div>

                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    {t(exam.titleEn, exam.titleHi)}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    {t(exam.descriptionEn, exam.descriptionHi)}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                    <span>
                      {exam.questionCount} {t("Questions", "प्रश्न")}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {exam.durationMinutes} {t("min", "मिनट")}
                    </span>
                    <span>
                      +{exam.marksPerCorrect} / -{exam.negativeMarks}
                    </span>
                    {trackMeta && (
                      <span>{t(trackMeta.labelEn, trackMeta.labelHi)}</span>
                    )}
                    {exam.scheduledDate && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {exam.scheduledDate}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div className="text-xs text-slate-500">
                    {exam.attemptCount > 0 ? (
                      <span>
                        {t("Attempts:", "प्रयास:")} {exam.attemptCount} ·{" "}
                        <strong className="text-emerald-700">
                          {t("Best:", "सर्वश्रेष्ठ:")} {exam.bestPercentage}%
                        </strong>
                      </span>
                    ) : (
                      <span>{t("Not attempted yet", "अभी तक प्रयास नहीं")}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {exam.inProgressAttemptId ? (
                      <>
                        <button
                          type="button"
                          onClick={() => startExam(exam.id, true)}
                          className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          {t("Restart", "नया शुरू")}
                        </button>
                        <button
                          type="button"
                          onClick={() => startExam(exam.id, false)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{t("Resume", "जारी रखें")}</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={startingId === exam.id}
                        onClick={() => startExam(exam.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-xs font-semibold disabled:opacity-60"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>
                          {exam.attemptCount > 0
                            ? t("Re-Attempt", "पुनः परीक्षा दें")
                            : t("Start Test", "परीक्षा शुरू करें")}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
