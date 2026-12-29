"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Crown,
  ExternalLink,
  History,
  KeyRound,
  Lock,
  PauseCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  Shield,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import type { MentorPermissionFlags } from "@/lib/accounts";
import { formatDateIST } from "@/lib/i18n";

export interface OwnerUserRow {
  id: string;
  username: string;
  role: string;
  displayName: string;
  isActive: boolean;
  isProtected: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  mentorPermission: MentorPermissionFlags | null;
}

export interface OwnerExamRow {
  id: string;
  titleEn: string;
  titleHi: string;
  type: string;
  examTrack: string;
  difficulty: string;
  durationMinutes: number;
  marksPerCorrect: number;
  negativeMarks: number;
  scheduledDate: string | null;
  isPublished: boolean;
  questionCount: number;
  attemptCount: number;
}

export interface OwnerAttemptRow {
  id: string;
  examId: string;
  examTitleEn: string;
  examTitleHi: string;
  examType: string;
  userId: string;
  accountRole: string;
  candidateName: string;
  status: string;
  isPaused: boolean;
  pauseCount: number;
  pausedAt: string | null;
  startedAt: string;
  submittedAt: string | null;
  timeSpentSeconds: number;
  remainingSeconds: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  score: number;
  maxScore: number;
  percentage: number;
}

export interface OwnerPauseEventRow {
  id: string;
  attemptId: string;
  userId: string;
  accountRole: string;
  candidateName: string;
  examTitleEn: string;
  examTitleHi: string;
  action: string;
  questionIndex: number;
  remainingSeconds: number;
  createdAt: string;
}

export interface RoleAnalyticsSummary {
  totalTests: number;
  averagePercentage: number;
  bestPercentage: number;
  overallAccuracy: number;
  inProgressCount: number;
  pausedCount: number;
  totalPauseEvents: number;
  subjectMastery: Array<{
    subject: string;
    labelEn: string;
    labelHi: string;
    total: number;
    correct: number;
    accuracy: number;
  }>;
}

export interface OwnerSecuritySetting {
  enforceContentProtection: boolean;
  allowPauseResume: boolean;
  maxLoginAttemptsPerMinute: number;
  sessionMaxAgeHours: number;
  allowMentorExamCreation: boolean;
  requireOwnerApprovalToPublish: boolean;
}

export interface OwnerPublicationRequestRow {
  id: string;
  packageId: string;
  sourceExamId: string;
  sourceOrigin: string;
  submittedBy: string;
  submittedRole: string;
  titleEn: string;
  titleHi: string;
  examType: string;
  examTrack: string;
  difficulty: string;
  durationMinutes: number;
  questionCount: number;
  checksum: string;
  status: string;
  publishedExamId: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  publishedAt: string | null;
  notifiedCount: number;
  errorMessage: string | null;
  retryCount: number;
  createdAt: string;
  previewQuestions?: Array<{
    subject: string;
    topic: string;
    questionEn: string;
    questionHi: string;
    explanationEn?: string;
    explanationImage?: string | null;
  }>;
}

type PreviewQuestionItem = NonNullable<
  OwnerPublicationRequestRow["previewQuestions"]
>[number];

const RESULTS_PER_PAGE = 20;
const PAUSE_PER_PAGE = 20;

interface OwnerDashboardProps {
  ownerName: string;
  initialUsers: OwnerUserRow[];
  initialSiteSetting: {
    cadetName: string;
    targetGoal: string;
    defaultLanguage: string;
    welcomeMessageEn: string;
    welcomeMessageHi: string;
  };
  initialSecuritySetting: OwnerSecuritySetting;
  initialExams: OwnerExamRow[];
  questionCounts: { total: number; bySubject: Record<string, number> };
  initialAttempts: OwnerAttemptRow[];
  initialPauseHistory: OwnerPauseEventRow[];
  initialPublicationRequests: OwnerPublicationRequestRow[];
  analytics: {
    overall: RoleAnalyticsSummary;
    cadet: RoleAnalyticsSummary;
    mentor: RoleAnalyticsSummary;
    owner: RoleAnalyticsSummary;
  };
}

const PERM_LABELS: Array<{
  key: keyof MentorPermissionFlags;
  en: string;
  hi: string;
}> = [
  { key: "canCreateExams", en: "Create Exams", hi: "परीक्षा बनाना" },
  { key: "canEditExams", en: "Edit Exams", hi: "परीक्षा संपादन" },
  { key: "canDeleteExams", en: "Delete Exams", hi: "परीक्षा हटाना" },
  { key: "canPublishExams", en: "Publish Exams", hi: "प्रकाशित करना" },
  { key: "canManageQuestions", en: "Manage Questions", hi: "प्रश्न प्रबंधन" },
  { key: "canTakeExams", en: "Take Exams", hi: "परीक्षा देना" },
  { key: "canViewCadetResults", en: "View Cadet Avg", hi: "कैडेट औसत देखें" },
  { key: "canViewAnalytics", en: "View Analytics", hi: "विश्लेषण देखें" },
];

export function OwnerDashboardClient({
  ownerName,
  initialUsers,
  initialSiteSetting,
  initialSecuritySetting,
  initialExams,
  questionCounts,
  initialAttempts,
  initialPauseHistory,
  initialPublicationRequests,
  analytics,
}: OwnerDashboardProps) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<
    "ANALYTICS" | "APPROVALS" | "ACCOUNTS" | "RESULTS" | "PAUSE" | "EXAMS" | "SETTINGS"
  >("ANALYTICS");

  const [users, setUsers] = useState<OwnerUserRow[]>(initialUsers);
  const [exams, setExams] = useState<OwnerExamRow[]>(initialExams);
  const [pubRequests, setPubRequests] = useState<OwnerPublicationRequestRow[]>(
    initialPublicationRequests
  );
  const [processingReqId, setProcessingReqId] = useState<string | null>(null);
  const [refreshingReqs, setRefreshingReqs] = useState(false);
  const [previewByReqId, setPreviewByReqId] = useState<
    Record<string, PreviewQuestionItem[]>
  >({});
  const [expandedPreviewIds, setExpandedPreviewIds] = useState<
    Record<string, boolean>
  >({});
  const [loadingPreviewReqId, setLoadingPreviewReqId] = useState<string | null>(
    null
  );
  const [resultsPage, setResultsPage] = useState(1);
  const [pausePage, setPausePage] = useState(1);
  const [siteForm, setSiteForm] = useState(initialSiteSetting);
  const [secForm, setSecForm] = useState<OwnerSecuritySetting>(
    initialSecuritySetting
  );
  const [roleFilter, setRoleFilter] = useState<"ALL" | "CADET" | "MENTOR" | "OWNER">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "COMPLETED" | "IN_PROGRESS" | "PAUSED">("ALL");

  const [newUser, setNewUser] = useState({
    role: "CADET" as "CADET" | "MENTOR",
    username: "",
    displayName: "",
    password: "",
  });
  const [editingPassUserId, setEditingPassUserId] = useState<string | null>(null);
  const [newPassValue, setNewPassValue] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function notify(msg: string, isErr = false) {
    if (isErr) {
      setError(msg);
      setMessage("");
    } else {
      setMessage(msg);
      setError("");
    }
  }

  const filteredAttempts = useMemo(() => {
    return initialAttempts.filter((a) => {
      if (roleFilter !== "ALL" && a.accountRole !== roleFilter) return false;
      if (statusFilter === "COMPLETED" && a.status !== "COMPLETED") return false;
      if (
        statusFilter === "IN_PROGRESS" &&
        (a.status !== "IN_PROGRESS" || a.isPaused)
      ) {
        return false;
      }
      if (
        statusFilter === "PAUSED" &&
        !(a.status === "IN_PROGRESS" && a.isPaused)
      ) {
        return false;
      }
      return true;
    });
  }, [initialAttempts, roleFilter, statusFilter]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/owner/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Failed to create account.", true);
      return;
    }
    setUsers((prev) => [...prev, data.user]);
    setNewUser({ role: "CADET", username: "", displayName: "", password: "" });
    notify("Account created successfully!");
  }

  async function handleToggleUserActive(user: OwnerUserRow) {
    const res = await fetch(`/api/owner/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !user.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Could not update account status.", true);
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
    notify(
      `${user.username} is now ${!user.isActive ? "active" : "disabled"}.`
    );
  }

  async function handleResetUserPassword(userId: string) {
    if (newPassValue.length < 8) {
      notify("Passcode must be at least 8 characters.", true);
      return;
    }
    const res = await fetch(`/api/owner/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassValue }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Failed to update passcode.", true);
      return;
    }
    setEditingPassUserId(null);
    setNewPassValue("");
    notify("Passcode updated securely.");
  }

  async function handleDeleteUser(user: OwnerUserRow) {
    const res = await fetch(`/api/owner/users/${user.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Cannot delete user.", true);
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== user.id));
    notify(`Removed account ${user.username}.`);
  }

  async function handleToggleMentorPermission(
    userId: string,
    key: keyof MentorPermissionFlags,
    nextVal: boolean
  ) {
    const res = await fetch("/api/owner/mentor-permissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, [key]: nextVal }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Failed to update permission.", true);
      return;
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, mentorPermission: data.permissions } : u
      )
    );
    notify("Mentor permission updated.");
  }

  async function handleToggleExamPublish(exam: OwnerExamRow) {
    const res = await fetch(`/api/admin/exams/${exam.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !exam.isPublished }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Failed to update exam.", true);
      return;
    }
    setExams((prev) =>
      prev.map((ex) =>
        ex.id === exam.id ? { ...ex, isPublished: !exam.isPublished } : ex
      )
    );
    notify(
      !exam.isPublished
        ? `"${exam.titleEn}" published.`
        : `"${exam.titleEn}" moved to Draft.`
    );
  }

  async function handleDeleteExam(id: string) {
    const res = await fetch(`/api/admin/exams/${id}`, { method: "DELETE" });
    if (res.ok) {
      setExams((prev) => prev.filter((ex) => ex.id !== id));
      notify("Examination deleted.");
    } else {
      notify("Failed to delete examination.", true);
    }
  }

  async function refreshPublicationQueue() {
    setRefreshingReqs(true);
    try {
      const res = await fetch("/api/owner/sync/packages", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && Array.isArray(data.requests)) {
        setPubRequests(data.requests);
      }
    } finally {
      setRefreshingReqs(false);
    }
  }

  async function handleTogglePackagePreview(reqId: string) {
    if (expandedPreviewIds[reqId]) {
      setExpandedPreviewIds((prev) => ({ ...prev, [reqId]: false }));
      return;
    }

    if (previewByReqId[reqId]) {
      setExpandedPreviewIds((prev) => ({ ...prev, [reqId]: true }));
      return;
    }

    setLoadingPreviewReqId(reqId);
    try {
      const res = await fetch(`/api/owner/sync/packages/${reqId}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Failed to load package preview.", true);
        return;
      }
      setPreviewByReqId((prev) => ({
        ...prev,
        [reqId]: Array.isArray(data.previewQuestions)
          ? data.previewQuestions
          : [],
      }));
      setExpandedPreviewIds((prev) => ({ ...prev, [reqId]: true }));
    } catch {
      notify("Network error while loading package preview.", true);
    } finally {
      setLoadingPreviewReqId(null);
    }
  }

  async function handleApprovePublish(reqId: string) {
    setProcessingReqId(reqId);
    setPubRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: "PUBLISHING", errorMessage: null } : r))
    );
    try {
      const res = await fetch(`/api/owner/sync/packages/${reqId}/approve`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error || "Publication failed. You can retry safely.", true);
        await refreshPublicationQueue();
        return;
      }
      notify(
        `Exam published & verified (${data.verifiedQuestionCount} Qs, Exam ID: ${data.publishedExamId}). Push alerts sent: ${data.notifiedCount ?? 0}.`
      );
      await refreshPublicationQueue();
    } catch {
      notify("Network error during publication approval.", true);
      await refreshPublicationQueue();
    } finally {
      setProcessingReqId(null);
    }
  }

  async function handleRollbackPackage(reqId: string) {
    setProcessingReqId(reqId);
    try {
      const res = await fetch(`/api/owner/sync/packages/${reqId}/rollback`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        notify(
          `Exam rolled back safely (unpublished). Preserved ${data.preservedAttemptCount} historical attempt(s).`
        );
        await refreshPublicationQueue();
      } else {
        notify(data.error || "Rollback failed.", true);
      }
    } finally {
      setProcessingReqId(null);
    }
  }

  async function handleRejectPackage(reqId: string) {
    setProcessingReqId(reqId);
    try {
      const res = await fetch(`/api/owner/sync/packages/${reqId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Rejected by Production Owner" }),
      });
      if (res.ok) {
        notify("Package rejected.");
        await refreshPublicationQueue();
      } else {
        notify("Failed to reject package.", true);
      }
    } finally {
      setProcessingReqId(null);
    }
  }

  async function handleSaveSiteSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(siteForm),
    });
    if (res.ok) {
      notify("Application settings saved!");
    } else {
      notify("Failed to update application settings.", true);
    }
  }

  async function handleSaveSecuritySettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/owner/security", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(secForm),
    });
    const data = await res.json();
    if (res.ok) {
      setSecForm(data.securitySetting);
      notify("Security policies updated!");
    } else {
      notify(data.error || "Failed to save security policies.", true);
    }
  }

  const pendingApprovalsCount = pubRequests.filter(
    (r) => r.status === "PENDING" || r.status === "FAILED"
  ).length;

  const tabs: Array<{
    id: typeof tab;
    en: string;
    hi: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "ANALYTICS", en: "Overview & Analytics", hi: "अवलोकन व विश्लेषण", icon: BarChart3 },
    {
      id: "APPROVALS",
      en: `Approvals & Sync${pendingApprovalsCount > 0 ? ` (${pendingApprovalsCount})` : ""}`,
      hi: `अनुमोदन व सिंक${pendingApprovalsCount > 0 ? ` (${pendingApprovalsCount})` : ""}`,
      icon: CheckCircle2,
    },
    { id: "ACCOUNTS", en: "Accounts & Mentor Perms", hi: "खाते व मेंटोर अनुमतियाँ", icon: Users },
    { id: "RESULTS", en: "Results & All Attempts", hi: "सभी परिणाम व इतिहास", icon: History },
    { id: "PAUSE", en: "Pause / Resume Logs", hi: "पॉज़ व रिज्यूम इतिहास", icon: PauseCircle },
    { id: "EXAMS", en: "Exams & Questions", hi: "परीक्षा व प्रश्न", icon: BookOpen },
    { id: "SETTINGS", en: "App & Security Settings", hi: "ऐप व सुरक्षा सेटिंग्स", icon: Settings },
  ];

  return (
    <div className="space-y-6">
      {/* Owner Header Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#061830] via-[#0B2545] to-[#133B6E] text-white p-6 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-semibold">
              <Crown className="w-3.5 h-3.5" />
              <span>{t("Academy Owner Control Center", "अकादमी स्वामी नियंत्रण कंसोल")}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold">
              {t(`Welcome, ${ownerName}`, `स्वागत है, ${ownerName}`)}
            </h1>
            <p className="text-xs sm:text-sm text-sky-200">
              {t(
                "Full administrative control over Cadet & Mentor accounts, permissions, exams, results, pause logs, and security.",
                "कैडेट व मेंटोर खातों, अनुमतियों, परीक्षाओं, परिणामों, पॉज़ लॉग और सुरक्षा पर पूर्ण नियंत्रण।"
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs sm:text-sm font-semibold shadow"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{t("Open Question & Exam Studio", "प्रश्न व परीक्षा स्टूडियो")}</span>
            </Link>
            <Link
              href="/tests"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold"
            >
              <ClipboardList className="w-4 h-4" />
              <span>{t("Take Exam", "परीक्षा दें")}</span>
            </Link>
          </div>
        </div>
      </section>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Owner Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border border-slate-200">
        {tabs.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                tab === item.id
                  ? "bg-[#0B2545] text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t(item.en, item.hi)}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ANALYTICS */}
      {tab === "ANALYTICS" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Cadet Completed Tests</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {analytics.cadet.totalTests}
              </div>
              <div className="text-[11px] text-sky-700 mt-0.5">
                Avg {analytics.cadet.averagePercentage}% · Best {analytics.cadet.bestPercentage}%
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Mentor Completed Tests</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {analytics.mentor.totalTests}
              </div>
              <div className="text-[11px] text-indigo-700 mt-0.5">
                Avg {analytics.mentor.averagePercentage}% · Best {analytics.mentor.bestPercentage}%
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Question Bank & Exams</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {questionCounts.total} Qs · {exams.length} Exams
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5">
                {exams.filter((e) => e.isPublished).length} Published
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Active / Paused / Pauses</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {analytics.overall.inProgressCount} / {analytics.overall.pausedCount} /{" "}
                {initialPauseHistory.length}
              </div>
              <div className="text-[11px] text-amber-700 mt-0.5">
                In-Progress · Paused · Events
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cadet Subject Mastery */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
                <Award className="w-4 h-4 text-sky-600" />
                <span>Cadet Subject Mastery</span>
              </h2>
              <div className="space-y-2.5">
                {analytics.cadet.subjectMastery.map((s) => (
                  <div key={s.subject} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700">{s.labelEn}</span>
                      <span className="font-semibold text-slate-900">
                        {s.accuracy}% ({s.correct}/{s.total})
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-600 rounded-full"
                        style={{ width: `${s.accuracy}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mentor Subject Mastery */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
                <Shield className="w-4 h-4 text-indigo-600" />
                <span>Mentor Subject Mastery (Isolated)</span>
              </h2>
              <div className="space-y-2.5">
                {analytics.mentor.subjectMastery.map((s) => (
                  <div key={s.subject} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700">{s.labelEn}</span>
                      <span className="font-semibold text-slate-900">
                        {s.accuracy}% ({s.correct}/{s.total})
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${s.accuracy}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ACCOUNTS & MENTOR PERMISSIONS */}
      {tab === "ACCOUNTS" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateUser}
            className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit"
          >
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-sky-600" />
              <span>Create Cadet or Mentor Account</span>
            </h2>
            <p className="text-[11px] text-slate-500">
              Existing primary Cadet and Mentor accounts are protected and cannot be duplicated or deleted.
            </p>
            <select
              value={newUser.role}
              onChange={(e) =>
                setNewUser({
                  ...newUser,
                  role: e.target.value as "CADET" | "MENTOR",
                })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            >
              <option value="CADET">CADET</option>
              <option value="MENTOR">MENTOR</option>
            </select>
            <input
              required
              placeholder="Login ID (e.g. cadet2)"
              value={newUser.username}
              onChange={(e) =>
                setNewUser({ ...newUser, username: e.target.value })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="Display Name"
              value={newUser.displayName}
              onChange={(e) =>
                setNewUser({ ...newUser, displayName: e.target.value })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <input
              required
              type="password"
              minLength={8}
              placeholder="Initial Passcode (min 8 chars)"
              value={newUser.password}
              onChange={(e) =>
                setNewUser({ ...newUser, password: e.target.value })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Create Account</span>
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            {users.map((u) => (
              <div
                key={u.id}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          u.role === "OWNER"
                            ? "bg-amber-100 text-amber-800"
                            : u.role === "MENTOR"
                            ? "bg-indigo-100 text-indigo-800"
                            : "bg-sky-100 text-sky-800"
                        }`}
                      >
                        {u.role}
                      </span>
                      <span className="font-bold text-slate-900 text-sm">
                        {u.displayName}
                      </span>
                      <span className="text-xs text-slate-500">(@{u.username})</span>
                      {u.isProtected && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                          Protected
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      ID: {u.id} · Last Login:{" "}
                      {u.lastLoginAt ? formatDateIST(u.lastLoginAt, true) : "Never"}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {u.role !== "OWNER" && (
                      <button
                        type="button"
                        onClick={() => handleToggleUserActive(u)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                          u.isActive
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {u.isActive ? "Active" : "Disabled"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPassUserId(
                          editingPassUserId === u.id ? null : u.id
                        );
                        setNewPassValue("");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Set Passcode</span>
                    </button>
                    {!u.isProtected && u.role !== "OWNER" && (
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(u)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                        title="Delete Account"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {editingPassUserId === u.id && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    <input
                      type="password"
                      minLength={8}
                      value={newPassValue}
                      onChange={(e) => setNewPassValue(e.target.value)}
                      placeholder="New strong passcode (min 8 chars)"
                      className="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleResetUserPassword(u.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
                    >
                      Save Passcode
                    </button>
                  </div>
                )}

                {u.role === "MENTOR" && u.mentorPermission && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-semibold text-slate-700">
                      Mentor Permissions (Server-Enforced)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PERM_LABELS.map((perm) => {
                        const checked = Boolean(u.mentorPermission?.[perm.key]);
                        return (
                          <label
                            key={perm.key}
                            className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs cursor-pointer transition ${
                              checked
                                ? "bg-sky-50 border-sky-200 text-sky-900 font-medium"
                                : "bg-slate-50 border-slate-200 text-slate-600"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                handleToggleMentorPermission(
                                  u.id,
                                  perm.key,
                                  e.target.checked
                                )
                              }
                            />
                            <span>{perm.en}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: RESULTS & ALL ATTEMPTS */}
      {tab === "RESULTS" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-slate-900">
              Complete Examination Attempts ({filteredAttempts.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(
                    e.target.value as "ALL" | "CADET" | "MENTOR" | "OWNER"
                  );
                  setResultsPage(1);
                }}
                className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold"
              >
                <option value="ALL">All Roles</option>
                <option value="CADET">Cadet Only</option>
                <option value="MENTOR">Mentor Only</option>
                <option value="OWNER">Owner Only</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(
                    e.target.value as
                      | "ALL"
                      | "COMPLETED"
                      | "IN_PROGRESS"
                      | "PAUSED"
                  );
                  setResultsPage(1);
                }}
                className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold"
              >
                <option value="ALL">All Statuses</option>
                <option value="COMPLETED">Completed</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="PAUSED">Paused</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">User / Role</th>
                  <th className="py-2 pr-3">Examination</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Score</th>
                  <th className="py-2 pr-3">Pauses</th>
                  <th className="py-2 pr-3">Started</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAttempts
                  .slice(
                    (resultsPage - 1) * RESULTS_PER_PAGE,
                    resultsPage * RESULTS_PER_PAGE
                  )
                  .map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-slate-900">
                        {a.candidateName}
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                        {a.accountRole}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-800">
                      {a.examTitleEn}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          a.status === "COMPLETED"
                            ? "bg-emerald-50 text-emerald-700"
                            : a.isPaused
                            ? "bg-amber-50 text-amber-800"
                            : "bg-sky-50 text-sky-700"
                        }`}
                      >
                        {a.isPaused ? "PAUSED" : a.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-slate-900">
                      {a.status === "COMPLETED"
                        ? `${a.percentage}% (${a.score}/${a.maxScore})`
                        : "—"}
                    </td>
                    <td className="py-2.5 pr-3">{a.pauseCount}</td>
                    <td className="py-2.5 pr-3 text-slate-500">
                      {formatDateIST(a.startedAt, true)}
                    </td>
                    <td className="py-2.5 text-right">
                      {a.status === "COMPLETED" && (
                        <Link
                          href={`/results/${a.id}`}
                          className="inline-flex items-center gap-1 text-sky-700 font-semibold hover:underline"
                        >
                          <span>Result</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredAttempts.length > RESULTS_PER_PAGE && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
              <span>
                Showing {(resultsPage - 1) * RESULTS_PER_PAGE + 1}–
                {Math.min(resultsPage * RESULTS_PER_PAGE, filteredAttempts.length)} of{" "}
                {filteredAttempts.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={resultsPage <= 1}
                  onClick={() => setResultsPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded-lg border border-slate-300 font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <span>
                  Page {resultsPage} of{" "}
                  {Math.ceil(filteredAttempts.length / RESULTS_PER_PAGE)}
                </span>
                <button
                  type="button"
                  disabled={
                    resultsPage >=
                    Math.ceil(filteredAttempts.length / RESULTS_PER_PAGE)
                  }
                  onClick={() =>
                    setResultsPage((p) =>
                      Math.min(
                        Math.ceil(filteredAttempts.length / RESULTS_PER_PAGE),
                        p + 1
                      )
                    )
                  }
                  className="px-3 py-1 rounded-lg border border-slate-300 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PAUSE & RESUME HISTORY */}
      {tab === "PAUSE" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-600" />
            <span>Pause & Resume Audit History ({initialPauseHistory.length})</span>
          </h2>
          {initialPauseHistory.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-xl">
              No pause or resume events recorded yet. Events appear automatically whenever Cadet or Mentor pauses and resumes an active CBT exam.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Timestamp</th>
                    <th className="py-2 pr-3">User / Role</th>
                    <th className="py-2 pr-3">Action</th>
                    <th className="py-2 pr-3">Examination</th>
                    <th className="py-2 pr-3">Question #</th>
                    <th className="py-2">Remaining Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {initialPauseHistory
                    .slice(
                      (pausePage - 1) * PAUSE_PER_PAGE,
                      pausePage * PAUSE_PER_PAGE
                    )
                    .map((ev) => (
                    <tr key={ev.id}>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {formatDateIST(ev.createdAt, true)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="font-semibold text-slate-900">
                          {ev.candidateName}
                        </span>{" "}
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 font-bold">
                          {ev.accountRole}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ev.action === "PAUSE"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {ev.action}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">{ev.examTitleEn}</td>
                      <td className="py-2.5 pr-3">Q{ev.questionIndex + 1}</td>
                      <td className="py-2.5 font-mono">
                        {Math.floor(ev.remainingSeconds / 60)}m{" "}
                        {ev.remainingSeconds % 60}s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {initialPauseHistory.length > PAUSE_PER_PAGE && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
              <span>
                Showing {(pausePage - 1) * PAUSE_PER_PAGE + 1}–
                {Math.min(pausePage * PAUSE_PER_PAGE, initialPauseHistory.length)} of{" "}
                {initialPauseHistory.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pausePage <= 1}
                  onClick={() => setPausePage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded-lg border border-slate-300 font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <span>
                  Page {pausePage} of{" "}
                  {Math.ceil(initialPauseHistory.length / PAUSE_PER_PAGE)}
                </span>
                <button
                  type="button"
                  disabled={
                    pausePage >=
                    Math.ceil(initialPauseHistory.length / PAUSE_PER_PAGE)
                  }
                  onClick={() =>
                    setPausePage((p) =>
                      Math.min(
                        Math.ceil(initialPauseHistory.length / PAUSE_PER_PAGE),
                        p + 1
                      )
                    )
                  }
                  className="px-3 py-1 rounded-lg border border-slate-300 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: EXAMS & QUESTION BANK PUBLISHING */}
      {tab === "EXAMS" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">
                Examination Publishing & Bank Overview ({exams.length} Exams ·{" "}
                {questionCounts.total} Questions)
              </h2>
              <p className="text-xs text-slate-500">
                Publish/unpublish exams inline or open the full Question & Exam Studio for bilingual editing and bulk import.
              </p>
            </div>
            <Link
              href="/admin"
              className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
            >
              Open Full Studio (/admin)
            </Link>
          </div>

          <div className="space-y-2.5">
            {exams.map((ex) => (
              <div
                key={ex.id}
                className="p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-sm text-slate-900">
                    {ex.titleEn}
                  </div>
                  <div className="text-xs text-slate-500">
                    {ex.type} · {ex.questionCount} Qs · {ex.durationMinutes} min ·{" "}
                    {ex.attemptCount} attempts
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleExamPublish(ex)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      ex.isPublished
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {ex.isPublished ? "Published" : "Draft"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteExam(ex.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    title="Delete Exam"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: OWNER EXAM APPROVALS & SYNC */}
      {tab === "APPROVALS" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">
                Production Exam Approvals & Sync Queue ({pubRequests.length})
              </h2>
              <p className="text-xs text-slate-500">
                Incoming Localhost exam packages remain PENDING until explicitly approved by the Production Owner. Approval commits atomically, verifies the database row, refreshes PWAs, and notifies Cadet & Mentor.
              </p>
            </div>
            <button
              type="button"
              disabled={refreshingReqs}
              onClick={refreshPublicationQueue}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshingReqs ? "animate-spin" : ""}`}
              />
              <span>Refresh Queue</span>
            </button>
          </div>

          {pubRequests.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-xl">
              No synchronized exam packages awaiting approval yet.
            </div>
          ) : (
            <div className="space-y-3">
              {pubRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-xl border border-slate-200 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            req.status === "PUBLISHED"
                              ? "bg-emerald-100 text-emerald-800"
                              : req.status === "FAILED" || req.status === "REJECTED"
                              ? "bg-rose-100 text-rose-800"
                              : req.status === "PUBLISHING" || req.status === "APPROVED"
                              ? "bg-sky-100 text-sky-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {req.status}
                        </span>
                        <span className="font-bold text-slate-900 text-sm">
                          {req.titleEn}
                        </span>
                        <span className="text-xs text-slate-500">
                          ({req.questionCount} Qs · {req.durationMinutes} min)
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Submitted by @{req.submittedBy} ({req.submittedRole}) from{" "}
                        {req.sourceOrigin} · {formatDateIST(req.createdAt, true)} ·
                        Checksum: {req.checksum.slice(0, 12)}...
                      </div>
                      {req.publishedExamId && (
                        <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                          Published Exam ID: {req.publishedExamId} · Notifications Dispatched:{" "}
                          {req.notifiedCount}
                        </div>
                      )}
                      {req.errorMessage && (
                        <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded px-2.5 py-1.5 mt-2">
                          Error: {req.errorMessage}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={loadingPreviewReqId === req.id}
                        onClick={() => handleTogglePackagePreview(req.id)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold disabled:opacity-60"
                      >
                        <span>
                          {loadingPreviewReqId === req.id
                            ? "Loading Preview..."
                            : expandedPreviewIds[req.id]
                            ? "Hide Preview"
                            : "Preview Questions"}
                        </span>
                      </button>
                      {(req.status === "PENDING" || req.status === "FAILED") && (
                        <button
                          type="button"
                          disabled={processingReqId === req.id}
                          onClick={() => handleApprovePublish(req.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {processingReqId === req.id
                              ? "Publishing..."
                              : req.status === "FAILED"
                              ? "Retry Publication"
                              : "Approve & Publish"}
                          </span>
                        </button>
                      )}
                      {req.status === "PENDING" && (
                        <button
                          type="button"
                          disabled={processingReqId === req.id}
                          onClick={() => handleRejectPackage(req.id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold disabled:opacity-60"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      )}
                      {req.status === "PUBLISHED" && (
                        <button
                          type="button"
                          disabled={processingReqId === req.id}
                          onClick={() => handleRollbackPackage(req.id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-semibold disabled:opacity-60"
                          title="Safely unpublish exam without deleting historical student attempts"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Safe Rollback</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {expandedPreviewIds[req.id] && (() => {
                    const previewList =
                      previewByReqId[req.id] ?? req.previewQuestions ?? [];
                    if (previewList.length === 0) {
                      return (
                        <div className="bg-slate-50 rounded-lg p-3 border border-slate-100 text-xs text-slate-500">
                          No preview questions available in this package.
                        </div>
                      );
                    }
                    return (
                      <div className="bg-slate-50 rounded-lg p-3 border border-slate-100 space-y-1.5">
                        <div className="text-[11px] font-semibold text-slate-600">
                          Questions Preview ({previewList.length} of {req.questionCount}):
                        </div>
                        {previewList.map((pq, i) => (
                          <div key={i} className="text-xs text-slate-700 space-y-2 border-b border-slate-200 pb-3 last:border-0">
                            <div className="font-semibold text-slate-800">
                              {i + 1}. [{pq.subject}] {pq.topic}
                            </div>

                            <div>
                              <div className="font-semibold text-slate-500">Question (English)</div>
                              <div className="whitespace-pre-wrap">{pq.questionEn}</div>
                            </div>

                            {pq.questionHi && (
                              <div>
                                <div className="font-semibold text-slate-500">प्रश्न (हिंदी)</div>
                                <div className="whitespace-pre-wrap">{pq.questionHi}</div>
                              </div>
                            )}

                            {pq.explanationEn && (
                              <div>
                                <div className="font-semibold text-emerald-700">Explanation</div>
                                <div className="whitespace-pre-wrap">{pq.explanationEn}</div>
                              </div>
                            )}

                            {pq.explanationImage && (
                              <div className="pl-2">
                                <div className="font-semibold text-slate-500 mb-1">Explanation Image</div>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={pq.explanationImage}
                                  alt={`Explanation diagram ${i + 1}`}
                                  className="max-h-48 max-w-full rounded border border-slate-200 bg-white object-contain"
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: APP & SECURITY SETTINGS */}
      {tab === "SETTINGS" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveSiteSettings}
            className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
          >
            <h2 className="font-bold text-slate-900 text-base">
              Application Settings
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Primary Cadet Display Name
              </label>
              <input
                type="text"
                required
                value={siteForm.cadetName}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, cadetName: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Target Goal Label
              </label>
              <input
                type="text"
                required
                value={siteForm.targetGoal}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, targetGoal: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                English Welcome Message
              </label>
              <textarea
                rows={3}
                value={siteForm.welcomeMessageEn}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, welcomeMessageEn: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Hindi Welcome Message
              </label>
              <textarea
                rows={3}
                value={siteForm.welcomeMessageHi}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, welcomeMessageHi: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Default Exam Language
              </label>
              <select
                value={siteForm.defaultLanguage}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, defaultLanguage: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-xs sm:text-sm font-semibold"
            >
              Save Application Settings
            </button>
          </form>

          <form
            onSubmit={handleSaveSecuritySettings}
            className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
          >
            <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Lock className="w-4 h-4 text-rose-600" />
              <span>Security & Policy Controls</span>
            </h2>

            <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 text-xs">
              <span className="font-medium text-slate-800">
                Enforce Content & Screenshot Deterrence
              </span>
              <input
                type="checkbox"
                checked={secForm.enforceContentProtection}
                onChange={(e) =>
                  setSecForm({
                    ...secForm,
                    enforceContentProtection: e.target.checked,
                  })
                }
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 text-xs">
              <span className="font-medium text-slate-800">
                Allow Exam Pause & Resume
              </span>
              <input
                type="checkbox"
                checked={secForm.allowPauseResume}
                onChange={(e) =>
                  setSecForm({
                    ...secForm,
                    allowPauseResume: e.target.checked,
                  })
                }
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 text-xs">
              <span className="font-medium text-slate-800">
                Allow Mentor Exam Creation (Global Toggle)
              </span>
              <input
                type="checkbox"
                checked={secForm.allowMentorExamCreation}
                onChange={(e) =>
                  setSecForm({
                    ...secForm,
                    allowMentorExamCreation: e.target.checked,
                  })
                }
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 text-xs">
              <span className="font-medium text-slate-800">
                Require Owner Approval to Publish Mentor Exams
              </span>
              <input
                type="checkbox"
                checked={secForm.requireOwnerApprovalToPublish}
                onChange={(e) =>
                  setSecForm({
                    ...secForm,
                    requireOwnerApprovalToPublish: e.target.checked,
                  })
                }
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Max Login Attempts / Min
                </label>
                <input
                  type="number"
                  min={3}
                  max={60}
                  value={secForm.maxLoginAttemptsPerMinute}
                  onChange={(e) =>
                    setSecForm({
                      ...secForm,
                      maxLoginAttemptsPerMinute: Number(e.target.value),
                    })
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Session Lifetime (Hours)
                </label>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={secForm.sessionMaxAgeHours}
                  onChange={(e) =>
                    setSecForm({
                      ...secForm,
                      sessionMaxAgeHours: Number(e.target.value),
                    })
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-xs sm:text-sm font-semibold"
            >
              Save Security Policies
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
