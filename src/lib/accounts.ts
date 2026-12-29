import { cache } from "react";
import { prisma } from "@/lib/db";
import type { UserRole } from "@/lib/session";

export const CORE_ACCOUNT_IDS = {
  OWNER: "owner-primary",
  CADET: "cadet-primary",
  MENTOR: "mentor-primary",
} as const;

export interface MentorPermissionFlags {
  canCreateExams: boolean;
  canEditExams: boolean;
  canDeleteExams: boolean;
  canPublishExams: boolean;
  canManageQuestions: boolean;
  canViewCadetResults: boolean;
  canViewAnalytics: boolean;
  canTakeExams: boolean;
}

export const DEFAULT_MENTOR_PERMISSIONS: MentorPermissionFlags = {
  canCreateExams: true,
  canEditExams: true,
  canDeleteExams: false,
  canPublishExams: true,
  canManageQuestions: true,
  canViewCadetResults: false,
  canViewAnalytics: false,
  canTakeExams: true,
};

let bootstrapped = false;
let bootstrapPromise: Promise<void> | null = null;

function readCleanEnv(val: string | undefined, fallback = ""): string {
  if (!val || val === "[SENSITIVE]") return fallback;
  return val;
}

/**
 * Ensures default singleton settings and the three core protected accounts
 * (OWNER, CADET, MENTOR) exist in the database without ever overwriting
 * existing usernames, passwords, display names, or IDs.
 */
export async function ensureCoreAccounts(force = false): Promise<void> {
  if (bootstrapped && !force) return;
  if (!force && bootstrapPromise) return bootstrapPromise;

  const run = (async () => {

  const cloudProd =
    process.env.VERCEL_ENV === "production" &&
    Boolean(process.env.VERCEL_URL) &&
    !process.env.DATABASE_URL?.startsWith("file:");
  const cadetUser = readCleanEnv(process.env.CADET_USERNAME, cloudProd ? "" : "cadet");
  const mentorUser = readCleanEnv(process.env.MENTOR_USERNAME, cloudProd ? "" : "mentor");
  const ownerUser = readCleanEnv(process.env.OWNER_USERNAME, "");

  const siteSetting = await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      academyName: "IAF – Indian Air Force Academy",
      cadetName: "Cadet",
      targetGoal: "Foundation (Class 6–12) → Indian Air Force",
      defaultLanguage: "en",
    },
  });

  await prisma.securitySetting.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  const coreDefs: Array<{
    id: string;
    role: UserRole;
    username: string;
    displayName: string;
  }> = [
    ...(ownerUser
      ? [
          {
            id: CORE_ACCOUNT_IDS.OWNER,
            role: "OWNER" as const,
            username: ownerUser,
            displayName: "Academy Owner",
          },
        ]
      : []),
    ...(cadetUser
      ? [
          {
            id: CORE_ACCOUNT_IDS.CADET,
            role: "CADET" as const,
            username: cadetUser,
            displayName: siteSetting.cadetName || "Cadet",
          },
        ]
      : []),
    ...(mentorUser
      ? [
          {
            id: CORE_ACCOUNT_IDS.MENTOR,
            role: "MENTOR" as const,
            username: mentorUser,
            displayName: "Mentor",
          },
        ]
      : []),
  ];

  for (const def of coreDefs) {
    const existingById = await prisma.userAccount.findUnique({
      where: { id: def.id },
    });
    if (!existingById) {
      const existingByUsername = await prisma.userAccount.findUnique({
        where: { username: def.username },
      });
      if (!existingByUsername) {
        await prisma.userAccount.create({
          data: {
            id: def.id,
            username: def.username,
            role: def.role,
            displayName: def.displayName,
            passwordHash: null, // Uses configured environment passcode by default
            isActive: true,
            isProtected: true,
          },
        });
      }
    } else if (
      existingById.passwordHash === null &&
      existingById.username !== def.username
    ) {
      const collision = await prisma.userAccount.findUnique({
        where: { username: def.username },
      });
      if (!collision) {
        await prisma.userAccount.update({
          where: { id: existingById.id },
          data: { username: def.username },
        });
      }
    }
  }

  // Ensure every mentor account has a MentorPermission row
  const mentors = await prisma.userAccount.findMany({
    where: { role: "MENTOR" },
    include: { mentorPermission: true },
  });
  for (const m of mentors) {
    if (!m.mentorPermission) {
      await prisma.mentorPermission.create({
        data: {
          userId: m.id,
          ...DEFAULT_MENTOR_PERMISSIONS,
        },
      });
    }
  }

  bootstrapped = true;
  })();

  if (!force) {
    bootstrapPromise = run;
  }

  try {
    await run;
  } finally {
    if (bootstrapPromise === run) {
      bootstrapPromise = null;
    }
  }
}

export function resetAccountBootstrapCache() {
  bootstrapped = false;
  bootstrapPromise = null;
}

/**
 * Returns the environment-configured fallback password for core protected accounts
 * when `passwordHash` in DB is null. Never logged or exposed to clients.
 */
export function getEnvCredentialsForRole(role: UserRole): {
  username: string;
  password: string;
} {
  const cloudProd =
    process.env.VERCEL_ENV === "production" &&
    Boolean(process.env.VERCEL_URL) &&
    !process.env.DATABASE_URL?.startsWith("file:");
  if (role === "OWNER") {
    return {
      username: readCleanEnv(process.env.OWNER_USERNAME),
      password: readCleanEnv(process.env.OWNER_PASSWORD),
    };
  }
  if (role === "MENTOR") {
    return {
      username: readCleanEnv(process.env.MENTOR_USERNAME, cloudProd ? "" : "mentor"),
      password: readCleanEnv(process.env.MENTOR_PASSWORD, cloudProd ? "" : "IAF@Mentor2026"),
    };
  }
  return {
    username: readCleanEnv(process.env.CADET_USERNAME, cloudProd ? "" : "cadet"),
    password: readCleanEnv(process.env.CADET_PASSWORD, cloudProd ? "" : "IAF@Cadet2026"),
  };
}

export const getDefaultSiteSetting = cache(async () => {
  await ensureCoreAccounts();
  return prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      academyName: "IAF – Indian Air Force Academy",
      cadetName: "Cadet",
      targetGoal: "Foundation (Class 6–12) → Indian Air Force",
      defaultLanguage: "en",
    },
  });
});

export const getMentorPermissionsForUser = cache(
  async (userId: string): Promise<MentorPermissionFlags> => {
    await ensureCoreAccounts();
    const perm = await prisma.mentorPermission.findUnique({
      where: { userId },
    });
    if (!perm) {
      return { ...DEFAULT_MENTOR_PERMISSIONS };
    }
    return {
      canCreateExams: perm.canCreateExams,
      canEditExams: perm.canEditExams,
      canDeleteExams: perm.canDeleteExams,
      canPublishExams: perm.canPublishExams,
      canManageQuestions: perm.canManageQuestions,
      canViewCadetResults: perm.canViewCadetResults,
      canViewAnalytics: perm.canViewAnalytics,
      canTakeExams: perm.canTakeExams,
    };
  }
);
