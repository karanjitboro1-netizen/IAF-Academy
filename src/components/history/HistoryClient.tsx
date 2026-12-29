"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Award, Calendar, ExternalLink, TrendingUp } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { EXAM_TYPES, type ExamTypeCode } from "@/lib/constants";
import { formatDateIST } from "@/lib/i18n";

interface HistoryRow {
  id: string;
  examId: string;
  titleEn: string;
  titleHi: string;
  type: string;
  submittedAt: string | null;
  timeSpentSeconds: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  score: number;
  maxScore: number;
  percentage: number;
}

interface HistoryClientProps {
  summary: {
    totalTests: number;
    averagePercentage: number;
    bestPercentage: number;
    overallAccuracy: number;
  };
  subjectMastery: Array<{
    subject: string;
    labelEn: string;
    labelHi: string;
    total: number;
    correct: number;
    accuracy: number;
  }>;
  history: HistoryRow[];
}

const HISTORY_PAGE_SIZE = 20;

export function HistoryClient({
  summary,
  subjectMastery,
  history,
}: HistoryClientProps) {
  const { t } = useLanguage();
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (typeFilter === "ALL") return history;
    return history.filter((h) => h.type === typeFilter);
  }, [history, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / HISTORY_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () =>
      filtered.slice(
        (currentPage - 1) * HISTORY_PAGE_SIZE,
        currentPage * HISTORY_PAGE_SIZE
      ),
    [filtered, currentPage]
  );

  // Chronological trend points for SVG chart (last 12 tests)
  const trendPoints = useMemo(() => {
    return [...history].slice(0, 12).reverse();
  }, [history]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {t("Test History & Performance Tracking", "परीक्षा इतिहास एवं प्रदर्शन विश्लेषण")}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {t(
            "Track marks, accuracy trends, subject-wise strengths, and review previous exams.",
            "अंक, प्रतिशत, विषय-वार मजबूती और पिछली सभी परीक्षाओं का विश्लेषण देखें।"
          )}
        </p>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-medium">
            {t("Total Tests Taken", "कुल परीक्षाएँ")}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {summary.totalTests}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-medium">
            {t("Average Percentage", "औसत प्रतिशत")}
          </div>
          <div className="text-2xl font-bold text-sky-700 mt-1">
            {summary.averagePercentage}%
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-medium">
            {t("Best Percentage", "सर्वश्रेष्ठ प्रतिशत")}
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {summary.bestPercentage}%
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-medium">
            {t("Overall Accuracy", "कुल सटीकता")}
          </div>
          <div className="text-2xl font-bold text-indigo-700 mt-1">
            {summary.overallAccuracy}%
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SVG Score Trend Chart */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sky-600" />
              <span>{t("Score Trend (Recent Tests)", "अंक प्रगति (हालिया परीक्षाएँ)")}</span>
            </h2>
          </div>

          {trendPoints.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-slate-400">
              {t(
                "Complete at least 1 test to visualize your score trend.",
                "प्रगति ग्राफ देखने के लिए कम से कम 1 परीक्षा पूर्ण करें।"
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="h-44 flex items-end gap-2 pt-4 pb-1 px-2 border-b border-l border-slate-200">
                {trendPoints.map((pt, i) => (
                  <Link
                    key={pt.id}
                    href={`/results/${pt.id}`}
                    title={`${t(pt.titleEn, pt.titleHi)}: ${pt.percentage}%`}
                    className="flex-1 flex flex-col items-center gap-1 group h-full justify-end"
                  >
                    <span className="text-[10px] font-bold text-slate-700 group-hover:text-sky-700">
                      {pt.percentage}%
                    </span>
                    <div
                      className="w-full max-w-[36px] rounded-t-md bg-gradient-to-t from-[#0B2545] to-sky-500 group-hover:from-sky-600 group-hover:to-sky-400 transition-all"
                      style={{ height: `${Math.max(8, pt.percentage)}%` }}
                    />
                    <span className="text-[10px] text-slate-400">
                      T{i + 1}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Subject Mastery */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            <span>{t("Subject-Wise Accuracy", "विषय-वार सटीकता")}</span>
          </h2>
          <div className="space-y-3">
            {subjectMastery.map((s) => (
              <div key={s.subject} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    {t(s.labelEn, s.labelHi)}
                  </span>
                  <span className="text-slate-500">
                    {s.correct}/{s.total} ·{" "}
                    <strong className="text-slate-900">{s.accuracy}%</strong>
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      s.accuracy >= 75
                        ? "bg-emerald-600"
                        : s.accuracy >= 50
                        ? "bg-sky-600"
                        : "bg-amber-500"
                    }`}
                    style={{ width: `${s.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-bold text-slate-900 text-base">
            {t("Previous Test Attempts", "पिछली परीक्षाओं का विवरण")}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "DAILY", "SUNDAY_MOCK", "SUBJECT"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setTypeFilter(k);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  typeFilter === k
                    ? "bg-[#0B2545] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {k === "ALL"
                  ? t("All", "सभी")
                  : t(EXAM_TYPES[k].labelEn, EXAM_TYPES[k].labelHi)}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            {t("No completed tests yet.", "अभी तक कोई परीक्षा पूर्ण नहीं हुई है।")}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">
                    {t("Examination", "परीक्षा")}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">
                    {t("Type", "प्रकार")}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">
                    {t("Score", "अंक")}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">%</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {t("C / W / S", "सही / गलत / छोड़े")}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">
                    {t("Date", "दिनांक")}
                  </th>
                  <th className="py-2.5 pl-3 font-semibold text-right">
                    {t("Analysis", "विश्लेषण")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedRows.map((row) => {
                  const typeMeta = EXAM_TYPES[row.type as ExamTypeCode];
                  return (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-semibold text-slate-900">
                        {t(row.titleEn, row.titleHi)}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {typeMeta
                          ? t(typeMeta.labelEn, typeMeta.labelHi)
                          : row.type}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {row.score} / {row.maxScore}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                            row.percentage >= 75
                              ? "bg-emerald-50 text-emerald-700"
                              : row.percentage >= 50
                              ? "bg-sky-50 text-sky-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {row.percentage}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                        <span className="text-emerald-700 font-semibold">
                          {row.correctCount}
                        </span>{" "}
                        /{" "}
                        <span className="text-rose-600 font-semibold">
                          {row.incorrectCount}
                        </span>{" "}
                        / {row.unattemptedCount}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDateIST(row.submittedAt)}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Link
                          href={`/results/${row.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold"
                        >
                          <span>{t("Review", "समीक्षा")}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > HISTORY_PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
            <span>
              {t(
                `Showing ${(currentPage - 1) * HISTORY_PAGE_SIZE + 1}–${Math.min(
                  currentPage * HISTORY_PAGE_SIZE,
                  filtered.length
                )} of ${filtered.length}`,
                `${filtered.length} में से ${
                  (currentPage - 1) * HISTORY_PAGE_SIZE + 1
                }–${Math.min(currentPage * HISTORY_PAGE_SIZE, filtered.length)} प्रदर्शित`
              )}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-slate-300 font-semibold disabled:opacity-40"
              >
                {t("Previous", "पिछला")}
              </button>
              <span>
                {t(
                  `Page ${currentPage} of ${totalPages}`,
                  `पृष्ठ ${currentPage} / ${totalPages}`
                )}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded-lg border border-slate-300 font-semibold disabled:opacity-40"
              >
                {t("Next", "अगला")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
