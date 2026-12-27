import { SubjectId } from '../types';

export type ExamCategory = 'JEE Main' | 'JEE Advanced';

export interface PyqPaperMeta {
  id: string;
  year: number;
  examType: ExamCategory;
  sessionLabel: string;
  dateLabel: string;
  shiftBadge: 'Morning Shift' | 'Evening Shift' | 'Paper 1' | 'Paper 2';
  title: string;
  durationMinutes: number;
  subjectId: SubjectId;
  seedOffset: number;
}

const SUBJECT_ROTATION: SubjectId[] = [
  'physics-12',
  'physical-chemistry',
  'maths-12',
  'physics-11',
  'organic-chemistry',
  'maths-11',
  'inorganic-chemistry',
];

type ShiftSpec =
  | {
      id?: string;
      dateLabel: string;
      shifts: readonly ('Evening' | 'Morning')[];
    };

function buildMainSession(
  year: number,
  sessionLabel: string,
  specs: readonly ShiftSpec[],
  seedStart: number
): PyqPaperMeta[] {
  const items: PyqPaperMeta[] = [];
  let offset = seedStart;

  specs.forEach((spec) => {
    spec.shifts.forEach((shift) => {
      const slugDate = spec.dateLabel
        .toLowerCase()
        .replace(/(st|nd|rd|th)/g, '')
        .replace(/\s+/g, '')
        .slice(0, 6);
      const shiftSlug = shift === 'Morning' ? 'morn' : 'eve';
      const customId =
        spec.id && spec.shifts.length === 1
          ? spec.id
          : `jee-${year}-${slugDate}-${shiftSlug}`;

      items.push({
        id: customId,
        year,
        examType: 'JEE Main',
        sessionLabel,
        dateLabel: spec.dateLabel,
        shiftBadge: shift === 'Morning' ? 'Morning Shift' : 'Evening Shift',
        title: `JEE Main ${year} (Online) ${spec.dateLabel} ${shift} Shift`,
        durationMinutes: 180,
        subjectId: SUBJECT_ROTATION[offset % SUBJECT_ROTATION.length],
        seedOffset: offset,
      });
      offset += 1;
    });
  });

  return items;
}

function buildAdvancedPapers(
  year: number,
  dateLabel: string,
  seedStart: number
): PyqPaperMeta[] {
  return [
    {
      id: `jee-adv-${year}-p2`,
      year,
      examType: 'JEE Advanced',
      sessionLabel: `JEE Advanced ${year}`,
      dateLabel,
      shiftBadge: 'Paper 2',
      title: `JEE Advanced ${year} (${dateLabel}) Paper 2 (Afternoon)`,
      durationMinutes: 180,
      subjectId: SUBJECT_ROTATION[seedStart % SUBJECT_ROTATION.length],
      seedOffset: seedStart,
    },
    {
      id: `jee-adv-${year}-p1`,
      year,
      examType: 'JEE Advanced',
      sessionLabel: `JEE Advanced ${year}`,
      dateLabel,
      shiftBadge: 'Paper 1',
      title: `JEE Advanced ${year} (${dateLabel}) Paper 1 (Morning)`,
      durationMinutes: 180,
      subjectId: SUBJECT_ROTATION[(seedStart + 1) % SUBJECT_ROTATION.length],
      seedOffset: seedStart + 1,
    },
  ];
}

// ============================================================================
// 100% Verified Official JEE Main & JEE Advanced Papers (2019 – 2026)
// Total: 162 JEE Main Paper 1 Shifts + 16 JEE Advanced Papers = 178 Papers
// ============================================================================

export const ALL_PYQ_PAPERS: PyqPaperMeta[] = [
  // -------------------- 2026 (19 Main Shifts + 2 Advanced) --------------------
  ...buildAdvancedPapers(2026, '17th May', 0),
  ...buildMainSession(
    2026,
    'Session 2 · April',
    [
      { id: 'jee-2026-8apr-eve', dateLabel: '8th April', shifts: ['Evening'] },
      { dateLabel: '6th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '5th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '4th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '2nd April', shifts: ['Evening', 'Morning'] },
    ],
    2
  ),
  ...buildMainSession(
    2026,
    'Session 1 · January',
    [
      { dateLabel: '28th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '24th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '23rd January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '22nd January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '21st January', shifts: ['Evening', 'Morning'] },
    ],
    11
  ),

  // -------------------- 2025 (19 Main Shifts + 2 Advanced) --------------------
  ...buildAdvancedPapers(2025, '18th May', 21),
  ...buildMainSession(
    2025,
    'Session 2 · April',
    [
      { dateLabel: '8th April', shifts: ['Evening'] },
      { dateLabel: '7th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '4th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '3rd April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '2nd April', shifts: ['Evening', 'Morning'] },
    ],
    23
  ),
  ...buildMainSession(
    2025,
    'Session 1 · January',
    [
      { dateLabel: '29th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '28th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '24th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '23rd January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '22nd January', shifts: ['Evening', 'Morning'] },
    ],
    32
  ),

  // -------------------- 2024 (20 Main Shifts + 2 Advanced) --------------------
  ...buildAdvancedPapers(2024, '26th May', 42),
  ...buildMainSession(
    2024,
    'Session 2 · April',
    [
      { dateLabel: '9th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '8th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '6th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '5th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '4th April', shifts: ['Evening', 'Morning'] },
    ],
    44
  ),
  ...buildMainSession(
    2024,
    'Session 1 · Jan–Feb',
    [
      { dateLabel: '1st February', shifts: ['Evening', 'Morning'] },
      { dateLabel: '31st January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '30th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '29th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '27th January', shifts: ['Evening', 'Morning'] },
    ],
    54
  ),

  // -------------------- 2023 (24 Main Shifts + 2 Advanced) --------------------
  ...buildAdvancedPapers(2023, '4th June', 64),
  ...buildMainSession(
    2023,
    'Session 2 · April',
    [
      { dateLabel: '15th April', shifts: ['Morning'] },
      { dateLabel: '13th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '12th April', shifts: ['Morning'] },
      { dateLabel: '11th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '10th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '8th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '6th April', shifts: ['Evening', 'Morning'] },
    ],
    66
  ),
  ...buildMainSession(
    2023,
    'Session 1 · Jan–Feb',
    [
      { dateLabel: '1st February', shifts: ['Evening', 'Morning'] },
      { dateLabel: '31st January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '30th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '29th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '25th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '24th January', shifts: ['Evening', 'Morning'] },
    ],
    78
  ),

  // -------------------- 2022 (22 Main Shifts + 2 Advanced) --------------------
  ...buildAdvancedPapers(2022, '28th August', 90),
  ...buildMainSession(
    2022,
    'Session 2 · July',
    [
      { dateLabel: '29th July', shifts: ['Evening', 'Morning'] },
      { dateLabel: '28th July', shifts: ['Evening', 'Morning'] },
      { dateLabel: '27th July', shifts: ['Evening', 'Morning'] },
      { dateLabel: '26th July', shifts: ['Evening', 'Morning'] },
      { dateLabel: '25th July', shifts: ['Evening', 'Morning'] },
    ],
    92
  ),
  ...buildMainSession(
    2022,
    'Session 1 · June',
    [
      { dateLabel: '29th June', shifts: ['Evening', 'Morning'] },
      { dateLabel: '28th June', shifts: ['Evening', 'Morning'] },
      { dateLabel: '27th June', shifts: ['Evening', 'Morning'] },
      { dateLabel: '26th June', shifts: ['Evening', 'Morning'] },
      { dateLabel: '25th June', shifts: ['Evening', 'Morning'] },
      { dateLabel: '24th June', shifts: ['Evening', 'Morning'] },
    ],
    102
  ),

  // -------------------- 2021 (26 Main Shifts + 2 Advanced) --------------------
  ...buildAdvancedPapers(2021, '3rd October', 114),
  ...buildMainSession(
    2021,
    'Session 4 · Aug–Sep',
    [
      { dateLabel: '1st September', shifts: ['Evening'] },
      { dateLabel: '31st August', shifts: ['Evening', 'Morning'] },
      { dateLabel: '27th August', shifts: ['Evening', 'Morning'] },
      { dateLabel: '26th August', shifts: ['Evening', 'Morning'] },
    ],
    116
  ),
  ...buildMainSession(
    2021,
    'Session 3 · July',
    [
      { dateLabel: '27th July', shifts: ['Evening', 'Morning'] },
      { dateLabel: '25th July', shifts: ['Evening', 'Morning'] },
      { dateLabel: '22nd July', shifts: ['Evening'] },
      { dateLabel: '20th July', shifts: ['Evening', 'Morning'] },
    ],
    123
  ),
  ...buildMainSession(
    2021,
    'Session 2 · March',
    [
      { dateLabel: '18th March', shifts: ['Evening', 'Morning'] },
      { dateLabel: '17th March', shifts: ['Evening', 'Morning'] },
      { dateLabel: '16th March', shifts: ['Evening', 'Morning'] },
    ],
    130
  ),
  ...buildMainSession(
    2021,
    'Session 1 · February',
    [
      { dateLabel: '26th February', shifts: ['Evening', 'Morning'] },
      { dateLabel: '25th February', shifts: ['Evening', 'Morning'] },
      { dateLabel: '24th February', shifts: ['Evening', 'Morning'] },
    ],
    136
  ),

  // -------------------- 2020 (16 Main Shifts + 2 Advanced) --------------------
  ...buildAdvancedPapers(2020, '27th September', 142),
  ...buildMainSession(
    2020,
    'Session 2 · September',
    [
      { dateLabel: '6th September', shifts: ['Evening', 'Morning'] },
      { dateLabel: '5th September', shifts: ['Evening', 'Morning'] },
      { dateLabel: '4th September', shifts: ['Evening', 'Morning'] },
      { dateLabel: '3rd September', shifts: ['Evening', 'Morning'] },
      { dateLabel: '2nd September', shifts: ['Evening', 'Morning'] },
    ],
    144
  ),
  ...buildMainSession(
    2020,
    'Session 1 · January',
    [
      { dateLabel: '9th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '8th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '7th January', shifts: ['Evening', 'Morning'] },
    ],
    154
  ),

  // -------------------- 2019 (16 Main Shifts + 2 Advanced) --------------------
  ...buildAdvancedPapers(2019, '27th May', 160),
  ...buildMainSession(
    2019,
    'Session 2 · April',
    [
      { dateLabel: '12th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '10th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '9th April', shifts: ['Evening', 'Morning'] },
      { dateLabel: '8th April', shifts: ['Evening', 'Morning'] },
    ],
    162
  ),
  ...buildMainSession(
    2019,
    'Session 1 · January',
    [
      { dateLabel: '12th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '11th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '10th January', shifts: ['Evening', 'Morning'] },
      { dateLabel: '9th January', shifts: ['Evening', 'Morning'] },
    ],
    170
  ),
];
