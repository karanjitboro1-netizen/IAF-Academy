import assert from "node:assert/strict";
import {
  AIRCRAFT_CATEGORIES,
  AIRCRAFT_EXCLUSIVE_DB_COLUMNS,
  AIRCRAFT_FORM_SECTIONS,
  MISSILE_CATEGORY,
  MISSILE_FORM_SECTIONS,
  MISSILE_REPURPOSED_DB_COLUMNS,
  MISSILE_TO_DB_COLUMN,
  aircraftFormFromDbItem,
  buildDbFieldsFromAircraftForm,
  buildDbFieldsFromMissileForm,
  createInitialAircraftForm,
  createInitialMissileForm,
  isMissileCategory,
  isValidKnowledgeCategory,
  missileFormFromDbItem,
  syncCoreFieldsToAircraftForm,
  syncCoreFieldsToMissileForm,
  validateAircraftClientForm,
  validateAndExtractKnowledgePayload,
  validateMissileClientForm,
} from "@/lib/iaf-knowledge-form";

async function runTests() {
  let passed = 0;

  // 1. Category helpers & form heading separation
  {
    assert.equal(isMissileCategory(MISSILE_CATEGORY), true);
    for (const cat of AIRCRAFT_CATEGORIES) {
      assert.equal(isMissileCategory(cat), false);
      assert.equal(isValidKnowledgeCategory(cat), true);
    }
    assert.equal(isValidKnowledgeCategory("MISSILES"), true);
    assert.equal(isValidKnowledgeCategory("SUBMARINE"), false);
    assert.equal(AIRCRAFT_FORM_SECTIONS.length, 7);
    assert.equal(MISSILE_FORM_SECTIONS.length, 5);
    passed += 1;
  }

  // 2. Zero column collisions across all 43 Missile fields
  {
    const missileKeys = Object.keys(MISSILE_TO_DB_COLUMN);
    const mappedDbColumns = Object.values(MISSILE_TO_DB_COLUMN);
    assert.equal(missileKeys.length, 43);
    assert.equal(new Set(mappedDbColumns).size, missileKeys.length);
    passed += 1;
  }

  // 3. Missile form round-trip preservation across all 43 fields & Hindi Unicode
  {
    const missileForm = createInitialMissileForm();
    missileForm.nameEn = "Astra Mk-1";
    missileForm.nameHi = "अस्त्र मार्क-1";
    missileForm.missileCategory = "Air-to-Air Missile";
    missileForm.origin = "India";
    missileForm.developerManufacturer = "DRDO / Bharat Dynamics Limited";
    missileForm.officialName = "Astra Beyond Visual Range Air-to-Air Missile";
    missileForm.roleEn = "All-weather beyond-visual-range air-to-air missile";
    missileForm.roleHi = "सभी मौसम में काम करने वाली दृश्य सीमा से परे हवा-से-हवा मिसाइल";
    missileForm.factEn = "India's first indigenous BVRAAM.";
    missileForm.factHi = "भारत की पहली स्वदेशी BVRAAM मिसाइल।";
    missileForm.missileType = "BVRAAM";
    missileForm.missileClassification = "Tactical";
    missileForm.serviceBranchGeneral = "Indian Air Force";
    missileForm.developmentCountry = "India";
    missileForm.developmentOrganisation = "DRDO";
    missileForm.yearOfDevelopment = "2003–2019";
    missileForm.yearOfInduction = "2022";
    missileForm.currentServiceStatus = "In Active Service";
    missileForm.propulsionType = "Smokeless Solid-Propellant Rocket";
    missileForm.guidanceTechnology = "Inertial navigation with mid-course updates";
    missileForm.launchPlatformCategory = "Fighter Aircraft";
    missileForm.generalDesignOverviewEn = "Compact aerodynamic airframe design overview.";
    missileForm.generalDesignOverviewHi = "संहत वायुगतिकीय संरचना का सामान्य परिचय।";
    missileForm.developmentHistoryEn = "Developed under indigenous BVR research program.";
    missileForm.developmentHistoryHi = "स्वदेशी BVR अनुसंधान कार्यक्रम के अंतर्गत विकसित।";
    missileForm.firstTestMilestone = "First flight test milestone conducted in 2003.";
    missileForm.indianServiceHistoryEn = "Integrated onto IAF combat aircraft.";
    missileForm.indianServiceHistoryHi = "भारतीय वायु सेना के लड़ाकू विमानों में शामिल।";
    missileForm.indigenousDevelopmentEn = "Designed by DRDL and produced by BDL.";
    missileForm.indigenousDevelopmentHi = "DRDL द्वारा डिज़ाइन और BDL द्वारा निर्मित।";
    missileForm.roleInArmedForcesEn = "Provides aerial defence standoff capability.";
    missileForm.roleInArmedForcesHi = "हवाई रक्षा क्षमता प्रदान करती है।";
    missileForm.serviceBranchForce = "IAF";
    missileForm.indianManufacturerEn = "Bharat Dynamics Limited";
    missileForm.indianManufacturerHi = "भारत डायनेमिक्स लिमिटेड";
    missileForm.indigenousComponentsEn = "Seeker, propulsion, and onboard avionics.";
    missileForm.indigenousComponentsHi = "सीकर, प्रणोदन और ऑनबोर्ड एवियोनिक्स।";
    missileForm.generalEducationalOverviewEn = "Educational overview of indigenous missile engineering.";
    missileForm.generalEducationalOverviewHi = "स्वदेशी मिसाइल अभियांत्रिकी का शैक्षिक परिचय।";
    missileForm.importantFactsEn = "Key milestone in Atmanirbhar Bharat defence.";
    missileForm.importantFactsHi = "आत्मनिर्भर भारत रक्षा में महत्वपूर्ण उपलब्धि।";
    missileForm.historicalSignificanceEn = "Demonstrated indigenous BVR design maturity.";
    missileForm.historicalSignificanceHi = "स्वदेशी BVR डिज़ाइन परिपक्वता का प्रमाण।";

    assert.equal(validateMissileClientForm(missileForm), null);
    const dbFields = buildDbFieldsFromMissileForm(missileForm);
    // Aircraft-only columns stay blank on Missile creation
    for (const col of AIRCRAFT_EXCLUSIVE_DB_COLUMNS) {
      assert.equal(dbFields[col], "");
    }
    const hydrated = missileFormFromDbItem(dbFields);
    assert.deepEqual(hydrated, missileForm);
    passed += 1;
  }

  // 4. Aircraft form round-trip preservation (Tejas / Rafale compatibility)
  {
    const aircraftForm = createInitialAircraftForm();
    aircraftForm.nameEn = "HAL Tejas";
    aircraftForm.nameHi = "एचएएल तेजस";
    aircraftForm.roleEn = "Light Combat Aircraft";
    aircraftForm.roleHi = "हल्का लड़ाकू विमान";
    aircraftForm.origin = "India";
    aircraftForm.wingspan = "8.2 m";
    aircraftForm.length = "13.2 m";
    aircraftForm.maximumSpeed = "Mach 1.8";
    aircraftForm.armamentOverviewEn = "General educational overview.";
    aircraftForm.armamentOverviewHi = "सामान्य शैक्षिक परिचय।";

    assert.equal(validateAircraftClientForm(aircraftForm), null);
    const dbFields = buildDbFieldsFromAircraftForm(aircraftForm);
    assert.deepEqual(aircraftFormFromDbItem(dbFields), aircraftForm);
    passed += 1;
  }

  // 5. Separate validation & category switching cleanup
  {
    const invalidMissile = createInitialMissileForm();
    assert.match(validateMissileClientForm(invalidMissile) || "", /Missile/);

    const invalidAircraft = createInitialAircraftForm();
    assert.match(validateAircraftClientForm(invalidAircraft) || "", /Aircraft/);

    const switchedToMissile = validateAndExtractKnowledgePayload({
      body: {
        category: "MISSILES",
        nameEn: "Akash",
        nameHi: "आकाश",
        roleEn: "SAM System",
        roleHi: "सतह से हवा प्रणाली",
        wingspan: "should-be-cleared",
      },
      effectiveCategory: "MISSILES",
      mode: "update",
      previousCategory: "AIR_DEFENCE",
    });
    assert.equal(switchedToMissile.ok, true);
    if (switchedToMissile.ok) {
      assert.equal(switchedToMissile.dbFields.wingspan, "");
    }

    const switchedToAircraft = validateAndExtractKnowledgePayload({
      body: {
        category: "FIGHTER",
        nameEn: "Tejas Mk2",
        nameHi: "तेजस Mk2",
        roleEn: "Multirole Fighter",
        roleHi: "बहुउद्देशीय लड़ाकू विमान",
        wingspan: "8.5 m",
      },
      effectiveCategory: "FIGHTER",
      mode: "update",
      previousCategory: "MISSILES",
    });
    assert.equal(switchedToAircraft.ok, true);
    if (switchedToAircraft.ok) {
      for (const col of MISSILE_REPURPOSED_DB_COLUMNS) {
        assert.equal(switchedToAircraft.dbFields[col], "");
      }
      assert.equal(switchedToAircraft.dbFields.wingspan, "8.5 m");
    }

    // Core field sync only fills empty destination fields
    const srcAircraft = createInitialAircraftForm();
    srcAircraft.nameEn = "BrahMos";
    srcAircraft.origin = "India / Russia";
    const destMissile = createInitialMissileForm();
    destMissile.origin = "Preset Origin";
    const synced = syncCoreFieldsToMissileForm(srcAircraft, destMissile);
    assert.equal(synced.nameEn, "BrahMos");
    assert.equal(synced.origin, "Preset Origin");

    const back = syncCoreFieldsToAircraftForm(synced, createInitialAircraftForm());
    assert.equal(back.nameEn, "BrahMos");
    passed += 1;
  }

  // 6. Server-side validation guards (required fields, length limit, partial PATCH preservation)
  {
    const missingMissileRole = validateAndExtractKnowledgePayload({
      body: { category: "MISSILES", nameEn: "Agni", nameHi: "अग्नि", roleEn: "Ballistic" },
      effectiveCategory: "MISSILES",
      mode: "create",
    });
    assert.equal(missingMissileRole.ok, false);
    if (!missingMissileRole.ok) {
      assert.match(missingMissileRole.error, /Missile/);
    }

    const tooLong = validateAndExtractKnowledgePayload({
      body: {
        category: "MISSILES",
        nameEn: "Astra",
        nameHi: "अस्त्र",
        roleEn: "BVRAAM",
        roleHi: "मिसाइल",
        armamentOverviewEn: "x".repeat(3001),
      },
      effectiveCategory: "MISSILES",
      mode: "create",
    });
    assert.equal(tooLong.ok, false);
    if (!tooLong.ok) {
      assert.match(tooLong.error, /Missile field "armamentOverviewEn"/);
    }

    // Partial PATCH of a Missile entry should NOT wipe unrelated Missile fields not included in body
    const partialPatch = validateAndExtractKnowledgePayload({
      body: { nameEn: "Astra Mk-2" },
      effectiveCategory: "MISSILES",
      mode: "update",
      previousCategory: "MISSILES",
    });
    assert.equal(partialPatch.ok, true);
    if (partialPatch.ok) {
      assert.deepEqual(partialPatch.dbFields, { nameEn: "Astra Mk-2" });
    }
    passed += 1;
  }

  console.log(`All ${passed} IAF Knowledge Aircraft & Missile form suites passed.`);
}

void runTests().catch((err) => {
  console.error("Test failure:", err);
  process.exitCode = 1;
});
