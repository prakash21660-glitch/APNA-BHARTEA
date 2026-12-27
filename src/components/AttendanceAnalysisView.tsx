import {
  ArrowLeft,
  Award,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Flame,
  ShieldCheck,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { MentorTrack } from '../types';
import {
  AttendanceMasterConfig,
  AttendanceLocalTracker,
  classifyStudentProgress,
  computeCurrentStreak,
  computeLongestStreak,
  getDailyCompletionCounts,
  getLastNDaysKeys,
  getTodayKey,
  StudentCategory,
} from '../utils/attendanceChallengeStore';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

export interface AnalysisChallengeSummary {
  id: string;
  title: string;
  description?: string;
  formPurpose: string;
  targetDays: number;
  pointsPerSubmit: number;
  accentColor: string;
}

interface AttendanceAnalysisViewProps {
  track: MentorTrack;
  challenges: AnalysisChallengeSummary[];
  config: AttendanceMasterConfig;
  tracker: AttendanceLocalTracker;
  currentStreak: number;
  adminEnabled: boolean;
  onOpenAdmin: () => void;
  onOpenChallengeForm: (challengeId: string) => void;
  onBack: () => void;
}

const ANALYSIS_BAR_KEY = 'mentor:attendance-analysis';

const ProgressRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  label?: string;
  sublabel?: string;
}> = ({
  percent,
  size = 104,
  strokeWidth = 9,
  color,
  label,
  sublabel,
}) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        <span
          className={`font-black text-white tabular-nums ${
            size >= 96 ? 'text-xl' : 'text-sm'
          }`}
        >
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

function getShortDayLabel(dateKey: string): string {
  const dt = new Date(`${dateKey}T00:00:00`);
  return dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
}

function getHeatmapCellClass(count: number, isToday: boolean): string {
  if (count >= 3) {
    return 'bg-emerald-400 border-emerald-200 text-slate-950 shadow-[0_0_8px_rgba(52,211,153,0.4)]';
  }
  if (count === 2) {
    return 'bg-emerald-500/80 border-emerald-300/80 text-slate-950';
  }
  if (count === 1) {
    return 'bg-emerald-500/35 border-emerald-400/50 text-emerald-100';
  }
  if (isToday) {
    return 'bg-amber-400/15 border-amber-400/65 text-amber-200';
  }
  return 'bg-black/50 border-white/10 text-slate-500';
}

export const AttendanceAnalysisView: React.FC<AttendanceAnalysisViewProps> = ({
  track,
  challenges,
  config,
  tracker,
  currentStreak,
  adminEnabled,
  onOpenAdmin,
  onOpenChallengeForm,
  onBack,
}) => {
  const { headerStyle } = useTopBarTheme(ANALYSIS_BAR_KEY);
  const [activeTab, setActiveTab] = useState<'overview' | 'challenges' | 'board'>(
    'overview'
  );
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>('all');
  const [boardFilter, setBoardFilter] = useState<'all' | StudentCategory>('all');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  const todayKey = getTodayKey();
  const last7Days = useMemo(() => getLastNDaysKeys(7), []);
  const last14Days = useMemo(() => getLastNDaysKeys(14), []);
  const last30Days = useMemo(() => getLastNDaysKeys(30), []);

  const dailyCounts30 = useMemo(
    () => getDailyCompletionCounts(tracker.checkInsByChallenge, last30Days),
    [last30Days, tracker.checkInsByChallenge]
  );

  const longestOverallStreak = useMemo(
    () => computeLongestStreak(tracker.allCheckInDates),
    [tracker.allCheckInDates]
  );

  const activeDaysLast30 = useMemo(
    () => last30Days.filter((k) => (dailyCounts30[k] || 0) > 0).length,
    [dailyCounts30, last30Days]
  );
  const missedDaysLast30 = Math.max(0, 30 - activeDaysLast30);

  const maxDaily7 = useMemo(
    () =>
      Math.max(
        1,
        challenges.length,
        ...last7Days.map((k) => dailyCounts30[k] || 0)
      ),
    [challenges.length, dailyCounts30, last7Days]
  );

  const challengeStats = useMemo(() => {
    return challenges.map((ch) => {
      const dates = Array.from(
        new Set(tracker.checkInsByChallenge[ch.id] || [])
      ).sort();
      const dateSet = new Set(dates);
      const completedDays = dates.length;
      const targetDays = Math.max(1, ch.targetDays);
      const percent = Math.min(
        100,
        Math.round((completedDays / targetDays) * 100)
      );
      const remainingDays = Math.max(0, targetDays - completedDays);
      const doneToday = dateSet.has(todayKey);
      const streak = computeCurrentStreak(dates);
      const bestStreak = computeLongestStreak(dates);
      const earnedPoints = completedDays * ch.pointsPerSubmit;
      const activeLast14 = last14Days.filter((k) => dateSet.has(k)).length;
      return {
        ...ch,
        dates,
        dateSet,
        completedDays,
        targetDays,
        percent,
        remainingDays,
        doneToday,
        streak,
        bestStreak,
        earnedPoints,
        activeLast14,
      };
    });
  }, [challenges, last14Days, todayKey, tracker.checkInsByChallenge]);

  const completedTodayCount = challengeStats.filter((c) => c.doneToday).length;
  const totalCheckInsAll = challengeStats.reduce(
    (s, c) => s + c.completedDays,
    0
  );
  const totalTargetAll = Math.max(
    1,
    challengeStats.reduce((s, c) => s + c.targetDays, 0)
  );
  const overallPercent = Math.min(
    100,
    Math.round((totalCheckInsAll / totalTargetAll) * 100)
  );
  const myCategory = classifyStudentProgress(overallPercent, config.pointsRule);

  // Next 7-day streak bonus milestone
  const streakBonusPts = config.pointsRule.streakBonusPer7Days;
  const daysIntoCycle = currentStreak % 7;
  const daysToNextBonus = currentStreak === 0 ? 7 : 7 - daysIntoCycle;

  const visibleChallengeStats =
    selectedChallengeId === 'all'
      ? challengeStats
      : challengeStats.filter((c) => c.id === selectedChallengeId);

  const boardEntries = useMemo(() => {
    const me = {
      id: '__self__',
      name: tracker.myDisplayName || 'You (This Device)',
      track,
      points: tracker.totalPoints,
      daysCompleted: tracker.allCheckInDates.length,
      targetDays: Math.max(21, challenges[0]?.targetDays || 21),
      percent: overallPercent,
      isSelf: true,
    };
    const others = config.roster.map((r) => ({
      ...r,
      percent: Math.min(
        100,
        Math.round((r.daysCompleted / Math.max(1, r.targetDays)) * 100)
      ),
      isSelf: false,
    }));
    return [me, ...others]
      .map((entry) => ({
        ...entry,
        meta: classifyStudentProgress(entry.percent, config.pointsRule),
      }))
      .sort((a, b) => b.points - a.points || b.percent - a.percent);
  }, [
    challenges,
    config.pointsRule,
    config.roster,
    overallPercent,
    track,
    tracker.allCheckInDates.length,
    tracker.myDisplayName,
    tracker.totalPoints,
  ]);

  const categoryCounts = useMemo(() => {
    return {
      leading: boardEntries.filter((e) => e.meta.category === 'leading').length,
      onTrack: boardEntries.filter((e) => e.meta.category === 'on-track').length,
      needsFocus: boardEntries.filter((e) => e.meta.category === 'needs-focus')
        .length,
    };
  }, [boardEntries]);

  const filteredBoard =
    boardFilter === 'all'
      ? boardEntries
      : boardEntries.filter((e) => e.meta.category === boardFilter);

  const strongestChallenge = useMemo(
    () =>
      challengeStats.length > 0
        ? [...challengeStats].sort((a, b) => b.percent - a.percent)[0]
        : null,
    [challengeStats]
  );

  return (
    <div className="fixed inset-0 z-30 h-[100dvh] w-full bg-[#050811] text-slate-100 flex flex-col overflow-hidden">
      {/* Dedicated Top Navigation Bar for Analysis Screen */}
      <header
        style={headerStyle}
        className="w-full shrink-0 pt-[env(safe-area-inset-top,0px)] z-40 bg-gradient-to-r from-[#071929] via-[#0B2338] to-[#081524] border-b border-cyan-400/25 shadow-[0_6px_22px_rgba(0,0,0,0.65)] select-none"
      >
        <div className="app-bar-safe-x w-full h-14 sm:h-16 px-3 sm:px-5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Attendance Challenges"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer shrink-0"
            >
              <ArrowLeft
                className="w-4 h-4 stroke-[2.5] animate-back-nudge"
                aria-hidden="true"
              />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-black text-white tracking-wide uppercase truncate">
                  Analysis
                </h1>
                <span className="px-2 py-0.5 rounded bg-cyan-400/15 border border-cyan-400/45 text-[10px] font-extrabold text-cyan-200 uppercase shrink-0">
                  {track}
                </span>
              </div>
              <p className="text-[10.5px] text-cyan-100/70 truncate hidden min-[380px]:block">
                Total &amp; Challenge-Wise Discipline Analytics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <TopBarColorButton
              barKey={ANALYSIS_BAR_KEY}
              barLabel="Attendance Analysis Top Bar"
              previewTitle="ATTENDANCE ANALYSIS"
            />
            {adminEnabled && (
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Open Attendance Admin Panel"
                title="Attendance Admin Panel"
                className="w-9 h-9 rounded-xl bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/55 text-amber-200 flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Clean 3-Tab Analytics Switcher */}
      <div
        role="tablist"
        aria-label="Analysis Views"
        className="w-full shrink-0 px-3 sm:px-5 py-2.5 border-b border-white/10 bg-[#070B16]"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-3 gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
            className={`h-9 px-2 rounded-xl text-[11px] sm:text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'overview'
                ? 'bg-cyan-400/20 border-cyan-300/70 text-cyan-100'
                : 'bg-white/[0.04] border-white/10 text-slate-300'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Total</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'challenges'}
            onClick={() => setActiveTab('challenges')}
            className={`h-9 px-2 rounded-xl text-[11px] sm:text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'challenges'
                ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-100'
                : 'bg-white/[0.04] border-white/10 text-slate-300'
            }`}
          >
            <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Challenges</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'board'}
            onClick={() => setActiveTab('board')}
            className={`h-9 px-2 rounded-xl text-[11px] sm:text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'board'
                ? 'bg-amber-400/20 border-amber-400/70 text-amber-100'
                : 'bg-white/[0.04] border-white/10 text-slate-300'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Rank Board</span>
          </button>
        </div>
      </div>

      {/* Scrollable Analytics Body */}
      <main className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-4 pb-16">
        <div className="max-w-3xl mx-auto space-y-4">
          {/* ==================== TAB 1: TOTAL ANALYSIS ==================== */}
          {activeTab === 'overview' && (
            <>
              {/* Hero Consistency Score Ring Card */}
              <section className="rounded-3xl bg-gradient-to-br from-[#0D2136] via-[#0B172B] to-[#08101E] border border-cyan-400/30 p-5 flex flex-col sm:flex-row items-center gap-5 shadow-[0_14px_38px_rgba(0,0,0,0.5)]">
                <ProgressRing
                  percent={overallPercent}
                  size={122}
                  strokeWidth={11}
                  color={
                    myCategory.category === 'leading'
                      ? '#34D399'
                      : myCategory.category === 'on-track'
                        ? '#FBBF24'
                        : '#38BDF8'
                  }
                  sublabel="Overall"
                />

                <div className="flex-1 min-w-0 text-center sm:text-left space-y-2.5">
                  <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                    <span
                      className={`px-2.5 py-1 rounded-lg border text-[10.5px] font-extrabold uppercase tracking-wider ${myCategory.badgeClass}`}
                    >
                      {myCategory.label}
                    </span>
                    <span className="text-[11px] font-bold text-slate-300 tabular-nums">
                      {totalCheckInsAll} / {totalTargetAll} total check-ins
                    </span>
                  </div>

                  <h2 className="text-lg sm:text-xl font-black text-white leading-tight">
                    Aapki Overall Discipline Score
                  </h2>

                  <div className="flex items-center justify-center sm:justify-start gap-4 text-xs font-bold flex-wrap">
                    <span className="inline-flex items-center gap-1 text-orange-300 tabular-nums">
                      <Flame className="w-4 h-4" aria-hidden="true" />
                      Streak: {currentStreak}d
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-300 tabular-nums">
                      <Trophy className="w-4 h-4" aria-hidden="true" />
                      Best: {longestOverallStreak}d
                    </span>
                    {strongestChallenge && strongestChallenge.completedDays > 0 && (
                      <span className="inline-flex items-center gap-1 text-emerald-300 truncate max-w-[200px]">
                        <TrendingUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Top: {strongestChallenge.percent}%
                      </span>
                    )}
                  </div>
                </div>
              </section>

              {/* 4-Card Executive KPI Grid */}
              <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-2xl bg-[#0D1426] border border-white/10 p-3.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-300">
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Total Points</span>
                  </div>
                  <div className="text-2xl font-black text-white mt-1 tabular-nums">
                    {tracker.totalPoints}
                  </div>
                  <div className="text-[10.5px] text-slate-400 mt-0.5">
                    All challenges combined
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0D1426] border border-white/10 p-3.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                    <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Active Days</span>
                  </div>
                  <div className="text-2xl font-black text-white mt-1 tabular-nums">
                    {activeDaysLast30}
                    <span className="text-xs font-bold text-slate-400">/30</span>
                  </div>
                  <div className="text-[10.5px] text-slate-400 mt-0.5">
                    Last 30 days
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0D1426] border border-white/10 p-3.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-cyan-300">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Done Today</span>
                  </div>
                  <div className="text-2xl font-black text-white mt-1 tabular-nums">
                    {completedTodayCount}
                    <span className="text-xs font-bold text-slate-400">
                      /{challenges.length}
                    </span>
                  </div>
                  <div className="text-[10.5px] text-slate-400 mt-0.5">
                    {completedTodayCount === challenges.length &&
                    challenges.length > 0
                      ? 'All done!'
                      : 'Keep going'}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0D1426] border border-white/10 p-3.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-rose-300">
                    <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Missed (30d)</span>
                  </div>
                  <div className="text-2xl font-black text-white mt-1 tabular-nums">
                    {missedDaysLast30}
                  </div>
                  <div className="text-[10.5px] text-slate-400 mt-0.5">
                    Days without check-in
                  </div>
                </div>
              </section>

              {/* Next Streak Bonus Milestone Card */}
              {streakBonusPts > 0 && (
                <section className="rounded-2xl bg-gradient-to-r from-[#2A1B08] via-[#1C140A] to-[#0D1426] border border-amber-400/40 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                    <span className="text-amber-200 inline-flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-amber-300" aria-hidden="true" />
                      Next 7-Day Streak Bonus (+{streakBonusPts} pts)
                    </span>
                    <span className="text-white tabular-nums">
                      {daysToNextBonus} day{daysToNextBonus === 1 ? '' : 's'} left
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-black/60 border border-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-200 transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(((7 - daysToNextBonus) / 7) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </section>
              )}

              {/* Weekly 7-Day Activity Bar Chart */}
              <section className="rounded-3xl bg-[#0D1426] border border-white/10 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    Last 7 Days Activity Graph
                  </h3>
                  <span className="text-[11px] text-slate-400 font-semibold">
                    Forms / Day
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-2 items-end h-36 pt-2">
                  {last7Days.map((key) => {
                    const count = dailyCounts30[key] || 0;
                    const heightPct =
                      count === 0
                        ? 8
                        : Math.max(18, Math.round((count / maxDaily7) * 100));
                    const isToday = key === todayKey;
                    return (
                      <div
                        key={key}
                        className="flex flex-col items-center justify-end gap-1.5 h-full"
                      >
                        <span className="text-[10.5px] font-black text-slate-200 tabular-nums">
                          {count}
                        </span>
                        <div className="w-full flex-1 flex items-end justify-center">
                          <div
                            className={`w-full max-w-[34px] rounded-t-lg transition-all duration-500 ${
                              count > 0
                                ? 'bg-gradient-to-t from-emerald-500 to-cyan-300 shadow-[0_0_12px_rgba(52,211,153,0.3)]'
                                : 'bg-white/10'
                            } ${isToday ? 'ring-1 ring-amber-300' : ''}`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span
                          className={`text-[10px] font-bold ${
                            isToday ? 'text-amber-300' : 'text-slate-400'
                          }`}
                        >
                          {getShortDayLabel(key)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 30-Day Consistency Heatmap Calendar */}
              <section className="rounded-3xl bg-[#0D1426] border border-white/10 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    30-Day Consistency Heatmap
                  </h3>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400">
                    <span>0</span>
                    <span className="w-3 h-3 rounded bg-black/50 border border-white/10" />
                    <span className="w-3 h-3 rounded bg-emerald-500/35 border border-emerald-400/50" />
                    <span className="w-3 h-3 rounded bg-emerald-500/80 border border-emerald-300/80" />
                    <span className="w-3 h-3 rounded bg-emerald-400 border border-emerald-200" />
                    <span>3+</span>
                  </div>
                </div>

                <div className="grid grid-cols-10 sm:grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5">
                  {last30Days.map((key) => {
                    const count = dailyCounts30[key] || 0;
                    const isToday = key === todayKey;
                    const dayNum = key.slice(-2);
                    return (
                      <div
                        key={key}
                        title={`${key}: ${count} challenge(s) done`}
                        className={`h-7 rounded-md border text-[10px] font-extrabold flex items-center justify-center tabular-nums ${getHeatmapCellClass(
                          count,
                          isToday
                        )}`}
                      >
                        {dayNum}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* All Challenges Comparison Bars */}
              <section className="rounded-3xl bg-[#0D1426] border border-white/10 p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    Challenge-Wise Comparison
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('challenges')}
                    className="text-xs font-bold text-cyan-300 hover:underline cursor-pointer"
                  >
                    Deep Analysis →
                  </button>
                </div>

                <div className="space-y-3">
                  {challengeStats.map((ch) => (
                    <div key={ch.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-white truncate">
                          {ch.title}
                        </span>
                        <span
                          className="font-black tabular-nums shrink-0"
                          style={{ color: ch.accentColor }}
                        >
                          {ch.completedDays}/{ch.targetDays}d ({ch.percent}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-black/60 border border-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${ch.percent}%`,
                            backgroundColor: ch.accentColor,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* ==================== TAB 2: CHALLENGE-WISE ANALYSIS ==================== */}
          {activeTab === 'challenges' && (
            <>
              {/* Challenge Selector Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedChallengeId('all')}
                  className={`h-8 px-3 rounded-xl text-[11px] font-extrabold border cursor-pointer shrink-0 ${
                    selectedChallengeId === 'all'
                      ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-100'
                      : 'bg-[#0D1426] border-white/10 text-slate-300'
                  }`}
                >
                  All ({challengeStats.length})
                </button>
                {challengeStats.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChallengeId(ch.id)}
                    className={`h-8 px-3 rounded-xl text-[11px] font-bold border cursor-pointer shrink-0 max-w-[200px] truncate ${
                      selectedChallengeId === ch.id
                        ? 'bg-cyan-400/20 border-cyan-300/70 text-cyan-100'
                        : 'bg-[#0D1426] border-white/10 text-slate-300'
                    }`}
                  >
                    {ch.title}
                  </button>
                ))}
              </div>

              <div className="space-y-3.5">
                {visibleChallengeStats.map((ch) => (
                  <section
                    key={ch.id}
                    className="rounded-3xl bg-[#0D1426] border border-white/12 p-4 sm:p-5 space-y-4"
                  >
                    {/* Header with Progress Ring */}
                    <div className="flex items-center gap-4">
                      <ProgressRing
                        percent={ch.percent}
                        size={78}
                        strokeWidth={7}
                        color={ch.accentColor}
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold uppercase ${
                              ch.percent >= 100
                                ? 'bg-amber-400/20 border-amber-400/55 text-amber-200'
                                : ch.doneToday
                                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                  : 'bg-white/5 border-white/15 text-slate-300'
                            }`}
                          >
                            {ch.percent >= 100
                              ? 'Completed!'
                              : ch.doneToday
                                ? 'Done Today'
                                : 'Pending Today'}
                          </span>
                          <span className="text-[10.5px] font-bold text-slate-400 tabular-nums">
                            +{ch.pointsPerSubmit} pts/day
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                          {ch.title}
                        </h3>
                        <p className="text-[11.5px] text-slate-300/85 line-clamp-2">
                          {ch.description || ch.formPurpose}
                        </p>
                      </div>
                    </div>

                    {/* 4 Challenge-Specific Metrics */}
                    <div className="grid grid-cols-4 gap-2">
                      <div className="rounded-xl bg-black/50 border border-white/10 p-2.5 text-center">
                        <div className="text-[9.5px] font-bold uppercase text-slate-400">
                          Done
                        </div>
                        <div className="text-sm font-black text-white mt-0.5 tabular-nums">
                          {ch.completedDays}/{ch.targetDays}
                        </div>
                      </div>
                      <div className="rounded-xl bg-black/50 border border-white/10 p-2.5 text-center">
                        <div className="text-[9.5px] font-bold uppercase text-orange-300">
                          Streak
                        </div>
                        <div className="text-sm font-black text-white mt-0.5 tabular-nums">
                          {ch.streak}d
                        </div>
                      </div>
                      <div className="rounded-xl bg-black/50 border border-white/10 p-2.5 text-center">
                        <div className="text-[9.5px] font-bold uppercase text-cyan-300">
                          Best
                        </div>
                        <div className="text-sm font-black text-white mt-0.5 tabular-nums">
                          {ch.bestStreak}d
                        </div>
                      </div>
                      <div className="rounded-xl bg-black/50 border border-white/10 p-2.5 text-center">
                        <div className="text-[9.5px] font-bold uppercase text-amber-300">
                          Points
                        </div>
                        <div className="text-sm font-black text-amber-200 mt-0.5 tabular-nums">
                          {ch.earnedPoints}
                        </div>
                      </div>
                    </div>

                    {/* 14-Day Mini Activity Strip */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-400">
                        <span>Last 14 Days Tracker</span>
                        <span className="tabular-nums">
                          {ch.activeLast14}/14 active · {ch.remainingDays}d left
                        </span>
                      </div>
                      <div className="grid grid-cols-7 sm:grid-cols-[repeat(14,minmax(0,1fr))] gap-1">
                        {last14Days.map((key) => {
                          const done = ch.dateSet.has(key);
                          const isToday = key === todayKey;
                          return (
                            <div
                              key={key}
                              title={`${key}${done ? ' · Done' : ''}`}
                              className={`h-5 rounded border flex items-center justify-center text-[8.5px] font-bold tabular-nums ${
                                done
                                  ? 'text-slate-950 border-white/40'
                                  : isToday
                                    ? 'bg-amber-400/15 border-amber-400/60 text-amber-200'
                                    : 'bg-black/50 border-white/10 text-slate-500'
                              }`}
                              style={
                                done
                                  ? { backgroundColor: ch.accentColor }
                                  : undefined
                              }
                            >
                              {key.slice(-2)}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Jump to Challenge Form */}
                    <button
                      type="button"
                      onClick={() => onOpenChallengeForm(ch.id)}
                      className="w-full h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-extrabold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>
                        {ch.doneToday
                          ? 'View Form Again'
                          : `Open Form & Earn +${ch.pointsPerSubmit} pts`}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </section>
                ))}
              </div>
            </>
          )}

          {/* ==================== TAB 3: STUDENT RANK & CATEGORY BOARD ==================== */}
          {activeTab === 'board' && (
            <>
              {/* Category Count Summary */}
              <section className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/40 p-3 text-center">
                  <div className="text-[10px] font-bold uppercase text-emerald-300">
                    Aage
                  </div>
                  <div className="text-xl font-black text-white mt-0.5 tabular-nums">
                    {categoryCounts.leading}
                  </div>
                </div>
                <div className="rounded-2xl bg-amber-400/12 border border-amber-400/40 p-3 text-center">
                  <div className="text-[10px] font-bold uppercase text-amber-300">
                    Active
                  </div>
                  <div className="text-xl font-black text-white mt-0.5 tabular-nums">
                    {categoryCounts.onTrack}
                  </div>
                </div>
                <div className="rounded-2xl bg-rose-500/12 border border-rose-400/40 p-3 text-center">
                  <div className="text-[10px] font-bold uppercase text-rose-300">
                    Piche
                  </div>
                  <div className="text-xl font-black text-white mt-0.5 tabular-nums">
                    {categoryCounts.needsFocus}
                  </div>
                </div>
              </section>

              {/* Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {(
                  [
                    { id: 'all', label: 'All Students' },
                    { id: 'leading', label: 'Aage (Leading)' },
                    { id: 'on-track', label: 'Active' },
                    { id: 'needs-focus', label: 'Piche (Focus)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBoardFilter(tab.id)}
                    className={`h-8 px-3 rounded-lg text-[11px] font-bold border cursor-pointer shrink-0 ${
                      boardFilter === tab.id
                        ? 'bg-amber-400/20 border-amber-400/65 text-amber-100'
                        : 'bg-[#0D1426] border-white/10 text-slate-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Ranked Student List */}
              <section className="rounded-3xl bg-[#0D1426] border border-white/10 p-4 space-y-2.5">
                {filteredBoard.length === 0 ? (
                  <p className="text-xs text-slate-400 py-5 text-center">
                    Is category mein abhi koi student entry nahi hai.
                  </p>
                ) : (
                  filteredBoard.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className={`rounded-2xl border p-3.5 space-y-2 ${
                        entry.isSelf
                          ? 'bg-emerald-500/12 border-emerald-400/50'
                          : 'bg-black/45 border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-white/10 text-xs font-black text-amber-300 flex items-center justify-center shrink-0 tabular-nums">
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                              {entry.name}
                            </div>
                            <div className="text-[10px] font-bold text-slate-400">
                              {entry.track} Track
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs sm:text-sm font-black text-amber-300 tabular-nums">
                            {entry.points} pts
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[9.5px] font-extrabold ${entry.meta.badgeClass}`}
                          >
                            {entry.meta.category === 'leading'
                              ? 'Aage'
                              : entry.meta.category === 'on-track'
                                ? 'Active'
                                : 'Piche'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-black/60 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              entry.meta.category === 'leading'
                                ? 'bg-emerald-400'
                                : entry.meta.category === 'on-track'
                                  ? 'bg-amber-400'
                                  : 'bg-rose-400'
                            }`}
                            style={{ width: `${entry.percent}%` }}
                          />
                        </div>
                        <span className="text-[10.5px] font-bold text-slate-300 tabular-nums shrink-0">
                          {entry.daysCompleted}/{entry.targetDays}d ({entry.percent}%)
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
};
