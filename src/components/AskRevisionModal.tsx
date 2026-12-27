import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  Flag,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Users,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { ClassroomDeckQuestion } from '../data/pyqChapterQuestions';
import { ChapterItem, PracticeQuestion, SubjectId } from '../types';
import { formatToHinglish } from '../utils/hinglishFormatter';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

interface AskRevisionModalProps {
  mode?: 'revision' | 'practice';
  subjectId: SubjectId;
  chapter: ChapterItem;
  partLetter: string;
  questions: ClassroomDeckQuestion[];
  bookmarkedIds: string[];
  onToggleBookmark: (
    subjectId: SubjectId,
    chapter: ChapterItem,
    question: PracticeQuestion
  ) => void;
  onSubScreenChange?: (subId: string | null) => void;
  onClose: () => void;
}

function getOptionStats(qId: string, correctIndex: number): [number, number, number, number] {
  const seed = qId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const correctPct = 66 + (seed % 16); // 66% - 81%
  const rem = 100 - correctPct;
  const d1 = Math.max(3, Math.floor(rem * 0.42));
  const d2 = Math.max(3, Math.floor(rem * 0.34));
  const d3 = Math.max(1, rem - d1 - d2);
  const distractors = [d1, d2, d3];

  const result: [number, number, number, number] = [0, 0, 0, 0];
  let dIdx = 0;
  for (let i = 0; i < 4; i++) {
    if (i === correctIndex) {
      result[i] = correctPct;
    } else {
      result[i] = distractors[dIdx++];
    }
  }
  return result;
}

function getAvgSeconds(qId: string): number {
  const seed = qId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return 38 + (seed % 37); // 00:38 - 01:14
}

function formatMmSs(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AskRevisionModal: React.FC<AskRevisionModalProps> = ({
  mode = 'revision',
  subjectId,
  chapter,
  partLetter,
  questions,
  bookmarkedIds,
  onToggleBookmark,
  onSubScreenChange,
  onClose,
}) => {
  const { headerStyle: revisionHeaderStyle } = useTopBarTheme('ask:revision');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [revealedExplanationMap, setRevealedExplanationMap] = useState<
    Record<string, boolean>
  >({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [seenIds, setSeenIds] = useState<Record<string, boolean>>({});
  const [elapsedMap, setElapsedMap] = useState<Record<string, number>>({});

  // Top bar utility toggles (defaults: Hinglish + ALL)
  const [languageMode, setLanguageMode] = useState<'english' | 'hinglish'>('hinglish');
  const [contentFilter, setContentFilter] = useState<'all' | 'theory' | 'questions'>('all');
  const [mainSettingsOpen, setMainSettingsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteMounted, setPaletteMounted] = useState(false);
  const [paletteVisible, setPaletteVisible] = useState(false);
  const [paletteChapterExpanded, setPaletteChapterExpanded] = useState(true);
  const [instantReveal, setInstantReveal] = useState(false);

  useEffect(() => {
    if (paletteOpen) {
      setPaletteMounted(true);
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setPaletteVisible(true);
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }
    setPaletteVisible(false);
    const timer = window.setTimeout(() => setPaletteMounted(false), 160);
    return () => window.clearTimeout(timer);
  }, [paletteOpen]);

  const safeIdx = Math.max(0, Math.min(questions.length - 1, currentIdx));
  const currentQuestion = questions[safeIdx];

  useEffect(() => {
    setCurrentIdx(0);
    setSelectedAnswers({});
    setRevealedExplanationMap({});
    setFlaggedIds({});
    setSeenIds({});
    setElapsedMap({});
    setMainSettingsOpen(false);
    setSettingsOpen(false);
    setPaletteOpen(false);
    setPaletteChapterExpanded(true);
  }, [chapter.id, mode, partLetter]);

  useEffect(() => {
    const prefix = mode === 'revision' ? 'chapter-ask-revision' : 'chapter-ask-practice';
    if (paletteOpen) {
      onSubScreenChange?.(`${prefix}-palette`);
    } else if (mainSettingsOpen || settingsOpen) {
      onSubScreenChange?.(`${prefix}-settings`);
    } else {
      onSubScreenChange?.(null);
    }
  }, [mainSettingsOpen, mode, onSubScreenChange, paletteOpen, settingsOpen]);

  // Mark active question as Seen automatically
  useEffect(() => {
    if (!currentQuestion) return;
    setSeenIds((prev) =>
      prev[currentQuestion.id] ? prev : { ...prev, [currentQuestion.id]: true }
    );
  }, [currentQuestion]);

  // Live timer per active question (stops once answered)
  useEffect(() => {
    if (!currentQuestion) return;
    if (selectedAnswers[currentQuestion.id] !== undefined) return;
    const timer = window.setInterval(() => {
      setElapsedMap((prev) => ({
        ...prev,
        [currentQuestion.id]: (prev[currentQuestion.id] || 0) + 1,
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [currentQuestion, selectedAnswers]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mainSettingsOpen || settingsOpen || paletteOpen) {
          setMainSettingsOpen(false);
          setSettingsOpen(false);
          setPaletteOpen(false);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mainSettingsOpen, onClose, paletteOpen, settingsOpen]);

  const optionStats = useMemo(() => {
    if (!currentQuestion) return [25, 25, 25, 25] as [number, number, number, number];
    return getOptionStats(currentQuestion.id, currentQuestion.correctIndex);
  }, [currentQuestion]);

  if (!currentQuestion) return null;

  const chosenOption = selectedAnswers[currentQuestion.id];
  const hasAnswered = chosenOption !== undefined;
  const showSolutionAndStats =
    hasAnswered || instantReveal || Boolean(revealedExplanationMap[currentQuestion.id]);
  const isFlagged = Boolean(flaggedIds[currentQuestion.id]);
  const isBookmarked = bookmarkedIds.includes(`q-${currentQuestion.id}`);
  const elapsedSec = elapsedMap[currentQuestion.id] || 0;
  const avgSec = getAvgSeconds(currentQuestion.id);

  const handleBookmarkClick = () => {
    onToggleBookmark(subjectId, chapter, {
      id: currentQuestion.id,
      prompt: currentQuestion.prompt,
      options: currentQuestion.options,
      correctIndex: currentQuestion.correctIndex,
      formulaHint: currentQuestion.formulaHint,
      explanation: currentQuestion.explanation,
    });
  };

  const handleSelectOption = (optIdx: number) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optIdx,
    }));
  };

  const handleResetAll = () => {
    setSelectedAnswers({});
    setRevealedExplanationMap({});
    setElapsedMap({});
    setSettingsOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#070B14] text-slate-100 flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`${chapter.name} ${mode === 'practice' ? 'Question Practice' : 'Ask Revision'}`}
    >
      {/* Top Navigation Bar */}
      <header
        style={revisionHeaderStyle}
        className="shrink-0 bg-[#0E1528] border-b border-indigo-400/25"
      >
        <div className="w-full max-w-4xl mx-auto px-2.5 sm:px-5 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back"
              className="w-10 h-10 rounded-xl hover:bg-white/10 text-slate-100 flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-white truncate">
              {chapter.name}
            </h1>
          </div>

          <div className="flex items-center gap-1 shrink-0 relative">
            <TopBarColorButton
              barKey="ask:revision"
              barLabel={mode === 'practice' ? 'Question Practice Top Bar' : 'Ask Revision Top Bar'}
              previewTitle={chapter.name}
            />
            <button
              type="button"
              onClick={() => {
                setMainSettingsOpen((prev) => !prev);
                setSettingsOpen(false);
                setPaletteOpen(false);
              }}
              aria-expanded={mainSettingsOpen}
              title="Language & Content Settings"
              aria-label="Open Language and Content Settings"
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                mainSettingsOpen
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/45'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <Settings className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSettingsOpen((prev) => !prev);
                setMainSettingsOpen(false);
                setPaletteOpen(false);
              }}
              aria-expanded={settingsOpen}
              aria-label="Revision Display Options"
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                settingsOpen
                  ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/45'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                setPaletteOpen((prev) => !prev);
                setMainSettingsOpen(false);
                setSettingsOpen(false);
              }}
              aria-expanded={paletteOpen}
              aria-label="Open Question Grid"
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                paletteOpen
                  ? 'bg-amber-400/20 text-amber-300 border border-amber-400/45'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <ListChecks className="w-5 h-5" aria-hidden="true" />
            </button>

            {/* Primary Settings Popover (Part 1: Language, Part 2: Content Filter) */}
            {mainSettingsOpen && (
              <div
                role="region"
                aria-label="Language and Content Settings"
                className="absolute right-0 top-12 w-72 rounded-2xl bg-[#1B284C] border-2 border-sky-400/70 shadow-[0_18px_48px_rgba(0,0,0,0.85)] p-4 space-y-4 z-40"
              >
                {/* Part 1: Language */}
                <div className="space-y-2">
                  <div className="text-[11px] font-extrabold text-slate-300 uppercase tracking-wider">
                    Language
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['english', 'hinglish'] as const).map((lang) => {
                      const active = languageMode === lang;
                      return (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => setLanguageMode(lang)}
                          aria-pressed={active}
                          className={`min-h-[38px] px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                            active
                              ? 'bg-sky-500/25 border-sky-400 text-sky-200 shadow-sm'
                              : 'bg-slate-800/75 border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                          }`}
                        >
                          {lang === 'english' ? 'English' : 'Hinglish'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-slate-700/80" />

                {/* Part 2: Content Mode */}
                <div className="space-y-2">
                  <div className="text-[11px] font-extrabold text-slate-300 uppercase tracking-wider">
                    Mode
                  </div>
                  <div className="flex flex-col gap-2">
                    {(
                      [
                        { id: 'all', label: 'ALL' },
                        { id: 'theory', label: 'THEORY ONLY' },
                        { id: 'questions', label: 'QUESTIONS ONLY' },
                      ] as const
                    ).map((item) => {
                      const active = contentFilter === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setContentFilter(item.id)}
                          aria-pressed={active}
                          className={`w-full min-h-[38px] px-3.5 py-2 rounded-xl border text-xs font-extrabold tracking-wide whitespace-nowrap flex items-center justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                            active
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200 shadow-sm'
                              : 'bg-slate-800/75 border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                          }`}
                        >
                          <span>{item.label}</span>
                          {active && (
                            <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Display Options Popover */}
            {settingsOpen && (
              <div className="absolute right-0 top-12 w-64 rounded-2xl bg-[#1D254B] border-2 border-indigo-400/70 shadow-[0_18px_48px_rgba(0,0,0,0.85)] p-3.5 space-y-3 z-40">
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Ask Revision Options
                </div>
                <button
                  type="button"
                  onClick={() => setInstantReveal((prev) => !prev)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 flex items-center justify-between gap-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <span>Auto-Show Answer &amp; %</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      instantReveal
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {instantReveal ? 'ON' : 'OFF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="w-full px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-xs font-bold text-rose-200 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset All Answers</span>
                </button>
              </div>
            )}

            {/* Question Palette Drawer (Seen / Not Seen / Correct / Wrong / Attempted + Circular Grid) */}
            {paletteMounted && (
              <div
                className={`fixed inset-0 z-50 flex justify-end ${
                  paletteVisible ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
              >
                <div
                  onClick={() => setPaletteOpen(false)}
                  aria-hidden="true"
                  className={`fixed inset-0 bg-black/35 transition-opacity duration-[140ms] ease-out ${
                    paletteVisible ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <aside
                  role="dialog"
                  aria-label="Question Palette Overview"
                  onClick={(e) => e.stopPropagation()}
                  className={`relative z-10 w-full max-w-[340px] sm:max-w-[370px] h-full bg-gradient-to-b from-[#172347] via-[#131D3B] to-[#0E162F] border-l-2 border-sky-400/75 shadow-[-16px_0_44px_rgba(0,0,0,0.82)] flex flex-col overflow-hidden transform-gpu transition-[transform,opacity] duration-[150ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
                    paletteVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-95'
                  }`}
                >
                  {/* Drawer Top Navigation Bar */}
                  <div className="shrink-0 h-14 px-3 bg-[#1E2E5C] border-b border-sky-400/40 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPaletteOpen(false)}
                      aria-label="Back to Revision"
                      className="w-10 h-10 rounded-xl hover:bg-white/10 text-slate-100 flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    >
                      <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                    </button>
                    <span className="text-sm font-bold text-slate-100 truncate">
                      Question Palette
                    </span>
                  </div>

                  {/* Top Legend (Seen, Not Seen, Correct, Wrong, Attempted) */}
                  <div className="px-6 py-5 border-b border-slate-700/80 shrink-0">
                    <div className="grid grid-cols-2 gap-y-4 gap-x-6 justify-items-center">
                      <div className="flex flex-col items-center gap-1.5">
                        <span className="w-8 h-8 rounded-full bg-[#00897B]" />
                        <span className="text-xs font-medium text-slate-200">Seen</span>
                      </div>
                      <div className="flex flex-col items-center gap-1.5">
                        <span className="w-8 h-8 rounded-full bg-[#8E939D]" />
                        <span className="text-xs font-medium text-slate-200">Not Seen</span>
                      </div>
                      <div className="flex flex-col items-center gap-1.5">
                        <span className="w-8 h-8 rounded-full bg-[#43A047]" />
                        <span className="text-xs font-medium text-slate-200">Correct</span>
                      </div>
                      <div className="flex flex-col items-center gap-1.5">
                        <span className="w-8 h-8 rounded-full bg-[#D84339]" />
                        <span className="text-xs font-medium text-slate-200">Wrong</span>
                      </div>
                      <div className="col-span-2 flex flex-col items-center gap-1.5">
                        <span className="w-8 h-8 rounded-full bg-[#AA00FF]" />
                        <span className="text-xs font-medium text-slate-200">Attempted</span>
                      </div>
                    </div>
                  </div>

                  {/* Chapter Summary + Circular Grid */}
                  {(() => {
                    let correctCount = 0;
                    let wrongCount = 0;
                    let attemptedCount = 0;
                    let seenOnlyCount = 0;

                    questions.forEach((q) => {
                      const ans = selectedAnswers[q.id];
                      if (ans !== undefined) {
                        if (ans === q.correctIndex) correctCount += 1;
                        else wrongCount += 1;
                      } else if (flaggedIds[q.id]) {
                        attemptedCount += 1;
                      } else if (seenIds[q.id]) {
                        seenOnlyCount += 1;
                      }
                    });

                    return (
                      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-3">
                            <h2 className="text-base font-semibold text-slate-100 leading-snug">
                              {chapter.name}
                            </h2>
                            <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular font-semibold text-slate-200">
                              <span className="inline-flex items-center gap-1.5">
                                <span className="w-5 h-5 rounded-full bg-[#43A047] shrink-0" />
                                <span>{String(correctCount).padStart(2, '0')}</span>
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <span className="w-5 h-5 rounded-full bg-[#D84339] shrink-0" />
                                <span>{String(wrongCount).padStart(2, '0')}</span>
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <span className="w-5 h-5 rounded-full bg-[#AA00FF] shrink-0" />
                                <span>{String(attemptedCount).padStart(2, '0')}</span>
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <span className="w-5 h-5 rounded-full bg-[#00897B] shrink-0" />
                                <span>{String(seenOnlyCount).padStart(2, '0')}</span>
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setPaletteChapterExpanded((prev) => !prev)}
                            aria-expanded={paletteChapterExpanded}
                            aria-label={
                              paletteChapterExpanded
                                ? 'Collapse question grid'
                                : 'Expand question grid'
                            }
                            className="w-9 h-9 rounded-full hover:bg-white/10 text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            {paletteChapterExpanded ? (
                              <ChevronUp className="w-5 h-5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-5 h-5" aria-hidden="true" />
                            )}
                          </button>
                        </div>

                        {paletteChapterExpanded && (
                          <div className="grid grid-cols-5 gap-3">
                            {questions.map((q, idx) => {
                              const ans = selectedAnswers[q.id];
                              const isRight = ans !== undefined && ans === q.correctIndex;
                              const isWrong = ans !== undefined && ans !== q.correctIndex;
                              const isAttempted = ans === undefined && Boolean(flaggedIds[q.id]);
                              const isSeen = ans === undefined && !isAttempted && Boolean(seenIds[q.id]);
                              const isCurr = idx === safeIdx;

                              let cls =
                                'bg-[#252832] text-[#A2A8B4] hover:brightness-125';
                              if (isRight) {
                                cls = 'bg-[#1B3926] text-[#4ADE80]';
                              } else if (isWrong) {
                                cls = 'bg-[#3C1C1F] text-[#F87171]';
                              } else if (isAttempted) {
                                cls = 'bg-[#351745] text-[#D946EF]';
                              } else if (isSeen) {
                                cls = 'bg-[#0F3134] text-[#2DD4BF]';
                              }

                              if (isCurr) {
                                cls += ' ring-2 ring-sky-400 ring-offset-2 ring-offset-[#181A22]';
                              }

                              return (
                                <button
                                  key={q.id}
                                  type="button"
                                  onClick={() => {
                                    setCurrentIdx(idx);
                                    setPaletteOpen(false);
                                  }}
                                  className={`aspect-square w-full max-w-[48px] mx-auto rounded-full text-sm font-mono-tabular font-semibold flex items-center justify-center transition-all cursor-pointer ${cls}`}
                                >
                                  {idx + 1}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </aside>
              </div>
            )}
          </div>
        </div>

        {/* Question Number Strip (1, 2, 3, 4, 5, 6, 7...) */}
        <nav
          aria-label="Revision Questions Strip"
          className="w-full max-w-4xl mx-auto px-2 sm:px-5 bg-[#0A1020] border-t border-slate-800/80 flex items-center overflow-x-auto no-scrollbar"
        >
          {questions.map((q, idx) => {
            const isActive = idx === safeIdx;
            const ans = selectedAnswers[q.id];
            const isRight = ans !== undefined && ans === q.correctIndex;
            const isWrong = ans !== undefined && ans !== q.correctIndex;

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`relative min-w-[48px] sm:min-w-[56px] h-11 px-3 flex items-center justify-center text-sm font-mono-tabular font-bold transition-colors shrink-0 cursor-pointer focus-visible:outline-none ${
                  isActive
                    ? 'text-white'
                    : isRight
                      ? 'text-emerald-400 hover:text-emerald-300'
                      : isWrong
                        ? 'text-rose-400 hover:text-rose-300'
                        : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{idx + 1}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-t-full bg-sky-400"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Scrollable Main Content Area */}
      <main className="flex-1 overflow-y-auto">
        <div className="w-full max-w-4xl mx-auto px-3.5 sm:px-6 pt-4 pb-24 space-y-5">
          {/* Question Meta Row (Number Badge + Shift/Type + Timer + Avg + Marking + Bookmark/Flag) */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 font-mono-tabular text-sm font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                {safeIdx + 1}
              </span>

              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#11192E] border border-slate-700/80 text-[11px] sm:text-xs font-semibold text-slate-200 truncate max-w-[230px] sm:max-w-none">
                    {currentQuestion.tag}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#11192E] border border-slate-700/80 text-[11px] sm:text-xs font-bold text-sky-300">
                    MCQ
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular text-slate-300">
                  <span className="inline-flex items-center gap-1.5 text-sky-300 font-semibold">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{formatMmSs(elapsedSec)}</span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-700/80 text-slate-200 font-semibold">
                    <Users className="w-3.5 h-3.5 text-indigo-300" aria-hidden="true" />
                    <span>{formatMmSs(avgSec)}</span>
                  </span>

                  <span className="font-bold">
                    <span className="text-emerald-400">+4</span>
                    <span className="text-slate-500 mx-1">/</span>
                    <span className="text-rose-400">-1</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleBookmarkClick}
                aria-label={isBookmarked ? 'Remove Bookmark' : 'Bookmark Question'}
                aria-pressed={isBookmarked}
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  isBookmarked
                    ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-300'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <Bookmark
                  className={`w-4.5 h-4.5 ${isBookmarked ? 'fill-cyan-300' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() =>
                  setFlaggedIds((prev) => ({
                    ...prev,
                    [currentQuestion.id]: !prev[currentQuestion.id],
                  }))
                }
                aria-label={isFlagged ? 'Unflag Question' : 'Flag Question for Review'}
                aria-pressed={isFlagged}
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  isFlagged
                    ? 'bg-amber-400/20 border border-amber-400/50 text-amber-300'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <Flag
                  className={`w-4.5 h-4.5 ${isFlagged ? 'fill-amber-300' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* THEORY ONLY MODE */}
          {contentFilter === 'theory' ? (
            <section
              aria-label="Theory Revision"
              className="rounded-2xl bg-[#0F172A] border border-sky-400/30 p-4 sm:p-5 space-y-4 animate-fade-slide-up"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-300 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-white">
                      {languageMode === 'hinglish'
                        ? 'Theory और Concept Summary'
                        : 'Theory & Core Concept'}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {languageMode === 'hinglish'
                        ? `${chapter.name} • मुख्य Formula और Concept समझें`
                        : `${chapter.name} • Core principle & formula review`}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/40 text-[11px] font-extrabold text-amber-300 uppercase whitespace-nowrap">
                  {languageMode === 'hinglish' ? 'Hinglish' : 'English'}
                </span>
              </div>

              <div className="rounded-xl bg-[#0A1020] border border-sky-400/30 px-4 py-3 text-xs sm:text-sm font-mono-tabular text-sky-200">
                <span className="font-bold text-amber-300">
                  {languageMode === 'hinglish' ? 'मुख्य Formula: ' : 'Key Formula: '}
                </span>
                {currentQuestion.formulaHint}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-300">
                  {languageMode === 'hinglish' ? 'Concept Explanation' : 'Concept Breakdown'}
                </div>
                <p className="text-sm sm:text-[15px] text-slate-200 leading-[1.7] whitespace-pre-line">
                  {languageMode === 'hinglish'
                    ? formatToHinglish(currentQuestion.explanation)
                    : currentQuestion.explanation}
                </p>
              </div>

              {languageMode === 'hinglish' ? (
                <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-4 py-3 text-xs sm:text-sm text-amber-100 leading-relaxed">
                  <strong>Hinglish Revision Point:</strong> इस Topic में{' '}
                  <span className="font-mono-tabular font-semibold">
                    {currentQuestion.formulaHint}
                  </span>{' '}
                  सबसे important Relation है। Exam में direct Value रखने से पहले SI Units और Sign Convention ज़रूर Verify करें।
                </div>
              ) : (
                <div className="rounded-xl bg-indigo-500/10 border border-indigo-400/30 px-4 py-3 text-xs sm:text-sm text-indigo-100 leading-relaxed">
                  <strong>Key Takeaway:</strong> Master the relation{' '}
                  <span className="font-mono-tabular font-semibold">
                    {currentQuestion.formulaHint}
                  </span>{' '}
                  and verify consistent SI units before substituting numerical values.
                </div>
              )}
            </section>
          ) : (
            <>
              {/* Question Prompt */}
              <div className="pt-1 pb-2">
                <p className="text-[15.5px] sm:text-[17px] font-medium text-slate-100 leading-[1.65] whitespace-pre-line">
                  {languageMode === 'hinglish'
                    ? formatToHinglish(currentQuestion.prompt)
                    : currentQuestion.prompt}
                </p>
              </div>

              {/* 4 Option Cards (A, B, C, D) with Floating YOUR ANSWER / CORRECT ANSWER & % users */}
              <div className="space-y-4 pt-1">
                {currentQuestion.options.map((optText, optIdx) => {
                  const letter = String.fromCharCode(65 + optIdx);
                  const isCorrect = optIdx === currentQuestion.correctIndex;
                  const isUserChoice = chosenOption === optIdx;

                  let cardClasses =
                    'bg-[#0F172A] border-slate-700/80 hover:border-sky-400/65 text-slate-100';
                  let badgeClasses =
                    'bg-slate-800 border border-slate-600/80 text-slate-200';

                  if (showSolutionAndStats) {
                    if (isCorrect) {
                      cardClasses =
                        'bg-emerald-950/35 border-emerald-500/85 text-emerald-50';
                      badgeClasses =
                        'bg-emerald-500 border border-emerald-400 text-slate-950';
                    } else if (isUserChoice) {
                      cardClasses =
                        'bg-rose-950/35 border-rose-500/85 text-rose-50';
                      badgeClasses =
                        'bg-rose-500 border border-rose-400 text-white';
                    } else {
                      cardClasses =
                        'bg-[#0B1120] border-slate-800 text-slate-300';
                      badgeClasses =
                        'bg-slate-800/80 border border-slate-700 text-slate-400';
                    }
                  }

                  return (
                    <div key={`${currentQuestion.id}-opt-${optIdx}`} className="relative">
                      {/* Top-Right Status Tag (YOUR ANSWER / CORRECT ANSWER) */}
                      {showSolutionAndStats && isUserChoice && !isCorrect && (
                        <span className="absolute -top-2.5 right-3 z-10 px-2 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-extrabold tracking-wider uppercase shadow">
                          YOUR ANSWER
                        </span>
                      )}
                      {showSolutionAndStats && isCorrect && (
                        <span className="absolute -top-2.5 right-3 z-10 px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950 text-[10px] font-extrabold tracking-wider uppercase shadow">
                          CORRECT ANSWER
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleSelectOption(optIdx)}
                        className={`w-full min-h-[58px] px-4 py-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${cardClasses}`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-full text-xs sm:text-sm font-extrabold flex items-center justify-center shrink-0 ${badgeClasses}`}
                          >
                            {letter}
                          </span>
                          <span className="text-sm sm:text-[15px] leading-snug">
                            {optText}
                          </span>
                        </div>

                        {showSolutionAndStats && isCorrect && (
                          <CheckCircle2
                            className="w-5 h-5 text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {showSolutionAndStats && isUserChoice && !isCorrect && (
                          <XCircle
                            className="w-5 h-5 text-rose-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      {/* Bottom-Right % Users Tag */}
                      {showSolutionAndStats && (
                        <span className="absolute -bottom-2.5 right-3 z-10 px-2 py-0.5 rounded-md bg-[#080C17] border border-slate-700/80 text-[10px] font-mono-tabular font-semibold text-slate-300">
                          {optionStats[optIdx]}% users
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Peek Solution Button (shown before picking an option when auto-reveal is OFF) */}
              {!showSolutionAndStats && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedExplanationMap((prev) => ({
                        ...prev,
                        [currentQuestion.id]: true,
                      }))
                    }
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-300 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {contentFilter === 'questions'
                        ? languageMode === 'hinglish'
                          ? 'सही Answer Check करें'
                          : 'Check Correct Answer'
                        : languageMode === 'hinglish'
                          ? 'Answer और Explanation देखें'
                          : 'Show Answer & Explanation'}
                    </span>
                  </button>
                </div>
              )}

              {/* Explanation Section Below Options (Shown in ALL mode; omitted in QUESTIONS ONLY mode) */}
              {showSolutionAndStats && contentFilter === 'all' && (
                <section
                  aria-label="Explanation"
                  className="mt-4 pt-4 border-t border-slate-800 space-y-3.5 animate-fade-slide-up"
                >
                  <div className="flex items-center justify-between gap-2 pb-1">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 flex items-center justify-center shrink-0">
                        <Lightbulb className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <h2 className="text-sm sm:text-base font-bold text-white">
                        {languageMode === 'hinglish'
                          ? 'Explanation और Solution'
                          : 'Explanation'}
                      </h2>
                    </div>

                    {hasAnswered && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAnswers((prev) => {
                            const next = { ...prev };
                            delete next[currentQuestion.id];
                            return next;
                          });
                          setRevealedExplanationMap((prev) => ({
                            ...prev,
                            [currentQuestion.id]: false,
                          }));
                        }}
                        className="text-xs font-semibold text-slate-400 hover:text-sky-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{languageMode === 'hinglish' ? 'फिर से Try करें' : 'Try Again'}</span>
                      </button>
                    )}
                  </div>

                  <div className="rounded-xl bg-[#0D1426] border border-sky-400/25 px-3.5 py-2.5 text-xs sm:text-sm font-mono-tabular text-sky-200">
                    <span className="font-bold text-amber-300">
                      {languageMode === 'hinglish' ? 'मुख्य Formula: ' : 'Formula: '}
                    </span>
                    {currentQuestion.formulaHint}
                  </div>

                  <p className="text-sm sm:text-[15px] text-slate-200 leading-[1.7] whitespace-pre-line">
                    {languageMode === 'hinglish'
                      ? formatToHinglish(currentQuestion.explanation)
                      : currentQuestion.explanation}
                  </p>

                  {languageMode === 'hinglish' && (
                    <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-3.5 py-2.5 text-xs sm:text-sm text-amber-100 leading-relaxed">
                      <strong>Hinglish Tip:</strong> सही Option{' '}
                      <strong>
                        ({String.fromCharCode(65 + currentQuestion.correctIndex)})
                      </strong>{' '}
                      है — पहले Formula{' '}
                      <span className="font-mono-tabular">
                        {currentQuestion.formulaHint}
                      </span>{' '}
                      और Units को Check करके step-by-step Solve करें।
                    </div>
                  )}
                </section>
              )}

              {/* Compact Try Again bar when QUESTIONS ONLY is selected */}
              {showSolutionAndStats && contentFilter === 'questions' && hasAnswered && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAnswers((prev) => {
                        const next = { ...prev };
                        delete next[currentQuestion.id];
                        return next;
                      });
                      setRevealedExplanationMap((prev) => ({
                        ...prev,
                        [currentQuestion.id]: false,
                      }));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-sky-300 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{languageMode === 'hinglish' ? 'फिर से Try करें' : 'Try Again'}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Bottom Prev / Next Bar */}
      <footer className="shrink-0 bg-[#0E1528] border-t border-indigo-400/25">
        <div className="w-full max-w-4xl mx-auto px-3.5 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => setCurrentIdx((p) => Math.max(0, p - 1))}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 disabled:opacity-35 border border-slate-700 text-xs sm:text-sm font-bold text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <span className="text-xs font-mono-tabular font-semibold text-slate-400">
            Question {safeIdx + 1} of {questions.length}
          </span>

          <button
            type="button"
            disabled={safeIdx >= questions.length - 1}
            onClick={() =>
              setCurrentIdx((p) => Math.min(questions.length - 1, p + 1))
            }
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-xs sm:text-sm font-extrabold text-slate-950 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  );
};
