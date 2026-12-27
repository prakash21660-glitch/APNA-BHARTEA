import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Grid2x2,
  Hash,
  Layers,
  Lightbulb,
  ListFilter,
  RotateCcw,
  Sparkles,
  Table2,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { getSubjectById } from '../data/curriculum';
import {
  getPyqQuestionsForChapter,
  PyqChapterQuestionItem,
  PyqStructureType,
} from '../data/pyqChapterQuestions';
import { SubjectId } from '../types';
import {
  getRenamedChapterName,
  useSectionAdminConfig,
} from '../utils/sectionAdminStore';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

type PyqChapterTabId =
  | 'overview'
  | 'all-questions'
  | 'topic-wise'
  | 'analysis'
  | 'more';

type StatusFilter = 'all' | 'unsolved' | 'solved' | 'mistakes';

interface ChapterPyqLocalState {
  answers: Record<string, number>;
  mistakes: string[];
}

const STORAGE_KEY_PREFIX = 'bhartea_pyq_chapter_v1_';

function loadChapterState(chapterId: string): ChapterPyqLocalState {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${chapterId}`);
    if (!raw) return { answers: {}, mistakes: [] };
    const parsed = JSON.parse(raw) as Partial<ChapterPyqLocalState>;
    return {
      answers: parsed.answers || {},
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
    };
  } catch {
    return { answers: {}, mistakes: [] };
  }
}

function saveChapterState(chapterId: string, state: ChapterPyqLocalState) {
  try {
    localStorage.setItem(
      `${STORAGE_KEY_PREFIX}${chapterId}`,
      JSON.stringify(state)
    );
  } catch {
    // ignore storage quota errors
  }
}

const PRIMARY_TABS: { id: PyqChapterTabId; label: string }[] = [
  { id: 'overview', label: 'OVER VIEW' },
  { id: 'all-questions', label: 'ALL QUESTIONS' },
  { id: 'topic-wise', label: 'TOPIC WISE' },
  { id: 'analysis', label: 'ANALYSIS' },
  { id: 'more', label: 'MORE' },
];

const STRUCTURE_FILTERS: {
  id: PyqStructureType;
  label: string;
  Icon: React.FC<{ className?: string }>;
  iconColor: string;
}[] = [
  {
    id: 'Matching Table',
    label: 'Matching Table',
    Icon: Grid2x2,
    iconColor: 'text-slate-200',
  },
  {
    id: 'Odd one Out',
    label: 'Odd one Out',
    Icon: Target,
    iconColor: 'text-amber-400',
  },
  {
    id: 'Table Data',
    label: 'Table Data',
    Icon: Table2,
    iconColor: 'text-sky-400',
  },
  {
    id: 'Assertion Reason',
    label: 'Assertion Reason',
    Icon: Lightbulb,
    iconColor: 'text-amber-300',
  },
  {
    id: 'Numerical',
    label: 'Numerical',
    Icon: Hash,
    iconColor: 'text-emerald-400',
  },
];

interface PyqChapterViewProps {
  subjectId: SubjectId;
  chapterId: string;
  onSubScreenChange?: (subId: string | null) => void;
  onBack: () => void;
}

export const PyqChapterView: React.FC<PyqChapterViewProps> = ({
  subjectId,
  chapterId,
  onSubScreenChange,
  onBack,
}) => {
  const subject = getSubjectById(subjectId);
  const pyqSubjectAdmin = useSectionAdminConfig('pyq-subject');
  const { headerStyle: pyqHeaderStyle } = useTopBarTheme('pyq:chapter');
  const rawChapter =
    subject.chapters.find((c) => c.id === chapterId) || subject.chapters[0];
  const chapter = useMemo(
    () => ({
      ...rawChapter,
      name: getRenamedChapterName(
        pyqSubjectAdmin,
        rawChapter.id,
        rawChapter.name
      ),
    }),
    [rawChapter, pyqSubjectAdmin]
  );

  const questions = useMemo(
    () => getPyqQuestionsForChapter(rawChapter, subject.domain),
    [rawChapter, subject.domain]
  );

  const [activeTab, setActiveTab] = useState<PyqChapterTabId>('all-questions');
  const [selectedStructure, setSelectedStructure] =
    useState<PyqStructureType | null>(null);
  const [selectedYearFilter, setSelectedYearFilter] = useState<'all' | number>(
    'all'
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('all');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [localState, setLocalState] = useState<ChapterPyqLocalState>(() =>
    loadChapterState(chapter.id)
  );
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);

  useEffect(() => {
    setLocalState(loadChapterState(chapter.id));
    setSelectedStructure(null);
    setSelectedYearFilter('all');
    setStatusFilter('all');
    setSelectedTopicFilter('all');
    setActiveQuestionId(null);
  }, [chapter.id]);

  useEffect(() => {
    saveChapterState(chapter.id, localState);
  }, [chapter.id, localState]);

  useEffect(() => {
    if (activeQuestionId !== null) {
      onSubScreenChange?.('pyq-chapter-question');
      return;
    }
    if (filterSheetOpen) {
      onSubScreenChange?.('pyq-chapter-filter');
      return;
    }
    if (activeTab === 'all-questions') {
      onSubScreenChange?.(null);
      return;
    }
    onSubScreenChange?.(`pyq-chapter-${activeTab}`);
  }, [activeQuestionId, activeTab, filterSheetOpen, onSubScreenChange]);

  const availableYears = useMemo(() => {
    const set = new Set<number>();
    questions.forEach((q) => set.add(q.year));
    return Array.from(set).sort((a, b) => b - a);
  }, [questions]);

  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    questions.forEach((q) => set.add(q.topic));
    return Array.from(set);
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (selectedStructure && q.structure !== selectedStructure) {
        return false;
      }
      if (selectedYearFilter !== 'all' && q.year !== selectedYearFilter) {
        return false;
      }
      const chosen = localState.answers[q.id];
      const isMistake = localState.mistakes.includes(q.id);
      if (statusFilter === 'unsolved' && chosen !== undefined) return false;
      if (statusFilter === 'solved' && chosen === undefined) return false;
      if (statusFilter === 'mistakes' && !isMistake) return false;
      return true;
    });
  }, [
    questions,
    selectedStructure,
    selectedYearFilter,
    statusFilter,
    localState.answers,
    localState.mistakes,
  ]);

  const groupedByYear = useMemo(() => {
    const map = new Map<number, PyqChapterQuestionItem[]>();
    filteredQuestions.forEach((q) => {
      const list = map.get(q.year) || [];
      list.push(q);
      map.set(q.year, list);
    });
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [filteredQuestions]);

  const mistakeQuestions = useMemo(
    () => questions.filter((q) => localState.mistakes.includes(q.id)),
    [questions, localState.mistakes]
  );

  const solvedCount = Object.keys(localState.answers).length;
  const correctCount = questions.filter(
    (q) => localState.answers[q.id] === q.correctIndex
  ).length;
  const accuracyPercent =
    solvedCount > 0 ? Math.round((correctCount / solvedCount) * 100) : 0;

  const activeQuestionIndex = activeQuestionId
    ? questions.findIndex((q) => q.id === activeQuestionId)
    : -1;
  const activeQuestion =
    activeQuestionIndex >= 0 ? questions[activeQuestionIndex] : null;

  const handleSelectOption = (
    question: PyqChapterQuestionItem,
    optionIndex: number
  ) => {
    setLocalState((prev) => {
      const isCorrect = optionIndex === question.correctIndex;
      const nextMistakes = isCorrect
        ? prev.mistakes.filter((id) => id !== question.id)
        : prev.mistakes.includes(question.id)
          ? prev.mistakes
          : [...prev.mistakes, question.id];
      return {
        ...prev,
        answers: { ...prev.answers, [question.id]: optionIndex },
        mistakes: nextMistakes,
      };
    });
  };

  const handleResetProgress = () => {
    setLocalState({ answers: {}, mistakes: [] });
  };

  const renderQuestionCard = (q: PyqChapterQuestionItem) => {
    const chosen = localState.answers[q.id];
    const isAnswered = chosen !== undefined;
    const isCorrect = isAnswered && chosen === q.correctIndex;
    const isMistake = localState.mistakes.includes(q.id);

    // Question number badge tint: rose-tinted circle for #1 / mistakes, slate-blue for others, green when solved correctly
    const badgeClass = isCorrect
      ? 'bg-[#163626] text-[#4ADE80]'
      : isMistake || q.number === 1
        ? 'bg-[#361A24] text-[#F87171]'
        : 'bg-[#1D253B] text-[#60A5FA]';

    return (
      <article
        key={q.id}
        onClick={() => setActiveQuestionId(q.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setActiveQuestionId(q.id);
          }
        }}
        className="cv-auto-card rounded-xl bg-[#1A1A21] border border-white/10 hover:border-white/25 p-3.5 sm:p-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC]"
      >
        <div className="flex items-start gap-3">
          {/* Number Circle */}
          <span
            className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full text-xs font-bold font-mono-tabular flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
          >
            {q.number}
          </span>

          {/* Question Body + Matching Table + Shift Tag */}
          <div className="min-w-0 flex-1 space-y-2.5">
            <p className="text-[13.5px] sm:text-[15px] text-slate-100 leading-relaxed whitespace-pre-line">
              {q.prompt}
            </p>

            {q.matchTable && (
              <div className="rounded-md overflow-hidden border border-white/20 text-xs sm:text-sm">
                <div className="grid grid-cols-2 bg-[#2563EB] text-white font-bold">
                  <div className="px-3 py-2 text-center border-r border-white/20">
                    {q.matchTable.leftHeader}
                  </div>
                  <div className="px-3 py-2 text-center">
                    {q.matchTable.rightHeader}
                  </div>
                </div>
                <div className="divide-y divide-white/15 bg-[#16161C]">
                  {q.matchTable.rows.map((row) => (
                    <div
                      key={`${q.id}-${row.leftCode}`}
                      className="grid grid-cols-12 text-slate-200"
                    >
                      <div className="col-span-2 px-2 py-2 border-r border-white/15 font-semibold text-slate-300">
                        {row.leftCode}
                      </div>
                      <div className="col-span-4 px-2.5 py-2 border-r border-white/15">
                        {row.leftText}
                      </div>
                      <div className="col-span-2 px-2 py-2 border-r border-white/15 font-semibold text-slate-300">
                        {row.rightCode}
                      </div>
                      <div className="col-span-4 px-2.5 py-2 font-mono-tabular">
                        {row.rightText}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <span className="px-2 py-0.5 rounded bg-[#163626] text-[#4ADE80] text-[11px] font-medium whitespace-nowrap">
                {q.shiftLabel}
              </span>

              {isAnswered && (
                <span
                  className={`text-[11px] font-semibold flex items-center gap-1 ${
                    isCorrect ? 'text-[#4ADE80]' : 'text-rose-400'
                  }`}
                >
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Solved</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mistake</span>
                    </>
                  )}
                </span>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#121216] text-slate-100 pb-24">
      {/* Top Dark Header + Tab Strip Matching Screenshot */}
      <header
        style={pyqHeaderStyle}
        className="sticky top-0 z-30 bg-[#1B1A22] border-b border-white/10"
      >
        {/* Top Row: Back Arrow + Chapter Title + Color Theme Icon */}
        <div className="w-full max-w-5xl mx-auto px-2 sm:px-5 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Chapters"
              className="w-10 h-10 rounded-xl hover:bg-white/10 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC]"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-white truncate">
              {chapter.name}
            </h1>
          </div>

          <TopBarColorButton
            barKey="pyq:chapter"
            barLabel="PYQ Chapter Top Bar"
            previewTitle={chapter.name}
          />
        </div>

        {/* Horizontal Tab Strip: OVER VIEW | ALL QUESTIONS | TOPIC WISE | ANALYSIS | MORE */}
        <nav
          aria-label="PYQ Chapter Sections"
          className="w-full max-w-5xl mx-auto px-3 sm:px-5 flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar"
        >
          {PRIMARY_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-3 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-t-full bg-[#C084FC]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="w-full max-w-5xl mx-auto px-3 sm:px-5 pt-3.5 space-y-4">
        {/* ALL QUESTIONS TAB */}
        {activeTab === 'all-questions' && (
          <>
            {/* Structure Filter Row */}
            <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
              <span className="text-xs font-medium text-slate-400 shrink-0 pr-0.5">
                Structure
              </span>
              {STRUCTURE_FILTERS.map((item) => {
                const isSelected = selectedStructure === item.id;
                const IconComp = item.Icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedStructure((prev) =>
                        prev === item.id ? null : item.id
                      )
                    }
                    className={`h-8 px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#C084FC]/20 border-[#C084FC] text-white'
                        : 'bg-[#191920] border-white/15 text-slate-200 hover:border-white/30'
                    }`}
                  >
                    <IconComp
                      className={`w-3.5 h-3.5 shrink-0 ${item.iconColor}`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Filter Indicator */}
            {(selectedYearFilter !== 'all' ||
              statusFilter !== 'all' ||
              selectedStructure !== null) && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 bg-[#1A1A21] border border-white/10 rounded-xl px-3.5 py-2">
                <span>
                  Showing{' '}
                  <strong className="font-mono-tabular text-white">
                    {filteredQuestions.length}
                  </strong>{' '}
                  of {questions.length} PYQs
                  {selectedYearFilter !== 'all'
                    ? ` · ${selectedYearFilter}`
                    : ''}
                  {selectedStructure ? ` · ${selectedStructure}` : ''}
                  {statusFilter !== 'all' ? ` · ${statusFilter}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStructure(null);
                    setSelectedYearFilter('all');
                    setStatusFilter('all');
                  }}
                  className="text-[#C084FC] hover:underline font-semibold cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            )}

            {/* Year Groups & Question Cards */}
            {groupedByYear.length === 0 ? (
              <div className="rounded-xl bg-[#1A1A21] border border-white/10 p-6 text-center space-y-2">
                <p className="text-sm font-semibold text-white">
                  No matching PYQs for this filter
                </p>
                <p className="text-xs text-slate-400">
                  Reset your structure or status filter to view all chapter PYQs.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {groupedByYear.map(([year, items]) => (
                  <section
                    key={year}
                    aria-label={`${year} Questions`}
                    className="space-y-3"
                  >
                    <h2 className="text-base sm:text-lg font-bold text-white font-mono-tabular tracking-tight">
                      {year}
                    </h2>
                    <div className="space-y-3">
                      {items.map((q) => renderQuestionCard(q))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </>
        )}

        {/* OVER VIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#1A1A21] border border-white/10 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#C084FC]">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Chapter Overview · {subject.name}</span>
              </div>
              <h2 className="text-lg font-bold text-white">{chapter.name}</h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Core Formula:{' '}
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  {chapter.quickFormula}
                </span>
              </p>
              <div className="grid grid-cols-3 gap-2.5 pt-2">
                <div className="rounded-lg bg-[#14141A] border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">Total PYQs</div>
                  <div className="text-lg font-bold font-mono-tabular text-white mt-0.5">
                    {questions.length}
                  </div>
                </div>
                <div className="rounded-lg bg-[#14141A] border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">Solved</div>
                  <div className="text-lg font-bold font-mono-tabular text-[#4ADE80] mt-0.5">
                    {solvedCount}
                  </div>
                </div>
                <div className="rounded-lg bg-[#14141A] border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">Accuracy</div>
                  <div className="text-lg font-bold font-mono-tabular text-[#C084FC] mt-0.5">
                    {accuracyPercent}%
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#1A1A21] border border-white/10 p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-bold text-white">Key Topics</h3>
              <ul className="space-y-2">
                {chapter.keyTopics.map((topic) => (
                  <li
                    key={topic}
                    className="flex items-center justify-between text-xs sm:text-sm text-slate-300 border-b border-white/5 pb-2 last:border-none last:pb-0"
                  >
                    <span>{topic}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTopicFilter(topic);
                        setActiveTab('topic-wise');
                      }}
                      className="text-xs font-semibold text-[#C084FC] hover:underline cursor-pointer"
                    >
                      View PYQs
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* TOPIC WISE TAB */}
        {activeTab === 'topic-wise' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedTopicFilter('all')}
                className={`h-8 px-3 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTopicFilter === 'all'
                    ? 'bg-[#C084FC]/20 border-[#C084FC] text-white'
                    : 'bg-[#191920] border-white/15 text-slate-300'
                }`}
              >
                All Topics ({questions.length})
              </button>
              {availableTopics.map((topic) => {
                const count = questions.filter((q) => q.topic === topic).length;
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setSelectedTopicFilter(topic)}
                    className={`h-8 px-3 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedTopicFilter === topic
                        ? 'bg-[#C084FC]/20 border-[#C084FC] text-white'
                        : 'bg-[#191920] border-white/15 text-slate-300'
                    }`}
                  >
                    {topic} ({count})
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              {questions
                .filter(
                  (q) =>
                    selectedTopicFilter === 'all' ||
                    q.topic === selectedTopicFilter
                )
                .map((q) => renderQuestionCard(q))}
            </div>
          </div>
        )}

        {/* ANALYSIS TAB */}
        {activeTab === 'analysis' && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#1A1A21] border border-white/10 p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <BarChart3
                  className="w-4 h-4 text-[#C084FC]"
                  aria-hidden="true"
                />
                <span>Chapter PYQ Performance</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg bg-[#14141A] border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">Attempted</div>
                  <div className="text-xl font-bold font-mono-tabular text-white mt-0.5">
                    {solvedCount}/{questions.length}
                  </div>
                </div>
                <div className="rounded-lg bg-[#14141A] border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">Correct</div>
                  <div className="text-xl font-bold font-mono-tabular text-[#4ADE80] mt-0.5">
                    {correctCount}
                  </div>
                </div>
                <div className="rounded-lg bg-[#14141A] border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">Mistakes</div>
                  <div className="text-xl font-bold font-mono-tabular text-rose-400 mt-0.5">
                    {mistakeQuestions.length}
                  </div>
                </div>
                <div className="rounded-lg bg-[#14141A] border border-white/10 p-3">
                  <div className="text-[11px] text-slate-400">Accuracy</div>
                  <div className="text-xl font-bold font-mono-tabular text-[#C084FC] mt-0.5">
                    {accuracyPercent}%
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="text-xs font-semibold text-slate-300">
                  Year-Wise Distribution
                </div>
                {availableYears.map((yr) => {
                  const totalYr = questions.filter((q) => q.year === yr).length;
                  const solvedYr = questions.filter(
                    (q) => q.year === yr && localState.answers[q.id] !== undefined
                  ).length;
                  const pct =
                    totalYr > 0 ? Math.round((solvedYr / totalYr) * 100) : 0;
                  return (
                    <div key={yr} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono-tabular">
                        <span className="text-white font-semibold">{yr}</span>
                        <span className="text-slate-400">
                          {solvedYr}/{totalYr} solved
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-[#C084FC] rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* MORE TAB */}
        {activeTab === 'more' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#1A1A21] border border-white/10 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Sparkles
                  className="w-4 h-4 text-[#C084FC]"
                  aria-hidden="true"
                />
                <span>Quick Formula Recall</span>
              </div>
              <p className="text-xs sm:text-sm font-mono-tabular text-amber-300">
                {chapter.quickFormula}
              </p>
            </div>

            <button
              type="button"
              onClick={handleResetProgress}
              className="w-full rounded-xl bg-[#1A1A21] hover:bg-[#22222B] border border-white/10 p-4 flex items-center justify-between text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <RotateCcw
                  className="w-5 h-5 text-rose-400"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-sm font-bold text-white">
                    Reset Chapter PYQ Progress
                  </div>
                  <div className="text-xs text-slate-400">
                    Clear solved answers, mistakes, and buckets for{' '}
                    {chapter.name}
                  </div>
                </div>
              </div>
            </button>
          </div>
        )}
      </main>

      {/* Floating Bottom-Right Lavender Filter FAB Matching Screenshot */}
      <button
        type="button"
        onClick={() => setFilterSheetOpen(true)}
        aria-label="Filter Chapter Questions"
        className="fixed bottom-4 right-4 z-40 w-12 h-12 rounded-2xl bg-[#C4B5FD] hover:bg-[#D4C8FE] active:scale-95 text-[#1E1B4B] shadow-[0_8px_24px_rgba(0,0,0,0.5)] flex items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <ListFilter className="w-5 h-5 stroke-[2.4]" aria-hidden="true" />
      </button>

      {/* Filter Bottom Sheet Modal */}
      {filterSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter PYQ Questions"
          className="fixed inset-x-0 top-14 sm:top-16 bottom-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-gradient-to-b from-[#241B42] to-[#191330] border-2 border-purple-400/75 p-5 space-y-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-bold text-white">
                <Layers className="w-4 h-4 text-[#C084FC]" aria-hidden="true" />
                <span>Filter Questions</span>
              </div>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                aria-label="Close Filter"
                className="w-8 h-8 rounded-lg hover:bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">Year</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedYearFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    selectedYearFilter === 'all'
                      ? 'bg-[#C084FC]/20 border-[#C084FC] text-white'
                      : 'bg-[#14141A] border-white/15 text-slate-300'
                  }`}
                >
                  All Years
                </button>
                {availableYears.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setSelectedYearFilter(yr)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono-tabular border cursor-pointer ${
                      selectedYearFilter === yr
                        ? 'bg-[#C084FC]/20 border-[#C084FC] text-white'
                        : 'bg-[#14141A] border-white/15 text-slate-300'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-400">Status</div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['all', 'All'],
                    ['unsolved', 'Unsolved'],
                    ['solved', 'Solved'],
                    ['mistakes', 'Mistakes'],
                  ] as [StatusFilter, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStatusFilter(id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      statusFilter === id
                        ? 'bg-[#C084FC]/20 border-[#C084FC] text-white'
                        : 'bg-[#14141A] border-white/15 text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedYearFilter('all');
                  setStatusFilter('all');
                  setSelectedStructure(null);
                }}
                className="h-10 rounded-xl border border-white/15 text-xs font-semibold text-slate-200 hover:bg-white/5 cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="h-10 rounded-xl bg-[#C4B5FD] hover:bg-[#D4C8FE] text-[#1E1B4B] text-xs font-bold cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Question Solver Modal */}
      {activeQuestion && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Question ${activeQuestion.number}`}
          className="fixed inset-0 z-50 bg-[#121216] flex flex-col overflow-hidden"
        >
          <div className="bg-[#1B1A22] border-b border-white/10 px-3 sm:px-6 h-14 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setActiveQuestionId(null)}
                aria-label="Back to Questions List"
                className="w-10 h-10 -ml-1 rounded-xl hover:bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">
                  Q{activeQuestion.number} · {chapter.name}
                </div>
                <div className="text-[11px] text-[#4ADE80] truncate">
                  {activeQuestion.shiftLabel}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveQuestionId(null)}
              aria-label="Close Question"
              className="w-9 h-9 rounded-lg hover:bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 max-w-3xl w-full mx-auto space-y-4">
            <div className="rounded-xl bg-[#1A1A21] border border-white/10 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  {activeQuestion.topic} · {activeQuestion.difficulty}
                </span>
                <span className="font-mono-tabular text-[#C084FC]">
                  {activeQuestion.year}
                </span>
              </div>

              <p className="text-sm sm:text-base text-slate-100 leading-relaxed whitespace-pre-line">
                {activeQuestion.prompt}
              </p>

              {activeQuestion.matchTable && (
                <div className="rounded-md overflow-hidden border border-white/20 text-xs sm:text-sm">
                  <div className="grid grid-cols-2 bg-[#2563EB] text-white font-bold">
                    <div className="px-3 py-2 text-center border-r border-white/20">
                      {activeQuestion.matchTable.leftHeader}
                    </div>
                    <div className="px-3 py-2 text-center">
                      {activeQuestion.matchTable.rightHeader}
                    </div>
                  </div>
                  <div className="divide-y divide-white/15 bg-[#16161C]">
                    {activeQuestion.matchTable.rows.map((row) => (
                      <div
                        key={`modal-${activeQuestion.id}-${row.leftCode}`}
                        className="grid grid-cols-12 text-slate-200"
                      >
                        <div className="col-span-2 px-2 py-2 border-r border-white/15 font-semibold">
                          {row.leftCode}
                        </div>
                        <div className="col-span-4 px-2.5 py-2 border-r border-white/15">
                          {row.leftText}
                        </div>
                        <div className="col-span-2 px-2 py-2 border-r border-white/15 font-semibold">
                          {row.rightCode}
                        </div>
                        <div className="col-span-4 px-2.5 py-2 font-mono-tabular">
                          {row.rightText}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                {activeQuestion.options.map((opt, idx) => {
                  const chosen = localState.answers[activeQuestion.id];
                  const hasChosen = chosen !== undefined;
                  const isPicked = chosen === idx;
                  const isCorrect = activeQuestion.correctIndex === idx;

                  let style =
                    'bg-[#14141A] border-white/15 text-slate-200 hover:border-white/30';
                  if (hasChosen) {
                    if (isCorrect) {
                      style =
                        'bg-[#163626] border-[#4ADE80] text-[#4ADE80]';
                    } else if (isPicked) {
                      style =
                        'bg-rose-500/15 border-rose-500 text-rose-300';
                    }
                  }

                  return (
                    <button
                      key={`${activeQuestion.id}-opt-${idx}`}
                      type="button"
                      onClick={() => handleSelectOption(activeQuestion, idx)}
                      className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 transition-all cursor-pointer ${style}`}
                    >
                      <span>
                        <span className="font-mono-tabular font-bold mr-2 opacity-75">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        {opt}
                      </span>
                      {hasChosen && isCorrect && (
                        <CheckCircle2
                          className="w-4 h-4 text-[#4ADE80] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      {hasChosen && isPicked && !isCorrect && (
                        <XCircle
                          className="w-4 h-4 text-rose-400 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {localState.answers[activeQuestion.id] !== undefined && (
                <div className="rounded-xl bg-[#14141A] border border-white/10 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#C084FC]">
                    <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Solution · {activeQuestion.formulaHint}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {activeQuestion.explanation}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#1B1A22] border-t border-white/10 px-3 sm:px-6 py-3 flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              disabled={activeQuestionIndex <= 0}
              onClick={() => {
                if (activeQuestionIndex > 0) {
                  setActiveQuestionId(questions[activeQuestionIndex - 1].id);
                }
              }}
              className="h-10 px-4 rounded-lg border border-white/15 text-xs sm:text-sm font-semibold text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="text-xs font-mono-tabular text-slate-400">
              {activeQuestionIndex + 1} / {questions.length}
            </span>
            <button
              type="button"
              disabled={activeQuestionIndex >= questions.length - 1}
              onClick={() => {
                if (activeQuestionIndex < questions.length - 1) {
                  setActiveQuestionId(questions[activeQuestionIndex + 1].id);
                }
              }}
              className="h-10 px-4 rounded-lg bg-[#C4B5FD] hover:bg-[#D4C8FE] text-[#1E1B4B] text-xs sm:text-sm font-bold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
