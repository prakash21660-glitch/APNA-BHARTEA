import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Layers,
  Pencil,
  Play,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import React, { memo, useEffect } from 'react';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

export type StudyResourceMode = 'video' | 'textbook' | 'summary';

interface StudyResourceViewProps {
  title: string;
  subtitle?: string;
  mode: StudyResourceMode;
  subjectName?: string;
  chapterName?: string;
  quickFormula?: string;
  keyTopics?: string[];
  questionCount?: number;
  onPlayVideo?: () => void;
  onOpenRevision?: () => void;
  onOpenPractice?: () => void;
  onOpenNotes?: () => void;
  onClose: () => void;
}

export const StudyResourceView: React.FC<StudyResourceViewProps> = memo(
  ({
    title,
    subtitle,
    mode,
    subjectName,
    chapterName,
    quickFormula,
    keyTopics = [],
    questionCount = 0,
    onPlayVideo,
    onOpenRevision,
    onOpenPractice,
    onOpenNotes,
    onClose,
  }) => {
    const { headerStyle: resourceHeaderStyle } = useTopBarTheme(
      'study:resource'
    );
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    const modeMeta =
      mode === 'video'
        ? {
            badge: 'VIDEO CLASSROOM MODULE',
            heading: 'Guided Concept & Video Hub',
            description:
              'Review core formulas and syllabus checkpoints below, or play and save your preferred class lecture video link for focused revision.',
            Icon: Video,
            accentBorder: 'border-sky-400/35',
            accentBg: 'from-[#0D1F40] via-[#0A152C] to-[#081020]',
            badgeClass: 'bg-sky-500/15 border-sky-400/40 text-sky-300',
            iconWrap: 'bg-sky-500/15 border-sky-400/35 text-sky-300',
          }
        : mode === 'summary'
          ? {
              badge: 'CHAPTER QUICK SUMMARY',
              heading: 'High-Yield Chapter Digest',
              description:
                'Consolidated definitions, key board-exam concepts, and core formulas structured for rapid topic recall before tests.',
              Icon: FileText,
              accentBorder: 'border-emerald-400/35',
              accentBg: 'from-[#0C2622] via-[#0A1728] to-[#080F1E]',
              badgeClass:
                'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
              iconWrap:
                'bg-emerald-500/15 border-emerald-400/35 text-emerald-300',
            }
          : {
              badge: 'CHAPTER REFERENCE GUIDE',
              heading: 'Structured Concept & Formula Vault',
              description:
                'Essential curriculum notes, core formulas, and chapter syllabus milestones ready for offline study and self-testing.',
              Icon: BookOpen,
              accentBorder: 'border-amber-400/35',
              accentBg: 'from-[#1F170B] via-[#0E162B] to-[#080F1E]',
              badgeClass: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
              iconWrap: 'bg-amber-500/15 border-amber-400/35 text-amber-300',
            };

    const ModeIcon = modeMeta.Icon;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${title} Study Reference`}
        className="fixed inset-0 z-50 flex flex-col bg-[#060B18] text-slate-100 overflow-hidden"
      >
        {/* Top Academic Header */}
        <header
          style={resourceHeaderStyle}
          className="relative z-20 h-14 sm:h-16 px-3 sm:px-5 bg-gradient-to-r from-[#0A1228] via-[#101C3A] to-[#0A1228] border-b border-amber-500/30 shadow-[0_4px_24px_rgba(0,0,0,0.55)] flex items-center justify-between gap-2 shrink-0"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <ArrowLeft
              className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300"
              aria-hidden="true"
            />
            <span className="text-xs sm:text-sm font-bold tracking-wide">
              Back
            </span>
          </button>

          <div className="min-w-0 text-center px-2">
            <div className="text-xs sm:text-sm font-extrabold tracking-wide text-amber-300 uppercase truncate">
              {title}
            </div>
            {subtitle && (
              <div className="text-[10px] sm:text-xs font-medium text-slate-300 truncate">
                {subtitle}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <TopBarColorButton
              barKey="study:resource"
              barLabel="Study Resource Top Bar"
              previewTitle={title}
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer transition-colors active:scale-95 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable Scholarly Content */}
        <main className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 py-5 sm:py-7">
          <div className="max-w-3xl mx-auto space-y-5 pb-6">
            {/* Hero Resource Capsule Card */}
            <section
              className={`rounded-3xl bg-gradient-to-br ${modeMeta.accentBg} border ${modeMeta.accentBorder} p-5 sm:p-6 shadow-[0_14px_40px_rgba(0,0,0,0.45)] space-y-4`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] font-extrabold tracking-wider uppercase ${modeMeta.badgeClass}`}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{modeMeta.badge}</span>
                </span>
                {subjectName && (
                  <span className="text-xs font-semibold text-slate-300">
                    {subjectName}
                    {questionCount > 0 ? ` · ${questionCount} Practice Qs` : ''}
                  </span>
                )}
              </div>

              <div className="flex items-start gap-3.5 sm:gap-4">
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border flex items-center justify-center shrink-0 ${modeMeta.iconWrap}`}
                >
                  <ModeIcon className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <h1 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
                    {chapterName ? `${chapterName} — ${modeMeta.heading}` : modeMeta.heading}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {modeMeta.description}
                  </p>
                </div>
              </div>
            </section>

            {/* Core Formula / Key Expression */}
            {quickFormula && (
              <section className="rounded-2xl bg-[#0D1529] border border-amber-500/35 p-4 sm:p-5 space-y-2 shadow-lg">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Key Formula &amp; Core Rule</span>
                </div>
                <div className="rounded-xl bg-[#070C18] border border-white/10 px-4 py-3 font-mono-tabular text-sm sm:text-base font-bold text-amber-100 leading-relaxed break-words">
                  {quickFormula}
                </div>
              </section>
            )}

            {/* Syllabus Checkpoints */}
            {keyTopics.length > 0 && (
              <section className="rounded-2xl bg-[#0B1224] border border-slate-700/70 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-sky-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Core Syllabus Topics</span>
                  </h2>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {keyTopics.length} Checkpoints
                  </span>
                </div>
                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {keyTopics.map((topic, index) => (
                    <li
                      key={`${topic}-${index}`}
                      className="rounded-xl bg-[#070C18] border border-white/10 px-3.5 py-2.5 flex items-start gap-2.5"
                    >
                      <span className="w-6 h-6 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300 font-mono-tabular text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="text-xs sm:text-sm font-medium text-slate-100 leading-snug">
                        {topic}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Working Study Actions */}
            <section className="rounded-2xl bg-[#0B1224] border border-slate-700/70 p-4 sm:p-5 space-y-3">
              <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-200">
                Continue Studying This Chapter
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {mode === 'video' && onPlayVideo && (
                  <button
                    type="button"
                    onClick={onPlayVideo}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <Play className="w-4 h-4 fill-white" aria-hidden="true" />
                    <span>Open / Link Class Video</span>
                  </button>
                )}

                {onOpenRevision && (
                  <button
                    type="button"
                    onClick={onOpenRevision}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>Open Revision Flashcards</span>
                  </button>
                )}

                {onOpenPractice && (
                  <button
                    type="button"
                    onClick={onOpenPractice}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Solve Practice Questions</span>
                  </button>
                )}

                {onOpenNotes && (
                  <button
                    type="button"
                    onClick={onOpenNotes}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <Pencil className="w-4 h-4 text-amber-300" aria-hidden="true" />
                    <span>Open Personal Study Notes</span>
                  </button>
                )}
              </div>
            </section>

            {/* Transparent Curriculum Library Note */}
            <p className="text-[11px] sm:text-xs text-slate-400 text-center leading-relaxed px-2">
              Gurukul Bhartea Study Capsule · Core chapter concepts, key formulas,
              and practice drills are ready for immediate offline revision.
            </p>
          </div>
        </main>
      </div>
    );
  }
);

StudyResourceView.displayName = 'StudyResourceView';
