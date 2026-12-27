import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock,
  Languages,
  Lightbulb,
  RotateCcw,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BilingualQuestion,
  ExamCategory,
  getQuestionsForPaper,
  PYQ_PAPERS,
  PYQ_YEAR_FILTERS,
  PyqPaperItem,
  PyqYearFilter,
} from '../data/pyqChapterQuestions';
import {
  PracticeAttemptRecord,
  SubjectDomain,
  SubjectId,
} from '../types';
import { useSectionAdminConfig } from '../utils/sectionAdminStore';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

interface TestViewProps {
  onSubScreenChange?: (subId: string | null) => void;
  onRecordAttempt: (record: PracticeAttemptRecord) => void;
}

type PaperLanguage = 'en' | 'hi';
type ExamFilter = 'All' | ExamCategory;

interface ActiveSession {
  paperId: string;
  title: string;
  mode: 'test' | 'practice';
  language: PaperLanguage;
  durationMinutes: number;
  subjectId: SubjectId;
  domain: SubjectDomain;
  questions: BilingualQuestion[];
}

interface YearSessionGroup {
  sessionLabel: string;
  papers: PyqPaperItem[];
}

interface YearPaperGroup {
  year: number;
  totalCount: number;
  sessions: YearSessionGroup[];
}

function resolveDomainFromSubject(subjectId: SubjectId): SubjectDomain {
  if (subjectId.startsWith('physics')) return 'physics';
  if (subjectId.includes('chemistry')) return 'chemistry';
  return 'mathematics';
}

export const TestView: React.FC<TestViewProps> = ({
  onSubScreenChange,
  onRecordAttempt,
}) => {
  const testAdmin = useSectionAdminConfig('test');
  const { headerStyle: runnerHeaderStyle } = useTopBarTheme('topbar:test-runner');
  const [selectedYear, setSelectedYear] = useState<PyqYearFilter>('All Years');
  const [selectedExam, setSelectedExam] = useState<ExamFilter>('All');
  const [visibleYearCount, setVisibleYearCount] = useState(2);
  const testSentinelRef = useRef<HTMLDivElement | null>(null);

  // Active Test / Practice Runner State
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, number>
  >({});
  const [submitted, setSubmitted] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (!session) {
      onSubScreenChange?.(null);
    } else if (submitted) {
      onSubScreenChange?.('test-result');
    } else {
      onSubScreenChange?.('test-runner');
    }
  }, [onSubScreenChange, session, submitted]);

  useEffect(() => {
    if (!session || session.mode !== 'test' || submitted) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [session, submitted]);

  const startPaperSession = (
    paper: PyqPaperItem,
    mode: 'test' | 'practice'
  ) => {
    const questions = getQuestionsForPaper(paper);
    setSession({
      paperId: paper.id,
      title: paper.title,
      mode,
      language: testAdmin.testDefaultLang || 'en',
      durationMinutes: paper.durationMinutes,
      subjectId: paper.subjectId,
      domain: resolveDomainFromSubject(paper.subjectId),
      questions,
    });
    setCurrentIdx(0);
    setSelectedAnswers({});
    setSubmitted(false);
    setStartedAt(Date.now());
    setRemainingSeconds(paper.durationMinutes * 60);
  };

  const finishSession = () => {
    if (!session || submitted) return;
    let correctCount = 0;
    session.questions.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctIndex) {
        correctCount += 1;
      }
    });
    const total = session.questions.length;
    const accuracyPercent =
      total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - startedAt) / 1000)
    );

    onRecordAttempt({
      id: `pyq-${session.paperId}-${Date.now()}`,
      subjectId: session.subjectId,
      subjectName:
        session.mode === 'test' ? 'PYQ Mock Test' : 'PYQ Practice',
      domain: session.domain,
      chapterId: session.paperId,
      chapterName: session.title,
      totalQuestions: total,
      correctCount,
      accuracyPercent,
      durationSeconds,
      completedAt: new Date().toISOString(),
    });
    setSubmitted(true);
  };

  const examCounts = useMemo(() => {
    const yearPool =
      selectedYear === 'All Years'
        ? PYQ_PAPERS
        : selectedYear === '2018 & Before'
          ? []
          : PYQ_PAPERS.filter((p) => p.year === selectedYear);

    const jeeMain = yearPool.filter((p) => p.examType === 'JEE Main').length;
    const jeeAdv = yearPool.filter((p) => p.examType === 'JEE Advanced').length;
    return {
      all: yearPool.length,
      jeeMain,
      jeeAdv,
    };
  }, [selectedYear]);

  const visibleYearFilters = useMemo(
    () =>
      PYQ_YEAR_FILTERS.filter(
        (yr) => !testAdmin.testHiddenYears.includes(String(yr))
      ),
    [testAdmin.testHiddenYears]
  );

  // Filtered papers grouped by year -> session
  const groupedYears = useMemo<YearPaperGroup[]>(() => {
    if (selectedYear === '2018 & Before') return [];
    const byYear =
      selectedYear === 'All Years'
        ? PYQ_PAPERS.filter(
            (p) => !testAdmin.testHiddenYears.includes(String(p.year))
          )
        : PYQ_PAPERS.filter((p) => p.year === selectedYear);
    const filtered =
      selectedExam === 'All'
        ? byYear
        : byYear.filter((p) => p.examType === selectedExam);

    const yearMap = new Map<number, PyqPaperItem[]>();
    filtered.forEach((p) => {
      const list = yearMap.get(p.year) || [];
      list.push(p);
      yearMap.set(p.year, list);
    });

    return Array.from(yearMap.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([year, papers]) => {
        const sessionMap = new Map<string, PyqPaperItem[]>();
        papers.forEach((p) => {
          const sList = sessionMap.get(p.sessionLabel) || [];
          sList.push(p);
          sessionMap.set(p.sessionLabel, sList);
        });
        return {
          year,
          totalCount: papers.length,
          sessions: Array.from(sessionMap.entries()).map(
            ([sessionLabel, sessionPapers]) => ({
              sessionLabel,
              papers: sessionPapers,
            })
          ),
        };
      });
  }, [selectedYear, selectedExam]);

  useEffect(() => {
    setVisibleYearCount(2);
  }, [selectedYear, selectedExam]);

  const displayedYears = useMemo(
    () =>
      selectedYear === 'All Years'
        ? groupedYears.slice(0, visibleYearCount)
        : groupedYears,
    [groupedYears, selectedYear, visibleYearCount]
  );

  const hasMoreYears =
    selectedYear === 'All Years' && visibleYearCount < groupedYears.length;

  useEffect(() => {
    if (!hasMoreYears) return;
    const el = testSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisibleYearCount(groupedYears.length);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleYearCount((prev) => Math.min(groupedYears.length, prev + 2));
        }
      },
      { rootMargin: '480px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [groupedYears.length, hasMoreYears]);

  const renderPaperCard = (paper: PyqPaperItem) => {
    const isAdv = paper.examType === 'JEE Advanced';
    return (
      <article
        key={paper.id}
        className="cv-auto-card rounded-xl bg-[#1C1C23] border border-white/10 p-3.5 sm:p-4 space-y-3 transition-colors hover:border-white/20"
      >
        {/* Top Row: Title + Compact Shift Label */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 text-[11px] font-semibold">
              <span
                className={
                  isAdv ? 'text-amber-300' : 'text-[#2DD4BF]'
                }
              >
                {paper.examType}
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-400 truncate">
                {paper.dateLabel} · {paper.shiftBadge}
              </span>
            </div>
            <h3 className="text-[14px] sm:text-[15px] font-bold text-white leading-snug">
              {paper.title}
            </h3>
          </div>
        </div>

        {/* Action Row: Take Test (Green) + Practice (Outlined Coral) */}
        {(testAdmin.testShowTakeTestBtn || testAdmin.testShowPracticeBtn) && (
          <div
            className={`grid ${
              testAdmin.testShowTakeTestBtn && testAdmin.testShowPracticeBtn
                ? 'grid-cols-2'
                : 'grid-cols-1'
            } gap-3 pt-0.5`}
          >
            {testAdmin.testShowTakeTestBtn && (
              <button
                type="button"
                onClick={() => startPaperSession(paper, 'test')}
                className="h-10 rounded-lg bg-[#4BB543] hover:bg-[#56C64E] active:scale-[0.99] text-[#09150A] font-semibold text-xs sm:text-sm flex items-center justify-center transition-[transform,background-color] duration-150 cursor-pointer whitespace-nowrap"
              >
                Take Test
              </button>
            )}
            {testAdmin.testShowPracticeBtn && (
              <button
                type="button"
                onClick={() => startPaperSession(paper, 'practice')}
                className="h-10 rounded-lg bg-transparent hover:bg-white/[0.04] active:scale-[0.99] border border-white/15 text-[#E87A64] font-semibold text-xs sm:text-sm flex items-center justify-center transition-[transform,background-color] duration-150 cursor-pointer whitespace-nowrap"
              >
                Practice
              </button>
            )}
          </div>
        )}
      </article>
    );
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  return (
    <main
      aria-label="Previous Year Question"
      className="w-full min-h-screen bg-[#131318] text-slate-100 pb-24"
    >
      {/* Main Content Container */}
      <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-4 space-y-4">
        {/* Year Filter Strip */}
        {(testAdmin.testShowYearFilter || testAdmin.testShowExamSubFilter) && (
          <div className="space-y-2.5">
            {testAdmin.testShowYearFilter && (
              <div
                role="group"
                aria-label="Filter by Year"
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
              >
                {visibleYearFilters.map((yr) => {
                  const isSelected = selectedYear === yr;
                  return (
                    <button
                      key={String(yr)}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedYear(yr)}
                      className={`h-8 px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#2DD4BF] text-[#071917] shadow-[0_2px_10px_rgba(45,212,191,0.28)]'
                          : 'bg-[#1D1D24] border border-white/15 text-slate-200 hover:border-white/30'
                      }`}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Exam Type Sub-Filter (JEE Main vs JEE Advanced) */}
            {testAdmin.testShowExamSubFilter && selectedYear !== '2018 & Before' && (
              <div
                role="group"
                aria-label="Filter by Exam Type"
                className="flex items-center gap-2 overflow-x-auto no-scrollbar"
              >
                {(
                  [
                    { id: 'All', label: `All Shifts (${examCounts.all})` },
                    { id: 'JEE Main', label: `JEE Main (${examCounts.jeeMain})` },
                    {
                      id: 'JEE Advanced',
                      label: `JEE Advanced (${examCounts.jeeAdv})`,
                    },
                  ] as { id: ExamFilter; label: string }[]
                ).map((item) => {
                  const active = selectedExam === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedExam(item.id)}
                      className={`h-7 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#8B5CF6] text-white'
                          : 'bg-[#191920] border border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 2018 & Before Notification or Grouped Paper Sections */}
        {selectedYear === '2018 & Before' ? (
          <section
            aria-label="Papers from 2018 and before"
            className="space-y-3.5"
          >
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="w-1 h-5 rounded-full bg-[#8B5CF6]"
              />
              <h2 className="text-lg font-bold text-white font-mono-tabular tracking-tight">
                2018 &amp; Before
              </h2>
            </div>

            <div
              role="status"
              aria-live="polite"
              className="rounded-xl bg-[#1C1C23] border border-amber-400/35 p-4 sm:p-5 flex items-start gap-3.5 shadow-[0_8px_24px_rgba(0,0,0,0.28)]"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 min-w-0">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Notification
                </div>
                <p className="text-sm sm:text-base text-slate-100 leading-relaxed font-medium">
                  Papers and shifts from 2018 and before are not included here, as they follow an older exam pattern. Practice the 2019–2026 shifts above—they match the latest JEE syllabus.
                </p>
              </div>
            </div>
          </section>
        ) : (
          <div className="space-y-7">
            {displayedYears.map((yearGroup) => (
              <section
                key={yearGroup.year}
                aria-label={`Papers from ${yearGroup.year}`}
                className="space-y-4"
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="w-1 h-5 rounded-full bg-[#8B5CF6]"
                    />
                    <h2 className="text-lg font-bold text-white font-mono-tabular tracking-tight">
                      {yearGroup.year}
                    </h2>
                  </div>
                  <span className="text-xs font-semibold font-mono-tabular text-slate-400">
                    {yearGroup.totalCount}{' '}
                    {yearGroup.totalCount === 1 ? 'Paper' : 'Papers'}
                  </span>
                </div>

                <div className="space-y-5">
                  {yearGroup.sessions.map((sessionGroup) => (
                    <div
                      key={`${yearGroup.year}-${sessionGroup.sessionLabel}`}
                      className="space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-0.5">
                        <span className="uppercase tracking-wider text-slate-300">
                          {sessionGroup.sessionLabel}
                        </span>
                        <span className="font-mono-tabular">
                          {sessionGroup.papers.length}{' '}
                          {sessionGroup.papers.length === 1
                            ? 'Paper'
                            : 'Shifts'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {sessionGroup.papers.map((paper) =>
                          renderPaperCard(paper)
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
            {hasMoreYears && (
              <div
                ref={testSentinelRef}
                aria-hidden="true"
                className="h-6 w-full"
              />
            )}
          </div>
        )}
      </div>

      {/* Interactive Test & Practice Runner Overlay */}
      {session && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={session.title}
          className="fixed inset-0 z-50 bg-[#131318] flex flex-col overflow-hidden"
        >
          {/* Runner Top Bar */}
          <header
            style={runnerHeaderStyle}
            className="bg-[#17171D] border-b border-white/10 px-3 sm:px-6 h-14 flex items-center justify-between gap-2 shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setSession(null)}
                aria-label="Exit Test"
                className="min-w-[40px] min-h-[40px] -ml-1 rounded-xl hover:bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-bold text-white truncate">
                  {session.title}
                </h2>
                <p className="text-[11px] text-slate-400">
                  {session.mode === 'test' ? 'Timed CBT Test' : 'Practice Mode'} ·{' '}
                  Q {currentIdx + 1}/{session.questions.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <TopBarColorButton
                barKey="topbar:test-runner"
                barLabel="Test Runner Top Bar"
                previewTitle={session.title}
              />

              {session.mode === 'test' && !submitted && (
                <div className="px-2.5 py-1 rounded-lg bg-[#1F1F28] border border-white/15 text-xs font-bold font-mono-tabular text-[#2DD4BF] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{formatTimer(remainingSeconds)}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  setSession((prev) =>
                    prev
                      ? {
                          ...prev,
                          language: prev.language === 'en' ? 'hi' : 'en',
                        }
                      : null
                  )
                }
                aria-label="Switch Language"
                className="px-2.5 py-1 rounded-lg bg-[#23232D] border border-white/15 text-xs font-semibold text-slate-200 hover:border-white/30 flex items-center gap-1 cursor-pointer"
              >
                <Languages
                  className="w-3.5 h-3.5 text-[#2DD4BF]"
                  aria-hidden="true"
                />
                <span>{session.language === 'en' ? 'EN' : 'हिन्दी'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSession(null)}
                aria-label="Close"
                className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Runner Body */}
          <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 max-w-3xl w-full mx-auto space-y-4">
            {/* Result Banner when Submitted */}
            {submitted && (
              <div className="rounded-xl bg-[#1C1C23] border border-[#4BB543]/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Trophy
                      className="w-6 h-6 text-[#4BB543]"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-base font-bold text-white">
                        {session.mode === 'test'
                          ? 'Test Submitted'
                          : 'Practice Completed'}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {
                          session.questions.filter(
                            (q) => selectedAnswers[q.id] === q.correctIndex
                          ).length
                        }{' '}
                        / {session.questions.length} Correct · Score recorded
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAnswers({});
                      setSubmitted(false);
                      setCurrentIdx(0);
                      setStartedAt(Date.now());
                      setRemainingSeconds(session.durationMinutes * 60);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#2A2A35] hover:bg-[#353543] text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                </div>
              </div>
            )}

            {/* Question Palette Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {session.questions.map((q, idx) => {
                const answered = selectedAnswers[q.id] !== undefined;
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`w-9 h-9 rounded-lg text-xs font-bold font-mono-tabular shrink-0 transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#8B5CF6] text-white'
                        : answered
                          ? 'bg-[#4BB543]/25 border border-[#4BB543]/60 text-[#4ADE80]'
                          : 'bg-[#1D1D24] border border-white/15 text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Active Question Card */}
            {(() => {
              const q = session.questions[currentIdx];
              const chosenIdx = selectedAnswers[q.id];
              const isHindi = session.language === 'hi';
              const promptText = isHindi ? q.promptHi : q.prompt;
              const optionsList = isHindi ? q.optionsHi : q.options;
              const explanationText = isHindi ? q.explanationHi : q.explanation;
              const showReveal =
                submitted ||
                (session.mode === 'practice' && chosenIdx !== undefined);

              return (
                <div className="rounded-xl bg-[#1C1C23] border border-white/10 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-[#8B5CF6]">
                      Question {currentIdx + 1} · {q.subjectLabel}
                    </span>
                    <span className="font-mono-tabular">
                      +{testAdmin.testMarkingCorrect} / {testAdmin.testMarkingWrong}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-medium text-white leading-relaxed">
                    {promptText}
                  </p>

                  <div className="space-y-2.5">
                    {optionsList.map((opt, idx) => {
                      const isPicked = chosenIdx === idx;
                      const isCorrect = q.correctIndex === idx;
                      let optionStyle =
                        'bg-[#15151B] border-white/15 text-slate-200 hover:border-white/30';

                      if (showReveal) {
                        if (isCorrect) {
                          optionStyle =
                            'bg-[#4BB543]/15 border-[#4BB543] text-[#4ADE80]';
                        } else if (isPicked) {
                          optionStyle =
                            'bg-rose-500/15 border-rose-500 text-rose-300';
                        }
                      } else if (isPicked) {
                        optionStyle =
                          'bg-[#8B5CF6]/20 border-[#8B5CF6] text-white';
                      }

                      return (
                        <button
                          key={`${q.id}-opt-${idx}`}
                          type="button"
                          disabled={submitted}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({
                              ...prev,
                              [q.id]: idx,
                            }))
                          }
                          className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 transition-colors cursor-pointer ${optionStyle}`}
                        >
                          <span>
                            <span className="font-mono-tabular font-bold mr-2 opacity-75">
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            {opt}
                          </span>
                          {showReveal && isCorrect && (
                            <CheckCircle2
                              className="w-4 h-4 text-[#4ADE80] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          {showReveal && isPicked && !isCorrect && (
                            <XCircle
                              className="w-4 h-4 text-rose-400 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {showReveal && testAdmin.testShowSolutions && (
                    <div className="rounded-xl bg-[#14141A] border border-white/10 p-3.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#2DD4BF]">
                        <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Solution · {q.formulaHint}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {explanationText}
                      </p>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Runner Bottom Action Bar */}
          <div className="bg-[#17171D] border-t border-white/10 px-3 sm:px-6 py-3 flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="h-10 px-4 rounded-lg border border-white/15 text-xs sm:text-sm font-semibold text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>

            <div className="flex items-center gap-2.5">
              {currentIdx < session.questions.length - 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIdx((i) =>
                      Math.min(session.questions.length - 1, i + 1)
                    )
                  }
                  className="h-10 px-4 rounded-lg bg-[#272732] hover:bg-[#323240] text-xs sm:text-sm font-semibold text-white cursor-pointer"
                >
                  Next
                </button>
              )}

              {!submitted && (
                <button
                  type="button"
                  onClick={finishSession}
                  className="h-10 px-5 rounded-lg bg-[#4BB543] hover:bg-[#56C64E] text-[#09150A] text-xs sm:text-sm font-bold cursor-pointer"
                >
                  {session.mode === 'test' ? 'Submit Test' : 'Finish Practice'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
