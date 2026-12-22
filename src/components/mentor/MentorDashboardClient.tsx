"use client";

import React from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  ClipboardList,
  History,
  Lock,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import type { MentorPermissionFlags } from "@/lib/accounts";
import { formatDateIST } from "@/lib/i18n";

interface MentorDashboardProps {
  mentorName: string;
  permissions: MentorPermissionFlags;
  allowMentorExamCreation: boolean;
  requireOwnerApprovalToPublish: boolean;
  personalStats: {
    totalTests: number;
    averagePercentage: number;
    bestPercentage: number;
    overallAccuracy: number;
  };
  recentPersonalAttempts: Array<{
    id: string;
    titleEn: string;
    titleHi: string;
    score: number;
    maxScore: number;
    percentage: number;
    submittedAt: string | null;
  }>;
  publishedExamsCount: number;
}

export function MentorDashboardClient({
  mentorName,
  permissions,
  allowMentorExamCreation,
  requireOwnerApprovalToPublish,
  personalStats,
  recentPersonalAttempts,
  publishedExamsCount,
}: MentorDashboardProps) {
  const { t } = useLanguage();

  const permRows: Array<{
    key: string;
    en: string;
    hi: string;
    enabled: boolean;
  }> = [
    {
      key: "create",
      en: "Create Examinations",
      hi: "परीक्षा बनाना",
      enabled: permissions.canCreateExams && allowMentorExamCreation,
    },
    {
      key: "edit",
      en: "Edit Examinations",
      hi: "परीक्षा संपादन",
      enabled: permissions.canEditExams,
    },
    {
      key: "publish",
      en: "Publish Examinations",
      hi: "परीक्षा प्रकाशित करना",
      enabled: permissions.canPublishExams && !requireOwnerApprovalToPublish,
    },
    {
      key: "delete",
      en: "Delete Examinations",
      hi: "परीक्षा हटाना",
      enabled: permissions.canDeleteExams,
    },
    {
      key: "questions",
      en: "Manage Question Bank",
      hi: "प्रश्न बैंक प्रबंधन",
      enabled: permissions.canManageQuestions,
    },
    {
      key: "take",
      en: "Take Personal Examinations",
      hi: "स्वयं परीक्षा देना",
      enabled: permissions.canTakeExams,
    },
  ];

  const hasStudioAccess =
    permissions.canManageQuestions ||
    permissions.canCreateExams ||
    permissions.canEditExams ||
    permissions.canPublishExams ||
    permissions.canDeleteExams;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0B2545] via-[#102E57] to-[#164278] text-white p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-xs font-semibold text-sky-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t("Mentor Portal · Isolated Workspace", "मेंटोर पोर्टल · पृथक कार्यक्षेत्र")}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold">
              {t(`Welcome, ${mentorName}`, `स्वागत है, ${mentorName}`)}
            </h1>
            <p className="text-xs sm:text-sm text-sky-200">
              {t(
                "Manage authorized tests & questions and take personal examinations with separate Mentor history.",
                "अधिकृत परीक्षाएँ व प्रश्न प्रबंधित करें और अपने अलग इतिहास के साथ स्वयं परीक्षाएँ दें।"
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {permissions.canTakeExams && (
              <Link
                href="/tests"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs sm:text-sm font-semibold shadow"
              >
                <ClipboardList className="w-4 h-4" />
                <span>{t("Take Exam", "परीक्षा दें")}</span>
              </Link>
            )}
            {hasStudioAccess && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-semibold"
              >
                <Sparkles className="w-4 h-4" />
                <span>{t("Open Mentor Studio", "मेंटोर स्टूडियो खोलें")}</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Personal Stats (Mentor Only) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-medium">
            {t("Your Completed Tests", "आपकी पूर्ण परीक्षाएँ")}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {personalStats.totalTests}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-medium">
            {t("Personal Average", "आपका औसत प्रतिशत")}
          </div>
          <div className="text-2xl font-bold text-sky-700 mt-1">
            {personalStats.averagePercentage}%
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-medium">
            {t("Personal Best", "सर्वश्रेष्ठ स्कोर")}
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {personalStats.bestPercentage}%
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500 font-medium">
            {t("Published Exams", "प्रकाशित परीक्षाएँ")}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {publishedExamsCount}
          </div>
        </div>
      </div>

      {/* Assigned Owner Permissions & Recent Personal Attempts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-600" />
              <span>{t("Assigned Owner Permissions", "स्वामी द्वारा प्रदत्त अनुमतियाँ")}</span>
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            {t(
              "Controlled by Academy Owner and enforced on all server actions.",
              "अकादमी स्वामी द्वारा नियंत्रित और सर्वर पर सुरक्षित रूप से लागू।"
            )}
          </p>
          <div className="space-y-2 pt-1">
            {permRows.map((p) => (
              <div
                key={p.key}
                className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-100 bg-slate-50/60 text-xs"
              >
                <span className="font-medium text-slate-800">
                  {t(p.en, p.hi)}
                </span>
                {p.enabled ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    <CheckCircle2 className="w-3 h-3" />
                    {t("Allowed", "अनुमत")}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 font-semibold">
                    <Lock className="w-3 h-3" />
                    {t("Restricted", "प्रतिबंधित")}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sky-600" />
              <span>{t("Your Personal Exam History", "आपका व्यक्तिगत परीक्षा इतिहास")}</span>
            </h2>
            <Link
              href="/history"
              className="text-xs font-semibold text-sky-700 hover:underline inline-flex items-center gap-1"
            >
              <History className="w-3.5 h-3.5" />
              <span>{t("Full History", "पूरा इतिहास")}</span>
            </Link>
          </div>

          {recentPersonalAttempts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-2">
              <Award className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-600">
                {t(
                  "No personal Mentor exam attempts yet. Your attempts stay completely separate from Cadet's.",
                  "अभी तक आपका कोई परीक्षा प्रयास नहीं है। आपके प्रयास कैडेट के इतिहास से पूरी तरह अलग रहते हैं।"
                )}
              </p>
              {permissions.canTakeExams && (
                <Link
                  href="/tests"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold mt-2"
                >
                  {t("Browse Tests", "परीक्षाएँ देखें")}
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentPersonalAttempts.map((a) => (
                <Link
                  key={a.id}
                  href={`/results/${a.id}`}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-sky-300 transition"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 truncate">
                      {t(a.titleEn, a.titleHi)}
                    </div>
                    <div className="text-xs text-slate-500">
                      {formatDateIST(a.submittedAt, true)}
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <div className="text-sm font-bold text-sky-700">
                      {a.percentage}%
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {a.score}/{a.maxScore}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
