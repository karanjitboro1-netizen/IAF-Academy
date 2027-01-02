"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  HelpCircle,
  LayoutGrid,
  PauseCircle,
  Send,
  X,
} from "lucide-react";
import {
  DIFFICULTIES,
  SUBJECTS,
  type AnswerStatus,
  type DifficultyCode,
  type LangMode,
  type SubjectCode,
} from "@/lib/constants";

export interface CbtQuestion {
  index: number;
  questionId: string;
  sectionName: string;
  subject: string;
  topic: string;
  difficulty: string;
  questionEn: string;
  questionHi: string;
  optionsEn: string[];
  optionsHi: string[];
  selectedOption: number | null;
  answerStatus: AnswerStatus;
  timeSpentSeconds: number;
}

export interface CbtInitialData {
  allowPauseResume?: boolean;
  attempt: {
    id: string;
    examId: string;
    candidateName: string;
    status: string;
    preferredLang: LangMode;
    remainingSeconds: number;
    currentQuestionIndex: number;
    totalQuestions: number;
  };
  exam: {
    id: string;
    titleEn: string;
    titleHi: string;
    type: string;
    examTrack: string;
    difficulty: string;
    durationMinutes: number;
    marksPerCorrect: number;
    negativeMarks: number;
  };
  questions: CbtQuestion[];
}

function formatTimer(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function getPaletteClass(status: AnswerStatus, isCurrent: boolean): string {
  const ring = isCurrent ? "ring-2 ring-offset-1 ring-sky-500" : "";
  switch (status) {
    case "ANSWERED":
      return `bg-emerald-600 text-white border-emerald-700 ${ring}`;
    case "NOT_ANSWERED":
      return `bg-rose-500 text-white border-rose-600 ${ring}`;
    case "MARKED_REVIEW":
      return `bg-violet-600 text-white border-violet-700 ${ring}`;
    case "ANSWERED_MARKED":
      return `bg-violet-600 text-white border-violet-700 relative ${ring}`;
    default:
      return `bg-slate-200 text-slate-700 border-slate-300 ${ring}`;
  }
}

export function CbtExamClient({ initialData }: { initialData: CbtInitialData }) {
  const router = useRouter();
  const [questions, setQuestions] = useState<CbtQuestion[]>(initialData.questions);
  const [currentIdx, setCurrentIdx] = useState<number>(() => {
    const idx = initialData.attempt.currentQuestionIndex;
    return idx >= 0 && idx < initialData.questions.length ? idx : 0;
  });
  const [lang, setLang] = useState<LangMode>(initialData.attempt.preferredLang || "en");
  const [secondsLeft, setSecondsLeft] = useState<number>(
    initialData.attempt.remainingSeconds
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [syncState, setSyncState] = useState<"saved" | "saving" | "error">("saved");

  const submittingRef = useRef(false);
  const questionsRef = useRef(questions);
  questionsRef.current = questions;

  const currentQ = questions[currentIdx];

  // Unique sections for section tabs (especially useful in Sunday Full-Length Mocks)
  const sections = useMemo(() => {
    const map = new Map<string, number>();
    questions.forEach((q, idx) => {
      if (!map.has(q.sectionName)) map.set(q.sectionName, idx);
    });
    return Array.from(map.entries()).map(([name, firstIndex]) => ({
      name,
      firstIndex,
    }));
  }, [questions]);

  // Summary counts for legend & submit modal
  const counts = useMemo(() => {
    let answered = 0;
    let notAnswered = 0;
    let notVisited = 0;
    let marked = 0;
    let answeredMarked = 0;
    for (const q of questions) {
      if (q.answerStatus === "ANSWERED") answered++;
      else if (q.answerStatus === "NOT_ANSWERED") notAnswered++;
      else if (q.answerStatus === "MARKED_REVIEW") marked++;
      else if (q.answerStatus === "ANSWERED_MARKED") answeredMarked++;
      else notVisited++;
    }
    return { answered, notAnswered, notVisited, marked, answeredMarked };
  }, [questions]);

  const persistUpdate = useCallback(
    async (payload: {
      currentQuestionIndex?: number;
      preferredLang?: LangMode;
      remainingSeconds?: number;
      answer?: {
        questionId: string;
        selectedOption: number | null;
        status: AnswerStatus;
        timeSpentSeconds: number;
      };
    }) => {
      setSyncState("saving");
      try {
        const res = await fetch(`/api/attempts/${initialData.attempt.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => null)) as {
          expired?: boolean;
        } | null;
        if (data?.expired) {
          router.replace(`/results/${initialData.attempt.id}`);
          return;
        }
        setSyncState(res.ok ? "saved" : "error");
      } catch {
        setSyncState("error");
      }
    },
    [initialData.attempt.id, router]
  );

  const handleFinalSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    const snapshot = questionsRef.current.map((q) => ({
      questionId: q.questionId,
      selectedOption: q.selectedOption,
      status: q.answerStatus,
      timeSpentSeconds: q.timeSpentSeconds,
    }));

    try {
      const res = await fetch(`/api/attempts/${initialData.attempt.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: snapshot }),
      });
      if (res.ok) {
        router.replace(`/results/${initialData.attempt.id}`);
        router.refresh();
      } else {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setSubmitError(
          res.status === 401
            ? "Session expired. Please sign in again and resubmit."
            : data?.error ||
                "Could not submit test. Please check your connection and try again."
        );
        submittingRef.current = false;
        setSubmitting(false);
      }
    } catch {
      setSubmitError("Internet connection lost. Please reconnect and submit again.");
      setSyncState("error");
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [initialData.attempt.id, router]);

  // Live countdown timer + per-question time tracker
  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleFinalSubmit();
          return 0;
        }
        return prev - 1;
      });

      setQuestions((prev) =>
        prev.map((q, idx) =>
          idx === currentIdx
            ? { ...q, timeSpentSeconds: q.timeSpentSeconds + 1 }
            : q
        )
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [currentIdx, handleFinalSubmit]);

  // Mark current question as NOT_ANSWERED when first visited
  useEffect(() => {
    const q = questionsRef.current[currentIdx];
    if (q && q.answerStatus === "NOT_VISITED") {
      setQuestions((prev) =>
        prev.map((item, i) =>
          i === currentIdx ? { ...item, answerStatus: "NOT_ANSWERED" } : item
        )
      );
      persistUpdate({
        currentQuestionIndex: currentIdx,
        answer: {
          questionId: q.questionId,
          selectedOption: q.selectedOption,
          status: "NOT_ANSWERED",
          timeSpentSeconds: q.timeSpentSeconds,
        },
      });
    }
  }, [currentIdx, persistUpdate]);

  function selectOption(optIdx: number) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== currentIdx) return q;
        const nextStatus: AnswerStatus =
          q.answerStatus === "MARKED_REVIEW" || q.answerStatus === "ANSWERED_MARKED"
            ? "ANSWERED_MARKED"
            : "ANSWERED";
        return { ...q, selectedOption: optIdx, answerStatus: nextStatus };
      })
    );
  }

  function clearResponse() {
    const q = questions[currentIdx];
    const nextStatus: AnswerStatus =
      q.answerStatus === "ANSWERED_MARKED" ? "MARKED_REVIEW" : "NOT_ANSWERED";
    setQuestions((prev) =>
      prev.map((item, i) =>
        i === currentIdx
          ? { ...item, selectedOption: null, answerStatus: nextStatus }
          : item
      )
    );
    persistUpdate({
      answer: {
        questionId: q.questionId,
        selectedOption: null,
        status: nextStatus,
        timeSpentSeconds: q.timeSpentSeconds,
      },
    });
  }

  function jumpToQuestion(targetIdx: number) {
    if (targetIdx < 0 || targetIdx >= questions.length) return;
    const q = questions[currentIdx];
    persistUpdate({
      currentQuestionIndex: targetIdx,
      remainingSeconds: secondsLeft,
      answer: {
        questionId: q.questionId,
        selectedOption: q.selectedOption,
        status: q.answerStatus,
        timeSpentSeconds: q.timeSpentSeconds,
      },
    });
    setCurrentIdx(targetIdx);
    setDrawerOpen(false);
  }

  function saveAndNext() {
    const q = questions[currentIdx];
    const nextStatus: AnswerStatus =
      q.selectedOption !== null ? "ANSWERED" : "NOT_ANSWERED";
    setQuestions((prev) =>
      prev.map((item, i) =>
        i === currentIdx ? { ...item, answerStatus: nextStatus } : item
      )
    );
    const nextIdx = currentIdx < questions.length - 1 ? currentIdx + 1 : currentIdx;
    persistUpdate({
      currentQuestionIndex: nextIdx,
      remainingSeconds: secondsLeft,
      answer: {
        questionId: q.questionId,
        selectedOption: q.selectedOption,
        status: nextStatus,
        timeSpentSeconds: q.timeSpentSeconds,
      },
    });
    setCurrentIdx(nextIdx);
  }

  function markReviewAndNext() {
    const q = questions[currentIdx];
    const nextStatus: AnswerStatus =
      q.selectedOption !== null ? "ANSWERED_MARKED" : "MARKED_REVIEW";
    setQuestions((prev) =>
      prev.map((item, i) =>
        i === currentIdx ? { ...item, answerStatus: nextStatus } : item
      )
    );
    const nextIdx = currentIdx < questions.length - 1 ? currentIdx + 1 : currentIdx;
    persistUpdate({
      currentQuestionIndex: nextIdx,
      remainingSeconds: secondsLeft,
      answer: {
        questionId: q.questionId,
        selectedOption: q.selectedOption,
        status: nextStatus,
        timeSpentSeconds: q.timeSpentSeconds,
      },
    });
    setCurrentIdx(nextIdx);
  }

  function handleLanguageSwitch(nextLang: LangMode) {
    setLang(nextLang);
    persistUpdate({ preferredLang: nextLang });
  }

  async function handlePauseAndExit() {
    if (pausing || submittingRef.current) return;
    setPausing(true);
    try {
      const res = await fetch(`/api/attempts/${initialData.attempt.id}/pause`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentQuestionIndex: currentIdx,
          remainingSeconds: secondsLeft,
          preferredLang: lang,
          answers: questionsRef.current.map((q) => ({
            questionId: q.questionId,
            selectedOption: q.selectedOption,
            status: q.answerStatus,
            timeSpentSeconds: q.timeSpentSeconds,
          })),
        }),
      });
      if (res.ok) {
        router.push("/tests");
        router.refresh();
        return;
      }
      setPausing(false);
    } catch {
      setPausing(false);
    }
  }

  const subjMeta = SUBJECTS[currentQ.subject as SubjectCode];
  const diffMeta = DIFFICULTIES[currentQ.difficulty as DifficultyCode];
  const timerUrgent = secondsLeft <= 60;
  const timerWarn = secondsLeft <= 300 && secondsLeft > 60;

  return (
      <div className="min-h-screen flex flex-col bg-slate-100 ">
      {/* Official CBT Top Header */}
      <header className="sticky top-0 z-30 bg-[#0B2545] text-white border-b border-sky-900 shadow-sm">
        <div className="px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center shrink-0">
              <Award className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs sm:text-sm truncate">
                {lang === "hi" ? initialData.exam.titleHi : initialData.exam.titleEn}
              </div>
              <div className="text-[11px] text-sky-300 truncate">
                {initialData.attempt.candidateName} ·{" "}
                {syncState === "saving"
                  ? "Saving..."
                  : syncState === "error"
                  ? "Connection issue"
                  : "Synced"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Language Mode Toggle */}
            <div className="hidden md:flex items-center bg-slate-900/70 border border-slate-700 rounded-lg p-0.5 text-[11px] font-semibold">
              {(["en", "hi", "both"] as LangMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleLanguageSwitch(mode)}
                  className={`px-2.5 py-1 rounded-md transition ${
                    lang === mode
                      ? "bg-sky-500 text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {mode === "en" ? "EN" : mode === "hi" ? "हिन्दी" : "EN+HI"}
                </button>
              ))}
            </div>

            {/* Countdown Timer */}
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono font-bold text-xs sm:text-sm tabular-nums border ${
                timerUrgent
                  ? "bg-rose-600 border-rose-400 text-white animate-pulse"
                  : timerWarn
                  ? "bg-amber-500 border-amber-300 text-slate-950"
                  : "bg-slate-900/80 border-sky-700 text-sky-200"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>

            <button
              type="button"
              onClick={() => setInstructionsOpen(true)}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{lang === "hi" ? "निर्देश" : "Info"}</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>
                {currentIdx + 1}/{questions.length}
              </span>
            </button>

            {initialData.allowPauseResume !== false && (
              <button
                type="button"
                disabled={pausing}
                onClick={handlePauseAndExit}
                title={lang === "hi" ? "परीक्षा रोकें और बाहर जाएँ" : "Pause & Resume Later"}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-xs font-semibold disabled:opacity-60"
              >
                <PauseCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {pausing
                    ? lang === "hi"
                      ? "रोक रहा है..."
                      : "Pausing..."
                    : lang === "hi"
                    ? "रोकें"
                    : "Pause"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold shadow"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{lang === "hi" ? "जमा करें" : "Submit"}</span>
            </button>
          </div>
        </div>

        {/* Section Tabs + Mobile Language Bar */}
        <div className="bg-[#081c36] px-3 sm:px-6 py-2 flex items-center justify-between gap-2 overflow-x-auto border-t border-sky-900/50">
          <div className="flex items-center gap-1.5">
            {sections.map((sec) => {
              const sMeta = SUBJECTS[sec.name as SubjectCode];
              const active = currentQ.sectionName === sec.name;
              return (
                <button
                  key={sec.name}
                  type="button"
                  onClick={() => jumpToQuestion(sec.firstIndex)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition ${
                    active
                      ? "bg-sky-500 text-white"
                      : "bg-white/10 text-slate-300 hover:bg-white/20"
                  }`}
                >
                  {sMeta
                    ? lang === "hi"
                      ? sMeta.shortHi
                      : sMeta.shortEn
                    : sec.name}
                </button>
              );
            })}
          </div>

          {/* Mobile language toggle */}
          <div className="flex md:hidden items-center bg-slate-900 border border-slate-700 rounded-md p-0.5 text-[11px] font-semibold shrink-0">
            {(["en", "hi", "both"] as LangMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleLanguageSwitch(mode)}
                className={`px-2 py-0.5 rounded ${
                  lang === mode ? "bg-sky-500 text-white" : "text-slate-300"
                }`}
              >
                {mode === "en" ? "EN" : mode === "hi" ? "हिं" : "Both"}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main CBT Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-3 sm:p-5 max-w-[1440px] w-full mx-auto">
        {/* Left/Center: Question Panel */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Question Sub-header */}
          <div className="px-4 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[#0B2545]">
                {lang === "hi"
                  ? `प्रश्न ${currentIdx + 1} / ${questions.length}`
                  : `Question ${currentIdx + 1} of ${questions.length}`}
              </span>
              {subjMeta && (
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${subjMeta.accentBg} ${subjMeta.accentText} ${subjMeta.accentBorder}`}
                >
                  {lang === "hi" ? subjMeta.labelHi : subjMeta.labelEn}
                </span>
              )}
              {diffMeta && (
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-medium border ${diffMeta.badgeClass}`}
                >
                  {lang === "hi" ? diffMeta.labelHi : diffMeta.labelEn}
                </span>
              )}
            </div>

            <div className="text-xs font-semibold text-slate-600">
              <span className="text-emerald-700">
                +{initialData.exam.marksPerCorrect}
              </span>{" "}
              /{" "}
              <span className="text-rose-600">
                -{initialData.exam.negativeMarks}
              </span>
            </div>
          </div>

          {/* Question Body & Options */}
          <div className="flex-1 p-4 sm:p-6 space-y-6 overflow-y-auto">
            <div className="space-y-3">
              {(lang === "en" || lang === "both") && (
                <p className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
                  {currentQ.questionEn}
                </p>
              )}
              {(lang === "hi" || (lang === "both" && currentQ.questionHi !== currentQ.questionEn)) && (
                <p
                  className={`leading-relaxed ${
                    lang === "both"
                      ? "text-sm sm:text-base text-slate-700 border-t border-slate-100 pt-2"
                      : "text-base sm:text-lg font-semibold text-slate-900"
                  }`}
                >
                  {currentQ.questionHi}
                </p>
              )}
            </div>

            {/* 4 MCQ Options */}
            <div className="space-y-3">
              {[0, 1, 2, 3].map((optIdx) => {
                const selected = currentQ.selectedOption === optIdx;
                const letter = String.fromCharCode(65 + optIdx);
                const optEn = currentQ.optionsEn[optIdx] || "";
                const optHi = currentQ.optionsHi[optIdx] || "";

                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => selectOption(optIdx)}
                    className={`w-full text-left p-3.5 sm:p-4 rounded-xl border-2 transition flex items-start gap-3.5 ${
                      selected
                        ? "border-sky-600 bg-sky-50 shadow-xs"
                        : "border-slate-200 hover:border-sky-300 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                        selected
                          ? "bg-sky-600 text-white"
                          : "bg-slate-100 text-slate-700 border border-slate-300"
                      }`}
                    >
                      {letter}
                    </span>
                    <div className="flex-1 space-y-0.5 text-sm sm:text-base">
                      {(lang === "en" || lang === "both") && (
                        <div className="font-medium text-slate-900">{optEn}</div>
                      )}
                      {(lang === "hi" || (lang === "both" && optHi !== optEn)) && (
                        <div
                          className={
                            lang === "both"
                              ? "text-xs sm:text-sm text-slate-600"
                              : "font-medium text-slate-900"
                          }
                        >
                          {optHi}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom CBT Action Controls */}
          <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => jumpToQuestion(currentIdx - 1)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs sm:text-sm font-medium disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{lang === "hi" ? "पिछला" : "Previous"}</span>
              </button>

              <button
                type="button"
                onClick={clearResponse}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs sm:text-sm font-medium"
              >
                {lang === "hi" ? "उत्तर साफ़ करें" : "Clear Response"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={markReviewAndNext}
                className="px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs sm:text-sm font-semibold shadow-xs"
              >
                {lang === "hi"
                  ? "समीक्षा हेतु चिह्नित व अगला"
                  : "Mark for Review & Next"}
              </button>

              <button
                type="button"
                onClick={saveAndNext}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-xs"
              >
                <span>
                  {currentIdx === questions.length - 1
                    ? lang === "hi"
                      ? "सहेजें"
                      : "Save Answer"
                    : lang === "hi"
                    ? "सहेजें और आगे बढ़ें"
                    : "Save & Next"}
                </span>
                {currentIdx < questions.length - 1 && (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Right Sidebar: Question Palette */}
        <aside className="hidden lg:flex lg:col-span-4 xl:col-span-3 flex-col bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <PaletteContent
            lang={lang}
            questions={questions}
            currentIdx={currentIdx}
            counts={counts}
            onJump={jumpToQuestion}
            onOpenSubmit={() => setSubmitModalOpen(true)}
          />
        </aside>
      </div>

      {/* Mobile Question Palette Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex justify-end lg:hidden">
          <div className="w-80 max-w-full bg-white h-full flex flex-col shadow-2xl">
            <div className="px-4 py-3 bg-[#0B2545] text-white flex items-center justify-between">
              <span className="font-bold text-sm">
                {lang === "hi" ? "प्रश्न पैलेट" : "Question Palette"}
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1 rounded hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <PaletteContent
              lang={lang}
              questions={questions}
              currentIdx={currentIdx}
              counts={counts}
              onJump={jumpToQuestion}
              onOpenSubmit={() => {
                setDrawerOpen(false);
                setSubmitModalOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Instructions Modal */}
      {instructionsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {lang === "hi" ? "परीक्षा निर्देश" : "CBT Examination Instructions"}
              </h3>
              <button
                type="button"
                onClick={() => setInstructionsOpen(false)}
                className="p-1 rounded hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5">
              <li>
                {lang === "hi"
                  ? `सही उत्तर के लिए +${initialData.exam.marksPerCorrect} अंक और गलत उत्तर के लिए -${initialData.exam.negativeMarks} अंक निर्धारित हैं।`
                  : `Each correct answer awards +${initialData.exam.marksPerCorrect} mark(s) with -${initialData.exam.negativeMarks} negative marking.`}
              </li>
              <li>
                {lang === "hi"
                  ? "समय समाप्त होने पर परीक्षा स्वतः जमा हो जाएगी।"
                  : "The examination automatically submits when the countdown timer reaches 00:00."}
              </li>
              <li>
                {lang === "hi"
                  ? "आप कभी भी ऊपर दिए गए बटन से भाषा (English / हिन्दी / Both) बदल सकते हैं।"
                  : "You can switch between English, Hindi, or Bilingual display at any time without losing answers."}
              </li>
              <li>
                {lang === "hi"
                  ? "'समीक्षा हेतु चिह्नित' प्रश्न यदि उत्तरित हैं, तो मूल्यांकन में गिने जाएंगे।"
                  : "Questions marked as 'Answered & Marked for Review' are evaluated in your final score."}
              </li>
            </ul>
            <div className="text-right">
              <button
                type="button"
                onClick={() => setInstructionsOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-sm font-semibold"
              >
                {lang === "hi" ? "समझ गया" : "Got It"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {submitModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  {lang === "hi"
                    ? "क्या आप परीक्षा जमा करना चाहते हैं?"
                    : "Submit Examination?"}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {lang === "hi"
                    ? "जमा करने के बाद आप उत्तर नहीं बदल पाएंगे और तुरंत परिणाम दिखाया जाएगा।"
                    : "Once submitted, answers are locked and instant results will be generated."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  {lang === "hi" ? "उत्तरित:" : "Answered:"}
                </span>
                <strong className="text-emerald-700">
                  {counts.answered + counts.answeredMarked}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  {lang === "hi" ? "अनुत्तरित:" : "Not Answered:"}
                </span>
                <strong className="text-rose-600">{counts.notAnswered}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  {lang === "hi" ? "समीक्षा हेतु:" : "Marked Review:"}
                </span>
                <strong className="text-violet-700">
                  {counts.marked + counts.answeredMarked}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  {lang === "hi" ? "देखा नहीं:" : "Not Visited:"}
                </span>
                <strong className="text-slate-700">{counts.notVisited}</strong>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              {submitError && (
                <p className="text-xs text-rose-600 font-medium mr-auto">
                  {submitError}
                </p>
              )}
              <button
                type="button"
                disabled={submitting}
                onClick={() => setSubmitModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {lang === "hi" ? "वापस परीक्षा पर जाएं" : "Continue Test"}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleFinalSubmit}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {submitting
                    ? lang === "hi"
                      ? "मूल्यांकन हो रहा है..."
                      : "Evaluating..."
                    : lang === "hi"
                    ? "हाँ, जमा करें"
                    : "Confirm & Submit"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
      </div>

  );
}

function PaletteContent({
  lang,
  questions,
  currentIdx,
  counts,
  onJump,
  onOpenSubmit,
}: {
  lang: LangMode;
  questions: CbtQuestion[];
  currentIdx: number;
  counts: {
    answered: number;
    notAnswered: number;
    notVisited: number;
    marked: number;
    answeredMarked: number;
  };
  onJump: (idx: number) => void;
  onOpenSubmit: () => void;
}) {
  return (
    <div className="flex flex-col h-full justify-between">
      <div className="p-4 space-y-4 overflow-y-auto">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {lang === "hi" ? "प्रश्न स्थिति" : "Question Status"}
        </div>

        {/* Status Legend */}
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-emerald-600 text-white font-bold flex items-center justify-center shrink-0">
              {counts.answered}
            </span>
            <span className="text-slate-700">
              {lang === "hi" ? "उत्तरित" : "Answered"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-rose-500 text-white font-bold flex items-center justify-center shrink-0">
              {counts.notAnswered}
            </span>
            <span className="text-slate-700">
              {lang === "hi" ? "अनुत्तरित" : "Not Answered"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-slate-200 text-slate-700 font-bold flex items-center justify-center shrink-0">
              {counts.notVisited}
            </span>
            <span className="text-slate-700">
              {lang === "hi" ? "देखा नहीं" : "Not Visited"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-violet-600 text-white font-bold flex items-center justify-center shrink-0">
              {counts.marked}
            </span>
            <span className="text-slate-700">
              {lang === "hi" ? "समीक्षा हेतु" : "Marked"}
            </span>
          </div>
          <div className="col-span-2 flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-violet-600 text-white font-bold flex items-center justify-center shrink-0 relative">
              {counts.answeredMarked}
              <span className="w-2 h-2 rounded-full bg-emerald-400 absolute -top-0.5 -right-0.5 border border-white" />
            </span>
            <span className="text-slate-700">
              {lang === "hi"
                ? "उत्तरित एवं समीक्षा हेतु"
                : "Answered & Marked for Review"}
            </span>
          </div>
        </div>

        {/* Question Numbers Grid */}
        <div className="border-t border-slate-200 pt-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            {lang === "hi" ? "प्रश्न संख्या" : "Questions Grid"}
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2">
            {questions.map((q, idx) => (
              <button
                key={q.questionId}
                type="button"
                onClick={() => onJump(idx)}
                className={`h-9 rounded-lg border text-xs font-bold transition ${getPaletteClass(
                  q.answerStatus,
                  idx === currentIdx
                )}`}
              >
                {idx + 1}
                {q.answerStatus === "ANSWERED_MARKED" && (
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white absolute -top-1 -right-1" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-slate-200 bg-slate-50">
        <button
          type="button"
          onClick={onOpenSubmit}
          className="w-full py-2.5 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white text-sm font-semibold shadow-xs"
        >
          {lang === "hi" ? "परीक्षा समाप्त व जमा करें" : "Finish & Submit Test"}
        </button>
      </div>
    </div>
  );
}

