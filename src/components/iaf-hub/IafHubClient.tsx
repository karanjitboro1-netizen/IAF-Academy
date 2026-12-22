"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  Compass,
  Flag,
  MapPin,
  Plane,
  PlaneTakeoff,
  Helicopter,
  GraduationCap,
  Radar,
  RadioTower,
  Play,
  Shield,
  Target,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  type IafAircraft,
  IAF_FLEET,
  IAF_OVERVIEW,
  IAF_RANKS,
  IAF_ROADMAP,
} from "@/data/iaf-knowledge";

type HubIafKnowledgeItem = {
  id: string;
  category: string;
  nameEn: string;
  nameHi: string;
  roleEn: string;
  roleHi: string;
  origin: string;
  factEn: string;
  factHi: string;
  officialNameEn: string;
  officialNameHi: string;
  manufacturerEn: string;
  manufacturerHi: string;
  firstFlight: string;
  iafInduction: string;
  aircraftGeneration: string;
  natoReportingName: string;
  length: string;
  wingspan: string;
  height: string;
  emptyWeight: string;
  maximumTakeoffWeight: string;
  crewCapacity: string;
  engineName: string;
  engineManufacturer: string;
  numberOfEngines: string;
  maximumSpeed: string;
  range: string;
  serviceCeiling: string;
  radarNameType: string;
  navigationSystem: string;
  cockpitTechnology: string;
  flightControlSystem: string;
  specialTechnologiesEn: string;
  specialTechnologiesHi: string;
  developmentHistoryEn: string;
  developmentHistoryHi: string;
  firstFlightDetailsEn: string;
  firstFlightDetailsHi: string;
  developmentCountry: string;
  indianServiceHistoryEn: string;
  indianServiceHistoryHi: string;
  manufacturingInIndiaEn: string;
  manufacturingInIndiaHi: string;
  iafRoleEn: string;
  iafRoleHi: string;
  iafIntroductionYear: string;
  indianManufacturerEn: string;
  indianManufacturerHi: string;
  indigenousComponentsEn: string;
  indigenousComponentsHi: string;
  importantFactsEn: string;
  importantFactsHi: string;
  armamentOverviewEn: string;
  armamentOverviewHi: string;
  imageUrl: string | null;
  photos: { id: string; imageUrl: string; sortOrder: number }[];
};

type HubIafOverviewItem = {
  id: string;
  key: string;
  titleEn: string;
  titleHi: string;
  contentEn: string;
  contentHi: string;
  sanskritText: string;
  sortOrder: number;
  isActive: boolean;
};
type HubIafCommand = {
  id: string;
  key: string;
  nameEn: string;
  nameHi: string;
  hqEn: string;
  hqHi: string;
  typeEn: string;
  typeHi: string;
  sortOrder: number;
  isActive: boolean;
};

type HubIafOperation = {
  id: string;
  key: string;
  category: string;
  year: string;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
  operationCategory: string;
  backgroundEn: string;
  backgroundHi: string;
  objectiveEn: string;
  objectiveHi: string;
  roleEn: string;
  roleHi: string;
  significanceEn: string;
  significanceHi: string;
  factsJson: string;
  datesJson: string;
  heroesJson: string;
  relatedOperationsJson: string;
  coverImageUrl: string | null;
  galleryJson: string;
  sourcesJson: string;
  status: string;
  isFeatured: boolean;
  sortOrder: number;
  isActive: boolean;
};
export function IafHubClient({
  iafExamId,
  initialIafKnowledgeItems,
  initialIafOverviewItems,
  initialIafCommands,
  initialIafOperations,
}: {
  iafExamId: string | null;
  initialIafKnowledgeItems: HubIafKnowledgeItem[];
  initialIafOverviewItems: HubIafOverviewItem[];
  initialIafCommands: HubIafCommand[];
  initialIafOperations: HubIafOperation[];
}) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [tab, setTab] = useState<
    "OVERVIEW" | "COMMANDS" | "FLEET" | "RANKS" | "HISTORY" | "ROADMAP"
  >("OVERVIEW");
  const [starting, setStarting] = useState(false);
  const [selectedAircraftCategory, setSelectedAircraftCategory] = useState<string | null>(null);
  const [selectedAircraftId, setSelectedAircraftId] = useState<string | null>(null);
  const [selectedOperationCategory, setSelectedOperationCategory] = useState<string | null>(null);
  const [selectedOperationId, setSelectedOperationId] = useState<string | null>(null);
  const aircraftCategories = [
    { id: "FIGHTER", en: "Fighter Aircraft", hi: "Ã Â¤Â²Ã Â¤Â¡Ã Â¤Â¼Ã Â¤Â¾Ã Â¤â€¢Ã Â¥â€š Ã Â¤ÂµÃ Â¤Â¿Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨", icon: Plane },
    { id: "TRANSPORT", en: "Transport Aircraft", hi: "Ã Â¤ÂªÃ Â¤Â°Ã Â¤Â¿Ã Â¤ÂµÃ Â¤Â¹Ã Â¤Â¨ Ã Â¤ÂµÃ Â¤Â¿Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨", icon: PlaneTakeoff },
    { id: "HELICOPTERS", en: "Helicopters", hi: "Ã Â¤Â¹Ã Â¥â€¡Ã Â¤Â²Ã Â¥â‚¬Ã Â¤â€¢Ã Â¥â€°Ã Â¤ÂªÃ Â¥ÂÃ Â¤Å¸Ã Â¤Â°", icon: Helicopter },
    { id: "AIR_DEFENCE", en: "Air Defence Systems", hi: "Ã Â¤ÂµÃ Â¤Â¾Ã Â¤Â¯Ã Â¥Â Ã Â¤Â°Ã Â¤â€¢Ã Â¥ÂÃ Â¤Â·Ã Â¤Â¾ Ã Â¤ÂªÃ Â¥ÂÃ Â¤Â°Ã Â¤Â£Ã Â¤Â¾Ã Â¤Â²Ã Â¤Â¿Ã Â¤Â¯Ã Â¤Â¾Ã Â¤Â", icon: Shield },
    { id: "TRAINING", en: "Training Aircraft", hi: "Ã Â¤ÂªÃ Â¥ÂÃ Â¤Â°Ã Â¤Â¶Ã Â¤Â¿Ã Â¤â€¢Ã Â¥ÂÃ Â¤Â·Ã Â¤Â£ Ã Â¤ÂµÃ Â¤Â¿Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨", icon: GraduationCap },
    { id: "RADAR_AWACS", en: "Radar & AWACS", hi: "Ã Â¤Â°Ã Â¤Â¡Ã Â¤Â¾Ã Â¤Â° Ã Â¤ÂÃ Â¤ÂµÃ Â¤â€š AWACS", icon: Radar },
    { id: "UAV", en: "UAVs & Drones", hi: "Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨Ã Â¤ÂµÃ Â¤Â°Ã Â¤Â¹Ã Â¤Â¿Ã Â¤Â¤ Ã Â¤ÂµÃ Â¤Â¿Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨ Ã Â¤ÂÃ Â¤ÂµÃ Â¤â€š Ã Â¤Â¡Ã Â¥ÂÃ Â¤Â°Ã Â¥â€¹Ã Â¤Â¨", icon: RadioTower },
    { id: "MISSILES", en: "Missiles & Weapon Systems", hi: "Ã Â¤Â®Ã Â¤Â¿Ã Â¤Â¸Ã Â¤Â¾Ã Â¤â€¡Ã Â¤Â² Ã Â¤ÂÃ Â¤ÂµÃ Â¤â€š Ã Â¤Â¹Ã Â¤Â¥Ã Â¤Â¿Ã Â¤Â¯Ã Â¤Â¾Ã Â¤Â° Ã Â¤ÂªÃ Â¥ÂÃ Â¤Â°Ã Â¤Â£Ã Â¤Â¾Ã Â¤Â²Ã Â¤Â¿Ã Â¤Â¯Ã Â¤Â¾Ã Â¤Â", icon: Target },
  ];

  const normalizeAircraftName = (name: string) =>
    name.toLowerCase().replace(/[^a-z0-9]/g, "");

  const databaseAircraftNames = new Set(
    initialIafKnowledgeItems.map((item) =>
      normalizeAircraftName(item.nameEn)
    )
  );

  const aircraftFleet = [
    ...initialIafKnowledgeItems.map((item) => ({
      id: item.id,
      category: item.category,
      nameEn: item.nameEn,
      nameHi: item.nameHi,
      roleEn: item.roleEn,
      roleHi: item.roleHi,
      origin: item.origin,
      factEn: item.factEn,
      factHi: item.factHi,
      officialNameEn: item.officialNameEn,
      officialNameHi: item.officialNameHi,
      manufacturerEn: item.manufacturerEn,
      manufacturerHi: item.manufacturerHi,
      firstFlight: item.firstFlight,
      iafInduction: item.iafInduction,
      aircraftGeneration: item.aircraftGeneration,
      natoReportingName: item.natoReportingName,
      length: item.length,
      wingspan: item.wingspan,
      height: item.height,
      emptyWeight: item.emptyWeight,
      maximumTakeoffWeight: item.maximumTakeoffWeight,
      crewCapacity: item.crewCapacity,
      engineName: item.engineName,
      engineManufacturer: item.engineManufacturer,
      numberOfEngines: item.numberOfEngines,
      maximumSpeed: item.maximumSpeed,
      range: item.range,
      serviceCeiling: item.serviceCeiling,
      radarNameType: item.radarNameType,
      navigationSystem: item.navigationSystem,
      cockpitTechnology: item.cockpitTechnology,
      flightControlSystem: item.flightControlSystem,
      specialTechnologiesEn: item.specialTechnologiesEn,
      specialTechnologiesHi: item.specialTechnologiesHi,
      developmentHistoryEn: item.developmentHistoryEn,
      developmentHistoryHi: item.developmentHistoryHi,
      firstFlightDetailsEn: item.firstFlightDetailsEn,
      firstFlightDetailsHi: item.firstFlightDetailsHi,
      developmentCountry: item.developmentCountry,
      indianServiceHistoryEn: item.indianServiceHistoryEn,
      indianServiceHistoryHi: item.indianServiceHistoryHi,
      manufacturingInIndiaEn: item.manufacturingInIndiaEn,
      manufacturingInIndiaHi: item.manufacturingInIndiaHi,
      iafRoleEn: item.iafRoleEn,
      iafRoleHi: item.iafRoleHi,
      iafIntroductionYear: item.iafIntroductionYear,
      indianManufacturerEn: item.indianManufacturerEn,
      indianManufacturerHi: item.indianManufacturerHi,
      indigenousComponentsEn: item.indigenousComponentsEn,
      indigenousComponentsHi: item.indigenousComponentsHi,
      importantFactsEn: item.importantFactsEn,
      importantFactsHi: item.importantFactsHi,
      armamentOverviewEn: item.armamentOverviewEn,
      armamentOverviewHi: item.armamentOverviewHi,
      imageUrls:
        item.photos.length > 0
          ? item.photos.map((photo) => photo.imageUrl)
          : item.imageUrl
            ? [item.imageUrl]
            : [],
    })),
    ...IAF_FLEET
      .filter(
        (item) =>
          !databaseAircraftNames.has(normalizeAircraftName(item.name))
      )
      .map((item: IafAircraft) => ({
        id: item.name,
        category: item.category,
        nameEn: item.name,
        nameHi: item.name,
        roleEn: item.roleEn,
        roleHi: item.roleHi,
        origin: item.origin,
        factEn: item.factEn,
        factHi: item.factHi,
        officialNameEn: "",
        officialNameHi: "",
        manufacturerEn: "",
        manufacturerHi: "",
        firstFlight: "",
        iafInduction: "",
        aircraftGeneration: "",
        natoReportingName: "",
        length: "",
        wingspan: "",
        height: "",
        emptyWeight: "",
        maximumTakeoffWeight: "",
        crewCapacity: "",
        engineName: "",
        engineManufacturer: "",
        numberOfEngines: "",
        maximumSpeed: "",
        range: "",
        serviceCeiling: "",
        radarNameType: "",
        navigationSystem: "",
        cockpitTechnology: "",
        flightControlSystem: "",
        specialTechnologiesEn: "",
        specialTechnologiesHi: "",
        developmentHistoryEn: "",
        developmentHistoryHi: "",
        firstFlightDetailsEn: "",
        firstFlightDetailsHi: "",
        developmentCountry: "",
        indianServiceHistoryEn: "",
        indianServiceHistoryHi: "",
        manufacturingInIndiaEn: "",
        manufacturingInIndiaHi: "",
        iafRoleEn: "",
        iafRoleHi: "",
        iafIntroductionYear: "",
        indianManufacturerEn: "",
        indianManufacturerHi: "",
        indigenousComponentsEn: "",
        indigenousComponentsHi: "",
        importantFactsEn: "",
        importantFactsHi: "",
        armamentOverviewEn: "",
        armamentOverviewHi: "",
        imageUrls: [] as string[],
      })),
  ];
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
          "Ã Â¤â€˜Ã Â¤Â¨Ã Â¤Â²Ã Â¤Â¾Ã Â¤â€¡Ã Â¤Â¨ Ã Â¤ÂªÃ Â¤Â°Ã Â¥â‚¬Ã Â¤â€¢Ã Â¥ÂÃ Â¤Â·Ã Â¤Â¾ Ã Â¤Â¶Ã Â¥ÂÃ Â¤Â°Ã Â¥â€š Ã Â¤â€¢Ã Â¤Â°Ã Â¤Â¨Ã Â¥â€¡ Ã Â¤â€¢Ã Â¥â€¡ Ã Â¤Â²Ã Â¤Â¿Ã Â¤Â Ã Â¤â€¡Ã Â¤â€šÃ Â¤Å¸Ã Â¤Â°Ã Â¤Â¨Ã Â¥â€¡Ã Â¤Å¸ Ã Â¤â€¢Ã Â¤Â¨Ã Â¥â€¡Ã Â¤â€¢Ã Â¥ÂÃ Â¤Â¶Ã Â¤Â¨ Ã Â¤â€ Ã Â¤ÂµÃ Â¤Â¶Ã Â¥ÂÃ Â¤Â¯Ã Â¤â€¢ Ã Â¤Â¹Ã Â¥Ë†Ã Â¥Â¤"
        )
      );
      setStarting(false);
    }
  }

  const tabs = [
    { key: "OVERVIEW", en: "Motto & Facts", hi: "Ã Â¤â€ Ã Â¤Â¦Ã Â¤Â°Ã Â¥ÂÃ Â¤Â¶ Ã Â¤ÂµÃ Â¤Â¾Ã Â¤â€¢Ã Â¥ÂÃ Â¤Â¯ Ã Â¤ÂÃ Â¤ÂµÃ Â¤â€š Ã Â¤Â¤Ã Â¤Â¥Ã Â¥ÂÃ Â¤Â¯", icon: Flag },
    { key: "COMMANDS", en: "IAF Commands", hi: "Ã Â¤Â­Ã Â¤Â¾Ã Â¤Â°Ã Â¤Â¤Ã Â¥â‚¬Ã Â¤Â¯ Ã Â¤ÂµÃ Â¤Â¾Ã Â¤Â¯Ã Â¥Â Ã Â¤Â¸Ã Â¥â€¡Ã Â¤Â¨Ã Â¤Â¾ Ã Â¤â€¢Ã Â¥â‚¬ Ã Â¤â€¢Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨", icon: MapPin },
    { key: "FLEET", en: "Aircraft & Missiles", hi: "Ã Â¤ÂµÃ Â¤Â¿Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨ Ã Â¤ÂÃ Â¤ÂµÃ Â¤â€š Ã Â¤Â®Ã Â¤Â¿Ã Â¤Â¸Ã Â¤Â¾Ã Â¤â€¡Ã Â¤Â²", icon: Plane },
    { key: "RANKS", en: "IAF Ranks", hi: "Ã Â¤ÂµÃ Â¤Â¾Ã Â¤Â¯Ã Â¥Â Ã Â¤Â¸Ã Â¥â€¡Ã Â¤Â¨Ã Â¤Â¾ Ã Â¤Â°Ã Â¥Ë†Ã Â¤â€šÃ Â¤â€¢", icon: Award },
    { key: "HISTORY", en: "Operations", hi: "Ã Â¤ÂªÃ Â¥ÂÃ Â¤Â°Ã Â¤Â®Ã Â¥ÂÃ Â¤â€“ Ã Â¤â€¦Ã Â¤Â­Ã Â¤Â¿Ã Â¤Â¯Ã Â¤Â¾Ã Â¤Â¨", icon: Shield },
    { key: "ROADMAP", en: "Career Roadmap", hi: "Ã Â¤â€¢Ã Â¤Â°Ã Â¤Â¿Ã Â¤Â¯Ã Â¤Â° Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â°Ã Â¥ÂÃ Â¤â€”", icon: Target },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0B2545] via-[#133B6E] to-[#0E4A86] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-sky-200">
            <Compass className="w-3.5 h-3.5" />
            <span>{t("Indian Air Force Awareness & Defence Knowledge", "à¤­à¤¾à¤°à¤¤à¥€à¤¯ à¤µà¤¾à¤¯à¥ à¤¸à¥‡à¤¨à¤¾ à¤à¤µà¤‚ à¤°à¤•à¥à¤·à¤¾ à¤œà¥à¤žà¤¾à¤¨ à¤•à¥‡à¤‚à¤¦à¥à¤°")}</span>
          </div>
          <h1 className="text-2xl font-bold">
            {t("à¤¨à¤­à¤ƒ à¤¸à¥à¤ªà¥ƒà¤¶à¤‚ à¤¦à¥€à¤ªà¥à¤¤à¤®à¥ Â· Touch the Sky with Glory", "à¤¨à¤­à¤ƒ à¤¸à¥à¤ªà¥ƒà¤¶à¤‚ à¤¦à¥€à¤ªà¥à¤¤à¤®à¥ Â· à¤—à¥Œà¤°à¤µ à¤•à¥‡ à¤¸à¤¾à¤¥ à¤†à¤•à¤¾à¤¶ à¤•à¥‹ à¤›à¥à¤à¤")}
          </h1>
          <p className="text-sm text-sky-100 max-w-2xl">
            {t(
              "Build deep defence awareness earlyâ€”learn IAF commands, fighter fleet, rank structure, and heroic history.",
              "à¤¶à¥à¤°à¥à¤†à¤¤ à¤¸à¥‡ à¤¹à¥€ à¤°à¤•à¥à¤·à¤¾ à¤œà¤¾à¤—à¤°à¥‚à¤•à¤¤à¤¾ à¤¬à¤¢à¤¼à¤¾à¤à¤â€”à¤µà¤¾à¤¯à¥ à¤¸à¥‡à¤¨à¤¾ à¤•à¤®à¤¾à¤¨, à¤²à¤¡à¤¼à¤¾à¤•à¥‚ à¤µà¤¿à¤®à¤¾à¤¨, à¤°à¥ˆà¤‚à¤• à¤¸à¤‚à¤°à¤šà¤¨à¤¾ à¤”à¤° à¤—à¥Œà¤°à¤µà¤¶à¤¾à¤²à¥€ à¤‡à¤¤à¤¿à¤¹à¤¾à¤¸ à¤œà¤¾à¤¨à¥‡à¤‚à¥¤"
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
          <span>{t("Take IAF & Defence Quiz", "Ã Â¤ÂµÃ Â¤Â¾Ã Â¤Â¯Ã Â¥Â Ã Â¤Â¸Ã Â¥â€¡Ã Â¤Â¨Ã Â¤Â¾ Ã Â¤â€¢Ã Â¥ÂÃ Â¤ÂµÃ Â¤Â¿Ã Â¤Å“Ã Â¤Â¼ Ã Â¤Â¶Ã Â¥ÂÃ Â¤Â°Ã Â¥â€š Ã Â¤â€¢Ã Â¤Â°Ã Â¥â€¡Ã Â¤â€š")}</span>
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
              {t("Founded & Air Force Day", "Ã Â¤Â¸Ã Â¥ÂÃ Â¤Â¥Ã Â¤Â¾Ã Â¤ÂªÃ Â¤Â¨Ã Â¤Â¾ Ã Â¤ÂÃ Â¤ÂµÃ Â¤â€š Ã Â¤ÂµÃ Â¤Â¾Ã Â¤Â¯Ã Â¥Â Ã Â¤Â¸Ã Â¥â€¡Ã Â¤Â¨Ã Â¤Â¾ Ã Â¤Â¦Ã Â¤Â¿Ã Â¤ÂµÃ Â¤Â¸")}
            </h2>
            <p className="text-sm text-slate-600 line-clamp-2">
              {t(IAF_OVERVIEW.airForceDay.en, IAF_OVERVIEW.airForceDay.hi)}
            </p>
            <div className="text-xs font-semibold text-sky-700 pt-1">
              {t("Established:", "Ã Â¤Â¸Ã Â¥ÂÃ Â¤Â¥Ã Â¤Â¾Ã Â¤ÂªÃ Â¤Â¨Ã Â¤Â¾:")} {IAF_OVERVIEW.founded}
            </div>
          </div>

          {initialIafOverviewItems.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-2"
            >
              <h2 className="font-bold text-slate-900">
                {t(item.titleEn, item.titleHi)}
              </h2>
              {item.sanskritText.trim() && (
                <p className="text-lg font-bold text-[#0B2545]">
                  {item.sanskritText}
                </p>
              )}
              <p className="text-sm text-slate-600 whitespace-pre-line">
                {t(item.contentEn, item.contentHi)}
              </p>
            </div>
          ))}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h2 className="font-bold text-slate-900">
              {t("First Indian Chief of Air Staff", "Ã Â¤ÂªÃ Â¥ÂÃ Â¤Â°Ã Â¤Â¥Ã Â¤Â® Ã Â¤Â­Ã Â¤Â¾Ã Â¤Â°Ã Â¤Â¤Ã Â¥â‚¬Ã Â¤Â¯ Ã Â¤ÂµÃ Â¤Â¾Ã Â¤Â¯Ã Â¥Â Ã Â¤Â¸Ã Â¥â€¡Ã Â¤Â¨Ã Â¤Â¾ Ã Â¤ÂªÃ Â¥ÂÃ Â¤Â°Ã Â¤Â®Ã Â¥ÂÃ Â¤â€“")}
            </h2>
            <p className="text-sm text-slate-600 line-clamp-2">
              {t(IAF_OVERVIEW.firstChief.en, IAF_OVERVIEW.firstChief.hi)}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h2 className="font-bold text-slate-900">
              {t("5-Star Marshal of the IAF", "5-Ã Â¤Â¸Ã Â¥ÂÃ Â¤Å¸Ã Â¤Â¾Ã Â¤Â° Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â°Ã Â¥ÂÃ Â¤Â¶Ã Â¤Â² Ã Â¤â€˜Ã Â¤Â« Ã Â¤Â¦ IAF")}
            </h2>
            <p className="text-sm text-slate-600 line-clamp-2">
              {t(IAF_OVERVIEW.marshalOfIaf.en, IAF_OVERVIEW.marshalOfIaf.hi)}
            </p>
          </div>
        </div>
      )}

      {tab === "COMMANDS" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {initialIafCommands.map((cmd) => (
            <div
              key={cmd.id}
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
                  {t("HQ:", "Ã Â¤Â®Ã Â¥ÂÃ Â¤â€“Ã Â¥ÂÃ Â¤Â¯Ã Â¤Â¾Ã Â¤Â²Ã Â¤Â¯:")} {t(cmd.hqEn, cmd.hqHi)}
                </span>
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "FLEET" && (
        <div className="space-y-5">
          {selectedAircraftCategory === null ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {aircraftCategories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setSelectedAircraftCategory(category.id)}
                  className="text-left bg-white rounded-xl border border-slate-200 p-5 hover:border-sky-400 hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-900">
                      {t(category.en, category.hi)}
                    </h3>
                    <category.icon className="w-5 h-5 text-sky-600 shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    {t("Explore category", "Ã Â¤Â¶Ã Â¥ÂÃ Â¤Â°Ã Â¥â€¡Ã Â¤Â£Ã Â¥â‚¬ Ã Â¤Â¦Ã Â¥â€¡Ã Â¤â€“Ã Â¥â€¡Ã Â¤â€š")}
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setSelectedAircraftCategory(null)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-sm font-semibold"
              >
                {"\u2190"}{" "}{t("All Categories", "Ã Â¤Â¸Ã Â¤Â­Ã Â¥â‚¬ Ã Â¤Â¶Ã Â¥ÂÃ Â¤Â°Ã Â¥â€¡Ã Â¤Â£Ã Â¤Â¿Ã Â¤Â¯Ã Â¤Â¾Ã Â¤Â")}
              </button>

              <h2 className="text-lg font-bold text-slate-900">
                {t(
                  aircraftCategories.find((c) => c.id === selectedAircraftCategory)?.en ?? "Aircraft & Missiles",
                  aircraftCategories.find((c) => c.id === selectedAircraftCategory)?.hi ?? "Ã Â¤ÂµÃ Â¤Â¿Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨ Ã Â¤ÂÃ Â¤ÂµÃ Â¤â€š Ã Â¤Â®Ã Â¤Â¿Ã Â¤Â¸Ã Â¤Â¾Ã Â¤â€¡Ã Â¤Â²"
                )}
              </h2>

              {aircraftFleet.filter((ac) => ac.category === selectedAircraftCategory && (selectedAircraftCategory !== "FIGHTER" || normalizeAircraftName(ac.nameEn) === "haltejas")).length > 0 ? (
                (() => {
                  const categoryAircraft = aircraftFleet.filter(
                    (ac) => ac.category === selectedAircraftCategory && (selectedAircraftCategory !== "FIGHTER" || normalizeAircraftName(ac.nameEn) === "haltejas")
                  );
                  const selectedAircraft = categoryAircraft.find(
                    (ac) => ac.id === selectedAircraftId
                  );

                  if (selectedAircraft) {
                    const ac = selectedAircraft;

                    const detailSections = [
                      {
                        title: t("A. Basic Information", "A. Ã Â¤Â®Ã Â¥â€šÃ Â¤Â² Ã Â¤Å“Ã Â¤Â¾Ã Â¤Â¨Ã Â¤â€¢Ã Â¤Â¾Ã Â¤Â°Ã Â¥â‚¬"),
                        fields: [
                          { label: t("Full Official Name", "Ã Â¤ÂªÃ Â¥â€šÃ Â¤Â°Ã Â¤Â¾ Ã Â¤â€ Ã Â¤Â§Ã Â¤Â¿Ã Â¤â€¢Ã Â¤Â¾Ã Â¤Â°Ã Â¤Â¿Ã Â¤â€¢ Ã Â¤Â¨Ã Â¤Â¾Ã Â¤Â®"), value: t(ac.officialNameEn, ac.officialNameHi) },
                          { label: t("Manufacturer", "Ã Â¤Â¨Ã Â¤Â¿Ã Â¤Â°Ã Â¥ÂÃ Â¤Â®Ã Â¤Â¾Ã Â¤Â¤Ã Â¤Â¾"), value: t(ac.manufacturerEn, ac.manufacturerHi) },
                          { label: t("First Flight", "Ã Â¤ÂªÃ Â¤Â¹Ã Â¤Â²Ã Â¥â‚¬ Ã Â¤â€°Ã Â¤Â¡Ã Â¤Â¼Ã Â¤Â¾Ã Â¤Â¨"), value: ac.firstFlight },
                          { label: t("Induction into IAF", "IAF Ã Â¤Â®Ã Â¥â€¡Ã Â¤â€š Ã Â¤Â¶Ã Â¤Â¾Ã Â¤Â®Ã Â¤Â¿Ã Â¤Â² Ã Â¤Â¹Ã Â¥â€¹Ã Â¤Â¨Ã Â¥â€¡ Ã Â¤â€¢Ã Â¤Â¾ Ã Â¤ÂµÃ Â¤Â°Ã Â¥ÂÃ Â¤Â·"), value: ac.iafInduction },
                          { label: t("Aircraft Generation", "Ã Â¤ÂµÃ Â¤Â¿Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨ Ã Â¤â€¢Ã Â¥â‚¬ Ã Â¤ÂªÃ Â¥â‚¬Ã Â¤Â¢Ã Â¤Â¼Ã Â¥â‚¬"), value: ac.aircraftGeneration },
                          { label: t("NATO Reporting Name", "NATO Ã Â¤Â°Ã Â¤Â¿Ã Â¤ÂªÃ Â¥â€¹Ã Â¤Â°Ã Â¥ÂÃ Â¤Å¸Ã Â¤Â¿Ã Â¤â€šÃ Â¤â€” Ã Â¤Â¨Ã Â¤Â¾Ã Â¤Â®"), value: ac.natoReportingName },
                        ],
                      },
                      {
                        title: t("B. Technical Specifications", "B. Ã Â¤Â¤Ã Â¤â€¢Ã Â¤Â¨Ã Â¥â‚¬Ã Â¤â€¢Ã Â¥â‚¬ Ã Â¤ÂµÃ Â¤Â¿Ã Â¤Â¶Ã Â¥â€¡Ã Â¤Â·Ã Â¤Â¤Ã Â¤Â¾Ã Â¤ÂÃ Â¤Â"),
                        fields: [
                          { label: t("Length", "Ã Â¤Â²Ã Â¤â€šÃ Â¤Â¬Ã Â¤Â¾Ã Â¤Ë†"), value: ac.length },
                          { label: t("Wingspan", "Ã Â¤ÂªÃ Â¤â€šÃ Â¤â€“Ã Â¥â€¹Ã Â¤â€š Ã Â¤â€¢Ã Â¤Â¾ Ã Â¤Â«Ã Â¥Ë†Ã Â¤Â²Ã Â¤Â¾Ã Â¤Âµ"), value: ac.wingspan },
                          { label: t("Height", "Ã Â¤Å Ã Â¤ÂÃ Â¤Å¡Ã Â¤Â¾Ã Â¤Ë†"), value: ac.height },
                          { label: t("Empty Weight", "Ã Â¤â€“Ã Â¤Â¾Ã Â¤Â²Ã Â¥â‚¬ Ã Â¤ÂµÃ Â¤Å“Ã Â¤Â¨"), value: ac.emptyWeight },
                          { label: t("Maximum Take-off Weight", "Ã Â¤â€¦Ã Â¤Â§Ã Â¤Â¿Ã Â¤â€¢Ã Â¤Â¤Ã Â¤Â® Ã Â¤Å¸Ã Â¥â€¡Ã Â¤â€¢-Ã Â¤â€˜Ã Â¤Â« Ã Â¤ÂµÃ Â¤Å“Ã Â¤Â¨"), value: ac.maximumTakeoffWeight },
                          { label: t("Crew Capacity", "Ã Â¤Å¡Ã Â¤Â¾Ã Â¤Â²Ã Â¤â€¢ Ã Â¤Â¦Ã Â¤Â² Ã Â¤â€¢Ã Â¥â‚¬ Ã Â¤â€¢Ã Â¥ÂÃ Â¤Â·Ã Â¤Â®Ã Â¤Â¤Ã Â¤Â¾"), value: ac.crewCapacity },
                        ],
                      },
                      {
                        title: t("C. Engine & Performance", "C. Ã Â¤â€¡Ã Â¤â€šÃ Â¤Å“Ã Â¤Â¨ Ã Â¤â€Ã Â¤Â° Ã Â¤ÂªÃ Â¥ÂÃ Â¤Â°Ã Â¤Â¦Ã Â¤Â°Ã Â¥ÂÃ Â¤Â¶Ã Â¤Â¨"),
                        fields: [
                          { label: t("Engine Name", "Ã Â¤â€¡Ã Â¤â€šÃ Â¤Å“Ã Â¤Â¨ Ã Â¤â€¢Ã Â¤Â¾ Ã Â¤Â¨Ã Â¤Â¾Ã Â¤Â®"), value: ac.engineName },
                          { label: t("Engine Manufacturer", "Ã Â¤â€¡Ã Â¤â€šÃ Â¤Å“Ã Â¤Â¨ Ã Â¤Â¨Ã Â¤Â¿Ã Â¤Â°Ã Â¥ÂÃ Â¤Â®Ã Â¤Â¾Ã Â¤Â¤Ã Â¤Â¾"), value: ac.engineManufacturer },
                          { label: t("Number of Engines", "Ã Â¤â€¡Ã Â¤â€šÃ Â¤Å“Ã Â¤Â¨Ã Â¥â€¹Ã Â¤â€š Ã Â¤â€¢Ã Â¥â‚¬ Ã Â¤Â¸Ã Â¤â€šÃ Â¤â€“Ã Â¥ÂÃ Â¤Â¯Ã Â¤Â¾"), value: ac.numberOfEngines },
                          { label: t("Maximum Speed", "Ã Â¤â€¦Ã Â¤Â§Ã Â¤Â¿Ã Â¤â€¢Ã Â¤Â¤Ã Â¤Â® Ã Â¤â€”Ã Â¤Â¤Ã Â¤Â¿"), value: ac.maximumSpeed },
                          { label: t("Range", "Ã Â¤ÂªÃ Â¤Â°Ã Â¤Â¾Ã Â¤Â¸"), value: ac.range },
                          { label: t("Service Ceiling", "Ã Â¤â€¦Ã Â¤Â§Ã Â¤Â¿Ã Â¤â€¢Ã Â¤Â¤Ã Â¤Â® Ã Â¤ÂªÃ Â¤Â°Ã Â¤Â¿Ã Â¤Å¡Ã Â¤Â¾Ã Â¤Â²Ã Â¤Â¨ Ã Â¤Å Ã Â¤ÂÃ Â¤Å¡Ã Â¤Â¾Ã Â¤Ë†"), value: ac.serviceCeiling },
                        ],
                      },
                      {
                        title: t("D. Avionics & Technology", "D. Ã Â¤ÂÃ Â¤ÂµÃ Â¤Â¿Ã Â¤Â¯Ã Â¥â€¹Ã Â¤Â¨Ã Â¤Â¿Ã Â¤â€¢Ã Â¥ÂÃ Â¤Â¸ Ã Â¤â€Ã Â¤Â° Ã Â¤Â¤Ã Â¤â€¢Ã Â¤Â¨Ã Â¥â‚¬Ã Â¤â€¢"),
                        fields: [
                          { label: t("Radar Name / Type", "Ã Â¤Â°Ã Â¤Â¡Ã Â¤Â¾Ã Â¤Â° Ã Â¤â€¢Ã Â¤Â¾ Ã Â¤Â¨Ã Â¤Â¾Ã Â¤Â® / Ã Â¤ÂªÃ Â¥ÂÃ Â¤Â°Ã Â¤â€¢Ã Â¤Â¾Ã Â¤Â°"), value: ac.radarNameType },
                          { label: t("Navigation System", "Ã Â¤Â¨Ã Â¥â€¡Ã Â¤ÂµÃ Â¤Â¿Ã Â¤â€”Ã Â¥â€¡Ã Â¤Â¶Ã Â¤Â¨ Ã Â¤ÂªÃ Â¥ÂÃ Â¤Â°Ã Â¤Â£Ã Â¤Â¾Ã Â¤Â²Ã Â¥â‚¬"), value: ac.navigationSystem },
                          { label: t("Cockpit Technology", "Ã Â¤â€¢Ã Â¥â€°Ã Â¤â€¢Ã Â¤ÂªÃ Â¤Â¿Ã Â¤Å¸ Ã Â¤Â¤Ã Â¤â€¢Ã Â¤Â¨Ã Â¥â‚¬Ã Â¤â€¢"), value: ac.cockpitTechnology },
                          { label: t("Flight Control System", "Ã Â¤â€°Ã Â¤Â¡Ã Â¤Â¼Ã Â¤Â¾Ã Â¤Â¨ Ã Â¤Â¨Ã Â¤Â¿Ã Â¤Â¯Ã Â¤â€šÃ Â¤Â¤Ã Â¥ÂÃ Â¤Â°Ã Â¤Â£ Ã Â¤ÂªÃ Â¥ÂÃ Â¤Â°Ã Â¤Â£Ã Â¤Â¾Ã Â¤Â²Ã Â¥â‚¬"), value: ac.flightControlSystem },
                          { label: t("Special Technologies", "Ã Â¤ÂµÃ Â¤Â¿Ã Â¤Â¶Ã Â¥â€¡Ã Â¤Â· Ã Â¤Â¤Ã Â¤â€¢Ã Â¤Â¨Ã Â¥â‚¬Ã Â¤â€¢"), value: t(ac.specialTechnologiesEn, ac.specialTechnologiesHi) },
                        ],
                      },
                      {
                        title: t("E. History & Development", "E. Ã Â¤â€¡Ã Â¤Â¤Ã Â¤Â¿Ã Â¤Â¹Ã Â¤Â¾Ã Â¤Â¸ Ã Â¤â€Ã Â¤Â° Ã Â¤ÂµÃ Â¤Â¿Ã Â¤â€¢Ã Â¤Â¾Ã Â¤Â¸"),
                        fields: [
                          { label: t("Development History", "Ã Â¤ÂµÃ Â¤Â¿Ã Â¤â€¢Ã Â¤Â¾Ã Â¤Â¸ Ã Â¤â€¢Ã Â¤Â¾ Ã Â¤â€¡Ã Â¤Â¤Ã Â¤Â¿Ã Â¤Â¹Ã Â¤Â¾Ã Â¤Â¸"), value: t(ac.developmentHistoryEn, ac.developmentHistoryHi) },
                          { label: t("First Flight Details", "Ã Â¤ÂªÃ Â¤Â¹Ã Â¤Â²Ã Â¥â‚¬ Ã Â¤â€°Ã Â¤Â¡Ã Â¤Â¼Ã Â¤Â¾Ã Â¤Â¨ Ã Â¤â€¢Ã Â¤Â¾ Ã Â¤ÂµÃ Â¤Â¿Ã Â¤ÂµÃ Â¤Â°Ã Â¤Â£"), value: t(ac.firstFlightDetailsEn, ac.firstFlightDetailsHi) },
                          { label: t("Development Country", "Ã Â¤ÂµÃ Â¤Â¿Ã Â¤â€¢Ã Â¤Â¾Ã Â¤Â¸ Ã Â¤â€¢Ã Â¤Â°Ã Â¤Â¨Ã Â¥â€¡ Ã Â¤ÂµÃ Â¤Â¾Ã Â¤Â²Ã Â¤Â¾ Ã Â¤Â¦Ã Â¥â€¡Ã Â¤Â¶"), value: ac.developmentCountry },
                          { label: t("Indian Service History", "Ã Â¤Â­Ã Â¤Â¾Ã Â¤Â°Ã Â¤Â¤ Ã Â¤Â®Ã Â¥â€¡Ã Â¤â€š Ã Â¤Â¸Ã Â¥â€¡Ã Â¤ÂµÃ Â¤Â¾ Ã Â¤â€¢Ã Â¤Â¾ Ã Â¤â€¡Ã Â¤Â¤Ã Â¤Â¿Ã Â¤Â¹Ã Â¤Â¾Ã Â¤Â¸"), value: t(ac.indianServiceHistoryEn, ac.indianServiceHistoryHi) },
                          { label: t("Manufacturing in India", "Ã Â¤Â­Ã Â¤Â¾Ã Â¤Â°Ã Â¤Â¤ Ã Â¤Â®Ã Â¥â€¡Ã Â¤â€š Ã Â¤Â¨Ã Â¤Â¿Ã Â¤Â°Ã Â¥ÂÃ Â¤Â®Ã Â¤Â¾Ã Â¤Â£"), value: t(ac.manufacturingInIndiaEn, ac.manufacturingInIndiaHi) },
                        ],
                      },
                      {
                        title: t("F. Indian Air Force Information", "F. Ã Â¤Â­Ã Â¤Â¾Ã Â¤Â°Ã Â¤Â¤Ã Â¥â‚¬Ã Â¤Â¯ Ã Â¤ÂµÃ Â¤Â¾Ã Â¤Â¯Ã Â¥Â Ã Â¤Â¸Ã Â¥â€¡Ã Â¤Â¨Ã Â¤Â¾ Ã Â¤â€¢Ã Â¥â‚¬ Ã Â¤Å“Ã Â¤Â¾Ã Â¤Â¨Ã Â¤â€¢Ã Â¤Â¾Ã Â¤Â°Ã Â¥â‚¬"),
                        fields: [
                          { label: t("Role in IAF", "IAF Ã Â¤Â®Ã Â¥â€¡Ã Â¤â€š Ã Â¤Â­Ã Â¥â€šÃ Â¤Â®Ã Â¤Â¿Ã Â¤â€¢Ã Â¤Â¾"), value: t(ac.iafRoleEn, ac.iafRoleHi) },
                          { label: t("IAF Introduction Year", "IAF Ã Â¤Â®Ã Â¥â€¡Ã Â¤â€š Ã Â¤Â¶Ã Â¤Â¾Ã Â¤Â®Ã Â¤Â¿Ã Â¤Â² Ã Â¤Â¹Ã Â¥â€¹Ã Â¤Â¨Ã Â¥â€¡ Ã Â¤â€¢Ã Â¤Â¾ Ã Â¤ÂµÃ Â¤Â°Ã Â¥ÂÃ Â¤Â·"), value: ac.iafIntroductionYear },
                          { label: t("Indian Manufacturer", "Ã Â¤Â­Ã Â¤Â¾Ã Â¤Â°Ã Â¤Â¤Ã Â¥â‚¬Ã Â¤Â¯ Ã Â¤Â¨Ã Â¤Â¿Ã Â¤Â°Ã Â¥ÂÃ Â¤Â®Ã Â¤Â¾Ã Â¤Â¤Ã Â¤Â¾"), value: t(ac.indianManufacturerEn, ac.indianManufacturerHi) },
                          { label: t("Indigenous Components", "Ã Â¤Â¸Ã Â¥ÂÃ Â¤ÂµÃ Â¤Â¦Ã Â¥â€¡Ã Â¤Â¶Ã Â¥â‚¬ Ã Â¤ËœÃ Â¤Å¸Ã Â¤â€¢"), value: t(ac.indigenousComponentsEn, ac.indigenousComponentsHi) },
                          { label: t("Important Facts", "Ã Â¤Â®Ã Â¤Â¹Ã Â¤Â¤Ã Â¥ÂÃ Â¤ÂµÃ Â¤ÂªÃ Â¥â€šÃ Â¤Â°Ã Â¥ÂÃ Â¤Â£ Ã Â¤Â¤Ã Â¤Â¥Ã Â¥ÂÃ Â¤Â¯"), value: t(ac.importantFactsEn, ac.importantFactsHi) },
                        ],
                      },
                      {
                        title: t("G. General Mission-System Overview", "G. Ã Â¤Â¸Ã Â¤Â¾Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨Ã Â¥ÂÃ Â¤Â¯ Ã Â¤Â®Ã Â¤Â¿Ã Â¤Â¶Ã Â¤Â¨-Ã Â¤ÂªÃ Â¥ÂÃ Â¤Â°Ã Â¤Â£Ã Â¤Â¾Ã Â¤Â²Ã Â¥â‚¬ Ã Â¤ÂªÃ Â¤Â°Ã Â¤Â¿Ã Â¤Å¡Ã Â¤Â¯"),
                        fields: [
                          { label: t("Educational Overview", "Ã Â¤Â¶Ã Â¥Ë†Ã Â¤â€¢Ã Â¥ÂÃ Â¤Â·Ã Â¤Â¿Ã Â¤â€¢ Ã Â¤ÂªÃ Â¤Â°Ã Â¤Â¿Ã Â¤Å¡Ã Â¤Â¯"), value: t(ac.armamentOverviewEn, ac.armamentOverviewHi) },
                        ],
                      },
                    ];

                    return (
                      <div className="space-y-4">
                        <button
                          type="button"
                          onClick={() => setSelectedAircraftId(null)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-sm font-semibold"
                        >
                          {"\u2190"}{" "}{t("Back to Aircraft List", "Ã Â¤ÂµÃ Â¤Â¿Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨Ã Â¥â€¹Ã Â¤â€š Ã Â¤â€¢Ã Â¥â‚¬ Ã Â¤Â¸Ã Â¥â€šÃ Â¤Å¡Ã Â¥â‚¬ Ã Â¤Â®Ã Â¥â€¡Ã Â¤â€š Ã Â¤ÂµÃ Â¤Â¾Ã Â¤ÂªÃ Â¤Â¸ Ã Â¤Å“Ã Â¤Â¾Ã Â¤ÂÃ Â¤Â")}
                        </button>

                        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-bold text-slate-900 text-xl">
                              {t(ac.nameEn, ac.nameHi)}
                            </h3>
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                              {ac.origin}
                            </span>
                          </div>

                          {ac.imageUrls.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {ac.imageUrls.map((imageUrl, index) => (
                                <a
                                  key={`${ac.id}-photo-${index}`}
                                  href={imageUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                                  aria-label={`Open full-size image of ${ac.nameEn}`}
                                >
                                  <img
                                    src={imageUrl}
                                    alt={`${ac.nameEn} - ${index + 1}`}
                                    loading="lazy"
                                    className="w-full h-52 object-cover rounded-lg border border-slate-200 cursor-zoom-in"
                                  />
                                </a>
                              ))}
                            </div>
                          )}

                          <div className="text-sm font-semibold text-sky-700">
                            {t(ac.roleEn, ac.roleHi)}
                          </div>

                          <div className="border-t border-slate-200 pt-4 space-y-5">
                            <h4 className="font-bold text-slate-900">
                              {t("Aircraft Details", "Ã Â¤ÂµÃ Â¤Â¿Ã Â¤Â®Ã Â¤Â¾Ã Â¤Â¨ Ã Â¤â€¢Ã Â¤Â¾ Ã Â¤ÂµÃ Â¤Â¿Ã Â¤ÂµÃ Â¤Â°Ã Â¤Â£")}
                            </h4>

                            <div className="space-y-2 text-sm text-slate-700">
                              <p><strong>{t("Name:", "Ã Â¤Â¨Ã Â¤Â¾Ã Â¤Â®:")}</strong> {t(ac.nameEn, ac.nameHi)}</p>
                              <p><strong>{t("Origin:", "Ã Â¤Â®Ã Â¥â€šÃ Â¤Â² Ã Â¤Â¦Ã Â¥â€¡Ã Â¤Â¶:")}</strong> {ac.origin}</p>
                              <p><strong>{t("Role:", "Ã Â¤Â­Ã Â¥â€šÃ Â¤Â®Ã Â¤Â¿Ã Â¤â€¢Ã Â¤Â¾:")}</strong> {t(ac.roleEn, ac.roleHi)}</p>
                              <p className="leading-relaxed"><strong>{t("Overview:", "Ã Â¤ÂªÃ Â¤Â°Ã Â¤Â¿Ã Â¤Å¡Ã Â¤Â¯:")}</strong> {t(ac.factEn, ac.factHi)}</p>
                            </div>

                            {detailSections.map((section, sectionIndex) => {
                              const visibleFields = section.fields.filter(
                                (field) => field.value.trim().length > 0
                              );

                              if (visibleFields.length === 0) return null;

                              return (
                                <section
                                  key={`aircraft-section-${sectionIndex}`}
                                  className="border-t border-slate-200 pt-4 space-y-3"
                                >
                                  <h5 className="font-bold text-slate-900">
                                    {section.title}
                                  </h5>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {visibleFields.map((field, fieldIndex) => (
                                      <div
                                        key={`aircraft-field-${sectionIndex}-${fieldIndex}`}
                                        className="rounded-lg bg-slate-50 border border-slate-100 p-3"
                                      >
                                        <p className="text-xs font-bold text-[#15803D] mb-1">
                                          {field.label}
                                        </p>
                                        <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                                          {field.value}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </section>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {categoryAircraft.map((ac) => (
                        <button
                          key={ac.id}
                          type="button"
                          onClick={() => setSelectedAircraftId(ac.id)}
                          className="w-full text-left bg-white rounded-xl border border-slate-200 p-5 space-y-2 hover:border-sky-400 hover:shadow-md transition"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-bold text-slate-900 text-base">
                              {t(ac.nameEn, ac.nameHi)}
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 shrink-0">
                              {ac.origin}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-sky-700">
                            {t(ac.roleEn, ac.roleHi)}
                          </div>
                          <p className="text-sm text-slate-600 line-clamp-2">
                            {t(ac.factEn, ac.factHi)}
                          </p>
                          <div className="pt-1 text-xs font-semibold text-sky-700">
                            {t("View details Ã¢â€ â€™", "Ã Â¤ÂµÃ Â¤Â¿Ã Â¤ÂµÃ Â¤Â°Ã Â¤Â£ Ã Â¤Â¦Ã Â¥â€¡Ã Â¤â€“Ã Â¥â€¡Ã Â¤â€š Ã¢â€ â€™")}
                          </div>
                        </button>
                      ))}
                    </div>
                  );
                })()
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
                  {t(
                    "Information for this category is being prepared.",
                    "Ã Â¤â€¡Ã Â¤Â¸ Ã Â¤Â¶Ã Â¥ÂÃ Â¤Â°Ã Â¥â€¡Ã Â¤Â£Ã Â¥â‚¬ Ã Â¤â€¢Ã Â¥â‚¬ Ã Â¤Å“Ã Â¤Â¾Ã Â¤Â¨Ã Â¤â€¢Ã Â¤Â¾Ã Â¤Â°Ã Â¥â‚¬ Ã Â¤Â¤Ã Â¥Ë†Ã Â¤Â¯Ã Â¤Â¾Ã Â¤Â° Ã Â¤â€¢Ã Â¥â‚¬ Ã Â¤Å“Ã Â¤Â¾ Ã Â¤Â°Ã Â¤Â¹Ã Â¥â‚¬ Ã Â¤Â¹Ã Â¥Ë†Ã Â¥Â¤"
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

{tab === "RANKS" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-semibold">
                  {t("IAF Rank", "Ã Â¤ÂµÃ Â¤Â¾Ã Â¤Â¯Ã Â¥Â Ã Â¤Â¸Ã Â¥â€¡Ã Â¤Â¨Ã Â¤Â¾ Ã Â¤Â°Ã Â¥Ë†Ã Â¤â€šÃ Â¤â€¢")}
                </th>
                <th className="py-2 px-3 font-semibold">
                  {t("Category", "Ã Â¤Â¶Ã Â¥ÂÃ Â¤Â°Ã Â¥â€¡Ã Â¤Â£Ã Â¥â‚¬")}
                </th>
                <th className="py-2 pl-3 font-semibold">
                  {t("Army Equivalent", "Ã Â¤Â¥Ã Â¤Â² Ã Â¤Â¸Ã Â¥â€¡Ã Â¤Â¨Ã Â¤Â¾ Ã Â¤Â¸Ã Â¤Â®Ã Â¤â€¢Ã Â¤â€¢Ã Â¥ÂÃ Â¤Â·")}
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
        <div className="space-y-6">
          {(() => {
            const services = [
              {
                key: "AIR_FORCE",
                titleEn: "Indian Air Force",
                titleHi: "भारतीय वायु सेना",
                subtitle: "Guardians of the Sky",
                icon: Plane,
                gradient: "from-sky-950 via-blue-800 to-sky-600",
                accent: "text-sky-700",
                emblem: "/images/forces/iaf-crest.svg",
              },
              {
                key: "ARMY",
                titleEn: "Indian Army",
                titleHi: "भारतीय थल सेना",
                subtitle: "Service Before Self",
                icon: Shield,
                gradient: "from-green-950 via-green-800 to-emerald-600",
                accent: "text-green-700",
                emblem: "/images/forces/army-insignia.svg",
              },
              {
                key: "NAVY",
                titleEn: "Indian Navy",
                titleHi: "भारतीय नौसेना",
                subtitle: "守 समुद्र की रक्षा",
                icon: Compass,
                gradient: "from-blue-950 via-indigo-800 to-blue-600",
                accent: "text-blue-700",
                emblem: "/images/forces/navy-insignia.svg",
              },
              {
                key: "JOINT",
                titleEn: "Joint Operations",
                titleHi: "संयुक्त अभियान",
                subtitle: "Together We Stand",
                icon: Flag,
                gradient: "from-violet-950 via-purple-800 to-indigo-600",
                accent: "text-violet-700",
              },
            ];

            const selectedService = services.find(
              (service) => service.key === selectedOperationCategory
            );

            const operations = initialIafOperations
              .filter(
                (operation) =>
                  (operation.category || "AIR_FORCE") === selectedOperationCategory
              )
              .sort((a, b) => a.sortOrder - b.sortOrder);
            const selectedOperation = initialIafOperations.find(
              (operation) => operation.id === selectedOperationId
            );

            const safeOperationJson = (value: string) => {
              try {
                return JSON.stringify(JSON.parse(value || "[]"), null, 2);
              } catch {
                return value || "[]";
              }
            };

            if (!selectedService) {
              return (
                <>
                  <div className="text-center space-y-2">
                    <p className="text-xs font-bold tracking-[0.25em] text-orange-600">
                      OPERATIONS
                    </p>
                    <h2 className="text-2xl md:text-3xl font-black text-[#0B2545]">
                      INDIAN ARMED FORCES
                    </h2>
                    <p className="text-sm text-slate-500">
                      Explore the history and operations of India&apos;s Armed Forces.
                    </p>
                    <div className="mx-auto h-1 w-24 rounded-full bg-gradient-to-r from-orange-500 via-white to-green-600" />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {services.map((service) => {
                      const ServiceIcon = service.icon;
                      const count = initialIafOperations.filter(
                        (operation) =>
                          (operation.category || "AIR_FORCE") === service.key
                      ).length;

                      return (
                        <button
                          key={service.key}
                          type="button"
                          onClick={() => setSelectedOperationCategory(service.key)}
                          className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
                        >
                          <div className={`relative min-h-44 bg-gradient-to-br ${service.gradient} p-6 text-white`}>
                            <div className={service.key === "JOINT" ? "relative flex min-h-32 flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5" : "relative flex min-h-32 items-center gap-5"}>
                              <div className={service.key === "JOINT" ? "flex h-20 w-full shrink-0 items-center justify-start sm:w-60" : "flex h-24 w-24 shrink-0 items-center justify-center"}>
                                {service.key === "JOINT" ? (
                                  <img
                                    src="/images/forces/joint-forces.svg"
                                    alt="Indian Air Force, Indian Army and Indian Navy"
                                    className="h-20 w-full object-contain object-left sm:w-60"
                                  />
                                ) : (
                                  <img
                                    src={service.emblem}
                                    alt={`${service.titleEn} emblem`}
                                    className="h-24 w-24 object-contain"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xl font-black">
                                  {service.titleEn}
                                </p>
                                <p className="mt-1 text-sm text-white/80">
                                  {service.titleHi}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-3 p-5">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                {service.subtitle}
                              </p>
                              <p className="mt-1 text-sm font-bold text-[#0B2545]">
                                {count} {count === 1 ? "Operation" : "Operations"}
                              </p>
                            </div>
                            <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold text-[#0B2545] transition group-hover:bg-[#0B2545] group-hover:text-white">
                              Explore →
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              );
            }

            const ServiceIcon = selectedService.icon;

            return (
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={() => setSelectedOperationCategory(null)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-[#0B2545] hover:bg-slate-50"
                >
                  ← Back to all categories
                </button>

                <div className={`overflow-hidden rounded-2xl bg-gradient-to-r ${selectedService.gradient} p-6 text-white`}>
                  <ServiceIcon size={38} />
                  <h2 className="mt-3 text-2xl font-black">
                    {t(selectedService.titleEn, selectedService.titleHi)}
                  </h2>
                  <p className="mt-1 text-sm text-white/80">
                    {selectedService.subtitle}
                  </p>
                  <p className="mt-3 text-xs font-semibold tracking-wider text-white/80">
                    {operations.length} OPERATIONS
                  </p>
                </div>

                {operations.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                    <ServiceIcon className={`mx-auto ${selectedService.accent}`} size={38} />
                    <p className="mt-3 font-bold text-slate-700">
                      {t("No operations added in this category yet.", "इस श्रेणी में अभी तक कोई अभियान नहीं जोड़ा गया है।")}
                    </p>
                  </div>
                ) : (
                  selectedOperation ? (
                    <div className="space-y-6">
                      <button
                        type="button"
                        onClick={() => setSelectedOperationId(null)}
                        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-[#0B2545] hover:bg-slate-50"
                      >
                        ← {t("Back to operations", "अभियानों की सूची में वापस जाएँ")}
                      </button>

                      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
                        {selectedOperation.coverImageUrl && (
                          <img
                            src={selectedOperation.coverImageUrl}
                            alt={t(selectedOperation.titleEn, selectedOperation.titleHi)}
                            className="h-64 w-full object-cover"
                          />
                        )}

                        <div className="bg-gradient-to-r from-[#0B2545] to-[#14532D] p-6 text-white">
                          <span className="rounded-lg bg-white/15 px-3 py-1 text-sm font-bold">
                            {selectedOperation.year}
                          </span>
                          <h2 className="mt-4 text-2xl font-black">
                            {t(selectedOperation.titleEn, selectedOperation.titleHi)}
                          </h2>
                          <p className="mt-3 leading-7 text-white/85">
                            {t(selectedOperation.descEn, selectedOperation.descHi)}
                          </p>
                        </div>

                        <div className="space-y-6 p-5 md:p-7">
                          {[
                            {
                              title: "Background",
                              hi: "ऐतिहासिक पृष्ठभूमि",
                              en: selectedOperation.backgroundEn,
                              hn: selectedOperation.backgroundHi,
                            },
                            {
                              title: "Objectives",
                              hi: "उद्देश्य",
                              en: selectedOperation.objectiveEn,
                              hn: selectedOperation.objectiveHi,
                            },
                            {
                              title: "Indian Air Force Role",
                              hi: "भारतीय वायु सेना की भूमिका",
                              en: selectedOperation.roleEn,
                              hn: selectedOperation.roleHi,
                            },
                            {
                              title: "Historical Significance",
                              hi: "ऐतिहासिक महत्व",
                              en: selectedOperation.significanceEn,
                              hn: selectedOperation.significanceHi,
                            },
                          ].map((section) => {
                            const value = t(section.en, section.hn);
                            if (!value) return null;

                            return (
                              <section key={section.title}>
                                <h3 className="border-l-4 border-[#15803D] pl-3 font-bold text-[#15803D]">
                                  {t(section.title, section.hi)}
                                </h3>
                                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">
                                  {value}
                                </p>
                              </section>
                            );
                          })}

                          {[
                            ["Important Facts", "महत्वपूर्ण तथ्य", selectedOperation.factsJson],
                            ["Timeline / Dates", "समयरेखा / तिथियाँ", selectedOperation.datesJson],
                            ["Notable People", "प्रमुख व्यक्तित्व", selectedOperation.heroesJson],
                            ["Related Operations", "संबंधित अभियान", selectedOperation.relatedOperationsJson],
                            ["Photo Gallery Data", "फोटो गैलरी डेटा", selectedOperation.galleryJson],
                            ["Sources / References", "स्रोत / संदर्भ", selectedOperation.sourcesJson],
                          ].map(([heading, hindi, json]) => {
                            const value = safeOperationJson(json);
                            if (!value || value === "[]") return null;

                            return (
                              <section key={heading}>
                                <h3 className="border-l-4 border-[#15803D] pl-3 font-bold text-[#15803D]">
                                  {t(heading, hindi)}
                                </h3>
                                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-700">
                                  {value}
                                </pre>
                              </section>
                            );
                          })}
                        </div>
                      </article>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {operations.map((operation) => (
                        <button
                          key={operation.id}
                          type="button"
                          onClick={() => setSelectedOperationId(operation.id)}
                          className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-[#15803D] hover:shadow-lg"
                        >
                          <span className="inline-flex rounded-lg bg-[#0B2545] px-3 py-1.5 text-sm font-bold text-white">
                            {operation.year}
                          </span>
                          <h3 className="mt-3 font-bold text-[#0B2545]">
                            {t(operation.titleEn, operation.titleHi)}
                          </h3>
                          <p className="mt-2 text-sm leading-6 text-slate-600">
                            {t(operation.descEn, operation.descHi)}
                          </p>
                          <span className="mt-4 inline-flex font-bold text-[#15803D]">
                            {t("View historical details →", "ऐतिहासिक विवरण देखें →")}
                          </span>
                        </button>
                      ))}
                    </div>
                  )
                )}
              </div>
            );
          })()}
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
              <p className="text-sm text-slate-600 line-clamp-2">
                {t(step.descEn, step.descHi)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}




