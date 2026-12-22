"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Play,
  RotateCcw,
  Target,
  TrendingUp,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { DIFFICULTIES, SUBJECTS, type DifficultyCode, type SubjectCode } from "@/lib/constants";
import { formatDateIST } from "@/lib/i18n";

interface ExamItem {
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
  sectionCount?: number;
  inProgressAttemptId: string | null;
  attemptCount: number;
  bestPercentage: number | null;
}

interface DashboardProps {
  cadetName: string;
  targetGoal: string;
  welcomeMessageEn: string;
  welcomeMessageHi: string;
  exams: ExamItem[];
  summary: {
    totalTests: number;
    averagePercentage: number;
    bestPercentage: number;
    overallAccuracy: number;
    streakDays: number;
  };
  subjectMastery: Array<{
    subject: string;
    labelEn: string;
    labelHi: string;
    total: number;
    correct: number;
    accuracy: number;
  }>;
  recentHistory: Array<{
    id: string;
    titleEn: string;
    titleHi: string;
    score: number;
    maxScore: number;
    percentage: number;
    submittedAt: string | null;
  }>;
}

function getNextSundayCountdown() {
  const now = new Date();
  const day = now.getDay();
  if (day === 0) {
    return { isSunday: true, days: 0, hours: 0 };
  }
  const nextSunday = new Date(now);
  nextSunday.setDate(now.getDate() + (7 - day));
  nextSunday.setHours(9, 0, 0, 0);
  const diffMs = Math.max(0, nextSunday.getTime() - now.getTime());
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  return { isSunday: false, days, hours };
}

export function DashboardClient({
  cadetName,
  targetGoal,
  welcomeMessageEn,
  welcomeMessageHi,
  exams,
  summary,
  subjectMastery,
  recentHistory,
}: DashboardProps) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [startingExamId, setStartingExamId] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(() => getNextSundayCountdown());

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(getNextSundayCountdown());
    }, 60_000);
    const onUpdated = () => router.refresh();
    window.addEventListener("iaf:catalog-updated", onUpdated);
    return () => {
      clearInterval(timer);
      window.removeEventListener("iaf:catalog-updated", onUpdated);
    };
  }, [router]);

  const sundayMocks = exams.filter((e) => e.type === "SUNDAY_MOCK");
  const dailyTests = exams.filter((e) => e.type === "DAILY");
  const subjectTests = exams.filter((e) => e.type === "SUBJECT");

  async function handleStartExam(examId: string, forceNew = false) {
    setStartingExamId(examId);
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
        setStartingExamId(null);
      }
    } catch {
      alert(
        t(
          "Internet connection required for Online Examination.",
          "ऑनलाइन परीक्षा शुरू करने के लिए इंटरनेट कनेक्शन आवश्यक है।"
        )
      );
      setStartingExamId(null);
    }
  }

  const featuredMock = sundayMocks[0];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0B2545] via-[#133B6E] to-[#0E4A86] text-white p-6 sm:p-8 shadow-md border border-sky-800/40">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-sky-200">
              <Target className="w-3.5 h-3.5 text-sky-300" />
              <span>{targetGoal}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t(`Jai Hind, ${cadetName}!`, `जय हिंद, ${cadetName}!`)}
            </h1>
            <p className="text-sm sm:text-base text-sky-100/90">
              {lang === "hi" ? welcomeMessageHi : welcomeMessageEn}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 bg-white/10 border border-white/15 rounded-xl px-4 py-3">
              <Flame className="w-7 h-7 text-amber-400" />
              <div>
                <div className="text-xl font-bold leading-none">
                  {summary.streakDays} {t("Days", "दिन")}
                </div>
                <div className="text-xs text-sky-200 mt-1">
                  {t("Practice Streak", "अभ्यास स्ट्रीक")}
                </div>
              </div>
            </div>

            <Link
              href="/tests"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-sm shadow transition"
            >
              <span>{t("All Examinations", "सभी परीक्षाएँ")}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{t("Tests Completed", "पूर्ण परीक्षाएँ")}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {summary.totalTests}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {t("Foundation + Mock runs", "दैनिक व मॉक परीक्षाएँ")}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{t("Average Score", "औसत प्रतिशत")}</span>
            <TrendingUp className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {summary.averagePercentage}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {t("Across all attempts", "सभी प्रयासों का औसत")}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{t("Best Score", "सर्वश्रेष्ठ स्कोर")}</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {summary.bestPercentage}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {t("Personal academy high", "सर्वश्रेष्ठ प्रदर्शन")}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{t("Accuracy", "सटीकता")}</span>
            <Target className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {summary.overallAccuracy}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {t("Correct of attempted", "प्रयास किए प्रश्नों में सही")}
          </div>
        </div>
      </section>

      {/* Sunday Full-Length Mock Spotlight */}
      {featuredMock && (
        <section className="bg-white rounded-2xl border-2 border-sky-200 p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-800">
                  <Calendar className="w-3.5 h-3.5" />
                  {countdown.isSunday
                    ? t("Sunday Mock Live Today!", "रविवार मॉक टेस्ट आज लाइव है!")
                    : t(
                        `Next Sunday Mock in ${countdown.days}d ${countdown.hours}h`,
                        `अगला रविवार मॉक ${countdown.days} दिन ${countdown.hours} घंटे में`
                      )}
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {t(
                    `+${featuredMock.marksPerCorrect} / -${featuredMock.negativeMarks} Marking`,
                    `+${featuredMock.marksPerCorrect} / -${featuredMock.negativeMarks} अंकन`
                  )}
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {t(featuredMock.titleEn, featuredMock.titleHi)}
              </h2>
              <p className="text-sm text-slate-600 max-w-2xl">
                {t(featuredMock.descriptionEn, featuredMock.descriptionHi)}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {featuredMock.durationMinutes} {t("Minutes", "मिनट")}
                </span>
                <span>
                  {featuredMock.questionCount} {t("MCQs", "प्रश्न")}
                </span>
                <span>
                  {t(
                    `${featuredMock.sectionCount || 6} Subjects Included`,
                    `${featuredMock.sectionCount || 6} विषय शामिल`
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={startingExamId === featuredMock.id}
                onClick={() => handleStartExam(featuredMock.id)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0B2545] hover:bg-[#133B6E] text-white font-semibold text-sm shadow transition disabled:opacity-60"
              >
                <Play className="w-4 h-4" />
                <span>
                  {featuredMock.inProgressAttemptId
                    ? t("Resume Sunday Mock", "रविवार मॉक जारी रखें")
                    : t("Start Sunday Mock", "रविवार मॉक शुरू करें")}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Daily Practice Tests + Subject-wise Quick Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Practice Tests */}
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              {t("Daily Practice Tests (Progressive Difficulty)", "दैनिक अभ्यास परीक्षाएँ (क्रमिक कठिनाई)")}
            </h2>
            <Link
              href="/tests?tab=DAILY"
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              {t("View all", "सभी देखें")}
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {dailyTests.map((exam) => {
              const diff = DIFFICULTIES[exam.difficulty as DifficultyCode];
              return (
                <div
                  key={exam.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4 shadow-xs hover:border-sky-300 transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                          diff?.badgeClass || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {diff ? t(diff.labelEn, diff.labelHi) : exam.difficulty}
                      </span>
                      {exam.bestPercentage !== null && (
                        <span className="text-xs font-semibold text-emerald-700">
                          {t("Best:", "सर्वश्रेष्ठ:")} {exam.bestPercentage}%
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                      {t(exam.titleEn, exam.titleHi)}
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      {t(exam.descriptionEn, exam.descriptionHi)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <div className="text-xs text-slate-500 flex items-center gap-3">
                      <span>{exam.questionCount} {t("Qs", "प्रश्न")}</span>
                      <span>{exam.durationMinutes} {t("min", "मिनट")}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {exam.inProgressAttemptId ? (
                        <button
                          type="button"
                          onClick={() => handleStartExam(exam.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{t("Resume", "जारी रखें")}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={startingExamId === exam.id}
                          onClick={() => handleStartExam(exam.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold disabled:opacity-60"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{t("Start", "शुरू करें")}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* IAF Hub Promo Card */}
            <div className="bg-gradient-to-br from-sky-50 to-indigo-50 rounded-xl border border-sky-200 p-4 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[11px] font-semibold">
                  <Compass className="w-3.5 h-3.5" />
                  <span>{t("IAF Knowledge Hub", "वायु सेना ज्ञान केंद्र")}</span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {t(
                    "Explore IAF Ranks, Fleet, Commands & Roadmap",
                    "वायु सेना रैंक, विमान बेड़ा, कमान और करियर मार्ग जानें"
                  )}
                </h3>
                <p className="text-xs text-slate-600">
                  {t(
                    "Learn about Tejas, Rafale, PVC heroes, and how to progress from Class 6–12 to NDA & AFCAT.",
                    "तेजस, राफेल, परमवीर चक्र नायकों और कक्षा 6–12 से NDA व AFCAT की तैयारी का मार्ग जानें।"
                  )}
                </p>
              </div>
              <Link
                href="/iaf-hub"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-xs font-semibold"
              >
                <span>{t("Open IAF Hub", "ज्ञान केंद्र खोलें")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Subject-Wise Quick Practice */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              {t("Subject-Wise Practice Tests", "विषय-वार अभ्यास परीक्षाएँ")}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {subjectTests.map((exam) => {
                const subjMeta = exam.subjectFilter
                  ? SUBJECTS[exam.subjectFilter as SubjectCode]
                  : null;
                return (
                  <button
                    key={exam.id}
                    type="button"
                    disabled={startingExamId === exam.id}
                    onClick={() => handleStartExam(exam.id)}
                    className="text-left bg-white rounded-xl border border-slate-200 p-3.5 hover:border-sky-400 hover:shadow-sm transition flex flex-col justify-between gap-2"
                  >
                    <div>
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                          subjMeta
                            ? `${subjMeta.accentBg} ${subjMeta.accentText} ${subjMeta.accentBorder}`
                            : "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {subjMeta
                          ? t(subjMeta.shortEn, subjMeta.shortHi)
                          : exam.subjectFilter}
                      </span>
                      <div className="font-semibold text-sm text-slate-900 mt-1.5 line-clamp-1">
                        {t(exam.titleEn, exam.titleHi)}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {exam.questionCount} {t("Qs", "प्रश्न")} · {exam.durationMinutes}{t("m", " मि")}
                      </span>
                      <span className="text-sky-700 font-semibold">
                        {exam.inProgressAttemptId
                          ? t("Resume →", "जारी →")
                          : t("Take Test →", "परीक्षा दें →")}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Column: Subject Mastery & Recent History */}
        <aside className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                {t("Subject Mastery", "विषय-वार दक्षता")}
              </h3>
              <Link
                href="/history"
                className="text-xs font-semibold text-sky-700 hover:underline"
              >
                {t("Analytics", "विश्लेषण")}
              </Link>
            </div>
            <div className="space-y-3">
              {subjectMastery.map((item) => (
                <div key={item.subject} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {t(item.labelEn, item.labelHi)}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {item.accuracy}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-sky-600 transition-all"
                      style={{ width: `${item.accuracy}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                {t("Recent Test History", "हालिया परीक्षा परिणाम")}
              </h3>
              <Link
                href="/history"
                className="text-xs font-semibold text-sky-700 hover:underline"
              >
                {t("All", "सभी")}
              </Link>
            </div>

            {recentHistory.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                {t(
                  "No tests completed yet. Start a Daily Practice Test to see your performance!",
                  "अभी तक कोई परीक्षा पूर्ण नहीं हुई है। अपना पहला दैनिक अभ्यास टेस्ट शुरू करें!"
                )}
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentHistory.map((h) => (
                  <Link
                    key={h.id}
                    href={`/results/${h.id}`}
                    className="block p-3 rounded-lg border border-slate-100 hover:border-sky-200 hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 line-clamp-1">
                        {t(h.titleEn, h.titleHi)}
                      </span>
                      <span className="text-xs font-bold text-sky-700 shrink-0">
                        {h.percentage}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                      <span>
                        {h.score} / {h.maxScore} {t("marks", "अंक")}
                      </span>
                      <span>
                        {formatDateIST(h.submittedAt)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
