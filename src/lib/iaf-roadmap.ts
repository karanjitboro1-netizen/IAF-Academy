export type RoadmapBody = {
  stageEn?: unknown;
  stageHi?: unknown;
  descEn?: unknown;
  descHi?: unknown;
  eligibility?: unknown;
  ageCriteria?: unknown;
  educationQualification?: unknown;
  selectionProcess?: unknown;
  preparationGuidance?: unknown;
  imageUrl?: unknown;
  sortOrder?: unknown;
  isActive?: unknown;
};

const REQUIRED_TEXT_FIELDS = [
  { key: "stageEn", max: 300 },
  { key: "stageHi", max: 300 },
  { key: "descEn", max: 5000 },
  { key: "descHi", max: 5000 },
] as const;

const OPTIONAL_TEXT_FIELDS = [
  { key: "eligibility", max: 1000 },
  { key: "ageCriteria", max: 500 },
  { key: "educationQualification", max: 1000 },
  { key: "selectionProcess", max: 2000 },
  { key: "preparationGuidance", max: 3000 },
] as const;

function isValidImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > 2048) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Validates incoming JSON body for Career Roadmap POST (requireAll = true) and PATCH (requireAll = false).
 */
export function validateRoadmapBody(
  body: RoadmapBody,
  requireAll: boolean
): string | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Invalid request body.";
  }

  for (const field of REQUIRED_TEXT_FIELDS) {
    const value = body[field.key];
    if (requireAll || value !== undefined) {
      if (
        typeof value !== "string" ||
        !value.trim() ||
        value.length > field.max
      ) {
        return `Invalid or missing ${field.key}.`;
      }
    }
  }

  for (const field of OPTIONAL_TEXT_FIELDS) {
    const value = body[field.key];
    if (
      value !== undefined &&
      value !== null &&
      (typeof value !== "string" || value.length > field.max)
    ) {
      return `Invalid ${field.key}.`;
    }
  }

  if (body.imageUrl !== undefined && body.imageUrl !== null) {
    if (typeof body.imageUrl !== "string" || !isValidImageUrl(body.imageUrl)) {
      return "Invalid imageUrl.";
    }
  }

  if (
    body.sortOrder !== undefined &&
    (!Number.isInteger(body.sortOrder) ||
      (body.sortOrder as number) < 0 ||
      (body.sortOrder as number) > 100000)
  ) {
    return "Invalid sortOrder.";
  }

  if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
    return "Invalid isActive.";
  }

  return null;
}

/**
 * Normalizes validated roadmap fields for Prisma create or partial update.
 */
export function extractRoadmapData(body: RoadmapBody, includeDefaults: boolean) {
  const imageValue =
    body.imageUrl === null
      ? null
      : typeof body.imageUrl === "string"
        ? body.imageUrl.trim() || null
        : undefined;

  return {
    ...(typeof body.stageEn === "string" ? { stageEn: body.stageEn.trim() } : {}),
    ...(typeof body.stageHi === "string" ? { stageHi: body.stageHi.trim() } : {}),
    ...(typeof body.descEn === "string" ? { descEn: body.descEn.trim() } : {}),
    ...(typeof body.descHi === "string" ? { descHi: body.descHi.trim() } : {}),
    ...(typeof body.eligibility === "string"
      ? { eligibility: body.eligibility.trim() }
      : includeDefaults
        ? { eligibility: "" }
        : {}),
    ...(typeof body.ageCriteria === "string"
      ? { ageCriteria: body.ageCriteria.trim() }
      : includeDefaults
        ? { ageCriteria: "" }
        : {}),
    ...(typeof body.educationQualification === "string"
      ? { educationQualification: body.educationQualification.trim() }
      : includeDefaults
        ? { educationQualification: "" }
        : {}),
    ...(typeof body.selectionProcess === "string"
      ? { selectionProcess: body.selectionProcess.trim() }
      : includeDefaults
        ? { selectionProcess: "" }
        : {}),
    ...(typeof body.preparationGuidance === "string"
      ? { preparationGuidance: body.preparationGuidance.trim() }
      : includeDefaults
        ? { preparationGuidance: "" }
        : {}),
    ...(imageValue !== undefined
      ? { imageUrl: imageValue }
      : includeDefaults
        ? { imageUrl: null }
        : {}),
    ...(typeof body.sortOrder === "number"
      ? { sortOrder: body.sortOrder }
      : includeDefaults
        ? { sortOrder: 0 }
        : {}),
    ...(typeof body.isActive === "boolean"
      ? { isActive: body.isActive }
      : includeDefaults
        ? { isActive: true }
        : {}),
  };
}
