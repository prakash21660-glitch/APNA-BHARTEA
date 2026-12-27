/**
 * Converts English questions & explanations into natural, meaning-preserving Hinglish:
 * - Technical terms, physical quantities, formulas, units, and symbols stay in English.
 * - Connecting & helper words (सहायक शब्द जैसे है, था, करना, के लिए, में, और, से, यदि, तो)
 *   are in Devanagari Hindi with natural Hindi sentence structure and clean word spacing.
 * - Never performs naive word-by-word swaps that could alter a question's meaning.
 */

const EXACT_HINGLISH_MAP: Record<string, string> = {
  // --- Units & Measurements PYQs (phy11-01) ---
  'A new unit ( α ) of length is chosen such that it is equal to the speed of light in vacuum. What is the distance between Venus and Earth in terms of α units if light takes 6 min. 40 s to cover this distance?':
    'Length का एक नया Unit ( α ) इस प्रकार चुना गया है कि यह Vacuum में Speed of light के बराबर है। यदि Light को Venus और Earth के बीच की Distance तय करने में 6 min. 40 s लगते हैं, तो α units के रूप में यह Distance कितनी होगी?',
  'Time taken t = 6 min 40 s = 6 × 60 + 40 = 400 s. Since 1 α = c × 1 s, the distance d = c × t = 400 α.':
    'लिया गया Time t = 6 min 40 s = 6 × 60 + 40 = 400 s है। चूँकि 1 α = c × 1 s है, इसलिए Distance d = c × t = 400 α होगी।',

  'Consider the equation H = (xᵖ εᵠ Eʳ) / tˢ. Where H = magnetic field intensity; E = electric field, ε = permittivity, x = distance, t = time. The values of p, q, r and s respectively are :':
    'Equation H = (xᵖ εᵠ Eʳ) / tˢ पर विचार करें, जहाँ H = Magnetic field intensity, E = Electric field, ε = Permittivity, x = Distance और t = Time है। p, q, r और s के मान क्रमशः क्या हैं?',
  'Using dimensional analysis: [H] = [L⁻¹ A], [εE] = [M⁰ L⁻² T A]. Multiplying by x/t gives [L · L⁻² T A · T⁻¹] = [L⁻¹ A]. Thus p = 1, q = 1, r = 1, s = 1.':
    'Dimensional analysis का उपयोग करने पर: [H] = [L⁻¹ A] और [εE] = [M⁰ L⁻² T A] होता है। इसे x/t से multiply करने पर [L · L⁻² T A · T⁻¹] = [L⁻¹ A] प्राप्त होता है। अतः p = 1, q = 1, r = 1, s = 1 है।',

  'The percentage error in the calculated volume of a sphere, if there is 2% error in its diameter measurement, is ____ .':
    'यदि किसी Sphere के Diameter के Measurement में 2% की Error है, तो उसके Volume की गणना में Percentage error ____ होगा।',
  'Volume V = (1/6)πD³. Therefore percentage error ΔV/V × 100 = 3 × (ΔD/D × 100) = 3 × 2% = 6%.':
    'Volume V = (1/6)πD³ होता है। इसलिए Percentage error ΔV/V × 100 = 3 × (ΔD/D × 100) = 3 × 2% = 6% होगा।',

  'Match List - I with List - II.':
    'List - I का List - II के साथ सही Match करें।',
  'Boltzmann constant k = E/T ⇒ [M L² T⁻² K⁻¹] (III). Stefan constant σ = P/(AT⁴) ⇒ [M T⁻³ K⁻⁴] (IV). Gravitational constant G ⇒ [M⁻¹ L³ T⁻²] (I). Planck constant h ⇒ [M L² T⁻¹] (II).':
    'Boltzmann constant k = E/T ⇒ [M L² T⁻² K⁻¹] (III) है। Stefan constant σ = P/(AT⁴) ⇒ [M T⁻³ K⁻⁴] (IV) है। Gravitational constant G ⇒ [M⁻¹ L³ T⁻²] (I) और Planck constant h ⇒ [M L² T⁻¹] (II) है।',

  'The potential energy of a particle changes with distance x from a fixed origin as V = (A√x) / (x + B), where A and B are constants with appropriate dimensions. The dimensions of AB are ____':
    'किसी Particle की Potential energy एक fixed Origin से Distance x के साथ V = (A√x) / (x + B) के अनुसार बदलती है, जहाँ A और B उपयुक्त Dimensions वाले Constants हैं। AB के Dimensions ____ होंगे।',
  'By principle of homogeneity, [B] = [x] = [L]. And [V] = [A][L^(1/2)]/[L] ⇒ [A] = [M L² T⁻²][L^(1/2)] = [M L^(5/2) T⁻²]. Hence [AB] = [M L^(7/2) T⁻²].':
    'Principle of homogeneity के अनुसार, [B] = [x] = [L] है। साथ ही [V] = [A][L^(1/2)]/[L] ⇒ [A] = [M L² T⁻²][L^(1/2)] = [M L^(5/2) T⁻²] होगा। इसलिए [AB] = [M L^(7/2) T⁻²] प्राप्त होता है।',

  'The density ρ of a uniform cylinder is determined by measuring its mass m, length l and diameter d. The measured values of m, l and d are 97.42 ± 0.02 g, 8.35 ± 0.05 mm and 20.20 ± 0.02 mm, respectively. Calculated percentage fractional error in ρ is ____ .':
    'एक uniform Cylinder की Density ρ उसके Mass m, Length l और Diameter d को measure करके निकाली जाती है। m, l और d के measured values क्रमशः 97.42 ± 0.02 g, 8.35 ± 0.05 mm और 20.20 ± 0.02 mm हैं। ρ में calculated Percentage fractional error ____ होगा।',
  'ρ = 4m / (π d² l). Thus (Δρ/ρ)% = (0.02/97.42 + 2×0.02/20.20 + 0.05/8.35) × 100 ≈ 0.02% + 0.20% + 0.60% = 0.82%.':
    'यहाँ ρ = 4m / (π d² l) होता है। अतः (Δρ/ρ)% = (0.02/97.42 + 2×0.02/20.20 + 0.05/8.35) × 100 ≈ 0.02% + 0.20% + 0.60% = 0.82% होगा।',

  'In an experiment to determine the resistance of a given wire using Ohm’s law, the voltmeter and ammeter readings are noted as 10 V and 5 A, respectively. The least counts of voltmeter and ammeter are 500 mV and 200 mA, respectively. The estimated error in the resistance measurement is ____ Ω':
    'Ohm’s law की सहायता से दिए गए Wire का Resistance निकालने के एक Experiment में, Voltmeter और Ammeter की Readings क्रमशः 10 V और 5 A नोट की जाती हैं। Voltmeter और Ammeter का Least count क्रमशः 500 mV और 200 mA है। Resistance के Measurement में estimated Error ____ Ω होगी।',
  'R = V/I = 10/5 = 2 Ω. ΔR/R = ΔV/V + ΔI/I = 0.5/10 + 0.2/5 = 0.05 + 0.04 = 0.09. Therefore ΔR = 0.09 × 2 = 0.18 Ω.':
    'R = V/I = 10/5 = 2 Ω होता है। ΔR/R = ΔV/V + ΔI/I = 0.5/10 + 0.2/5 = 0.05 + 0.04 = 0.09 है। इसलिए ΔR = 0.09 × 2 = 0.18 Ω होगा।',

  'Among the following physical quantities, identify the odd one out whose dimensional formula differs from the rest:':
    'निम्नलिखित Physical quantities में से उस Odd one out को पहचानें जिसका Dimensional formula बाकी सभी से अलग है:',
  'Torque, Work Done, and Kinetic Energy all have dimensions [M L² T⁻²], whereas Angular Momentum has dimensions [M L² T⁻¹].':
    'Torque, Work Done और Kinetic Energy सभी के Dimensions [M L² T⁻²] होते हैं, जबकि Angular Momentum का Dimension [M L² T⁻¹] होता है।',

  'Assertion (A): A screw gauge having smaller pitch and larger number of circular scale divisions gives higher precision.\nReason (R): Least count of a screw gauge is inversely proportional to the number of divisions on its circular scale.':
    'Assertion (A): कम Pitch और अधिक Circular scale divisions वाला Screw gauge अधिक Precision देता है।\nReason (R): किसी Screw gauge का Least count उसके Circular scale पर बने Divisions की संख्या के Inversely proportional होता है।',
  'Least count = Pitch / Total circular scale divisions. Decreasing pitch or increasing circular divisions reduces least count and increases precision.':
    'Least count = Pitch / Total circular scale divisions होता है। Pitch कम करने या Circular divisions बढ़ाने से Least count घटता है और Precision बढ़ती है।',

  'A physical quantity P is related to four observables a, b, c and d as P = (a³ b²) / (√c · d). The percentage errors of measurement in a, b, c and d are 1%, 3%, 4% and 2% respectively. What is the percentage error in P?':
    'एक Physical quantity P चार Observables a, b, c और d से P = (a³ b²) / (√c · d) के द्वारा संबंधित है। यदि a, b, c और d के Measurement में Percentage errors क्रमशः 1%, 3%, 4% और 2% हैं, तो P में Percentage error कितना होगा?',
  'ΔP/P% = 3(1%) + 2(3%) + (1/2)(4%) + 1(2%) = 3 + 6 + 2 + 2 = 13%.':
    'ΔP/P% = 3(1%) + 2(3%) + (1/2)(4%) + 1(2%) = 3 + 6 + 2 + 2 = 13% होगा।',

  // --- Core Chapter Questions (curriculum.ts) ---
  'What is the dimensional formula of Planck’s constant (h)?':
    'Planck’s constant (h) का Dimensional formula क्या होता है?',
  'From E = hν, [h] = [E]/[ν] = [M L^2 T^-2] / [T^-1] = [M L^2 T^-1].':
    'E = hν से, [h] = [E]/[ν] = [M L^2 T^-2] / [T^-1] = [M L^2 T^-1] प्राप्त होता है।',

  'If percentage error in measuring radius R of a sphere is 1.5%, what is the percentage error in its volume?':
    'यदि किसी Sphere की Radius R को measure करने में Percentage error 1.5% है, तो उसके Volume में Percentage error कितना होगा?',
  'Volume V = (4/3)πR^3, so ΔV/V = 3(ΔR/R) = 3 × 1.5% = 4.5%.':
    'Volume V = (4/3)πR^3 होता है, इसलिए ΔV/V = 3(ΔR/R) = 3 × 1.5% = 4.5% होगा।',

  'A particle moves with constant acceleration. Its velocity changes from 10 m/s to 30 m/s over a distance of 80 m. Find the acceleration.':
    'एक Particle constant Acceleration के साथ गति कर रहा है। 80 m की Distance में इसकी Velocity 10 m/s से बदलकर 30 m/s हो जाती है। इसका Acceleration ज्ञात करें।',
  'Using v^2 = u^2 + 2as: 900 = 100 + 2a(80) ⇒ 800 = 160a ⇒ a = 5.0 m/s^2.':
    'v^2 = u^2 + 2as का उपयोग करने पर: 900 = 100 + 2a(80) ⇒ 800 = 160a ⇒ a = 5.0 m/s^2 मिलता है।',

  'The area under a velocity-time graph between t1 and t2 represents:':
    't1 और t2 के बीच Velocity-time graph के नीचे का Area किसे दर्शाता है?',
  'Displacement Δx = ∫ v(t) dt, which equals the signed area under the v-t curve.':
    'Displacement Δx = ∫ v(t) dt होता है, जो v-t curve के नीचे के signed Area के बराबर होता है।',

  'A 4 kg block rests on a horizontal floor with μs = 0.5 and μk = 0.4. If a horizontal force of 15 N is applied (g = 10 m/s^2), what is the friction force?':
    'एक 4 kg का Block horizontal floor पर रखा है जहाँ μs = 0.5 और μk = 0.4 है। यदि इस पर 15 N का Horizontal force लगाया जाए (g = 10 m/s^2), तो Friction force कितना होगा?',
  'Maximum static friction fs,max = μs N = 0.5 × 40 = 20 N. Since 15 N < 20 N, the block stays at rest and friction equals applied force = 15 N.':
    'Maximum static friction fs,max = μs N = 0.5 × 40 = 20 N है। चूँकि 15 N < 20 N है, इसलिए Block rest पर ही रहता है और Friction applied force के बराबर यानी 15 N होगा।',

  'An electric dipole of moment p is placed in a uniform electric field E. The maximum torque experienced by the dipole is:':
    'Dipole moment p वाला एक Electric dipole uniform Electric field E में रखा गया है। इस Dipole द्वारा अनुभव किया जाने वाला Maximum torque कितना होगा?',
  'Torque τ = p × E = pE sinθ. Maximum value occurs at θ = 90°, giving τmax = pE.':
    'Torque τ = p × E = pE sinθ होता है। θ = 90° पर इसका मान maximum होता है, जिससे τmax = pE मिलता है।',

  'A copper wire is stretched to double its original length while keeping volume constant. Its resistance becomes:':
    'एक Copper wire को उसका Volume constant रखते हुए उसकी original Length से दोगुना खींचा जाता है। इसका Resistance कितना हो जाएगा?',
  'Since volume V = A·L is constant, doubling L halves A. Thus R = ρL/A becomes ρ(2L)/(A/2) = 4R.':
    'चूँकि Volume V = A·L constant रहता है, इसलिए L को दोगुना करने पर A आधा हो जाता है। अतः R = ρL/A बदलकर ρ(2L)/(A/2) = 4R हो जाता है।',

  'How many moles of electrons weigh one kilogram? (me = 9.108 × 10^-31 kg)':
    'कितने Moles of electrons का भार 1 kilogram होता है? (me = 9.108 × 10^-31 kg)',
  'Mass of 1 mole electrons = me × NA = 9.108 × 10^-31 × 6.022 × 10^23 kg. Moles in 1 kg = 1 / (9.108 × 6.022 × 10^-8).':
    '1 mole electrons का Mass = me × NA = 9.108 × 10^-31 × 6.022 × 10^23 kg होता है। इसलिए 1 kg में Moles = 1 / (9.108 × 6.022 × 10^-8) होंगे।',

  'At 298 K, according to the Nernst equation, the factor (2.303 RT / F) equals approximately:':
    '298 K पर, Nernst equation के अनुसार Factor (2.303 RT / F) का मान लगभग किसके बराबर होता है?',
  'Substituting R = 8.314 J/mol·K, T = 298 K, and F = 96500 C/mol gives 0.0591 V.':
    'R = 8.314 J/mol·K, T = 298 K और F = 96500 C/mol रखने पर मान 0.0591 V प्राप्त होता है।',

  'Which of the following molecules has zero dipole moment despite having polar bonds?':
    'निम्नलिखित में से किस Molecule में Polar bonds होने के बावजूद उसका Dipole moment शून्य होता है?',
  'BF3 has trigonal planar geometry with 120° bond angles, so the three B–F bond dipoles cancel symmetrically.':
    'BF3 की Trigonal planar geometry और 120° के Bond angles होते हैं, जिसके कारण तीनों B–F bond dipoles एक-दूसरे को symmetrically cancel कर देते हैं।',

  'Which carbocation is the most stable among the following?':
    'निम्नलिखित में से कौन-सा Carbocation सबसे अधिक Stable है?',
  'Tertiary carbocations are stabilized by three +I alkyl groups and maximum hyperconjugation (9 α-H atoms).':
    'Tertiary carbocation को तीन +I alkyl groups और maximum Hyperconjugation (9 α-H atoms) के कारण सबसे अधिक Stability मिलती है।',

  'If the roots of x^2 - px + q = 0 differ by 1, then which relation holds?':
    'यदि समीकरण x^2 - px + q = 0 के Roots के बीच का अंतर 1 है, तो इनमें से कौन-सा Relation सही होगा?',
  '|α - β| = √(p^2 - 4q) = 1 ⇒ p^2 - 4q = 1 ⇒ p^2 = 4q + 1.':
    '|α - β| = √(p^2 - 4q) = 1 ⇒ p^2 - 4q = 1 ⇒ p^2 = 4q + 1 प्राप्त होता है।',

  'If A is a square matrix of order 3 and |A| = 5, then what is the value of |adj(A)|?':
    'यदि A एक Order 3 की Square matrix है और |A| = 5 है, तो |adj(A)| का मान क्या होगा?',
  'For an n × n matrix, |adj(A)| = |A|^(n-1). Here n = 3, so |adj(A)| = 5^(3-1) = 25.':
    'किसी n × n matrix के लिए |adj(A)| = |A|^(n-1) होता है। यहाँ n = 3 है, इसलिए |adj(A)| = 5^(3-1) = 25 होगा।',
};

const TEMPLATE_PATTERNS: Array<[RegExp, (...args: string[]) => string]> = [
  // Classroom topic focus prompt
  [
    /^In (.+?), which core relationship or principle primarily governs "(.+?)" in IIT JEE problem solving\?$/,
    (_all, chapterName, topic) =>
      `${chapterName} में IIT JEE problem solving के दौरान "${topic}" को मुख्य रूप से कौन-सा Core relationship या Principle govern करता है?`,
  ],
  // Classroom topic focus explanation
  [
    /^For "(.+?)" in (.+?), always begin by applying (.+?) and verifying units\/constraints before substituting JEE values\.$/,
    (_all, topic, chapterName, formula) =>
      `${chapterName} के "${topic}" के लिए, JEE values रखने से पहले हमेशा ${formula} को apply करके शुरुआत करें और Units व Constraints को जरूर verify करें।`,
  ],
  // Curriculum fallback q1 prompt
  [
    /^In "(.+?)", which core concept directly governs "(.+?)"\?$/,
    (_all, chapterName, topic) =>
      `"${chapterName}" में कौन-सा Core concept सीधे तौर पर "${topic}" को govern करता है?`,
  ],
  // Curriculum fallback q1 explanation
  [
    /^Mastering "(.+?)" forms the primary foundation of (.+?) \((.+?)\)\.$/,
    (_all, topic, chapterName, domainTag) =>
      `"${topic}" को अच्छी तरह समझना ${chapterName} (${domainTag}) की मुख्य नींव तैयार करता है।`,
  ],
  // Curriculum fallback q2 prompt
  [
    /^When solving standard classroom numericals in "(.+?)", which key relationship applies first\?$/,
    (_all, chapterName) =>
      `"${chapterName}" के standard classroom numericals को solve करते समय सबसे पहले कौन-सा Key relationship लागू होता है?`,
  ],
  // Curriculum fallback q2 explanation
  [
    /^Using "(.+?)" keeps units, signs, and limiting cases consistent across (.+?) problems\.$/,
    (_all, formula, chapterName) =>
      `"${formula}" का उपयोग करने से ${chapterName} की problems में Units, Signs और Limiting cases बिल्कुल consistent रहते हैं।`,
  ],
  // Curriculum fallback q3 prompt
  [
    /^Which pair of topics belongs sequentially to "(.+?)"\?$/,
    (_all, chapterName) =>
      `इनमें से Topics का कौन-सा Pair क्रम से "${chapterName}" से संबंधित है?`,
  ],
  // Curriculum fallback q3 explanation
  [
    /^(.+?) builds directly from (.+?) into (.+?)\.$/,
    (_all, chapterName, t1, t2) =>
      `${chapterName} सीधे ${t1} से आगे बढ़कर ${t2} तक विकसित होता है।`,
  ],
  // PYQ generator: Matching Table
  [
    /^Match List - I with List - II for (.+?) \((.+?)\)\.$/,
    (_all, chapterName, topic) =>
      `${chapterName} (${topic}) के लिए List - I का List - II के साथ सही Match करें।`,
  ],
  // PYQ generator: Assertion Reason
  [
    /^Assertion \(A\): (.+?) governs the primary behavior in (.+?)\.\nReason \(R\): The governing relation (.+?) remains valid under ideal conditions\.$/,
    (_all, topic, chapterName, formula) =>
      `Assertion (A): ${chapterName} में मुख्य behavior को ${topic} govern करता है।\nReason (R): इसका मुख्य relation ${formula} ideal conditions में भी valid रहता है।`,
  ],
  // PYQ generator: Odd one Out
  [
    /^Which of the following statements regarding (.+?) in (.+?) is NOT correct\?$/,
    (_all, topic, chapterName) =>
      `${chapterName} में ${topic} के संबंध में निम्नलिखित में से कौन-सा Statement सही नहीं है?`,
  ],
  // PYQ generator: Year-tagged prompt
  [
    /^\[(\d{4})\] Based on (.+?) in (.+?), apply (.+?) to identify the correct outcome\.$/,
    (_all, year, topic, chapterName, formula) =>
      `[${year}] ${chapterName} में ${topic} के आधार पर सही Outcome पहचानने के लिए ${formula} को apply करें।`,
  ],
  // PYQ generator: Fallback prompt
  [
    /^In (.+?), evaluate the standard relation involving (.+?)\.$/,
    (_all, chapterName, topic) =>
      `${chapterName} में ${topic} से संबंधित standard Relation का मान ज्ञात करें।`,
  ],
  // PYQ generator: Fallback explanation
  [
    /^Using (.+?) for (.+?) in (.+?) directly yields the correct relation\.$/,
    (_all, formula, topic, chapterName) =>
      `${chapterName} में ${topic} के लिए ${formula} का उपयोग करने पर सीधे सही Relation प्राप्त होता है।`,
  ],
];

function normalizeHinglishSpacing(input: string): string {
  return input
    .split('\n')
    .map((line) =>
      line
        .replace(/([\u0900-\u097F])([A-Za-z0-9([{])/g, '$1 $2')
        .replace(/([A-Za-z0-9)\]}%])([\u0900-\u097F])/g, '$1 $2')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\s+([,.:;?!।])/g, '$1')
        .trim()
    )
    .join('\n');
}

export function formatToHinglish(text: string): string {
  if (!text) return text;
  const trimmed = text.trim();

  if (EXACT_HINGLISH_MAP[trimmed]) {
    return normalizeHinglishSpacing(EXACT_HINGLISH_MAP[trimmed]);
  }

  for (const [pattern, builder] of TEMPLATE_PATTERNS) {
    const match = trimmed.match(pattern);
    if (match) {
      return normalizeHinglishSpacing(builder(...match));
    }
  }

  // Fallback: preserve exact original text so meaning is never altered
  return text;
}
