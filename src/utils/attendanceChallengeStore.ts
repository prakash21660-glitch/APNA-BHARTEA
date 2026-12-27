import { useEffect, useState } from 'react';
import { EXAMPLE_FORMS_BY_ID } from '../data/exampleAttendanceForms';
import { MentorTrack } from '../types';

export const ATTENDANCE_CONFIG_KEY = 'bhartea_attendance_challenge_config_v1';
export const ATTENDANCE_TRACKER_KEY = 'bhartea_attendance_local_tracker_v1';
export const ATTENDANCE_EVENT = 'bhartea-attendance-challenge-change';

export type ChallengeIconId =
  | 'calendar'
  | 'flame'
  | 'help'
  | 'trophy'
  | 'layers'
  | 'heart'
  | 'target';

export type TopBarThemeId =
  | 'dark'
  | 'emerald'
  | 'amber'
  | 'blue'
  | 'violet'
  | 'rose';

export type FormFrameTheme = 'dark' | 'light';

export type StudentCategory = 'leading' | 'on-track' | 'needs-focus';

export interface AttendanceChallengeConfigItem {
  id: string;
  title: string;
  description: string;
  formPurpose: string;
  targetDays: number;
  pointsPerSubmit: number;
  iconId: ChallengeIconId;
  formUrl: string;
  topBarTitle?: string;
  topBarTheme: TopBarThemeId;
  accentColor: string;
  cardBgColor: string;
  formFrameTheme: FormFrameTheme;
  noticeText: string;
  enabled: boolean;
  showTopBarIcon: boolean;
  showExternalBtn: boolean;
  isDefault?: boolean;
}

export interface AttendancePointsRule {
  defaultPointsPerSubmit: number;
  streakBonusPer7Days: number;
  leadingMinPercent: number;
  onTrackMinPercent: number;
}

export interface AttendanceRosterEntry {
  id: string;
  name: string;
  track: MentorTrack;
  points: number;
  daysCompleted: number;
  targetDays: number;
}

export interface AttendanceMasterConfig {
  challenges: AttendanceChallengeConfigItem[];
  pointsRule: AttendancePointsRule;
  roster: AttendanceRosterEntry[];
}

export interface AttendanceLocalTracker {
  /** Challenge ID -> unique YYYY-MM-DD local date keys checked in */
  checkInsByChallenge: Record<string, string[]>;
  /** All unique YYYY-MM-DD dates when student submitted any form */
  allCheckInDates: string[];
  /** Total earned points across submissions + streak bonuses */
  totalPoints: number;
  /** Number of 7-day streak bonus milestones already awarded */
  streakBonusesAwarded: number;
  /** Display name for the current student on this device */
  myDisplayName: string;
}

export const DEFAULT_POINTS_RULE: AttendancePointsRule = {
  defaultPointsPerSubmit: 10,
  streakBonusPer7Days: 25,
  leadingMinPercent: 70,
  onTrackMinPercent: 35,
};

export const DEFAULT_CHALLENGE_ITEMS: AttendanceChallengeConfigItem[] = [
  {
    id: 'daily-attendance',
    title: '21-Day Daily Attendance Challenge',
    description:
      'Roz apni class presence aur study slot submit karein. 21 din lagatar submit karke strong IIT JEE discipline habit banayein.',
    formPurpose: 'Google Form · Daily Class Presence & Study Slot',
    targetDays: 21,
    pointsPerSubmit: 10,
    iconId: 'calendar',
    formUrl: EXAMPLE_FORMS_BY_ID['daily-attendance'].exampleShareUrl,
    topBarTheme: 'emerald',
    accentColor: '#34D399',
    cardBgColor: '',
    formFrameTheme: 'dark',
    noticeText:
      'Form submit karne ke baad apna daily point earn karne ke liye neeche "Mark Complete" dabana na bhulein.',
    enabled: true,
    showTopBarIcon: true,
    showExternalBtn: true,
    isDefault: true,
  },
  {
    id: 'study-hours',
    title: '10-Hour Deep Study Challenge',
    description:
      'Har din ke self-study ghante, solved questions aur focus rating log karein taaki apni asli mehnat track kar sakein.',
    formPurpose: 'Google Form · Daily Self-Study Hours & Practice Count',
    targetDays: 30,
    pointsPerSubmit: 15,
    iconId: 'flame',
    formUrl: EXAMPLE_FORMS_BY_ID['study-hours'].exampleShareUrl,
    topBarTheme: 'amber',
    accentColor: '#FBBF24',
    cardBgColor: '',
    formFrameTheme: 'dark',
    noticeText:
      'Apne asli study hours imaandari se bharein — consistency rank se zyada important hai.',
    enabled: true,
    showTopBarIcon: true,
    showExternalBtn: true,
    isDefault: true,
  },
  {
    id: 'chapter-doubt',
    title: 'Zero-Doubt Concept Challenge',
    description:
      'Physics, Chemistry aur Maths ke atke hue doubts daily note karein aur concept clear hone tak track karein.',
    formPurpose: 'Google Form · Physics, Chemistry & Maths Doubts',
    targetDays: 14,
    pointsPerSubmit: 10,
    iconId: 'help',
    formUrl: EXAMPLE_FORMS_BY_ID['chapter-doubt'].exampleShareUrl,
    topBarTheme: 'blue',
    accentColor: '#38BDF8',
    cardBgColor: '',
    formFrameTheme: 'dark',
    noticeText: 'Doubt ka chapter name aur exact question number zaroor likhein.',
    enabled: true,
    showTopBarIcon: true,
    showExternalBtn: true,
    isDefault: true,
  },
  {
    id: 'mock-score',
    title: '300-Mark Ranker Mock Challenge',
    description:
      'Har test ke marks, accuracy aur silly mistakes submit karein taaki har agle mock mein rank improve ho.',
    formPurpose: 'Google Form · Test Marks, Accuracy & Mistake Report',
    targetDays: 12,
    pointsPerSubmit: 20,
    iconId: 'trophy',
    formUrl: EXAMPLE_FORMS_BY_ID['mock-score'].exampleShareUrl,
    topBarTheme: 'violet',
    accentColor: '#A78BFA',
    cardBgColor: '',
    formFrameTheme: 'dark',
    noticeText: 'Mock score ke saath apni top 2 silly mistakes zaroor log karein.',
    enabled: true,
    showTopBarIcon: true,
    showExternalBtn: true,
    isDefault: true,
  },
  {
    id: 'backlog-recovery',
    title: '7-Day Backlog Finisher Challenge',
    description:
      'Pending chapters aur backlogs ko chhote daily targets mein tod kar 7 din mein clear karein.',
    formPurpose: 'Google Form · Cleared Backlogs & Next Target',
    targetDays: 7,
    pointsPerSubmit: 15,
    iconId: 'layers',
    formUrl: EXAMPLE_FORMS_BY_ID['backlog-recovery'].exampleShareUrl,
    topBarTheme: 'rose',
    accentColor: '#FB7185',
    cardBgColor: '',
    formFrameTheme: 'dark',
    noticeText: 'Ek din mein sirf 1 realistic backlog goal finish karein.',
    enabled: true,
    showTopBarIcon: true,
    showExternalBtn: true,
    isDefault: true,
  },
  {
    id: 'motivation-support',
    title: 'Distraction-Free Mindset Challenge',
    description:
      'Daily phone distraction, neend aur mental energy check-in bharein taaki exam tak focus bana rahe.',
    formPurpose: 'Google Form · Daily Focus Check-In & Guidance',
    targetDays: 21,
    pointsPerSubmit: 10,
    iconId: 'heart',
    formUrl: EXAMPLE_FORMS_BY_ID['motivation-support'].exampleShareUrl,
    topBarTheme: 'dark',
    accentColor: '#2DD4BF',
    cardBgColor: '',
    formFrameTheme: 'dark',
    noticeText: 'Positive habits roz update karne par extra streak bonus milega.',
    enabled: true,
    showTopBarIcon: true,
    showExternalBtn: true,
    isDefault: true,
  },
];

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLastNDaysKeys(days: number): string[] {
  const out: string[] = [];
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    out.push(`${y}-${m}-${d}`);
  }
  return out;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function cleanHexColor(val: unknown, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed) ? trimmed : fallback;
}

function emitAttendanceChange(): void {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(ATTENDANCE_EVENT));
    }
  } catch {
    // Ignore event dispatch errors
  }
}

export function loadAttendanceMasterConfig(): AttendanceMasterConfig {
  const fallback: AttendanceMasterConfig = {
    challenges: DEFAULT_CHALLENGE_ITEMS.map((c) => ({ ...c })),
    pointsRule: { ...DEFAULT_POINTS_RULE },
    roster: [],
  };
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(ATTENDANCE_CONFIG_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AttendanceMasterConfig>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const rawChallenges = Array.isArray(parsed.challenges)
      ? parsed.challenges
      : fallback.challenges;

    const challenges: AttendanceChallengeConfigItem[] = rawChallenges
      .filter((c) => c && typeof c === 'object' && typeof c.id === 'string')
      .map((c) => ({
        id: String(c.id),
        title:
          typeof c.title === 'string' && c.title.trim()
            ? c.title.trim().slice(0, 80)
            : 'Daily Challenge',
        description:
          typeof c.description === 'string'
            ? c.description.trim().slice(0, 320)
            : '',
        formPurpose:
          typeof c.formPurpose === 'string'
            ? c.formPurpose.trim().slice(0, 120)
            : 'Google Form Challenge',
        targetDays: clampInt(c.targetDays, 1, 365, 21),
        pointsPerSubmit: clampInt(c.pointsPerSubmit, 0, 1000, 10),
        iconId: (c.iconId || 'target') as ChallengeIconId,
        formUrl: typeof c.formUrl === 'string' ? c.formUrl.trim() : '',
        topBarTitle:
          typeof c.topBarTitle === 'string' && c.topBarTitle.trim()
            ? c.topBarTitle.trim().slice(0, 60)
            : undefined,
        topBarTheme: (c.topBarTheme || 'emerald') as TopBarThemeId,
        accentColor: cleanHexColor(c.accentColor, '#34D399'),
        cardBgColor: cleanHexColor(c.cardBgColor, ''),
        formFrameTheme: c.formFrameTheme === 'light' ? 'light' : 'dark',
        noticeText:
          typeof c.noticeText === 'string'
            ? c.noticeText.trim().slice(0, 220)
            : '',
        enabled: typeof c.enabled === 'boolean' ? c.enabled : true,
        showTopBarIcon:
          typeof c.showTopBarIcon === 'boolean' ? c.showTopBarIcon : true,
        showExternalBtn:
          typeof c.showExternalBtn === 'boolean' ? c.showExternalBtn : true,
        isDefault: Boolean(c.isDefault),
      }));

    const pr = parsed.pointsRule || DEFAULT_POINTS_RULE;
    const pointsRule: AttendancePointsRule = {
      defaultPointsPerSubmit: clampInt(
        pr.defaultPointsPerSubmit,
        0,
        1000,
        DEFAULT_POINTS_RULE.defaultPointsPerSubmit
      ),
      streakBonusPer7Days: clampInt(
        pr.streakBonusPer7Days,
        0,
        1000,
        DEFAULT_POINTS_RULE.streakBonusPer7Days
      ),
      leadingMinPercent: clampInt(
        pr.leadingMinPercent,
        10,
        100,
        DEFAULT_POINTS_RULE.leadingMinPercent
      ),
      onTrackMinPercent: clampInt(
        pr.onTrackMinPercent,
        5,
        95,
        DEFAULT_POINTS_RULE.onTrackMinPercent
      ),
    };

    const roster: AttendanceRosterEntry[] = Array.isArray(parsed.roster)
      ? parsed.roster
          .filter(
            (r) =>
              r &&
              typeof r === 'object' &&
              typeof r.id === 'string' &&
              typeof r.name === 'string' &&
              r.name.trim().length > 0
          )
          .map((r) => ({
            id: r.id,
            name: r.name.trim().slice(0, 50),
            track:
              r.track === '11th' || r.track === '12th' || r.track === 'DROPPER'
                ? r.track
                : '11th',
            points: clampInt(r.points, 0, 1000000, 0),
            daysCompleted: clampInt(r.daysCompleted, 0, 365, 0),
            targetDays: clampInt(r.targetDays, 1, 365, 21),
          }))
      : [];

    return {
      challenges:
        challenges.length > 0
          ? challenges
          : DEFAULT_CHALLENGE_ITEMS.map((c) => ({ ...c })),
      pointsRule,
      roster,
    };
  } catch {
    return fallback;
  }
}

export function saveAttendanceMasterConfig(
  next: AttendanceMasterConfig
): AttendanceMasterConfig {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ATTENDANCE_CONFIG_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
  emitAttendanceChange();
  return next;
}

function emptyTracker(): AttendanceLocalTracker {
  return {
    checkInsByChallenge: {},
    allCheckInDates: [],
    totalPoints: 0,
    streakBonusesAwarded: 0,
    myDisplayName: 'You (This Device)',
  };
}

export function loadAttendanceLocalTracker(): AttendanceLocalTracker {
  try {
    if (typeof window === 'undefined') return emptyTracker();
    const raw = window.localStorage.getItem(ATTENDANCE_TRACKER_KEY);
    if (!raw) return emptyTracker();
    const parsed = JSON.parse(raw) as Partial<AttendanceLocalTracker>;
    if (!parsed || typeof parsed !== 'object') return emptyTracker();
    return {
      checkInsByChallenge:
        parsed.checkInsByChallenge &&
        typeof parsed.checkInsByChallenge === 'object'
          ? parsed.checkInsByChallenge
          : {},
      allCheckInDates: Array.isArray(parsed.allCheckInDates)
        ? Array.from(new Set(parsed.allCheckInDates.filter((d) => typeof d === 'string')))
        : [],
      totalPoints: clampInt(parsed.totalPoints, 0, 10000000, 0),
      streakBonusesAwarded: clampInt(parsed.streakBonusesAwarded, 0, 10000, 0),
      myDisplayName:
        typeof parsed.myDisplayName === 'string' && parsed.myDisplayName.trim()
          ? parsed.myDisplayName.trim().slice(0, 40)
          : 'You (This Device)',
    };
  } catch {
    return emptyTracker();
  }
}

export function saveAttendanceLocalTracker(
  next: AttendanceLocalTracker
): AttendanceLocalTracker {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ATTENDANCE_TRACKER_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
  emitAttendanceChange();
  return next;
}

export function computeCurrentStreak(allDates: string[]): number {
  if (allDates.length === 0) return 0;
  const set = new Set(allDates);
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  const keyFor = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;

  // If today isn't checked in yet, start checking from yesterday so streak doesn't falsely drop to 0 mid-day
  if (!set.has(keyFor(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (set.has(keyFor(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeLongestStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const sorted = Array.from(new Set(dates)).sort();
  let best = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00`);
    const curr = new Date(`${sorted[i]}T00:00:00`);
    const diffDays = Math.round(
      (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 1) {
      current += 1;
      if (current > best) best = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return best;
}

export function getDailyCompletionCounts(
  checkInsByChallenge: Record<string, string[]>,
  dateKeys: string[]
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const k of dateKeys) counts[k] = 0;
  Object.values(checkInsByChallenge).forEach((list) => {
    if (!Array.isArray(list)) return;
    for (const d of list) {
      if (d in counts) counts[d] += 1;
    }
  });
  return counts;
}

export function recordChallengeCheckIn(
  challengeId: string,
  pointsToAward: number
): {
  alreadyDoneToday: boolean;
  pointsEarned: number;
  streakBonusEarned: number;
  newStreak: number;
} {
  const today = getTodayKey();
  const tracker = loadAttendanceLocalTracker();
  const config = loadAttendanceMasterConfig();
  const prevList = tracker.checkInsByChallenge[challengeId] || [];

  if (prevList.includes(today)) {
    return {
      alreadyDoneToday: true,
      pointsEarned: 0,
      streakBonusEarned: 0,
      newStreak: computeCurrentStreak(tracker.allCheckInDates),
    };
  }

  const nextList = [...prevList, today];
  const nextAllDates = Array.from(new Set([...tracker.allCheckInDates, today]));
  const newStreak = computeCurrentStreak(nextAllDates);

  let streakBonusEarned = 0;
  let nextBonusesAwarded = tracker.streakBonusesAwarded;
  const milestonesReached = Math.floor(newStreak / 7);
  if (
    config.pointsRule.streakBonusPer7Days > 0 &&
    milestonesReached > nextBonusesAwarded
  ) {
    const newMilestones = milestonesReached - nextBonusesAwarded;
    streakBonusEarned = newMilestones * config.pointsRule.streakBonusPer7Days;
    nextBonusesAwarded = milestonesReached;
  }

  const safePoints = Math.max(0, Math.round(pointsToAward));
  saveAttendanceLocalTracker({
    ...tracker,
    checkInsByChallenge: {
      ...tracker.checkInsByChallenge,
      [challengeId]: nextList,
    },
    allCheckInDates: nextAllDates,
    totalPoints: tracker.totalPoints + safePoints + streakBonusEarned,
    streakBonusesAwarded: nextBonusesAwarded,
  });

  return {
    alreadyDoneToday: false,
    pointsEarned: safePoints,
    streakBonusEarned,
    newStreak,
  };
}

export function resetLocalAttendanceTracker(): AttendanceLocalTracker {
  return saveAttendanceLocalTracker(emptyTracker());
}

export function classifyStudentProgress(
  percent: number,
  rule: AttendancePointsRule
): {
  category: StudentCategory;
  label: string;
  badgeClass: string;
} {
  if (percent >= rule.leadingMinPercent) {
    return {
      category: 'leading',
      label: 'Aage (Leading)',
      badgeClass: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200',
    };
  }
  if (percent >= rule.onTrackMinPercent) {
    return {
      category: 'on-track',
      label: 'Active (On Track)',
      badgeClass: 'bg-amber-400/20 border-amber-400/50 text-amber-200',
    };
  }
  return {
    category: 'needs-focus',
    label: 'Piche (Needs Focus)',
    badgeClass: 'bg-rose-500/20 border-rose-400/50 text-rose-200',
  };
}

export function useAttendanceChallenges(): {
  config: AttendanceMasterConfig;
  tracker: AttendanceLocalTracker;
  currentStreak: number;
} {
  const [config, setConfig] = useState<AttendanceMasterConfig>(() =>
    loadAttendanceMasterConfig()
  );
  const [tracker, setTracker] = useState<AttendanceLocalTracker>(() =>
    loadAttendanceLocalTracker()
  );

  useEffect(() => {
    const syncAll = () => {
      setConfig(loadAttendanceMasterConfig());
      setTracker(loadAttendanceLocalTracker());
    };
    const onStorage = (ev: StorageEvent) => {
      if (
        ev.key === ATTENDANCE_CONFIG_KEY ||
        ev.key === ATTENDANCE_TRACKER_KEY
      ) {
        syncAll();
      }
    };
    window.addEventListener(ATTENDANCE_EVENT, syncAll);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(ATTENDANCE_EVENT, syncAll);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const currentStreak = computeCurrentStreak(tracker.allCheckInDates);
  return { config, tracker, currentStreak };
}
