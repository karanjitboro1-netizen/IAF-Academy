import { sendNotification, setVapidDetails } from "web-push";
import { prisma } from "@/lib/db";

let vapidConfigured = false;

function ensureVapidConfigured(): boolean {
  if (vapidConfigured) return true;
  const publicKey =
    process.env.VAPID_PUBLIC_KEY ||
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    "";
  const privateKey = process.env.VAPID_PRIVATE_KEY || "";
  const rawSubject = process.env.VAPID_SUBJECT || "mailto:admin@iaf-prep.app";
  const subject =
    rawSubject.startsWith("mailto:") || rawSubject.startsWith("https://")
      ? rawSubject
      : `mailto:${rawSubject}`;

  if (!publicKey || !privateKey) {
    return false;
  }

  setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;
  return true;
}

export async function sendExamPublishedNotifications(exam: {
  id: string;
  titleEn: string;
  titleHi: string;
  questionCount: number;
  durationMinutes: number;
}): Promise<{ notifiedCount: number; attemptedCount: number }> {
  if (!ensureVapidConfigured()) {
    return { notifiedCount: 0, attemptedCount: 0 };
  }

  // Notify registered Cadet & Mentor subscriptions
  const accounts = await prisma.userAccount.findMany({
    where: { role: { in: ["CADET", "MENTOR"] }, isActive: true },
    select: { username: true },
  });
  const allowedUsernames = new Set(
    accounts.map((a) => a.username.toLowerCase())
  );

  const subscriptions = await prisma.pushSubscription.findMany();
  const targetSubs =
    allowedUsernames.size > 0
      ? subscriptions.filter((s) =>
          allowedUsernames.has(s.username.toLowerCase())
        )
      : subscriptions;

  if (targetSubs.length === 0) {
    return { notifiedCount: 0, attemptedCount: 0 };
  }

  const payload = JSON.stringify({
    title: "IAF Prep · New Examination Published",
    body: `${exam.titleEn} (${exam.questionCount} Qs · ${exam.durationMinutes} min) is now live.`,
    url: "/tests",
    examId: exam.id,
    tag: `iaf-exam-${exam.id}`,
  });

  let notifiedCount = 0;
  for (const sub of targetSubs) {
    try {
      await sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        payload
      );
      notifiedCount += 1;
    } catch (err: unknown) {
      const statusCode =
        typeof err === "object" && err !== null && "statusCode" in err
          ? Number((err as { statusCode?: number }).statusCode)
          : 0;
      if (statusCode === 404 || statusCode === 410) {
        await prisma.pushSubscription
          .delete({ where: { id: sub.id } })
          .catch(() => {});
      }
    }
  }

  return { notifiedCount, attemptedCount: targetSubs.length };
}
