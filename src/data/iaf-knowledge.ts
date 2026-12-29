export interface IafCommand {
  nameEn: string;
  nameHi: string;
  hqEn: string;
  hqHi: string;
  typeEn: string;
  typeHi: string;
}

export interface IafAircraft {
  name: string;
  category: "FIGHTER" | "TRANSPORT" | "HELICOPTERS" | "AIR_DEFENCE" | "TRAINING" | "RADAR_AWACS" | "UAV" | "MISSILES";
  roleEn: string;
  roleHi: string;
  origin: string;
  factEn: string;
  factHi: string;
}

export interface IafRank {
  rankEn: string;
  rankHi: string;
  category: "Officer" | "Airman";
  equivalentEn: string;
  navyEquivalentEn: string;
}

export interface IafMilestone {
  year: string;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
}

export const IAF_OVERVIEW = {
  founded: "8 October 1932",
  mottoSanskrit: "नभः स्पृशं दीप्तम्",
  mottoEnglish: "Touch the Sky with Glory (taken from Bhagavad Gita, Chapter 11, Verse 24)",
  mottoHi: "नभः स्पृशं दीप्तम् — गौरव के साथ आकाश को स्पर्श करना (श्रीमद्भगवद्गीता, अध्याय 11, श्लोक 24 से लिया गया)",
  airForceDay: {
    en: "8 October is celebrated every year as Indian Air Force Day.",
    hi: "प्रत्येक वर्ष 8 अक्टूबर को भारतीय वायु सेना दिवस मनाया जाता है।",
  },
  firstChief: {
    en: "Air Marshal Subroto Mukerjee was the first Indian Chief of the Air Staff (1954).",
    hi: "एयर मार्शल सुब्रतो मुखर्जी पहले भारतीय वायु सेना प्रमुख थे (1954)।",
  },
  marshalOfIaf: {
    en: "Marshal of the Air Force Arjan Singh (DFC) is the only 5-star rank officer in IAF history.",
    hi: "मार्शल ऑफ द एयर फोर्स अर्जन सिंह (DFC) भारतीय वायु सेना के इतिहास में एकमात्र 5-स्टार रैंक अधिकारी हैं।",
  },
};

export const IAF_COMMANDS: IafCommand[] = [
  {
    nameEn: "Western Air Command (WAC)",
    nameHi: "पश्चिमी वायु कमान (WAC)",
    hqEn: "New Delhi",
    hqHi: "नई दिल्ली",
    typeEn: "Operational Command",
    typeHi: "ऑपरेशनल कमान",
  },
  {
    nameEn: "South Western Air Command (SWAC)",
    nameHi: "दक्षिण-पश्चिमी वायु कमान (SWAC)",
    hqEn: "Gandhinagar, Gujarat",
    hqHi: "गांधीनगर, गुजरात",
    typeEn: "Operational Command",
    typeHi: "ऑपरेशनल कमान",
  },
  {
    nameEn: "Central Air Command (CAC)",
    nameHi: "मध्य वायु कमान (CAC)",
    hqEn: "Prayagraj, Uttar Pradesh",
    hqHi: "प्रयागराज, उत्तर प्रदेश",
    typeEn: "Operational Command",
    typeHi: "ऑपरेशनल कमान",
  },
  {
    nameEn: "Eastern Air Command (EAC)",
    nameHi: "पूर्वी वायु कमान (EAC)",
    hqEn: "Shillong, Meghalaya",
    hqHi: "शिलॉन्ग, मेघालय",
    typeEn: "Operational Command",
    typeHi: "ऑपरेशनल कमान",
  },
  {
    nameEn: "Southern Air Command (SAC)",
    nameHi: "दक्षिणी वायु कमान (SAC)",
    hqEn: "Thiruvananthapuram, Kerala",
    hqHi: "तिरुवनंतपुरम, केरल",
    typeEn: "Operational Command",
    typeHi: "ऑपरेशनल कमान",
  },
  {
    nameEn: "Training Command (TC)",
    nameHi: "प्रशिक्षण कमान (TC)",
    hqEn: "Bengaluru, Karnataka",
    hqHi: "बेंगलुरु, कर्नाटक",
    typeEn: "Functional Command",
    typeHi: "कार्यात्मक कमान",
  },
  {
    nameEn: "Maintenance Command (MC)",
    nameHi: "अनुरक्षण कमान (MC)",
    hqEn: "Nagpur, Maharashtra",
    hqHi: "नागपुर, महाराष्ट्र",
    typeEn: "Functional Command",
    typeHi: "कार्यात्मक कमान",
  },
];

export const IAF_FLEET: IafAircraft[] = ([
  {
    name: "HAL Tejas LCA",
    category: "FIGHTER",
    roleEn: "Indigenous Light Combat Aircraft",
    roleHi: "स्वदेशी हल्का लड़ाकू विमान",
    origin: "India (HAL)",
    factEn: "India's supersonic single-engine multirole fighter developed by ADA and HAL.",
    factHi: "ADA और HAL द्वारा विकसित भारत का स्वदेशी सुपरसोनिक मल्टीरोल लड़ाकू विमान।",
  },
  {
    name: "Dassault Rafale",
    category: "FIGHTER",
    roleEn: "Twin-Engine Multirole Fighter",
    roleHi: "ट्विन-इंजन मल्टीरोल फाइटर",
    origin: "France",
    factEn: "4.5-generation omnirole combat jet based at Ambala and Hasimara.",
    factHi: "अंबाला और हासीमारा में तैनात 4.5-पीढ़ी का अत्याधुनिक लड़ाकू विमान।",
  },
  {
    name: "Sukhoi Su-30MKI",
    category: "FIGHTER",
    roleEn: "Air Superiority Multirole Fighter",
    roleHi: "एयर सुपीरियरिटी लड़ाकू विमान",
    origin: "Russia / India (HAL)",
    factEn: "Backbone of IAF combat fleet capable of carrying BrahMos air-launched missiles.",
    factHi: "IAF बेड़े की रीढ़, जो ब्रह्मोस मिसाइल ले जाने में सक्षम है।",
  },
  {
    name: "HAL Prachand (LCH)",
    category: "HELICOPTERS",
    roleEn: "Light Combat Helicopter",
    roleHi: "हल्का लड़ाकू हेलीकॉप्टर",
    origin: "India (HAL)",
    factEn: "World's only attack helicopter capable of operating at Siachen-level high altitudes.",
    factHi: "सियाचिन जैसी अत्यधिक ऊँचाई पर उड़ान भरने में सक्षम दुनिया का अनोखा हमलावर हेलीकॉप्टर।",
  },
  {
    name: "C-17 Globemaster III",
    category: "TRANSPORT",
    roleEn: "Strategic Heavy Transport",
    roleHi: "सामरिक भारी परिवहन विमान",
    origin: "USA",
    factEn: "Used in rapid troop deployment and humanitarian missions like Operation Ganga & Operation Devi Shakti.",
    factHi: "त्वरित सैन्य परिवहन और ऑपरेशन गंगा व ऑपरेशन देवी शक्ति जैसे मानवीय अभियानों में प्रमुख।",
  },
  {
    name: "S-400 Triumf (Sudarshan Chakra)",
    category: "AIR_DEFENCE",
    roleEn: "Long-Range Air Defence Missile System",
    roleHi: "लंबी दूरी की वायु रक्षा मिसाइल प्रणाली",
    origin: "Russia",
    factEn: "Protects Indian airspace against aircraft, drones, and cruise/ballistic missiles up to 400 km.",
    factHi: "400 किमी तक के दायरे में दुश्मन विमान, ड्रोन और मिसाइलों से भारतीय आकाश की रक्षा करता है।",
  },  {
    name: "C-130J-30 Super Hercules",
    category: "TRANSPORT",
    roleEn: "Tactical Transport Aircraft",
    roleHi: "सामरिक परिवहन विमान",
    origin: "USA",
    factEn: "A versatile transport aircraft used by the IAF for personnel and cargo transportation.",
    factHi: "IAF द्वारा कर्मियों और सामान के परिवहन के लिए इस्तेमाल किया जाने वाला बहुउपयोगी विमान।",
  },
  {
    name: "C-295",
    category: "TRANSPORT",
    roleEn: "Medium Transport Aircraft",
    roleHi: "मध्यम परिवहन विमान",
    origin: "European design / India (TASL)",
    factEn: "A modern transport aircraft selected by India to strengthen its transport aviation capability.",
    factHi: "भारत की परिवहन विमानन क्षमता को मजबूत करने के लिए चुना गया आधुनिक परिवहन विमान।",
  },
  {
    name: "Dornier Do-228",
    category: "TRANSPORT",
    roleEn: "Light Transport Aircraft",
    roleHi: "हल्का परिवहन विमान",
    origin: "Germany / India (HAL)",
    factEn: "A versatile light aircraft used for transport and communication duties.",
    factHi: "परिवहन और संपर्क संबंधी कार्यों के लिए इस्तेमाल किया जाने वाला बहुउपयोगी हल्का विमान।",
  },
  {
    name: "HAL Dhruv",
    category: "HELICOPTERS",
    roleEn: "Advanced Light Helicopter",
    roleHi: "उन्नत हल्का हेलीकॉप्टर",
    origin: "India (HAL)",
    factEn: "An indigenous multi-role helicopter developed by Hindustan Aeronautics Limited.",
    factHi: "हिंदुस्तान एयरोनॉटिक्स लिमिटेड द्वारा विकसित स्वदेशी बहुउद्देशीय हेलीकॉप्टर।",
  },
  {
    name: "Chetak",
    category: "HELICOPTERS",
    roleEn: "Light Utility Helicopter",
    roleHi: "हल्का उपयोगिता हेलीकॉप्टर",
    origin: "France / India",
    factEn: "A light helicopter with a long history of service in Indian military aviation.",
    factHi: "भारतीय सैन्य विमानन में लंबे समय से सेवा देने वाला हल्का हेलीकॉप्टर।",
  },
  {
    name: "Boeing CH-47F Chinook",
    category: "HELICOPTERS",
    roleEn: "Heavy-Lift Transport Helicopter",
    roleHi: "भारी परिवहन हेलीकॉप्टर",
    origin: "USA",
    factEn: "A tandem-rotor helicopter designed for heavy-lift transport duties.",
    factHi: "भारी सामान और परिवहन संबंधी कार्यों के लिए बनाया गया टैंडम-रोटर हेलीकॉप्टर।",
  },
  {
    name: "Pilatus PC-7 Mk II",
    category: "TRAINING",
    roleEn: "Basic Trainer Aircraft",
    roleHi: "प्रारंभिक प्रशिक्षण विमान",
    origin: "Switzerland",
    factEn: "A turboprop aircraft used for basic flying training.",
    factHi: "प्रारंभिक उड़ान प्रशिक्षण के लिए इस्तेमाल किया जाने वाला टर्बोप्रॉप विमान।",
  },
  {
    name: "Hawk Mk-132",
    category: "TRAINING",
    roleEn: "Advanced Jet Trainer",
    roleHi: "उन्नत जेट प्रशिक्षण विमान",
    origin: "United Kingdom / India",
    factEn: "A jet trainer used to prepare pilots for advanced flying training.",
    factHi: "पायलटों को उन्नत उड़ान प्रशिक्षण के लिए तैयार करने वाला जेट विमान।",
  },
  {
    name: "HTT-40",
    category: "TRAINING",
    roleEn: "Basic Trainer Aircraft",
    roleHi: "प्रारंभिक प्रशिक्षण विमान",
    origin: "India (HAL)",
    factEn: "An indigenously developed basic trainer aircraft.",
    factHi: "भारत में विकसित स्वदेशी प्रारंभिक प्रशिक्षण विमान।",
  },
  {
    name: "NETRA AEW&C",
    category: "RADAR_AWACS",
    roleEn: "Airborne Early Warning and Control",
    roleHi: "हवाई पूर्व चेतावनी एवं नियंत्रण प्रणाली",
    origin: "India (DRDO)",
    factEn: "An airborne system that helps provide a broad picture of aerial activity.",
    factHi: "एक हवाई प्रणाली जो आसमान में होने वाली गतिविधियों की व्यापक जानकारी देने में मदद करती है।",
  },
] satisfies IafAircraft[]).filter((aircraft) =>
  !(["TRANSPORT", "HELICOPTERS", "AIR_DEFENCE", "TRAINING", "RADAR_AWACS"] as string[])
    .includes(aircraft.category)
);

export const IAF_RANKS: IafRank[] = [
  { rankEn: "Marshal of the Air Force", rankHi: "मार्शल ऑफ द एयर फोर्स", category: "Officer", equivalentEn: "Field Marshal", navyEquivalentEn: "Admiral of the Fleet" },
  { rankEn: "Air Chief Marshal", rankHi: "एयर चीफ मार्शल", category: "Officer", equivalentEn: "General", navyEquivalentEn: "Admiral" },
  { rankEn: "Air Marshal", rankHi: "एयर मार्शल", category: "Officer", equivalentEn: "Lieutenant General", navyEquivalentEn: "Vice Admiral" },
  { rankEn: "Air Vice Marshal", rankHi: "एयर वाइस मार्शल", category: "Officer", equivalentEn: "Major General", navyEquivalentEn: "Rear Admiral" },
  { rankEn: "Air Commodore", rankHi: "एयर कमोडोर", category: "Officer", equivalentEn: "Brigadier", navyEquivalentEn: "Commodore" },
  { rankEn: "Group Captain", rankHi: "ग्रुप कैप्टन", category: "Officer", equivalentEn: "Colonel", navyEquivalentEn: "Captain" },
  { rankEn: "Wing Commander", rankHi: "विंग कमांडर", category: "Officer", equivalentEn: "Lieutenant Colonel", navyEquivalentEn: "Commander" },
  { rankEn: "Squadron Leader", rankHi: "स्क्वाड्रन लीडर", category: "Officer", equivalentEn: "Major", navyEquivalentEn: "Lieutenant Commander" },
  { rankEn: "Flight Lieutenant", rankHi: "फ्लाइट लेफ्टिनेंट", category: "Officer", equivalentEn: "Captain", navyEquivalentEn: "Lieutenant" },
  { rankEn: "Flying Officer", rankHi: "फ्लाइंग ऑफिसर", category: "Officer", equivalentEn: "Lieutenant", navyEquivalentEn: "Sub-Lieutenant" },
  { rankEn: "Master Warrant Officer", rankHi: "मास्टर वारंट ऑफिसर", category: "Airman", equivalentEn: "Subedar Major", navyEquivalentEn: "MCPO I" },
  { rankEn: "Warrant Officer", rankHi: "वारंट ऑफिसर", category: "Airman", equivalentEn: "Subedar", navyEquivalentEn: "MCPO II" },
  { rankEn: "Junior Warrant Officer", rankHi: "जूनियर वारंट ऑफिसर", category: "Airman", equivalentEn: "Naib Subedar", navyEquivalentEn: "CPO" },
  { rankEn: "Sergeant", rankHi: "सार्जेंट", category: "Airman", equivalentEn: "Havildar", navyEquivalentEn: "Petty Officer" },
  { rankEn: "Corporal", rankHi: "कॉर्पोरल", category: "Airman", equivalentEn: "Naik", navyEquivalentEn: "Leading Seaman" },
  { rankEn: "Leading Aircraftman", rankHi: "लीडिंग एयरक्राफ्टमैन", category: "Airman", equivalentEn: "Lance Naik", navyEquivalentEn: "Seaman I" },
  { rankEn: "Aircraftman", rankHi: "एयरक्राफ्टमैन", category: "Airman", equivalentEn: "Sepoy", navyEquivalentEn: "Seaman II" },
];

export const IAF_MILESTONES: IafMilestone[] = [
  {
    year: "1932",
    titleEn: "Birth of the Indian Air Force",
    titleHi: "भारतीय वायु सेना की स्थापना",
    descEn: "Established on 8 October 1932 as an auxiliary air force; first flight formed at Drigh Road, Karachi in 1933.",
    descHi: "8 अक्टूबर 1932 को स्थापना हुई; पहली उड़ान 1933 में कराची के ड्रिग रोड पर गठित हुई।",
  },
  {
    year: "1965 & 1971",
    titleEn: "Air Supremacy & Liberation of Bangladesh",
    titleHi: "वायु प्रभुत्व और 1971 का युद्ध",
    descEn: "Flying Officer Nirmal Jit Singh Sekhon (Param Vir Chakra, 1971) showed unmatched bravery defending Srinagar airfield.",
    descHi: "फ्लाइंग ऑफिसर निर्मल जीत सिंह सेखों (परमवीर चक्र, 1971) ने श्रीनगर एयरफील्ड की रक्षा में अद्वितीय वीरता दिखाई।",
  },
  {
    year: "1984",
    titleEn: "Operation Meghdoot (Siachen)",
    titleHi: "ऑपरेशन मेघदूत (सियाचिन)",
    descEn: "IAF airlifted troops and supplies to the world's highest battlefield at Siachen Glacier.",
    descHi: "IAF ने विश्व के सबसे ऊँचे युद्धक्षेत्र सियाचिन ग्लेशियर तक सैनिकों और रसद को पहुँचाया।",
  },
  {
    year: "1999",
    titleEn: "Operation Safed Sagar (Kargil)",
    titleHi: "ऑपरेशन सफेद सागर (कारगिल)",
    descEn: "Precision high-altitude air strikes in Kargil turned the tide of the 1999 conflict.",
    descHi: "1999 के कारगिल युद्ध में अत्यधिक ऊँचाई पर सटीक हवाई हमलों ने निर्णायक भूमिका निभाई।",
  },
  {
    year: "2020–2026",
    titleEn: "Modernization & Atmanirbhar Sky Power",
    titleHi: "आधुनिकीकरण और आत्मनिर्भर वायु शक्ति",
    descEn: "Induction of Rafale, Tejas, Prachand LCH, C-295, and space-defence integration.",
    descHi: "राफेल, तेजस, प्रचंड LCH, C-295 और अंतरिक्ष-रक्षा एकीकरण का समावेश।",
  },
];

export const IAF_ROADMAP = [
  {
    stageEn: "Stage 1 · Class 6–12 (Current Foundation)",
    stageHi: "चरण 1 · कक्षा 6–12 (वर्तमान आधार)",
    descEn: "Build rock-solid basics in Mathematics, Science, English comprehension, Logical Reasoning, GK, and physical fitness.",
    descHi: "गणित, विज्ञान, अंग्रेज़ी समझ, तर्कशक्ति, सामान्य ज्ञान और शारीरिक फिटनेस की मजबूत नींव बनाएं।",
  },
  {
    stageEn: "Stage 2 · Class 10–12 (NDA & Agniveer Vayu)",
    stageHi: "चरण 2 · कक्षा 10–12 (NDA एवं अग्निवीर वायु)",
    descEn: "After 12th (Physics & Math), apply for NDA (UPSC) to become a Permanent Commission Officer, or Agniveer Vayu.",
    descHi: "12वीं (भौतिकी व गणित) के बाद NDA (UPSC) से अधिकारी या अग्निवीर वायु के रूप में जुड़ने की तैयारी करें।",
  },
  {
    stageEn: "Stage 3 · Graduation (AFCAT & CDS)",
    stageHi: "चरण 3 · स्नातक (AFCAT एवं CDS)",
    descEn: "Join Flying, Ground Duty (Technical / Non-Technical) branches as an IAF Officer via AFCAT or CDS.",
    descHi: "AFCAT या CDS के माध्यम से फ्लाइंग और ग्राउंड ड्यूटी शाखाओं में वायु सेना अधिकारी बनें।",
  },
];
