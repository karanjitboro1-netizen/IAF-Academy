import { SUBJECTS, type SubjectCode } from "./constants";

export interface SectionSummary {
  key: string;
  labelEn: string;
  labelHi: string;
  total: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  score: number;
  maxScore: number;
  accuracy: number;
}

export interface EvaluatableItem {
  questionId: string;
  subject: string;
  sectionName: string;
  correctOption: number;
  selectedOption: number | null;
}

export interface EvaluationResult {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  score: number;
  maxScore: number;
  percentage: number;
  itemResults: Array<{
    questionId: string;
    isCorrect: boolean | null;
  }>;
  sectionBreakdown: SectionSummary[];
}

export function evaluateAttempt(
  items: EvaluatableItem[],
  marksPerCorrect: number,
  negativeMarks: number
): EvaluationResult {
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  const subjectMap = new Map<string, SectionSummary>();

  const itemResults = items.map((item) => {
    const subjMeta = SUBJECTS[item.subject as SubjectCode];
    const key = item.subject;
    if (!subjectMap.has(key)) {
      subjectMap.set(key, {
        key,
        labelEn: subjMeta?.labelEn || item.sectionName || item.subject,
        labelHi: subjMeta?.labelHi || item.sectionName || item.subject,
        total: 0,
        correct: 0,
        incorrect: 0,
        unattempted: 0,
        score: 0,
        maxScore: 0,
        accuracy: 0,
      });
    }

    const bucket = subjectMap.get(key)!;
    bucket.total += 1;
    bucket.maxScore = Number((bucket.maxScore + marksPerCorrect).toFixed(2));

    if (item.selectedOption === null || item.selectedOption === undefined) {
      unattemptedCount += 1;
      bucket.unattempted += 1;
      return { questionId: item.questionId, isCorrect: null };
    }

    const isCorrect = item.selectedOption === item.correctOption;
    if (isCorrect) {
      correctCount += 1;
      bucket.correct += 1;
      bucket.score = Number((bucket.score + marksPerCorrect).toFixed(2));
    } else {
      incorrectCount += 1;
      bucket.incorrect += 1;
      bucket.score = Number((bucket.score - negativeMarks).toFixed(2));
    }

    return { questionId: item.questionId, isCorrect };
  });

  const sectionBreakdown = Array.from(subjectMap.values()).map((sec) => {
    const attempted = sec.correct + sec.incorrect;
    return {
      ...sec,
      accuracy: attempted > 0 ? Math.round((sec.correct / attempted) * 100) : 0,
    };
  });

  const totalQuestions = items.length;
  const maxScore = Number((totalQuestions * marksPerCorrect).toFixed(2));
  const rawScore =
    correctCount * marksPerCorrect - incorrectCount * negativeMarks;
  const score = Number(rawScore.toFixed(2));
  const percentage =
    maxScore > 0 ? Number(Math.max(0, (score / maxScore) * 100).toFixed(1)) : 0;

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    unattemptedCount,
    score,
    maxScore,
    percentage,
    itemResults,
    sectionBreakdown,
  };
}
