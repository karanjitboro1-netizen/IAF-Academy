"use client";

import React, { useEffect, useRef, useState } from "react";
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
import { startOnlineExamAttempt } from "@/lib/exam-start-client";
import {
  isMissileCategory,
  missileFormFromDbItem,
} from "@/lib/iaf-knowledge-form";
import {
  type IafAircraft,
  IAF_FLEET,
  IAF_OVERVIEW,
  IAF_RANKS,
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

type HubIafRoadmapItem = {
  id: string;
  key: string;
  stageEn: string;
  stageHi: string;
  descEn: string;
  descHi: string;
  eligibility: string;
  ageCriteria: string;
  educationQualification: string;
  selectionProcess: string;
  preparationGuidance: string;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
};

export function IafHubClient({
  iafExamId,
  initialIafKnowledgeItems,
  initialIafOverviewItems,
  initialIafCommands,
  initialIafOperations,
  initialIafRoadmapItems,
}: {
  iafExamId: string | null;
  initialIafKnowledgeItems: HubIafKnowledgeItem[];
  initialIafOverviewItems: HubIafOverviewItem[];
  initialIafCommands: HubIafCommand[];
  initialIafOperations: HubIafOperation[];
  initialIafRoadmapItems: HubIafRoadmapItem[];
}) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [tab, setTab] = useState<
    "OVERVIEW" | "COMMANDS" | "FLEET" | "RANKS" | "HISTORY" | "ROADMAP"
  >("OVERVIEW");
  const [iafKnowledgeItems, setIafKnowledgeItems] =
    useState<HubIafKnowledgeItem[]>(initialIafKnowledgeItems);
  const [iafCommands, setIafCommands] =
    useState<HubIafCommand[]>(initialIafCommands);
  const [iafOperations, setIafOperations] =
    useState<HubIafOperation[]>(initialIafOperations);
  const [iafRoadmapItems, setIafRoadmapItems] =
    useState<HubIafRoadmapItem[]>(initialIafRoadmapItems);
  const loadedSectionsRef = useRef<Record<string, boolean>>({
    OVERVIEW: true,
    RANKS: true,
    COMMANDS: initialIafCommands.length > 0,
    FLEET: initialIafKnowledgeItems.length > 0,
    HISTORY: initialIafOperations.length > 0,
    ROADMAP: initialIafRoadmapItems.length > 0,
  });
  const [loadingSection, setLoadingSection] = useState<string | null>(null);
  const [sectionError, setSectionError] = useState<string>("");
  const [sectionRetryTick, setSectionRetryTick] = useState(0);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadSection() {
      setSectionError("");
      if (loadedSectionsRef.current[tab]) return;
      setLoadingSection(tab);
      try {
        const res = await fetch(`/api/iaf-hub/section?tab=${tab}`, {
          cache: "no-store",
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !Array.isArray(data.items)) {
          if (!cancelled) {
            setSectionError(
              data?.error ||
                t(
                  "Could not load this section. Please try again.",
                  "यह अनुभाग लोड नहीं हो सका। कृपया पुनः प्रयास करें।"
                )
            );
          }
          return;
        }
        if (cancelled) return;

        if (tab === "COMMANDS") setIafCommands(data.items);
        else if (tab === "FLEET") setIafKnowledgeItems(data.items);
        else if (tab === "HISTORY") setIafOperations(data.items);
        else if (tab === "ROADMAP") setIafRoadmapItems(data.items);

        loadedSectionsRef.current[tab] = true;
      } catch {
        if (!cancelled) {
          setSectionError(
            t(
              "Network error while loading this section. Check connection and retry.",
              "यह अनुभाग लोड करते समय नेटवर्क त्रुटि हुई। कनेक्शन जांचें और पुनः प्रयास करें।"
            )
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingSection((prev) => (prev === tab ? null : prev));
        }
      }
    }
    void loadSection();
    return () => {
      cancelled = true;
    };
  }, [tab, sectionRetryTick, t]);

  useEffect(() => {
    const onCatalogUpdated = () => {
      loadedSectionsRef.current.COMMANDS = false;
      loadedSectionsRef.current.FLEET = false;
      loadedSectionsRef.current.HISTORY = false;
      loadedSectionsRef.current.ROADMAP = false;
      if (tab === "COMMANDS" || tab === "FLEET" || tab === "HISTORY" || tab === "ROADMAP") {
        setSectionRetryTick((prev) => prev + 1);
      }
      router.refresh();
    };
    window.addEventListener("iaf:catalog-updated", onCatalogUpdated);
    return () => {
      window.removeEventListener("iaf:catalog-updated", onCatalogUpdated);
    };
  }, [router, tab]);
  const [selectedAircraftCategory, setSelectedAircraftCategory] = useState<string | null>(null);
  const [selectedAircraftId, setSelectedAircraftId] = useState<string | null>(null);
  const [selectedOperationCategory, setSelectedOperationCategory] = useState<string | null>(null);
  const [selectedOperationId, setSelectedOperationId] = useState<string | null>(null);
  const aircraftCategories = [
    { id: "FIGHTER", en: "Fighter Aircraft", hi: "लड़ाकू विमान", icon: Plane },
    { id: "TRANSPORT", en: "Transport Aircraft", hi: "परिवहन विमान", icon: PlaneTakeoff },
    { id: "HELICOPTERS", en: "Helicopters", hi: "हेलीकॉप्टर", icon: Helicopter },
    { id: "AIR_DEFENCE", en: "Air Defence Systems", hi: "वायु रक्षा प्रणालियाँ", icon: Shield },
    { id: "TRAINING", en: "Training Aircraft", hi: "प्रशिक्षण विमान", icon: GraduationCap },
    { id: "RADAR_AWACS", en: "Radar & AWACS", hi: "रडार एवं AWACS", icon: Radar },
    { id: "UAV", en: "UAVs & Drones", hi: "मानवरहित विमान एवं ड्रोन", icon: RadioTower },
    { id: "MISSILES", en: "Missiles & Weapon Systems", hi: "मिसाइल एवं हथियार प्रणालियाँ", icon: Target },
  ];

  const normalizeAircraftName = (name: string) =>
    name.toLowerCase().replace(/[^a-z0-9]/g, "");

  const databaseAircraftNames = new Set(
    iafKnowledgeItems.map((item) =>
      normalizeAircraftName(item.nameEn)
    )
  );

  const aircraftFleet = [
    ...iafKnowledgeItems.map((item) => ({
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
  ].filter((aircraft) =>
    !["sukhoisu30mki", "su30mki"].includes(
      normalizeAircraftName(aircraft.nameEn)
    )
  );
  async function launchIafQuiz() {
    if (!iafExamId) {
      router.push("/tests");
      return;
    }
    setStarting(true);
    const result = await startOnlineExamAttempt({
      examId: iafExamId,
      preferredLang: lang,
      uiLang: lang,
    });
    if (result.ok) {
      router.push(`/exam/${result.attemptId}`);
      return;
    }
    alert(result.message);
    setStarting(false);
    if (result.redirectToLogin) {
      router.push("/login");
    }
  }

  const tabs = [
    { key: "OVERVIEW", en: "Motto & Facts", hi: "आदर्श वाक्य एवं तथ्य", icon: Flag },
    { key: "COMMANDS", en: "IAF Commands", hi: "भारतीय वायु सेना की कमान", icon: MapPin },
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
            <span>{t("Indian Air Force Awareness & Defence Knowledge", "भारतीय वायु सेना जागरूकता एवं रक्षा ज्ञान")}</span>
          </div>
          <h1 className="text-2xl font-bold">
            {t("नभः स्पृशं दीप्तम् · Touch the Sky with Glory", "नभः स्पृशं दीप्तम् · गौरव के साथ आकाश को छूना")}
          </h1>
          <p className="text-sm text-sky-100 max-w-2xl">
            {t(
              "Build deep defence awareness early—learn IAF commands, fighter fleet, rank structure, and heroic history.",
              "शुरुआत से ही रक्षा जागरूकता बढ़ाएँ—वायु सेना कमान, लड़ाकू विमान, रैंक संरचना और गौरवशाली इतिहास के बारे में जानें।"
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
      {loadingSection === tab && (
        <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-semibold">
          {t("Loading section content...", "विभाग सामग्री लोड हो रही है...")}
        </div>
      )}
      {sectionError && loadingSection !== tab && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
          <span>{sectionError}</span>
          <button
            type="button"
            onClick={() => setSectionRetryTick((n) => n + 1)}
            className="px-3 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold"
          >
            {t("Retry", "पुनः प्रयास करें")}
          </button>
        </div>
      )}
      {tab === "OVERVIEW" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h2 className="font-bold text-slate-900">
              {t("Founded & Air Force Day", "स्थापना एवं वायु सेना दिवस")}
            </h2>
            <p className="text-sm text-slate-600 line-clamp-2">
              {t(IAF_OVERVIEW.airForceDay.en, IAF_OVERVIEW.airForceDay.hi)}
            </p>
            <div className="text-xs font-semibold text-sky-700 pt-1">
              {t("Established:", "स्थापना:")} {IAF_OVERVIEW.founded}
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
              {t("First Indian Chief of Air Staff", "प्रथम भारतीय वायु सेना प्रमुख")}
            </h2>
            <p className="text-sm text-slate-600 line-clamp-2">
              {t(IAF_OVERVIEW.firstChief.en, IAF_OVERVIEW.firstChief.hi)}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h2 className="font-bold text-slate-900">
              {t("5-Star Marshal of the IAF", "5-स्टार मार्शल ऑफ द IAF")}
            </h2>
            <p className="text-sm text-slate-600 line-clamp-2">
              {t(IAF_OVERVIEW.marshalOfIaf.en, IAF_OVERVIEW.marshalOfIaf.hi)}
            </p>
          </div>
        </div>
      )}

      {tab === "COMMANDS" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {iafCommands.map((cmd) => (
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
                  {t("HQ:", "मुख्यालय:")} {t(cmd.hqEn, cmd.hqHi)}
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
                    {t("Explore category", "श्रेणी देखें")}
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
                {"\u2190"}{" "}{t("All Categories", "सभी श्रेणियाँ")}
              </button>

              <h2 className="text-lg font-bold text-slate-900">
                {t(
                  aircraftCategories.find((c) => c.id === selectedAircraftCategory)?.en ?? "Aircraft & Missiles",
                  aircraftCategories.find((c) => c.id === selectedAircraftCategory)?.hi ?? "विमान एवं मिसाइल"
                )}
              </h2>

              {aircraftFleet.filter((ac) => ac.category === selectedAircraftCategory).length > 0 ? (
                (() => {
                  const categoryAircraft = aircraftFleet.filter(
                    (ac) => ac.category === selectedAircraftCategory
                  );
                  const selectedAircraft = categoryAircraft.find(
                    (ac) => ac.id === selectedAircraftId
                  );

                  if (selectedAircraft) {
                    const ac = selectedAircraft;
                    const isMissile = isMissileCategory(ac.category);
                    const missile = isMissile ? missileFormFromDbItem(ac) : null;

                    const detailSections = isMissile && missile
                      ? [
                          {
                            title: t("Basic Information", "मूल जानकारी"),
                            fields: [
                              { label: t("Missile Category", "मिसाइल श्रेणी"), value: missile.missileCategory },
                              { label: t("Full Official Name", "पूरा आधिकारिक नाम"), value: missile.officialName },
                              { label: t("Developer / Manufacturer", "विकासकर्ता / निर्माता"), value: missile.developerManufacturer },
                            ],
                          },
                          {
                            title: t("A. Classification & General Information", "A. वर्गीकरण और सामान्य जानकारी"),
                            fields: [
                              { label: t("Missile Type", "मिसाइल का प्रकार"), value: missile.missileType },
                              { label: t("Missile Classification", "मिसाइल वर्गीकरण"), value: missile.missileClassification },
                              { label: t("Service Branch", "सेवा शाखा"), value: missile.serviceBranchGeneral },
                              { label: t("Development Country", "विकास करने वाला देश"), value: missile.developmentCountry },
                              { label: t("Development Organisation", "विकास संगठन"), value: missile.developmentOrganisation },
                              { label: t("Year of Development", "विकास का वर्ष"), value: missile.yearOfDevelopment },
                              { label: t("Year of Induction", "शामिल होने का वर्ष"), value: missile.yearOfInduction },
                              { label: t("Current Service Status", "वर्तमान सेवा स्थिति"), value: missile.currentServiceStatus },
                            ],
                          },
                          {
                            title: t("B. General Technical Information", "B. सामान्य तकनीकी जानकारी"),
                            fields: [
                              { label: t("Propulsion Type (General Category)", "प्रणोदन प्रकार (सामान्य श्रेणी)"), value: missile.propulsionType },
                              { label: t("Guidance Technology (High-Level Overview)", "मार्गदर्शन तकनीक (उच्च-स्तरीय परिचय)"), value: missile.guidanceTechnology },
                              { label: t("Launch Platform Category", "प्रक्षेपण मंच श्रेणी"), value: missile.launchPlatformCategory },
                              { label: t("General Design Overview", "सामान्य डिजाइन परिचय"), value: t(missile.generalDesignOverviewEn, missile.generalDesignOverviewHi) },
                            ],
                          },
                          {
                            title: t("C. Development & History", "C. विकास और इतिहास"),
                            fields: [
                              { label: t("Development History", "विकास का इतिहास"), value: t(missile.developmentHistoryEn, missile.developmentHistoryHi) },
                              { label: t("First Test / Development Milestone", "प्रथम परीक्षण / विकास मील का पत्थर"), value: missile.firstTestMilestone },
                              { label: t("Indian Service History", "भारतीय सेवा का इतिहास"), value: t(missile.indianServiceHistoryEn, missile.indianServiceHistoryHi) },
                              { label: t("Indigenous Development", "स्वदेशी विकास"), value: t(missile.indigenousDevelopmentEn, missile.indigenousDevelopmentHi) },
                            ],
                          },
                          {
                            title: t("D. Indian Armed Forces Information", "D. भारतीय सशस्त्र बलों की जानकारी"),
                            fields: [
                              { label: t("Role in Indian Armed Forces", "भारतीय सशस्त्र बलों में भूमिका"), value: t(missile.roleInArmedForcesEn, missile.roleInArmedForcesHi) },
                              { label: t("Service Branch (IAF / Army / Navy / Joint)", "सेवा शाखा (IAF / Army / Navy / Joint)"), value: missile.serviceBranchForce },
                              { label: t("Indian Manufacturer", "भारतीय निर्माता"), value: t(missile.indianManufacturerEn, missile.indianManufacturerHi) },
                              { label: t("Indigenous Components", "स्वदेशी घटक"), value: t(missile.indigenousComponentsEn, missile.indigenousComponentsHi) },
                            ],
                          },
                          {
                            title: t("E. Educational Information", "E. शैक्षिक जानकारी"),
                            fields: [
                              { label: t("General Educational Overview", "सामान्य शैक्षिक परिचय"), value: t(missile.generalEducationalOverviewEn, missile.generalEducationalOverviewHi) },
                              { label: t("Important Facts", "महत्वपूर्ण तथ्य"), value: t(missile.importantFactsEn, missile.importantFactsHi) },
                              { label: t("Historical Significance", "ऐतिहासिक महत्व"), value: t(missile.historicalSignificanceEn, missile.historicalSignificanceHi) },
                            ],
                          },
                        ]
                      : [
                          {
                            title: t("A. Basic Information", "A. मूल जानकारी"),
                            fields: [
                              { label: t("Full Official Name", "पूरा आधिकारिक नाम"), value: t(ac.officialNameEn, ac.officialNameHi) },
                              { label: t("Manufacturer", "निर्माता"), value: t(ac.manufacturerEn, ac.manufacturerHi) },
                              { label: t("First Flight", "पहली उड़ान"), value: ac.firstFlight },
                              { label: t("Induction into IAF", "भारतीय वायु सेना में शामिल होने की तिथि"), value: ac.iafInduction },
                              { label: t("Aircraft Generation", "विमान की पीढ़ी"), value: ac.aircraftGeneration },
                              { label: t("NATO Reporting Name", "नाटो रिपोर्टिंग नाम"), value: ac.natoReportingName },
                            ],
                          },
                          {
                            title: t("B. Technical Specifications", "B. तकनीकी विशिष्टताएँ"),
                            fields: [
                              { label: t("Length", "लंबाई"), value: ac.length },
                              { label: t("Wingspan", "पंखों का फैलाव"), value: ac.wingspan },
                              { label: t("Height", "ऊँचाई"), value: ac.height },
                              { label: t("Empty Weight", "खाली वजन"), value: ac.emptyWeight },
                              { label: t("Maximum Take-off Weight", "अधिकतम टेक-ऑफ वजन"), value: ac.maximumTakeoffWeight },
                              { label: t("Crew Capacity", "चालक दल की क्षमता"), value: ac.crewCapacity },
                            ],
                          },
                          {
                            title: t("C. Engine & Performance", "C. इंजन और प्रदर्शन"),
                            fields: [
                              { label: t("Engine Name", "इंजन का नाम"), value: ac.engineName },
                              { label: t("Engine Manufacturer", "इंजन निर्माता"), value: ac.engineManufacturer },
                              { label: t("Number of Engines", "इंजनों की संख्या"), value: ac.numberOfEngines },
                              { label: t("Maximum Speed", "अधिकतम गति"), value: ac.maximumSpeed },
                              { label: t("Range", "परास"), value: ac.range },
                              { label: t("Service Ceiling", "अधिकतम परिचालन ऊँचाई"), value: ac.serviceCeiling },
                            ],
                          },
                          {
                            title: t("D. Avionics & Technology", "D. एवियोनिक्स और तकनीक"),
                            fields: [
                              { label: t("Radar Name / Type", "रडार का नाम / प्रकार"), value: ac.radarNameType },
                              { label: t("Navigation System", "नेविगेशन प्रणाली"), value: ac.navigationSystem },
                              { label: t("Cockpit Technology", "कॉकपिट तकनीक"), value: ac.cockpitTechnology },
                              { label: t("Flight Control System", "उड़ान नियंत्रण प्रणाली"), value: ac.flightControlSystem },
                              { label: t("Special Technologies", "विशेष तकनीकें"), value: t(ac.specialTechnologiesEn, ac.specialTechnologiesHi) },
                            ],
                          },
                          {
                            title: t("E. History & Development", "E. इतिहास और विकास"),
                            fields: [
                              { label: t("Development History", "विकास का इतिहास"), value: t(ac.developmentHistoryEn, ac.developmentHistoryHi) },
                              { label: t("First Flight Details", "पहली उड़ान का विवरण"), value: t(ac.firstFlightDetailsEn, ac.firstFlightDetailsHi) },
                              { label: t("Development Country", "विकास करने वाला देश"), value: ac.developmentCountry },
                              { label: t("Indian Service History", "भारत में सेवा का इतिहास"), value: t(ac.indianServiceHistoryEn, ac.indianServiceHistoryHi) },
                              { label: t("Manufacturing in India", "भारत में निर्माण"), value: t(ac.manufacturingInIndiaEn, ac.manufacturingInIndiaHi) },
                            ],
                          },
                          {
                            title: t("F. Indian Air Force Information", "F. भारतीय वायु सेना की जानकारी"),
                            fields: [
                              { label: t("Role in IAF", "भारतीय वायु सेना में भूमिका"), value: t(ac.iafRoleEn, ac.iafRoleHi) },
                              { label: t("IAF Introduction Year", "भारतीय वायु सेना में शामिल होने का वर्ष"), value: ac.iafIntroductionYear },
                              { label: t("Indian Manufacturer", "भारतीय निर्माता"), value: t(ac.indianManufacturerEn, ac.indianManufacturerHi) },
                              { label: t("Indigenous Components", "स्वदेशी घटक"), value: t(ac.indigenousComponentsEn, ac.indigenousComponentsHi) },
                              { label: t("Important Facts", "महत्वपूर्ण तथ्य"), value: t(ac.importantFactsEn, ac.importantFactsHi) },
                            ],
                          },
                          {
                            title: t("G. General Mission-System Overview", "G. सामान्य मिशन-प्रणाली का परिचय"),
                            fields: [
                              { label: t("Educational Overview", "शैक्षिक परिचय"), value: t(ac.armamentOverviewEn, ac.armamentOverviewHi) },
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
                          {"\u2190"}{" "}
                          {isMissile
                            ? t("Back to Missiles List", "मिसाइलों की सूची पर वापस जाएँ")
                            : t("Back to Aircraft List", "विमानों की सूची पर वापस जाएँ")}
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
                              {isMissile
                                ? t("Missile Details", "मिसाइल का विवरण")
                                : t("Aircraft Details", "विमान का विवरण")}
                            </h4>

                            <div className="space-y-2 text-sm text-slate-700">
                              <p><strong>{t("Name:", "नाम:")}</strong> {t(ac.nameEn, ac.nameHi)}</p>
                              <p><strong>{t("Origin:", "मूल देश:")}</strong> {ac.origin}</p>
                              <p><strong>{t("Role:", "भूमिका:")}</strong> {t(ac.roleEn, ac.roleHi)}</p>
                              <p className="leading-relaxed"><strong>{t("Overview:", "परिचय:")}</strong> {t(ac.factEn, ac.factHi)}</p>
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
                            {t("View details →", "विवरण देखें →")}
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
                    "इस श्रेणी की जानकारी तैयार की जा रही है।"
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

{tab === "RANKS" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-semibold">
                  {t("IAF Rank", "वायु सेना रैंक")}
                </th>
                <th className="py-2 px-3 font-semibold">
                  {t("Category", "श्रेणी")}
                </th>
                <th className="py-2 px-3 font-semibold">
                  {t("Army Equivalent", "थल सेना समकक्ष")}
                </th>
                <th className="py-2 pl-3 font-semibold">
                  {t("Navy Equivalent", "नौसेना समकक्ष")}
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
                  <td className="py-2.5 px-3 text-slate-600">
                    {r.equivalentEn}
                  </td>
                  <td className="py-2.5 pl-3 text-slate-600">
                    {r.navyEquivalentEn}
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
                subtitle: "शं नो वरुणः",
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

            const operations = iafOperations
              .filter(
                (operation) =>
                  (operation.category || "AIR_FORCE") === selectedOperationCategory
              )
              .sort((a, b) => a.sortOrder - b.sortOrder);
            const selectedOperation = iafOperations.find(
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
                      const count = iafOperations.filter(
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
        <div className="space-y-4">
          {iafRoadmapItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
              <Target className="w-8 h-8 text-[#0B2545] mx-auto" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                {t(
                  "No active Career Roadmap stages available yet.",
                  "अभी कोई सक्रिय करियर मार्ग चरण उपलब्ध नहीं है।"
                )}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {iafRoadmapItems.map((step) => {
                const details = [
                  {
                    label: t("Eligibility", "पात्रता"),
                    value: step.eligibility,
                  },
                  {
                    label: t("Age Criteria", "आयु सीमा"),
                    value: step.ageCriteria,
                  },
                  {
                    label: t("Educational Qualifications", "शैक्षिक योग्यता"),
                    value: step.educationQualification,
                  },
                  {
                    label: t("Exams & Selection Process", "परीक्षा एवं चयन प्रक्रिया"),
                    value: step.selectionProcess,
                  },
                  {
                    label: t("Preparation Guidance", "तैयारी मार्गदर्शन"),
                    value: step.preparationGuidance,
                  },
                ].filter((entry) => entry.value.trim().length > 0);

                return (
                  <article
                    key={step.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
                  >
                    {step.imageUrl && (
                      <img
                        src={step.imageUrl}
                        alt={t(step.stageEn, step.stageHi)}
                        className="h-44 w-full object-cover border-b border-slate-200"
                      />
                    )}
                    <div className="p-5 space-y-3 flex-1 flex flex-col">
                      <div>
                        <h3 className="font-bold text-[#0B2545] text-base">
                          {t(step.stageEn, step.stageHi)}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                          {t(step.descEn, step.descHi)}
                        </p>
                      </div>

                      {details.length > 0 && (
                        <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
                          {details.map((entry) => (
                            <div
                              key={entry.label}
                              className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5"
                            >
                              <div className="font-bold text-[#0B2545]">
                                {entry.label}
                              </div>
                              <p className="mt-0.5 text-slate-700 leading-relaxed whitespace-pre-line">
                                {entry.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}





