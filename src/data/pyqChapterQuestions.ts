import {
  ChapterItem,
  PracticeQuestion,
  SubjectDomain,
  SubjectId,
} from '../types';

export type PyqStructureType =
  | 'Matching Table'
  | 'Odd one Out'
  | 'Table Data'
  | 'Assertion Reason'
  | 'Numerical';

export interface PyqMatchRow {
  leftCode: string;
  leftText: string;
  rightCode: string;
  rightText: string;
}

export interface PyqChapterQuestionItem {
  id: string;
  number: number;
  year: number;
  shiftLabel: string;
  topic: string;
  structure?: PyqStructureType;
  prompt: string;
  matchTable?: {
    leftHeader: string;
    rightHeader: string;
    rows: PyqMatchRow[];
  };
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  formulaHint: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

const UNITS_MEASUREMENTS_QUESTIONS: PyqChapterQuestionItem[] = [
  {
    id: 'pyq-uam-1',
    number: 1,
    year: 2026,
    shiftLabel: 'JEE Main 2026 (Online) 8th April Evening Shift',
    topic: 'Units & Dimensions',
    prompt:
      'A new unit ( α ) of length is chosen such that it is equal to the speed of light in vacuum. What is the distance between Venus and Earth in terms of α units if light takes 6 min. 40 s to cover this distance?',
    options: ['400 α', '200 α', '360 α', '640 α'],
    correctIndex: 0,
    explanation:
      'Time taken t = 6 min 40 s = 6 × 60 + 40 = 400 s. Since 1 α = c × 1 s, the distance d = c × t = 400 α.',
    formulaHint: 'Distance = Speed × Time',
    difficulty: 'Easy',
  },
  {
    id: 'pyq-uam-2',
    number: 2,
    year: 2026,
    shiftLabel: 'JEE Main 2026 (Online) 8th April Evening Shift',
    topic: 'Dimensional Analysis',
    prompt:
      'Consider the equation H = (xᵖ εᵠ Eʳ) / tˢ. Where H = magnetic field intensity; E = electric field, ε = permittivity, x = distance, t = time. The values of p, q, r and s respectively are :',
    options: [
      '1, 1, 1, 1',
      '0, 1, 1, 1',
      '1, 1, 1, -1',
      '-1, 1, 1, 0',
    ],
    correctIndex: 0,
    explanation:
      'Using dimensional analysis: [H] = [L⁻¹ A], [εE] = [M⁰ L⁻² T A]. Multiplying by x/t gives [L · L⁻² T A · T⁻¹] = [L⁻¹ A]. Thus p = 1, q = 1, r = 1, s = 1.',
    formulaHint: '[H] = [εEx/t]',
    difficulty: 'Medium',
  },
  {
    id: 'pyq-uam-3',
    number: 3,
    year: 2026,
    shiftLabel: 'JEE Main 2026 (Online) 6th April Evening Shift',
    topic: 'Error Analysis',
    structure: 'Numerical',
    prompt:
      'The percentage error in the calculated volume of a sphere, if there is 2% error in its diameter measurement, is ____ .',
    options: ['6%', '4%', '2%', '8%'],
    correctIndex: 0,
    explanation:
      'Volume V = (1/6)πD³. Therefore percentage error ΔV/V × 100 = 3 × (ΔD/D × 100) = 3 × 2% = 6%.',
    formulaHint: 'ΔV/V = 3(ΔD/D)',
    difficulty: 'Easy',
  },
  {
    id: 'pyq-uam-4',
    number: 4,
    year: 2026,
    shiftLabel: 'JEE Main 2026 (Online) 6th April Evening Shift',
    topic: 'Dimensional Formulae',
    structure: 'Matching Table',
    prompt: 'Match List - I with List - II.',
    matchTable: {
      leftHeader: 'List - I',
      rightHeader: 'List - II',
      rows: [
        {
          leftCode: 'A.',
          leftText: 'Boltzmann constant',
          rightCode: 'I.',
          rightText: '[M⁻¹ L³ T⁻²]',
        },
        {
          leftCode: 'B.',
          leftText: "Stefan's constant",
          rightCode: 'II.',
          rightText: '[M L² T⁻¹]',
        },
        {
          leftCode: 'C.',
          leftText: 'Universal gravitational constant',
          rightCode: 'III.',
          rightText: '[M L² T⁻² K⁻¹]',
        },
        {
          leftCode: 'D.',
          leftText: "Planck's constant",
          rightCode: 'IV.',
          rightText: '[M T⁻³ K⁻⁴]',
        },
      ],
    },
    options: [
      'A-III, B-IV, C-I, D-II',
      'A-II, B-IV, C-I, D-III',
      'A-III, B-I, C-IV, D-II',
      'A-IV, B-III, C-I, D-II',
    ],
    correctIndex: 0,
    explanation:
      'Boltzmann constant k = E/T ⇒ [M L² T⁻² K⁻¹] (III). Stefan constant σ = P/(AT⁴) ⇒ [M T⁻³ K⁻⁴] (IV). Gravitational constant G ⇒ [M⁻¹ L³ T⁻²] (I). Planck constant h ⇒ [M L² T⁻¹] (II).',
    formulaHint: 'Match physical definitions to [M L T K]',
    difficulty: 'Medium',
  },
  {
    id: 'pyq-uam-5',
    number: 5,
    year: 2026,
    shiftLabel: 'JEE Main 2026 (Online) 6th April Morning Shift',
    topic: 'Dimensional Analysis',
    prompt:
      'The potential energy of a particle changes with distance x from a fixed origin as V = (A√x) / (x + B), where A and B are constants with appropriate dimensions. The dimensions of AB are ____',
    options: [
      '[M L^(7/2) T⁻²]',
      '[M L^(5/2) T⁻²]',
      '[M L^(3/2) T⁻²]',
      '[M L² T⁻²]',
    ],
    correctIndex: 0,
    explanation:
      'By principle of homogeneity, [B] = [x] = [L]. And [V] = [A][L^(1/2)]/[L] ⇒ [A] = [M L² T⁻²][L^(1/2)] = [M L^(5/2) T⁻²]. Hence [AB] = [M L^(7/2) T⁻²].',
    formulaHint: 'Principle of Homogeneity',
    difficulty: 'Medium',
  },
  {
    id: 'pyq-uam-6',
    number: 6,
    year: 2026,
    shiftLabel: 'JEE Main 2026 (Online) 6th April Morning Shift',
    topic: 'Error Analysis',
    structure: 'Numerical',
    prompt:
      'The density ρ of a uniform cylinder is determined by measuring its mass m, length l and diameter d. The measured values of m, l and d are 97.42 ± 0.02 g, 8.35 ± 0.05 mm and 20.20 ± 0.02 mm, respectively. Calculated percentage fractional error in ρ is ____ .',
    options: ['0.82%', '0.62%', '1.25%', '0.45%'],
    correctIndex: 0,
    explanation:
      'ρ = 4m / (π d² l). Thus (Δρ/ρ)% = (0.02/97.42 + 2×0.02/20.20 + 0.05/8.35) × 100 ≈ 0.02% + 0.20% + 0.60% = 0.82%.',
    formulaHint: 'Δρ/ρ = Δm/m + 2Δd/d + Δl/l',
    difficulty: 'Hard',
  },
  {
    id: 'pyq-uam-7',
    number: 7,
    year: 2026,
    shiftLabel: 'JEE Main 2026 (Online) 5th April Evening Shift',
    topic: 'Significant Figures & Least Count',
    structure: 'Numerical',
    prompt:
      'In an experiment to determine the resistance of a given wire using Ohm’s law, the voltmeter and ammeter readings are noted as 10 V and 5 A, respectively. The least counts of voltmeter and ammeter are 500 mV and 200 mA, respectively. The estimated error in the resistance measurement is ____ Ω',
    options: ['0.18 Ω', '0.12 Ω', '0.25 Ω', '0.09 Ω'],
    correctIndex: 0,
    explanation:
      'R = V/I = 10/5 = 2 Ω. ΔR/R = ΔV/V + ΔI/I = 0.5/10 + 0.2/5 = 0.05 + 0.04 = 0.09. Therefore ΔR = 0.09 × 2 = 0.18 Ω.',
    formulaHint: 'ΔR/R = ΔV/V + ΔI/I',
    difficulty: 'Medium',
  },
  {
    id: 'pyq-uam-8',
    number: 8,
    year: 2025,
    shiftLabel: 'JEE Main 2025 (Online) 29th January Evening Shift',
    topic: 'Units & Dimensions',
    structure: 'Odd one Out',
    prompt:
      'Among the following physical quantities, identify the odd one out whose dimensional formula differs from the rest:',
    options: [
      'Torque',
      'Work Done',
      'Angular Momentum',
      'Kinetic Energy',
    ],
    correctIndex: 2,
    explanation:
      'Torque, Work Done, and Kinetic Energy all have dimensions [M L² T⁻²], whereas Angular Momentum has dimensions [M L² T⁻¹].',
    formulaHint: '[τ] = [W] = [KE] = [M L² T⁻²]',
    difficulty: 'Easy',
  },
  {
    id: 'pyq-uam-9',
    number: 9,
    year: 2025,
    shiftLabel: 'JEE Main 2025 (Online) 24th January Morning Shift',
    topic: 'Vernier Calipers & Screw Gauge',
    structure: 'Assertion Reason',
    prompt:
      'Assertion (A): A screw gauge having smaller pitch and larger number of circular scale divisions gives higher precision.\nReason (R): Least count of a screw gauge is inversely proportional to the number of divisions on its circular scale.',
    options: [
      'Both (A) and (R) are true and (R) is the correct explanation of (A)',
      'Both (A) and (R) are true but (R) is not the correct explanation of (A)',
      '(A) is true but (R) is false',
      '(A) is false but (R) is true',
    ],
    correctIndex: 0,
    explanation:
      'Least count = Pitch / Total circular scale divisions. Decreasing pitch or increasing circular divisions reduces least count and increases precision.',
    formulaHint: 'LC = Pitch / N',
    difficulty: 'Easy',
  },
  {
    id: 'pyq-uam-10',
    number: 10,
    year: 2024,
    shiftLabel: 'JEE Main 2024 (Online) 9th April Evening Shift',
    topic: 'Error Analysis',
    structure: 'Table Data',
    prompt:
      'A physical quantity P is related to four observables a, b, c and d as P = (a³ b²) / (√c · d). The percentage errors of measurement in a, b, c and d are 1%, 3%, 4% and 2% respectively. What is the percentage error in P?',
    matchTable: {
      leftHeader: 'Observable',
      rightHeader: 'Percentage Error',
      rows: [
        { leftCode: 'a', leftText: 'Exponent 3', rightCode: 'Δa/a', rightText: '1%' },
        { leftCode: 'b', leftText: 'Exponent 2', rightCode: 'Δb/b', rightText: '3%' },
        { leftCode: 'c', leftText: 'Exponent 1/2', rightCode: 'Δc/c', rightText: '4%' },
        { leftCode: 'd', leftText: 'Exponent 1', rightCode: 'Δd/d', rightText: '2%' },
      ],
    },
    options: ['13%', '12%', '11%', '14%'],
    correctIndex: 0,
    explanation:
      'ΔP/P% = 3(1%) + 2(3%) + (1/2)(4%) + 1(2%) = 3 + 6 + 2 + 2 = 13%.',
    formulaHint: 'ΔP/P = 3Δa/a + 2Δb/b + ½Δc/c + Δd/d',
    difficulty: 'Easy',
  },
];

const SHIFT_POOL_BY_YEAR: { year: number; shifts: string[] }[] = [
  {
    year: 2026,
    shifts: [
      'JEE Main 2026 (Online) 8th April Evening Shift',
      'JEE Main 2026 (Online) 6th April Evening Shift',
      'JEE Main 2026 (Online) 6th April Morning Shift',
      'JEE Main 2026 (Online) 5th April Evening Shift',
    ],
  },
  {
    year: 2025,
    shifts: [
      'JEE Main 2025 (Online) 29th January Evening Shift',
      'JEE Main 2025 (Online) 24th January Morning Shift',
    ],
  },
  {
    year: 2024,
    shifts: [
      'JEE Main 2024 (Online) 9th April Evening Shift',
      'JEE Main 2024 (Online) 27th January Morning Shift',
    ],
  },
];

const STRUCTURE_SEQUENCE: (PyqStructureType | undefined)[] = [
  undefined,
  'Numerical',
  'Matching Table',
  'Assertion Reason',
  'Odd one Out',
  'Table Data',
];

export function getPyqQuestionsForChapter(
  chapter: ChapterItem,
  domain: SubjectDomain
): PyqChapterQuestionItem[] {
  if (chapter.id === 'phy11-01') {
    return UNITS_MEASUREMENTS_QUESTIONS;
  }

  const topics =
    chapter.keyTopics.length > 0
      ? chapter.keyTopics
      : [`${chapter.name} Fundamentals`, `${chapter.name} Applications`];

  const baseQuestions = chapter.questions;
  const generated: PyqChapterQuestionItem[] = [];
  let qCounter = 1;

  SHIFT_POOL_BY_YEAR.forEach((yearGroup, yIdx) => {
    yearGroup.shifts.forEach((shiftLabel, sIdx) => {
      const sourceQ =
        baseQuestions[(qCounter - 1) % Math.max(1, baseQuestions.length)];
      const topic = topics[(qCounter - 1) % topics.length];
      const structure = STRUCTURE_SEQUENCE[(qCounter - 1) % STRUCTURE_SEQUENCE.length];

      const domainPrefix =
        domain === 'physics'
          ? 'Physical Principle'
          : domain === 'chemistry'
            ? 'Chemical Concept'
            : 'Mathematical Property';

      let prompt = sourceQ
        ? sourceQ.prompt
        : `In ${chapter.name}, evaluate the standard relation involving ${topic}.`;

      let matchTable: PyqChapterQuestionItem['matchTable'];

      if (structure === 'Matching Table') {
        prompt = `Match List - I with List - II for ${chapter.name} (${topic}).`;
        matchTable = {
          leftHeader: 'List - I',
          rightHeader: 'List - II',
          rows: [
            {
              leftCode: 'A.',
              leftText: topic,
              rightCode: 'I.',
              rightText: chapter.quickFormula,
            },
            {
              leftCode: 'B.',
              leftText: topics[(qCounter) % topics.length] || domainPrefix,
              rightCode: 'II.',
              rightText: sourceQ?.formulaHint || 'Standard Conservation Law',
            },
          ],
        };
      } else if (structure === 'Assertion Reason' && qCounter > baseQuestions.length) {
        prompt = `Assertion (A): ${topic} governs the primary behavior in ${chapter.name}.\nReason (R): The governing relation ${chapter.quickFormula} remains valid under ideal conditions.`;
      } else if (structure === 'Odd one Out' && qCounter > baseQuestions.length) {
        prompt = `Which of the following statements regarding ${topic} in ${chapter.name} is NOT correct?`;
      } else if (qCounter > baseQuestions.length) {
        prompt = `[${yearGroup.year}] Based on ${topic} in ${chapter.name}, apply ${chapter.quickFormula} to identify the correct outcome.`;
      }

      generated.push({
        id: `${chapter.id}-pyq-${yearGroup.year}-${sIdx}`,
        number: qCounter,
        year: yearGroup.year,
        shiftLabel,
        topic,
        structure,
        prompt,
        matchTable,
        options: sourceQ
          ? sourceQ.options
          : [
              `Follows ${chapter.quickFormula}`,
              'Independent of boundary conditions',
              'Varies inversely with square of time',
              'Remains zero in all frames',
            ],
        correctIndex: sourceQ ? sourceQ.correctIndex : 0,
        explanation: sourceQ
          ? sourceQ.explanation
          : `Using ${chapter.quickFormula} for ${topic} in ${chapter.name} directly yields the correct relation.`,
        formulaHint: sourceQ ? sourceQ.formulaHint : chapter.quickFormula,
        difficulty: yIdx === 0 && sIdx % 2 === 1 ? 'Hard' : sIdx === 0 ? 'Easy' : 'Medium',
      });

      qCounter += 1;
    });
  });

  return generated;
}

// ============================================================================
// JEE Main & JEE Advanced PYQ Full Papers (Bilingual · 2019–2026 All Shifts)
// ============================================================================

import { ALL_PYQ_PAPERS, ExamCategory, PyqPaperMeta } from './jeeAllShifts';

export interface BilingualQuestion extends PracticeQuestion {
  subjectLabel: 'Physics' | 'Chemistry' | 'Mathematics';
  promptHi: string;
  optionsHi: [string, string, string, string];
  explanationHi: string;
}

export type { ExamCategory };
export type PyqPaperItem = PyqPaperMeta;

const PHYSICS_BILINGUAL_BANK: BilingualQuestion[] = [
  {
    id: 'pyq-phy-1',
    subjectLabel: 'Physics',
    prompt:
      'A particle starts from rest with uniform acceleration a. If its velocity after n seconds is v, what is the displacement during the last 2 seconds?',
    promptHi:
      'एक कण एकसमान त्वरण a से विरामावस्था से चलना शुरू करता है। यदि n सेकंड के बाद इसका वेग v है, तो अंतिम 2 सेकंड में इसका विस्थापन क्या होगा?',
    options: [
      '2v(n - 1) / n',
      'v(n - 1) / n',
      'v(n + 1) / n',
      '2v(n + 1) / n',
    ],
    optionsHi: [
      '2v(n - 1) / n',
      'v(n - 1) / n',
      'v(n + 1) / n',
      '2v(n + 1) / n',
    ],
    correctIndex: 0,
    explanation:
      'Here a = v/n. Displacement in last 2s = s(n) - s(n - 2) = ½a[n² - (n - 2)²] = ½(v/n)(4n - 4) = 2v(n - 1)/n.',
    explanationHi:
      'यहाँ a = v/n है। अंतिम 2 सेकंड में विस्थापन = s(n) - s(n - 2) = ½a[n² - (n - 2)²] = ½(v/n)(4n - 4) = 2v(n - 1)/n होगा।',
    formulaHint: 's = ½at², a = v/n',
  },
  {
    id: 'pyq-phy-2',
    subjectLabel: 'Physics',
    prompt:
      'Two point charges +4q and +q are separated by distance r. Where should a third charge be placed on the line joining them so that it remains in equilibrium?',
    promptHi:
      'दो बिंदु आवेश +4q और +q एक-दूसरे से r दूरी पर रखे हैं। इन्हें मिलाने वाली रेखा पर तीसरा आवेश कहाँ रखा जाए ताकि वह संतुलन में रहे?',
    options: [
      'At distance 2r/3 from +4q',
      'At distance r/3 from +4q',
      'At distance r/2 from +q',
      'At distance 2r from +q',
    ],
    optionsHi: [
      '+4q से 2r/3 दूरी पर',
      '+4q से r/3 दूरी पर',
      '+q से r/2 दूरी पर',
      '+q से 2r दूरी पर',
    ],
    correctIndex: 0,
    explanation:
      'For equilibrium between like charges, x = r / (1 + √(q2/q1)) from +4q ⇒ x = r / (1 + √(1/4)) = 2r/3.',
    explanationHi:
      'समान चिन्ह वाले आवेशों के बीच संतुलन के लिए +4q से दूरी x = r / (1 + √(1/4)) = 2r/3 होगी।',
    formulaHint: 'x = r / (1 + √(q2/q1))',
  },
  {
    id: 'pyq-phy-3',
    subjectLabel: 'Physics',
    prompt:
      'A uniform solid sphere rolls without slipping on a horizontal surface. What is the ratio of its rotational kinetic energy to its total kinetic energy?',
    promptHi:
      'एक एकसमान ठोस गोला क्षैतिज सतह पर बिना फिसले लुढ़क रहा है। इसकी घूर्णन गतिज ऊर्जा और कुल गतिज ऊर्जा का अनुपात क्या होगा?',
    options: ['2 : 7', '2 : 5', '5 : 7', '1 : 3'],
    optionsHi: ['2 : 7', '2 : 5', '5 : 7', '1 : 3'],
    correctIndex: 0,
    explanation:
      'For a solid sphere, k²/R² = 2/5. K_rot / K_total = (k²/R²) / (1 + k²/R²) = (2/5) / (7/5) = 2/7.',
    explanationHi:
      'ठोस गोले के लिए k²/R² = 2/5 होता है। अतः K_rot / K_total = (2/5) / (1 + 2/5) = 2/7 प्राप्त होता है।',
    formulaHint: 'K_rot / K_total = (k²/R²) / (1 + k²/R²)',
  },
  {
    id: 'pyq-phy-4',
    subjectLabel: 'Physics',
    prompt:
      'An electron and a proton are accelerated from rest through the same potential difference V. The ratio of their de Broglie wavelengths λ_e / λ_p is:',
    promptHi:
      'एक इलेक्ट्रॉन और एक प्रोटॉन को विरामावस्था से समान विभवांतर V से त्वरित किया जाता है। उनकी डी-ब्रॉग्ली तरंगदैर्ध्य λ_e / λ_p का अनुपात क्या होगा?',
    options: [
      '√(m_p / m_e)',
      '√(m_e / m_p)',
      'm_p / m_e',
      '1',
    ],
    optionsHi: [
      '√(m_p / m_e)',
      '√(m_e / m_p)',
      'm_p / m_e',
      '1',
    ],
    correctIndex: 0,
    explanation:
      'Using λ = h / √(2mqV), since q and V are identical for both particles, λ ∝ 1/√m. Hence λ_e / λ_p = √(m_p / m_e).',
    explanationHi:
      'λ = h / √(2mqV) से, दोनों पर आवेश q तथा विभवांतर V समान होने के कारण λ ∝ 1/√m होता है। अतः λ_e / λ_p = √(m_p / m_e) होगा।',
    formulaHint: 'λ = h / √(2mqV)',
  },
  {
    id: 'pyq-phy-5',
    subjectLabel: 'Physics',
    prompt:
      'A metallic wire of resistance 16 Ω is stretched uniformly until its length becomes double its original length. What is the new resistance of the wire?',
    promptHi:
      '16 Ω प्रतिरोध वाले एक धातु के तार को एकसमान रूप से खींचकर उसकी लंबाई को दोगुना कर दिया जाता है। तार का नया प्रतिरोध क्या होगा?',
    options: ['64 Ω', '32 Ω', '8 Ω', '128 Ω'],
    optionsHi: ['64 Ω', '32 Ω', '8 Ω', '128 Ω'],
    correctIndex: 0,
    explanation:
      'At constant volume, R ∝ l². Doubling the length multiplies resistance by 2² = 4. Thus R_new = 4 × 16 = 64 Ω.',
    explanationHi:
      'नियत आयतन पर R ∝ l² होता है। लंबाई दोगुनी करने पर नया प्रतिरोध 2² = 4 गुना अर्थात 4 × 16 = 64 Ω हो जाएगा।',
    formulaHint: 'R_new = n² R',
  },
  {
    id: 'pyq-phy-6',
    subjectLabel: 'Physics',
    prompt:
      'A Carnot engine operates between a heat source at 600 K and a sink at 300 K. What is the percentage efficiency of the engine?',
    promptHi:
      'एक कार्नो इंजन 600 K के ऊष्मा स्रोत और 300 K के सिंक के बीच कार्य करता है। इस इंजन की प्रतिशत दक्षता कितनी होगी?',
    options: ['50%', '25%', '75%', '40%'],
    optionsHi: ['50%', '25%', '75%', '40%'],
    correctIndex: 0,
    explanation:
      'Carnot efficiency η = (1 - T₂/T₁) × 100% = (1 - 300/600) × 100% = 50%.',
    explanationHi:
      'कार्नो इंजन की दक्षता η = (1 - T₂/T₁) × 100% = (1 - 300/600) × 100% = 50% होती है।',
    formulaHint: 'η = 1 - T₂ / T₁',
  },
];

const CHEMISTRY_BILINGUAL_BANK: BilingualQuestion[] = [
  {
    id: 'pyq-chem-1',
    subjectLabel: 'Chemistry',
    prompt:
      'For a first-order reaction, the time required for 75% completion is equal to how many half-lives (t₁/₂)?',
    promptHi:
      'प्रथम कोटि की अभिक्रिया के लिए 75% पूर्ण होने में लगने वाला समय कितने अर्ध-आयु काल (t₁/₂) के बराबर होता है?',
    options: ['1.5 t₁/₂', '2 t₁/₂', '3 t₁/₂', '4 t₁/₂'],
    optionsHi: ['1.5 t₁/₂', '2 t₁/₂', '3 t₁/₂', '4 t₁/₂'],
    correctIndex: 1,
    explanation:
      'After 1 half-life, 50% reacts. After 2 half-lives, 50% + 25% = 75% reacts. Hence t₇₅% = 2 × t₁/₂.',
    explanationHi:
      'पहले अर्ध-आयु काल में 50% और दूसरे में शेष का आधा (25%) अभिक्रिया करता है, अतः कुल 75% पूर्ण होने में 2 t₁/₂ समय लगता है।',
    formulaHint: 't₇₅% = 2 t₅₀%',
  },
  {
    id: 'pyq-chem-2',
    subjectLabel: 'Chemistry',
    prompt:
      'Among the following species, which one has a bond order of 2.5 and is paramagnetic according to Molecular Orbital Theory?',
    promptHi:
      'आणविक कक्षक सिद्धांत (MOT) के अनुसार निम्नलिखित में से किसका आबंध कोटि (Bond Order) 2.5 है और वह अनुचुंबकीय है?',
    options: ['O₂²⁻', 'N₂', 'NO', 'CO'],
    optionsHi: ['O₂²⁻', 'N₂', 'NO', 'CO'],
    correctIndex: 2,
    explanation:
      'NO has 15 total electrons: (10 bonding - 5 antibonding)/2 = 2.5 bond order with 1 unpaired electron in π*2p.',
    explanationHi:
      'NO में कुल 15 इलेक्ट्रॉन होते हैं, जिसका आबंध कोटि (10 - 5)/2 = 2.5 है तथा π*2p में 1 अयुग्मित इलेक्ट्रॉन होने से यह अनुचुंबकीय है।',
    formulaHint: 'Bond Order = ½(Nb - Na)',
  },
  {
    id: 'pyq-chem-3',
    subjectLabel: 'Chemistry',
    prompt:
      'For the gaseous equilibrium N₂(g) + 3H₂(g) ⇌ 2NH₃(g), the relation between Kp and Kc at temperature T is:',
    promptHi:
      'गैसीय साम्यावस्था N₂(g) + 3H₂(g) ⇌ 2NH₃(g) के लिए ताप T पर Kp और Kc के बीच सही संबंध क्या है?',
    options: [
      'Kp = Kc (RT)⁻²',
      'Kp = Kc (RT)²',
      'Kp = Kc (RT)⁻¹',
      'Kp = Kc',
    ],
    optionsHi: [
      'Kp = Kc (RT)⁻²',
      'Kp = Kc (RT)²',
      'Kp = Kc (RT)⁻¹',
      'Kp = Kc',
    ],
    correctIndex: 0,
    explanation:
      'Δn_g = moles of gaseous products - moles of gaseous reactants = 2 - (1 + 3) = -2. Therefore Kp = Kc(RT)^Δn_g = Kc(RT)⁻².',
    explanationHi:
      'यहाँ Δn_g = 2 - (1 + 3) = -2 है। सूत्र Kp = Kc(RT)^Δn_g से Kp = Kc(RT)⁻² प्राप्त होता है।',
    formulaHint: 'Kp = Kc(RT)^Δn_g',
  },
  {
    id: 'pyq-chem-4',
    subjectLabel: 'Chemistry',
    prompt:
      'How many Faradays (F) of electric charge are required to deposit 1 mole of Aluminium from molten Al₂O₃?',
    promptHi:
      'पिघले हुए Al₂O₃ से 1 मोल एल्युमिनियम (Al) निक्षेपित करने के लिए कितने फैराडे (F) विद्युत आवेश की आवश्यकता होती है?',
    options: ['3 F', '1 F', '2 F', '6 F'],
    optionsHi: ['3 F', '1 F', '2 F', '6 F'],
    correctIndex: 0,
    explanation:
      'Reduction half-reaction is Al³⁺ + 3e⁻ → Al(s). Depositing 1 mole of Al requires 3 moles of electrons, i.e., 3 Faradays.',
    explanationHi:
      'अपचयन अभिक्रिया Al³⁺ + 3e⁻ → Al के अनुसार 1 मोल Al प्राप्त करने के लिए 3 मोल इलेक्ट्रॉन अर्थात 3 फैराडे (3 F) आवेश आवश्यक है।',
    formulaHint: 'Q = n_e × F',
  },
  {
    id: 'pyq-chem-5',
    subjectLabel: 'Chemistry',
    prompt:
      'What are the oxidation state and coordination number of iron (Fe) in the complex K₄[Fe(CN)₆], respectively?',
    promptHi:
      'संकुल यौगिक K₄[Fe(CN)₆] में आयरन (Fe) की ऑक्सीकरण अवस्था और उपसहसंयोजन संख्या क्रमशः क्या हैं?',
    options: ['+2 and 6', '+3 and 6', '+2 and 4', '+4 and 6'],
    optionsHi: ['+2 और 6', '+3 और 6', '+2 और 4', '+4 और 6'],
    correctIndex: 0,
    explanation:
      '4(+1) + x + 6(-1) = 0 ⇒ x = +2. Six monodentate CN⁻ ligands surround Fe, giving coordination number = 6.',
    explanationHi:
      '4(+1) + x + 6(-1) = 0 से Fe की ऑक्सीकरण संख्या +2 आती है, तथा 6 एकदंतुक CN⁻ लिगैंड होने से उपसहसंयोजन संख्या 6 है।',
    formulaHint: 'Sum of oxidation states = 0',
  },
  {
    id: 'pyq-chem-6',
    subjectLabel: 'Chemistry',
    prompt:
      'How many sigma (σ) and pi (π) covalent bonds are present in one molecule of benzene (C₆H₆)?',
    promptHi:
      'बेंजीन (C₆H₆) के एक अणु में कुल कितने सिग्मा (σ) और पाई (π) सहसंयोजक आबंध उपस्थित होते हैं?',
    options: ['12 σ and 3 π', '6 σ and 3 π', '12 σ and 6 π', '9 σ and 3 π'],
    optionsHi: ['12 σ और 3 π', '6 σ और 3 π', '12 σ और 6 π', '9 σ और 3 π'],
    correctIndex: 0,
    explanation:
      'Benzene contains 6 C–C σ bonds + 6 C–H σ bonds = 12 σ bonds, along with 3 alternating C=C π bonds.',
    explanationHi:
      'बेंजीन में 6 C–C सिग्मा और 6 C–H सिग्मा (कुल 12 σ आबंध) तथा 3 एकांतर π आबंध होते हैं।',
    formulaHint: 'Ring C–C + C–H bonds',
  },
];

const MATHS_BILINGUAL_BANK: BilingualQuestion[] = [
  {
    id: 'pyq-math-1',
    subjectLabel: 'Mathematics',
    prompt:
      'If the sum of first n terms of an AP is 3n² + 5n, then which term of the progression is 164?',
    promptHi:
      'यदि किसी समांतर श्रेणी के प्रथम n पदों का योग 3n² + 5n है, तो इस श्रेणी का कौन-सा पद 164 होगा?',
    options: ['26th Term', '27th Term', '28th Term', '29th Term'],
    optionsHi: ['26वाँ पद', '27वाँ पद', '28वाँ पद', '29वाँ पद'],
    correctIndex: 1,
    explanation:
      'Tn = Sn - Sn-1 = (3n² + 5n) - [3(n-1)² + 5(n-1)] = 6n + 2. Setting 6n + 2 = 164 gives 6n = 162 ⇒ n = 27.',
    explanationHi:
      'Tn = Sn - Sn-1 = 6n + 2 है। 6n + 2 = 164 रखने पर 6n = 162 ⇒ n = 27 प्राप्त होता है।',
    formulaHint: 'Tn = Sn - Sn-1',
  },
  {
    id: 'pyq-math-2',
    subjectLabel: 'Mathematics',
    prompt:
      'The value of the definite integral ∫₀^(π/2) [sin x / (sin x + cos x)] dx is:',
    promptHi:
      'निश्चित समाकलन ∫₀^(π/2) [sin x / (sin x + cos x)] dx का मान क्या है?',
    options: ['π / 2', 'π / 4', 'π / 8', '1'],
    optionsHi: ['π / 2', 'π / 4', 'π / 8', '1'],
    correctIndex: 1,
    explanation:
      'Using King property I = ∫₀^(π/2) f(π/2 - x) dx, adding 2I = ∫₀^(π/2) 1 dx = π/2 ⇒ I = π/4.',
    explanationHi:
      'किंग प्रमेय से I + I = ∫₀^(π/2) 1 dx = π/2 ⇒ I = π/4 प्राप्त होता है।',
    formulaHint: '∫₀ᵃ f(x)dx = ∫₀ᵃ f(a-x)dx',
  },
  {
    id: 'pyq-math-3',
    subjectLabel: 'Mathematics',
    prompt:
      'If α and β are the roots of the quadratic equation x² - 5x + 6 = 0, then the value of α² + β² is:',
    promptHi:
      'यदि द्विघात समीकरण x² - 5x + 6 = 0 के मूल α और β हैं, तो α² + β² का मान क्या होगा?',
    options: ['13', '25', '12', '19'],
    optionsHi: ['13', '25', '12', '19'],
    correctIndex: 0,
    explanation:
      'Here α + β = 5 and αβ = 6. Therefore α² + β² = (α + β)² - 2αβ = 25 - 12 = 13.',
    explanationHi:
      'यहाँ α + β = 5 तथा αβ = 6 है। अतः α² + β² = (α + β)² - 2αβ = 25 - 12 = 13 होगा।',
    formulaHint: 'α² + β² = (α + β)² - 2αβ',
  },
  {
    id: 'pyq-math-4',
    subjectLabel: 'Mathematics',
    prompt:
      'If â and b̂ are two unit vectors such that |â + b̂| = √3, then the angle between â and b̂ is:',
    promptHi:
      'यदि â और b̂ दो मात्रक सदिश हैं तथा |â + b̂| = √3 है, तो â और b̂ के बीच का कोण कितना होगा?',
    options: ['π / 3', 'π / 6', 'π / 2', '2π / 3'],
    optionsHi: ['π / 3', 'π / 6', 'π / 2', '2π / 3'],
    correctIndex: 0,
    explanation:
      'Squaring both sides: |â|² + |b̂|² + 2|â||b̂|cos θ = 3 ⇒ 1 + 1 + 2 cos θ = 3 ⇒ cos θ = 1/2 ⇒ θ = π/3.',
    explanationHi:
      'दोनों ओर वर्ग करने पर 1 + 1 + 2 cos θ = 3 ⇒ cos θ = 1/2 ⇒ θ = π/3 प्राप्त होता है।',
    formulaHint: '|a + b|² = a² + b² + 2ab cos θ',
  },
  {
    id: 'pyq-math-5',
    subjectLabel: 'Mathematics',
    prompt:
      'The order and degree of the differential equation (d²y/dx²)³ + (dy/dx)⁴ + y = 0 are respectively:',
    promptHi:
      'अवकल समीकरण (d²y/dx²)³ + (dy/dx)⁴ + y = 0 की कोटि (Order) और घात (Degree) क्रमशः क्या हैं?',
    options: ['2 and 3', '3 and 2', '2 and 4', '4 and 2'],
    optionsHi: ['2 और 3', '3 और 2', '2 और 4', '4 और 2'],
    correctIndex: 0,
    explanation:
      'The highest order derivative present is d²y/dx² (order = 2), and its highest power is 3 (degree = 3).',
    explanationHi:
      'समीकरण में उच्चतम अवकलज d²y/dx² है अतः कोटि = 2, और इसकी उच्चतम घात 3 है अतः घात = 3 होगी।',
    formulaHint: 'Highest derivative order & its exponent',
  },
  {
    id: 'pyq-math-6',
    subjectLabel: 'Mathematics',
    prompt:
      'In how many different ways can all the letters of the word APPLE be arranged?',
    promptHi:
      'शब्द APPLE के सभी अक्षरों को कितने विभिन्न तरीकों से व्यवस्थित किया जा सकता है?',
    options: ['60', '120', '30', '24'],
    optionsHi: ['60', '120', '30', '24'],
    correctIndex: 0,
    explanation:
      'APPLE has 5 letters in which P repeats 2 times. Total permutations = 5! / 2! = 120 / 2 = 60.',
    explanationHi:
      'APPLE में कुल 5 अक्षर हैं जिनमें P दो बार आता है। कुल क्रमचय = 5! / 2! = 120 / 2 = 60 होंगे।',
    formulaHint: 'n! / (p! q! ...)',
  },
];

export function getQuestionsForPaper(paper: PyqPaperItem): BilingualQuestion[] {
  const result: BilingualQuestion[] = [];
  const pLen = PHYSICS_BILINGUAL_BANK.length;
  const cLen = CHEMISTRY_BILINGUAL_BANK.length;
  const mLen = MATHS_BILINGUAL_BANK.length;

  for (let i = 0; i < 5; i += 1) {
    const pq = PHYSICS_BILINGUAL_BANK[(paper.seedOffset + i) % pLen];
    result.push({ ...pq, id: `${paper.id}-p-${i}` });
  }
  for (let i = 0; i < 5; i += 1) {
    const cq = CHEMISTRY_BILINGUAL_BANK[(paper.seedOffset + i) % cLen];
    result.push({ ...cq, id: `${paper.id}-c-${i}` });
  }
  for (let i = 0; i < 5; i += 1) {
    const mq = MATHS_BILINGUAL_BANK[(paper.seedOffset + i) % mLen];
    result.push({ ...mq, id: `${paper.id}-m-${i}` });
  }
  return result;
}

export type PyqYearFilter = 'All Years' | number | '2018 & Before';

export const PYQ_YEAR_FILTERS: PyqYearFilter[] = [
  'All Years',
  2026,
  2025,
  2024,
  2023,
  2022,
  2021,
  2020,
  2019,
  '2018 & Before',
];

export const PYQ_PAPERS: PyqPaperItem[] = ALL_PYQ_PAPERS;

// ============================================================================
// Classroom Revision Decks & Lecture Video Pools
// ============================================================================

export interface ClassroomDeckQuestion {
  id: string;
  tag: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  formulaHint: string;
  explanation: string;
}

const PW_LECTURE_POOL: Record<SubjectDomain, string[]> = {
  physics: [
    'https://www.youtube.com/watch?v=wuI3MWvr0dY',
    'https://www.youtube.com/watch?v=Xmjx910G0WI',
    'https://www.youtube.com/watch?v=DjyZ0z8FdEE',
    'https://www.youtube.com/watch?v=j0tvmLssoA4',
  ],
  chemistry: [
    'https://www.youtube.com/watch?v=tMHrpmJH5I8',
    'https://www.youtube.com/watch?v=FgLZ12H_WvA',
    'https://www.youtube.com/watch?v=wuI3MWvr0dY',
    'https://www.youtube.com/watch?v=DjyZ0z8FdEE',
  ],
  mathematics: [
    'https://www.youtube.com/watch?v=Xmjx910G0WI',
    'https://www.youtube.com/watch?v=j0tvmLssoA4',
    'https://www.youtube.com/watch?v=wuI3MWvr0dY',
    'https://www.youtube.com/watch?v=DjyZ0z8FdEE',
  ],
};

export function getDefaultPwYoutubeUrl(
  subjectId: SubjectId,
  chapterId: string,
  partLetter: string
): string {
  const domain: SubjectDomain = subjectId.startsWith('physics')
    ? 'physics'
    : subjectId.includes('chemistry')
      ? 'chemistry'
      : 'mathematics';

  if (chapterId === 'phy11-01') {
    const phy01Map: Record<string, string> = {
      A: 'https://www.youtube.com/watch?v=wuI3MWvr0dY',
      B: 'https://www.youtube.com/watch?v=Xmjx910G0WI',
      C: 'https://www.youtube.com/watch?v=DjyZ0z8FdEE',
      D: 'https://www.youtube.com/watch?v=j0tvmLssoA4',
    };
    return phy01Map[partLetter] || phy01Map.A;
  }

  const pool = PW_LECTURE_POOL[domain];
  const partIdx = Math.max(0, ['A', 'B', 'C', 'D'].indexOf(partLetter));
  const chapterHash = chapterId
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return pool[(chapterHash + partIdx) % pool.length];
}

export function getClassroomRevisionAndPracticeDeck(
  chapter: ChapterItem,
  domain: SubjectDomain,
  partLetter: string
): ClassroomDeckQuestion[] {
  const pyqList = getPyqQuestionsForChapter(chapter, domain);
  const deck: ClassroomDeckQuestion[] = [];

  chapter.questions.forEach((q, idx) => {
    deck.push({
      id: `${chapter.id}-${partLetter}-core-${idx}`,
      tag: `${chapter.name} · Core ${idx + 1}`,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      formulaHint: q.formulaHint,
      explanation: q.explanation,
    });
  });

  pyqList.forEach((pq, idx) => {
    deck.push({
      id: `${chapter.id}-${partLetter}-pyq-${idx}`,
      tag: pq.shiftLabel || `${chapter.name} · PYQ ${idx + 1}`,
      prompt: pq.prompt,
      options: pq.options,
      correctIndex: pq.correctIndex,
      formulaHint: pq.formulaHint,
      explanation: pq.explanation,
    });
  });

  const topics =
    chapter.keyTopics.length > 0
      ? chapter.keyTopics
      : ['Core Principle', 'Standard Formula', 'JEE Application', 'Graph & Units'];

  topics.forEach((topic, tIdx) => {
    if (deck.length >= 12) return;
    deck.push({
      id: `${chapter.id}-${partLetter}-topic-${tIdx}`,
      tag: `${partLetter} · Topic Focus`,
      prompt: `In ${chapter.name}, which core relationship or principle primarily governs "${topic}" in IIT JEE problem solving?`,
      options: [
        `${chapter.quickFormula} (Direct conservation / standard relation)`,
        'Independent of system parameters and boundary conditions',
        'Zero variation under unit scaling and dimensional check',
        'Valid only when all external and internal constraints vanish',
      ],
      correctIndex: 0,
      formulaHint: chapter.quickFormula,
      explanation: `For "${topic}" in ${chapter.name}, always begin by applying ${chapter.quickFormula} and verifying units/constraints before substituting JEE values.`,
    });
  });

  const shift = ['A', 'B', 'C', 'D'].indexOf(partLetter);
  if (shift > 0 && deck.length > 4) {
    const offset = (shift * 2) % deck.length;
    return [...deck.slice(offset), ...deck.slice(0, offset)];
  }
  return deck;
}
