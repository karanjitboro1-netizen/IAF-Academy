"use client";

import React, { useState } from "react";
import {
  BookPlus,
  Calendar,
  FileJson,
  Pencil,
  Plus,
  Settings,
  ShieldCheck,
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
}

interface AdminExam {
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

interface AdminProps {
  initialSetting: {
    cadetName: string;
    targetGoal: string;
    defaultLanguage: string;
  };
  initialQuestions: AdminQuestion[];
  initialExams: AdminExam[];
  cadetStats: {
    totalAttempts: number;
    avgPercentage: number;
  };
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

export function AdminClient({
  initialSetting,
  initialQuestions,
  initialExams,
  cadetStats,
}: AdminProps) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<"QUESTIONS" | "EXAMS" | "SETTINGS">("QUESTIONS");
  const [questions, setQuestions] = useState<AdminQuestion[]>(initialQuestions);
  const [exams, setExams] = useState<AdminExam[]>(initialExams);
  const [message, setMessage] = useState<string>("");
  const [error, setError] = useState<string>("");

  // Filters for question list
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [searchQ, setSearchQ] = useState("");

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
  });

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

  async function reloadQuestions() {
    const res = await fetch("/api/admin/questions");
    const data = await res.json();
    if (res.ok && data.questions) setQuestions(data.questions);
  }

  async function reloadExams() {
    const res = await fetch("/api/admin/exams");
    const data = await res.json();
    if (res.ok && data.exams) {
      setExams(
        data.exams.map(
          (e: AdminExam & { _count?: { questions: number; attempts: number } }) => ({
            ...e,
            questionCount: e._count?.questions ?? 0,
            attemptCount: e._count?.attempts ?? 0,
          })
        )
      );
    }
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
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
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Failed to add question", true);
      return;
    }
    notify("Question added to the bank!");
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
    }));
    await reloadQuestions();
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
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questions: parsed }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Bulk import failed", true);
      return;
    }
    notify(`Imported ${data.count} questions successfully!`);
    setBulkJson("");
    await reloadQuestions();
  }

  async function handleDeleteQuestion(id: string) {
    const res = await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    if (res.ok) {
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      notify("Question deleted.");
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
    });
  }

  async function handleUpdateQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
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
      }),
    });
    if (!res.ok) {
      notify("Failed to update question.", true);
      return;
    }
    setEditingId(null);
    notify("Question updated successfully!");
    await reloadQuestions();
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
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Failed to create exam", true);
      return;
    }
    notify("New examination created & published!");
    setEForm((prev) => ({
      ...prev,
      titleEn: "",
      titleHi: "",
      descriptionEn: "",
      descriptionHi: "",
    }));
    await reloadExams();
  }

  async function handleTogglePublish(exam: AdminExam) {
    const res = await fetch(`/api/admin/exams/${exam.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !exam.isPublished }),
    });
    if (res.ok) {
      setExams((prev) =>
        prev.map((x) =>
          x.id === exam.id ? { ...x, isPublished: !exam.isPublished } : x
        )
      );
    }
  }

  async function handleDeleteExam(id: string) {
    const res = await fetch(`/api/admin/exams/${id}`, { method: "DELETE" });
    if (res.ok) {
      setExams((prev) => prev.filter((x) => x.id !== id));
      notify("Exam deleted.");
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settingForm),
    });
    if (res.ok) {
      notify("Academy settings updated! Reload to see updated Cadet name.");
    } else {
      notify("Failed to update settings.", true);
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
            <div className="text-lg font-bold">{questions.length}</div>
          </div>
          <div className="h-8 w-px bg-white/20" />
          <div>
            <div className="text-sky-200">{t("Exams", "कुल परीक्षाएँ")}</div>
            <div className="text-lg font-bold">{exams.length}</div>
          </div>
          <div className="h-8 w-px bg-white/20" />
          <div>
            <div className="text-sky-200">{t("Cadet Avg", "कैडेट औसत")}</div>
            <div className="text-lg font-bold">{cadetStats.avgPercentage}%</div>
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border border-slate-200">
        <button
          type="button"
          onClick={() => setTab("QUESTIONS")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
            tab === "QUESTIONS"
              ? "bg-[#0B2545] text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          <BookPlus className="w-4 h-4" />
          <span>{t("Question Bank", "प्रश्न बैंक")}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("EXAMS")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
            tab === "EXAMS"
              ? "bg-[#0B2545] text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>{t("Tests & Sunday Mocks", "परीक्षा व मॉक बिल्डर")}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("SETTINGS")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
            tab === "SETTINGS"
              ? "bg-[#0B2545] text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>{t("Cadet Settings", "कैडेट सेटिंग्स")}</span>
        </button>
      </div>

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
                  placeholder="विकल्प A (HI)"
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
                  placeholder="विकल्प B (HI)"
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
                  placeholder="विकल्प C (HI)"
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
                  placeholder="विकल्प D (HI)"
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
                  onChange={(e) => setSearchQ(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                />
                <select
                  value={filterSubject}
                  onChange={(e) => setFilterSubject(e.target.value)}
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
              {visibleQuestions.map((q) => {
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
              {t("Create Configurable Exam / Mock", "नई परीक्षा या मॉक टेस्ट बनाएं")}
            </h2>
            <p className="text-xs text-slate-500">
              {t(
                "Configure positive/negative marking and exam track (Foundation 6–9, NDA, Agniveer Vayu, AFCAT).",
                "अंकन नियम (+1 / 0 या नकारात्मक अंकन) और परीक्षा स्तर चुनें।"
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
              placeholder="परीक्षा शीर्षक (हिन्दी)"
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
                <option value="PROGRESSIVE">Progressive (L1→L3)</option>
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
                    "शामिल विषय चुनें (हिंदी प्रश्न शामिल करने हेतु हिंदी चुनें):"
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
              {t("Configured Examinations", "सभी परीक्षाएँ")} ({exams.length})
            </h2>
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
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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
                placeholder="विकल्प A (HI)"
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
                placeholder="विकल्प B (HI)"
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
                placeholder="विकल्प C (HI)"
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
                placeholder="विकल्प D (HI)"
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
