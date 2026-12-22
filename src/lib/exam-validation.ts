export interface ValidatableQuestionInput {
  subject: string;
  topic: string;
  questionEn: string;
  questionHi?: string;
  optionsEn: string[];
  optionsHi?: string[];
  correctOption: number;
  explanationEn?: string;
  explanationHi?: string;
  explanationImage?: string | null;
}

export interface ValidatableExamInput {
  titleEn: string;
  titleHi?: string;
  type?: string;
  examTrack?: string;
  difficulty?: string;
  durationMinutes: number;
  marksPerCorrect: number;
  negativeMarks: number;
  questions: ValidatableQuestionInput[];
}

export interface ExamValidationReport {
  valid: boolean;
  errors: string[];
  warnings: string[];
  summary: {
    questionCount: number;
    subjects: string[];
    withHindiCount: number;
    withExplanationImageCount: number;
  };
}

const MAX_IMAGE_DATA_URI_LENGTH = 2_100_000; // ~1.5 MB binary

export function validateExplanationImage(
  value: string | null | undefined
): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("/images/")) {
    if (trimmed.length > 512) {
      return "Image path is too long.";
    }
    return null;
  }

  if (trimmed.startsWith("https://")) {
    if (trimmed.length > 1024) {
      return "Image URL is too long.";
    }
    try {
      new URL(trimmed);
      return null;
    } catch {
      return "Invalid HTTPS image URL.";
    }
  }

  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    if (trimmed.length > MAX_IMAGE_DATA_URI_LENGTH) {
      return "Uploaded explanation image exceeds 1.5 MB limit.";
    }
    return null;
  }

  return "Explanation image must be a PNG/JPG/WebP/GIF upload, /images/* path, or https:// URL.";
}

export function validateExamPackage(
  input: ValidatableExamInput
): ExamValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!input.titleEn || input.titleEn.trim().length < 3) {
    errors.push("Exam English title must be at least 3 characters.");
  }
  if (!input.titleHi || !input.titleHi.trim()) {
    warnings.push("Hindi title is blank; English title will be used as fallback.");
  }
  if (
    typeof input.durationMinutes !== "number" ||
    !Number.isFinite(input.durationMinutes) ||
    input.durationMinutes < 5 ||
    input.durationMinutes > 240
  ) {
    errors.push("Exam duration must be between 5 and 240 minutes.");
  }
  if (
    typeof input.marksPerCorrect !== "number" ||
    !Number.isFinite(input.marksPerCorrect) ||
    input.marksPerCorrect <= 0
  ) {
    errors.push("Marks per correct answer must be greater than 0.");
  }
  if (
    typeof input.negativeMarks !== "number" ||
    !Number.isFinite(input.negativeMarks) ||
    input.negativeMarks < 0
  ) {
    errors.push("Negative marks cannot be negative.");
  }

  const questions = Array.isArray(input.questions) ? input.questions : [];
  if (questions.length === 0) {
    errors.push("Examination must contain at least 1 question.");
  }

  const subjectSet = new Set<string>();
  let withHindiCount = 0;
  let withExplanationImageCount = 0;

  questions.forEach((q, idx) => {
    const label = `Q${idx + 1}`;
    if (!q.subject?.trim()) errors.push(`${label}: Subject is missing.`);
    else subjectSet.add(q.subject.trim());

    if (!q.topic?.trim()) errors.push(`${label}: Topic is missing.`);
    if (!q.questionEn?.trim()) errors.push(`${label}: English question text is missing.`);

    if (
      !Array.isArray(q.optionsEn) ||
      q.optionsEn.length !== 4 ||
      q.optionsEn.some((o) => !String(o).trim())
    ) {
      errors.push(`${label}: Must have 4 non-empty English options.`);
    }

    if (
      typeof q.correctOption !== "number" ||
      q.correctOption < 0 ||
      q.correctOption > 3
    ) {
      errors.push(`${label}: correctOption must be 0, 1, 2, or 3.`);
    }

    const imgErr = validateExplanationImage(q.explanationImage);
    if (imgErr) {
      errors.push(`${label}: ${imgErr}`);
    } else if (q.explanationImage?.trim()) {
      withExplanationImageCount++;
    }

    if (q.questionHi?.trim() && q.questionHi.trim() !== q.questionEn?.trim()) {
      withHindiCount++;
    }
    if (!q.explanationEn?.trim()) {
      warnings.push(`${label}: No explanation text provided.`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    summary: {
      questionCount: questions.length,
      subjects: Array.from(subjectSet),
      withHindiCount,
      withExplanationImageCount,
    },
  };
}
