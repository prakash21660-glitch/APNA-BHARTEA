import { ChapterItem, PracticeQuestion, SubjectId, SubjectSection } from '../types';

function createChapterQuestions(
  chapterId: string,
  chapterName: string,
  domain: 'physics' | 'chemistry' | 'mathematics',
  formula: string,
  topics: string[]
): PracticeQuestion[] {
  const customBank: Record<string, PracticeQuestion[]> = {
    'phy11-01': [
      {
        id: 'phy11-01-q1',
        prompt: 'What is the dimensional formula of Planck’s constant (h)?',
        options: ['[M L^2 T^-1]', '[M L^2 T^-2]', '[M L T^-1]', '[M L^3 T^-2]'],
        correctIndex: 0,
        explanation: 'From E = hν, [h] = [E]/[ν] = [M L^2 T^-2] / [T^-1] = [M L^2 T^-1].',
        formulaHint: 'E = hν',
      },
      {
        id: 'phy11-01-q2',
        prompt: 'If percentage error in measuring radius R of a sphere is 1.5%, what is the percentage error in its volume?',
        options: ['1.5%', '3.0%', '4.5%', '6.0%'],
        correctIndex: 2,
        explanation: 'Volume V = (4/3)πR^3, so ΔV/V = 3(ΔR/R) = 3 × 1.5% = 4.5%.',
        formulaHint: 'ΔV/V = 3(ΔR/R)',
      },
    ],
    'phy11-02': [
      {
        id: 'phy11-02-q1',
        prompt: 'A particle moves with constant acceleration. Its velocity changes from 10 m/s to 30 m/s over a distance of 80 m. Find the acceleration.',
        options: ['2.5 m/s^2', '5.0 m/s^2', '7.5 m/s^2', '10.0 m/s^2'],
        correctIndex: 1,
        explanation: 'Using v^2 = u^2 + 2as: 900 = 100 + 2a(80) ⇒ 800 = 160a ⇒ a = 5.0 m/s^2.',
        formulaHint: 'v^2 - u^2 = 2as',
      },
      {
        id: 'phy11-02-q2',
        prompt: 'The area under a velocity-time graph between t1 and t2 represents:',
        options: ['Average Acceleration', 'Displacement', 'Instantaneous Speed', 'Jerk'],
        correctIndex: 1,
        explanation: 'Displacement Δx = ∫ v(t) dt, which equals the signed area under the v-t curve.',
        formulaHint: 'Δx = ∫ v dt',
      },
    ],
    'phy11-04': [
      {
        id: 'phy11-04-q1',
        prompt: 'A 4 kg block rests on a horizontal floor with μs = 0.5 and μk = 0.4. If a horizontal force of 15 N is applied (g = 10 m/s^2), what is the friction force?',
        options: ['20 N', '16 N', '15 N', '12 N'],
        correctIndex: 2,
        explanation: 'Maximum static friction fs,max = μs N = 0.5 × 40 = 20 N. Since 15 N < 20 N, the block stays at rest and friction equals applied force = 15 N.',
        formulaHint: 'fs,max = μs N',
      },
    ],
    'phy12-01': [
      {
        id: 'phy12-01-q1',
        prompt: 'An electric dipole of moment p is placed in a uniform electric field E. The maximum torque experienced by the dipole is:',
        options: ['pE', 'pE/2', '2pE', 'Zero'],
        correctIndex: 0,
        explanation: 'Torque τ = p × E = pE sinθ. Maximum value occurs at θ = 90°, giving τmax = pE.',
        formulaHint: 'τ = pE sinθ',
      },
    ],
    'phy12-03': [
      {
        id: 'phy12-03-q1',
        prompt: 'A copper wire is stretched to double its original length while keeping volume constant. Its resistance becomes:',
        options: ['2 Times', '4 Times', '8 Times', 'Half'],
        correctIndex: 1,
        explanation: 'Since volume V = A·L is constant, doubling L halves A. Thus R = ρL/A becomes ρ(2L)/(A/2) = 4R.',
        formulaHint: 'R ∝ L^2 (constant volume)',
      },
    ],
    'pchem-01': [
      {
        id: 'pchem-01-q1',
        prompt: 'How many moles of electrons weigh one kilogram? (me = 9.108 × 10^-31 kg)',
        options: ['6.022 × 10^23', '1 / (9.108 × 6.022) × 10^8', '9.108 × 10^31', '1.82 × 10^6'],
        correctIndex: 1,
        explanation: 'Mass of 1 mole electrons = me × NA = 9.108 × 10^-31 × 6.022 × 10^23 kg. Moles in 1 kg = 1 / (9.108 × 6.022 × 10^-8).',
        formulaHint: 'Moles = Total Mass / Molar Mass',
      },
    ],
    'pchem-08': [
      {
        id: 'pchem-08-q1',
        prompt: 'At 298 K, according to the Nernst equation, the factor (2.303 RT / F) equals approximately:',
        options: ['0.0295 V', '0.0591 V', '0.1182 V', '0.0197 V'],
        correctIndex: 1,
        explanation: 'Substituting R = 8.314 J/mol·K, T = 298 K, and F = 96500 C/mol gives 0.0591 V.',
        formulaHint: 'E = E° - (0.0591/n) log Q',
      },
    ],
    'ichem-02': [
      {
        id: 'ichem-02-q1',
        prompt: 'Which of the following molecules has zero dipole moment despite having polar bonds?',
        options: ['NH3', 'H2O', 'BF3', 'SO2'],
        correctIndex: 2,
        explanation: 'BF3 has trigonal planar geometry with 120° bond angles, so the three B–F bond dipoles cancel symmetrically.',
        formulaHint: 'Symmetrical Trigonal Planar ⇒ μnet = 0',
      },
    ],
    'ochem-01': [
      {
        id: 'ochem-01-q1',
        prompt: 'Which carbocation is the most stable among the following?',
        options: ['Methyl Carbocation', 'Primary Carbocation', 'Secondary Carbocation', 'Tertiary Carbocation'],
        correctIndex: 3,
        explanation: 'Tertiary carbocations are stabilized by three +I alkyl groups and maximum hyperconjugation (9 α-H atoms).',
        formulaHint: 'Stability: 3° > 2° > 1° > CH3+',
      },
    ],
    'math11-04': [
      {
        id: 'math11-04-q1',
        prompt: 'If the roots of x^2 - px + q = 0 differ by 1, then which relation holds?',
        options: ['p^2 = 4q + 1', 'p^2 = 4q - 1', 'q^2 = 4p + 1', 'p^2 + 4q = 1'],
        correctIndex: 0,
        explanation: '|α - β| = √(p^2 - 4q) = 1 ⇒ p^2 - 4q = 1 ⇒ p^2 = 4q + 1.',
        formulaHint: '|α - β| = √D / |a|',
      },
    ],
    'math12-03': [
      {
        id: 'math12-03-q1',
        prompt: 'If A is a square matrix of order 3 and |A| = 5, then what is the value of |adj(A)|?',
        options: ['5', '15', '25', '125'],
        correctIndex: 2,
        explanation: 'For an n × n matrix, |adj(A)| = |A|^(n-1). Here n = 3, so |adj(A)| = 5^(3-1) = 25.',
        formulaHint: '|adj(A)| = |A|^(n-1)',
      },
    ],
  };

  if (customBank[chapterId]) {
    return customBank[chapterId];
  }

  const domainTag =
    domain === 'physics'
      ? 'Physical Law & Dimensional Check'
      : domain === 'chemistry'
        ? 'Chemical Principle & Equilibrium Check'
        : 'Mathematical Identity & Boundary Check';

  return [
    {
      id: `${chapterId}-q1`,
      prompt: `In "${chapterName}", which core concept directly governs "${topics[0] || chapterName}"?`,
      options: [
        `Fundamental Principle Of ${topics[0] || chapterName}`,
        'Zero-Gradient Static Approximation Only',
        'Irreversible Ideal Gas Postulate',
        'Unbounded Scalar Divergence',
      ],
      correctIndex: 0,
      explanation: `Mastering "${topics[0] || chapterName}" forms the primary foundation of ${chapterName} (${domainTag}).`,
      formulaHint: formula,
    },
    {
      id: `${chapterId}-q2`,
      prompt: `When solving standard classroom numericals in "${chapterName}", which key relationship applies first?`,
      options: [
        'Ignoring Boundary Conditions',
        formula,
        'Assuming Constant Zero Potential',
        'Neglecting Dimensional Consistency',
      ],
      correctIndex: 1,
      explanation: `Using "${formula}" keeps units, signs, and limiting cases consistent across ${chapterName} problems.`,
      formulaHint: formula,
    },
    {
      id: `${chapterId}-q3`,
      prompt: `Which pair of topics belongs sequentially to "${chapterName}"?`,
      options: [
        `${topics[0] || 'Core Theory'} & ${topics[1] || 'Standard Applications'}`,
        'Nuclear Fission & Plant Transpiration',
        'Monetary Policy & Tectonic Drift',
        'Compiler Parsing & Lexical Graphs',
      ],
      correctIndex: 0,
      explanation: `${chapterName} builds directly from ${topics[0] || 'Core Theory'} into ${topics[1] || 'Standard Applications'}.`,
      formulaHint: formula,
    },
  ];
}

function ch(
  id: string,
  order: number,
  name: string,
  classLevel: ChapterItem['classLevel'],
  domain: 'physics' | 'chemistry' | 'mathematics',
  quickFormula: string,
  keyTopics: string[]
): ChapterItem {
  return {
    id,
    order,
    name,
    classLevel,
    quickFormula,
    keyTopics,
    questions: createChapterQuestions(id, name, domain, quickFormula, keyTopics),
  };
}

export const SUBJECT_SECTIONS: SubjectSection[] = [
  {
    id: 'physics-11',
    name: 'PHYSICS 11th',
    domain: 'physics',
    subtitle: 'Mechanics, Properties Of Matter, Thermodynamics & Waves',
    chapters: [
      ch('phy11-01', 1, 'Units And Measurements', 'Class 11', 'physics', '[Q] = [M^a L^b T^c], ΔZ/Z = n(ΔA/A)', [
        'Dimensional Analysis',
        'Significant Figures',
        'Error Propagation',
      ]),
      ch('phy11-02', 2, 'Motion In A Straight Line', 'Class 11', 'physics', 'v = u + at, s = ut + ½at², v² = u² + 2as', [
        'Instantaneous Velocity',
        'Uniform Acceleration',
        'Motion Graphs',
      ]),
      ch('phy11-03', 3, 'Motion In A Plane', 'Class 11', 'physics', 'R = (u² sin2θ)/g, ac = v²/r', [
        'Vector Resolution',
        'Projectile Motion',
        'Uniform Circular Motion',
      ]),
      ch('phy11-04', 4, 'Laws Of Motion', 'Class 11', 'physics', 'Fnet = ma, fs,max = μsN, fk = μkN', [
        'Free Body Diagrams',
        'Static And Kinetic Friction',
        'Circular Banking',
      ]),
      ch('phy11-05', 5, 'Work, Energy And Power', 'Class 11', 'physics', 'W = ∫F·dr = ΔK, U = ½kx², P = F·v', [
        'Work-Energy Theorem',
        'Conservation Of Mechanical Energy',
        'Elastic Collisions',
      ]),
      ch('phy11-06', 6, 'System Of Particles And Rotational Motion', 'Class 11', 'physics', 'τ = Iα, L = Iω, Krot = ½Iω²', [
        'Center Of Mass',
        'Moment Of Inertia',
        'Rolling Without Slipping',
      ]),
      ch('phy11-07', 7, 'Gravitation', 'Class 11', 'physics', 'F = GMm/r², ve = √(2GM/R)', [
        'Kepler’s Laws',
        'Gravitational Potential',
        'Escape And Orbital Velocity',
      ]),
      ch('phy11-08', 8, 'Mechanical Properties Of Solids', 'Class 11', 'physics', 'Y = Stress / Strain = (FL)/(AΔL)', [
        'Hooke’s Law',
        'Young’s Modulus',
        'Elastic Potential Energy',
      ]),
      ch('phy11-09', 9, 'Mechanical Properties Of Fluids', 'Class 11', 'physics', 'P + ½ρv² + ρgh = Constant', [
        'Pascal’s Law',
        'Bernoulli’s Theorem',
        'Viscosity And Surface Tension',
      ]),
      ch('phy11-10', 10, 'Thermal Properties Of Matter', 'Class 11', 'physics', 'ΔQ = mcΔT, H = kA(ΔT)/L', [
        'Thermal Expansion',
        'Calorimetry',
        'Heat Conduction And Radiation',
      ]),
      ch('phy11-11', 11, 'Thermodynamics', 'Class 11', 'physics', 'ΔQ = ΔU + ΔW, η = 1 - T2/T1', [
        'First Law Of Thermodynamics',
        'Isothermal And Adiabatic Processes',
        'Carnot Cycle',
      ]),
      ch('phy11-12', 12, 'Kinetic Theory', 'Class 11', 'physics', 'P = ⅓ρv²rms, Eavg = (f/2)kBT', [
        'Ideal Gas Equation',
        'Degrees Of Freedom',
        'Mean Free Path',
      ]),
      ch('phy11-13', 13, 'Oscillations', 'Class 11', 'physics', 'a = -ω²x, T = 2π√(l/g)', [
        'Simple Harmonic Motion',
        'Spring-Mass Systems',
        'Damped Oscillations',
      ]),
      ch('phy11-14', 14, 'Waves', 'Class 11', 'physics', 'v = fλ, vstring = √(T/μ)', [
        'Progressive Waves',
        'Standing Waves And Harmonics',
        'Beats And Organ Pipes',
      ]),
    ],
  },
  {
    id: 'physics-12',
    name: 'PHYSICS 12th',
    domain: 'physics',
    subtitle: 'Electromagnetism, Optics & Modern Physics',
    chapters: [
      ch('phy12-01', 1, 'Electric Charges And Fields', 'Class 12', 'physics', 'F = kq1q2/r², Φ = ∮E·dA = qin/ε0', [
        'Coulomb’s Law',
        'Electric Dipole',
        'Gauss’s Law Applications',
      ]),
      ch('phy12-02', 2, 'Electrostatic Potential And Capacitance', 'Class 12', 'physics', 'V = kq/r, C = ε0A/d, U = ½CV²', [
        'Equipotential Surfaces',
        'Parallel Plate Capacitors',
        'Dielectric Insertion',
      ]),
      ch('phy12-03', 3, 'Current Electricity', 'Class 12', 'physics', 'V = IR, I = neAvd, R = ρL/A', [
        'Drift Velocity',
        'Kirchhoff’s Rules',
        'Wheatstone Bridge And Meter Bridge',
      ]),
      ch('phy12-04', 4, 'Moving Charges And Magnetism', 'Class 12', 'physics', 'F = q(v × B), ∮B·dl = μ0I', [
        'Biot-Savart Law',
        'Ampere’s Circuital Law',
        'Moving Coil Galvanometer',
      ]),
      ch('phy12-05', 5, 'Magnetism And Matter', 'Class 12', 'physics', 'τ = M × B, B = μ0(H + M)', [
        'Bar Magnet Dipole',
        'Magnetic Susceptibility',
        'Dia, Para And Ferromagnetism',
      ]),
      ch('phy12-06', 6, 'Electromagnetic Induction', 'Class 12', 'physics', 'ε = -dΦB/dt, ε = Blv, U = ½LI²', [
        'Faraday’s Laws',
        'Lenz’s Law',
        'Self And Mutual Inductance',
      ]),
      ch('phy12-07', 7, 'Alternating Current', 'Class 12', 'physics', 'Z = √(R² + (XL - XC)²), P = VrmsIrms cosφ', [
        'Series LCR Resonance',
        'Phasor Diagrams',
        'Transformers',
      ]),
      ch('phy12-08', 8, 'Electromagnetic Waves', 'Class 12', 'physics', 'c = 1/√(μ0ε0) = E0/B0', [
        'Displacement Current',
        'Wave Propagation Vector',
        'Electromagnetic Spectrum',
      ]),
      ch('phy12-09', 9, 'Ray Optics And Optical Instruments', 'Class 12', 'physics', '1/f = 1/v - 1/u, n1 sin i = n2 sin r', [
        'Spherical Mirrors And Lenses',
        'Total Internal Reflection',
        'Microscopes And Telescopes',
      ]),
      ch('phy12-10', 10, 'Wave Optics', 'Class 12', 'physics', 'β = λD/d, I = 4I0 cos²(φ/2)', [
        'Huygens Principle',
        'Young’s Double Slit Experiment',
        'Diffraction And Polarization',
      ]),
      ch('phy12-11', 11, 'Dual Nature Of Radiation And Matter', 'Class 12', 'physics', 'Kmax = hν - φ0, λ = h/p', [
        'Photoelectric Effect',
        'Einstein’s Photoelectric Equation',
        'De Broglie Wavelength',
      ]),
      ch('phy12-12', 12, 'Atoms', 'Class 12', 'physics', 'En = -13.6 Z²/n² eV, rn = 0.529 n²/Z Å', [
        'Rutherford Model',
        'Bohr Model Of Hydrogen',
        'Atomic Emission Spectra',
      ]),
      ch('phy12-13', 13, 'Nuclei', 'Class 12', 'physics', 'R = R0 A^(1/3), ΔE = Δm c²', [
        'Mass Defect And Binding Energy',
        'Radioactive Decay Law',
        'Nuclear Fission And Fusion',
      ]),
      ch('phy12-14', 14, 'Semiconductor Electronics', 'Class 12', 'physics', 'ne · nh = ni², I = Ie + Ib', [
        'P-N Junction Diode',
        'Zener Voltage Regulator',
        'Logic Gates',
      ]),
    ],
  },
  {
    id: 'physical-chemistry',
    name: 'PHYSICAL CHEMISTRY',
    domain: 'chemistry',
    subtitle: 'Mole Concept, Thermodynamics, Kinetics & Electrochemistry',
    chapters: [
      ch('pchem-01', 1, 'Some Basic Concepts Of Chemistry', 'Class 11', 'chemistry', 'n = Mass / Molar Mass, M1V1 = M2V2', [
        'Mole Concept And Stoichiometry',
        'Limiting Reagent',
        'Concentration Terms',
      ]),
      ch('pchem-02', 2, 'Structure Of Atom', 'Class 11', 'chemistry', 'mvr = nh/(2π), Δx·Δp ≥ h/(4π)', [
        'Quantum Numbers',
        'Hydrogen Spectrum',
        'Electronic Configuration Rules',
      ]),
      ch('pchem-03', 3, 'States Of Matter', 'Class 11', 'chemistry', 'PV = nRT, (P + an²/V²)(V - nb) = nRT', [
        'Ideal Gas Laws',
        'Kinetic Gas Equation',
        'Real Gases And Compressibility',
      ]),
      ch('pchem-04', 4, 'Thermodynamics', 'Class 11', 'chemistry', 'ΔG = ΔH - TΔS, ΔH = ΔU + ΔngRT', [
        'Enthalpy And Hess’s Law',
        'Entropy Spontaneity',
        'Gibbs Free Energy',
      ]),
      ch('pchem-05', 5, 'Chemical Equilibrium', 'Class 11', 'chemistry', 'Kp = Kc(RT)^Δng, ΔG° = -RT ln K', [
        'Law Of Mass Action',
        'Le Chatelier’s Principle',
        'Degree Of Dissociation',
      ]),
      ch('pchem-06', 6, 'Ionic Equilibrium', 'Class 11', 'chemistry', 'pH = pKa + log([Salt]/[Acid])', [
        'Ostwald Dilution Law',
        'Buffer Solutions',
        'Solubility Product',
      ]),
      ch('pchem-07', 7, 'Redox Reactions', 'Class 11', 'chemistry', 'N1V1 = N2V2, Equivalents = n × n-factor', [
        'Oxidation Number',
        'Balancing Redox Equations',
        'Volumetric Titration',
      ]),
      ch('pchem-08', 8, 'Solid State', 'Class 12', 'chemistry', 'ρ = (Z × M) / (a³ × NA)', [
        'Crystal Lattices And Unit Cells',
        'Packing Efficiency',
        'Crystal Defects',
      ]),
      ch('pchem-09', 9, 'Solutions', 'Class 12', 'chemistry', 'ΔTb = i Kb m, Π = iCRT', [
        'Raoult’s Law',
        'Colligative Properties',
        'Van’t Hoff Factor',
      ]),
      ch('pchem-10', 10, 'Electrochemistry', 'Class 12', 'chemistry', 'Ecell = E°cell - (0.0591/n) log Q', [
        'Nernst Equation',
        'Kohlrausch’s Law',
        'Faraday’s Laws Of Electrolysis',
      ]),
      ch('pchem-11', 11, 'Chemical Kinetics', 'Class 12', 'chemistry', 'k = (2.303/t) log([A]0/[A]), k = Ae^(-Ea/RT)', [
        'Rate Law And Order',
        'First Order Half-Life',
        'Arrhenius Equation',
      ]),
      ch('pchem-12', 12, 'Surface Chemistry', 'Class 12', 'chemistry', 'x/m = k P^(1/n)', [
        'Freundlich Adsorption Isotherm',
        'Colloidal Solutions',
        'Hardy-Schulze Rule',
      ]),
    ],
  },
  {
    id: 'inorganic-chemistry',
    name: 'INORGANIC CHEMISTRY',
    domain: 'chemistry',
    subtitle: 'Periodicity, Chemical Bonding, Coordination & Block Elements',
    chapters: [
      ch('ichem-01', 1, 'Classification Of Elements And Periodicity In Properties', 'Class 11', 'chemistry', 'Zeff = Z - σ', [
        'Ionization Enthalpy Trends',
        'Electron Gain Enthalpy',
        'Electronegativity Scales',
      ]),
      ch('ichem-02', 2, 'Chemical Bonding And Molecular Structure', 'Class 11', 'chemistry', 'Bond Order = ½(Nb - Na)', [
        'VSEPR Theory',
        'Hybridization And Dipole Moment',
        'Molecular Orbital Theory',
      ]),
      ch('ichem-03', 3, 'Hydrogen', 'Class 11', 'chemistry', 'Volume Strength = 11.2 × Molarity', [
        'Isotopes And Hydrides',
        'Hardness Of Water',
        'Hydrogen Peroxide Reactions',
      ]),
      ch('ichem-04', 4, 'The S-Block Elements', 'Class 11', 'chemistry', 'Alkali (ns¹) & Alkaline Earth (ns²)', [
        'Hydration Enthalpy Trends',
        'Diagonal Relationship',
        'Solvay Process And Plaster Of Paris',
      ]),
      ch('ichem-05', 5, 'The P-Block Elements (Group 13 And 14)', 'Class 11', 'chemistry', 'Inert Pair Effect Down The Group', [
        'Borax And Diborane',
        'Allotropes Of Carbon',
        'Silicates And Silicones',
      ]),
      ch('ichem-06', 6, 'General Principles And Processes Of Isolation Of Elements', 'Class 12', 'chemistry', 'ΔG° = ΔH° - TΔS° (Ellingham)', [
        'Froth Floatation And Leaching',
        'Ellingham Diagrams',
        'Electrolytic Refining',
      ]),
      ch('ichem-07', 7, 'The P-Block Elements (Group 15 To 18)', 'Class 12', 'chemistry', 'Oxoacids Basicity = Number Of P-OH / S-OH Bonds', [
        'Ammonia And Nitric Acid',
        'Oxoacids Of Sulphur And Halogens',
        'Xenon Fluorides And Geometries',
      ]),
      ch('ichem-08', 8, 'The D And F-Block Elements', 'Class 12', 'chemistry', 'μ = √(n(n+2)) BM', [
        'Variable Oxidation States',
        'Lanthanoid Contraction',
        'KMnO4 And K2Cr2O7 Oxidizing Action',
      ]),
      ch('ichem-09', 9, 'Coordination Compounds', 'Class 12', 'chemistry', 'CFSE = (-0.4 t2g + 0.6 eg) Δ0', [
        'Werner’s Theory And IUPAC Naming',
        'Structural And Optical Isomerism',
        'Crystal Field Splitting',
      ]),
      ch('ichem-10', 10, 'Qualitative Salt Analysis', 'Class 11 & 12', 'chemistry', 'Qsp > Ksp For Selective Precipitation', [
        'Dry Flame And Borax Bead Tests',
        'Group I To VI Cation Separation',
        'Confirmatory Anion Tests',
      ]),
    ],
  },
  {
    id: 'organic-chemistry',
    name: 'ORGANIC CHEMISTRY',
    domain: 'chemistry',
    subtitle: 'Reaction Mechanisms, Hydrocarbons, Carbonyls & Biomolecules',
    chapters: [
      ch('ochem-01', 1, 'Organic Chemistry: Some Basic Principles And Techniques', 'Class 11', 'chemistry', 'Stability: 3° > 2° > 1° Carbocation', [
        'IUPAC Nomenclature',
        'Inductive, Resonance & Hyperconjugation',
        'Purification And Estimation',
      ]),
      ch('ochem-02', 2, 'Isomerism And Stereochemistry', 'Class 11', 'chemistry', 'Max Optical Isomers = 2^n (Unsymmetrical)', [
        'Structural And Geometrical Isomerism',
        'R/S And E/Z Configuration',
        'Meso Compounds And Racemic Mixtures',
      ]),
      ch('ochem-03', 3, 'Hydrocarbons', 'Class 11', 'chemistry', 'Hückel Aromaticity: (4n + 2) π Electrons', [
        'Alkane Halogenation',
        'Markovnikov & Peroxide Addition',
        'Electrophilic Aromatic Substitution',
      ]),
      ch('ochem-04', 4, 'Environmental Chemistry', 'Class 11', 'chemistry', 'BOD5 = Dissolved O2 Consumed In 5 Days', [
        'Tropospheric And Stratospheric Pollution',
        'Photochemical Smog',
        'Water Quality Parameters',
      ]),
      ch('ochem-05', 5, 'Haloalkanes And Haloarenes', 'Class 12', 'chemistry', 'SN2 Rate = k[R-X][Nu-], Inversion', [
        'SN1 Versus SN2 Mechanisms',
        'E1 And E2 Elimination',
        'Aryl Halide Reactivity',
      ]),
      ch('ochem-06', 6, 'Alcohols, Phenols And Ethers', 'Class 12', 'chemistry', 'Lucas Test Reactivity: 3° > 2° > 1°', [
        'Acidity Of Phenols',
        'Reimer-Tiemann And Kolbe Reactions',
        'Williamson Ether Synthesis',
      ]),
      ch('ochem-07', 7, 'Aldehydes, Ketones And Carboxylic Acids', 'Class 12', 'chemistry', 'Nucleophilic Addition: HCHO > RCHO > RCOR', [
        'Aldol And Cannizzaro Reactions',
        'Tollens And Fehling Tests',
        'Hell-Volhard-Zelinsky Reaction',
      ]),
      ch('ochem-08', 8, 'Amines', 'Class 12', 'chemistry', 'Basicity In Aqueous Medium: 2° > 1° > 3° (Et)', [
        'Gabriel Phthalimide Synthesis',
        'Hoffmann Bromamide Degradation',
        'Diazonium Salt Coupling',
      ]),
      ch('ochem-09', 9, 'Biomolecules', 'Class 12', 'chemistry', 'Peptide Linkage: -CO-NH-', [
        'Glucose Ring Structure',
        'Zwitterion And Isoelectric Point',
        'Nucleic Acids And Vitamins',
      ]),
      ch('ochem-10', 10, 'Polymers', 'Class 12', 'chemistry', 'Degree Of Polymerization = Mpolymer / Mmonomer', [
        'Addition And Condensation Polymers',
        'Nylon-6,6 And Bakelite',
        'Biodegradable Polymers',
      ]),
      ch('ochem-11', 11, 'Chemistry In Everyday Life', 'Class 12', 'chemistry', 'Structure-Activity Therapeutic Classification', [
        'Analgesics And Antibiotics',
        'Antacids And Antihistamines',
        'Artificial Sweeteners And Soaps',
      ]),
    ],
  },
  {
    id: 'maths-11',
    name: 'MATHS 11th',
    domain: 'mathematics',
    subtitle: 'Algebra, Trigonometry, Coordinate Geometry & Foundations',
    chapters: [
      ch('math11-01', 1, 'Sets', 'Class 11', 'mathematics', 'n(A ∪ B) = n(A) + n(B) - n(A ∩ B)', [
        'Subsets And Power Sets',
        'De Morgan’s Laws',
        'Venn Diagrams',
      ]),
      ch('math11-02', 2, 'Relations And Functions', 'Class 11', 'mathematics', 'Domain, Codomain & Range Mapping', [
        'Cartesian Products',
        'Modulus And Greatest Integer Functions',
        'Domain And Range',
      ]),
      ch('math11-03', 3, 'Trigonometric Functions', 'Class 11', 'mathematics', 'sin²θ + cos²θ = 1, sin(A+B) = sinAcosB + cosAsinB', [
        'Compound And Multiple Angles',
        'Transformation Formulae',
        'General Trigonometric Solutions',
      ]),
      ch('math11-04', 4, 'Complex Numbers And Quadratic Equations', 'Class 11', 'mathematics', 'z = r(cosθ + i sinθ), D = b² - 4ac', [
        'Argand Plane And Modulus',
        'Cube Roots Of Unity',
        'Location Of Roots',
      ]),
      ch('math11-05', 5, 'Linear Inequalities', 'Class 11', 'mathematics', 'Wavy Curve Method For Rational Inequalities', [
        'Algebraic Solutions',
        'Modulus Inequalities',
        'Graphical Half-Plane Regions',
      ]),
      ch('math11-06', 6, 'Permutations And Combinations', 'Class 11', 'mathematics', 'nPr = n!/(n-r)!, nCr = n!/(r!(n-r)!)', [
        'Fundamental Counting Principle',
        'Circular Permutations',
        'Distribution Of Objects',
      ]),
      ch('math11-07', 7, 'Binomial Theorem', 'Class 11', 'mathematics', 'Tr+1 = nCr x^(n-r) y^r', [
        'General And Middle Terms',
        'Properties Of Binomial Coefficients',
        'Remainder Problems',
      ]),
      ch('math11-08', 8, 'Sequences And Series', 'Class 11', 'mathematics', 'AM ≥ GM ≥ HM', [
        'Arithmetic And Geometric Progressions',
        'Arithmetico-Geometric Series',
        'Method Of Differences',
      ]),
      ch('math11-09', 9, 'Straight Lines', 'Class 11', 'mathematics', 'd = |ax1 + by1 + c| / √(a² + b²)', [
        'Slope And Intercept Forms',
        'Angle Between Two Lines',
        'Family Of Lines',
      ]),
      ch('math11-10', 10, 'Conic Sections', 'Class 11', 'mathematics', 'x²/a² + y²/b² = 1, y² = 4ax', [
        'Circle And Tangents',
        'Parabola And Focal Chords',
        'Ellipse And Hyperbola Eccentricity',
      ]),
      ch('math11-11', 11, 'Introduction To Three Dimensional Geometry', 'Class 11', 'mathematics', 'd = √((x2-x1)² + (y2-y1)² + (z2-z1)²)', [
        'Coordinate Octants',
        'Distance Formula In 3D',
        'Section Formula In 3D',
      ]),
      ch('math11-12', 12, 'Limits And Derivatives', 'Class 11', 'mathematics', 'lim(x→0) (sin x)/x = 1, d/dx(x^n) = nx^(n-1)', [
        'Standard Indeterminate Forms',
        'Sandwich Theorem',
        'First Principle Derivatives',
      ]),
      ch('math11-13', 13, 'Statistics', 'Class 11', 'mathematics', 'σ² = (1/N)∑(xi - x̄)²', [
        'Mean Deviation',
        'Variance And Standard Deviation',
        'Combined Mean And Variance',
      ]),
      ch('math11-14', 14, 'Probability', 'Class 11', 'mathematics', 'P(A ∪ B) = P(A) + P(B) - P(A ∩ B)', [
        'Sample Space Events',
        'Mutually Exclusive Events',
        'Axiomatic Probability',
      ]),
    ],
  },
  {
    id: 'maths-12',
    name: 'MATHS 12th',
    domain: 'mathematics',
    subtitle: 'Calculus, Matrices, Vectors & Three Dimensional Geometry',
    chapters: [
      ch('math12-01', 1, 'Relations And Functions', 'Class 12', 'mathematics', 'Equivalence = Reflexive + Symmetric + Transitive', [
        'Types Of Relations',
        'One-One And Onto Functions',
        'Composition And Invertibility',
      ]),
      ch('math12-02', 2, 'Inverse Trigonometric Functions', 'Class 12', 'mathematics', 'sin⁻¹x + cos⁻¹x = π/2, x ∈ [-1, 1]', [
        'Principal Value Branches',
        'Domain Restrictions',
        'Sum And Difference Identities',
      ]),
      ch('math12-03', 3, 'Matrices', 'Class 12', 'mathematics', '(AB)^T = B^T A^T, A(adj A) = |A|I', [
        'Matrix Multiplication',
        'Symmetric And Skew-Symmetric',
        'Invertible Matrices',
      ]),
      ch('math12-04', 4, 'Determinants', 'Class 12', 'mathematics', '|adj A| = |A|^(n-1), AX = B', [
        'Properties Of Determinants',
        'Area Of Triangle',
        'Consistency Of Linear Systems',
      ]),
      ch('math12-05', 5, 'Continuity And Differentiability', 'Class 12', 'mathematics', 'LHL = RHL = f(a), LHD = RHD', [
        'Continuity At A Point',
        'Chain Rule And Implicit Differentiation',
        'Parametric And Second Order Derivatives',
      ]),
      ch('math12-06', 6, 'Application Of Derivatives', 'Class 12', 'mathematics', 'dy/dx = 0 At Critical Points', [
        'Rate Of Change',
        'Monotonicity And Tangents',
        'Maxima And Minima',
      ]),
      ch('math12-07', 7, 'Integrals', 'Class 12', 'mathematics', '∫_0^a f(x)dx = ∫_0^a f(a-x)dx', [
        'Substitution And Partial Fractions',
        'Integration By Parts',
        'King’s Property In Definite Integrals',
      ]),
      ch('math12-08', 8, 'Application Of Integrals', 'Class 12', 'mathematics', 'Area = ∫_a^b |f(x) - g(x)| dx', [
        'Area Under Simple Curves',
        'Area Bounded By Parabola And Line',
        'Area Between Two Curves',
      ]),
      ch('math12-09', 9, 'Differential Equations', 'Class 12', 'mathematics', 'IF = e^(∫ P dx), y·(IF) = ∫ Q·(IF) dx', [
        'Order And Degree',
        'Variable Separable & Homogeneous',
        'Linear Differential Equations',
      ]),
      ch('math12-10', 10, 'Vector Algebra', 'Class 12', 'mathematics', 'a·b = |a||b|cosθ, [a b c] = a·(b × c)', [
        'Dot And Cross Products',
        'Scalar Triple Product',
        'Projection Of Vectors',
      ]),
      ch('math12-11', 11, 'Three Dimensional Geometry', 'Class 12', 'mathematics', 'd = |(a2 - a1)·(b1 × b2)| / |b1 × b2|', [
        'Direction Cosines And Ratios',
        'Shortest Distance Between Skew Lines',
        'Planes And Foot Of Perpendicular',
      ]),
      ch('math12-12', 12, 'Linear Programming', 'Class 12', 'mathematics', 'Optimize Z = ax + by Over Corner Points', [
        'Feasible Region',
        'Bounded And Unbounded Solutions',
        'Corner Point Method',
      ]),
      ch('math12-13', 13, 'Probability', 'Class 12', 'mathematics', 'P(A|B) = P(A ∩ B) / P(B)', [
        'Conditional Probability',
        'Bayes’ Theorem',
        'Random Variables And Mean',
      ]),
    ],
  },
];

export function getSubjectById(id: SubjectId): SubjectSection {
  return SUBJECT_SECTIONS.find((s) => s.id === id) || SUBJECT_SECTIONS[0];
}
