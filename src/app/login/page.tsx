"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Award, Crown, Download, Lock, Shield, UserCheck } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { usePwa } from "@/components/pwa/PwaProvider";

type LoginRoleTab = "CADET" | "MENTOR" | "OWNER";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, setLang, t } = useLanguage();
  const { canInstall, isStandalone, triggerInstall } = usePwa();

  const [roleTab, setRoleTab] = useState<LoginRoleTab>("CADET");
  const [username, setUsername] = useState("cadet");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function switchRole(nextRole: LoginRoleTab) {
    setRoleTab(nextRole);
    setUsername(
      nextRole === "CADET" ? "cadet" : nextRole === "MENTOR" ? "mentor" : ""
    );
    setPassword("");
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          expectedRole: roleTab,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        setLoading(false);
        return;
      }
      const nextPath = searchParams.get("next");
      if (nextPath && nextPath.startsWith("/")) {
        router.push(nextPath);
      } else if (data.role === "OWNER") {
        router.push("/owner");
      } else if (data.role === "MENTOR") {
        router.push("/mentor");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#061830] via-[#0B2545] to-[#133B6E] flex flex-col justify-center items-center p-4">
      {/* Language Switcher Top Right */}
      <div className="w-full max-w-md flex justify-end mb-4">
        <div className="flex items-center bg-white/10 border border-white/20 rounded-lg p-1 text-xs font-semibold text-white">
          <button
            type="button"
            onClick={() => setLang("en")}
            className={`px-3 py-1 rounded-md transition ${
              lang === "en" ? "bg-sky-500 text-white" : "text-slate-200"
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLang("hi")}
            className={`px-3 py-1 rounded-md transition ${
              lang === "hi" ? "bg-sky-500 text-white" : "text-slate-200"
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-[#0B2545] px-6 py-6 text-white text-center border-b border-sky-800/60">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg border border-sky-300/40">
            <Award className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">IAF Prep</h1>
          <p className="text-xs text-sky-300 mt-1">
            {t(
              "Indian Air Force Academy · Touch the Sky with Glory",
              "भारतीय वायु सेना अकादमी · नभः स्पृशं दीप्तम्"
            )}
          </p>
        </div>

        <div className="p-6">
          {/* 3-Role Switcher */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => switchRole("CADET")}
              className={`flex items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-xs sm:text-sm font-semibold transition ${
                roleTab === "CADET"
                  ? "bg-white text-[#0B2545] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t("Cadet", "कैडेट")}</span>
            </button>
            <button
              type="button"
              onClick={() => switchRole("MENTOR")}
              className={`flex items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-xs sm:text-sm font-semibold transition ${
                roleTab === "MENTOR"
                  ? "bg-white text-[#0B2545] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>{t("Mentor", "मेंटोर")}</span>
            </button>
            <button
              type="button"
              onClick={() => switchRole("OWNER")}
              className={`flex items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-xs sm:text-sm font-semibold transition ${
                roleTab === "OWNER"
                  ? "bg-amber-500 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span>{t("Owner", "स्वामी")}</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                {t("Login ID", "लॉगिन आईडी")}
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                placeholder={
                  roleTab === "CADET"
                    ? "cadet"
                    : roleTab === "MENTOR"
                    ? "mentor"
                    : t("Enter Owner ID", "ओनर आईडी दर्ज करें")
                }
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                {t("Passcode", "पासकोड")}
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  placeholder="••••••••••••"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B2545] hover:bg-[#133B6E] text-white font-semibold text-sm shadow transition disabled:opacity-60"
            >
              {loading
                ? t("Verifying...", "जाँच हो रही है...")
                : roleTab === "OWNER"
                ? t("Enter Owner Console", "ओनर कंसोल में प्रवेश करें")
                : roleTab === "MENTOR"
                ? t("Enter Mentor Portal", "मेंटोर पोर्टल में प्रवेश करें")
                : t("Enter Examination Portal", "परीक्षा पोर्टल में प्रवेश करें")}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-[11px] text-slate-500 text-center space-y-2.5">
            {canInstall && !isStandalone && (
              <button
                type="button"
                onClick={() => triggerInstall()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 font-semibold text-xs transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t("Install IAF Prep App", "IAF Prep ऐप इंस्टॉल करें")}</span>
              </button>
            )}
            <p className="font-medium text-slate-600">
              {t(
                "Private Access Only — Authorized Cadet, Mentor & Owner Credentials Required",
                "केवल निजी उपयोग हेतु — अधिकृत कैडेट, मेंटोर एवं ओनर लॉगिन आवश्यक"
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0B2545]" />}>
      <LoginForm />
    </Suspense>
  );
}
