"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  Compass,
  Flag,
  MapPin,
  Plane,
  Play,
  Shield,
  Target,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  IAF_COMMANDS,
  IAF_FLEET,
  IAF_MILESTONES,
  IAF_OVERVIEW,
  IAF_RANKS,
  IAF_ROADMAP,
} from "@/data/iaf-knowledge";

export function IafHubClient({ iafExamId }: { iafExamId: string | null }) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [tab, setTab] = useState<
    "OVERVIEW" | "COMMANDS" | "FLEET" | "RANKS" | "HISTORY" | "ROADMAP"
  >("OVERVIEW");
  const [starting, setStarting] = useState(false);

  async function launchIafQuiz() {
    if (!iafExamId) {
      router.push("/tests");
      return;
    }
    setStarting(true);
    try {
      const res = await fetch("/api/attempts/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId: iafExamId, preferredLang: lang }),
      });
      const data = await res.json();
      if (res.ok && data.attemptId) {
        router.push(`/exam/${data.attemptId}`);
      } else {
        setStarting(false);
      }
    } catch {
      alert(
        t(
          "Internet connection required for Online Examination.",
          "ऑनलाइन परीक्षा शुरू करने के लिए इंटरनेट कनेक्शन आवश्यक है।"
        )
      );
      setStarting(false);
    }
  }

  const tabs = [
    { key: "OVERVIEW", en: "Motto & Facts", hi: "आदर्श वाक्य एवं तथ्य", icon: Flag },
    { key: "COMMANDS", en: "7 Commands", hi: "7 वायु कमान", icon: MapPin },
    { key: "FLEET", en: "Aircraft & Missiles", hi: "विमान एवं मिसाइल", icon: Plane },
    { key: "RANKS", en: "IAF Ranks", hi: "वायु सेना रैंक", icon: Award },
    { key: "HISTORY", en: "Operations", hi: "प्रमुख अभियान", icon: Shield },
    { key: "ROADMAP", en: "Career Roadmap", hi: "करियर मार्ग", icon: Target },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0B2545] via-[#133B6E] to-[#0E4A86] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-sky-200">
            <Compass className="w-3.5 h-3.5" />
            <span>{t("Indian Air Force Awareness & Defence Knowledge", "भारतीय वायु सेना एवं रक्षा ज्ञान केंद्र")}</span>
          </div>
          <h1 className="text-2xl font-bold">
            {t("नभः स्पृशं दीप्तम् · Touch the Sky with Glory", "नभः स्पृशं दीप्तम् · गौरव के साथ आकाश को स्पर्श करें")}
          </h1>
          <p className="text-sm text-sky-100 max-w-2xl">
            {t(
              "Build deep defence awareness early—learn IAF commands, fighter fleet, rank structure, and heroic history.",
              "शुरुआत से ही रक्षा जागरूकता बढ़ाएं—वायु सेना कमान, लड़ाकू विमान, रैंक और गौरवशाली इतिहास जानें।"
            )}
          </p>
        </div>

        <button
          type="button"
          disabled={starting}
          onClick={launchIafQuiz}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-sm shadow shrink-0"
        >
          <Play className="w-4 h-4" />
          <span>{t("Take IAF & Defence Quiz", "वायु सेना क्विज़ शुरू करें")}</span>
        </button>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2.5 rounded-xl border border-slate-200">
        {tabs.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                tab === item.key
                  ? "bg-[#0B2545] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t(item.en, item.hi)}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === "OVERVIEW" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h2 className="font-bold text-slate-900">
              {t("Founded & Air Force Day", "स्थापना एवं वायु सेना दिवस")}
            </h2>
            <p className="text-sm text-slate-600">
              {t(IAF_OVERVIEW.airForceDay.en, IAF_OVERVIEW.airForceDay.hi)}
            </p>
            <div className="text-xs font-semibold text-sky-700 pt-1">
              {t("Established:", "स्थापना:")} {IAF_OVERVIEW.founded}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h2 className="font-bold text-slate-900">
              {t("Official Motto", "आधिकारिक आदर्श वाक्य")}
            </h2>
            <p className="text-lg font-bold text-[#0B2545]">
              {IAF_OVERVIEW.mottoSanskrit}
            </p>
            <p className="text-sm text-slate-600">
              {t(IAF_OVERVIEW.mottoEnglish, IAF_OVERVIEW.mottoHi)}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h2 className="font-bold text-slate-900">
              {t("First Indian Chief of Air Staff", "प्रथम भारतीय वायु सेना प्रमुख")}
            </h2>
            <p className="text-sm text-slate-600">
              {t(IAF_OVERVIEW.firstChief.en, IAF_OVERVIEW.firstChief.hi)}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h2 className="font-bold text-slate-900">
              {t("5-Star Marshal of the IAF", "5-स्टार मार्शल ऑफ द IAF")}
            </h2>
            <p className="text-sm text-slate-600">
              {t(IAF_OVERVIEW.marshalOfIaf.en, IAF_OVERVIEW.marshalOfIaf.hi)}
            </p>
          </div>
        </div>
      )}

      {tab === "COMMANDS" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {IAF_COMMANDS.map((cmd) => (
            <div
              key={cmd.nameEn}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-2"
            >
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-800 border border-sky-200">
                {t(cmd.typeEn, cmd.typeHi)}
              </span>
              <h3 className="font-bold text-slate-900">
                {t(cmd.nameEn, cmd.nameHi)}
              </h3>
              <p className="text-sm text-slate-600 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
                <span>
                  {t("HQ:", "मुख्यालय:")} {t(cmd.hqEn, cmd.hqHi)}
                </span>
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "FLEET" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {IAF_FLEET.map((ac) => (
            <div
              key={ac.name}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900 text-base">
                  {ac.name}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                  {ac.origin}
                </span>
              </div>
              <div className="text-xs font-semibold text-sky-700">
                {t(ac.roleEn, ac.roleHi)}
              </div>
              <p className="text-sm text-slate-600">
                {t(ac.factEn, ac.factHi)}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "RANKS" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-semibold">
                  {t("IAF Rank", "वायु सेना रैंक")}
                </th>
                <th className="py-2 px-3 font-semibold">
                  {t("Category", "श्रेणी")}
                </th>
                <th className="py-2 pl-3 font-semibold">
                  {t("Army Equivalent", "थल सेना समकक्ष")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {IAF_RANKS.map((r) => (
                <tr key={r.rankEn}>
                  <td className="py-2.5 pr-4 font-semibold text-slate-900">
                    {t(r.rankEn, r.rankHi)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        r.category === "Officer"
                          ? "bg-sky-50 text-sky-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {r.category}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 text-slate-600">
                    {r.equivalentEn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "HISTORY" && (
        <div className="space-y-3">
          {IAF_MILESTONES.map((m) => (
            <div
              key={m.year}
              className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row gap-4"
            >
              <div className="px-3 py-1.5 rounded-lg bg-[#0B2545] text-white font-bold text-sm h-fit w-fit shrink-0">
                {m.year}
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-slate-900">
                  {t(m.titleEn, m.titleHi)}
                </h3>
                <p className="text-sm text-slate-600">
                  {t(m.descEn, m.descHi)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "ROADMAP" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {IAF_ROADMAP.map((step) => (
            <div
              key={step.stageEn}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-2"
            >
              <h3 className="font-bold text-[#0B2545] text-base">
                {t(step.stageEn, step.stageHi)}
              </h3>
              <p className="text-sm text-slate-600">
                {t(step.descEn, step.descHi)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
