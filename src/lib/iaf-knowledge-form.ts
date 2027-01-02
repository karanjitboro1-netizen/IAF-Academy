export const AIRCRAFT_CATEGORIES = [
  "FIGHTER",
  "TRANSPORT",
  "HELICOPTERS",
  "AIR_DEFENCE",
  "TRAINING",
  "RADAR_AWACS",
  "UAV",
] as const;

export const MISSILE_CATEGORY = "MISSILES" as const;

export const IAF_KNOWLEDGE_CATEGORIES = [
  ...AIRCRAFT_CATEGORIES,
  MISSILE_CATEGORY,
] as const;

export type IafKnowledgeCategory = (typeof IAF_KNOWLEDGE_CATEGORIES)[number];

export const IAF_KNOWLEDGE_CATEGORY_OPTIONS: ReadonlyArray<{
  value: IafKnowledgeCategory;
  label: string;
}> = [
  { value: "FIGHTER", label: "Fighter Aircraft" },
  { value: "TRANSPORT", label: "Transport Aircraft" },
  { value: "HELICOPTERS", label: "Helicopters" },
  { value: "AIR_DEFENCE", label: "Air Defence" },
  { value: "TRAINING", label: "Training Aircraft" },
  { value: "RADAR_AWACS", label: "Radar & AWACS" },
  { value: "UAV", label: "UAV" },
  { value: "MISSILES", label: "Missiles" },
];

export function isMissileCategory(category: string | null | undefined): boolean {
  return category === MISSILE_CATEGORY;
}

export function isValidKnowledgeCategory(
  category: unknown
): category is IafKnowledgeCategory {
  return (
    typeof category === "string" &&
    (IAF_KNOWLEDGE_CATEGORIES as readonly string[]).includes(category)
  );
}

export interface IafKnowledgeDbFields {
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
}

export type AircraftFormState = IafKnowledgeDbFields;

export interface MissileFormState {
  // Basic Information
  nameEn: string;
  nameHi: string;
  missileCategory: string;
  origin: string;
  developerManufacturer: string;
  officialName: string;
  roleEn: string;
  roleHi: string;
  factEn: string;
  factHi: string;

  // A. Classification & General Information
  missileType: string;
  missileClassification: string;
  serviceBranchGeneral: string;
  developmentCountry: string;
  developmentOrganisation: string;
  yearOfDevelopment: string;
  yearOfInduction: string;
  currentServiceStatus: string;

  // B. General Technical Information
  propulsionType: string;
  guidanceTechnology: string;
  launchPlatformCategory: string;
  generalDesignOverviewEn: string;
  generalDesignOverviewHi: string;

  // C. Development & History
  developmentHistoryEn: string;
  developmentHistoryHi: string;
  firstTestMilestone: string;
  indianServiceHistoryEn: string;
  indianServiceHistoryHi: string;
  indigenousDevelopmentEn: string;
  indigenousDevelopmentHi: string;

  // D. Indian Armed Forces Information
  roleInArmedForcesEn: string;
  roleInArmedForcesHi: string;
  serviceBranchForce: string;
  indianManufacturerEn: string;
  indianManufacturerHi: string;
  indigenousComponentsEn: string;
  indigenousComponentsHi: string;

  // E. Educational Information
  generalEducationalOverviewEn: string;
  generalEducationalOverviewHi: string;
  importantFactsEn: string;
  importantFactsHi: string;
  historicalSignificanceEn: string;
  historicalSignificanceHi: string;
}

export const EMPTY_DB_TEXT_FIELDS: IafKnowledgeDbFields = {
  nameEn: "",
  nameHi: "",
  roleEn: "",
  roleHi: "",
  origin: "",
  factEn: "",
  factHi: "",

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
};

export function createInitialAircraftForm(): AircraftFormState {
  return { ...EMPTY_DB_TEXT_FIELDS };
}

export function createInitialMissileForm(): MissileFormState {
  return {
    nameEn: "",
    nameHi: "",
    missileCategory: "",
    origin: "",
    developerManufacturer: "",
    officialName: "",
    roleEn: "",
    roleHi: "",
    factEn: "",
    factHi: "",

    missileType: "",
    missileClassification: "",
    serviceBranchGeneral: "",
    developmentCountry: "",
    developmentOrganisation: "",
    yearOfDevelopment: "",
    yearOfInduction: "",
    currentServiceStatus: "",

    propulsionType: "",
    guidanceTechnology: "",
    launchPlatformCategory: "",
    generalDesignOverviewEn: "",
    generalDesignOverviewHi: "",

    developmentHistoryEn: "",
    developmentHistoryHi: "",
    firstTestMilestone: "",
    indianServiceHistoryEn: "",
    indianServiceHistoryHi: "",
    indigenousDevelopmentEn: "",
    indigenousDevelopmentHi: "",

    roleInArmedForcesEn: "",
    roleInArmedForcesHi: "",
    serviceBranchForce: "",
    indianManufacturerEn: "",
    indianManufacturerHi: "",
    indigenousComponentsEn: "",
    indigenousComponentsHi: "",

    generalEducationalOverviewEn: "",
    generalEducationalOverviewHi: "",
    importantFactsEn: "",
    importantFactsHi: "",
    historicalSignificanceEn: "",
    historicalSignificanceHi: "",
  };
}

/**
 * Explicit 1-to-1 non-overlapping mapping between Missile form fields and
 * existing `IafKnowledgeItem` text columns (keeps DB schema zero-downtime compatible
 * while maintaining completely separate Missile field semantics and UI).
 */
export const MISSILE_TO_DB_COLUMN = {
  nameEn: "nameEn",
  nameHi: "nameHi",
  missileCategory: "aircraftGeneration",
  origin: "origin",
  developerManufacturer: "manufacturerEn",
  officialName: "officialNameEn",
  roleEn: "roleEn",
  roleHi: "roleHi",
  factEn: "factEn",
  factHi: "factHi",

  missileType: "radarNameType",
  missileClassification: "natoReportingName",
  serviceBranchGeneral: "crewCapacity",
  developmentCountry: "developmentCountry",
  developmentOrganisation: "engineManufacturer",
  yearOfDevelopment: "firstFlight",
  yearOfInduction: "iafInduction",
  currentServiceStatus: "serviceCeiling",

  propulsionType: "engineName",
  guidanceTechnology: "navigationSystem",
  launchPlatformCategory: "flightControlSystem",
  generalDesignOverviewEn: "specialTechnologiesEn",
  generalDesignOverviewHi: "specialTechnologiesHi",

  developmentHistoryEn: "developmentHistoryEn",
  developmentHistoryHi: "developmentHistoryHi",
  firstTestMilestone: "firstFlightDetailsEn",
  indianServiceHistoryEn: "indianServiceHistoryEn",
  indianServiceHistoryHi: "indianServiceHistoryHi",
  indigenousDevelopmentEn: "manufacturingInIndiaEn",
  indigenousDevelopmentHi: "manufacturingInIndiaHi",

  roleInArmedForcesEn: "iafRoleEn",
  roleInArmedForcesHi: "iafRoleHi",
  serviceBranchForce: "iafIntroductionYear",
  indianManufacturerEn: "indianManufacturerEn",
  indianManufacturerHi: "indianManufacturerHi",
  indigenousComponentsEn: "indigenousComponentsEn",
  indigenousComponentsHi: "indigenousComponentsHi",

  generalEducationalOverviewEn: "armamentOverviewEn",
  generalEducationalOverviewHi: "armamentOverviewHi",
  importantFactsEn: "importantFactsEn",
  importantFactsHi: "importantFactsHi",
  historicalSignificanceEn: "cockpitTechnology",
  historicalSignificanceHi: "officialNameHi",
} as const satisfies Record<keyof MissileFormState, keyof IafKnowledgeDbFields>;

export const AIRCRAFT_EXCLUSIVE_DB_COLUMNS: ReadonlyArray<
  keyof IafKnowledgeDbFields
> = [
  "manufacturerHi",
  "length",
  "wingspan",
  "height",
  "emptyWeight",
  "maximumTakeoffWeight",
  "numberOfEngines",
  "maximumSpeed",
  "range",
  "firstFlightDetailsHi",
];

export const MISSILE_REPURPOSED_DB_COLUMNS: ReadonlyArray<
  keyof IafKnowledgeDbFields
> = [
  "officialNameHi",
  "aircraftGeneration",
  "natoReportingName",
  "crewCapacity",
  "serviceCeiling",
  "radarNameType",
  "cockpitTechnology",
  "flightControlSystem",
  "iafIntroductionYear",
];

export function aircraftFormFromDbItem(
  item: Partial<IafKnowledgeDbFields>
): AircraftFormState {
  return {
    nameEn: item.nameEn || "",
    nameHi: item.nameHi || "",
    roleEn: item.roleEn || "",
    roleHi: item.roleHi || "",
    origin: item.origin || "",
    factEn: item.factEn || "",
    factHi: item.factHi || "",

    officialNameEn: item.officialNameEn || "",
    officialNameHi: item.officialNameHi || "",
    manufacturerEn: item.manufacturerEn || "",
    manufacturerHi: item.manufacturerHi || "",
    firstFlight: item.firstFlight || "",
    iafInduction: item.iafInduction || "",
    aircraftGeneration: item.aircraftGeneration || "",
    natoReportingName: item.natoReportingName || "",

    length: item.length || "",
    wingspan: item.wingspan || "",
    height: item.height || "",
    emptyWeight: item.emptyWeight || "",
    maximumTakeoffWeight: item.maximumTakeoffWeight || "",
    crewCapacity: item.crewCapacity || "",

    engineName: item.engineName || "",
    engineManufacturer: item.engineManufacturer || "",
    numberOfEngines: item.numberOfEngines || "",
    maximumSpeed: item.maximumSpeed || "",
    range: item.range || "",
    serviceCeiling: item.serviceCeiling || "",

    radarNameType: item.radarNameType || "",
    navigationSystem: item.navigationSystem || "",
    cockpitTechnology: item.cockpitTechnology || "",
    flightControlSystem: item.flightControlSystem || "",
    specialTechnologiesEn: item.specialTechnologiesEn || "",
    specialTechnologiesHi: item.specialTechnologiesHi || "",

    developmentHistoryEn: item.developmentHistoryEn || "",
    developmentHistoryHi: item.developmentHistoryHi || "",
    firstFlightDetailsEn: item.firstFlightDetailsEn || "",
    firstFlightDetailsHi: item.firstFlightDetailsHi || "",
    developmentCountry: item.developmentCountry || "",
    indianServiceHistoryEn: item.indianServiceHistoryEn || "",
    indianServiceHistoryHi: item.indianServiceHistoryHi || "",
    manufacturingInIndiaEn: item.manufacturingInIndiaEn || "",
    manufacturingInIndiaHi: item.manufacturingInIndiaHi || "",

    iafRoleEn: item.iafRoleEn || "",
    iafRoleHi: item.iafRoleHi || "",
    iafIntroductionYear: item.iafIntroductionYear || "",
    indianManufacturerEn: item.indianManufacturerEn || "",
    indianManufacturerHi: item.indianManufacturerHi || "",
    indigenousComponentsEn: item.indigenousComponentsEn || "",
    indigenousComponentsHi: item.indigenousComponentsHi || "",
    importantFactsEn: item.importantFactsEn || "",
    importantFactsHi: item.importantFactsHi || "",

    armamentOverviewEn: item.armamentOverviewEn || "",
    armamentOverviewHi: item.armamentOverviewHi || "",
  };
}

export function missileFormFromDbItem(
  item: Partial<IafKnowledgeDbFields>
): MissileFormState {
  return {
    nameEn: item[MISSILE_TO_DB_COLUMN.nameEn] || "",
    nameHi: item[MISSILE_TO_DB_COLUMN.nameHi] || "",
    missileCategory: item[MISSILE_TO_DB_COLUMN.missileCategory] || "",
    origin: item[MISSILE_TO_DB_COLUMN.origin] || "",
    developerManufacturer:
      item[MISSILE_TO_DB_COLUMN.developerManufacturer] || "",
    officialName: item[MISSILE_TO_DB_COLUMN.officialName] || "",
    roleEn: item[MISSILE_TO_DB_COLUMN.roleEn] || "",
    roleHi: item[MISSILE_TO_DB_COLUMN.roleHi] || "",
    factEn: item[MISSILE_TO_DB_COLUMN.factEn] || "",
    factHi: item[MISSILE_TO_DB_COLUMN.factHi] || "",

    missileType: item[MISSILE_TO_DB_COLUMN.missileType] || "",
    missileClassification:
      item[MISSILE_TO_DB_COLUMN.missileClassification] || "",
    serviceBranchGeneral:
      item[MISSILE_TO_DB_COLUMN.serviceBranchGeneral] || "",
    developmentCountry: item[MISSILE_TO_DB_COLUMN.developmentCountry] || "",
    developmentOrganisation:
      item[MISSILE_TO_DB_COLUMN.developmentOrganisation] || "",
    yearOfDevelopment: item[MISSILE_TO_DB_COLUMN.yearOfDevelopment] || "",
    yearOfInduction: item[MISSILE_TO_DB_COLUMN.yearOfInduction] || "",
    currentServiceStatus:
      item[MISSILE_TO_DB_COLUMN.currentServiceStatus] || "",

    propulsionType: item[MISSILE_TO_DB_COLUMN.propulsionType] || "",
    guidanceTechnology: item[MISSILE_TO_DB_COLUMN.guidanceTechnology] || "",
    launchPlatformCategory:
      item[MISSILE_TO_DB_COLUMN.launchPlatformCategory] || "",
    generalDesignOverviewEn:
      item[MISSILE_TO_DB_COLUMN.generalDesignOverviewEn] || "",
    generalDesignOverviewHi:
      item[MISSILE_TO_DB_COLUMN.generalDesignOverviewHi] || "",

    developmentHistoryEn:
      item[MISSILE_TO_DB_COLUMN.developmentHistoryEn] || "",
    developmentHistoryHi:
      item[MISSILE_TO_DB_COLUMN.developmentHistoryHi] || "",
    firstTestMilestone: item[MISSILE_TO_DB_COLUMN.firstTestMilestone] || "",
    indianServiceHistoryEn:
      item[MISSILE_TO_DB_COLUMN.indianServiceHistoryEn] || "",
    indianServiceHistoryHi:
      item[MISSILE_TO_DB_COLUMN.indianServiceHistoryHi] || "",
    indigenousDevelopmentEn:
      item[MISSILE_TO_DB_COLUMN.indigenousDevelopmentEn] || "",
    indigenousDevelopmentHi:
      item[MISSILE_TO_DB_COLUMN.indigenousDevelopmentHi] || "",

    roleInArmedForcesEn:
      item[MISSILE_TO_DB_COLUMN.roleInArmedForcesEn] || "",
    roleInArmedForcesHi:
      item[MISSILE_TO_DB_COLUMN.roleInArmedForcesHi] || "",
    serviceBranchForce: item[MISSILE_TO_DB_COLUMN.serviceBranchForce] || "",
    indianManufacturerEn:
      item[MISSILE_TO_DB_COLUMN.indianManufacturerEn] || "",
    indianManufacturerHi:
      item[MISSILE_TO_DB_COLUMN.indianManufacturerHi] || "",
    indigenousComponentsEn:
      item[MISSILE_TO_DB_COLUMN.indigenousComponentsEn] || "",
    indigenousComponentsHi:
      item[MISSILE_TO_DB_COLUMN.indigenousComponentsHi] || "",

    generalEducationalOverviewEn:
      item[MISSILE_TO_DB_COLUMN.generalEducationalOverviewEn] || "",
    generalEducationalOverviewHi:
      item[MISSILE_TO_DB_COLUMN.generalEducationalOverviewHi] || "",
    importantFactsEn: item[MISSILE_TO_DB_COLUMN.importantFactsEn] || "",
    importantFactsHi: item[MISSILE_TO_DB_COLUMN.importantFactsHi] || "",
    historicalSignificanceEn:
      item[MISSILE_TO_DB_COLUMN.historicalSignificanceEn] || "",
    historicalSignificanceHi:
      item[MISSILE_TO_DB_COLUMN.historicalSignificanceHi] || "",
  };
}

export function buildDbFieldsFromAircraftForm(
  form: AircraftFormState
): IafKnowledgeDbFields {
  const result = { ...EMPTY_DB_TEXT_FIELDS };
  (Object.keys(EMPTY_DB_TEXT_FIELDS) as Array<keyof IafKnowledgeDbFields>).forEach(
    (key) => {
      result[key] = (form[key] ?? "").trim();
    }
  );
  return result;
}

export function buildDbFieldsFromMissileForm(
  form: MissileFormState
): IafKnowledgeDbFields {
  const result = { ...EMPTY_DB_TEXT_FIELDS };
  (
    Object.entries(MISSILE_TO_DB_COLUMN) as Array<
      [keyof MissileFormState, keyof IafKnowledgeDbFields]
    >
  ).forEach(([missileKey, dbKey]) => {
    result[dbKey] = (form[missileKey] ?? "").trim();
  });
  return result;
}

export function validateAircraftClientForm(form: AircraftFormState): string | null {
  if (!form.nameEn.trim() || !form.nameHi.trim()) {
    return "Aircraft English and Hindi names are required.";
  }
  if (!form.roleEn.trim() || !form.roleHi.trim()) {
    return "Aircraft English and Hindi role descriptions are required.";
  }
  return null;
}

export function validateMissileClientForm(form: MissileFormState): string | null {
  if (!form.nameEn.trim() || !form.nameHi.trim()) {
    return "Missile English and Hindi names are required.";
  }
  if (!form.roleEn.trim() || !form.roleHi.trim()) {
    return "Missile English and Hindi role descriptions are required.";
  }
  return null;
}

export function syncCoreFieldsToMissileForm(
  source: AircraftFormState,
  target: MissileFormState
): MissileFormState {
  return {
    ...target,
    nameEn: target.nameEn || source.nameEn,
    nameHi: target.nameHi || source.nameHi,
    origin: target.origin || source.origin,
    roleEn: target.roleEn || source.roleEn,
    roleHi: target.roleHi || source.roleHi,
    factEn: target.factEn || source.factEn,
    factHi: target.factHi || source.factHi,
  };
}

export function syncCoreFieldsToAircraftForm(
  source: MissileFormState,
  target: AircraftFormState
): AircraftFormState {
  return {
    ...target,
    nameEn: target.nameEn || source.nameEn,
    nameHi: target.nameHi || source.nameHi,
    origin: target.origin || source.origin,
    roleEn: target.roleEn || source.roleEn,
    roleHi: target.roleHi || source.roleHi,
    factEn: target.factEn || source.factEn,
    factHi: target.factHi || source.factHi,
  };
}

export const AIRCRAFT_FORM_SECTIONS: ReadonlyArray<{
  title: string;
  fields: ReadonlyArray<{
    key: keyof AircraftFormState;
    label: string;
    multiline?: boolean;
  }>;
}> = [
  {
    title: "A. Basic Information",
    fields: [
      { key: "officialNameEn", label: "Full Official Name (English)" },
      { key: "officialNameHi", label: "पूरा आधिकारिक नाम (Hindi)" },
      { key: "manufacturerEn", label: "Manufacturer (English)" },
      { key: "manufacturerHi", label: "निर्माता (Hindi)" },
      { key: "firstFlight", label: "First Flight" },
      { key: "iafInduction", label: "Induction into IAF" },
      { key: "aircraftGeneration", label: "Aircraft Generation" },
      { key: "natoReportingName", label: "NATO Reporting Name (if applicable)" },
    ],
  },
  {
    title: "B. Technical Specifications",
    fields: [
      { key: "length", label: "Length" },
      { key: "wingspan", label: "Wingspan" },
      { key: "height", label: "Height" },
      { key: "emptyWeight", label: "Empty Weight" },
      { key: "maximumTakeoffWeight", label: "Maximum Take-off Weight" },
      { key: "crewCapacity", label: "Crew Capacity" },
    ],
  },
  {
    title: "C. Engine & Performance",
    fields: [
      { key: "engineName", label: "Engine Name" },
      { key: "engineManufacturer", label: "Engine Manufacturer" },
      { key: "numberOfEngines", label: "Number of Engines" },
      { key: "maximumSpeed", label: "Maximum Speed" },
      { key: "range", label: "Range" },
      { key: "serviceCeiling", label: "Service Ceiling" },
    ],
  },
  {
    title: "D. Avionics & Technology",
    fields: [
      { key: "radarNameType", label: "Radar Name / Type" },
      { key: "navigationSystem", label: "Navigation System" },
      { key: "cockpitTechnology", label: "Cockpit Technology" },
      { key: "flightControlSystem", label: "Flight Control System" },
      {
        key: "specialTechnologiesEn",
        label: "Special Technologies (English)",
        multiline: true,
      },
      {
        key: "specialTechnologiesHi",
        label: "विशेष तकनीक (Hindi)",
        multiline: true,
      },
    ],
  },
  {
    title: "E. History & Development",
    fields: [
      {
        key: "developmentHistoryEn",
        label: "Development History (English)",
        multiline: true,
      },
      {
        key: "developmentHistoryHi",
        label: "विकास का इतिहास (Hindi)",
        multiline: true,
      },
      {
        key: "firstFlightDetailsEn",
        label: "First Flight Details (English)",
        multiline: true,
      },
      {
        key: "firstFlightDetailsHi",
        label: "पहली उड़ान का विवरण (Hindi)",
        multiline: true,
      },
      { key: "developmentCountry", label: "Development Country" },
      {
        key: "indianServiceHistoryEn",
        label: "Indian Service History (English)",
        multiline: true,
      },
      {
        key: "indianServiceHistoryHi",
        label: "भारतीय सेवा का इतिहास (Hindi)",
        multiline: true,
      },
      {
        key: "manufacturingInIndiaEn",
        label: "Manufacturing in India (English)",
        multiline: true,
      },
      {
        key: "manufacturingInIndiaHi",
        label: "भारत में निर्माण (Hindi)",
        multiline: true,
      },
    ],
  },
  {
    title: "F. Indian Air Force Information",
    fields: [
      { key: "iafRoleEn", label: "Role in IAF (English)", multiline: true },
      { key: "iafRoleHi", label: "IAF में भूमिका (Hindi)", multiline: true },
      { key: "iafIntroductionYear", label: "IAF Introduction Year" },
      { key: "indianManufacturerEn", label: "Indian Manufacturer (English)" },
      { key: "indianManufacturerHi", label: "भारतीय निर्माता (Hindi)" },
      {
        key: "indigenousComponentsEn",
        label: "Indigenous Components (English)",
        multiline: true,
      },
      {
        key: "indigenousComponentsHi",
        label: "स्वदेशी घटक (Hindi)",
        multiline: true,
      },
      {
        key: "importantFactsEn",
        label: "Important Facts (English)",
        multiline: true,
      },
      {
        key: "importantFactsHi",
        label: "महत्वपूर्ण तथ्य (Hindi)",
        multiline: true,
      },
    ],
  },
  {
    title: "G. Armament & Weapons Systems — General Overview",
    fields: [
      {
        key: "armamentOverviewEn",
        label: "General Educational Overview (English)",
        multiline: true,
      },
      {
        key: "armamentOverviewHi",
        label: "सामान्य शैक्षिक परिचय (Hindi)",
        multiline: true,
      },
    ],
  },
];

export const MISSILE_FORM_SECTIONS: ReadonlyArray<{
  title: string;
  educationalNote?: boolean;
  fields: ReadonlyArray<{
    key: keyof MissileFormState;
    label: string;
    multiline?: boolean;
    placeholder?: string;
    options?: ReadonlyArray<string>;
  }>;
}> = [
  {
    title: "A. Classification & General Information",
    fields: [
      {
        key: "missileType",
        label: "Missile Type",
        placeholder: "e.g. Beyond Visual Range Air-to-Air / Cruise Missile",
      },
      {
        key: "missileClassification",
        label: "Missile Classification",
        placeholder: "e.g. Tactical / Stand-off Defence System",
      },
      {
        key: "serviceBranchGeneral",
        label: "Service Branch",
        placeholder: "e.g. Indian Air Force",
      },
      {
        key: "developmentCountry",
        label: "Development Country",
        placeholder: "e.g. India",
      },
      {
        key: "developmentOrganisation",
        label: "Development Organisation",
        placeholder: "e.g. DRDO",
      },
      { key: "yearOfDevelopment", label: "Year of Development" },
      { key: "yearOfInduction", label: "Year of Induction" },
      {
        key: "currentServiceStatus",
        label: "Current Service Status",
        placeholder: "e.g. In Active Service",
      },
    ],
  },
  {
    title: "B. General Technical Information",
    educationalNote: true,
    fields: [
      {
        key: "propulsionType",
        label: "Propulsion Type (General Category)",
        placeholder: "e.g. Solid-propellant rocket / Air-breathing ramjet",
      },
      {
        key: "guidanceTechnology",
        label: "Guidance Technology (High-Level Overview)",
        placeholder: "e.g. Inertial navigation with terminal radar guidance",
      },
      {
        key: "launchPlatformCategory",
        label: "Launch Platform Category",
        placeholder: "e.g. Fighter aircraft, mobile launcher, naval platform",
      },
      {
        key: "generalDesignOverviewEn",
        label: "General Design Overview (English)",
        multiline: true,
      },
      {
        key: "generalDesignOverviewHi",
        label: "सामान्य डिजाइन परिचय (Hindi)",
        multiline: true,
      },
    ],
  },
  {
    title: "C. Development & History",
    fields: [
      {
        key: "developmentHistoryEn",
        label: "Development History (English)",
        multiline: true,
      },
      {
        key: "developmentHistoryHi",
        label: "विकास का इतिहास (Hindi)",
        multiline: true,
      },
      {
        key: "firstTestMilestone",
        label: "First Test / Development Milestone (Public Historical Information)",
        multiline: true,
      },
      {
        key: "indianServiceHistoryEn",
        label: "Indian Service History (English)",
        multiline: true,
      },
      {
        key: "indianServiceHistoryHi",
        label: "भारतीय सेवा का इतिहास (Hindi)",
        multiline: true,
      },
      {
        key: "indigenousDevelopmentEn",
        label: "Indigenous Development (English)",
        multiline: true,
      },
      {
        key: "indigenousDevelopmentHi",
        label: "स्वदेशी विकास (Hindi)",
        multiline: true,
      },
    ],
  },
  {
    title: "D. Indian Armed Forces Information",
    fields: [
      {
        key: "roleInArmedForcesEn",
        label: "Role in Indian Armed Forces (English)",
        multiline: true,
      },
      {
        key: "roleInArmedForcesHi",
        label: "भारतीय सशस्त्र बलों में भूमिका (Hindi)",
        multiline: true,
      },
      {
        key: "serviceBranchForce",
        label: "Service Branch (IAF / Army / Navy / Joint)",
        options: ["IAF", "Army", "Navy", "Joint"],
      },
      {
        key: "indianManufacturerEn",
        label: "Indian Manufacturer (English)",
      },
      {
        key: "indianManufacturerHi",
        label: "भारतीय निर्माता (Hindi)",
      },
      {
        key: "indigenousComponentsEn",
        label: "Indigenous Components (English)",
        multiline: true,
      },
      {
        key: "indigenousComponentsHi",
        label: "स्वदेशी घटक (Hindi)",
        multiline: true,
      },
    ],
  },
  {
    title: "E. Educational Information",
    educationalNote: true,
    fields: [
      {
        key: "generalEducationalOverviewEn",
        label: "General Educational Overview (English)",
        multiline: true,
      },
      {
        key: "generalEducationalOverviewHi",
        label: "सामान्य शैक्षिक परिचय (Hindi)",
        multiline: true,
      },
      {
        key: "importantFactsEn",
        label: "Important Facts (English)",
        multiline: true,
      },
      {
        key: "importantFactsHi",
        label: "महत्वपूर्ण तथ्य (Hindi)",
        multiline: true,
      },
      {
        key: "historicalSignificanceEn",
        label: "Historical Significance (English)",
        multiline: true,
      },
      {
        key: "historicalSignificanceHi",
        label: "ऐतिहासिक महत्व (Hindi)",
        multiline: true,
      },
    ],
  },
];

const DB_TEXT_FIELD_KEYS = Object.keys(EMPTY_DB_TEXT_FIELDS) as ReadonlyArray<
  keyof IafKnowledgeDbFields
>;

const MISSILE_DB_FIELD_KEYS = Object.values(
  MISSILE_TO_DB_COLUMN
) as ReadonlyArray<keyof IafKnowledgeDbFields>;

const AIRCRAFT_ALLOWED_SET = new Set<string>(DB_TEXT_FIELD_KEYS);
const MISSILE_ALLOWED_SET = new Set<string>(MISSILE_DB_FIELD_KEYS);

export function validateAndExtractKnowledgePayload(params: {
  body: Record<string, unknown>;
  effectiveCategory: IafKnowledgeCategory;
  mode: "create" | "update";
  previousCategory?: string;
}):
  | {
      ok: true;
      category: IafKnowledgeCategory;
      dbFields: Partial<IafKnowledgeDbFields>;
    }
  | { ok: false; error: string } {
  const { body, effectiveCategory, mode, previousCategory } = params;
  const missileMode = isMissileCategory(effectiveCategory);
  const label = missileMode ? "Missile" : "Aircraft";

  if (mode === "create") {
    for (const reqKey of ["nameEn", "nameHi", "roleEn", "roleHi"] as const) {
      const v = body[reqKey];
      if (typeof v !== "string" || !v.trim()) {
        return {
          ok: false,
          error: `${label} English and Hindi names and roles are required.`,
        };
      }
    }
  } else {
    for (const reqKey of ["nameEn", "nameHi", "roleEn", "roleHi"] as const) {
      if (
        body[reqKey] !== undefined &&
        (typeof body[reqKey] !== "string" || !(body[reqKey] as string).trim())
      ) {
        return {
          ok: false,
          error: `${label} ${reqKey} cannot be empty.`,
        };
      }
    }
  }

  const allowedKeys = missileMode
    ? MISSILE_DB_FIELD_KEYS
    : DB_TEXT_FIELD_KEYS;
  const allowedSet = missileMode ? MISSILE_ALLOWED_SET : AIRCRAFT_ALLOWED_SET;

  // Validate only fields relevant to the target entry type
  for (const key of allowedKeys) {
    if (body[key] !== undefined) {
      if (typeof body[key] !== "string" || (body[key] as string).length > 3000) {
        return {
          ok: false,
          error: `${label} field "${key}" exceeds maximum length or is invalid.`,
        };
      }
    }
  }

  // On create, populate full DB fields cleanly (unused aircraft-only columns stay "")
  if (mode === "create") {
    const dbFields: IafKnowledgeDbFields = { ...EMPTY_DB_TEXT_FIELDS };
    for (const key of allowedKeys) {
      const raw = body[key];
      dbFields[key] = typeof raw === "string" ? raw.trim() : "";
    }
    return {
      ok: true,
      category: effectiveCategory,
      dbFields,
    };
  }

  // On update, apply provided fields for this entry type
  const dbFields: Partial<IafKnowledgeDbFields> = {};
  const switchedBetweenTypes =
    typeof previousCategory === "string" &&
    isMissileCategory(previousCategory) !== missileMode;

  if (switchedBetweenTypes) {
    // Reset columns belonging only to the previous type so stale data never leaks
    const columnsToReset = missileMode
      ? AIRCRAFT_EXCLUSIVE_DB_COLUMNS
      : MISSILE_REPURPOSED_DB_COLUMNS;
    for (const col of columnsToReset) {
      dbFields[col] = "";
    }
  }

  for (const key of DB_TEXT_FIELD_KEYS) {
    if (!allowedSet.has(key)) continue;
    if (typeof body[key] === "string") {
      dbFields[key] = (body[key] as string).trim();
    }
  }

  return {
    ok: true,
    category: effectiveCategory,
    dbFields,
  };
}
