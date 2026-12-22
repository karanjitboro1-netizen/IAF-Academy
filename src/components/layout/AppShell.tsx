"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  BookOpen,
  ClipboardList,
  Compass,
  Crown,
  Download,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  WifiOff,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { usePwa } from "@/components/pwa/PwaProvider";

interface AppShellProps {
  role: "OWNER" | "CADET" | "MENTOR";
  cadetName: string;
  children: React.ReactNode;
}

export function AppShell({ role, cadetName, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t } = useLanguage();
  const {
    isOnline,
    checkingConnection,
    canInstall,
    isStandalone,
    pushSupported,
    pushEnabled,
    triggerInstall,
    retryConnection,
    enablePushAlerts,
  } = usePwa();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);

  const navItems = [
    ...(role === "OWNER"
      ? [
          {
            href: "/owner",
            labelEn: "Owner Console",
            labelHi: "ओनर कंसोल",
            icon: Crown,
          },
        ]
      : []),
    ...(role === "MENTOR"
      ? [
          {
            href: "/mentor",
            labelEn: "Mentor Home",
            labelHi: "मेंटोर होम",
            icon: LayoutDashboard,
          },
        ]
      : [
          {
            href: "/dashboard",
            labelEn: "Dashboard",
            labelHi: "डैशबोर्ड",
            icon: LayoutDashboard,
          },
        ]),
    {
      href: "/tests",
      labelEn: "Examinations",
      labelHi: "परीक्षाएँ",
      icon: ClipboardList,
    },
    {
      href: "/history",
      labelEn: "History & Progress",
      labelHi: "इतिहास और प्रगति",
      icon: History,
    },
    {
      href: "/iaf-hub",
      labelEn: "IAF Awareness Hub",
      labelHi: "वायु सेना ज्ञान केंद्र",
      icon: Compass,
    },
    ...(role === "MENTOR" || role === "OWNER"
      ? [
          {
            href: "/admin",
            labelEn: role === "OWNER" ? "Question & Exam Studio" : "Mentor Studio",
            labelHi: role === "OWNER" ? "प्रश्न और परीक्षा स्टूडियो" : "मेंटोर स्टूडियो",
            icon: ShieldCheck,
          },
        ]
      : []),
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleInstallClick() {
    const result = await triggerInstall();
    if (result === "manual") {
      setInstallHelpOpen(true);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top IAF Header */}
      <header className="sticky top-0 z-40 bg-[#0B2545] text-white border-b border-sky-900/60 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link
            href={
              role === "OWNER"
                ? "/owner"
                : role === "MENTOR"
                ? "/mentor"
                : "/dashboard"
            }
            className="flex items-center gap-3 min-w-0"
          >
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-sky-400 to-blue-700 flex items-center justify-center border border-sky-300/40 shrink-0 shadow">
              <Award className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm sm:text-base tracking-tight truncate">
                IAF Prep
              </div>
              <div className="text-[11px] text-sky-300 truncate">
                {t("Indian Air Force Academy · Private CBT Portal", "भारतीय वायु सेना अकादमी · निजी परीक्षा पोर्टल")}
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? "bg-sky-600 text-white shadow-sm"
                      : "text-slate-200 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t(item.labelEn, item.labelHi)}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500 text-slate-950 text-[11px] font-bold">
                <WifiOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t("Offline", "ऑफ़लाइन")}</span>
              </span>
            )}

            {pushSupported && !pushEnabled && (
              <button
                type="button"
                onClick={() => enablePushAlerts()}
                title={t("Enable Exam Alerts", "परीक्षा अलर्ट चालू करें")}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-sky-600/80 text-sky-100 transition"
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t("Alerts", "अलर्ट")}</span>
              </button>
            )}

            {!isStandalone && (
              <button
                type="button"
                onClick={handleInstallClick}
                title={t("Install IAF Prep App", "IAF Prep ऐप इंस्टॉल करें")}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  canInstall
                    ? "bg-sky-500 hover:bg-sky-400 text-white shadow"
                    : "bg-white/10 hover:bg-white/20 text-sky-200"
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t("Install App", "ऐप इंस्टॉल")}</span>
              </button>
            )}

            {/* Language Switch */}
            <div className="flex items-center bg-slate-900/60 border border-slate-700 rounded-lg p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-2 py-1 rounded-md transition ${
                  lang === "en"
                    ? "bg-sky-500 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("hi")}
                className={`px-2 py-1 rounded-md transition ${
                  lang === "hi"
                    ? "bg-sky-500 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                हिन्दी
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-lg text-xs">
              <BookOpen className="w-3.5 h-3.5 text-sky-300" />
              <span className="font-medium">
                {cadetName}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-sky-500/30 text-[10px] font-bold uppercase tracking-wide text-sky-100">
                {role}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title={t("Logout", "लॉग आउट")}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-rose-600/80 text-white transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t("Logout", "बाहर")}</span>
            </button>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-sky-900/60 bg-[#081c36] px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    active
                      ? "bg-sky-600 text-white"
                      : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t(item.labelEn, item.labelHi)}</span>
                </Link>
              );
            })}
            {pushSupported && !pushEnabled && (
              <button
                type="button"
                onClick={() => enablePushAlerts()}
                title={t("Enable Exam Alerts", "परीक्षा अलर्ट चालू करें")}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-sky-600/80 text-sky-100 transition"
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t("Alerts", "अलर्ट")}</span>
              </button>
            )}

            {!isStandalone && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  handleInstallClick();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-sky-300 hover:bg-white/10"
              >
                <Download className="w-4 h-4" />
                <span>{t("Install IAF Prep App", "IAF Prep ऐप इंस्टॉल करें")}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-300 hover:bg-rose-950/50"
            >
              <LogOut className="w-4 h-4" />
              <span>{t("Logout", "लॉग आउट")}</span>
            </button>
          </div>
        )}
      </header>

      {!isOnline && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs font-medium text-amber-900 flex flex-wrap items-center justify-center gap-3">
          <span>
            {t(
              "Connection unavailable. Online examination mode requires an active server connection.",
              "कनेक्शन उपलब्ध नहीं है। ऑनलाइन परीक्षा के लिए सर्वर कनेक्शन आवश्यक है।"
            )}
          </span>
          <button
            type="button"
            disabled={checkingConnection}
            onClick={() => retryConnection()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold disabled:opacity-60"
          >
            <RefreshCw className={`w-3 h-3 ${checkingConnection ? "animate-spin" : ""}`} />
            <span>
              {checkingConnection
                ? t("Checking...", "जाँच हो रही है...")
                : t("Retry Connection", "पुनः प्रयास करें")}
            </span>
          </button>
        </div>
      )}

      {/* Install Instructions Modal (Windows 11 / Android fallback) */}
      {installHelpOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {t("Install IAF Prep App", "IAF Prep ऐप इंस्टॉल करें")}
              </h3>
              <button
                type="button"
                onClick={() => setInstallHelpOpen(false)}
                className="p-1 rounded hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs sm:text-sm text-slate-600">
              <div>
                <p className="font-semibold text-slate-900">
                  {t("Windows 11 PC (Edge or Chrome):", "Windows 11 PC (Edge / Chrome):")}
                </p>
                <p>
                  {t(
                    "Click the Install icon in the right side of the address bar, or open Browser Menu (⋮ / ⋯) → Apps → Install this site as an app.",
                    "ब्राउज़र के एड्रेस बार के दाएँ कोने में Install आइकन दबाएं, या Menu → Apps → Install IAF Prep चुनें।"
                  )}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-900">
                  {t("Android Mobile (Chrome):", "Android मोबाइल (Chrome):")}
                </p>
                <p>
                  {t(
                    "Tap the ⋮ menu in Chrome and select 'Install app' or 'Add to Home screen'. (Note: PWA install on Android works when accessed over HTTPS or localhost.)",
                    "Chrome में ⋮ मेनू खोलकर 'Install app' या 'Add to Home screen' चुनें। (Android पर पूर्ण PWA इंस्टॉलेशन HTTPS होस्टिंग पर काम करता है।)"
                  )}
                </p>
              </div>
            </div>
            <div className="text-right">
              <button
                type="button"
                onClick={() => setInstallHelpOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
              >
                {t("Got It", "समझ गया")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        {t(
          "IAF Prep · Indian Air Force Academy · Private Preparation Portal",
          "IAF Prep · भारतीय वायु सेना अकादमी · निजी तैयारी पोर्टल"
        )}
      </footer>
    </div>
  );
}
