"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Eye, ShieldAlert } from "lucide-react";

interface ExamContentGuardProps {
  candidateName: string;
  sessionLabel: string;
  mode: "exam" | "results";
  lang?: "en" | "hi" | "both";
  children: React.ReactNode;
}

export function ExamContentGuard({
  candidateName,
  sessionLabel,
  mode,
  lang = "en",
  children,
}: ExamContentGuardProps) {
  const [warningMsg, setWarningMsg] = useState<string>("");
  const [privacyCurtain, setPrivacyCurtain] = useState<boolean>(false);
  const [captureAlert, setCaptureAlert] = useState<boolean>(false);
  const [violationCount, setViolationCount] = useState<number>(0);

  const isHi = lang === "hi";

  const triggerWarning = useCallback((msgEn: string, msgHi: string, countViolation = true) => {
    setWarningMsg(isHi ? msgHi : msgEn);
    if (countViolation) {
      setViolationCount((c) => c + 1);
    }
  }, [isHi]);

  useEffect(() => {
    if (!warningMsg) return;
    const timer = setTimeout(() => setWarningMsg(""), 5000);
    return () => clearTimeout(timer);
  }, [warningMsg]);

  // 1. Block copy, cut, contextmenu, drag, print, screenshot & devtools shortcuts
  useEffect(() => {
    const preventEvent = (e: Event, msgEn: string, msgHi: string) => {
      e.preventDefault();
      triggerWarning(msgEn, msgHi);
    };

    const onCopy = (e: ClipboardEvent) =>
      preventEvent(
        e,
        "Copying exam content is disabled.",
        "परीक्षा सामग्री की कॉपी करना प्रतिबंधित है।"
      );
    const onCut = (e: ClipboardEvent) =>
      preventEvent(
        e,
        "Cutting exam content is disabled.",
        "परीक्षा सामग्री को कट करना प्रतिबंधित है।"
      );
    const onContextMenu = (e: MouseEvent) =>
      preventEvent(
        e,
        "Right-click menu is disabled on protected exam content.",
        "सुरक्षित परीक्षा सामग्री पर राइट-क्लिक प्रतिबंधित है।"
      );
    const onDragStart = (e: DragEvent) => e.preventDefault();

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // PrintScreen detection (when delivered to browser)
      if (e.key === "PrintScreen") {
        e.preventDefault();
        setPrivacyCurtain(true);
        triggerWarning(
          "Screenshot attempt detected. Exam content hidden for security.",
          "स्क्रीनशॉट प्रयास का पता चला। सुरक्षा के लिए सामग्री छिपाई गई है।"
        );
        try {
          if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText("").catch(() => {});
          }
        } catch {
          // ignore clipboard permission errors
        }
        return;
      }

      // Block Print (Ctrl+P), Save (Ctrl+S), Copy (Ctrl+C), Cut (Ctrl+X), Select All (Ctrl+A), View Source (Ctrl+U)
      if (
        ctrlOrMeta &&
        ["p", "s", "c", "x", "a", "u"].includes(key)
      ) {
        e.preventDefault();
        triggerWarning(
          key === "p"
            ? "Printing question papers and answer keys is disabled."
            : "Copying or saving protected examination content is disabled.",
          key === "p"
            ? "प्रश्न पत्र और उत्तर कुंजी प्रिंट करना प्रतिबंधित है।"
            : "सुरक्षित परीक्षा सामग्री को कॉपी या सेव करना प्रतिबंधित है।"
        );
        return;
      }

      // Block DevTools shortcuts (F12, Ctrl+Shift+I/J/C)
      if (
        e.key === "F12" ||
        (ctrlOrMeta && e.shiftKey && ["i", "j", "c"].includes(key))
      ) {
        e.preventDefault();
        triggerWarning(
          "Developer tools shortcut is disabled during protected view.",
          "सुरक्षित दृश्य के दौरान डेवलपर टूल्स शॉर्टकट प्रतिबंधित है।"
        );
      }
    };

    // 2. Focus / Visibility Curtain (protects against tab switching & Windows Snipping Tool focus loss)
    const onVisibilityChange = () => {
      if (document.hidden) {
        setPrivacyCurtain(true);
        triggerWarning(
          "Tab switched or minimized. Protected content was hidden.",
          "टैब बदला गया या मिनीमाइज़ किया गया। सुरक्षा के लिए सामग्री छिपाई गई।"
        );
      }
    };

    const onWindowBlur = () => {
      // Slight delay lets internal browser UI focus settle before checking document.hasFocus()
      setTimeout(() => {
        if (!document.hasFocus()) {
          setPrivacyCurtain(true);
        }
      }, 120);
    };

    const onWindowFocus = () => {
      // Keep curtain if captureAlert is active; otherwise user can resume immediately
      if (!captureAlert) {
        setPrivacyCurtain(false);
      }
    };

    const onBeforePrint = () => {
      triggerWarning(
        "Printing is blocked for examination security.",
        "परीक्षा सुरक्षा के लिए प्रिंट करना अवरुद्ध है।"
      );
    };

    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCut);
    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dragstart", onDragStart);
    window.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("focus", onWindowFocus);
    window.addEventListener("beforeprint", onBeforePrint);

    return () => {
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dragstart", onDragStart);
      window.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("focus", onWindowFocus);
      window.removeEventListener("beforeprint", onBeforePrint);
    };
  }, [captureAlert, triggerWarning]);

  // 3. Detect & block in-browser Screen Sharing / getDisplayMedia capture where supported
  useEffect(() => {
    const mediaDevices = navigator.mediaDevices as MediaDevices | undefined;
    if (!mediaDevices || typeof mediaDevices.getDisplayMedia !== "function") {
      return;
    }

    const originalGetDisplayMedia = mediaDevices.getDisplayMedia.bind(mediaDevices);
    try {
      mediaDevices.getDisplayMedia = async () => {
        setCaptureAlert(true);
        setPrivacyCurtain(true);
        triggerWarning(
          "Screen recording or screen sharing detected and blocked!",
          "स्क्रीन रिकॉर्डिंग या स्क्रीन शेयरिंग का पता चला और इसे अवरुद्ध किया गया!"
        );
        throw new DOMException(
          "Screen capture is disabled during IAF Prep examinations.",
          "NotAllowedError"
        );
      };
    } catch {
      // Some strict browser environments make mediaDevices.getDisplayMedia read-only
    }

    // Also monitor active capture tracks if a capture stream was started prior to navigation
    const interval = setInterval(async () => {
      try {
        if ("permissions" in navigator && "query" in navigator.permissions) {
          const status = await navigator.permissions.query({
            name: "display-capture" as PermissionName,
          });
          if (status.state === "granted") {
            // Note: Permission granted does not guarantee active recording, only readiness
          }
        }
      } catch {
        // display-capture permission query not supported on all browsers
      }
    }, 10000);

    return () => {
      clearInterval(interval);
      try {
        mediaDevices.getDisplayMedia = originalGetDisplayMedia;
      } catch {
        // ignore read-only restore
      }
    };
  }, [triggerWarning]);

  const watermarkText = `${candidateName} · IAF Prep · ${sessionLabel}`;

  return (
    <div className="relative exam-protected">
      {/* Security Warning Banner */}
      {(warningMsg || captureAlert) && (
        <div
          role="alert"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-50 bg-rose-950 text-white border border-rose-500 rounded-xl p-3.5 shadow-2xl flex items-start gap-3"
        >
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs space-y-1">
            <div className="font-bold text-rose-200">
              {isHi ? "परीक्षा सुरक्षा चेतावनी" : "Examination Security Alert"}
            </div>
            <p>{warningMsg}</p>
            {violationCount > 0 && (
              <p className="text-[11px] text-rose-300">
                {isHi
                  ? `सुरक्षा घटनाएँ दर्ज: ${violationCount}`
                  : `Security events detected: ${violationCount}`}
              </p>
            )}
          </div>
          {captureAlert && (
            <button
              type="button"
              onClick={() => {
                setCaptureAlert(false);
                setPrivacyCurtain(false);
              }}
              className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-[11px] font-semibold"
            >
              {isHi ? "बंद करें" : "Dismiss"}
            </button>
          )}
        </div>
      )}

      {/* Subtle Anti-Leak Watermark Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-20 overflow-hidden opacity-[0.045]"
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-16 -rotate-24 scale-125 py-12">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="text-xs sm:text-sm font-bold tracking-wider text-slate-900 whitespace-nowrap text-center"
            >
              {watermarkText}
            </div>
          ))}
        </div>
      </div>

      {/* Privacy Curtain Overlay on Focus Loss / Capture Attempt */}
      {privacyCurtain && (
        <div className="fixed inset-0 z-40 bg-[#0B2545]/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 text-center shadow-2xl space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {isHi
                ? "सुरक्षा हेतु परीक्षा सामग्री छिपाई गई है"
                : mode === "exam"
                ? "Examination View Protected"
                : "Answer Key & Results Protected"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {isHi
                ? "विंडो का फ़ोकस हटने या स्क्रीन कैप्चर प्रयास के कारण सामग्री अस्थायी रूप से छिपाई गई है। जारी रखने के लिए नीचे क्लिक करें।"
                : "Protected content was masked because the window lost focus or a screen-capture action was detected. Return focus to continue."}
            </p>
            <button
              type="button"
              onClick={() => {
                setPrivacyCurtain(false);
                setCaptureAlert(false);
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#133B6E] text-white text-sm font-semibold w-full"
            >
              <Eye className="w-4 h-4" />
              <span>{isHi ? "पुनः देखें" : "Resume Protected View"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Protected Content */}
      <div className={privacyCurtain ? "blur-md pointer-events-none" : ""}>
        {children}
      </div>
    </div>
  );
}
