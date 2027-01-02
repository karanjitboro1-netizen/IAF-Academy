"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookPlus,
  Calendar,
  CheckCircle2,
  CloudUpload,
  Eye,
  FileJson,
  Image as ImageIcon,
  Pencil,
  Plus,
  RefreshCw,
  Flag,
  Settings,
  ShieldCheck,
  Target,
  Trash2,
  X,
} from "lucide-react";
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
import {
  AIRCRAFT_FORM_SECTIONS,
  buildDbFieldsFromAircraftForm,
  buildDbFieldsFromMissileForm,
  createInitialAircraftForm,
  createInitialMissileForm,
  IAF_KNOWLEDGE_CATEGORY_OPTIONS,
  isMissileCategory,
  MISSILE_FORM_SECTIONS,
  missileFormFromDbItem,
  syncCoreFieldsToAircraftForm,
  syncCoreFieldsToMissileForm,
  validateAircraftClientForm,
  validateMissileClientForm,
  aircraftFormFromDbItem,
  type AircraftFormState,
  type IafKnowledgeCategory,
  type MissileFormState,
} from "@/lib/iaf-knowledge-form";


type OperationEditorField = {
  key: string;
  label: string;
  placeholder?: string;
  multiline?: boolean;
};

function OperationJsonArrayEditor({
  title,
  value,
  onChange,
  fields,
}: {
  title: string;
  value: string;
  onChange: (value: string) => void;
  fields: OperationEditorField[];
}) {
  let items: Record<string, unknown>[] = [];
  let invalidJson = false;

  try {
    const parsed = JSON.parse(value || "[]");
    if (!Array.isArray(parsed)) throw new Error("Expected array");

    items = parsed.map((item) =>
      item && typeof item === "object" && !Array.isArray(item)
        ? item as Record<string, unknown>
        : { value: String(item ?? "") }
    );
  } catch {
    invalidJson = true;
  }

  function updateItem(index: number, key: string, nextValue: string) {
    const next = [...items];
    next[index] = { ...next[index], [key]: nextValue };
    onChange(JSON.stringify(next));
  }

  function addItem() {
    const next = [...items];
    next.push(Object.fromEntries(fields.map((field) => [field.key, ""])));
    onChange(JSON.stringify(next));
  }

  function removeItem(index: number) {
    onChange(JSON.stringify(items.filter((_, i) => i !== index)));
  }

  return (
    <section className="rounded-xl border border-slate-200 p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-semibold text-[#0B2545]">{title}</h4>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1 rounded-lg bg-[#0B2545] px-3 py-2 text-sm font-medium text-white"
        >
          <Plus size={16} /> Add Item
        </button>
      </div>

      {invalidJson ? (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          This section contains invalid JSON. Please correct the stored data before editing.
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-500">No items added yet.</p>
      ) : (
        items.map((item, index) => (
          <div key={index} className="rounded-lg bg-slate-50 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">
                Item {index + 1}
              </span>
              <button
                type="button"
                onClick={() => removeItem(index)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-red-600 hover:bg-red-50"
              >
                <Trash2 size={15} /> Remove
              </button>
            </div>

            {fields.map((field) => (
              <label key={field.key} className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">
                  {field.label}
                </span>
                {field.multiline ? (
                  <textarea
                    rows={3}
                    value={String(item[field.key] ?? "")}
                    placeholder={field.placeholder}
                    onChange={(e) => updateItem(index, field.key, e.target.value)}
                    className="w-full rounded-lg border bg-white p-2"
                  />
                ) : (
                  <input
                    type="text"
                    value={String(item[field.key] ?? "")}
                    placeholder={field.placeholder}
                    onChange={(e) => updateItem(index, field.key, e.target.value)}
                    className="w-full rounded-lg border bg-white p-2"
                  />
                )}
              </label>
            ))}
          </div>
        ))
      )}
    </section>
  );
}

interface AdminQuestion {
  id: string;
  subject: string;
  topic: string;
  difficulty: string;
  examTrack: string;
  questionEn: string;
  questionHi: string;
  optionsEn: string[];
  optionsHi: string[];
  correctOption: number;
  explanationEn?: string;
  explanationHi?: string;
  explanationImage?: string | null;
}

interface AdminExam {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn?: string;
  descriptionHi?: string;
  type: string;
  subjectFilter?: string | null;
  examTrack: string;
  difficulty: string;
  durationMinutes: number;
  marksPerCorrect: number;
  negativeMarks: number;
  scheduledDate: string | null;
  isPublished: boolean;
  questionCount: number;
  attemptCount: number;
  questionIds?: string[];
}

interface ExamPreviewState {
  exam: AdminExam;
  questions: Array<{
    index: number;
    questionId: string;
    subject: string;
    topic: string;
    questionEn: string;
    questionHi: string;
    optionsEn: string[];
    optionsHi: string[];
    correctOption: number;
    explanationEn: string;
    explanationHi: string;
    explanationImage?: string | null;
  }>;
  validation: {
    valid: boolean;
    errors: string[];
    warnings: string[];
    summary: {
      questionCount: number;
      subjects: string[];
      withHindiCount: number;
      withExplanationImageCount: number;
    };
  };
}

import type { MentorPermissionFlags } from "@/lib/accounts";

export interface SyncRequestRow {
  id: string;
  packageId: string;
  sourceExamId: string;
  titleEn: string;
  titleHi: string;
  questionCount: number;
  status: string;
  publishedExamId: string | null;
  approvedBy: string | null;
  publishedAt: string | null;
  approvedAt?: string | null;
  notifiedCount: number;
  errorMessage: string | null;
  retryCount: number;
  createdAt: string;
}

interface AdminIafKnowledgeItem {
  id: string;
  category: string;
  nameEn: string;
  nameHi: string;
  roleEn: string;
  roleHi: string;
  origin: string;
  factEn: string;
  factHi: string;

  officialNameEn: string;
  officialNameHi: string;
  manufacturerEn: string;
  manufacturerHi: string;
  firstFlight: string;
  iafInduction: string;
  aircraftGeneration: string;
  natoReportingName: string;

  length: string;
  wingspan: string;
  height: string;
  emptyWeight: string;
  maximumTakeoffWeight: string;
  crewCapacity: string;

  engineName: string;
  engineManufacturer: string;
  numberOfEngines: string;
  maximumSpeed: string;
  range: string;
  serviceCeiling: string;

  radarNameType: string;
  navigationSystem: string;
  cockpitTechnology: string;
  flightControlSystem: string;
  specialTechnologiesEn: string;
  specialTechnologiesHi: string;

  developmentHistoryEn: string;
  developmentHistoryHi: string;
  firstFlightDetailsEn: string;
  firstFlightDetailsHi: string;
  developmentCountry: string;
  indianServiceHistoryEn: string;
  indianServiceHistoryHi: string;
  manufacturingInIndiaEn: string;
  manufacturingInIndiaHi: string;

  iafRoleEn: string;
  iafRoleHi: string;
  iafIntroductionYear: string;
  indianManufacturerEn: string;
  indianManufacturerHi: string;
  indigenousComponentsEn: string;
  indigenousComponentsHi: string;
  importantFactsEn: string;
  importantFactsHi: string;

  armamentOverviewEn: string;
  armamentOverviewHi: string;

  imageUrl: string | null;
  photos: { id: string; imageUrl: string; sortOrder: number }[];
}

interface AdminIafOverviewItem {
  id: string;
  key: string;
  titleEn: string;
  titleHi: string;
  contentEn: string;
  contentHi: string;
  sanskritText: string;
  sortOrder: number;
  isActive: boolean;
}

interface AdminIafCommand {
  id: string;
  key: string;
  nameEn: string;
  nameHi: string;
  hqEn: string;
  hqHi: string;
  typeEn: string;
  typeHi: string;
  sortOrder: number;
  isActive: boolean;
}
interface AdminIafRank {
  id: string;
  key: string;
  rankEn: string;
  rankHi: string;
  category: string;
  equivalentEn: string;
  sortOrder: number;
  isActive: boolean;
}

interface AdminIafOperation {
  id: string;
  key: string;
  category: string;
  year: string;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
  operationCategory: string;
  backgroundEn: string;
  backgroundHi: string;
  objectiveEn: string;
  objectiveHi: string;
  roleEn: string;
  roleHi: string;
  significanceEn: string;
  significanceHi: string;
  factsJson: string;
  datesJson: string;
  heroesJson: string;
  relatedOperationsJson: string;
  coverImageUrl: string | null;
  galleryJson: string;
  sourcesJson: string;
  status: string;
  isFeatured: boolean;
  sortOrder: number;
  isActive: boolean;
}

interface AdminIafRoadmapItem {
  id: string;
  key: string;
  stageEn: string;
  stageHi: string;
  descEn: string;
  descHi: string;
  eligibility: string;
  ageCriteria: string;
  educationQualification: string;
  selectionProcess: string;
  preparationGuidance: string;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

interface ContentSyncQueueRow {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actorUsername: string;
  actorRole: string;
  title: string;
  status: "PENDING" | "SYNCING" | "SYNCED" | "FAILED" | string;
  retryCount: number;
  lastError: string | null;
  syncedAt: string | null;
  updatedAt: string;
}

interface ContentSyncStatusState {
  isProductionRuntime: boolean;
  productionUrl: string;
  summary: {
    pending: number;
    syncing: number;
    synced: number;
    failed: number;
    lastSyncedAt: string | null;
    lastSyncedTitle: string | null;
    lastSyncedModule: string | null;
  };
  items: ContentSyncQueueRow[];
}

interface AdminProps {
  userRole: "OWNER" | "MENTOR";
  isProductionRuntime: boolean;
  permissions: MentorPermissionFlags;
  allowMentorExamCreation: boolean;
  requireOwnerApprovalToPublish: boolean;
  initialSyncRequests: SyncRequestRow[];
  initialSetting: {
    cadetName: string;
    targetGoal: string;
    defaultLanguage: string;
  };
  initialQuestions: AdminQuestion[];
  initialExams: AdminExam[];
  initialIafKnowledgeItems: AdminIafKnowledgeItem[];
  initialIafOverviewItems: AdminIafOverviewItem[];
  initialIafCommands: AdminIafCommand[];
  initialIafOperations: AdminIafOperation[];
  initialIafRanks: AdminIafRank[];
  initialIafRoadmapItems: AdminIafRoadmapItem[];
  initialQuestionCount?: number;
  initialExamCount?: number;
  cadetStats: {
    totalAttempts: number;
    avgPercentage: number;
  } | null;
}

const SAMPLE_BULK_JSON = JSON.stringify(
  [
    {
      subject: "MATH",
      topic: "Percentages",
      difficulty: "LEVEL_1",
      examTrack: "FOUNDATION_6_9",
      questionEn: "What is 25% of 200?",
      questionHi: "200 का 25% कितना होता है?",
      optionsEn: ["25", "40", "50", "75"],
      optionsHi: ["25", "40", "50", "75"],
      correctOption: 2,
      explanationEn: "25% of 200 = (25/100) × 200 = 50.",
      explanationHi: "200 का 25% = (25/100) × 200 = 50।",
    },
  ],
  null,
  2
);

function ExplanationImagePicker({
  value,
  onChange,
  onSelectFile,
}: {
  value: string;
  onChange: (next: string) => void;
  onSelectFile: (file: File | undefined) => void;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
          <ImageIcon className="w-3.5 h-3.5 text-sky-700" />
          <span>Explanation Diagram / Image (Optional)</span>
        </span>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-[11px] font-semibold text-rose-600 hover:underline"
          >
            Clear Image
          </button>
        )}
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 shrink-0">
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Upload PNG/JPG/WebP</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              onSelectFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <input
          placeholder="Or paste https:// or /images/... URL"
          value={value.startsWith("data:image/") ? "[Uploaded image attached]" : value}
          readOnly={value.startsWith("data:image/")}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
        />
      </div>
      {value && (
        <div className="pt-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt="Explanation preview"
            className="max-h-28 rounded-lg border border-slate-200 bg-white object-contain"
          />
        </div>
      )}
    </div>
  );
}

export function AdminClient({
  userRole,
  isProductionRuntime,
  permissions,
  allowMentorExamCreation,
  requireOwnerApprovalToPublish,
  initialSyncRequests,
  initialSetting,
  initialQuestions,
  initialExams,
  initialIafKnowledgeItems,
  initialIafOverviewItems,
  initialIafCommands,
  initialIafOperations,
  initialIafRanks,
  initialIafRoadmapItems,
  initialQuestionCount,
  initialExamCount,
  cadetStats,
}: AdminProps) {
  const { t } = useLanguage();
  const canManageQuestions =
    userRole === "OWNER" || permissions.canManageQuestions;
  const canCreateExams =
    userRole === "OWNER" ||
    (permissions.canCreateExams && allowMentorExamCreation);
  const canPublishExams =
    userRole === "OWNER" ||
    (permissions.canPublishExams && !requireOwnerApprovalToPublish);
  const canDeleteExams = userRole === "OWNER" || permissions.canDeleteExams;
  const canEditExams = userRole === "OWNER" || permissions.canEditExams;
  const canViewExamList =
    userRole === "OWNER" ||
    permissions.canCreateExams ||
    permissions.canEditExams ||
    permissions.canPublishExams ||
    permissions.canDeleteExams;

  const initialTab = canManageQuestions ? "QUESTIONS" : "EXAMS";
  const [tab, setTab] = useState<"QUESTIONS" | "EXAMS" | "SETTINGS" | "AIRCRAFT" | "MOTTO" | "COMMANDS" | "OPERATIONS" | "ROADMAP" | "RANKS">(
    initialTab
  );
  const loadedTabsRef = useRef<Record<string, boolean>>({
    QUESTIONS: initialTab === "QUESTIONS" || initialQuestions.length > 0,
    EXAMS: initialTab === "EXAMS" || initialExams.length > 0,
    MOTTO: initialIafOverviewItems.length > 0,
    COMMANDS: initialIafCommands.length > 0,
    AIRCRAFT: initialIafKnowledgeItems.length > 0,
    RANKS: initialIafRanks.length > 0,
    OPERATIONS: initialIafOperations.length > 0,
    ROADMAP: initialIafRoadmapItems.length > 0,
    SETTINGS: true,
  });
  const [loadedFlags, setLoadedFlags] = useState<Record<string, boolean>>(
    () => ({ ...loadedTabsRef.current })
  );
  const [loadingTab, setLoadingTab] = useState<string | null>(null);
  const [questionPage, setQuestionPage] = useState(1);
  const [questions, setQuestions] = useState<AdminQuestion[]>(initialQuestions);
  const [exams, setExams] = useState<AdminExam[]>(initialExams);
  const [iafKnowledgeItems, setIafKnowledgeItems] =
    useState<AdminIafKnowledgeItem[]>(initialIafKnowledgeItems);
  const [iafOverviewItems, setIafOverviewItems] =
    useState<AdminIafOverviewItem[]>(initialIafOverviewItems);
  const [iafCommands, setIafCommands] =
    useState<AdminIafCommand[]>(initialIafCommands);
  const [iafOperations, setIafOperations] =
    useState<AdminIafOperation[]>(initialIafOperations);
  const [editingIafOperationId, setEditingIafOperationId] =
    useState<string | null>(null);
  const [iafOperationForm, setIafOperationForm] = useState({
    category: "AIR_FORCE",
    year: "",
    titleEn: "",
    titleHi: "",
    descEn: "",
    descHi: "",
    operationCategory: "GENERAL",
    backgroundEn: "",
    backgroundHi: "",
    objectiveEn: "",
    objectiveHi: "",
    roleEn: "",
    roleHi: "",
    significanceEn: "",
    significanceHi: "",
    factsJson: "[]",
    datesJson: "[]",
    heroesJson: "[]",
    relatedOperationsJson: "[]",
    coverImageUrl: "",
    galleryJson: "[]",
    sourcesJson: "[]",
    status: "DRAFT",
    isFeatured: false,
    sortOrder: 0,
    isActive: true,
  });
  const [iafRanks, setIafRanks] = useState<AdminIafRank[]>(initialIafRanks);
  const [iafRoadmapItems, setIafRoadmapItems] =
    useState<AdminIafRoadmapItem[]>(initialIafRoadmapItems);
  const [editingIafRoadmapId, setEditingIafRoadmapId] =
    useState<string | null>(null);
  const [uploadingRoadmapImage, setUploadingRoadmapImage] = useState(false);
  const [iafRoadmapForm, setIafRoadmapForm] = useState({
    stageEn: "",
    stageHi: "",
    descEn: "",
    descHi: "",
    eligibility: "",
    ageCriteria: "",
    educationQualification: "",
    selectionProcess: "",
    preparationGuidance: "",
    imageUrl: "",
    sortOrder: 0,
    isActive: true,
  });
  const [editingIafRankId, setEditingIafRankId] = useState<string | null>(null);
  const [iafRankForm, setIafRankForm] = useState({
    rankEn: "",
    rankHi: "",
    category: "Officer",
    equivalentEn: "",
    sortOrder: 0,
    isActive: true,
  });
  const [editingIafCommandId, setEditingIafCommandId] =
    useState<string | null>(null);
  const [iafCommandForm, setIafCommandForm] = useState({
    nameEn: "",
    nameHi: "",
    hqEn: "",
    hqHi: "",
    typeEn: "",
    typeHi: "",
    sortOrder: 0,
    isActive: true,
  });
  const [editingOverviewItemId, setEditingOverviewItemId] =
    useState<string | null>(null);
  const [overviewForm, setOverviewForm] = useState({
    titleEn: "",
    titleHi: "",
    contentEn: "",
    contentHi: "",
    sanskritText: "",
    sortOrder: 0,
    isActive: true,
  });
  const [editingIafItemId, setEditingIafItemId] = useState<string | null>(null);
  const [iafImageFiles, setIafImageFiles] = useState<File[]>([]);
  const [iafExistingImageUrl, setIafExistingImageUrl] = useState<string>("");
  const [previewIafPhoto, setPreviewIafPhoto] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [iafCategory, setIafCategory] = useState<IafKnowledgeCategory>("FIGHTER");
  const [aircraftForm, setAircraftForm] = useState<AircraftFormState>(
    createInitialAircraftForm
  );
  const [missileForm, setMissileForm] = useState<MissileFormState>(
    createInitialMissileForm
  );
  const [syncRequests, setSyncRequests] =
    useState<SyncRequestRow[]>(initialSyncRequests);
  const [syncingExamId, setSyncingExamId] = useState<string | null>(null);
  const [refreshingSync, setRefreshingSync] = useState(false);
  const [prodCredExamId, setProdCredExamId] = useState<string | null>(null);
  const [prodCreds, setProdCreds] = useState({ username: "", password: "" });
  const [message, setMessage] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [contentSyncStatus, setContentSyncStatus] =
    useState<ContentSyncStatusState | null>(null);
  const [loadingSyncStatus, setLoadingSyncStatus] = useState(false);
  const [flushingContentSync, setFlushingContentSync] = useState(false);
  const [showSyncDetails, setShowSyncDetails] = useState(false);

  // Filters for question list
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [searchQ, setSearchQ] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTabIfNeeded() {
      if (loadedTabsRef.current[tab]) return;

      setLoadingTab(tab);
      let ok = true;
      try {
        if (tab === "QUESTIONS") {
          if (canManageQuestions) {
            ok = await reloadQuestions();
          }
        } else if (tab === "EXAMS") {
          const jobs: Promise<boolean>[] = [];
          if (canViewExamList) {
            jobs.push(reloadExams());
            jobs.push(
              fetch("/api/admin/sync/submit", { cache: "no-store" })
                .then(async (r) => {
                  if (!r.ok) return false;
                  const data = await r.json().catch(() => null);
                  if (!cancelled && data && Array.isArray(data.requests)) {
                    setSyncRequests(data.requests);
                  }
                  return true;
                })
                .catch(() => false)
            );
          }
          if (canManageQuestions && !loadedTabsRef.current.QUESTIONS) {
            jobs.push(
              reloadQuestions().then((qOk) => {
                if (qOk) {
                  loadedTabsRef.current.QUESTIONS = true;
                  if (!cancelled) {
                    setLoadedFlags((prev) => ({ ...prev, QUESTIONS: true }));
                  }
                }
                return qOk;
              })
            );
          }
          const results = await Promise.all(jobs);
          ok = results.every(Boolean);
        } else if (tab === "MOTTO" && userRole === "OWNER") {
          ok = await reloadIafOverview();
        } else if (tab === "COMMANDS" && userRole === "OWNER") {
          ok = await reloadIafCommands();
        } else if (tab === "AIRCRAFT" && userRole === "OWNER") {
          ok = await reloadIafKnowledge();
        } else if (tab === "RANKS" && userRole === "OWNER") {
          ok = await reloadIafRanks();
        } else if (tab === "OPERATIONS" && userRole === "OWNER") {
          ok = await reloadIafOperations();
        } else if (tab === "ROADMAP" && userRole === "OWNER") {
          ok = await reloadIafRoadmap();
        }

        if (ok) {
          loadedTabsRef.current[tab] = true;
          if (!cancelled) {
            setLoadedFlags((prev) => ({ ...prev, [tab]: true }));
          }
        }
      } catch {
        if (!cancelled) {
          notify("Network error while loading section data.", true);
        }
      } finally {
        if (!cancelled) {
          setLoadingTab((prev) => (prev === tab ? null : prev));
        }
      }
    }

    void loadTabIfNeeded();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function loadContentSyncStatus() {
    setLoadingSyncStatus(true);
    try {
      const res = await fetch("/api/sync/content/status", { cache: "no-store" });
      const data = (await res.json().catch(() => null)) as ContentSyncStatusState | null;
      if (res.ok && data) {
        setContentSyncStatus(data);
      }
    } catch {
      // Keep previous status panel state on transient error
    } finally {
      setLoadingSyncStatus(false);
    }
  }

  async function flushPendingSyncQueue(silent = false) {
    if (isProductionRuntime) return;
    setFlushingContentSync(true);
    try {
      const res = await fetch("/api/sync/content/flush", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ignoreBackoff: true }),
      });
      const data = await res.json().catch(() => ({}));
      await loadContentSyncStatus();
      if (!silent) {
        if (data.failed > 0) {
          notify(
            `Sync completed with ${data.failed} failure(s): ${data.lastError || "Check connection."}`,
            true
          );
        } else if (data.synced > 0) {
          notify(`Synced ${data.synced} queued item(s) to Vercel Production.`);
        } else {
          notify("All local changes are already synced with Vercel Production.");
        }
      }
    } catch {
      if (!silent) {
        notify("Network unavailable while flushing sync queue.", true);
      }
    } finally {
      setFlushingContentSync(false);
    }
  }

  function notifyWithSync(
    baseMsg: string,
    sync?: {
      triggered?: boolean;
      status?: string;
      lastError?: string | null;
    }
  ) {
    if (sync?.triggered) {
      void loadContentSyncStatus();
      if (sync.status === "FAILED" || sync.status === "PENDING") {
        notify(
          `${baseMsg} Saved locally, but Vercel sync ${sync.status}: ${
            sync.lastError || "queued for automatic retry"
          }`,
          true
        );
        return;
      }
      if (sync.status === "SYNCED") {
        notify(`${baseMsg} Synced to Vercel Production.`);
        return;
      }
    }
    notify(baseMsg);
  }

  const lastAutoRetryAtRef = useRef<number>(0);

  useEffect(() => {
    void loadContentSyncStatus();
    if (!isProductionRuntime) {
      lastAutoRetryAtRef.current = Date.now();
      void flushPendingSyncQueue(true);
    }
    const triggerQueuedRetry = () => {
      if (isProductionRuntime) return;
      if (document.visibilityState === "hidden") return;
      const now = Date.now();
      if (now - lastAutoRetryAtRef.current < 15_000) return;
      lastAutoRetryAtRef.current = now;
      void flushPendingSyncQueue(true);
    };
    window.addEventListener("online", triggerQueuedRetry);
    window.addEventListener("focus", triggerQueuedRetry);
    document.addEventListener("visibilitychange", triggerQueuedRetry);
    return () => {
      window.removeEventListener("online", triggerQueuedRetry);
      window.removeEventListener("focus", triggerQueuedRetry);
      document.removeEventListener("visibilitychange", triggerQueuedRetry);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasQueuedSyncWork =
    !isProductionRuntime &&
    ((contentSyncStatus?.summary.pending ?? 0) > 0 ||
      (contentSyncStatus?.summary.failed ?? 0) > 0 ||
      (contentSyncStatus?.summary.syncing ?? 0) > 0);

  useEffect(() => {
    if (!hasQueuedSyncWork) return;
    const retryTimer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      lastAutoRetryAtRef.current = Date.now();
      void flushPendingSyncQueue(true);
    }, 30_000);
    return () => clearInterval(retryTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasQueuedSyncWork]);

  // Add single question state
  const [qForm, setQForm] = useState({
    subject: "MATH",
    topic: "",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "",
    questionHi: "",
    optEn0: "",
    optEn1: "",
    optEn2: "",
    optEn3: "",
    optHi0: "",
    optHi1: "",
    optHi2: "",
    optHi3: "",
    correctOption: 0,
    explanationEn: "",
    explanationHi: "",
    explanationImage: "",
  });

  // Edit question modal state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    subject: "HINDI",
    topic: "",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "",
    questionHi: "",
    optEn0: "",
    optEn1: "",
    optEn2: "",
    optEn3: "",
    optHi0: "",
    optHi1: "",
    optHi2: "",
    optHi3: "",
    correctOption: 0,
    explanationEn: "",
    explanationHi: "",
    explanationImage: "",
  });

  // Edit Exam modal & Preview Exam modal state
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [editExamForm, setEditExamForm] = useState({
    titleEn: "",
    titleHi: "",
    descriptionEn: "",
    descriptionHi: "",
    type: "DAILY",
    subjectFilter: "",
    examTrack: "FOUNDATION_6_9",
    difficulty: "PROGRESSIVE",
    durationMinutes: 20,
    marksPerCorrect: 1,
    negativeMarks: 0,
    scheduledDate: "",
    questionIds: [] as string[],
  });
  const [previewData, setPreviewData] = useState<ExamPreviewState | null>(null);
  const [previewLang, setPreviewLang] = useState<"en" | "hi">("en");
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);

  // Bulk JSON state
  const [bulkJson, setBulkJson] = useState("");

  // Exam builder state
  const [eForm, setEForm] = useState({
    titleEn: "",
    titleHi: "",
    descriptionEn: "",
    descriptionHi: "",
    type: "DAILY",
    subjectFilter: "",
    selectedSubjects: SUBJECT_LIST.map((s) => s.code) as string[],
    examTrack: "FOUNDATION_6_9",
    difficulty: "PROGRESSIVE",
    durationMinutes: 20,
    marksPerCorrect: 1,
    negativeMarks: 0,
    scheduledDate: new Date().toISOString().slice(0, 10),
    autoPickCount: 15,
  });

  // Settings state
  const [settingForm, setSettingForm] = useState(initialSetting);

  function notify(msg: string, isErr = false) {
    if (isErr) {
      setError(msg);
      setMessage("");
    } else {
      setMessage(msg);
      setError("");
    }
  }

  async function reloadQuestions(): Promise<boolean> {
    try {
      const res = await fetch("/api/admin/questions");
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.questions) {
        setQuestions(data.questions);
        return true;
      }
      notify(data.error || "Could not reload Question Bank.", true);
      return false;
    } catch {
      notify("Network error while loading Question Bank.", true);
      return false;
    }
  }

  async function reloadExams(): Promise<boolean> {
    try {
      const res = await fetch("/api/admin/exams");
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.exams) {
        setExams(
          data.exams.map(
            (e: AdminExam & { questions?: Array<{ questionId: string }>; _count?: { questions: number; attempts: number } }) => ({
              ...e,
              questionCount: e._count?.questions ?? 0,
              attemptCount: e._count?.attempts ?? 0,
              questionIds: e.questions ? e.questions.map((q) => q.questionId) : e.questionIds,
            })
          )
        );
        return true;
      }
      notify(data.error || "Could not reload Examinations.", true);
      return false;
    } catch {
      notify("Network error while loading Examinations.", true);
      return false;
    }
  }

  async function reloadIafKnowledge(): Promise<boolean> {
    try {
      const res = await fetch("/api/admin/iaf-knowledge", {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.items) {
        setIafKnowledgeItems(data.items);
        return true;
      }
      notify(data.error || "Could not reload aircraft entries.", true);
      return false;
    } catch {
      notify("Network error while loading aircraft entries.", true);
      return false;
    }
  }

  function resetIafForm() {
    setEditingIafItemId(null);
    setIafImageFiles([]);
    setIafExistingImageUrl("");
    setIafCategory("FIGHTER");
    setAircraftForm(createInitialAircraftForm());
    setMissileForm(createInitialMissileForm());
  }

  function handleSelectIafCategory(nextCategory: IafKnowledgeCategory) {
    const wasMissile = isMissileCategory(iafCategory);
    const willBeMissile = isMissileCategory(nextCategory);
    if (!wasMissile && willBeMissile) {
      setMissileForm((prev) => syncCoreFieldsToMissileForm(aircraftForm, prev));
    } else if (wasMissile && !willBeMissile) {
      setAircraftForm((prev) => syncCoreFieldsToAircraftForm(missileForm, prev));
    }
    setIafCategory(nextCategory);
  }

  function handleEditIafKnowledge(item: AdminIafKnowledgeItem) {
    const nextCategory = (item.category || "FIGHTER") as IafKnowledgeCategory;
    setEditingIafItemId(item.id);
    setIafImageFiles([]);
    setIafExistingImageUrl(item.imageUrl || "");
    setIafCategory(nextCategory);
    if (isMissileCategory(nextCategory)) {
      setMissileForm(missileFormFromDbItem(item));
      setAircraftForm(createInitialAircraftForm());
    } else {
      setAircraftForm(aircraftFormFromDbItem(item));
      setMissileForm(createInitialMissileForm());
    }
  }

  async function handleSaveIafKnowledge(e: React.FormEvent) {
    e.preventDefault();

    const isMissile = isMissileCategory(iafCategory);
    const entryLabelLower = isMissile ? "missile" : "aircraft";
    const entryLabelTitle = isMissile ? "Missile" : "Aircraft";

    const validationError = isMissile
      ? validateMissileClientForm(missileForm)
      : validateAircraftClientForm(aircraftForm);

    if (validationError) {
      notify(validationError, true);
      return;
    }

    if (iafImageFiles.length > 10) {
      notify("Please select a maximum of 10 photos at a time.", true);
      return;
    }

    try {
      const uploadedPhotoUrls: string[] = [];

      for (const file of iafImageFiles) {
        const formData = new FormData();
        formData.append("file", file);

        const uploadRes = await fetch(
          "/api/admin/iaf-knowledge/upload-image",
          {
            method: "POST",
            body: formData,
          }
        );

        const uploadData = await uploadRes.json().catch(() => ({}));

        if (!uploadRes.ok || !uploadData.url) {
          notify(uploadData.error || `Upload failed: ${file.name}`, true);
          return;
        }

        uploadedPhotoUrls.push(uploadData.url);
      }

      const isEditing = Boolean(editingIafItemId);
      const normalizedDbFields = isMissile
        ? buildDbFieldsFromMissileForm(missileForm)
        : buildDbFieldsFromAircraftForm(aircraftForm);

      const payload = isEditing
        ? {
            category: iafCategory,
            ...normalizedDbFields,
            photoUrlsToAdd: uploadedPhotoUrls,
          }
        : {
            category: iafCategory,
            ...normalizedDbFields,
            imageUrl: uploadedPhotoUrls[0] || iafExistingImageUrl || null,
            photoUrls: uploadedPhotoUrls,
          };

      const res = await fetch(
        isEditing
          ? `/api/admin/iaf-knowledge/${editingIafItemId}`
          : "/api/admin/iaf-knowledge",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        notify(
          data.error || `Could not save ${entryLabelLower} entry.`,
          true
        );
        return;
      }

      if (data.item) {
        setIafKnowledgeItems((prev) => {
          const next = isEditing
            ? prev.map((entry) =>
                entry.id === data.item.id ? data.item : entry
              )
            : [...prev.filter((entry) => entry.id !== data.item.id), data.item];
          return next.sort(
            (a, b) =>
              a.category.localeCompare(b.category) ||
              a.nameEn.localeCompare(b.nameEn)
          );
        });
      }
      await reloadIafKnowledge();
      resetIafForm();
      notifyWithSync(
        isEditing
          ? `${entryLabelTitle} entry updated.`
          : `${entryLabelTitle} entry added.`,
        data.sync
      );
    } catch {
      notify(`Network error while saving ${entryLabelLower} entry.`, true);
    }
  }

  async function handleDeleteIafPhoto(
    itemId: string,
    photoId: string,
    photoTitle: string
  ) {
    if (!window.confirm(`Remove this photo from ${photoTitle}?`)) return;

    try {
      const res = await fetch(
        `/api/admin/iaf-knowledge/${itemId}/photos/${photoId}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        notify(data.error || "Could not remove photo.", true);
        return;
      }

      await reloadIafKnowledge();
      setPreviewIafPhoto(null);
      notifyWithSync("Photo removed successfully.", data.sync);
    } catch {
      notify("Network error while removing photo.", true);
    }
  }
  async function handleDeleteIafKnowledge(id: string, itemCategory?: string) {
    const isMissile = isMissileCategory(itemCategory);
    const labelLower = isMissile ? "missile" : "aircraft";
    const labelTitle = isMissile ? "Missile" : "Aircraft";
    if (!window.confirm(`Delete this ${labelLower} entry?`)) return;

    try {
      const res = await fetch(`/api/admin/iaf-knowledge/${id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setIafKnowledgeItems((prev) => prev.filter((item) => item.id !== id));
        if (editingIafItemId === id) resetIafForm();
        notify(`${labelTitle} entry deleted.`);
      } else {
        notify(data.error || `Could not delete ${labelLower} entry.`, true);
      }
    } catch {
      notify(`Network error while deleting ${labelLower} entry.`, true);
    }
  }
  async function reloadIafOverview(): Promise<boolean> {
    try {
      const res = await fetch("/api/admin/iaf-overview");
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.items) {
        setIafOverviewItems(data.items);
        return true;
      }
      notify(data.error || "Could not reload Motto & Facts.", true);
      return false;
    } catch {
      notify("Network error while loading Motto & Facts.", true);
      return false;
    }
  }

  function resetOverviewForm() {
    setEditingOverviewItemId(null);
    setOverviewForm({
      titleEn: "",
      titleHi: "",
      contentEn: "",
      contentHi: "",
      sanskritText: "",
      sortOrder: 0,
      isActive: true,
    });
  }

  function editOverviewItem(item: AdminIafOverviewItem) {
    setEditingOverviewItemId(item.id);
    setOverviewForm({
      titleEn: item.titleEn,
      titleHi: item.titleHi,
      contentEn: item.contentEn,
      contentHi: item.contentHi,
      sanskritText: item.sanskritText || "",
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    });
    setTab("MOTTO");
  }

  async function handleSaveOverview(e: React.FormEvent) {
    e.preventDefault();

    const isEditing = Boolean(editingOverviewItemId);

    try {
      const res = await fetch(
        isEditing
          ? `/api/admin/iaf-overview/${editingOverviewItemId}`
          : "/api/admin/iaf-overview",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(overviewForm),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        notify(data.error || "Could not save Motto & Facts item.", true);
        return;
      }

      await reloadIafOverview();
      resetOverviewForm();
      notifyWithSync(
        isEditing ? "Motto & Facts item updated." : "Motto & Facts item added.",
        data.sync
      );
    } catch {
      notify("Network error while saving Motto & Facts.", true);
    }
  }

  async function handleDeleteOverview(id: string) {
    if (!window.confirm("Delete this Motto & Facts item?")) return;

    try {
      const res = await fetch(`/api/admin/iaf-overview/${id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setIafOverviewItems((prev) => prev.filter((item) => item.id !== id));
        if (editingOverviewItemId === id) resetOverviewForm();
        notify("Motto & Facts item deleted.");
      } else {
        notify(data.error || "Could not delete Motto & Facts item.", true);
      }
    } catch {
      notify("Network error while deleting Motto & Facts.", true);
    }
  }

  async function handleToggleOverview(item: AdminIafOverviewItem) {
    try {
      const res = await fetch(`/api/admin/iaf-overview/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setIafOverviewItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? data.item : entry
          )
        );
        notifyWithSync(
          item.isActive ? "Item deactivated." : "Item activated.",
          data.sync
        );
      } else {
        notify(data.error || "Could not update item status.", true);
      }
    } catch {
      notify("Network error while updating item status.", true);
    }
  }

  async function reloadIafCommands(): Promise<boolean> {
    try {
      const res = await fetch("/api/admin/iaf-commands");
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.items) {
        setIafCommands(data.items);
        return true;
      }
      notify(data.error || "Could not reload IAF Commands.", true);
      return false;
    } catch {
      notify("Network error while loading IAF Commands.", true);
      return false;
    }
  }

  function resetIafCommandForm() {
    setEditingIafCommandId(null);
    setIafCommandForm({
      nameEn: "",
      nameHi: "",
      hqEn: "",
      hqHi: "",
      typeEn: "",
      typeHi: "",
      sortOrder: 0,
      isActive: true,
    });
  }

  function editIafCommand(item: AdminIafCommand) {
    setEditingIafCommandId(item.id);
    setIafCommandForm({
      nameEn: item.nameEn,
      nameHi: item.nameHi,
      hqEn: item.hqEn,
      hqHi: item.hqHi,
      typeEn: item.typeEn,
      typeHi: item.typeHi,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    });
    setTab("COMMANDS");
  }

  async function handleSaveIafCommand(e: React.FormEvent) {
    e.preventDefault();

    const isEditing = Boolean(editingIafCommandId);

    try {
      const res = await fetch(
        isEditing
          ? `/api/admin/iaf-commands/${editingIafCommandId}`
          : "/api/admin/iaf-commands",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(iafCommandForm),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        notify(data.error || "Could not save IAF Command.", true);
        return;
      }

      await reloadIafCommands();
      resetIafCommandForm();
      notifyWithSync(
        isEditing ? "IAF Command updated." : "IAF Command added.",
        data.sync
      );
    } catch {
      notify("Network error while saving IAF Command.", true);
    }
  }

  async function handleDeleteIafCommand(id: string) {
    if (!window.confirm("Delete this IAF Command?")) return;

    try {
      const res = await fetch(`/api/admin/iaf-commands/${id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setIafCommands((prev) => prev.filter((item) => item.id !== id));
        if (editingIafCommandId === id) resetIafCommandForm();
        notify("IAF Command deleted.");
      } else {
        notify(data.error || "Could not delete IAF Command.", true);
      }
    } catch {
      notify("Network error while deleting IAF Command.", true);
    }
  }

  async function handleToggleIafCommand(item: AdminIafCommand) {
    try {
      const res = await fetch(`/api/admin/iaf-commands/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setIafCommands((prev) =>
          prev.map((entry) => entry.id === item.id ? data.item : entry)
        );
        notifyWithSync(
          item.isActive ? "Command deactivated." : "Command activated.",
          data.sync
        );
      } else {
        notify(data.error || "Could not update Command status.", true);
      }
    } catch {
      notify("Network error while updating Command status.", true);
    }
  }

  async function reloadIafOperations(): Promise<boolean> {
    try {
      const res = await fetch("/api/admin/iaf-operations");
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.items) {
        setIafOperations(data.items);
        return true;
      }
      notify(data.error || "Could not reload IAF Operations.", true);
      return false;
    } catch {
      notify("Network error while loading IAF Operations.", true);
      return false;
    }
  }

  function resetIafOperationForm() {
    setEditingIafOperationId(null);
    setIafOperationForm({
      category: "AIR_FORCE",
      year: "",
      titleEn: "",
      titleHi: "",
      descEn: "",
      descHi: "",
      operationCategory: "GENERAL",
      backgroundEn: "",
      backgroundHi: "",
      objectiveEn: "",
      objectiveHi: "",
      roleEn: "",
      roleHi: "",
      significanceEn: "",
      significanceHi: "",
      factsJson: "[]",
      datesJson: "[]",
      heroesJson: "[]",
      relatedOperationsJson: "[]",
      coverImageUrl: "",
      galleryJson: "[]",
      sourcesJson: "[]",
      status: "DRAFT",
      isFeatured: false,
      sortOrder: 0,
      isActive: true,
    });
  }

  function editIafOperation(item: AdminIafOperation) {
    setEditingIafOperationId(item.id);
    setIafOperationForm({
      category: item.category || "AIR_FORCE",
      year: item.year || "",
      titleEn: item.titleEn || "",
      titleHi: item.titleHi || "",
      descEn: item.descEn || "",
      descHi: item.descHi || "",
      operationCategory: item.operationCategory || "GENERAL",
      backgroundEn: item.backgroundEn || "",
      backgroundHi: item.backgroundHi || "",
      objectiveEn: item.objectiveEn || "",
      objectiveHi: item.objectiveHi || "",
      roleEn: item.roleEn || "",
      roleHi: item.roleHi || "",
      significanceEn: item.significanceEn || "",
      significanceHi: item.significanceHi || "",
      factsJson: item.factsJson || "[]",
      datesJson: item.datesJson || "[]",
      heroesJson: item.heroesJson || "[]",
      relatedOperationsJson: item.relatedOperationsJson || "[]",
      coverImageUrl: item.coverImageUrl || "",
      galleryJson: item.galleryJson || "[]",
      sourcesJson: item.sourcesJson || "[]",
      status: item.status || "DRAFT",
      isFeatured: Boolean(item.isFeatured),
      sortOrder: item.sortOrder ?? 0,
      isActive: Boolean(item.isActive),
    });
    setTab("OPERATIONS");
  }

  async function handleSaveIafOperation(e: React.FormEvent) {
    e.preventDefault();
    const isEditing = Boolean(editingIafOperationId);

    try {
      const res = await fetch(
        isEditing
          ? `/api/admin/iaf-operations/${editingIafOperationId}`
          : "/api/admin/iaf-operations",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(iafOperationForm),
        }
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        notify(data.error || "Could not save IAF Operation.", true);
        return;
      }

      await reloadIafOperations();
      resetIafOperationForm();
      notifyWithSync(
        isEditing ? "IAF Operation updated." : "IAF Operation added.",
        data.sync
      );
    } catch {
      notify("Network error while saving IAF Operation.", true);
    }
  }

  async function handleDeleteIafOperation(id: string) {
    if (!window.confirm("Delete this IAF Operation?")) return;

    try {
      const res = await fetch(`/api/admin/iaf-operations/${id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setIafOperations((prev) => prev.filter((item) => item.id !== id));
        if (editingIafOperationId === id) resetIafOperationForm();
        notify("IAF Operation deleted.");
      } else {
        notify(data.error || "Could not delete IAF Operation.", true);
      }
    } catch {
      notify("Network error while deleting IAF Operation.", true);
    }
  }

  async function handleToggleIafOperation(item: AdminIafOperation) {
    try {
      const res = await fetch(`/api/admin/iaf-operations/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setIafOperations((prev) =>
          prev.map((entry) => entry.id === item.id ? data.item : entry)
        );
        notifyWithSync(
          item.isActive ? "Operation deactivated." : "Operation activated.",
          data.sync
        );
      } else {
        notify(data.error || "Could not update Operation status.", true);
      }
    } catch {
      notify("Network error while updating Operation status.", true);
    }
  }

  async function reloadIafRanks(): Promise<boolean> {
    try {
      const res = await fetch("/api/admin/iaf-ranks");
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.items) {
        setIafRanks(data.items);
        return true;
      }
      notify(data.error || "Could not reload IAF Ranks.", true);
      return false;
    } catch {
      notify("Network error while loading IAF Ranks.", true);
      return false;
    }
  }

  function resetIafRankForm() {
    setEditingIafRankId(null);
    setIafRankForm({
      rankEn: "",
      rankHi: "",
      category: "Officer",
      equivalentEn: "",
      sortOrder: 0,
      isActive: true,
    });
  }

  function editIafRank(item: AdminIafRank) {
    setEditingIafRankId(item.id);
    setIafRankForm({
      rankEn: item.rankEn,
      rankHi: item.rankHi,
      category: item.category,
      equivalentEn: item.equivalentEn,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    });
    setTab("RANKS");
  }

  async function handleSaveIafRank(e: React.FormEvent) {
    e.preventDefault();
    const isEditing = Boolean(editingIafRankId);

    try {
      const res = await fetch(
        isEditing
          ? `/api/admin/iaf-ranks/${editingIafRankId}`
          : "/api/admin/iaf-ranks",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(iafRankForm),
        }
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        notify(data.error || "Could not save IAF Rank.", true);
        return;
      }

      await reloadIafRanks();
      resetIafRankForm();
      notifyWithSync(
        isEditing ? "IAF Rank updated." : "IAF Rank added.",
        data.sync
      );
    } catch {
      notify("Network error while saving IAF Rank.", true);
    }
  }

  async function handleDeleteIafRank(id: string) {
    if (!window.confirm("Delete this IAF Rank?")) return;
    try {
      const res = await fetch(`/api/admin/iaf-ranks/${id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setIafRanks((prev) => prev.filter((item) => item.id !== id));
        if (editingIafRankId === id) resetIafRankForm();
        notify("IAF Rank deleted.");
      } else {
        notify(data.error || "Could not delete IAF Rank.", true);
      }
    } catch {
      notify("Network error while deleting IAF Rank.", true);
    }
  }

  async function handleToggleIafRank(item: AdminIafRank) {
    try {
      const res = await fetch(`/api/admin/iaf-ranks/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setIafRanks((prev) =>
          prev.map((entry) => entry.id === item.id ? data.item : entry)
        );
        notifyWithSync(
          item.isActive ? "Rank deactivated." : "Rank activated.",
          data.sync
        );
      } else {
        notify(data.error || "Could not update Rank status.", true);
      }
    } catch {
      notify("Network error while updating Rank status.", true);
    }
  }

  async function reloadIafRoadmap(): Promise<boolean> {
    try {
      const res = await fetch("/api/admin/iaf-roadmap");
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.items) {
        setIafRoadmapItems(data.items);
        return true;
      }
      notify(data.error || "Could not reload Career Roadmap items.", true);
      return false;
    } catch {
      notify("Network error while loading Career Roadmap items.", true);
      return false;
    }
  }

  function resetIafRoadmapForm() {
    setEditingIafRoadmapId(null);
    setIafRoadmapForm({
      stageEn: "",
      stageHi: "",
      descEn: "",
      descHi: "",
      eligibility: "",
      ageCriteria: "",
      educationQualification: "",
      selectionProcess: "",
      preparationGuidance: "",
      imageUrl: "",
      sortOrder: 0,
      isActive: true,
    });
  }

  function editIafRoadmap(item: AdminIafRoadmapItem) {
    setEditingIafRoadmapId(item.id);
    setIafRoadmapForm({
      stageEn: item.stageEn,
      stageHi: item.stageHi,
      descEn: item.descEn,
      descHi: item.descHi,
      eligibility: item.eligibility,
      ageCriteria: item.ageCriteria,
      educationQualification: item.educationQualification,
      selectionProcess: item.selectionProcess,
      preparationGuidance: item.preparationGuidance,
      imageUrl: item.imageUrl || "",
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    });
    setTab("ROADMAP");
  }

  async function handleRoadmapImageUpload(file: File | null) {
    if (!file) return;
    setUploadingRoadmapImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/iaf-knowledge/upload-image", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        notify(data.error || "Image upload failed.", true);
        return;
      }
      setIafRoadmapForm((prev) => ({ ...prev, imageUrl: data.url }));
      notify("Roadmap illustration uploaded.");
    } catch {
      notify("Network error while uploading image.", true);
    } finally {
      setUploadingRoadmapImage(false);
    }
  }

  async function handleSaveIafRoadmap(e: React.FormEvent) {
    e.preventDefault();
    const isEditing = Boolean(editingIafRoadmapId);

    try {
      const res = await fetch(
        isEditing
          ? `/api/admin/iaf-roadmap/${editingIafRoadmapId}`
          : "/api/admin/iaf-roadmap",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...iafRoadmapForm,
            imageUrl: iafRoadmapForm.imageUrl.trim() || null,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        notify(data.error || "Could not save Career Roadmap item.", true);
        return;
      }

      await reloadIafRoadmap();
      resetIafRoadmapForm();
      notifyWithSync(
        isEditing ? "Career Roadmap item updated." : "Career Roadmap item added.",
        data.sync
      );
    } catch {
      notify("Network error while saving Career Roadmap item.", true);
    }
  }

  async function handleDeleteIafRoadmap(id: string) {
    if (!window.confirm("Delete this Career Roadmap item?")) return;

    try {
      const res = await fetch(`/api/admin/iaf-roadmap/${id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setIafRoadmapItems((prev) => prev.filter((item) => item.id !== id));
        if (editingIafRoadmapId === id) resetIafRoadmapForm();
        notify("Career Roadmap item deleted.");
      } else {
        notify(data.error || "Could not delete Career Roadmap item.", true);
      }
    } catch {
      notify("Network error while deleting Career Roadmap item.", true);
    }
  }

  async function handleToggleIafRoadmap(item: AdminIafRoadmapItem) {
    try {
      const res = await fetch(`/api/admin/iaf-roadmap/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setIafRoadmapItems((prev) =>
          prev.map((entry) => (entry.id === item.id ? data.item : entry))
        );
        notifyWithSync(
          item.isActive ? "Roadmap item deactivated." : "Roadmap item activated.",
          data.sync
        );
      } else {
        notify(data.error || "Could not update Roadmap status.", true);
      }
    } catch {
      notify("Network error while updating Roadmap status.", true);
    }
  }

  async function handleAdjustIafRoadmapOrder(
    item: AdminIafRoadmapItem,
    delta: number
  ) {
    const nextOrder = Math.max(0, Math.min(100000, item.sortOrder + delta));
    if (nextOrder === item.sortOrder) return;

    try {
      const res = await fetch(`/api/admin/iaf-roadmap/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sortOrder: nextOrder }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        await reloadIafRoadmap();
        notifyWithSync("Display order updated.", data.sync);
      } else {
        notify(data.error || "Could not update display order.", true);
      }
    } catch {
      notify("Network error while updating display order.", true);
    }
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: {
            subject: qForm.subject,
            topic: qForm.topic,
            difficulty: qForm.difficulty,
            examTrack: qForm.examTrack,
            questionEn: qForm.questionEn,
            questionHi: qForm.questionHi || qForm.questionEn,
            optionsEn: [qForm.optEn0, qForm.optEn1, qForm.optEn2, qForm.optEn3],
            optionsHi: [
              qForm.optHi0 || qForm.optEn0,
              qForm.optHi1 || qForm.optEn1,
              qForm.optHi2 || qForm.optEn2,
              qForm.optHi3 || qForm.optEn3,
            ],
            correctOption: Number(qForm.correctOption),
            explanationEn: qForm.explanationEn,
            explanationHi: qForm.explanationHi || qForm.explanationEn,
            explanationImage: qForm.explanationImage.trim() || null,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data.error || "Failed to add question", true);
        return;
      }
      notifyWithSync("Question added to the bank!", data.sync);
      setQForm((prev) => ({
        ...prev,
        topic: "",
        questionEn: "",
        questionHi: "",
        optEn0: "",
        optEn1: "",
        optEn2: "",
        optEn3: "",
        optHi0: "",
        optHi1: "",
        optHi2: "",
        optHi3: "",
        explanationEn: "",
        explanationHi: "",
        explanationImage: "",
      }));
      await reloadQuestions();
    } catch {
      notify("Network error while adding question.", true);
    }
  }

  async function handleBulkImport() {
    let parsed: unknown;
    try {
      parsed = JSON.parse(bulkJson);
    } catch {
      notify("Invalid JSON syntax. Please check brackets and quotes.", true);
      return;
    }
    if (!Array.isArray(parsed)) {
      notify("Bulk JSON must be an array [ ... ] of questions.", true);
      return;
    }
    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: parsed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data.error || "Bulk import failed", true);
        return;
      }
      notifyWithSync(`Imported ${data.count} questions successfully!`, data.sync);
      setBulkJson("");
      await reloadQuestions();
    } catch {
      notify("Network error during bulk question import.", true);
    }
  }

  async function handleDeleteQuestion(id: string) {
    try {
      const res = await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setQuestions((prev) => prev.filter((q) => q.id !== id));
        notify("Question deleted.");
      } else {
        notify(data.error || "Failed to delete question.", true);
      }
    } catch {
      notify("Network error while deleting question.", true);
    }
  }

  function openEditModal(q: AdminQuestion) {
    setEditingId(q.id);
    setEditForm({
      subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty,
      examTrack: q.examTrack,
      questionEn: q.questionEn,
      questionHi: q.questionHi,
      optEn0: q.optionsEn[0] || "",
      optEn1: q.optionsEn[1] || "",
      optEn2: q.optionsEn[2] || "",
      optEn3: q.optionsEn[3] || "",
      optHi0: q.optionsHi[0] || "",
      optHi1: q.optionsHi[1] || "",
      optHi2: q.optionsHi[2] || "",
      optHi3: q.optionsHi[3] || "",
      correctOption: q.correctOption,
      explanationEn: q.explanationEn || "",
      explanationHi: q.explanationHi || "",
      explanationImage: q.explanationImage || "",
    });
  }


async function handleExplanationFileSelect(
  file: File | undefined,
  onLoaded: (url: string) => void
) {
  if (!file) return;

  if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
    notify("Only PNG, JPG, WebP, or GIF images are supported.", true);
    return;
  }

  if (file.size === 0 || file.size > 1_500_000) {
    notify("Explanation image must be under 1.5 MB.", true);
    return;
  }

  try {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/admin/questions/upload-image", {
      method: "POST",
      body: formData,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok || typeof data.url !== "string") {
      notify(data.error || "Image upload failed.", true);
      return;
    }

    onLoaded(data.url);
    notify("Image uploaded successfully!");
  } catch {
    notify("Image upload failed. Please try again.", true);
  }
}

  async function handleUpdateQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    try {
      const res = await fetch(`/api/admin/questions/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: editForm.subject,
          topic: editForm.topic,
          difficulty: editForm.difficulty,
          examTrack: editForm.examTrack,
          questionEn: editForm.questionEn,
          questionHi: editForm.questionHi || editForm.questionEn,
          optionsEn: [
            editForm.optEn0,
            editForm.optEn1,
            editForm.optEn2,
            editForm.optEn3,
          ],
          optionsHi: [
            editForm.optHi0 || editForm.optEn0,
            editForm.optHi1 || editForm.optEn1,
            editForm.optHi2 || editForm.optEn2,
            editForm.optHi3 || editForm.optEn3,
          ],
          correctOption: Number(editForm.correctOption),
          explanationEn: editForm.explanationEn,
          explanationHi: editForm.explanationHi || editForm.explanationEn,
          explanationImage: editForm.explanationImage.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data.error || "Failed to update question.", true);
        return;
      }
      setEditingId(null);
      notifyWithSync("Question updated successfully!", data.sync);
      await reloadQuestions();
    } catch {
      notify("Network error while updating question.", true);
    }
  }

  function toggleExamSubject(code: string) {
    setEForm((prev) => {
      const exists = prev.selectedSubjects.includes(code);
      const next = exists
        ? prev.selectedSubjects.filter((c) => c !== code)
        : [...prev.selectedSubjects, code];
      return { ...prev, selectedSubjects: next };
    });
  }

  async function handleCreateExam(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...eForm,
          subjectFilter:
            eForm.type === "SUBJECT" ? eForm.subjectFilter || "HINDI" : null,
          selectedSubjects:
            eForm.type === "SUBJECT"
              ? [eForm.subjectFilter || "HINDI"]
              : eForm.selectedSubjects,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data.error || "Failed to create exam", true);
        return;
      }
      notifyWithSync("New examination created & published!", data.sync);
      setEForm((prev) => ({
        ...prev,
        titleEn: "",
        titleHi: "",
        descriptionEn: "",
        descriptionHi: "",
      }));
      await reloadExams();
    } catch {
      notify("Network error while creating examination.", true);
    }
  }

  async function handleTogglePublish(exam: AdminExam) {
    try {
      const res = await fetch(`/api/admin/exams/${exam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !exam.isPublished }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setExams((prev) =>
          prev.map((x) =>
            x.id === exam.id ? { ...x, isPublished: !exam.isPublished } : x
          )
        );
        notifyWithSync(
          !exam.isPublished ? "Examination published." : "Examination moved to Draft.",
          data.sync
        );
      } else {
        notify(data.error || "Failed to update publication status.", true);
      }
    } catch {
      notify("Network error while updating publication status.", true);
    }
  }

  async function handleDeleteExam(id: string) {
    try {
      const res = await fetch(`/api/admin/exams/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setExams((prev) => prev.filter((x) => x.id !== id));
        notify("Exam deleted.");
      } else {
        notify(data.error || "Failed to delete examination.", true);
      }
    } catch {
      notify("Network error while deleting examination.", true);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingForm),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notifyWithSync(
          "Academy settings updated! Reload to see updated Cadet name.",
          data.sync
        );
      } else {
        notify(data.error || "Failed to update settings.", true);
      }
    } catch {
      notify("Network error while updating settings.", true);
    }
  }

  async function refreshSyncRequests() {
    setRefreshingSync(true);
    try {
      const res = await fetch("/api/admin/sync/submit?refresh=1", {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not refresh Production status.");
      }
      setSyncRequests(Array.isArray(data.requests) ? data.requests : []);
      notify("Production sync status refreshed.");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Status refresh failed.",
        true
      );
    } finally {
      setRefreshingSync(false);
    }
  }

  async function handleSubmitToProduction(examId: string) {
    const includeCredentials = prodCredExamId === examId;

    if (
      includeCredentials &&
      (!prodCreds.username.trim() || !prodCreds.password)
    ) {
      notify("Enter both Production username and password.", true);
      return;
    }

    setSyncingExamId(examId);
    try {
      const res = await fetch("/api/admin/sync/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId,
          ...(includeCredentials
            ? {
                prodUsername: prodCreds.username.trim(),
                prodPassword: prodCreds.password,
              }
            : {}),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (data.needsProductionCredentials) {
        setProdCredExamId(examId);
        notify(
          "Production credentials are required. Enter them below and submit again.",
          true
        );
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Transfer to Production failed.");
      }

      if (data.request) {
        setSyncRequests((prev) => [
          data.request as SyncRequestRow,
          ...prev.filter((item) => item.id !== data.request.id),
        ]);
      }

      setProdCredExamId(null);
      setProdCreds({ username: "", password: "" });
      notify(
        `Transfer submitted. Current status: ${data.request?.status || "PENDING"}. Awaiting Production Owner approval.`
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Transfer to Production failed.",
        true
      );
    } finally {
      setSyncingExamId(null);
    }
  }
  const visibleQuestions = questions.filter((q) => {
    if (filterSubject !== "ALL" && q.subject !== filterSubject) return false;
    if (
      searchQ &&
      !q.questionEn.toLowerCase().includes(searchQ.toLowerCase()) &&
      !q.topic.toLowerCase().includes(searchQ.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const totalQuestionPages = Math.max(
    1,
    Math.ceil(visibleQuestions.length / 30)
  );
  const currentQuestionPage = Math.min(questionPage, totalQuestionPages);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-[#0B2545] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
            <ShieldCheck className="w-4 h-4" />
            <span>{t("Mentor Administration Panel", "मेंटोर प्रबंधन पैनल")}</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">
            {t("Manage Question Bank, Mocks & Cadet Settings", "प्रश्न बैंक, मॉक टेस्ट और कैडेट सेटिंग्स प्रबंधित करें")}
          </h1>
        </div>
        <div className="flex items-center gap-4 bg-white/10 rounded-xl px-4 py-3 text-xs">
          <div>
            <div className="text-sky-200">{t("Questions", "कुल प्रश्न")}</div>
            <div className="text-lg font-bold">
              {loadedFlags.QUESTIONS
                ? questions.length
                : initialQuestionCount ?? questions.length}
            </div>
          </div>
          <div className="h-8 w-px bg-white/20" />
          <div>
            <div className="text-sky-200">{t("Exams", "कुल परीक्षाएँ")}</div>
            <div className="text-lg font-bold">
              {loadedFlags.EXAMS
                ? exams.length
                : initialExamCount ?? exams.length}
            </div>
          </div>
          <div className="h-8 w-px bg-white/20" />
          <div>
            <div className="text-sky-200">{t("Cadet Avg", "कैडेट औसत")}</div>
            <div className="text-lg font-bold">{cadetStats?.avgPercentage ?? 0}%</div>
          </div>
        </div>
      </section>

      {/* Alerts */}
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

      {/* Automatic Content Sync Status Panel */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#0B2545] text-sm">
              <CloudUpload className="w-4 h-4 text-sky-600" />
              {isProductionRuntime
                ? t("Vercel Production Sync Ledger", "वर्सेल प्रोडक्शन सिंक स्थिति")
                : t("Auto-Sync to Vercel Production", "वर्सेल प्रोडक्शन ऑटो-सिंक")}
            </span>

            {contentSyncStatus ? (
              <>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                  {t("Synced", "सिंक पूर्ण")}: {contentSyncStatus.summary.synced}
                </span>
                {contentSyncStatus.summary.pending > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-semibold">
                    {t("Pending", "लंबित")}: {contentSyncStatus.summary.pending}
                  </span>
                )}
                {contentSyncStatus.summary.syncing > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-semibold">
                    {t("Syncing", "सिंक हो रहा")}: {contentSyncStatus.summary.syncing}
                  </span>
                )}
                {contentSyncStatus.summary.failed > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-semibold inline-flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {t("Failed", "विफल")}: {contentSyncStatus.summary.failed}
                  </span>
                )}
                <span className="text-slate-500">
                  {contentSyncStatus.summary.lastSyncedAt
                    ? t(
                        `Last sync: ${new Date(
                          contentSyncStatus.summary.lastSyncedAt
                        ).toLocaleString()}`,
                        `अंतिम सिंक: ${new Date(
                          contentSyncStatus.summary.lastSyncedAt
                        ).toLocaleString()}`
                      )
                    : t("No content synced yet", "अभी तक कोई सिंक नहीं")}
                </span>
              </>
            ) : (
              <span className="text-slate-500">
                {loadingSyncStatus
                  ? t("Checking sync queue...", "सिंक स्थिति जांची जा रही है...")
                  : t("Ready", "तैयार")}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isProductionRuntime && (
              <button
                type="button"
                onClick={() => void flushPendingSyncQueue(false)}
                disabled={flushingContentSync}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-xs font-semibold disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${flushingContentSync ? "animate-spin" : ""}`}
                />
                <span>
                  {flushingContentSync
                    ? t("Syncing...", "सिंक हो रहा...")
                    : t("Sync / Retry Now", "अभी सिंक / पुनः प्रयास करें")}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowSyncDetails((v) => !v);
                void loadContentSyncStatus();
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
            >
              {showSyncDetails
                ? t("Hide Log", "लॉग छिपाएँ")
                : t("View Sync Log", "सिंक लॉग देखें")}
            </button>
          </div>
        </div>

        {showSyncDetails && (
          <div className="border-t border-slate-200 pt-3">
            {!contentSyncStatus || contentSyncStatus.items.length === 0 ? (
              <p className="text-xs text-slate-500">
                {t(
                  "No synchronization records yet. Creating or updating items in any of the 9 sections will appear here.",
                  "अभी तक कोई सिंक रिकॉर्ड नहीं है।"
                )}
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 text-xs">
                {contentSyncStatus.items.map((item) => (
                  <div
                    key={item.id}
                    className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-slate-800 mr-2">
                        [{item.entityType}]
                      </span>
                      <span className="text-slate-700 font-medium">
                        {item.title}
                      </span>
                      <span className="text-slate-400 ml-2">
                        by {item.actorUsername} ({item.actorRole})
                      </span>
                      {item.lastError && item.status === "FAILED" && (
                        <div className="text-rose-600 mt-0.5 break-all">
                          {item.lastError}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.retryCount > 0 && (
                        <span className="text-slate-400">
                          retries: {item.retryCount}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          item.status === "SYNCED"
                            ? "bg-emerald-50 text-emerald-700"
                            : item.status === "SYNCING"
                              ? "bg-sky-50 text-sky-700"
                              : item.status === "FAILED"
                                ? item.lastError?.startsWith("CONFLICT:")
                                  ? "bg-orange-100 text-orange-800"
                                  : "bg-rose-50 text-rose-700"
                                : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {item.status === "FAILED" &&
                        item.lastError?.startsWith("CONFLICT:")
                          ? "CONFLICT"
                          : item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border border-slate-200">
        {(
          [
            {
              key: "QUESTIONS",
              en: "Question Bank",
              hi: "प्रश्न बैंक",
              icon: BookPlus,
              visible: true,
            },
            {
              key: "EXAMS",
              en: "Tests & Sunday Mocks",
              hi: "परीक्षा व मॉक बिल्डर",
              icon: Calendar,
              visible: true,
            },
            {
              key: "MOTTO",
              en: "Motto & Facts",
              hi: "आदर्श वाक्य एवं तथ्य",
              icon: Flag,
              visible: userRole === "OWNER",
            },
            {
              key: "COMMANDS",
              en: "IAF Commands",
              hi: "वायु सेना कमान",
              icon: Flag,
              visible: userRole === "OWNER",
            },
            {
              key: "AIRCRAFT",
              en: "Aircraft & Missiles",
              hi: "विमान और मिसाइल",
              icon: ImageIcon,
              visible: userRole === "OWNER",
            },
            {
              key: "RANKS",
              en: "IAF Ranks",
              hi: "वायु सेना रैंक",
              icon: Flag,
              visible: userRole === "OWNER",
            },
            {
              key: "OPERATIONS",
              en: "Military Operations",
              hi: "सैन्य अभियान",
              icon: Flag,
              visible: userRole === "OWNER",
            },
            {
              key: "ROADMAP",
              en: "Career Roadmap",
              hi: "करियर मार्ग",
              icon: Target,
              visible: userRole === "OWNER",
            },
            {
              key: "SETTINGS",
              en: "Cadet Settings",
              hi: "कैडेट सेटिंग्स",
              icon: Settings,
              visible: true,
            },
          ] as const
        )
          .filter((item) => item.visible)
          .map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
                  tab === item.key
                    ? "bg-[#0B2545] text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t(item.en, item.hi)}</span>
              </button>
            );
          })}
      </div>

      {loadingTab === tab && (
        <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-semibold flex items-center gap-2">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          <span>{t("Loading section data...", "डेटा लोड हो रहा है...")}</span>
        </div>
      )}

      {/* QUESTIONS TAB */}
      {tab === "QUESTIONS" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Add Question & Bulk Import */}
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleAddQuestion}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-3"
            >
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-sky-600" />
                <span>{t("Add Bilingual MCQ", "नया द्विभाषी प्रश्न जोड़ें")}</span>
              </h2>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={qForm.subject}
                  onChange={(e) => setQForm({ ...qForm, subject: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
                >
                  {SUBJECT_LIST.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.labelEn}
                    </option>
                  ))}
                </select>
                <select
                  value={qForm.difficulty}
                  onChange={(e) =>
                    setQForm({ ...qForm, difficulty: e.target.value })
                  }
                  className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
                >
                  <option value="LEVEL_1">Level 1 · Foundation</option>
                  <option value="LEVEL_2">Level 2 · Intermediate</option>
                  <option value="LEVEL_3">Level 3 · Advanced</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Topic (e.g., Fractions)"
                  value={qForm.topic}
                  onChange={(e) => setQForm({ ...qForm, topic: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
                />
                <select
                  value={qForm.examTrack}
                  onChange={(e) =>
                    setQForm({ ...qForm, examTrack: e.target.value })
                  }
                  className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
                >
                  {Object.entries(EXAM_TRACKS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                required
                rows={2}
                placeholder="Question (English)"
                value={qForm.questionEn}
                onChange={(e) =>
                  setQForm({ ...qForm, questionEn: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                placeholder="प्रश्न (हिन्दी - वैकल्पिक)"
                value={qForm.questionHi}
                onChange={(e) =>
                  setQForm({ ...qForm, questionHi: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Option A (EN)"
                  value={qForm.optEn0}
                  onChange={(e) => setQForm({ ...qForm, optEn0: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="विकल्प A (हिन्दी)"
                  value={qForm.optHi0}
                  onChange={(e) => setQForm({ ...qForm, optHi0: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  required
                  placeholder="Option B (EN)"
                  value={qForm.optEn1}
                  onChange={(e) => setQForm({ ...qForm, optEn1: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="विकल्प B (हिन्दी)"
                  value={qForm.optHi1}
                  onChange={(e) => setQForm({ ...qForm, optHi1: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  required
                  placeholder="Option C (EN)"
                  value={qForm.optEn2}
                  onChange={(e) => setQForm({ ...qForm, optEn2: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="विकल्प C (हिन्दी)"
                  value={qForm.optHi2}
                  onChange={(e) => setQForm({ ...qForm, optHi2: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  required
                  placeholder="Option D (EN)"
                  value={qForm.optEn3}
                  onChange={(e) => setQForm({ ...qForm, optEn3: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="विकल्प D (हिन्दी)"
                  value={qForm.optHi3}
                  onChange={(e) => setQForm({ ...qForm, optHi3: e.target.value })}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Correct Option
                </label>
                <select
                  value={qForm.correctOption}
                  onChange={(e) =>
                    setQForm({ ...qForm, correctOption: Number(e.target.value) })
                  }
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
                >
                  <option value={0}>Option A</option>
                  <option value={1}>Option B</option>
                  <option value={2}>Option C</option>
                  <option value={3}>Option D</option>
                </select>
              </div>

              <input
                placeholder="Explanation (English)"
                value={qForm.explanationEn}
                onChange={(e) =>
                  setQForm({ ...qForm, explanationEn: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
              <input
                placeholder="व्याख्या (हिन्दी)"
                value={qForm.explanationHi}
                onChange={(e) =>
                  setQForm({ ...qForm, explanationHi: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
              <ExplanationImagePicker
                value={qForm.explanationImage}
                onChange={(value) =>
                  setQForm((prev) => ({ ...prev, explanationImage: value }))
                }
                onSelectFile={(file) =>
                  void handleExplanationFileSelect(file, (url) =>
                    setQForm((prev) => ({ ...prev, explanationImage: url }))
                  )
                }
              />

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-xs font-semibold"
              >
                {t("Save Question", "प्रश्न सहेजें")}
              </button>
            </form>

            {/* Bulk JSON Importer */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <FileJson className="w-4 h-4 text-sky-600" />
                  <span>{t("Bulk Import (JSON)", "बल्क प्रश्न अपलोड (JSON)")}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setBulkJson(SAMPLE_BULK_JSON)}
                  className="text-xs font-semibold text-sky-700 hover:underline"
                >
                  Load Template
                </button>
              </div>
              <textarea
                rows={5}
                value={bulkJson}
                onChange={(e) => setBulkJson(e.target.value)}
                placeholder="Paste JSON array of questions here..."
                className="w-full border border-slate-300 rounded-lg p-2.5 font-mono text-[11px]"
              />
              <button
                type="button"
                onClick={handleBulkImport}
                className="w-full py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
              >
                {t("Import Questions", "प्रश्न इम्पोर्ट करें")}
              </button>
            </div>
          </div>

          {/* Question List */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900 text-base">
                {t("Question Bank", "प्रश्न संग्रह")} ({visibleQuestions.length})
              </h2>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={t("Search topic/text...", "खोजें...")}
                  value={searchQ}
                  onChange={(e) => {
                    setSearchQ(e.target.value);
                    setQuestionPage(1);
                  }}
                  className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                />
                <select
                  value={filterSubject}
                  onChange={(e) => {
                    setFilterSubject(e.target.value);
                    setQuestionPage(1);
                  }}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option value="ALL">All Subjects</option>
                  {SUBJECT_LIST.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.shortEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
              {visibleQuestions
                .slice((currentQuestionPage - 1) * 30, currentQuestionPage * 30)
                .map((q) => {
                const sMeta = SUBJECTS[q.subject as SubjectCode];
                const dMeta = DIFFICULTIES[q.difficulty as DifficultyCode];
                return (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-xl border border-slate-200 hover:border-sky-300 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {sMeta && (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${sMeta.accentBg} ${sMeta.accentText} ${sMeta.accentBorder}`}
                          >
                            {sMeta.shortEn}
                          </span>
                        )}
                        {dMeta && (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-medium border ${dMeta.badgeClass}`}
                          >
                            {dMeta.labelEn}
                          </span>
                        )}
                        <span className="text-[11px] text-slate-500">
                          {q.topic}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(q)}
                          className="text-slate-400 hover:text-sky-600 p-1"
                          title="Edit Question"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                          title="Delete Question"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-slate-900">
                      {q.questionEn}
                    </p>
                    <p className="text-xs text-slate-500">{q.questionHi}</p>
                    <div className="text-[11px] text-emerald-700 font-semibold">
                      Ans: {String.fromCharCode(65 + q.correctOption)}.{" "}
                      {q.optionsEn[q.correctOption]}
                    </div>
                  </div>
                );
              })}
            </div>
            {visibleQuestions.length > 30 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100 text-xs text-slate-600">
                <span>
                  Showing {(currentQuestionPage - 1) * 30 + 1}–
                  {Math.min(currentQuestionPage * 30, visibleQuestions.length)} of{" "}
                  {visibleQuestions.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentQuestionPage <= 1}
                    onClick={() =>
                      setQuestionPage(Math.max(1, currentQuestionPage - 1))
                    }
                    className="px-3 py-1 rounded-lg border border-slate-300 font-semibold disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span>
                    Page {currentQuestionPage} of {totalQuestionPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentQuestionPage >= totalQuestionPages}
                    onClick={() =>
                      setQuestionPage(
                        Math.min(totalQuestionPages, currentQuestionPage + 1)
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
        </div>
      )}

      {/* EXAMS TAB */}
      {tab === "EXAMS" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateExam}
            className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit"
          >
            <h2 className="font-bold text-slate-900">
              {t("Create Configurable Exam / Mock", "कॉन्फ़िगर करने योग्य परीक्षा / मॉक बनाएँ")}
            </h2>
            <p className="text-xs text-slate-500">
              {t(
                "Configure positive/negative marking and exam track (Foundation 6–12, NDA, Agniveer Vayu, AFCAT).",
                "सकारात्मक और नकारात्मक अंक निर्धारण (+1 / 0 या नकारात्मक अंकन) और परीक्षा स्तर चुनें।"
              )}
            </p>

            <input
              required
              placeholder="Exam Title (English)"
              value={eForm.titleEn}
              onChange={(e) => setEForm({ ...eForm, titleEn: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <input
              placeholder="परीक्षा का शीर्षक (हिन्दी)"
              value={eForm.titleHi}
              onChange={(e) => setEForm({ ...eForm, titleHi: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={eForm.type}
                onChange={(e) => setEForm({ ...eForm, type: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {Object.entries(EXAM_TYPES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.labelEn}
                  </option>
                ))}
              </select>

              <select
                value={eForm.examTrack}
                onChange={(e) => {
                  const track = e.target.value as ExamTrackCode;
                  const meta = EXAM_TRACKS[track];
                  setEForm({
                    ...eForm,
                    examTrack: track,
                    marksPerCorrect: meta.defaultMarks,
                    negativeMarks: meta.defaultNeg,
                  });
                }}
                className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {Object.entries(EXAM_TRACKS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {eForm.type === "SUBJECT" ? (
                <select
                  value={eForm.subjectFilter || "HINDI"}
                  onChange={(e) =>
                    setEForm({ ...eForm, subjectFilter: e.target.value })
                  }
                  className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
                >
                  {SUBJECT_LIST.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.labelEn} ({s.labelHi})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-[11px] text-slate-600 flex items-center font-medium">
                  {t(
                    `Selected Subjects (${eForm.selectedSubjects.length})`,
                    `चयनित विषय (${eForm.selectedSubjects.length})`
                  )}
                </div>
              )}

              <select
                value={eForm.difficulty}
                onChange={(e) =>
                  setEForm({ ...eForm, difficulty: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              >
                <option value="PROGRESSIVE">Progressive (L1 → L3)</option>
                <option value="LEVEL_1">Level 1 · Foundation</option>
                <option value="LEVEL_2">Level 2 · Intermediate</option>
                <option value="LEVEL_3">Level 3 · Advanced</option>
              </select>
            </div>

            {eForm.type !== "SUBJECT" && (
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-700">
                  {t(
                    "Include Subjects (check Hindi to include Hindi MCQs):",
                    "शामिल किए जाने वाले विषय चुनें (हिंदी प्रश्न शामिल करने हेतु हिंदी चुनें):"
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SUBJECT_LIST.map((s) => {
                    const checked = eForm.selectedSubjects.includes(s.code);
                    return (
                      <button
                        key={s.code}
                        type="button"
                        onClick={() => toggleExamSubject(s.code)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition ${
                          checked
                            ? "bg-[#0B2545] text-white border-[#0B2545]"
                            : "bg-white text-slate-600 border-slate-300"
                        }`}
                      >
                        {checked ? "✓ " : ""}
                        {s.shortEn} ({s.shortHi})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-600 block mb-1">
                  Minutes
                </label>
                <input
                  type="number"
                  min={5}
                  value={eForm.durationMinutes}
                  onChange={(e) =>
                    setEForm({ ...eForm, durationMinutes: Number(e.target.value) })
                  }
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-600 block mb-1">
                  +Marks
                </label>
                <input
                  type="number"
                  step="0.25"
                  min={0.25}
                  value={eForm.marksPerCorrect}
                  onChange={(e) =>
                    setEForm({ ...eForm, marksPerCorrect: Number(e.target.value) })
                  }
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-600 block mb-1">
                  -Negative
                </label>
                <input
                  type="number"
                  step="0.25"
                  min={0}
                  value={eForm.negativeMarks}
                  onChange={(e) =>
                    setEForm({ ...eForm, negativeMarks: Number(e.target.value) })
                  }
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-600 block mb-1">
                  Questions Count
                </label>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={eForm.autoPickCount}
                  onChange={(e) =>
                    setEForm({ ...eForm, autoPickCount: Number(e.target.value) })
                  }
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-600 block mb-1">
                  Scheduled Date
                </label>
                <input
                  type="date"
                  value={eForm.scheduledDate}
                  onChange={(e) =>
                    setEForm({ ...eForm, scheduledDate: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-xs font-semibold"
            >
              {t("Build & Publish Exam", "परीक्षा बनाएं व प्रकाशित करें")}
            </button>
          </form>

          {/* Existing Exams */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-bold text-slate-900">
              {t("Configured Examinations", "कॉन्फ़िगर की गई परीक्षाएँ")} ({exams.length})
            </h2>
            {!isProductionRuntime && (
              <button
                type="button"
                onClick={refreshSyncRequests}
                disabled={refreshingSync}
                className="px-3 py-2 rounded-lg text-xs font-semibold border border-sky-200 text-sky-700 hover:bg-sky-50 disabled:opacity-50"
              >
                <RefreshCw className={`inline w-3.5 h-3.5 mr-1 ${refreshingSync ? "animate-spin" : ""}`} />
                {refreshingSync ? "Refreshing..." : "Refresh Production Status"}
              </button>
            )}
            <div className="space-y-2.5">
              {exams.map((ex) => (
                <div
                  key={ex.id}
                  className="p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 font-semibold">
                        {EXAM_TYPES[ex.type as ExamTypeCode]?.labelEn || ex.type}
                      </span>
                      <span className="text-slate-500">
                        {EXAM_TRACKS[ex.examTrack as ExamTrackCode]?.labelEn ||
                          ex.examTrack}
                      </span>
                      <span className="text-slate-500">
                        · {ex.questionCount} Qs · {ex.durationMinutes}m · +
                        {ex.marksPerCorrect}/-{ex.negativeMarks}
                      </span>
                    </div>
                    <div className="font-semibold text-sm text-slate-900 mt-1">
                      {ex.titleEn}
                    </div>
                    <div className="text-xs text-slate-500">
                      {ex.scheduledDate ? `Scheduled: ${ex.scheduledDate} · ` : ""}
                      Attempts: {ex.attemptCount}
                    </div>

                    {(() => {
                      const syncRequest = syncRequests.find(
                        (request) => request.sourceExamId === ex.id
                      );
                      return (
                        <div className="mt-3 space-y-2">
                          {syncRequest && (
                            <div className="text-xs rounded-lg bg-slate-50 border border-slate-200 p-2">
                              <div className="font-semibold text-slate-700">
                                Production Status: {syncRequest.status}
                              </div>
                              {syncRequest.errorMessage && (
                                <div className="text-rose-600 mt-1">
                                  {syncRequest.errorMessage}
                                </div>
                              )}
                              {syncRequest.publishedAt && (
                                <div className="text-slate-500 mt-1">
                                  Published: {new Date(syncRequest.publishedAt).toLocaleString()}
                                </div>
                              )}
                            </div>
                          )}

                          {!isProductionRuntime && canCreateExams && (
                            <div className="space-y-2">

                              {prodCredExamId === ex.id && (
                                <div className="max-w-sm rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2">
                                  <p className="text-xs font-semibold text-amber-900">
                                    Production credentials required
                                  </p>
                                  <input
                                    type="text"
                                    autoComplete="username"
                                    placeholder="Production username"
                                    value={prodCreds.username}
                                    onChange={(e) =>
                                      setProdCreds((prev) => ({
                                        ...prev,
                                        username: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                  />
                                  <input
                                    type="password"
                                    autoComplete="current-password"
                                    placeholder="Production password"
                                    value={prodCreds.password}
                                    onChange={(e) =>
                                      setProdCreds((prev) => ({
                                        ...prev,
                                        password: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleSubmitToProduction(ex.id)}
                                    disabled={syncingExamId === ex.id}
                                    className="px-3 py-2 rounded-lg text-xs font-semibold bg-amber-700 text-white disabled:opacity-50"
                                  >
                                    {syncingExamId === ex.id
                                      ? "Sending..."
                                      : "Submit with Credentials"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setProdCredExamId(null);
                                      setProdCreds({ username: "", password: "" });
                                    }}
                                    className="ml-2 text-xs text-slate-600 underline"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSubmitToProduction(ex.id)}
                      disabled={syncingExamId === ex.id || ex.questionCount === 0}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      {syncingExamId === ex.id
                        ? "Sending..."
                        : "Send to Production"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(ex)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        ex.isPublished
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {ex.isPublished ? "Published" : "Draft"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteExam(ex.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AIRCRAFT & MISSILES TAB - OWNER ONLY */}
      {userRole === "OWNER" && tab === "AIRCRAFT" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveIafKnowledge}
            className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900">
                {editingIafItemId
                  ? isMissileCategory(iafCategory)
                    ? "Edit Missile Entry"
                    : "Edit Aircraft Entry"
                  : isMissileCategory(iafCategory)
                    ? "Add Missile Entry"
                    : "Add Aircraft Entry"}
              </h2>
              {editingIafItemId && (
                <button
                  type="button"
                  onClick={resetIafForm}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
              <select
                required
                value={iafCategory}
                onChange={(e) =>
                  handleSelectIafCategory(e.target.value as IafKnowledgeCategory)
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              >
                {IAF_KNOWLEDGE_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {!isMissileCategory(iafCategory) ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Name (English)</label>
                    <input
                      required
                      value={aircraftForm.nameEn}
                      onChange={(e) =>
                        setAircraftForm({ ...aircraftForm, nameEn: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      placeholder="Aircraft name"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Name (Hindi)</label>
                    <input
                      required
                      value={aircraftForm.nameHi}
                      onChange={(e) =>
                        setAircraftForm({ ...aircraftForm, nameHi: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      placeholder="विमान का नाम"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Country of Origin</label>
                  <input
                    value={aircraftForm.origin}
                    onChange={(e) =>
                      setAircraftForm({ ...aircraftForm, origin: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    placeholder="e.g. India"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Role / Description (English)</label>
                  <textarea
                    required
                    rows={2}
                    value={aircraftForm.roleEn}
                    onChange={(e) =>
                      setAircraftForm({ ...aircraftForm, roleEn: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">भूमिका / विवरण (Hindi)</label>
                  <textarea
                    required
                    rows={2}
                    value={aircraftForm.roleHi}
                    onChange={(e) =>
                      setAircraftForm({ ...aircraftForm, roleHi: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Key Fact (English)</label>
                  <textarea
                    rows={2}
                    value={aircraftForm.factEn}
                    onChange={(e) =>
                      setAircraftForm({ ...aircraftForm, factEn: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">मुख्य जानकारी (Hindi)</label>
                  <textarea
                    rows={2}
                    value={aircraftForm.factHi}
                    onChange={(e) =>
                      setAircraftForm({ ...aircraftForm, factHi: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                {/* A-G: Extended Aircraft Information */}
                {AIRCRAFT_FORM_SECTIONS.map((section) => (
                  <section
                    key={section.title}
                    className="border border-slate-200 rounded-xl p-3 space-y-3"
                  >
                    <h3 className="text-sm font-bold text-[#0B2545]">
                      {section.title}
                    </h3>

                    <div className="grid grid-cols-1 gap-3">
                      {section.fields.map((field) => (
                        <div key={field.key}>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            {field.label}
                          </label>

                          {field.multiline ? (
                            <textarea
                              rows={3}
                              value={aircraftForm[field.key]}
                              onChange={(e) =>
                                setAircraftForm({
                                  ...aircraftForm,
                                  [field.key]: e.target.value,
                                })
                              }
                              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                            />
                          ) : (
                            <input
                              type="text"
                              value={aircraftForm[field.key]}
                              onChange={(e) =>
                                setAircraftForm({
                                  ...aircraftForm,
                                  [field.key]: e.target.value,
                                })
                              }
                              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    {section.title.startsWith("G.") && (
                      <p className="text-xs text-slate-500">
                        Enter only a general, educational and non-operational overview.
                        Avoid specific weapon models, operational procedures or deployment details.
                      </p>
                    )}
                  </section>
                ))}
              </>
            ) : (
              <>
                <section className="border border-slate-200 rounded-xl p-3 space-y-3">
                  <h3 className="text-sm font-bold text-[#0B2545]">
                    Basic Information
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Name (English)
                      </label>
                      <input
                        required
                        value={missileForm.nameEn}
                        onChange={(e) =>
                          setMissileForm({ ...missileForm, nameEn: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                        placeholder="Missile name"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Name (Hindi)
                      </label>
                      <input
                        required
                        value={missileForm.nameHi}
                        onChange={(e) =>
                          setMissileForm({ ...missileForm, nameHi: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                        placeholder="मिसाइल का नाम"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Missile Category
                      </label>
                      <input
                        type="text"
                        value={missileForm.missileCategory}
                        onChange={(e) =>
                          setMissileForm({
                            ...missileForm,
                            missileCategory: e.target.value,
                          })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                        placeholder="e.g. Cruise Missile, Air-to-Air, SAM"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Country of Origin
                      </label>
                      <input
                        type="text"
                        value={missileForm.origin}
                        onChange={(e) =>
                          setMissileForm({ ...missileForm, origin: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                        placeholder="e.g. India"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Developer / Manufacturer
                      </label>
                      <input
                        type="text"
                        value={missileForm.developerManufacturer}
                        onChange={(e) =>
                          setMissileForm({
                            ...missileForm,
                            developerManufacturer: e.target.value,
                          })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                        placeholder="e.g. DRDO / BDL"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Full Official Name
                      </label>
                      <input
                        type="text"
                        value={missileForm.officialName}
                        onChange={(e) =>
                          setMissileForm({
                            ...missileForm,
                            officialName: e.target.value,
                          })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                        placeholder="Official designation"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Role / Description (English)
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={missileForm.roleEn}
                      onChange={(e) =>
                        setMissileForm({ ...missileForm, roleEn: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      भूमिका / विवरण (Hindi)
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={missileForm.roleHi}
                      onChange={(e) =>
                        setMissileForm({ ...missileForm, roleHi: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Key Fact (English)
                    </label>
                    <textarea
                      rows={2}
                      value={missileForm.factEn}
                      onChange={(e) =>
                        setMissileForm({ ...missileForm, factEn: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      मुख्य जानकारी (Hindi)
                    </label>
                    <textarea
                      rows={2}
                      value={missileForm.factHi}
                      onChange={(e) =>
                        setMissileForm({ ...missileForm, factHi: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </section>

                {/* A-E: Extended Educational Missile Sections */}
                {MISSILE_FORM_SECTIONS.map((section) => (
                  <section
                    key={section.title}
                    className="border border-slate-200 rounded-xl p-3 space-y-3"
                  >
                    <h3 className="text-sm font-bold text-[#0B2545]">
                      {section.title}
                    </h3>

                    <div className="grid grid-cols-1 gap-3">
                      {section.fields.map((field) => (
                        <div key={field.key}>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            {field.label}
                          </label>

                          {field.options ? (
                            <select
                              value={missileForm[field.key]}
                              onChange={(e) =>
                                setMissileForm({
                                  ...missileForm,
                                  [field.key]: e.target.value,
                                })
                              }
                              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                            >
                              <option value="">Select service branch...</option>
                              {field.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                              {missileForm[field.key] &&
                                !field.options.includes(missileForm[field.key]) && (
                                  <option value={missileForm[field.key]}>
                                    {missileForm[field.key]}
                                  </option>
                                )}
                            </select>
                          ) : field.multiline ? (
                            <textarea
                              rows={3}
                              value={missileForm[field.key]}
                              onChange={(e) =>
                                setMissileForm({
                                  ...missileForm,
                                  [field.key]: e.target.value,
                                })
                              }
                              placeholder={field.placeholder}
                              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                            />
                          ) : (
                            <input
                              type="text"
                              value={missileForm[field.key]}
                              onChange={(e) =>
                                setMissileForm({
                                  ...missileForm,
                                  [field.key]: e.target.value,
                                })
                              }
                              placeholder={field.placeholder}
                              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    {section.educationalNote && (
                      <p className="text-xs text-slate-500">
                        Enter only general, educational, and non-operational
                        information. Avoid classified specifications or
                        operational deployment details.
                      </p>
                    )}
                  </section>
                ))}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {isMissileCategory(iafCategory)
                  ? "Missile Photos (Select Multiple)"
                  : "Aircraft Photos (Select Multiple)"}
              </label>
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);

                  if (files.length > 10) {
                    notify("Please select a maximum of 10 photos at a time.", true);
                    e.target.value = "";
                    setIafImageFiles([]);
                    return;
                  }

                  const oversizedFile = files.find(
                    (file) => file.size > 1.5 * 1024 * 1024
                  );

                  if (oversizedFile) {
                    notify(`${oversizedFile.name} exceeds the 1.5 MB limit.`, true);
                    e.target.value = "";
                    setIafImageFiles([]);
                    return;
                  }

                  setIafImageFiles(files);
                }}
                className="w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                PNG, JPG, WEBP or GIF. Maximum 10 photos, 1.5 MB each.
              </p>

              {iafImageFiles.length > 0 && (
                <div className="mt-2 space-y-1">
                  {iafImageFiles.map((file, index) => (
                    <p key={`${file.name}-${index}`} className="text-xs text-sky-700">
                      {index + 1}. {file.name}
                    </p>
                  ))}
                </div>
              )}

              {editingIafItemId && (() => {
                const editingItem = iafKnowledgeItems.find(
                  (item) => item.id === editingIafItemId
                );

                if (!editingItem) return null;

                const existingPhotoUrls = [
                  ...(editingItem?.photos ?? []).map((photo) => photo.imageUrl),
                  ...(editingItem?.imageUrl ? [editingItem.imageUrl] : []),
                ].filter((url, index, all) => all.indexOf(url) === index);

                return existingPhotoUrls.length > 0 ? (
                  <div className="mt-3">
                    <p className="text-xs font-semibold text-slate-600 mb-2">
                      Currently Saved Photos ({existingPhotoUrls.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {existingPhotoUrls.map((url, index) => (
                        <img
                          key={`${editingItem.id}-existing-${index}`}
                          src={url}
                          alt={`${editingItem.nameEn} saved photo ${index + 1}`}
                          className="w-20 h-20 object-cover rounded-lg border border-slate-200"
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-emerald-700 mt-2">
                      Existing photos are preserved. New photos will be added.
                    </p>
                  </div>
                ) : null;
              })()}
            </div>

            <button
              type="submit"
              className="w-full px-5 py-2.5 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-sm font-semibold"
            >
              {editingIafItemId
                ? isMissileCategory(iafCategory)
                  ? "Update Missile Entry"
                  : "Update Aircraft Entry"
                : isMissileCategory(iafCategory)
                  ? "Save Missile Entry"
                  : "Save Aircraft Entry"}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-bold text-slate-900">Saved Aircraft & Missiles</h2>
              <span className="text-xs text-slate-500">{iafKnowledgeItems.length} entries</span>
            </div>

            {iafKnowledgeItems.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-10">
                No custom entries yet. Add the first entry using the form.
              </p>
            ) : (
              <div className="space-y-3">
                {iafKnowledgeItems.map((item) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3"
                  >
                    {(() => {
                      const photoUrls = [
                        ...(item.photos ?? []).map((photo) => photo.imageUrl),
                        ...(item.imageUrl ? [item.imageUrl] : []),
                      ].filter((url, index, all) => all.indexOf(url) === index);

                      return photoUrls.length > 0 ? (
                        <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:max-w-64">
                          {photoUrls.map((url, index) => (
                            <img
                              key={`${item.id}-photo-${index}`}
                              src={url}
                              alt={`${item.nameEn} photo ${index + 1}`}
                              title={`${item.nameEn} photo ${index + 1}`}
                              className="w-20 h-20 object-cover rounded-lg bg-slate-100"
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="w-full sm:w-24 h-24 rounded-lg bg-slate-100 flex items-center justify-center">
                          <ImageIcon className="w-7 h-7 text-slate-400" />
                        </div>
                      );
                    })()}

                    <div className="flex flex-wrap gap-2 w-full">
                      {(item.photos ?? []).map((photo, index) => (
                        <div
                          key={photo.id}
                          className="flex items-center gap-1"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewIafPhoto({
                                url: photo.imageUrl,
                                title: `${item.nameEn} photo ${index + 1}`,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View {index + 1}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleDeleteIafPhoto(
                                item.id,
                                photo.id,
                                item.nameEn
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        </div>
                      ))}

                      {item.imageUrl &&
                        !(item.photos ?? []).some(
                          (photo) => photo.imageUrl === item.imageUrl
                        ) && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewIafPhoto({
                                  url: item.imageUrl!,
                                  title: `${item.nameEn} legacy photo`,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteIafPhoto(
                                  item.id,
                                  "legacy",
                                  item.nameEn
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          </div>
                        )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900">{item.nameEn}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            isMissileCategory(item.category)
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-sky-50 text-sky-800 border border-sky-200"
                          }`}
                        >
                          {isMissileCategory(item.category) ? "Missile" : "Aircraft"}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">{item.nameHi}</p>
                      <p className="text-xs text-sky-700 mt-1">
                        {item.category} · {item.origin || "Origin not specified"}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditIafKnowledge(item)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDeleteIafKnowledge(item.id, item.category)
                        }
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {previewIafPhoto && (
            <div
              className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4"
              onClick={() => setPreviewIafPhoto(null)}
            >
              <div
                className="relative bg-white rounded-xl p-4 max-w-5xl w-full max-h-[90vh]"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h3 className="font-bold text-slate-900">
                    {previewIafPhoto.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setPreviewIafPhoto(null)}
                    className="p-2 rounded-lg bg-slate-100 text-slate-700"
                    aria-label="Close photo preview"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="overflow-auto max-h-[75vh] flex justify-center">
                  <img
                    src={previewIafPhoto.url}
                    alt={previewIafPhoto.title}
                    className="max-w-full max-h-[70vh] object-contain rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      {/* MOTTO & FACTS TAB - OWNER ONLY */}
      {userRole === "OWNER" && tab === "MOTTO" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveOverview}
            className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900">
                {editingOverviewItemId ? "Edit Motto & Facts Item" : "Add Motto & Facts Item"}
              </h2>
              {editingOverviewItemId && (
                <button
                  type="button"
                  onClick={resetOverviewForm}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Title (English)
              </label>
              <input
                required
                value={overviewForm.titleEn}
                onChange={(e) => setOverviewForm({ ...overviewForm, titleEn: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                placeholder="Official Motto"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Title (Hindi)
              </label>
              <input
                required
                value={overviewForm.titleHi}
                onChange={(e) => setOverviewForm({ ...overviewForm, titleHi: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                placeholder="आधिकारिक आदर्श वाक्य"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Content (English)
              </label>
              <textarea
                required
                rows={4}
                value={overviewForm.contentEn}
                onChange={(e) => setOverviewForm({ ...overviewForm, contentEn: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                placeholder="Enter the English explanation or facts..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Content (Hindi)
              </label>
              <textarea
                required
                rows={4}
                value={overviewForm.contentHi}
                onChange={(e) => setOverviewForm({ ...overviewForm, contentHi: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                placeholder="हिंदी में जानकारी लिखें..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Sanskrit Text (Optional)
              </label>
              <textarea
                rows={2}
                value={overviewForm.sanskritText}
                onChange={(e) => setOverviewForm({ ...overviewForm, sanskritText: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                placeholder="नभः स्पृशं दीप्तम्"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Display Order
              </label>
              <input
                type="number"
                value={overviewForm.sortOrder}
                onChange={(e) => setOverviewForm({ ...overviewForm, sortOrder: Number(e.target.value) })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={overviewForm.isActive}
                onChange={(e) => setOverviewForm({ ...overviewForm, isActive: e.target.checked })}
                className="rounded border-slate-300"
              />
              Active / Visible in IAF Hub
            </label>

            <button
              type="submit"
              className="w-full px-5 py-2.5 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-sm font-semibold"
            >
              {editingOverviewItemId ? "Update Item" : "Save Motto & Facts Item"}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-bold text-slate-900">Saved Motto & Facts</h2>
              <span className="text-xs text-slate-500">
                {iafOverviewItems.length} items
              </span>
            </div>

            {iafOverviewItems.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-10">
                No Motto & Facts items yet. Add the first item using the form.
              </p>
            ) : (
              <div className="space-y-3">
                {iafOverviewItems.map((item) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900">{item.titleEn}</h3>
                        <p className="text-sm text-slate-600">{item.titleHi}</p>
                        <p className="text-xs text-slate-400 mt-1">
                          Display order: {item.sortOrder}
                        </p>
                      </div>
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        item.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {item.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 whitespace-pre-wrap">
                      {item.contentEn}
                    </p>
                    <p className="text-sm text-slate-600 whitespace-pre-wrap">
                      {item.contentHi}
                    </p>
                    {item.sanskritText && (
                      <p className="text-sm text-indigo-700 font-medium">
                        {item.sanskritText}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => editOverviewItem(item)}
                        className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleOverview(item)}
                        className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold"
                      >
                        {item.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOverview(item.id)}
                        className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {/* IAF COMMANDS TAB - OWNER ONLY */}
      {userRole === "OWNER" && tab === "COMMANDS" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveIafCommand}
            className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                {editingIafCommandId ? "Edit IAF Command" : "Add IAF Command"}
              </h2>
              {editingIafCommandId && (
                <button
                  type="button"
                  onClick={resetIafCommandForm}
                  className="text-sm text-slate-600 underline"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Command Name (English)</label>
              <input
                required
                maxLength={500}
                value={iafCommandForm.nameEn}
                onChange={(e) => setIafCommandForm({ ...iafCommandForm, nameEn: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Command Name (Hindi)</label>
              <input
                required
                maxLength={500}
                value={iafCommandForm.nameHi}
                onChange={(e) => setIafCommandForm({ ...iafCommandForm, nameHi: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Headquarters (English)</label>
              <input
                required
                maxLength={500}
                value={iafCommandForm.hqEn}
                onChange={(e) => setIafCommandForm({ ...iafCommandForm, hqEn: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Headquarters (Hindi)</label>
              <input
                required
                maxLength={500}
                value={iafCommandForm.hqHi}
                onChange={(e) => setIafCommandForm({ ...iafCommandForm, hqHi: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Command Type (English)</label>
              <input
                required
                maxLength={500}
                value={iafCommandForm.typeEn}
                onChange={(e) => setIafCommandForm({ ...iafCommandForm, typeEn: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Command Type (Hindi)</label>
              <input
                required
                maxLength={500}
                value={iafCommandForm.typeHi}
                onChange={(e) => setIafCommandForm({ ...iafCommandForm, typeHi: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Display Order</label>
              <input
                type="number"
                min={0}
                max={100000}
                value={iafCommandForm.sortOrder}
                onChange={(e) => setIafCommandForm({
                  ...iafCommandForm,
                  sortOrder: Number(e.target.value),
                })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={iafCommandForm.isActive}
                onChange={(e) => setIafCommandForm({
                  ...iafCommandForm,
                  isActive: e.target.checked,
                })}
              />
              Active — visible in IAF Awareness Hub
            </label>

            <button
              type="submit"
              className="w-full bg-[#0B2545] text-white rounded-lg py-3 font-semibold"
            >
              {editingIafCommandId ? "Update Command" : "Add Command"}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-bold text-slate-900">
                Existing IAF Commands ({iafCommands.length})
              </h2>
              <button
                type="button"
                onClick={reloadIafCommands}
                className="text-sm text-sky-700 font-semibold"
              >
                Refresh
              </button>
            </div>

            {iafCommands.length === 0 ? (
              <p className="text-sm text-slate-500">No IAF Commands found.</p>
            ) : (
              <div className="space-y-3">
                {iafCommands.map((item) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-lg p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900">{item.nameEn}</h3>
                        <p className="text-sm text-slate-600">{item.nameHi}</p>
                      </div>
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        item.isActive
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {item.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700">
                      <strong>HQ:</strong> {item.hqEn} / {item.hqHi}
                    </p>
                    <p className="text-sm text-slate-700">
                      <strong>Type:</strong> {item.typeEn} / {item.typeHi}
                    </p>
                    <p className="text-xs text-slate-500">
                      Display order: {item.sortOrder}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => editIafCommand(item)}
                        className="px-3 py-2 rounded-lg bg-sky-100 text-sky-800 text-sm font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleIafCommand(item)}
                        className="px-3 py-2 rounded-lg bg-amber-100 text-amber-800 text-sm font-semibold"
                      >
                        {item.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteIafCommand(item.id)}
                        className="px-3 py-2 rounded-lg bg-rose-100 text-rose-800 text-sm font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* IAF OPERATIONS TAB - OWNER ONLY */}
      {userRole === "OWNER" && tab === "OPERATIONS" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveIafOperation}
            className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                {editingIafOperationId ? "Edit IAF Operation" : "Add IAF Operation"}
              </h2>
              {editingIafOperationId && (
                <button
                  type="button"
                  onClick={resetIafOperationForm}
                  className="text-sm text-slate-600 underline"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Service Category</label>
              <select
                value={iafOperationForm.category}
                onChange={(e) => setIafOperationForm({
                  ...iafOperationForm,
                  category: e.target.value,
                })}
                className="w-full border border-slate-300 rounded-lg p-2"
              >
                <option value="AIR_FORCE">Indian Air Force</option>
                <option value="ARMY">Indian Army</option>
                <option value="NAVY">Indian Navy</option>
                <option value="JOINT">Joint Operations</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Year</label>
              <input
                required
                maxLength={30}
                value={iafOperationForm.year}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, year: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Title (English)</label>
              <input
                required
                maxLength={300}
                value={iafOperationForm.titleEn}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, titleEn: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Title (Hindi)</label>
              <input
                required
                maxLength={300}
                value={iafOperationForm.titleHi}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, titleHi: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Description (English)</label>
              <textarea
                required
                maxLength={10000}
                rows={4}
                value={iafOperationForm.descEn}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, descEn: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Description (Hindi)</label>
              <textarea
                required
                maxLength={10000}
                rows={4}
                value={iafOperationForm.descHi}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, descHi: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

                        <div className="border-t pt-4 space-y-3">
              <h3 className="font-bold text-[#0B2545]">Operation Details</h3>
              <label className="block text-sm font-medium">Operation Type</label>
              <input value={iafOperationForm.operationCategory}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, operationCategory: e.target.value })}
                className="w-full border rounded-lg p-2" placeholder="HUMANITARIAN, RESCUE, etc." />
            </div>

            <div className="border-t pt-4 space-y-3">
              <h3 className="font-bold text-[#0B2545]">Background</h3>
              <label className="block text-sm">English</label>
              <textarea rows={3} value={iafOperationForm.backgroundEn}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, backgroundEn: e.target.value })}
                className="w-full border rounded-lg p-2" />
              <label className="block text-sm">Hindi</label>
              <textarea rows={3} value={iafOperationForm.backgroundHi}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, backgroundHi: e.target.value })}
                className="w-full border rounded-lg p-2" />
            </div>

            <div className="border-t pt-4 space-y-3">
              <h3 className="font-bold text-[#0B2545]">Objectives</h3>
              <label className="block text-sm">English</label>
              <textarea rows={3} value={iafOperationForm.objectiveEn}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, objectiveEn: e.target.value })}
                className="w-full border rounded-lg p-2" />
              <label className="block text-sm">Hindi</label>
              <textarea rows={3} value={iafOperationForm.objectiveHi}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, objectiveHi: e.target.value })}
                className="w-full border rounded-lg p-2" />
            </div>

            <div className="border-t pt-4 space-y-3">
              <h3 className="font-bold text-[#0B2545]">Historical Role & Significance</h3>
              <label className="block text-sm">Role (English)</label>
              <textarea rows={3} value={iafOperationForm.roleEn}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, roleEn: e.target.value })}
                className="w-full border rounded-lg p-2" />
              <label className="block text-sm">Role (Hindi)</label>
              <textarea rows={3} value={iafOperationForm.roleHi}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, roleHi: e.target.value })}
                className="w-full border rounded-lg p-2" />
              <label className="block text-sm">Significance (English)</label>
              <textarea rows={3} value={iafOperationForm.significanceEn}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, significanceEn: e.target.value })}
                className="w-full border rounded-lg p-2" />
              <label className="block text-sm">Significance (Hindi)</label>
              <textarea rows={3} value={iafOperationForm.significanceHi}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, significanceHi: e.target.value })}
                className="w-full border rounded-lg p-2" />
            </div>

            
            <div className="border-t pt-4 space-y-4">
              <h3 className="font-bold text-[#0B2545]">Historical Records</h3>

              <OperationJsonArrayEditor
                title="Important Facts"
                value={iafOperationForm.factsJson}
                onChange={(value) => setIafOperationForm((prev) => ({ ...prev, factsJson: value }))}
                fields={[
                  { key: "factEn", label: "Fact (English)", multiline: true },
                  { key: "factHi", label: "तथ्य (Hindi)", multiline: true },
                ]}
              />

              <OperationJsonArrayEditor
                title="Timeline / Dates"
                value={iafOperationForm.datesJson}
                onChange={(value) => setIafOperationForm((prev) => ({ ...prev, datesJson: value }))}
                fields={[
                  { key: "date", label: "Date / Year", placeholder: "Example: 1986" },
                  { key: "eventEn", label: "Event (English)", multiline: true },
                  { key: "eventHi", label: "घटना (Hindi)", multiline: true },
                ]}
              />

              <OperationJsonArrayEditor
                title="Notable People"
                value={iafOperationForm.heroesJson}
                onChange={(value) => setIafOperationForm((prev) => ({ ...prev, heroesJson: value }))}
                fields={[
                  { key: "nameEn", label: "Name (English)" },
                  { key: "nameHi", label: "नाम (Hindi)" },
                  { key: "designationEn", label: "Designation (English)" },
                  { key: "designationHi", label: "पदनाम (Hindi)" },
                  { key: "descriptionEn", label: "Description (English)", multiline: true },
                  { key: "descriptionHi", label: "विवरण (Hindi)", multiline: true },
                ]}
              />

              <OperationJsonArrayEditor
                title="Related Operations"
                value={iafOperationForm.relatedOperationsJson}
                onChange={(value) => setIafOperationForm((prev) => ({ ...prev, relatedOperationsJson: value }))}
                fields={[
                  { key: "titleEn", label: "Operation Name (English)" },
                  { key: "titleHi", label: "अभियान का नाम (Hindi)" },
                  { key: "year", label: "Year" },
                  { key: "descriptionEn", label: "Description (English)", multiline: true },
                  { key: "descriptionHi", label: "विवरण (Hindi)", multiline: true },
                ]}
              />
            </div>

            <div className="border-t pt-4 space-y-4">
              <h3 className="font-bold text-[#0B2545]">Media & References</h3>

              <div>
                <label className="block text-sm font-medium mb-1">Cover Image URL</label>
                <input
                  type="url"
                  value={iafOperationForm.coverImageUrl}
                  onChange={(e) => setIafOperationForm({ ...iafOperationForm, coverImageUrl: e.target.value })}
                  className="w-full border rounded-lg p-2"
                  placeholder="https://..."
                />
              </div>

              <OperationJsonArrayEditor
                title="Photo Gallery"
                value={iafOperationForm.galleryJson}
                onChange={(value) => setIafOperationForm((prev) => ({ ...prev, galleryJson: value }))}
                fields={[
                  { key: "imageUrl", label: "Image URL", placeholder: "https://..." },
                  { key: "captionEn", label: "Caption (English)" },
                  { key: "captionHi", label: "कैप्शन (Hindi)" },
                ]}
              />

              <OperationJsonArrayEditor
                title="Sources / References"
                value={iafOperationForm.sourcesJson}
                onChange={(value) => setIafOperationForm((prev) => ({ ...prev, sourcesJson: value }))}
                fields={[
                  { key: "title", label: "Source Title" },
                  { key: "url", label: "Source URL", placeholder: "https://..." },
                  { key: "description", label: "Description", multiline: true },
                ]}
              />
            </div>

<div className="border-t pt-4 space-y-3">
              <h3 className="font-bold text-[#0B2545]">Publishing Settings</h3>
              <label className="block text-sm">Status</label>
              <select value={iafOperationForm.status}
                onChange={(e) => setIafOperationForm({ ...iafOperationForm, status: e.target.value })}
                className="w-full border rounded-lg p-2">
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
              </select>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={iafOperationForm.isFeatured}
                  onChange={(e) => setIafOperationForm({ ...iafOperationForm, isFeatured: e.target.checked })} />
                Featured Operation
              </label>
            </div>
<div>
              <label className="block text-sm font-medium mb-1">Display Order</label>
              <input
                type="number"
                min={0}
                max={100000}
                value={iafOperationForm.sortOrder}
                onChange={(e) => setIafOperationForm({
                  ...iafOperationForm,
                  sortOrder: Number(e.target.value),
                })}
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={iafOperationForm.isActive}
                onChange={(e) => setIafOperationForm({
                  ...iafOperationForm,
                  isActive: e.target.checked,
                })}
              />
              Active — visible in IAF Awareness Hub
            </label>

            <button
              type="submit"
              className="w-full bg-[#0B2545] text-white rounded-lg py-3 font-semibold"
            >
              {editingIafOperationId ? "Update Operation" : "Add Operation"}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-bold text-slate-900">
                Existing IAF Operations ({iafOperations.length})
              </h2>
              <button
                type="button"
                onClick={reloadIafOperations}
                className="text-sm text-sky-700 font-semibold"
              >
                Refresh
              </button>
            </div>

            {iafOperations.length === 0 ? (
              <p className="text-sm text-slate-500">No IAF Operations found.</p>
            ) : (
              <div className="space-y-3">
                {iafOperations.map((item) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-lg p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-sky-700">{item.year}</p>
                        <h3 className="font-bold text-slate-900">{item.titleEn}</h3>
                        <p className="text-sm text-slate-600">{item.titleHi}</p>
                      </div>
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        item.isActive
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {item.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700">{item.descEn}</p>
                    <p className="text-sm text-slate-700">{item.descHi}</p>
                    <p className="text-xs text-slate-500">Display order: {item.sortOrder}</p>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => editIafOperation(item)}
                        className="px-3 py-2 rounded-lg bg-sky-100 text-sky-800 text-sm font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleIafOperation(item)}
                        className="px-3 py-2 rounded-lg bg-amber-100 text-amber-800 text-sm font-semibold"
                      >
                        {item.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteIafOperation(item.id)}
                        className="px-3 py-2 rounded-lg bg-rose-100 text-rose-800 text-sm font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* IAF RANKS TAB - OWNER ONLY */}
      {userRole === "OWNER" && tab === "RANKS" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveIafRank}
            className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                {editingIafRankId ? "Edit IAF Rank" : "Add IAF Rank"}
              </h2>
              {editingIafRankId && (
                <button type="button" onClick={resetIafRankForm}
                  className="text-sm text-slate-600 underline">
                  Cancel edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Rank Name (English)</label>
              <input required maxLength={200} value={iafRankForm.rankEn}
                onChange={(e) => setIafRankForm({ ...iafRankForm, rankEn: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2" />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Rank Name (Hindi)</label>
              <input required maxLength={200} value={iafRankForm.rankHi}
                onChange={(e) => setIafRankForm({ ...iafRankForm, rankHi: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2" />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select value={iafRankForm.category}
                onChange={(e) => setIafRankForm({ ...iafRankForm, category: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2">
                <option value="Officer">Officer</option>
                <option value="Airman">Airman</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Army Equivalent (English)</label>
              <input required maxLength={200} value={iafRankForm.equivalentEn}
                onChange={(e) => setIafRankForm({ ...iafRankForm, equivalentEn: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2" />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Display Order</label>
              <input type="number" min={0} max={100000} value={iafRankForm.sortOrder}
                onChange={(e) => setIafRankForm({ ...iafRankForm, sortOrder: Number(e.target.value) })}
                className="w-full border border-slate-300 rounded-lg p-2" />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={iafRankForm.isActive}
                onChange={(e) => setIafRankForm({ ...iafRankForm, isActive: e.target.checked })} />
              Active — visible in IAF Awareness Hub
            </label>

            <button type="submit"
              className="w-full bg-[#0B2545] text-white rounded-lg py-3 font-semibold">
              {editingIafRankId ? "Update Rank" : "Add Rank"}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-bold text-slate-900">
                Existing IAF Ranks ({iafRanks.length})
              </h2>
              <button type="button" onClick={reloadIafRanks}
                className="text-sm text-sky-700 font-semibold">
                Refresh
              </button>
            </div>

            {iafRanks.length === 0 ? (
              <p className="text-sm text-slate-500">No IAF Ranks found.</p>
            ) : (
              <div className="space-y-3">
                {iafRanks.map((item) => (
                  <div key={item.id}
                    className="border border-slate-200 rounded-lg p-4 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900">{item.rankEn}</h3>
                        <p className="text-sm text-slate-600">{item.rankHi}</p>
                      </div>
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        item.isActive
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {item.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">
                      <strong>Category:</strong> {item.category}
                    </p>
                    <p className="text-sm text-slate-700">
                      <strong>Army Equivalent:</strong> {item.equivalentEn}
                    </p>
                    <p className="text-xs text-slate-500">Display order: {item.sortOrder}</p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button type="button" onClick={() => editIafRank(item)}
                        className="px-3 py-2 rounded-lg bg-sky-100 text-sky-800 text-sm font-semibold">
                        Edit
                      </button>
                      <button type="button" onClick={() => handleToggleIafRank(item)}
                        className="px-3 py-2 rounded-lg bg-amber-100 text-amber-800 text-sm font-semibold">
                        {item.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button type="button" onClick={() => handleDeleteIafRank(item.id)}
                        className="px-3 py-2 rounded-lg bg-rose-100 text-rose-800 text-sm font-semibold">
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CAREER ROADMAP TAB - OWNER ONLY */}
      {userRole === "OWNER" && tab === "ROADMAP" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveIafRoadmap}
            className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                {editingIafRoadmapId
                  ? t("Edit Career Roadmap Item", "करियर मार्ग चरण संपादित करें")
                  : t("Add New Roadmap Item", "नया करियर मार्ग चरण जोड़ें")}
              </h2>
              {editingIafRoadmapId && (
                <button
                  type="button"
                  onClick={resetIafRoadmapForm}
                  className="text-sm text-slate-600 underline"
                >
                  {t("Cancel edit", "संपादन रद्द करें")}
                </button>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t("Career Stage / Title (English)", "करियर चरण / शीर्षक (English)")}
              </label>
              <input
                required
                maxLength={300}
                value={iafRoadmapForm.stageEn}
                onChange={(e) =>
                  setIafRoadmapForm({ ...iafRoadmapForm, stageEn: e.target.value })
                }
                placeholder="e.g., Stage 1 · Class 6–12 (Foundation)"
                className="w-full border border-slate-300 rounded-lg p-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t("Career Stage / Title (Hindi)", "करियर चरण / शीर्षक (हिंदी)")}
              </label>
              <input
                required
                maxLength={300}
                value={iafRoadmapForm.stageHi}
                onChange={(e) =>
                  setIafRoadmapForm({ ...iafRoadmapForm, stageHi: e.target.value })
                }
                placeholder="उदा., चरण 1 · कक्षा 6–12 (वर्तमान आधार)"
                className="w-full border border-slate-300 rounded-lg p-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t("Description (English)", "विवरण (English)")}
              </label>
              <textarea
                required
                rows={3}
                maxLength={5000}
                value={iafRoadmapForm.descEn}
                onChange={(e) =>
                  setIafRoadmapForm({ ...iafRoadmapForm, descEn: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t("Description (Hindi)", "विवरण (हिंदी)")}
              </label>
              <textarea
                required
                rows={3}
                maxLength={5000}
                value={iafRoadmapForm.descHi}
                onChange={(e) =>
                  setIafRoadmapForm({ ...iafRoadmapForm, descHi: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t("Eligibility", "पात्रता")}
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={iafRoadmapForm.eligibility}
                onChange={(e) =>
                  setIafRoadmapForm({ ...iafRoadmapForm, eligibility: e.target.value })
                }
                placeholder="Unmarried Indian citizens, branch eligibility..."
                className="w-full border border-slate-300 rounded-lg p-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t("Age Criteria", "आयु सीमा")}
              </label>
              <input
                maxLength={500}
                value={iafRoadmapForm.ageCriteria}
                onChange={(e) =>
                  setIafRoadmapForm({ ...iafRoadmapForm, ageCriteria: e.target.value })
                }
                placeholder="e.g., 16.5 to 19.5 years (NDA)"
                className="w-full border border-slate-300 rounded-lg p-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t("Educational Qualifications", "शैक्षिक योग्यता")}
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={iafRoadmapForm.educationQualification}
                onChange={(e) =>
                  setIafRoadmapForm({
                    ...iafRoadmapForm,
                    educationQualification: e.target.value,
                  })
                }
                placeholder="e.g., 10+2 with Physics & Mathematics..."
                className="w-full border border-slate-300 rounded-lg p-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t("Exams & Selection Process", "परीक्षा एवं चयन प्रक्रिया")}
              </label>
              <textarea
                rows={2}
                maxLength={2000}
                value={iafRoadmapForm.selectionProcess}
                onChange={(e) =>
                  setIafRoadmapForm({
                    ...iafRoadmapForm,
                    selectionProcess: e.target.value,
                  })
                }
                placeholder="e.g., UPSC NDA Written + 5-Day SSB + Medical..."
                className="w-full border border-slate-300 rounded-lg p-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t("Preparation Guidance", "तैयारी मार्गदर्शन")}
              </label>
              <textarea
                rows={3}
                maxLength={3000}
                value={iafRoadmapForm.preparationGuidance}
                onChange={(e) =>
                  setIafRoadmapForm({
                    ...iafRoadmapForm,
                    preparationGuidance: e.target.value,
                  })
                }
                placeholder="Study plan, NCERT/mock strategy, physical fitness..."
                className="w-full border border-slate-300 rounded-lg p-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">
                {t("Image / Illustration URL (optional)", "चित्र / इलस्ट्रेशन URL (वैकल्पिक)")}
              </label>
              <input
                maxLength={2048}
                value={iafRoadmapForm.imageUrl}
                onChange={(e) =>
                  setIafRoadmapForm({ ...iafRoadmapForm, imageUrl: e.target.value })
                }
                placeholder="https://... or /images/..."
                className="w-full border border-slate-300 rounded-lg p-2 text-sm"
              />
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>
                    {uploadingRoadmapImage
                      ? t("Uploading...", "अपलोड हो रहा है...")
                      : t("Upload Image", "चित्र अपलोड करें")}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    disabled={uploadingRoadmapImage}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      void handleRoadmapImageUpload(file);
                      e.target.value = "";
                    }}
                  />
                </label>
                {iafRoadmapForm.imageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setIafRoadmapForm({ ...iafRoadmapForm, imageUrl: "" })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                  >
                    {t("Clear image", "चित्र हटाएँ")}
                  </button>
                )}
              </div>
              {iafRoadmapForm.imageUrl && (
                <img
                  src={iafRoadmapForm.imageUrl}
                  alt="Career Roadmap preview"
                  className="max-h-32 rounded-lg border border-slate-200 object-cover"
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t("Display Order", "प्रदर्शन क्रम")}
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                value={iafRoadmapForm.sortOrder}
                onChange={(e) =>
                  setIafRoadmapForm({
                    ...iafRoadmapForm,
                    sortOrder: Number(e.target.value),
                  })
                }
                className="w-full border border-slate-300 rounded-lg p-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={iafRoadmapForm.isActive}
                onChange={(e) =>
                  setIafRoadmapForm({
                    ...iafRoadmapForm,
                    isActive: e.target.checked,
                  })
                }
              />
              {t(
                "Active — visible in IAF Awareness Hub",
                "सक्रिय — IAF जागरूकता केंद्र में दिखाई देगा"
              )}
            </label>

            <button
              type="submit"
              className="w-full bg-[#0B2545] hover:bg-[#133B6E] text-white rounded-lg py-3 font-semibold"
            >
              {editingIafRoadmapId
                ? t("Save Changes", "परिवर्तन सहेजें")
                : t("Add Roadmap Item", "करियर मार्ग चरण जोड़ें")}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-bold text-slate-900">
                {t(
                  `Career Roadmap Stages (${iafRoadmapItems.length})`,
                  `करियर मार्ग चरण (${iafRoadmapItems.length})`
                )}
              </h2>
              <button
                type="button"
                onClick={reloadIafRoadmap}
                className="text-sm text-sky-700 font-semibold"
              >
                {t("Refresh", "रिफ्रेश करें")}
              </button>
            </div>

            {iafRoadmapItems.length === 0 ? (
              <p className="text-sm text-slate-500">
                {t("No Career Roadmap items found.", "कोई करियर मार्ग चरण नहीं मिला।")}
              </p>
            ) : (
              <div className="space-y-3">
                {iafRoadmapItems.map((item) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-lg p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900">{item.stageEn}</h3>
                        <p className="text-sm text-slate-600">{item.stageHi}</p>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2 py-1 rounded-full ${
                          item.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.isActive
                          ? t("Active", "सक्रिय")
                          : t("Inactive", "निष्क्रिय")}
                      </span>
                    </div>

                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.stageEn}
                        className="h-32 w-full rounded-lg border border-slate-200 object-cover"
                      />
                    )}

                    <p className="text-sm text-slate-700 whitespace-pre-line">
                      {item.descEn}
                    </p>
                    <p className="text-sm text-slate-600 whitespace-pre-line">
                      {item.descHi}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-xs text-slate-700">
                      {item.eligibility && (
                        <div className="rounded bg-slate-50 p-2 border border-slate-200/70">
                          <strong>{t("Eligibility:", "पात्रता:")}</strong>{" "}
                          {item.eligibility}
                        </div>
                      )}
                      {item.ageCriteria && (
                        <div className="rounded bg-slate-50 p-2 border border-slate-200/70">
                          <strong>{t("Age Criteria:", "आयु सीमा:")}</strong>{" "}
                          {item.ageCriteria}
                        </div>
                      )}
                      {item.educationQualification && (
                        <div className="rounded bg-slate-50 p-2 border border-slate-200/70">
                          <strong>{t("Education:", "शैक्षिक योग्यता:")}</strong>{" "}
                          {item.educationQualification}
                        </div>
                      )}
                      {item.selectionProcess && (
                        <div className="rounded bg-slate-50 p-2 border border-slate-200/70">
                          <strong>{t("Selection Process:", "चयन प्रक्रिया:")}</strong>{" "}
                          {item.selectionProcess}
                        </div>
                      )}
                      {item.preparationGuidance && (
                        <div className="rounded bg-slate-50 p-2 border border-slate-200/70 md:col-span-2">
                          <strong>{t("Preparation Guidance:", "तैयारी मार्गदर्शन:")}</strong>{" "}
                          {item.preparationGuidance}
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-slate-500">
                      {t("Display order:", "प्रदर्शन क्रम:")} {item.sortOrder}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => editIafRoadmap(item)}
                        className="px-3 py-2 rounded-lg bg-sky-100 text-sky-800 text-sm font-semibold"
                      >
                        {t("Edit", "संपादित करें")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleIafRoadmap(item)}
                        className="px-3 py-2 rounded-lg bg-amber-100 text-amber-800 text-sm font-semibold"
                      >
                        {item.isActive
                          ? t("Deactivate", "निष्क्रिय करें")
                          : t("Activate", "सक्रिय करें")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdjustIafRoadmapOrder(item, -1)}
                        disabled={item.sortOrder <= 0}
                        className="px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold disabled:opacity-40"
                      >
                        {t("Order -1", "क्रम -1")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdjustIafRoadmapOrder(item, 1)}
                        className="px-3 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold"
                      >
                        {t("Order +1", "क्रम +1")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteIafRoadmap(item.id)}
                        className="px-3 py-2 rounded-lg bg-rose-100 text-rose-800 text-sm font-semibold"
                      >
                        {t("Delete", "हटाएँ")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SETTINGS TAB */}
      {tab === "SETTINGS" && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white rounded-xl border border-slate-200 p-6 max-w-xl space-y-4"
        >
          <h2 className="font-bold text-slate-900 text-base">
            {t("Cadet Profile & Academy Preferences", "कैडेट प्रोफ़ाइल एवं प्राथमिकताएँ")}
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t("Cadet Name (Your Brother's Name)", "कैडेट का नाम")}
            </label>
            <input
              type="text"
              required
              value={settingForm.cadetName}
              onChange={(e) =>
                setSettingForm({ ...settingForm, cadetName: e.target.value })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t("Target Goal Label", "लक्ष्य विवरण")}
            </label>
            <input
              type="text"
              required
              value={settingForm.targetGoal}
              onChange={(e) =>
                setSettingForm({ ...settingForm, targetGoal: e.target.value })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t("Default Exam Language", "डिफ़ॉल्ट परीक्षा भाषा")}
            </label>
            <select
              value={settingForm.defaultLanguage}
              onChange={(e) =>
                setSettingForm({
                  ...settingForm,
                  defaultLanguage: e.target.value,
                })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-sm font-semibold"
          >
            {t("Save Preferences", "सेटिंग्स सहेजें")}
          </button>
        </form>
      )}

      {/* Edit Question Modal */}
      {editingId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdateQuestion}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {t("Edit MCQ Question", "प्रश्न संपादित करें")}
              </h3>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="p-1 rounded hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={editForm.subject}
                onChange={(e) =>
                  setEditForm({ ...editForm, subject: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {SUBJECT_LIST.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.labelEn} ({s.labelHi})
                  </option>
                ))}
              </select>
              <select
                value={editForm.difficulty}
                onChange={(e) =>
                  setEditForm({ ...editForm, difficulty: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              >
                <option value="LEVEL_1">Level 1 · Foundation</option>
                <option value="LEVEL_2">Level 2 · Intermediate</option>
                <option value="LEVEL_3">Level 3 · Advanced</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder="Topic"
                value={editForm.topic}
                onChange={(e) =>
                  setEditForm({ ...editForm, topic: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              />
              <select
                value={editForm.examTrack}
                onChange={(e) =>
                  setEditForm({ ...editForm, examTrack: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              >
                {Object.entries(EXAM_TRACKS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              required
              rows={2}
              placeholder="Question (English / Hindi)"
              value={editForm.questionEn}
              onChange={(e) =>
                setEditForm({ ...editForm, questionEn: e.target.value })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              placeholder="प्रश्न (हिन्दी)"
              value={editForm.questionHi}
              onChange={(e) =>
                setEditForm({ ...editForm, questionHi: e.target.value })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Option A (EN)"
                value={editForm.optEn0}
                onChange={(e) =>
                  setEditForm({ ...editForm, optEn0: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                placeholder="विकल्प A (हिन्दी)"
                value={editForm.optHi0}
                onChange={(e) =>
                  setEditForm({ ...editForm, optHi0: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                required
                placeholder="Option B (EN)"
                value={editForm.optEn1}
                onChange={(e) =>
                  setEditForm({ ...editForm, optEn1: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                placeholder="विकल्प B (हिन्दी)"
                value={editForm.optHi1}
                onChange={(e) =>
                  setEditForm({ ...editForm, optHi1: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                required
                placeholder="Option C (EN)"
                value={editForm.optEn2}
                onChange={(e) =>
                  setEditForm({ ...editForm, optEn2: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                placeholder="विकल्प C (हिन्दी)"
                value={editForm.optHi2}
                onChange={(e) =>
                  setEditForm({ ...editForm, optHi2: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                required
                placeholder="Option D (EN)"
                value={editForm.optEn3}
                onChange={(e) =>
                  setEditForm({ ...editForm, optEn3: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                placeholder="विकल्प D (हिन्दी)"
                value={editForm.optHi3}
                onChange={(e) =>
                  setEditForm({ ...editForm, optHi3: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>

            <select
              value={editForm.correctOption}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  correctOption: Number(e.target.value),
                })
              }
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
            >
              <option value={0}>Option A</option>
              <option value={1}>Option B</option>
              <option value={2}>Option C</option>
              <option value={3}>Option D</option>
            </select>

            <input
              placeholder="Explanation (English)"
              value={editForm.explanationEn}
              onChange={(e) =>
                setEditForm({ ...editForm, explanationEn: e.target.value })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <input
              placeholder="व्याख्या (हिन्दी)"
              value={editForm.explanationHi}
              onChange={(e) =>
                setEditForm({ ...editForm, explanationHi: e.target.value })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <ExplanationImagePicker
              value={editForm.explanationImage}
              onChange={(value) =>
                setEditForm((prev) => ({ ...prev, explanationImage: value }))
              }
              onSelectFile={(file) =>
                void handleExplanationFileSelect(file, (url) =>
                  setEditForm((prev) => ({ ...prev, explanationImage: url }))
                )
              }
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                {t("Cancel", "रद्द करें")}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-xs font-semibold"
              >
                {t("Update Question", "परिवर्तन सहेजें")}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

