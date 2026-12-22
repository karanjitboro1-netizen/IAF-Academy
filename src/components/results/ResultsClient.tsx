"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  MinusCircle,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { SUBJECTS, type SubjectCode } from "@/lib/constants";
import { formatDateIST } from "@/lib/i18n";
import type { SectionSummary } from "@/lib/evaluator";

export interface ResultQuestionItem {
  index: number;
  questionId: string;
  subject: string;
  topic: string;
  difficulty: string;
  questionEn: string;
  questionHi: string;
  optionsEn: string[];
  optionsHi: string[];
  selectedOption: number | null;
  correctOption: number;
  isCorrect: boolean | null;
  explanationEn: string;
  explanationHi: string;
  explanationImage?: string | null;
  timeSpentSeconds: number;
}

export interface ResultsProps {
  attempt: {
    id: string;
    examId: string;
    candidateName: string;
    submittedAt: string | null;
    timeSpentSeconds: number;
    totalQuestions: number;
    correctCount: number;
    incorrectCount: number;
    unattemptedCount: number;
    score: number;
    maxScore: number;
    percentage: number;
    sectionBreakdown: SectionSummary[];
  };
  exam: {
    id: string;
    titleEn: string;
    titleHi: string;
    marksPerCorrect: number;
    negativeMarks: number;
  };
  questions: ResultQuestionItem[];
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

export function ResultsClient({ attempt, exam, questions }: ResultsProps) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState<
    "ALL" | "CORRECT" | "INCORRECT" | "UNATTEMPTED"
  >("ALL");
  const [retaking, setRetaking] = useState(false);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (filter === "CORRECT") return q.isCorrect === true;
      if (filter === "INCORRECT") return q.isCorrect === false;
      if (filter === "UNATTEMPTED") return q.selectedOption === null;
      return true;
    });
  }, [questions, filter]);

  const attempted = attempt.correctCount + attempt.incorrectCount;
  const accuracy =
    attempted > 0 ? Math.round((attempt.correctCount / attempted) * 100) : 0;

  async function handleRetake() {
    setRetaking(true);
    try {
      const res = await fetch("/api/attempts/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: exam.id,
          forceNew: true,
          preferredLang: lang,
        }),
      });
      const data = await res.json();
      if (res.ok && data.attemptId) {
        router.push(`/exam/${data.attemptId}`);
      } else {
        setRetaking(false);
      }
    } catch {
      alert(
        t(
          "Internet connection required for Online Examination.",
          "ऑनलाइन परीक्षा शुरू करने के लिए इंटरनेट कनेक्शन आवश्यक है।"
        )
      );
      setRetaking(false);
    }
  }

  return (
      <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/tests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t("Back to Examinations", "परीक्षाओं पर वापस जाएं")}</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/history"
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t("Test History", "परीक्षा इतिहास")}
          </Link>
          <button
            type="button"
            disabled={retaking}
            onClick={handleRetake}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-xs sm:text-sm font-semibold disabled:opacity-60"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t("Re-Attempt Test", "पुनः परीक्षा दें")}</span>
          </button>
        </div>
      </div>

      {/* Score Summary Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0B2545] to-[#133B6E] text-white p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-xs font-medium text-sky-200">
              <Award className="w-3.5 h-3.5" />
              <span>{t("Evaluation Report", "स्वचालित मूल्यांकन रिपोर्ट")}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold">
              {t(exam.titleEn, exam.titleHi)}
            </h1>
            <p className="text-xs sm:text-sm text-sky-200">
              {attempt.candidateName} ·{" "}
              {formatDateIST(attempt.submittedAt, true)}
            </p>
          </div>

          <div className="flex items-center gap-5 bg-white/10 border border-white/15 rounded-2xl px-6 py-4">
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-extrabold text-sky-300">
                {attempt.percentage}%
              </div>
              <div className="text-xs text-sky-100 mt-0.5">
                {t("Percentage", "प्रतिशत")}
              </div>
            </div>
            <div className="h-10 w-px bg-white/20" />
            <div className="text-center whitespace-nowrap">
              <div className="text-2xl sm:text-3xl font-bold whitespace-nowrap">
                {attempt.score}{" "}
                <span className="text-base font-normal text-sky-200">
                  / {attempt.maxScore}
                </span>
              </div>
              <div className="text-xs text-sky-100 mt-0.5">
                {t("Total Marks", "कुल अंक")}
              </div>
            </div>
          </div>
        </div>

        {/* Stat Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6 pt-5 border-t border-white/15 text-xs">
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-sky-200">{t("Correct", "सही")}</div>
            <div className="text-lg font-bold text-emerald-300 mt-0.5">
              {attempt.correctCount}
            </div>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-sky-200">{t("Incorrect", "गलत")}</div>
            <div className="text-lg font-bold text-rose-300 mt-0.5">
              {attempt.incorrectCount}
            </div>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-sky-200">{t("Unattempted", "छोड़े गए")}</div>
            <div className="text-lg font-bold text-slate-200 mt-0.5">
              {attempt.unattemptedCount}
            </div>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <div className="text-sky-200">{t("Accuracy", "सटीकता")}</div>
            <div className="text-lg font-bold text-amber-300 mt-0.5">
              {accuracy}%
            </div>
          </div>
          <div className="bg-white/10 rounded-xl p-3 col-span-2 sm:col-span-1">
            <div className="text-sky-200 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{t("Time Taken", "लिया गया समय")}</span>
            </div>
            <div className="text-lg font-bold text-white mt-0.5">
              {formatDuration(attempt.timeSpentSeconds)}
            </div>
          </div>
        </div>
      </section>

      {/* Subject / Section Breakdown */}
      {attempt.sectionBreakdown.length > 0 && (
        <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            {t("Subject-Wise Breakdown", "विषय-वार विश्लेषण")}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-semibold">
                    {t("Subject", "विषय")}
                  </th>
                  <th className="py-2 px-3 font-semibold">{t("Total", "कुल")}</th>
                  <th className="py-2 px-3 font-semibold text-emerald-700">
                    {t("Correct", "सही")}
                  </th>
                  <th className="py-2 px-3 font-semibold text-rose-600">
                    {t("Incorrect", "गलत")}
                  </th>
                  <th className="py-2 px-3 font-semibold">
                    {t("Score", "अंक")}
                  </th>
                  <th className="py-2 pl-3 font-semibold">
                    {t("Accuracy", "सटीकता")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempt.sectionBreakdown.map((sec) => (
                  <tr key={sec.key}>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">
                      {t(sec.labelEn, sec.labelHi)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{sec.total}</td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-700">
                      {sec.correct}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-rose-600">
                      {sec.incorrect}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {sec.score} / {sec.maxScore}
                    </td>
                    <td className="py-2.5 pl-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-sky-600 rounded-full"
                            style={{ width: `${sec.accuracy}%` }}
                          />
                        </div>
                        <span className="font-semibold text-xs">
                          {sec.accuracy}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Detailed Answer Key & Explanations */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            {t("Question-by-Question Answer Analysis", "प्रश्न-वार उत्तर विश्लेषण")}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["ALL", `All (${questions.length})`, `सभी (${questions.length})`],
                [
                  "CORRECT",
                  `Correct (${attempt.correctCount})`,
                  `सही (${attempt.correctCount})`,
                ],
                [
                  "INCORRECT",
                  `Incorrect (${attempt.incorrectCount})`,
                  `गलत (${attempt.incorrectCount})`,
                ],
                [
                  "UNATTEMPTED",
                  `Skipped (${attempt.unattemptedCount})`,
                  `छोड़े गए (${attempt.unattemptedCount})`,
                ],
              ] as const
            ).map(([key, en, hi]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  filter === key
                    ? "bg-[#0B2545] text-white"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {t(en, hi)}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredQuestions.map((q) => {
            const subjMeta = SUBJECTS[q.subject as SubjectCode];
            const statusBadge =
              q.isCorrect === true ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t("Correct", "सही")}
                </span>
              ) : q.isCorrect === false ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold">
                  <XCircle className="w-3.5 h-3.5" />
                  {t("Incorrect", "गलत")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold">
                  <MinusCircle className="w-3.5 h-3.5" />
                  {t("Unattempted", "अनुत्तरित")}
                </span>
              );

            return (
              <div
                key={q.questionId}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#0B2545]">
                      Q{q.index + 1}
                    </span>
                    {subjMeta && (
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${subjMeta.accentBg} ${subjMeta.accentText} ${subjMeta.accentBorder}`}
                      >
                        {t(subjMeta.shortEn, subjMeta.shortHi)}
                      </span>
                    )}
                    <span className="text-xs text-slate-500">{q.topic}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">
                      {q.timeSpentSeconds}s
                    </span>
                    {statusBadge}
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 text-sm sm:text-base">
                    {lang === "hi" ? q.questionHi : q.questionEn}
                  </p>
                  {q.questionHi && q.questionEn !== q.questionHi && (
                    <p className="text-xs text-slate-500">
                      {lang === "hi" ? q.questionEn : q.questionHi}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[0, 1, 2, 3].map((optIdx) => {
                    const isRight = q.correctOption === optIdx;
                    const isPicked = q.selectedOption === optIdx;
                    const letter = String.fromCharCode(65 + optIdx);

                    let cls =
                      "border-slate-200 bg-slate-50/50 text-slate-700";
                    if (isRight) {
                      cls =
                        "border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold";
                    } else if (isPicked && !isRight) {
                      cls =
                        "border-rose-400 bg-rose-50 text-rose-900 font-semibold";
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`p-3 rounded-lg border text-xs sm:text-sm flex items-start gap-2.5 ${cls}`}
                      >
                        <span className="font-bold shrink-0">{letter}.</span>
                        <div className="flex-1">
                          <div>
                            {lang === "hi"
                              ? q.optionsHi[optIdx]
                              : q.optionsEn[optIdx]}
                          </div>
                          {isRight && (
                            <span className="text-[11px] text-emerald-700 font-semibold">
                              ✓ {t("Correct Answer", "सही उत्तर")}
                            </span>
                          )}
                          {isPicked && !isRight && (
                            <span className="text-[11px] text-rose-700 font-semibold">
                              ✗ {t("Your Answer", "आपका उत्तर")}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {(q.explanationEn || q.explanationHi || q.explanationImage) && (
                  <div className="p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-xs sm:text-sm text-slate-800 space-y-2">
                    <div className="font-bold text-sky-900">
                      {t("Explanation:", "व्याख्या:")}
                    </div>
                    {(q.explanationEn || q.explanationHi) && (
                      <p>{lang === "hi" ? q.explanationHi : q.explanationEn}</p>
                    )}
                    {q.explanationImage && (
                      <div className="pt-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={q.explanationImage}
                          alt={`Explanation diagram for Q${q.index + 1}`}
                          className="max-h-72 w-auto rounded-lg border border-sky-200 bg-white object-contain"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      </div>

  );
}

