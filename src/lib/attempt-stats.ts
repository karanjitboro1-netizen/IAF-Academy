import { SUBJECT_LIST } from "@/lib/constants";
import { prisma } from "@/lib/db";

export interface SubjectMasteryRow {
  subject: string;
  labelEn: string;
  labelHi: string;
  total: number;
  correct: number;
  accuracy: number;
}

export interface AttemptMasteryInput {
  id: string;
  sectionBreakdown: string | null;
}

interface ParsedSectionEntry {
  key?: string;
  total?: number;
  correct?: number;
  incorrect?: number;
}

/**
 * Computes per-subject mastery across completed attempts using precomputed
 * `TestAttempt.sectionBreakdown` JSON, falling back to `AttemptAnswer` only for
 * any legacy attempts where `sectionBreakdown` is null or unparseable.
 */
export async function computeSubjectMastery(
  completedAttempts: AttemptMasteryInput[]
): Promise<SubjectMasteryRow[]> {
  const subjBuckets = new Map<
    string,
    { total: number; correct: number; incorrect: number }
  >();
  for (const s of SUBJECT_LIST) {
    subjBuckets.set(s.code, { total: 0, correct: 0, incorrect: 0 });
  }

  const fallbackIds: string[] = [];

  for (const att of completedAttempts) {
    if (!att.sectionBreakdown) {
      fallbackIds.push(att.id);
      continue;
    }

    try {
      const parsed = JSON.parse(att.sectionBreakdown) as ParsedSectionEntry[];
      if (!Array.isArray(parsed)) {
        fallbackIds.push(att.id);
        continue;
      }

      for (const sec of parsed) {
        if (!sec?.key) continue;
        const bucket = subjBuckets.get(sec.key);
        if (!bucket) continue;
        bucket.total += Number(sec.total || 0);
        bucket.correct += Number(sec.correct || 0);
        bucket.incorrect += Number(sec.incorrect || 0);
      }
    } catch {
      fallbackIds.push(att.id);
    }
  }

  if (fallbackIds.length > 0) {
    const fallbackAnswers = await prisma.attemptAnswer.findMany({
      where: { attemptId: { in: fallbackIds } },
      select: {
        selectedOption: true,
        isCorrect: true,
        question: { select: { subject: true } },
      },
    });

    for (const ans of fallbackAnswers) {
      const bucket = subjBuckets.get(ans.question.subject);
      if (!bucket) continue;
      bucket.total += 1;
      if (ans.selectedOption !== null) {
        if (ans.isCorrect) bucket.correct += 1;
        else bucket.incorrect += 1;
      }
    }
  }

  return SUBJECT_LIST.map((s) => {
    const bucket = subjBuckets.get(s.code)!;
    const attempted = bucket.correct + bucket.incorrect;
    return {
      subject: s.code,
      labelEn: s.labelEn,
      labelHi: s.labelHi,
      total: bucket.total,
      correct: bucket.correct,
      accuracy: attempted > 0 ? Math.round((bucket.correct / attempted) * 100) : 0,
    };
  });
}
