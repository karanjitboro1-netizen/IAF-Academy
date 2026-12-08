import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface SeedQuestion {
  subject:
    | "MATH"
    | "SCIENCE"
    | "ENGLISH"
    | "HINDI"
    | "REASONING"
    | "GK"
    | "IAF_DEFENCE";
  topic: string;
  difficulty: "LEVEL_1" | "LEVEL_2" | "LEVEL_3";
  examTrack: "FOUNDATION_6_9";
  questionEn: string;
  questionHi: string;
  optionsEn: [string, string, string, string];
  optionsHi: [string, string, string, string];
  correctOption: number;
  explanationEn: string;
  explanationHi: string;
}

const QUESTIONS: SeedQuestion[] = [
  // ==================== MATHEMATICS (8) ====================
  {
    subject: "MATH",
    topic: "Number System & LCM/HCF",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "What is the LCM of 12, 18, and 24?",
    questionHi: "12, 18 और 24 का ल.स.प. (LCM) क्या है?",
    optionsEn: ["36", "48", "72", "144"],
    optionsHi: ["36", "48", "72", "144"],
    correctOption: 2,
    explanationEn: "Prime factors: 12 = 2²×3, 18 = 2×3², 24 = 2³×3. LCM = 2³×3² = 8×9 = 72.",
    explanationHi: "अभाज्य गुणनखंड: 12 = 2²×3, 18 = 2×3², 24 = 2³×3। ल.स.प. = 2³×3² = 8×9 = 72।",
  },
  {
    subject: "MATH",
    topic: "Fractions & Decimals",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Evaluate: 3/4 + 5/8 - 1/2",
    questionHi: "मान ज्ञात कीजिए: 3/4 + 5/8 - 1/2",
    optionsEn: ["5/8", "7/8", "9/8", "3/8"],
    optionsHi: ["5/8", "7/8", "9/8", "3/8"],
    correctOption: 1,
    explanationEn: "Common denominator is 8: (6 + 5 - 4)/8 = 7/8.",
    explanationHi: "समान हर 8 लेने पर: (6 + 5 - 4)/8 = 7/8।",
  },
  {
    subject: "MATH",
    topic: "Percentage",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "A cadet scored 45 marks out of 60 in a Mathematics test. What is his percentage?",
    questionHi: "एक कैडेट ने गणित की परीक्षा में 60 में से 45 अंक प्राप्त किए। उसका प्रतिशत कितना है?",
    optionsEn: ["70%", "72%", "75%", "80%"],
    optionsHi: ["70%", "72%", "75%", "80%"],
    correctOption: 2,
    explanationEn: "Percentage = (45 / 60) × 100 = 3/4 × 100 = 75%.",
    explanationHi: "प्रतिशत = (45 / 60) × 100 = 3/4 × 100 = 75%।",
  },
  {
    subject: "MATH",
    topic: "Speed, Distance & Time",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "An IAF trainer aircraft flies at 720 km/h. How many metres does it cover in 1 second?",
    questionHi: "एक IAF ट्रेनर विमान 720 किमी/घंटा की गति से उड़ता है। वह 1 सेकंड में कितने मीटर की दूरी तय करेगा?",
    optionsEn: ["150 m", "180 m", "200 m", "240 m"],
    optionsHi: ["150 मीटर", "180 मीटर", "200 मीटर", "240 मीटर"],
    correctOption: 2,
    explanationEn: "To convert km/h to m/s, multiply by 5/18: 720 × (5/18) = 40 × 5 = 200 m/s.",
    explanationHi: "किमी/घंटा को मी/से में बदलने के लिए 5/18 से गुणा करें: 720 × (5/18) = 200 मीटर/सेकंड।",
  },
  {
    subject: "MATH",
    topic: "Mensuration & Geometry",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "The perimeter of a square parade ground is 160 m. What is its area?",
    questionHi: "एक वर्गाकार परेड ग्राउंड का परिमाप 160 मीटर है। इसका क्षेत्रफल क्या होगा?",
    optionsEn: ["1200 m²", "1600 m²", "2000 m²", "2560 m²"],
    optionsHi: ["1200 वर्ग मीटर", "1600 वर्ग मीटर", "2000 वर्ग मीटर", "2560 वर्ग मीटर"],
    correctOption: 1,
    explanationEn: "Side = 160 / 4 = 40 m. Area = 40 × 40 = 1600 m².",
    explanationHi: "भुजा = 160 / 4 = 40 मीटर। क्षेत्रफल = 40 × 40 = 1600 वर्ग मीटर।",
  },
  {
    subject: "MATH",
    topic: "Linear Equations",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "If 3x - 7 = 2x + 5, then what is the value of x?",
    questionHi: "यदि 3x - 7 = 2x + 5 है, तो x का मान क्या होगा?",
    optionsEn: ["2", "8", "10", "12"],
    optionsHi: ["2", "8", "10", "12"],
    correctOption: 3,
    explanationEn: "3x - 2x = 5 + 7 => x = 12.",
    explanationHi: "3x - 2x = 5 + 7 => x = 12।",
  },
  {
    subject: "MATH",
    topic: "Ratio & Proportion",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Two numbers are in the ratio 3 : 5. If their sum is 96, what is the difference between them?",
    questionHi: "दो संख्याएँ 3 : 5 के अनुपात में हैं। यदि उनका योग 96 है, तो उनके बीच का अंतर क्या है?",
    optionsEn: ["12", "18", "24", "36"],
    optionsHi: ["12", "18", "24", "36"],
    correctOption: 2,
    explanationEn: "3k + 5k = 96 => 8k = 96 => k = 12. Difference = 5k - 3k = 2k = 24.",
    explanationHi: "3k + 5k = 96 => 8k = 96 => k = 12। अंतर = 5k - 3k = 2k = 24।",
  },
  {
    subject: "MATH",
    topic: "Pythagoras Theorem",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "A radar station detects an aircraft 12 km horizontally away at an altitude of 5 km. What is the straight-line distance from the radar to the aircraft?",
    questionHi: "एक रडार स्टेशन 12 किमी क्षैतिज दूरी पर और 5 किमी ऊँचाई पर एक विमान को देखता है। रडार से विमान की सीधी दूरी कितनी है?",
    optionsEn: ["13 km", "15 km", "17 km", "14 km"],
    optionsHi: ["13 किमी", "15 किमी", "17 किमी", "14 किमी"],
    correctOption: 0,
    explanationEn: "By Pythagoras theorem: √(12² + 5²) = √(144 + 25) = √169 = 13 km.",
    explanationHi: "पाइथागोरस प्रमेय से: √(12² + 5²) = √(144 + 25) = √169 = 13 किमी।",
  },

  // ==================== SCIENCE (8) ====================
  {
    subject: "SCIENCE",
    topic: "Force & Motion",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "What is the SI unit of force?",
    questionHi: "बल (Force) का SI मात्रक क्या है?",
    optionsEn: ["Joule", "Newton", "Watt", "Pascal"],
    optionsHi: ["जूल", "न्यूटन", "वाट", "पास्कल"],
    correctOption: 1,
    explanationEn: "Force is measured in Newtons (N), named after Sir Isaac Newton.",
    explanationHi: "बल को न्यूटन (N) में मापा जाता है। जूल कार्य/ऊर्जा का और पास्कल दाब का मात्रक है।",
  },
  {
    subject: "SCIENCE",
    topic: "Atmosphere & Gases",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Which gas makes up approximately 78% of Earth's atmosphere?",
    questionHi: "पृथ्वी के वायुमंडल में लगभग 78% कौन-सी गैस पाई जाती है?",
    optionsEn: ["Oxygen", "Carbon Dioxide", "Nitrogen", "Argon"],
    optionsHi: ["ऑक्सीजन", "कार्बन डाइऑक्साइड", "नाइट्रोजन", "आर्गन"],
    correctOption: 2,
    explanationEn: "Earth's atmosphere consists of about 78% Nitrogen, 21% Oxygen, and 1% other gases.",
    explanationHi: "पृथ्वी के वायुमंडल में लगभग 78% नाइट्रोजन और 21% ऑक्सीजन होती है।",
  },
  {
    subject: "SCIENCE",
    topic: "Human Body",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Which vitamin is produced in the human skin when exposed to morning sunlight?",
    questionHi: "सुबह की धूप के संपर्क में आने पर मानव त्वचा में कौन-सा विटामिन बनता है?",
    optionsEn: ["Vitamin A", "Vitamin B12", "Vitamin C", "Vitamin D"],
    optionsHi: ["विटामिन A", "विटामिन B12", "विटामिन C", "विटामिन D"],
    correctOption: 3,
    explanationEn: "Sunlight helps the body synthesize Vitamin D, which keeps bones strong.",
    explanationHi: "सूर्य के प्रकाश से शरीर विटामिन D बनाता है, जो हड्डियों को मजबूत रखता है।",
  },
  {
    subject: "SCIENCE",
    topic: "Light & Optics",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Which type of mirror is used as a rear-view mirror in vehicles and aircraft ground vehicles for a wider field of view?",
    questionHi: "वाहनों में व्यापक दृश्य क्षेत्र (wide view) के लिए रियर-व्यू दर्पण के रूप में किस दर्पण का उपयोग किया जाता है?",
    optionsEn: ["Concave mirror", "Convex mirror", "Plane mirror", "Cylindrical mirror"],
    optionsHi: ["अवतल दर्पण", "उत्तल दर्पण", "समतल दर्पण", "बेलनाकार दर्पण"],
    correctOption: 1,
    explanationEn: "A convex mirror always forms an erect, diminished image and provides a wider field of view.",
    explanationHi: "उत्तल दर्पण हमेशा सीधा और छोटा प्रतिबिंब बनाता है तथा बड़ा दृश्य क्षेत्र प्रदान करता है।",
  },
  {
    subject: "SCIENCE",
    topic: "Aerodynamics & Pressure",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Why do aircraft cabins remain pressurized at high altitudes?",
    questionHi: "अधिक ऊँचाई पर उड़ने वाले विमानों के केबिन को दाबयुक्त (pressurized) क्यों रखा जाता है?",
    optionsEn: [
      "Air pressure and oxygen density decrease at high altitudes",
      "To make the aircraft heavier",
      "To increase fuel consumption",
      "Gravity disappears at 10 km",
    ],
    optionsHi: [
      "अधिक ऊँचाई पर वायुदाब और ऑक्सीजन का घनत्व कम हो जाता है",
      "विमान को भारी बनाने के लिए",
      "ईंधन की खपत बढ़ाने के लिए",
      "10 किमी पर गुरुत्वाकर्षण समाप्त हो जाता है",
    ],
    correctOption: 0,
    explanationEn: "As altitude increases, atmospheric pressure and available oxygen drop sharply, so cabins are pressurized for safe breathing.",
    explanationHi: "ऊँचाई बढ़ने पर वायुमंडलीय दाब और ऑक्सीजन कम हो जाती है, इसलिए सुरक्षित श्वसन के लिए केबिन दाबयुक्त रखा जाता है।",
  },
  {
    subject: "SCIENCE",
    topic: "Sound & Mach Speed",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "What is the approximate speed of sound in air at room temperature (20°C)?",
    questionHi: "सामान्य तापमान (20°C) पर हवा में ध्वनि की गति लगभग कितनी होती है?",
    optionsEn: ["120 m/s", "343 m/s", "1500 m/s", "3×10⁸ m/s"],
    optionsHi: ["120 मी/से", "343 मी/से", "1500 मी/से", "3×10⁸ मी/से"],
    correctOption: 1,
    explanationEn: "Sound travels at ~343 m/s in air at 20°C. Aircraft flying faster than this speed are called supersonic (Mach > 1).",
    explanationHi: "हवा में ध्वनि की गति लगभग 343 मी/से होती है। इससे तेज उड़ने वाले विमान सुपरसोनिक कहलाते हैं।",
  },
  {
    subject: "SCIENCE",
    topic: "Acids, Bases & Chemistry",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "A solution turns red litmus paper blue. What is its likely pH value?",
    questionHi: "एक विलयन लाल लिटमस पेपर को नीला कर देता है। इसका संभावित pH मान क्या होगा?",
    optionsEn: ["2", "5", "7", "10"],
    optionsHi: ["2", "5", "7", "10"],
    correctOption: 3,
    explanationEn: "Bases turn red litmus blue and have a pH greater than 7. Among the options, 10 is basic.",
    explanationHi: "क्षार (Base) लाल लिटमस को नीला करते हैं और उनका pH मान 7 से अधिक होता है। अतः 10 सही है।",
  },
  {
    subject: "SCIENCE",
    topic: "Electricity & Circuits",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "If a 12 V battery drives a current of 3 A through a resistor, what is the resistance?",
    questionHi: "यदि 12 V की बैटरी किसी प्रतिरोधक में 3 A की धारा प्रवाहित करती है, तो प्रतिरोध कितना होगा?",
    optionsEn: ["4 Ω", "9 Ω", "15 Ω", "36 Ω"],
    optionsHi: ["4 Ω", "9 Ω", "15 Ω", "36 Ω"],
    correctOption: 0,
    explanationEn: "By Ohm's Law: R = V / I = 12 / 3 = 4 Ohms (Ω).",
    explanationHi: "ओम के नियम से: R = V / I = 12 / 3 = 4 ओम (Ω)।",
  },

  // ==================== ENGLISH (8) ====================
  {
    subject: "ENGLISH",
    topic: "Parts of Speech & Articles",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Choose the correct article: 'My elder brother wants to become ___ Air Force pilot.'",
    questionHi: "सही Article चुनें: 'My elder brother wants to become ___ Air Force pilot.'",
    optionsEn: ["a", "an", "the", "no article"],
    optionsHi: ["a", "an", "the", "कोई article नहीं"],
    correctOption: 1,
    explanationEn: "'Air' starts with a vowel sound (/eə/), so 'an' is used before 'Air Force pilot'.",
    explanationHi: "'Air' का उच्चारण स्वर ध्वनि से शुरू होता है, इसलिए 'an' का प्रयोग होगा।",
  },
  {
    subject: "ENGLISH",
    topic: "Subject-Verb Agreement",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Fill in the blank: 'Each of the cadets ___ ready for the morning parade.'",
    questionHi: "रिक्त स्थान भरें: 'Each of the cadets ___ ready for the morning parade.'",
    optionsEn: ["are", "were", "is", "have"],
    optionsHi: ["are", "were", "is", "have"],
    correctOption: 2,
    explanationEn: "'Each' is singular, so it takes the singular verb 'is'.",
    explanationHi: "'Each' एकवचन कर्ता होता है, इसलिए इसके साथ एकवचन क्रिया 'is' आती है।",
  },
  {
    subject: "ENGLISH",
    topic: "Synonyms",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Choose the word closest in meaning to 'COURAGEOUS':",
    questionHi: "'COURAGEOUS' शब्द का सबसे नजदीकी समानार्थी (Synonym) चुनें:",
    optionsEn: ["Timid", "Brave", "Careless", "Weak"],
    optionsHi: ["Timid (डरपोक)", "Brave (साहसी)", "Careless (लापरवाह)", "Weak (कमजोर)"],
    correctOption: 1,
    explanationEn: "Courageous means brave or fearless.",
    explanationHi: "Courageous का अर्थ साहसी या निडर होता है, जिसका समानार्थी Brave है।",
  },
  {
    subject: "ENGLISH",
    topic: "Antonyms",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Choose the antonym (opposite) of 'VICTORY':",
    questionHi: "'VICTORY' का विलोम शब्द (Antonym) चुनें:",
    optionsEn: ["Triumph", "Success", "Defeat", "Glory"],
    optionsHi: ["Triumph", "Success", "Defeat", "Glory"],
    correctOption: 2,
    explanationEn: "Victory means winning; its opposite is Defeat.",
    explanationHi: "Victory का अर्थ जीत होता है और इसका विलोम Defeat (हार) है।",
  },
  {
    subject: "ENGLISH",
    topic: "Prepositions",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Choose the correct preposition: 'The fighter jet flew ___ the clouds.'",
    questionHi: "सही Preposition चुनें: 'The fighter jet flew ___ the clouds.'",
    optionsEn: ["among", "above", "between", "beside"],
    optionsHi: ["among", "above", "between", "beside"],
    correctOption: 1,
    explanationEn: "'Above' indicates a higher position over the clouds.",
    explanationHi: "बादलों से ऊपर उड़ने के लिए 'above' का प्रयोग सही है।",
  },
  {
    subject: "ENGLISH",
    topic: "Tenses",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Identify the correct sentence in Present Perfect Tense:",
    questionHi: "Present Perfect Tense में सही वाक्य पहचानें:",
    optionsEn: [
      "He has completed his daily practice test.",
      "He have completed his daily practice test.",
      "He is complete his daily practice test.",
      "He was completed his daily practice test.",
    ],
    optionsHi: [
      "He has completed his daily practice test.",
      "He have completed his daily practice test.",
      "He is complete his daily practice test.",
      "He was completed his daily practice test.",
    ],
    correctOption: 0,
    explanationEn: "With singular subject 'He', Present Perfect uses 'has + V3 (completed)'.",
    explanationHi: "'He' एकवचन कर्ता है, इसलिए Present Perfect में 'has + V3 (completed)' का प्रयोग होता है।",
  },
  {
    subject: "ENGLISH",
    topic: "Idioms & Phrases",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "What does the idiom 'To pass with flying colours' mean?",
    questionHi: "मुहावरे 'To pass with flying colours' का क्या अर्थ है?",
    optionsEn: [
      "To fail narrowly",
      "To succeed with great distinction",
      "To paint an aircraft",
      "To arrive late",
    ],
    optionsHi: [
      "थोड़े अंतर से असफल होना",
      "अत्यंत उत्कृष्ट सफलता प्राप्त करना",
      "विमान को रंगना",
      "देर से पहुँचना",
    ],
    correctOption: 1,
    explanationEn: "'Pass with flying colours' means to achieve outstanding success in an exam or task.",
    explanationHi: "इसका अर्थ है किसी परीक्षा या कार्य में शानदार सफलता प्राप्त करना।",
  },
  {
    subject: "ENGLISH",
    topic: "Active & Passive Voice",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Convert to Passive Voice: 'The Squadron Leader briefed the cadets.'",
    questionHi: "Passive Voice में बदलें: 'The Squadron Leader briefed the cadets.'",
    optionsEn: [
      "The cadets are briefed by the Squadron Leader.",
      "The cadets were briefed by the Squadron Leader.",
      "The cadets had briefed the Squadron Leader.",
      "The Squadron Leader was briefed by the cadets.",
    ],
    optionsHi: [
      "The cadets are briefed by the Squadron Leader.",
      "The cadets were briefed by the Squadron Leader.",
      "The cadets had briefed the Squadron Leader.",
      "The Squadron Leader was briefed by the cadets.",
    ],
    correctOption: 1,
    explanationEn: "Simple Past Active ('briefed') converts to 'were + V3 (briefed)' for plural object 'the cadets'.",
    explanationHi: "Simple Past का वाक्य Passive में 'were + V3 (briefed)' हो जाता है।",
  },

  // ==================== REASONING (8) ====================
  {
    subject: "REASONING",
    topic: "Number Series",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Find the next number in the series: 3, 6, 12, 24, 48, ?",
    questionHi: "श्रृंखला में अगली संख्या ज्ञात करें: 3, 6, 12, 24, 48, ?",
    optionsEn: ["72", "84", "96", "100"],
    optionsHi: ["72", "84", "96", "100"],
    correctOption: 2,
    explanationEn: "Each term is multiplied by 2: 48 × 2 = 96.",
    explanationHi: "प्रत्येक संख्या पिछली संख्या का दोगुना है: 48 × 2 = 96।",
  },
  {
    subject: "REASONING",
    topic: "Coding-Decoding",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "If SKY is coded as TLZ (each letter +1), how is AIR coded?",
    questionHi: "यदि SKY को TLZ (प्रत्येक अक्षर +1) लिखा जाता है, तो AIR को क्या लिखा जाएगा?",
    optionsEn: ["BJS", "BJT", "CKS", "ZHQ"],
    optionsHi: ["BJS", "BJT", "CKS", "ZHQ"],
    correctOption: 0,
    explanationEn: "A + 1 = B, I + 1 = J, R + 1 = S => BJS.",
    explanationHi: "A + 1 = B, I + 1 = J, R + 1 = S => BJS।",
  },
  {
    subject: "REASONING",
    topic: "Odd One Out",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Find the odd one out:",
    questionHi: "इनमें से असंगत (Odd One Out) चुनें:",
    optionsEn: ["Rafale", "Tejas", "Su-30MKI", "Submarine"],
    optionsHi: ["राफेल", "तेजस", "सुखोई-30MKI", "पनडुब्बी (Submarine)"],
    correctOption: 3,
    explanationEn: "Rafale, Tejas, and Su-30MKI are fighter aircraft; Submarine operates underwater in the Navy.",
    explanationHi: "राफेल, तेजस और सुखोई लड़ाकू विमान हैं, जबकि पनडुब्बी पानी के अंदर चलने वाला नौसैनिक पोत है।",
  },
  {
    subject: "REASONING",
    topic: "Direction Sense",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "A cadet walks 5 km North, then turns right and walks 5 km, then turns right again. Which direction is he facing now?",
    questionHi: "एक कैडेट 5 किमी उत्तर की ओर चलता है, फिर दाएँ मुड़कर 5 किमी चलता है, और फिर से दाएँ मुड़ता है। अब वह किस दिशा की ओर देख रहा है?",
    optionsEn: ["North", "East", "South", "West"],
    optionsHi: ["उत्तर", "पूर्व", "दक्षिण", "पश्चिम"],
    correctOption: 2,
    explanationEn: "Facing North -> turn right = East -> turn right again = South.",
    explanationHi: "उत्तर -> दाएँ = पूर्व -> फिर दाएँ = दक्षिण।",
  },
  {
    subject: "REASONING",
    topic: "Analogy",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Pilot : Aircraft :: Captain : ?",
    questionHi: "पायलट : विमान :: कैप्टन (कप्तान) : ?",
    optionsEn: ["Ship", "Train", "Hospital", "Library"],
    optionsHi: ["जहाज (Ship)", "रेलगाड़ी", "अस्पताल", "पुस्तकालय"],
    correctOption: 0,
    explanationEn: "A Pilot commands/flies an Aircraft; similarly, a Captain commands a Ship.",
    explanationHi: "जैसे पायलट विमान चलाता है, वैसे ही कैप्टन जहाज का संचालन करता है।",
  },
  {
    subject: "REASONING",
    topic: "Clock & Calendar",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "If today is Wednesday, what day of the week will it be after 15 days?",
    questionHi: "यदि आज बुधवार है, तो 15 दिनों के बाद सप्ताह का कौन-सा दिन होगा?",
    optionsEn: ["Wednesday", "Thursday", "Friday", "Saturday"],
    optionsHi: ["बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"],
    correctOption: 1,
    explanationEn: "15 ÷ 7 leaves remainder 1. Wednesday + 1 day = Thursday.",
    explanationHi: "15 को 7 से भाग देने पर शेष 1 बचता है। बुधवार + 1 दिन = गुरुवार।",
  },
  {
    subject: "REASONING",
    topic: "Alphabet & Pattern Series",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Complete the series: 2, 5, 10, 17, 26, ?",
    questionHi: "श्रृंखला पूरी करें: 2, 5, 10, 17, 26, ?",
    optionsEn: ["35", "36", "37", "39"],
    optionsHi: ["35", "36", "37", "39"],
    correctOption: 2,
    explanationEn: "Pattern is n² + 1: 1²+1=2, 2²+1=5, 3²+1=10, 4²+1=17, 5²+1=26, 6²+1=37.",
    explanationHi: "पैटर्न n² + 1 है: 1²+1=2, 2²+1=5 ... अतः 6²+1 = 37।",
  },
  {
    subject: "REASONING",
    topic: "Blood Relations",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Pointing to a photograph, Rohan said, 'He is the only son of my grandfather's only son.' How is the person in the photograph related to Rohan?",
    questionHi: "एक तस्वीर की ओर इशारा करते हुए रोहन ने कहा, 'वह मेरे दादाजी के इकलौते बेटे का इकलौता बेटा है।' तस्वीर में दिख रहा व्यक्ति रोहन से क्या संबंध रखता है?",
    optionsEn: ["Brother", "Father", "Rohan himself", "Uncle"],
    optionsHi: ["भाई", "पिता", "स्वयं रोहन", "चाचा"],
    correctOption: 2,
    explanationEn: "Grandfather's only son = Rohan's father. Father's only son = Rohan himself.",
    explanationHi: "दादाजी का इकलौता बेटा = रोहन के पिता। पिता का इकलौता बेटा = स्वयं रोहन।",
  },

  // ==================== GENERAL KNOWLEDGE (8) ====================
  {
    subject: "GK",
    topic: "Indian Constitution & Symbols",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Who is the Supreme Commander of the Indian Armed Forces?",
    questionHi: "भारतीय सशस्त्र बलों का सर्वोच्च सेनापति कौन होता है?",
    optionsEn: [
      "Prime Minister of India",
      "Defence Minister",
      "President of India",
      "Chief of Defence Staff",
    ],
    optionsHi: [
      "भारत के प्रधानमंत्री",
      "रक्षा मंत्री",
      "भारत के राष्ट्रपति",
      "चीफ ऑफ डिफेंस स्टाफ",
    ],
    correctOption: 2,
    explanationEn: "Under Article 53(2) of the Constitution, the President of India is the Supreme Commander of the Armed Forces.",
    explanationHi: "संविधान के अनुच्छेद 53(2) के अनुसार भारत के राष्ट्रपति सशस्त्र बलों के सर्वोच्च कमांडर होते हैं।",
  },
  {
    subject: "GK",
    topic: "Indian Geography",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Which is the highest mountain peak located entirely within India?",
    questionHi: "पूर्ण रूप से भारत में स्थित सबसे ऊँची पर्वत चोटी कौन-सी है?",
    optionsEn: ["Mount Everest", "Kanchenjunga", "Nanda Devi", "Aravalli"],
    optionsHi: ["माउंट एवरेस्ट", "कंचनजंगा", "नंदा देवी", "अरावली"],
    correctOption: 2,
    explanationEn: "Nanda Devi (7,816 m, Uttarakhand) lies completely within India, while Kanchenjunga lies on the India-Nepal border.",
    explanationHi: "नंदा देवी (उत्तराखंड) पूर्णतः भारत के भीतर सबसे ऊँची चोटी है, जबकि कंचनजंगा भारत-नेपाल सीमा पर है।",
  },
  {
    subject: "GK",
    topic: "Space & ISRO",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Where is the headquarters of ISRO (Indian Space Research Organisation) located?",
    questionHi: "इसरो (ISRO) का मुख्यालय कहाँ स्थित है?",
    optionsEn: ["Sriharikota", "Bengaluru", "Thiruvananthapuram", "Hyderabad"],
    optionsHi: ["श्रीहरिकोटा", "बेंगलुरु", "तिरुवनंतपुरम", "हैदराबाद"],
    correctOption: 1,
    explanationEn: "ISRO headquarters is in Bengaluru, Karnataka.",
    explanationHi: "ISRO का मुख्यालय बेंगलुरु (कर्नाटक) में स्थित है।",
  },
  {
    subject: "GK",
    topic: "Indian History",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Who gave the famous slogan 'Jai Jawan, Jai Kisan'?",
    questionHi: "'जय जवान, जय किसान' का प्रसिद्ध नारा किसने दिया था?",
    optionsEn: [
      "Subhas Chandra Bose",
      "Lal Bahadur Shastri",
      "Bhagat Singh",
      "Sardar Vallabhbhai Patel",
    ],
    optionsHi: [
      "सुभाष चंद्र बोस",
      "लाल बहादुर शास्त्री",
      "भगत सिंह",
      "सरदार वल्लभभाई पटेल",
    ],
    correctOption: 1,
    explanationEn: "Prime Minister Lal Bahadur Shastri gave the slogan 'Jai Jawan, Jai Kisan' in 1965.",
    explanationHi: "1965 में प्रधानमंत्री लाल बहादुर शास्त्री ने 'जय जवान, जय किसान' का नारा दिया था।",
  },
  {
    subject: "GK",
    topic: "Awards & Honours",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Which is India's highest wartime gallantry award?",
    questionHi: "भारत का सर्वोच्च युद्धकालीन वीरता पुरस्कार कौन-सा है?",
    optionsEn: ["Ashoka Chakra", "Param Vir Chakra", "Vir Chakra", "Shaurya Chakra"],
    optionsHi: ["अशोक चक्र", "परमवीर चक्र", "वीर चक्र", "शौर्य चक्र"],
    correctOption: 1,
    explanationEn: "Param Vir Chakra is the highest wartime gallantry award; Ashoka Chakra is the highest peacetime gallantry award.",
    explanationHi: "परमवीर चक्र युद्धकाल का सर्वोच्च वीरता पुरस्कार है और अशोक चक्र शांतिकाल का।",
  },
  {
    subject: "GK",
    topic: "Geography & Borders",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "With which country does India share its longest international land border?",
    questionHi: "भारत अपनी सबसे लंबी अंतरराष्ट्रीय स्थलीय सीमा किस देश के साथ साझा करता है?",
    optionsEn: ["China", "Pakistan", "Bangladesh", "Nepal"],
    optionsHi: ["चीन", "पाकिस्तान", "बांग्लादेश", "नेपाल"],
    correctOption: 2,
    explanationEn: "India shares its longest land border (~4,096 km) with Bangladesh.",
    explanationHi: "भारत सबसे लंबी स्थलीय सीमा (~4,096 किमी) बांग्लादेश के साथ साझा करता है।",
  },
  {
    subject: "GK",
    topic: "Indian Polity",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Which Fundamental Right was called the 'Heart and Soul of the Constitution' by Dr. B. R. Ambedkar?",
    questionHi: "डॉ. भीमराव अंबेडकर ने किस मौलिक अधिकार को 'संविधान की आत्मा और हृदय' कहा था?",
    optionsEn: [
      "Right to Equality",
      "Right to Freedom",
      "Right to Constitutional Remedies (Article 32)",
      "Right to Education",
    ],
    optionsHi: [
      "समानता का अधिकार",
      "स्वतंत्रता का अधिकार",
      "संवैधानिक उपचारों का अधिकार (अनुच्छेद 32)",
      "शिक्षा का अधिकार",
    ],
    correctOption: 2,
    explanationEn: "Dr. Ambedkar described Article 32 (Right to Constitutional Remedies) as the heart and soul of the Constitution.",
    explanationHi: "डॉ. अंबेडकर ने अनुच्छेद 32 (संवैधानिक उपचारों का अधिकार) को संविधान की आत्मा कहा था।",
  },
  {
    subject: "GK",
    topic: "Defence & Science",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Who is popularly known as the 'Missile Man of India'?",
    questionHi: "'भारत के मिसाइल मैन' के रूप में किसे जाना जाता है?",
    optionsEn: [
      "Dr. Vikram Sarabhai",
      "Dr. Homi J. Bhabha",
      "Dr. A. P. J. Abdul Kalam",
      "Satish Dhawan",
    ],
    optionsHi: [
      "डॉ. विक्रम साराभाई",
      "डॉ. होमी जे. भाभा",
      "डॉ. ए. पी. जे. अब्दुल कलाम",
      "सतीश धवन",
    ],
    correctOption: 2,
    explanationEn: "Dr. A. P. J. Abdul Kalam led India's Integrated Guided Missile Development Programme and later became the 11th President of India.",
    explanationHi: "डॉ. ए. पी. जे. अब्दुल कलाम ने भारत के मिसाइल कार्यक्रम का नेतृत्व किया और भारत के 11वें राष्ट्रपति बने।",
  },

  // ==================== IAF & DEFENCE AWARENESS (8) ====================
  {
    subject: "IAF_DEFENCE",
    topic: "IAF Foundation & Motto",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "When is Indian Air Force Day celebrated every year?",
    questionHi: "प्रतिवर्ष भारतीय वायु सेना दिवस कब मनाया जाता है?",
    optionsEn: ["15 January", "8 October", "4 December", "26 July"],
    optionsHi: ["15 जनवरी", "8 अक्टूबर", "4 दिसंबर", "26 जुलाई"],
    correctOption: 1,
    explanationEn: "The IAF was founded on 8 October 1932, hence Air Force Day is celebrated on 8 October.",
    explanationHi: "भारतीय वायु सेना की स्थापना 8 अक्टूबर 1932 को हुई थी, इसलिए 8 अक्टूबर को वायु सेना दिवस मनाया जाता है।",
  },
  {
    subject: "IAF_DEFENCE",
    topic: "IAF Motto",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "What is the official motto of the Indian Air Force?",
    questionHi: "भारतीय वायु सेना का आधिकारिक आदर्श वाक्य (Motto) क्या है?",
    optionsEn: [
      "Service Before Self",
      "Touch the Sky with Glory (Nabhah Sprsham Diptam)",
      "Shaam No Varunah",
      "Valour and Wisdom",
    ],
    optionsHi: [
      "सेवा परमो धर्मः",
      "नभः स्पृशं दीप्तम् (Touch the Sky with Glory)",
      "शं नो वरुणः",
      "शौर्य एवं विवेक",
    ],
    correctOption: 1,
    explanationEn: "'Nabhah Sprsham Diptam' (Touch the Sky with Glory) is taken from Chapter 11 of the Bhagavad Gita.",
    explanationHi: "'नभः स्पृशं दीप्तम्' श्रीमद्भगवद्गीता के 11वें अध्याय से लिया गया है।",
  },
  {
    subject: "IAF_DEFENCE",
    topic: "IAF Aircraft",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Which is India's indigenously designed and built Light Combat Aircraft (LCA)?",
    questionHi: "भारत का स्वदेशी रूप से डिज़ाइन और निर्मित हल्का लड़ाकू विमान (LCA) कौन-सा है?",
    optionsEn: ["Rafale", "HAL Tejas", "Mirage 2000", "MiG-29"],
    optionsHi: ["राफेल", "HAL तेजस", "मिराज 2000", "मिग-29"],
    correctOption: 1,
    explanationEn: "HAL Tejas is India's indigenous Light Combat Aircraft developed by ADA and Hindustan Aeronautics Limited.",
    explanationHi: "HAL तेजस भारत का स्वदेशी हल्का लड़ाकू विमान है।",
  },
  {
    subject: "IAF_DEFENCE",
    topic: "IAF Ranks & Heroes",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Who is the only officer in the Indian Air Force to hold the 5-star rank of Marshal of the Air Force?",
    questionHi: "भारतीय वायु सेना में 5-स्टार रैंक 'मार्शल ऑफ द एयर फोर्स' प्राप्त करने वाले एकमात्र अधिकारी कौन हैं?",
    optionsEn: [
      "Air Marshal Subroto Mukerjee",
      "Marshal of the Air Force Arjan Singh",
      "Air Chief Marshal R. K. S. Bhadauria",
      "Wing Commander Rakesh Sharma",
    ],
    optionsHi: [
      "एयर मार्शल सुब्रतो मुखर्जी",
      "मार्शल ऑफ द एयर फोर्स अर्जन सिंह",
      "एयर चीफ मार्शल आर. के. एस. भदौरिया",
      "विंग कमांडर राकेश शर्मा",
    ],
    correctOption: 1,
    explanationEn: "Arjan Singh (DFC) was conferred the 5-star rank of Marshal of the Indian Air Force in 2002.",
    explanationHi: "अर्जन सिंह को 2002 में 5-स्टार रैंक 'मार्शल ऑफ द इंडियन एयर फोर्स' से सम्मानित किया गया था।",
  },
  {
    subject: "IAF_DEFENCE",
    topic: "IAF PVC Hero",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Who is the only Indian Air Force officer to be awarded the Param Vir Chakra?",
    questionHi: "परमवीर चक्र से सम्मानित होने वाले भारतीय वायु सेना के एकमात्र अधिकारी कौन हैं?",
    optionsEn: [
      "Flying Officer Nirmal Jit Singh Sekhon",
      "Wing Commander Rakesh Sharma",
      "Squadron Leader Ajay Ahuja",
      "Group Captain Varun Singh",
    ],
    optionsHi: [
      "फ्लाइंग ऑफिसर निर्मल जीत सिंह सेखों",
      "विंग कमांडर राकेश शर्मा",
      "स्क्वाड्रन लीडर अजय आहूजा",
      "ग्रुप कैप्टन वरुण सिंह",
    ],
    correctOption: 0,
    explanationEn: "Flying Officer Nirmal Jit Singh Sekhon received the Param Vir Chakra posthumously for defending Srinagar airfield in December 1971.",
    explanationHi: "फ्लाइंग ऑफिसर निर्मल जीत सिंह सेखों को 1971 के युद्ध में श्रीनगर एयरबेस की रक्षा के लिए मरणोपरांत परमवीर चक्र मिला।",
  },
  {
    subject: "IAF_DEFENCE",
    topic: "IAF Commands",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Where is the Training Command of the Indian Air Force headquartered?",
    questionHi: "भारतीय वायु सेना की प्रशिक्षण कमान (Training Command) का मुख्यालय कहाँ स्थित है?",
    optionsEn: ["New Delhi", "Nagpur", "Bengaluru", "Shillong"],
    optionsHi: ["नई दिल्ली", "नागपुर", "बेंगलुरु", "शिलॉन्ग"],
    correctOption: 2,
    explanationEn: "IAF Training Command is headquartered in Bengaluru, while Maintenance Command is in Nagpur.",
    explanationHi: "प्रशिक्षण कमान बेंगलुरु में और अनुरक्षण कमान नागपुर में स्थित है।",
  },
  {
    subject: "IAF_DEFENCE",
    topic: "IAF Space & Firsts",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Which IAF pilot became the first Indian citizen to travel to space in 1984?",
    questionHi: "1984 में अंतरिक्ष में जाने वाले पहले भारतीय नागरिक और IAF पायलट कौन थे?",
    optionsEn: [
      "Wing Commander Rakesh Sharma",
      "Group Captain Shubhanshu Shukla",
      "Air Marshal P. C. Lal",
      "Squadron Leader Ravish Malhotra",
    ],
    optionsHi: [
      "विंग कमांडर राकेश शर्मा",
      "ग्रुप कैप्टन शुभांशु शुक्ला",
      "एयर मार्शल पी. सी. लाल",
      "स्क्वाड्रन लीडर रवीश मल्होत्रा",
    ],
    correctOption: 0,
    explanationEn: "Sqn Ldr (later Wg Cdr) Rakesh Sharma flew aboard Soyuz T-11 in April 1984 and famously said India looked 'Saare Jahan Se Achha'.",
    explanationHi: "राकेश शर्मा ने अप्रैल 1984 में सोयुज टी-11 से अंतरिक्ष यात्रा की और भारत को 'सारे जहाँ से अच्छा' बताया।",
  },
  {
    subject: "IAF_DEFENCE",
    topic: "IAF Academies & Ranks",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "Which IAF officer rank is equivalent to a Lieutenant Colonel in the Indian Army?",
    questionHi: "भारतीय वायु सेना की कौन-सी रैंक भारतीय थल सेना के लेफ्टिनेंट कर्नल के समकक्ष होती है?",
    optionsEn: ["Group Captain", "Wing Commander", "Squadron Leader", "Flight Lieutenant"],
    optionsHi: ["ग्रुप कैप्टन", "विंग कमांडर", "स्क्वाड्रन लीडर", "फ्लाइट लेफ्टिनेंट"],
    correctOption: 1,
    explanationEn: "Wing Commander = Lieutenant Colonel; Group Captain = Colonel; Squadron Leader = Major.",
    explanationHi: "विंग कमांडर = लेफ्टिनेंट कर्नल; ग्रुप कैप्टन = कर्नल; स्क्वाड्रन लीडर = मेजर।",
  },
];

function getNextSundayISO(): string {
  const now = new Date();
  const day = now.getDay(); // 0 = Sunday
  const diff = day === 0 ? 0 : 7 - day;
  const sunday = new Date(now);
  sunday.setDate(now.getDate() + diff);
  return sunday.toISOString().slice(0, 10);
}

function getTodayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

const HINDI_QUESTIONS: SeedQuestion[] = [
  {
    subject: "HINDI",
    topic: "संधि (Sandhi · Grammar)",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "'विद्या + आलय' की सही संधि क्या होगी?",
    questionHi: "'विद्या + आलय' की सही संधि क्या होगी?",
    optionsEn: ["विद्यालय", "विद्यलय", "विद्याआलय", "विदयालय"],
    optionsHi: ["विद्यालय", "विद्यलय", "विद्याआलय", "विदयालय"],
    correctOption: 0,
    explanationEn: "दीर्घ स्वर संधि: आ + आ = आ, अतः विद्या + आलय = विद्यालय।",
    explanationHi: "दीर्घ स्वर संधि: आ + आ = आ, अतः विद्या + आलय = विद्यालय।",
  },
  {
    subject: "HINDI",
    topic: "पर्यायवाची शब्द (Synonyms · Vocabulary)",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "'आकाश' शब्द का सही पर्यायवाची शब्द चुनें:",
    questionHi: "'आकाश' शब्द का सही पर्यायवाची शब्द चुनें:",
    optionsEn: ["धरा", "नभ", "समीप", "नीर"],
    optionsHi: ["धरा", "नभ", "समीप", "नीर"],
    correctOption: 1,
    explanationEn: "'नभ', 'गगन', 'अंबर' और 'व्योम' आकाश के पर्यायवाची हैं। धरा (पृथ्वी) और नीर (जल) भिन्न हैं।",
    explanationHi: "'नभ', 'गगन', 'अंबर' और 'व्योम' आकाश के पर्यायवाची हैं। धरा (पृथ्वी) और नीर (जल) भिन्न हैं।",
  },
  {
    subject: "HINDI",
    topic: "विलोम शब्द (Antonyms · Vocabulary)",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "'साहस' शब्द का विलोम शब्द क्या है?",
    questionHi: "'साहस' शब्द का विलोम शब्द क्या है?",
    optionsEn: ["वीरता", "पराक्रम", "कायरता", "उत्साह"],
    optionsHi: ["वीरता", "पराक्रम", "कायरता", "उत्साह"],
    correctOption: 2,
    explanationEn: "'साहस' का विपरीत अर्थ वाला शब्द 'कायरता' (डरपोकपन) है।",
    explanationHi: "'साहस' का विपरीत अर्थ वाला शब्द 'कायरता' (डरपोकपन) है।",
  },
  {
    subject: "HINDI",
    topic: "वर्तनी शुद्धि (Spelling · Language)",
    difficulty: "LEVEL_1",
    examTrack: "FOUNDATION_6_9",
    questionEn: "निम्नलिखित में से शुद्ध वर्तनी वाला शब्द चुनें:",
    questionHi: "निम्नलिखित में से शुद्ध वर्तनी वाला शब्द चुनें:",
    optionsEn: ["आशिर्वाद", "आशीर्वाद", "आर्शीवाद", "अशीर्वाद"],
    optionsHi: ["आशिर्वाद", "आशीर्वाद", "आर्शीवाद", "अशीर्वाद"],
    correctOption: 1,
    explanationEn: "शुद्ध वर्तनी 'आशीर्वाद' होती है जिसमें 'शी' पर दीर्घ ई की मात्रा और 'व' पर रेफ (र्) लगता है।",
    explanationHi: "शुद्ध वर्तनी 'आशीर्वाद' होती है जिसमें 'शी' पर दीर्घ ई की मात्रा और 'व' पर रेफ (र्) लगता है।",
  },
  {
    subject: "HINDI",
    topic: "मुहावरे (Idioms · Language)",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "'आँखों का तारा होना' मुहावरे का सही अर्थ क्या है?",
    questionHi: "'आँखों का तारा होना' मुहावरे का सही अर्थ क्या है?",
    optionsEn: ["बहुत क्रोधित होना", "अत्यंत प्रिय होना", "नींद आना", "दूर चले जाना"],
    optionsHi: ["बहुत क्रोधित होना", "अत्यंत प्रिय होना", "नींद आना", "दूर चले जाना"],
    correctOption: 1,
    explanationEn: "'आँखों का तारा होना' का अर्थ है 'बहुत प्यारा या अत्यंत प्रिय होना'।",
    explanationHi: "'आँखों का तारा होना' का अर्थ है 'बहुत प्यारा या अत्यंत प्रिय होना'।",
  },
  {
    subject: "HINDI",
    topic: "समास (Samas · Grammar)",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "'देशभक्ति' शब्द में कौन-सा समास है?",
    questionHi: "'देशभक्ति' शब्द में कौन-सा समास है?",
    optionsEn: ["द्वंद्व समास", "तत्पुरुष समास", "द्विगु समास", "बहुव्रीहि समास"],
    optionsHi: ["द्वंद्व समास", "तत्पुरुष समास", "द्विगु समास", "बहुव्रीहि समास"],
    correctOption: 1,
    explanationEn: "'देशभक्ति' का विग्रह 'देश के लिए भक्ति' होता है, अतः इसमें संप्रदान तत्पुरुष समास है।",
    explanationHi: "'देशभक्ति' का विग्रह 'देश के लिए भक्ति' होता है, अतः इसमें संप्रदान तत्पुरुष समास है।",
  },
  {
    subject: "HINDI",
    topic: "उपसर्ग एवं प्रत्यय (Prefixes & Suffixes · Grammar)",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "'अभिमान' शब्द में किस उपसर्ग का प्रयोग हुआ है?",
    questionHi: "'अभिमान' शब्द में किस उपसर्ग का प्रयोग हुआ है?",
    optionsEn: ["अ", "अभ", "अभि", "मान"],
    optionsHi: ["अ", "अभ", "अभि", "मान"],
    correctOption: 2,
    explanationEn: "'अभिमान' = 'अभि' (उपसर्ग) + 'मान' (मूल शब्द)।",
    explanationHi: "'अभिमान' = 'अभि' (उपसर्ग) + 'मान' (मूल शब्द)।",
  },
  {
    subject: "HINDI",
    topic: "अनेक शब्दों के लिए एक शब्द (One-Word Substitution)",
    difficulty: "LEVEL_2",
    examTrack: "FOUNDATION_6_9",
    questionEn: "'जो आकाश में विचरण करता हो' — इसके लिए एक शब्द क्या होगा?",
    questionHi: "'जो आकाश में विचरण करता हो' — इसके लिए एक शब्द क्या होगा?",
    optionsEn: ["जलचर", "थलचर", "नभचर", "निशाचर"],
    optionsHi: ["जलचर", "थलचर", "नभचर", "निशाचर"],
    correctOption: 2,
    explanationEn: "आकाश (नभ) में विचरण करने वाले को 'नभचर' या 'खेचर' कहते हैं।",
    explanationHi: "आकाश (नभ) में विचरण करने वाले को 'नभचर' या 'खेचर' कहते हैं।",
  },
  {
    subject: "HINDI",
    topic: "अपठित गद्यांश (Comprehension)",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn:
      "गद्यांश पढ़ें: 'अनुशासन और नियमित अभ्यास सफलता की कुंजी हैं। भारतीय वायु सेना के कैडेट प्रतिदिन समय पर उठकर शारीरिक व्यायाम तथा अध्ययन करते हैं।' — गद्यांश के अनुसार सफलता की कुंजी क्या है?",
    questionHi:
      "गद्यांश पढ़ें: 'अनुशासन और नियमित अभ्यास सफलता की कुंजी हैं। भारतीय वायु सेना के कैडेट प्रतिदिन समय पर उठकर शारीरिक व्यायाम तथा अध्ययन करते हैं।' — गद्यांश के अनुसार सफलता की कुंजी क्या है?",
    optionsEn: [
      "केवल भाग्य और विश्राम",
      "अनुशासन और नियमित अभ्यास",
      "केवल तेज़ दौड़ना",
      "बिना योजना के पढ़ना",
    ],
    optionsHi: [
      "केवल भाग्य और विश्राम",
      "अनुशासन और नियमित अभ्यास",
      "केवल तेज़ दौड़ना",
      "बिना योजना के पढ़ना",
    ],
    correctOption: 1,
    explanationEn: "गद्यांश के प्रथम वाक्य में स्पष्ट है कि 'अनुशासन और नियमित अभ्यास सफलता की कुंजी हैं'।",
    explanationHi: "गद्यांश के प्रथम वाक्य में स्पष्ट है कि 'अनुशासन और नियमित अभ्यास सफलता की कुंजी हैं'।",
  },
  {
    subject: "HINDI",
    topic: "वाक्य शुद्धि एवं काल (Sentence Correction & Tense)",
    difficulty: "LEVEL_3",
    examTrack: "FOUNDATION_6_9",
    questionEn: "निम्नलिखित में से व्याकरण की दृष्टि से शुद्ध वाक्य चुनें:",
    questionHi: "निम्नलिखित में से व्याकरण की दृष्टि से शुद्ध वाक्य चुनें:",
    optionsEn: [
      "सभी कैडेट्स ने परेड में भाग लिया।",
      "सभी कैडेट ने परेड में भाग ली।",
      "कैडेटों ने परेड पर भाग लिया।",
      "उसने अनेकों किताबें खरीदी।",
    ],
    optionsHi: [
      "सभी कैडेट्स ने परेड में भाग लिया।",
      "सभी कैडेट ने परेड में भाग ली।",
      "कैडेटों ने परेड पर भाग लिया।",
      "उसने अनेकों किताबें खरीदी।",
    ],
    correctOption: 0,
    explanationEn: "'भाग लिया' पुल्लिंग क्रिया है और 'परेड में' सही परसर्ग है। ('अनेकों' अशुद्ध है, 'अनेक' शुद्ध होता है)।",
    explanationHi: "'भाग लिया' पुल्लिंग क्रिया है और 'परेड में' सही परसर्ग है। ('अनेकों' अशुद्ध है, 'अनेक' शुद्ध होता है)।",
  },
];

async function ensureHindiAndGrandMock() {
  const hindiQuestions = await prisma.question.findMany({
    where: { subject: "HINDI" },
    orderBy: { createdAt: "asc" },
  });

  if (hindiQuestions.length === 0) {
    for (const q of HINDI_QUESTIONS) {
      const created = await prisma.question.create({
        data: {
          subject: q.subject,
          topic: q.topic,
          difficulty: q.difficulty,
          examTrack: q.examTrack,
          questionEn: q.questionEn,
          questionHi: q.questionHi,
          optionsEn: JSON.stringify(q.optionsEn),
          optionsHi: JSON.stringify(q.optionsHi),
          correctOption: q.correctOption,
          explanationEn: q.explanationEn,
          explanationHi: q.explanationHi,
        },
      });
      hindiQuestions.push(created);
    }
    console.log(`Added ${hindiQuestions.length} Hindi Unicode questions.`);
  }

  // Ensure separate Hindi Subject-Wise Practice Test card
  const existingHindiTest = await prisma.exam.findFirst({
    where: { type: "SUBJECT", subjectFilter: "HINDI" },
  });

  if (!existingHindiTest && hindiQuestions.length > 0) {
    const hindiExam = await prisma.exam.create({
      data: {
        titleEn: "Hindi Grammar, Vocabulary & Comprehension Practice",
        titleHi: "हिंदी व्याकरण, शब्दावली एवं बोध अभ्यास",
        descriptionEn:
          "Sandhi, Samas, synonyms, antonyms, idioms, spelling correction, and unseen comprehension MCQs.",
        descriptionHi:
          "संधि, समास, पर्यायवाची, विलोम, मुहावरे, वर्तनी शुद्धि और अपठित गद्यांश के महत्वपूर्ण प्रश्न।",
        type: "SUBJECT",
        subjectFilter: "HINDI",
        examTrack: "FOUNDATION_6_9",
        difficulty: "PROGRESSIVE",
        durationMinutes: 15,
        marksPerCorrect: 1,
        negativeMarks: 0,
        isPublished: true,
      },
    });
    for (let i = 0; i < hindiQuestions.length; i++) {
      await prisma.examQuestion.create({
        data: {
          examId: hindiExam.id,
          questionId: hindiQuestions[i].id,
          sectionName: "HINDI",
          orderIndex: i,
        },
      });
    }
    console.log("Created Hindi Subject-Wise Practice Test.");
  }

  // Ensure Sunday Grand Mock including all 7 subjects (with Hindi)
  const existingGrandMock = await prisma.exam.findFirst({
    where: {
      type: "SUNDAY_MOCK",
      titleEn: { contains: "Grand Mock" },
    },
  });

  if (!existingGrandMock) {
    const all7Subjects = [
      "MATH",
      "SCIENCE",
      "ENGLISH",
      "HINDI",
      "REASONING",
      "GK",
      "IAF_DEFENCE",
    ];
    const grandMock = await prisma.exam.create({
      data: {
        titleEn: "Sunday Grand Mock Test · All 7 Subjects (with Hindi)",
        titleHi: "रविवार ग्रैंड मॉक टेस्ट · सभी 7 विषय (हिंदी सहित)",
        descriptionEn:
          "Full-length 42-question Sunday Grand Mock covering Mathematics, Science, English, Hindi, Reasoning, GK, and IAF Awareness.",
        descriptionHi:
          "गणित, विज्ञान, अंग्रेज़ी, हिंदी, तर्कशक्ति, सामान्य ज्ञान और वायु सेना जागरूकता सहित 42 प्रश्नों का पूर्ण ग्रैंड मॉक टेस्ट।",
        type: "SUNDAY_MOCK",
        examTrack: "FOUNDATION_6_9",
        difficulty: "PROGRESSIVE",
        durationMinutes: 45,
        marksPerCorrect: 1,
        negativeMarks: 0,
        scheduledDate: getNextSundayISO(),
        isPublished: true,
      },
    });

    let idx = 0;
    for (const sec of all7Subjects) {
      const secQs = await prisma.question.findMany({
        where: { subject: sec, isActive: true },
        orderBy: [{ difficulty: "asc" }, { createdAt: "asc" }],
        take: 6,
      });
      for (const q of secQs) {
        await prisma.examQuestion.create({
          data: {
            examId: grandMock.id,
            questionId: q.id,
            sectionName: sec,
            orderIndex: idx++,
          },
        });
      }
    }
    console.log("Created Sunday Grand Mock Test with Hindi included.");
  }
}

async function main() {
  console.log("Seeding IAF – Indian Air Force Academy database...");

  await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      academyName: "IAF – Indian Air Force Academy",
      cadetName: "Cadet",
      targetGoal: "Foundation (Class 6–9) → Indian Air Force",
      defaultLanguage: "en",
    },
  });

  const existingQuestions = await prisma.question.count();
  if (existingQuestions > 0) {
    console.log(`Database already has ${existingQuestions} base questions. Preserving existing records.`);
    await ensureHindiAndGrandMock();
    return;
  }

  const createdQuestions: Array<{ id: string; subject: string; difficulty: string }> = [];
  for (const q of QUESTIONS) {
    const created = await prisma.question.create({
      data: {
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty,
        examTrack: q.examTrack,
        questionEn: q.questionEn,
        questionHi: q.questionHi,
        optionsEn: JSON.stringify(q.optionsEn),
        optionsHi: JSON.stringify(q.optionsHi),
        correctOption: q.correctOption,
        explanationEn: q.explanationEn,
        explanationHi: q.explanationHi,
      },
    });
    createdQuestions.push(created);
  }

  const bySubject = (subj: string) =>
    createdQuestions.filter((q) => q.subject === subj);
  const byDifficulty = (diff: string) =>
    createdQuestions.filter((q) => q.difficulty === diff);

  // 1. Subject-Wise Tests (6 tests, 8 questions each, +1 / 0)
  const subjectTests = [
    {
      subject: "MATH",
      titleEn: "Mathematics Foundation Practice",
      titleHi: "गणित फाउंडेशन अभ्यास परीक्षा",
      descEn: "Class 6–9 core arithmetic, algebra, mensuration, and speed-distance MCQs.",
      descHi: "कक्षा 6–9 के लिए अंकगणित, बीजगणित, क्षेत्रमिति और गति-दूरी के महत्वपूर्ण प्रश्न।",
    },
    {
      subject: "SCIENCE",
      titleEn: "Science & Aviation Physics Practice",
      titleHi: "विज्ञान एवं विमानन भौतिकी अभ्यास",
      descEn: "Force, atmosphere, optics, sound speed, chemistry, and electricity fundamentals.",
      descHi: "बल, वायुमंडल, प्रकाशिकी, ध्वनि, रसायन और विद्युत के आधारभूत प्रश्न।",
    },
    {
      subject: "ENGLISH",
      titleEn: "English Grammar & Vocabulary Practice",
      titleHi: "अंग्रेज़ी व्याकरण एवं शब्दावली अभ्यास",
      descEn: "Articles, tenses, subject-verb agreement, idioms, and voice transformation.",
      descHi: "Articles, Tenses, समानार्थी, विलोम, मुहावरे और Voice अभ्यास।",
    },
    {
      subject: "REASONING",
      titleEn: "Logical & Mental Ability Reasoning",
      titleHi: "तर्कशक्ति एवं मानसिक योग्यता परीक्षा",
      descEn: "Number series, coding-decoding, direction sense, analogies, and blood relations.",
      descHi: "संख्या श्रृंखला, कोडिंग-डिकोडिंग, दिशा ज्ञान, सादृश्य और रक्त संबंध।",
    },
    {
      subject: "GK",
      titleEn: "General Knowledge & India Awareness",
      titleHi: "सामान्य ज्ञान एवं भारत परिचय",
      descEn: "Constitution, geography, ISRO, history, gallantry awards, and defence scientists.",
      descHi: "संविधान, भूगोल, इसरो, इतिहास, वीरता पुरस्कार और रक्षा वैज्ञानिक।",
    },
    {
      subject: "IAF_DEFENCE",
      titleEn: "IAF & Defence Knowledge Special",
      titleHi: "भारतीय वायु सेना एवं रक्षा विशेष परीक्षा",
      descEn: "IAF motto, commands, aircraft fleet, PVC heroes, ranks, and aviation history.",
      descHi: "वायु सेना आदर्श वाक्य, कमान, लड़ाकू विमान, परमवीर चक्र नायक और रैंक।",
    },
  ];

  for (const st of subjectTests) {
    const qs = bySubject(st.subject);
    const exam = await prisma.exam.create({
      data: {
        titleEn: st.titleEn,
        titleHi: st.titleHi,
        descriptionEn: st.descEn,
        descriptionHi: st.descHi,
        type: "SUBJECT",
        subjectFilter: st.subject,
        examTrack: "FOUNDATION_6_9",
        difficulty: "PROGRESSIVE",
        durationMinutes: 12,
        marksPerCorrect: 1,
        negativeMarks: 0,
        isPublished: true,
      },
    });
    for (let i = 0; i < qs.length; i++) {
      await prisma.examQuestion.create({
        data: {
          examId: exam.id,
          questionId: qs[i].id,
          sectionName: st.subject,
          orderIndex: i,
        },
      });
    }
  }

  // 2. Daily Practice Tests (Progressive difficulty: Day 1 L1 -> Day 2 L2 -> Day 3 L3)
  const today = getTodayISO();
  const dailyConfigs = [
    {
      titleEn: "Daily Practice Set #1 · Level 1 (Foundation Warmup)",
      titleHi: "दैनिक अभ्यास सेट #1 · स्तर 1 (आधारभूत अभ्यास)",
      descEn: "Balanced Level 1 mixed MCQs across all subjects to build daily speed and accuracy.",
      descHi: "सभी विषयों के स्तर-1 के मिश्रित प्रश्न — दैनिक गति और सटीकता बढ़ाने के लिए।",
      difficulty: "LEVEL_1",
      questions: byDifficulty("LEVEL_1").slice(0, 12),
      durationMinutes: 15,
      scheduledDate: today,
    },
    {
      titleEn: "Daily Practice Set #2 · Level 2 (Intermediate Drill)",
      titleHi: "दैनिक अभ्यास सेट #2 · स्तर 2 (मध्यम अभ्यास)",
      descEn: "Step-up Level 2 MCQs covering aerodynamics, direction sense, IAF commands, and speed math.",
      descHi: "स्तर-2 के प्रश्न — वायुगतिकी, दिशा ज्ञान, IAF कमान और गणितीय कौशल।",
      difficulty: "LEVEL_2",
      questions: byDifficulty("LEVEL_2").slice(0, 12),
      durationMinutes: 15,
      scheduledDate: today,
    },
    {
      titleEn: "Daily Practice Set #3 · Level 3 (Cadet Challenge)",
      titleHi: "दैनिक अभ्यास सेट #3 · स्तर 3 (कैडेट चैलेंज)",
      descEn: "Higher-order Class 8–9 reasoning, Pythagoras, Ohm's law, voice, and IAF officer trivia.",
      descHi: "उच्च स्तर के तर्कशक्ति, पाइथागोरस, ओम का नियम और IAF अधिकारी ज्ञान के प्रश्न।",
      difficulty: "LEVEL_3",
      questions: byDifficulty("LEVEL_3").slice(0, 12),
      durationMinutes: 15,
      scheduledDate: today,
    },
  ];

  for (const dc of dailyConfigs) {
    const exam = await prisma.exam.create({
      data: {
        titleEn: dc.titleEn,
        titleHi: dc.titleHi,
        descriptionEn: dc.descEn,
        descriptionHi: dc.descHi,
        type: "DAILY",
        examTrack: "FOUNDATION_6_9",
        difficulty: dc.difficulty,
        durationMinutes: dc.durationMinutes,
        marksPerCorrect: 1,
        negativeMarks: 0,
        scheduledDate: dc.scheduledDate,
        isPublished: true,
      },
    });
    for (let i = 0; i < dc.questions.length; i++) {
      await prisma.examQuestion.create({
        data: {
          examId: exam.id,
          questionId: dc.questions[i].id,
          sectionName: dc.questions[i].subject,
          orderIndex: i,
        },
      });
    }
  }

  // 3. Sunday Full-Length Mock Tests
  const nextSunday = getNextSundayISO();

  const sundayMock1 = await prisma.exam.create({
    data: {
      titleEn: "Sunday Full-Length Mock Test #1 · IAF Foundation CBT",
      titleHi: "रविवार पूर्ण-लंबाई मॉक टेस्ट #1 · IAF फाउंडेशन CBT",
      descriptionEn:
        "Complete 36-question multi-section examination covering Mathematics, Science, English, Reasoning, GK, and IAF Awareness. +1 mark per correct answer, no negative marking.",
      descriptionHi:
        "गणित, विज्ञान, अंग्रेज़ी, तर्कशक्ति, सामान्य ज्ञान और वायु सेना जागरूकता पर आधारित 36 प्रश्नों की पूर्ण परीक्षा। सही उत्तर पर +1 अंक, कोई नकारात्मक अंकन नहीं।",
      type: "SUNDAY_MOCK",
      examTrack: "FOUNDATION_6_9",
      difficulty: "PROGRESSIVE",
      durationMinutes: 40,
      marksPerCorrect: 1,
      negativeMarks: 0,
      scheduledDate: nextSunday,
      isPublished: true,
    },
  });

  const sectionsOrder = ["MATH", "SCIENCE", "ENGLISH", "REASONING", "GK", "IAF_DEFENCE"];
  let idx1 = 0;
  for (const sec of sectionsOrder) {
    const secQs = bySubject(sec).slice(0, 6);
    for (const q of secQs) {
      await prisma.examQuestion.create({
        data: {
          examId: sundayMock1.id,
          questionId: q.id,
          sectionName: sec,
          orderIndex: idx1++,
        },
      });
    }
  }

  const sundayMock2 = await prisma.exam.create({
    data: {
      titleEn: "Sunday Full-Length Mock Test #2 · Progressive Sky Warrior",
      titleHi: "रविवार पूर्ण-लंबाई मॉक टेस्ट #2 · स्काई वॉरियर चैलेंज",
      descriptionEn:
        "Full 48-question comprehensive foundation assessment combining all levels (L1 → L3) across every subject.",
      descriptionHi:
        "सभी विषयों और सभी कठिनाई स्तरों (L1 → L3) को मिलाकर 48 प्रश्नों का संपूर्ण मूल्यांकन मॉक टेस्ट।",
      type: "SUNDAY_MOCK",
      examTrack: "FOUNDATION_6_9",
      difficulty: "PROGRESSIVE",
      durationMinutes: 50,
      marksPerCorrect: 1,
      negativeMarks: 0,
      scheduledDate: nextSunday,
      isPublished: true,
    },
  });

  let idx2 = 0;
  for (const sec of sectionsOrder) {
    const secQs = bySubject(sec);
    for (const q of secQs) {
      await prisma.examQuestion.create({
        data: {
          examId: sundayMock2.id,
          questionId: q.id,
          sectionName: sec,
          orderIndex: idx2++,
        },
      });
    }
  }

  console.log(`Seeded ${createdQuestions.length} base questions, 6 subject tests, 3 daily tests, and 2 Sunday mocks.`);
  await ensureHindiAndGrandMock();
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
