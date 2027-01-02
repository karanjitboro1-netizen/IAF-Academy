import type { LangMode } from "@/lib/constants";

export type ConnectivityState = "ONLINE" | "OFFLINE" | "TRANSIENT";

export interface ConnectivityProbeResult {
  state: ConnectivityState;
  httpStatus?: number;
}

export type StartExamFailureKind =
  | "AUTH"
  | "CLIENT"
  | "SERVER"
  | "OFFLINE"
  | "TRANSIENT";

export type StartOnlineExamResult =
  | {
      ok: true;
      connectivity: "ONLINE";
      attemptId: string;
      resumed: boolean;
    }
  | {
      ok: false;
      kind: StartExamFailureKind;
      connectivity: ConnectivityState;
      message: string;
      redirectToLogin?: boolean;
    };

function pickText(lang: string, en: string, hi: string): string {
  return lang === "hi" ? hi : en;
}

function createClientRequestId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function delay(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isAbortLikeError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "name" in err &&
    (err as { name?: unknown }).name === "AbortError"
  );
}

function isBrowserNavigatorOnline(explicit?: boolean): boolean {
  if (typeof explicit === "boolean") return explicit;
  if (typeof navigator !== "undefined" && typeof navigator.onLine === "boolean") {
    return navigator.onLine;
  }
  return true;
}

/**
 * Classifies backend connectivity accurately without conflating HTTP 5xx errors
 * or temporary /api/health timeouts with genuine internet disconnection.
 */
export async function probeBackendConnectivity(options?: {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxAttempts?: number;
  retryDelayMs?: number;
  browserOnLine?: boolean;
}): Promise<ConnectivityProbeResult> {
  const fetchImpl = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? 5000;
  const maxAttempts = Math.max(1, options?.maxAttempts ?? 2);
  const retryDelayMs = options?.retryDelayMs ?? 250;
  const browserOnline = isBrowserNavigatorOnline(options?.browserOnLine);

  let lastResult: ConnectivityProbeResult = {
    state: browserOnline ? "TRANSIENT" : "OFFLINE",
  };

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt > 0) {
      await delay(retryDelayMs);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl("/api/health", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.ok) {
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
        } | null;
        if (!data || data.ok !== false) {
          return { state: "ONLINE", httpStatus: res.status };
        }
        lastResult = { state: "TRANSIENT", httpStatus: res.status };
        continue;
      }

      // Any non-2xx response from our origin means the network IS reachable; backend is degraded/transient
      lastResult = { state: "TRANSIENT", httpStatus: res.status };
    } catch (err: unknown) {
      clearTimeout(timer);
      if (isAbortLikeError(err)) {
        lastResult = {
          state: browserOnline ? "TRANSIENT" : "OFFLINE",
        };
      } else {
        lastResult = { state: "OFFLINE" };
      }
    }
  }

  return lastResult;
}

export async function startOnlineExamAttempt(params: {
  examId: string;
  forceNew?: boolean;
  preferredLang: LangMode;
  uiLang?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  retryDelayMs?: number;
  browserOnLine?: boolean;
  clientRequestId?: string;
}): Promise<StartOnlineExamResult> {
  const fetchImpl = params.fetchImpl ?? fetch;
  const uiLang = params.uiLang ?? params.preferredLang;
  const timeoutMs = params.timeoutMs ?? 18_000;
  const retryDelayMs = params.retryDelayMs ?? 350;
  const requestId = params.clientRequestId || createClientRequestId();

  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) {
      await delay(retryDelayMs);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let res: Response;
    try {
      res = await fetchImpl("/api/attempts/start", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: params.examId,
          forceNew: Boolean(params.forceNew),
          preferredLang: params.preferredLang,
          clientRequestId: requestId,
          isRetry: attempt > 0,
        }),
        signal: controller.signal,
      });
    } catch (err: unknown) {
      clearTimeout(timer);
      // Retry once safely for transient timeouts or connection blips using same clientRequestId
      if (attempt === 0) {
        continue;
      }

      const probe = await probeBackendConnectivity({
        fetchImpl,
        timeoutMs: 4000,
        maxAttempts: 1,
        browserOnLine: params.browserOnLine,
      });

      if (probe.state === "OFFLINE" || (!isAbortLikeError(err) && !isBrowserNavigatorOnline(params.browserOnLine))) {
        return {
          ok: false,
          kind: "OFFLINE",
          connectivity: "OFFLINE",
          message: pickText(
            uiLang,
            "Internet connection required for Online Examination.",
            "ऑनलाइन परीक्षा शुरू करने के लिए इंटरनेट कनेक्शन आवश्यक है।"
          ),
        };
      }

      return {
        ok: false,
        kind: "TRANSIENT",
        connectivity: "TRANSIENT",
        message: pickText(
          uiLang,
          "Temporary connection or timeout issue while reaching the examination server. Please try again.",
          "परीक्षा सर्वर से जुड़ने में अस्थायी समस्या या समय समाप्त हुआ। कृपया पुनः प्रयास करें।"
        ),
      };
    } finally {
      clearTimeout(timer);
    }

    const data = (await res.json().catch(() => null)) as {
      attemptId?: string;
      resumed?: boolean;
      error?: string;
    } | null;

    if (res.status === 401) {
      return {
        ok: false,
        kind: "AUTH",
        connectivity: "ONLINE",
        redirectToLogin: true,
        message: pickText(
          uiLang,
          "Your session has expired. Please log in again to continue.",
          "आपका सत्र समाप्त हो गया है। जारी रखने के लिए कृपया पुनः लॉग इन करें।"
        ),
      };
    }

    if (res.status === 403) {
      return {
        ok: false,
        kind: "AUTH",
        connectivity: "ONLINE",
        message:
          data?.error ||
          pickText(
            uiLang,
            "You do not have permission to take this examination.",
            "आपको यह परीक्षा देने की अनुमति नहीं है।"
          ),
      };
    }

    if (res.ok && data?.attemptId) {
      return {
        ok: true,
        connectivity: "ONLINE",
        attemptId: data.attemptId,
        resumed: Boolean(data.resumed),
      };
    }

    // Retry once on transient 5xx / 408 / 429 or malformed server body
    const isTransientHttp =
      res.status >= 500 ||
      res.status === 408 ||
      res.status === 429 ||
      res.ok;

    if (isTransientHttp) {
      if (attempt === 0) {
        continue;
      }
      return {
        ok: false,
        kind: "SERVER",
        connectivity: "TRANSIENT",
        message:
          data?.error ||
          pickText(
            uiLang,
            "Examination server is temporarily unavailable. Please try again in a moment.",
            "परीक्षा सर्वर अस्थायी रूप से अनुपलब्ध है। कृपया थोड़ी देर में पुनः प्रयास करें।"
          ),
      };
    }

    return {
      ok: false,
      kind: "CLIENT",
      connectivity: "ONLINE",
      message:
        data?.error ||
        pickText(
          uiLang,
          "Could not start examination.",
          "परीक्षा शुरू नहीं हो सकी।"
        ),
    };
  }

  return {
    ok: false,
    kind: "TRANSIENT",
    connectivity: "TRANSIENT",
    message: pickText(
      uiLang,
      "Could not start examination. Please try again.",
      "परीक्षा शुरू नहीं हो सकी। कृपया पुनः प्रयास करें।"
    ),
  };
}
