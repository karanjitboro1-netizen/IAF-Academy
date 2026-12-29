"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaContextValue {
  isOnline: boolean;
  checkingConnection: boolean;
  canInstall: boolean;
  isStandalone: boolean;
  updateAvailable: boolean;
  updating: boolean;
  pushSupported: boolean;
  pushEnabled: boolean;
  lastCatalogVersion: number | null;
  triggerInstall: () => Promise<"prompted" | "manual">;
  updateNow: () => void;
  retryConnection: () => Promise<boolean>;
  enablePushAlerts: () => Promise<boolean>;
}

const PwaContext = createContext<PwaContextValue>({
  isOnline: true,
  checkingConnection: false,
  canInstall: false,
  isStandalone: false,
  updateAvailable: false,
  updating: false,
  pushSupported: false,
  pushEnabled: false,
  lastCatalogVersion: null,
  triggerInstall: async () => "manual",
  updateNow: () => {},
  retryConnection: async () => true,
  enablePushAlerts: async () => false,
});

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isOnline, setIsOnline] = useState(true);
  const [checkingConnection, setCheckingConnection] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [lastCatalogVersion, setLastCatalogVersion] = useState<number | null>(
    null
  );

  const catalogVersionRef = useRef<number | null>(null);
  const userTriggeredUpdateRef = useRef(false);
  const lastCheckAtRef = useRef<number>(0);

  const verifyConnectivity = useCallback(async (showSpinner = false) => {
    if (showSpinner) setCheckingConnection(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch("/api/health", {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timer);
      // Any valid HTTP response from our origin confirms server reachability
      const reachable = res.status > 0;
      setIsOnline(reachable);
      return reachable;
    } catch {
      clearTimeout(timer);
      setIsOnline(false);
      return false;
    } finally {
      if (showSpinner) setCheckingConnection(false);
    }
  }, []);

  const checkCatalogSync = useCallback(async () => {
    try {
      const res = await fetch("/api/exams/sync-version", {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.catalogVersion === "number") {
        const prev = catalogVersionRef.current;
        catalogVersionRef.current = data.catalogVersion;
        setLastCatalogVersion(data.catalogVersion);

        if (prev !== null && data.catalogVersion > prev) {
          window.dispatchEvent(
            new CustomEvent("iaf:catalog-updated", { detail: data })
          );
          if (!window.location.pathname.startsWith("/exam/")) {
            router.refresh();
          }
        }
      }
    } catch {
      // Do not falsely mark globally offline on transient catalog poll errors
    }
  }, [router]);

  const syncPushSubscription = useCallback(async (requestPermission = false) => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      return false;
    }

    try {
      let permission = Notification.permission;
      if (permission === "default" && requestPermission) {
        permission = await Notification.requestPermission();
      }
      if (permission !== "granted") {
        setPushEnabled(false);
        return false;
      }

      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();

      if (!sub) {
        const keyRes = await fetch("/api/push/vapid-public-key", {
          cache: "no-store",
        });
        if (!keyRes.ok) return false;
        const keyData = await keyRes.json();
        if (!keyData.publicKey) return false;

        const keyBytes = urlBase64ToUint8Array(keyData.publicKey);
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes.buffer as ArrayBuffer,
        });
      }

      const subJson = sub.toJSON();
      const saveRes = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: sub.endpoint,
          keys: subJson.keys,
        }),
      });
      if (saveRes.ok) {
        setPushEnabled(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    let registration: ServiceWorkerRegistration | undefined;
    let reloading = false;
    const hadController = Boolean(navigator.serviceWorker?.controller);

    setIsStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean })
          .standalone === true
    );

    const canPush =
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;
    setPushSupported(canPush);

    // Reliable connectivity probe instead of trusting navigator.onLine blindly
    lastCheckAtRef.current = Date.now();
    verifyConnectivity(false);
    checkCatalogSync();
    if (canPush && Notification.permission === "granted") {
      syncPushSubscription(false);
    }

    const onOnline = () => {
      verifyConnectivity(false).then((ok) => {
        if (ok) checkCatalogSync();
      });
    };

    const onOffline = () => {
      // Double-check /api/health before declaring Offline (fixes false localhost offline state)
      verifyConnectivity(false);
    };

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    const checkWaitingWorker = () => {
      if (registration?.waiting && navigator.serviceWorker.controller) {
        setUpdateAvailable(true);
      }
    };

    const onControllerChange = () => {
      const inActiveExam = window.location.pathname.startsWith("/exam/");
      if (
        hadController &&
        !reloading &&
        (userTriggeredUpdateRef.current || !inActiveExam)
      ) {
        reloading = true;
        window.location.reload();
      }
    };

    const checkForUpdates = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      // Cooldown prevents duplicate back-to-back requests from simultaneous focus + visibilitychange events
      if (now - lastCheckAtRef.current < 15_000) return;
      lastCheckAtRef.current = now;

      registration?.update().catch(() => {});
      verifyConnectivity(false).then((ok) => {
        if (ok) checkCatalogSync();
      });
    };

    const onUpdateFound = () => {
      const installingWorker = registration?.installing;
      if (!installingWorker) return;

      installingWorker.addEventListener("statechange", () => {
        if (
          installingWorker.state === "installed" &&
          navigator.serviceWorker.controller
        ) {
          setUpdateAvailable(true);
        }
      });
    };

    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === "EXAM_CATALOG_UPDATED") {
        checkCatalogSync();
        window.dispatchEvent(
          new CustomEvent("iaf:catalog-updated", { detail: event.data })
        );
        if (!window.location.pathname.startsWith("/exam/")) {
          router.refresh();
        }
      }
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    window.addEventListener("focus", checkForUpdates);
    document.addEventListener("visibilitychange", checkForUpdates);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        onControllerChange
      );
      navigator.serviceWorker.addEventListener("message", onSwMessage);

      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => {
          registration = reg;
          checkWaitingWorker();
          reg.addEventListener("updatefound", onUpdateFound);
          return reg.update().catch(() => {});
        })
        .catch(() => {});
    }

    const syncInterval = setInterval(() => {
      if (document.visibilityState === "visible") {
        lastCheckAtRef.current = Date.now();
        checkCatalogSync();
      }
    }, 30_000);

    return () => {
      clearInterval(syncInterval);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      window.removeEventListener("focus", checkForUpdates);
      document.removeEventListener("visibilitychange", checkForUpdates);

      navigator.serviceWorker?.removeEventListener(
        "controllerchange",
        onControllerChange
      );
      navigator.serviceWorker?.removeEventListener("message", onSwMessage);
      registration?.removeEventListener("updatefound", onUpdateFound);
    };
  }, [checkCatalogSync, router, syncPushSubscription, verifyConnectivity]);

  // Automatic recovery loop when offline
  useEffect(() => {
    if (isOnline) return;
    const recoveryTimer = setInterval(() => {
      verifyConnectivity(false).then((ok) => {
        if (ok) checkCatalogSync();
      });
    }, 5000);
    return () => clearInterval(recoveryTimer);
  }, [checkCatalogSync, isOnline, verifyConnectivity]);

  async function triggerInstall(): Promise<"prompted" | "manual"> {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;

      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }

      return "prompted";
    }

    return "manual";
  }

  function updateNow() {
    if (!("serviceWorker" in navigator)) return;

    userTriggeredUpdateRef.current = true;
    setUpdating(true);

    navigator.serviceWorker.ready
      .then((registration) => {
        const waitingWorker = registration.waiting;

        if (waitingWorker) {
          waitingWorker.postMessage({ type: "SKIP_WAITING" });
        } else {
          registration.update().catch(() => {});
          setUpdating(false);
        }
      })
      .catch(() => setUpdating(false));
  }

  return (
    <PwaContext.Provider
      value={{
        isOnline,
        checkingConnection,
        canInstall: Boolean(deferredPrompt),
        isStandalone,
        updateAvailable,
        updating,
        pushSupported,
        pushEnabled,
        lastCatalogVersion,
        triggerInstall,
        updateNow,
        retryConnection: () => verifyConnectivity(true),
        enablePushAlerts: () => syncPushSubscription(true),
      }}
    >
      {updateAvailable && (
        <div
          role="status"
          style={{
            position: "fixed",
            top: 12,
            left: 12,
            right: 12,
            zIndex: 99999,
            background: "#0B2545",
            color: "#FFFFFF",
            padding: "16px",
            borderRadius: "12px",
            boxShadow: "0 4px 18px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div>
            <strong>IAF Prep Update Available</strong>
            <div style={{ fontSize: 13, marginTop: 4 }}>
              A new version is ready to install.
            </div>
          </div>

          <button
            type="button"
            onClick={updateNow}
            disabled={updating}
            style={{
              background: "#FFFFFF",
              color: "#0B2545",
              border: 0,
              borderRadius: 8,
              padding: "10px 14px",
              fontWeight: 700,
              whiteSpace: "nowrap",
              cursor: "pointer",
            }}
          >
            {updating ? "Updating..." : "Update Now"}
          </button>
        </div>
      )}

      {children}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  return useContext(PwaContext);
}
