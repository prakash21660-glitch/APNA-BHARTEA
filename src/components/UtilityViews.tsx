import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  ImagePlus,
  Library,
  Lock,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { getSubjectById, SUBJECT_SECTIONS } from '../data/curriculum';
import {
  DEFAULT_STORE_BOOKS,
  getBookSlides,
  LEGACY_LIBRARY_BOOKS,
} from '../data/storeBooks';
import {
  AppProgressState,
  ClassroomUploadNote,
  PurchasedBookRecord,
  StoreBookItem,
  SubjectDomain,
  SubjectId,
} from '../types';
import { CoinBalanceBox } from './SharedChrome';
import { CloudMediaBrowserCard, useCloudMedia } from './CloudMediaVault';
import {
  buildOrderedChapterList,
  resolveChapterBoxColors,
  useSectionAdminConfig,
} from '../utils/sectionAdminStore';

interface UtilityBaseProps {
  progress: AppProgressState;
  onBackHome: () => void;
}

export const BookmarkView: React.FC<
  UtilityBaseProps & {
    onOpenChapter: (subjectId: SubjectId, chapterId: string) => void;
    onRemoveBookmark: (id: string) => void;
  }
> = ({ progress, onBackHome, onOpenChapter, onRemoveBookmark }) => {
  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-14 space-y-5">
      <section className="rounded-3xl bg-gradient-to-r from-[#072833] to-[#051820] border border-cyan-500/35 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-black/30 hover:bg-black/45 border border-white/15 text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center shrink-0">
            <Bookmark className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Bookmark</h1>
            <p className="text-sm text-cyan-100/80">
              Saved Classroom Questions, Traps & Quick Formulas
            </p>
          </div>
        </div>
      </section>

      {progress.bookmarks.length === 0 ? (
        <div className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-8 text-center space-y-2">
          <p className="text-base font-semibold text-white">
            No Bookmarks Saved Yet
          </p>
          <p className="text-sm text-slate-400">
            Open Any Subject Chapter Or Question Drill And Tap Save To Build Your Revision Deck.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {progress.bookmarks.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#0B0F1A] border border-white/10 hover:border-cyan-400/40 p-4 flex items-center justify-between gap-4 transition-colors"
            >
              <button
                type="button"
                onClick={() => onOpenChapter(item.subjectId, item.chapterId)}
                className="flex-1 text-left cursor-pointer min-w-0"
              >
                <div className="text-xs font-medium text-cyan-300">
                  {item.subjectName} · {item.type === 'chapter' ? 'Saved Chapter' : 'Saved Question'}
                </div>
                <div className="text-base font-bold text-white mt-0.5 truncate">
                  {item.chapterName}
                </div>
                {item.questionPrompt && (
                  <p className="text-sm text-slate-300 mt-1 line-clamp-2">
                    {item.questionPrompt}
                  </p>
                )}
                {item.formulaHint && (
                  <p className="text-xs font-mono-tabular text-amber-300 mt-1">
                    Formula: {item.formulaHint}
                  </p>
                )}
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenChapter(item.subjectId, item.chapterId)}
                  aria-label={`Open ${item.chapterName}`}
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveBookmark(item.id)}
                  aria-label="Remove Bookmark"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
};

export const AnalysisView: React.FC<UtilityBaseProps> = ({
  progress,
  onBackHome,
}) => {
  const totalChapters = SUBJECT_SECTIONS.reduce(
    (sum, s) => sum + s.chapters.length,
    0
  );
  const completedCount = progress.completedChapterIds.length;
  const totalQuestionsAttempted = progress.history.reduce(
    (sum, h) => sum + h.totalQuestions,
    0
  );
  const totalCorrect = progress.history.reduce(
    (sum, h) => sum + h.correctCount,
    0
  );
  const overallAccuracy =
    totalQuestionsAttempted > 0
      ? Math.round((totalCorrect / totalQuestionsAttempted) * 100)
      : 0;
  const avgSecPerQuestion =
    totalQuestionsAttempted > 0
      ? Math.round(
          progress.history.reduce((sum, h) => sum + h.durationSeconds, 0) /
            totalQuestionsAttempted
        )
      : 0;

  const domainBreakdown = (
    [
      { domain: 'physics' as const, label: 'Physics', barColor: 'bg-blue-500' },
      { domain: 'chemistry' as const, label: 'Chemistry', barColor: 'bg-emerald-500' },
      { domain: 'mathematics' as const, label: 'Mathematics', barColor: 'bg-orange-500' },
    ]
  ).map((d) => {
    const domainChapters = SUBJECT_SECTIONS.filter(
      (s) => s.domain === d.domain
    ).flatMap((s) => s.chapters);
    const done = domainChapters.filter((c) =>
      progress.completedChapterIds.includes(c.id)
    ).length;
    const attempts = progress.history.filter((h) => h.domain === d.domain);
    const qTotal = attempts.reduce((acc, a) => acc + a.totalQuestions, 0);
    const qRight = attempts.reduce((acc, a) => acc + a.correctCount, 0);
    const accuracy = qTotal > 0 ? Math.round((qRight / qTotal) * 100) : 0;

    return {
      ...d,
      total: domainChapters.length,
      done,
      pct: Math.round((done / domainChapters.length) * 100),
      accuracy,
      attemptsCount: attempts.length,
    };
  });

  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-14 space-y-5">
      <section className="rounded-3xl bg-gradient-to-r from-[#072B1D] to-[#051A12] border border-emerald-500/35 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-black/30 hover:bg-black/45 border border-white/15 text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Analysis</h1>
            <p className="text-sm text-emerald-100/80">
              Speed, Accuracy, Question Breakdown & Subject Strengths
            </p>
          </div>
        </div>
      </section>

      {/* Summary Metrics */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Chapters Completed</div>
          <div className="text-2xl font-bold text-white font-mono-tabular mt-1">
            {completedCount}/{totalChapters}
          </div>
        </div>
        <div className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Overall Accuracy</div>
          <div className="text-2xl font-bold text-emerald-400 font-mono-tabular mt-1">
            {overallAccuracy}%
          </div>
        </div>
        <div className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Questions Solved</div>
          <div className="text-2xl font-bold text-white font-mono-tabular mt-1">
            {totalQuestionsAttempted}
          </div>
        </div>
        <div className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Average Pace</div>
          <div className="text-2xl font-bold text-amber-300 font-mono-tabular mt-1">
            {avgSecPerQuestion}s / Q
          </div>
        </div>
      </section>

      {/* Subject Breakdown */}
      <section className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4">
        <h2 className="text-lg font-bold text-white">
          Subject Completion & Accuracy
        </h2>
        <div className="space-y-4">
          {domainBreakdown.map((item) => (
            <div key={item.domain} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-white">{item.label}</span>
                <span className="font-mono-tabular text-slate-300">
                  {item.done}/{item.total} Chapters · Accuracy {item.accuracy}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/5 overflow-hidden">
                <div
                  className={`h-full rounded-full ${item.barColor} transition-all duration-300`}
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
};

export const HistoryView: React.FC<
  UtilityBaseProps & {
    onOpenChapter: (subjectId: SubjectId, chapterId: string) => void;
    onClearHistory: () => void;
  }
> = ({ progress, onBackHome, onOpenChapter, onClearHistory }) => {
  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-14 space-y-5">
      <section className="rounded-3xl bg-gradient-to-r from-[#340D1B] to-[#1D0710] border border-rose-500/35 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-black/30 hover:bg-black/45 border border-white/15 text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            {progress.history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-xs font-semibold text-rose-200 cursor-pointer"
              >
                Clear History
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">History</h1>
            <p className="text-sm text-rose-100/80">
              Solved Classroom Practice Sets, Timeline & Revisions
            </p>
          </div>
        </div>
      </section>

      {progress.history.length === 0 ? (
        <div className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-8 text-center space-y-2">
          <p className="text-base font-semibold text-white">
            No Completed Drills Yet
          </p>
          <p className="text-sm text-slate-400">
            Submit Any Chapter Practice Set To Record Your Score And Revision Timeline Here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {progress.history.map((record) => (
            <button
              key={record.id}
              type="button"
              onClick={() => onOpenChapter(record.subjectId, record.chapterId)}
              className="w-full rounded-2xl bg-[#0B0F1A] border border-white/10 hover:border-rose-400/40 p-4 flex items-center justify-between gap-4 text-left cursor-pointer transition-colors"
            >
              <div className="min-w-0">
                <div className="text-xs text-rose-300 font-medium">
                  {record.subjectName} ·{' '}
                  {new Date(record.completedAt).toLocaleDateString()}
                </div>
                <div className="text-base font-bold text-white mt-0.5 truncate">
                  {record.chapterName}
                </div>
              </div>
              <div className="text-right shrink-0 font-mono-tabular">
                <div className="text-sm font-bold text-emerald-400">
                  {record.correctCount}/{record.totalQuestions} ({record.accuracyPercent}%)
                </div>
                <div className="text-xs text-slate-400">
                  {record.durationSeconds}s
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </main>
  );
};

export const ClassroomUploadView: React.FC<
  UtilityBaseProps & {
    onAddNote: (note: ClassroomUploadNote) => void;
    onDeleteNote: (id: string) => void;
  }
> = ({ progress, onBackHome, onAddNote, onDeleteNote }) => {
  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState<SubjectDomain>('physics');
  const [noteText, setNoteText] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onerror = () => {};
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) return;
      const img = new Image();
      img.onerror = () => setImageDataUrl(undefined);
      img.onload = () => {
        try {
          const maxDim = 960;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setImageDataUrl(src.length <= 450_000 ? src : undefined);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setImageDataUrl(canvas.toDataURL('image/jpeg', 0.72));
        } catch {
          setImageDataUrl(src.length <= 450_000 ? src : undefined);
        }
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const toTitleCase = (text: string) =>
    text
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !noteText.trim() && !imageDataUrl) return;

    onAddNote({
      id: `note-${Date.now()}`,
      title: toTitleCase(title || 'Classroom Revision Note'),
      subjectDomain: domain,
      noteText: noteText.trim(),
      imageDataUrl,
      createdAt: new Date().toISOString(),
    });

    setTitle('');
    setNoteText('');
    setImageDataUrl(undefined);
  };

  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-14 space-y-5">
      <section className="rounded-3xl bg-gradient-to-r from-[#101C34] to-[#0A1222] border border-indigo-400/35 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-black/30 hover:bg-black/45 border border-white/15 text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-500/25 border border-indigo-400/40 text-amber-300 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Bhartea Classroom Space</h1>
            <p className="text-sm text-indigo-100/80">
              Classroom Upload Space · Add Quick Notes, Formulas Or Board Images
            </p>
          </div>
        </div>
      </section>

      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Chapter Or Topic Title..."
            aria-label="Note Title"
            className="sm:col-span-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#060912] border border-white/10 focus:border-amber-400/60 focus:outline-none text-sm text-white placeholder:text-slate-500"
          />
          <select
            value={domain}
            onChange={(e) => setDomain(e.target.value as SubjectDomain)}
            aria-label="Subject Domain"
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#060912] border border-white/10 focus:border-amber-400/60 focus:outline-none text-sm text-white"
          >
            <option value="physics">Physics</option>
            <option value="chemistry">Chemistry</option>
            <option value="mathematics">Mathematics</option>
          </select>
        </div>

        <textarea
          rows={3}
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder="Write Key Formula, Trick Or Classroom Summary..."
          aria-label="Classroom Note Text"
          className="w-full px-4 py-3 rounded-xl bg-[#060912] border border-white/10 focus:border-amber-400/60 focus:outline-none text-sm text-white placeholder:text-slate-500"
        />

        {imageDataUrl && (
          <div className="relative rounded-xl overflow-hidden border border-white/10 max-w-xs">
            <img
              src={imageDataUrl}
              alt="Uploaded Classroom Preview"
              loading="lazy"
              decoding="async"
              className="w-full h-40 object-cover"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="min-h-[44px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer transition-colors">
            <ImagePlus className="w-4 h-4 text-amber-300" />
            <span>Attach Image</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImagePick}
              className="hidden"
            />
          </label>

          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#FBBF24] hover:bg-amber-300 text-slate-950 font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Save To Classroom Space</span>
          </button>
        </div>
      </form>

      <section className="space-y-3">
        {progress.classroomNotes.length === 0 ? (
          <div className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-8 text-center space-y-2">
            <p className="text-base font-semibold text-white">
              Classroom Space Is Empty
            </p>
            <p className="text-sm text-slate-400">
              Add Formula Sheets Or Snapshot Photos Above To Keep Them Handy.
            </p>
          </div>
        ) : (
          progress.classroomNotes.map((note) => (
            <div
              key={note.id}
              className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-2 min-w-0 flex-1">
                <div className="text-xs font-medium text-indigo-300 capitalize">
                  {note.subjectDomain} · {new Date(note.createdAt).toLocaleDateString()}
                </div>
                <h2 className="text-base font-bold text-white">{note.title}</h2>
                {note.noteText && (
                  <p className="text-sm text-slate-300 whitespace-pre-wrap">
                    {note.noteText}
                  </p>
                )}
                {note.imageDataUrl && (
                  <img
                    src={note.imageDataUrl}
                    alt={note.title}
                    loading="lazy"
                    decoding="async"
                    className="rounded-xl border border-white/10 max-h-60 object-contain mt-2"
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => onDeleteNote(note.id)}
                aria-label={`Delete ${note.title}`}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 flex items-center justify-center cursor-pointer self-start shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </section>

      <CloudMediaBrowserCard
        title="Offline PDFs &amp; Cloud Notes Vault"
        allowLocalUpload
      />
    </main>
  );
};

// ============================================================================
// SubjectChaptersView
// ============================================================================

interface SubjectChaptersViewProps {
  subjectId: SubjectId;
  isPyq?: boolean;
  minimal?: boolean;
  onOpenChapter: (subjectId: SubjectId, chapterId: string) => void;
}

const DOMAIN_THEME: Record<
  SubjectDomain,
  {
    indexBadge: string;
    hoverBorder: string;
  }
> = {
  physics: {
    indexBadge: 'bg-blue-500/15 text-blue-300 border-blue-400/40',
    hoverBorder: 'hover:border-blue-400/60',
  },
  chemistry: {
    indexBadge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
    hoverBorder: 'hover:border-emerald-400/60',
  },
  mathematics: {
    indexBadge: 'bg-orange-500/15 text-orange-300 border-orange-400/40',
    hoverBorder: 'hover:border-orange-400/60',
  },
};

export const SubjectChaptersView: React.FC<SubjectChaptersViewProps> = memo(
  ({ subjectId, isPyq = false, minimal = false, onOpenChapter }) => {
    const subject = getSubjectById(subjectId);
    const theme = DOMAIN_THEME[subject.domain];
    const { cachedItems, downloadTasks } = useCloudMedia();
    const subjectAdmin = useSectionAdminConfig(
      isPyq ? 'pyq-subject' : 'subject'
    );

    const visibleBuiltInChapters = useMemo(() => {
      const hidden = new Set(subjectAdmin.subjectHiddenChapterIds);
      return subject.chapters.filter((ch) => !hidden.has(ch.id));
    }, [subject.chapters, subjectAdmin.subjectHiddenChapterIds]);

    const extraChapters = useMemo(
      () =>
        subjectAdmin.subjectExtraChapters.filter(
          (ch) =>
            ch.enabled && (ch.subjectId === 'all' || ch.subjectId === subjectId)
        ),
      [subjectAdmin.subjectExtraChapters, subjectId]
    );

    const orderedEntries = useMemo(
      () =>
        buildOrderedChapterList(
          subjectAdmin.subjectChapterOrder[subjectId],
          visibleBuiltInChapters,
          extraChapters
        ),
      [
        subjectAdmin.subjectChapterOrder,
        subjectId,
        visibleBuiltInChapters,
        extraChapters,
      ]
    );

    const totalChapterCount = orderedEntries.length;

    const chapterCachedCounts = useMemo(() => {
      const counts = new Map<string, number>();
      for (const item of cachedItems) {
        if (item.chapterId) {
          counts.set(item.chapterId, (counts.get(item.chapterId) ?? 0) + 1);
        }
      }
      return counts;
    }, [cachedItems]);

    const chapterActiveDownloads = useMemo(() => {
      const active = new Set<string>();
      for (const task of downloadTasks) {
        if (
          task.item.chapterId &&
          (task.status === 'downloading' || task.status === 'queued')
        ) {
          active.add(task.item.chapterId);
        }
      }
      return active;
    }, [downloadTasks]);

    const openExternalChapterLink = (rawUrl: string) => {
      const trimmed = rawUrl.trim();
      if (!/^https?:\/\//i.test(trimmed) || typeof window === 'undefined') return;
      const a = document.createElement('a');
      a.href = trimmed;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    };

    return (
      <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-14 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-400 font-mono-tabular">
            {totalChapterCount} Chapters{isPyq ? ' · PYQ Bank' : ''}
          </span>
          {!minimal && subjectAdmin.subjectShowOfflineBadge && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Offline Ready</span>
            </span>
          )}
        </div>

        <section aria-label={`${subject.name} Chapters List`} className="space-y-3">
          {orderedEntries.map((entry, idx) => {
            if (entry.kind === 'built-in') {
              const chapter = entry.chapter;
              const orderLabel = String(idx + 1).padStart(2, '0');
              const displayName =
                subjectAdmin.subjectRenamedChapters[chapter.id] || chapter.name;
              const extraCached = chapterCachedCounts.get(chapter.id) ?? 0;
              const isDownloading = chapterActiveDownloads.has(chapter.id);
              const colors = resolveChapterBoxColors(
                subjectAdmin,
                subjectId,
                chapter.id
              );

              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => onOpenChapter(subject.id, chapter.id)}
                  style={
                    colors.outerColor || colors.innerColor
                      ? {
                          ...(colors.innerColor
                            ? { backgroundColor: colors.innerColor }
                            : {}),
                          ...(colors.outerColor
                            ? {
                                borderColor: colors.outerColor,
                                borderWidth: '2px',
                                boxShadow: `0 0 0 1px ${colors.outerColor}40`,
                              }
                            : {}),
                        }
                      : undefined
                  }
                  className={`cv-auto-card w-full rounded-2xl bg-[#0B0F1A] border border-white/10 ${
                    colors.outerColor ? '' : theme.hoverBorder
                  } px-4 sm:px-5 py-4 flex items-center gap-3.5 sm:gap-4 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400`}
                >
                  {subjectAdmin.subjectShowChapterNumbers && (
                    <span
                      style={
                        colors.outerColor
                          ? {
                              borderColor: colors.outerColor,
                              color: colors.textColor || colors.outerColor,
                              backgroundColor: colors.innerColor
                                ? 'rgba(255,255,255,0.06)'
                                : undefined,
                            }
                          : undefined
                      }
                      className={`w-10 h-10 rounded-xl border ${theme.indexBadge} font-mono-tabular text-sm font-bold flex items-center justify-center shrink-0`}
                    >
                      {orderLabel}
                    </span>
                  )}
                  <span
                    style={
                      colors.textColor ? { color: colors.textColor } : undefined
                    }
                    className="text-base sm:text-lg font-bold text-white leading-snug flex-1 min-w-0"
                  >
                    {displayName}
                  </span>
                  {!minimal && subjectAdmin.subjectShowOfflineBadge && (
                    <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300/90">
                      {isDownloading ? (
                        <span className="text-cyan-300">Downloading...</span>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">
                            {extraCached > 0
                              ? `${extraCached} PDF${extraCached > 1 ? 's' : ''} Saved`
                              : 'Offline'}
                          </span>
                        </>
                      )}
                    </span>
                  )}
                </button>
              );
            }

            const extra = entry.extra;
            const hasLink = /^https?:\/\//i.test(extra.linkUrl.trim());
            const badgeText =
              extra.orderLabel.trim() || String(idx + 1).padStart(2, '0');
            const colors = resolveChapterBoxColors(
              subjectAdmin,
              subjectId,
              extra.id,
              {
                outerColor: extra.outerColor,
                innerColor: extra.innerColor,
                textColor: extra.textColor,
              }
            );

            return (
              <button
                key={extra.id}
                type="button"
                onClick={() => {
                  if (hasLink) {
                    openExternalChapterLink(extra.linkUrl);
                  } else if (subject.chapters[0]) {
                    onOpenChapter(subject.id, subject.chapters[0].id);
                  }
                }}
                style={
                  colors.outerColor || colors.innerColor
                    ? {
                        ...(colors.innerColor
                          ? { backgroundColor: colors.innerColor }
                          : {}),
                        ...(colors.outerColor
                          ? {
                              borderColor: colors.outerColor,
                              borderWidth: '2px',
                              boxShadow: `0 0 0 1px ${colors.outerColor}40`,
                            }
                          : {}),
                      }
                    : undefined
                }
                className={`cv-auto-card w-full rounded-2xl bg-[#0B0F1A] border border-amber-400/35 ${
                  colors.outerColor ? '' : theme.hoverBorder
                } px-4 sm:px-5 py-4 flex items-center gap-3.5 sm:gap-4 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400`}
              >
                {subjectAdmin.subjectShowChapterNumbers && (
                  <span
                    style={
                      colors.outerColor
                        ? {
                            borderColor: colors.outerColor,
                            color: colors.textColor || colors.outerColor,
                            backgroundColor: colors.innerColor
                              ? 'rgba(255,255,255,0.06)'
                              : undefined,
                          }
                        : undefined
                    }
                    className={`w-10 h-10 rounded-xl border ${theme.indexBadge} font-mono-tabular text-sm font-bold flex items-center justify-center shrink-0`}
                  >
                    {badgeText}
                  </span>
                )}
                <span
                  style={
                    colors.textColor ? { color: colors.textColor } : undefined
                  }
                  className="text-base sm:text-lg font-bold text-white leading-snug flex-1 min-w-0"
                >
                  {extra.name}
                </span>
                <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                  {hasLink ? 'PDF / Link' : 'Custom'}
                </span>
              </button>
            );
          })}
        </section>
      </main>
    );
  }
);

SubjectChaptersView.displayName = 'SubjectChaptersView';

// ============================================================================
// LibraryView
// ============================================================================

interface LibraryViewProps {
  progress: AppProgressState;
  onOpenReadLearn: (bookId: string) => void;
  onGoToStore: () => void;
}

interface LibraryBookEntry {
  bookId: string;
  title: string;
  thumb?: string;
}

type LibrarySectionId = 'bought';

export const LibraryView: React.FC<LibraryViewProps> = ({
  progress,
  onOpenReadLearn,
  onGoToStore,
}) => {
  const [activeSection, setActiveSection] =
    useState<LibrarySectionId>('bought');

  const allStoreBooks = [
    ...progress.customStoreBooks,
    ...DEFAULT_STORE_BOOKS,
    ...LEGACY_LIBRARY_BOOKS,
  ];
  const storeBookMap = new Map<string, StoreBookItem>(
    allStoreBooks.map((b) => [b.id, b])
  );

  const boughtEntries: LibraryBookEntry[] = progress.unlockedBookIds
    .map((bookId): LibraryBookEntry | null => {
      const storeBook = storeBookMap.get(bookId);
      const meta: PurchasedBookRecord | undefined =
        progress.purchasedBooksMeta[bookId];

      if (storeBook) {
        return {
          bookId: storeBook.id,
          title: storeBook.title || meta?.title || 'Bhartea Book',
          thumb: getBookSlides(storeBook)[0] || meta?.coverImage,
        };
      }

      if (meta) {
        return {
          bookId: meta.bookId,
          title: meta.title,
          thumb: meta.coverImage,
        };
      }

      return null;
    })
    .filter((entry): entry is LibraryBookEntry => entry !== null);

  return (
    <div className="min-h-screen w-full pt-16 sm:pt-20 pb-16">
      <main className="w-full max-w-4xl mx-auto px-3 sm:px-6 pt-3 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-0.5">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveSection('bought')}
              className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                activeSection === 'bought'
                  ? 'bg-amber-400/20 border border-amber-400/70 text-amber-200'
                  : 'bg-[#0D101B] border border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              Bought Books ({boughtEntries.length})
            </button>
          </div>
        </div>

        {boughtEntries.length === 0 ? (
          <section className="w-full rounded-2xl bg-[#0D101B] border border-amber-500/30 p-8 text-center space-y-4">
            <Library
              className="w-12 h-12 text-amber-400/80 mx-auto"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <h2 className="text-base sm:text-lg font-extrabold text-white">
                No Books Bought Yet
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
                Buy books from the Bhartea Book Store to see them in your
                library.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToStore}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>Browse Book Store</span>
            </button>
          </section>
        ) : (
          <section
            aria-label="Bought Books List"
            className="w-full space-y-3"
          >
            {boughtEntries.map((entry) => (
              <div
                key={entry.bookId}
                className="w-full rounded-2xl bg-[#0D101B] border border-amber-500/35 p-3 sm:p-4 flex items-center justify-between gap-3 shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-24 sm:w-28 aspect-video rounded-xl overflow-hidden bg-[#070A12] border border-white/10 shrink-0">
                    {entry.thumb ? (
                      <img
                        src={entry.thumb}
                        alt={entry.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-amber-400">
                        <BookOpen className="w-5 h-5" />
                      </div>
                    )}
                  </div>

                  <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug line-clamp-2 min-w-0">
                    {entry.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenReadLearn(entry.bookId)}
                  className="relative overflow-hidden min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600/75 via-green-500/75 to-emerald-600/75 border border-emerald-400/50 text-emerald-50 font-extrabold text-xs sm:text-sm tracking-wide whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_12px_rgba(34,197,94,0.28)] hover:scale-[1.03] active:scale-95 transition-transform duration-150"
                >
                  <span className="relative z-10">READ &amp; LEARN</span>
                </button>
              </div>
            ))}

            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={onGoToStore}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#2A1708] via-[#3A200B] to-[#2A1708] hover:from-[#381E0A] hover:to-[#381E0A] border border-amber-400/50 text-amber-200 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.35)] active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Plus
                  className="w-4 h-4 text-amber-300 stroke-[2.5] shrink-0"
                  aria-hidden="true"
                />
                <span>Add More Book</span>
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

// ============================================================================
// BookDetailView
// ============================================================================

interface BookDetailViewProps {
  bookId: string;
  progress: AppProgressState;
  onSubScreenChange?: (subId: string | null) => void;
  onUnlockBook: (book: StoreBookItem) => void;
  onResellBook: (bookId: string, fallbackPrice: number) => void;
  onOpenReadLearn?: (bookId: string) => void;
  onOpenCoinGame: () => void;
  onBackToStore: () => void;
}

export const BookDetailView: React.FC<BookDetailViewProps> = ({
  bookId,
  progress,
  onSubScreenChange,
  onUnlockBook,
  onResellBook,
  onOpenReadLearn,
  onOpenCoinGame,
  onBackToStore,
}) => {
  const book = useMemo(() => {
    const allBooks = [
      ...progress.customStoreBooks,
      ...DEFAULT_STORE_BOOKS,
      ...LEGACY_LIBRARY_BOOKS,
    ];
    return allBooks.find((b) => b.id === bookId) || allBooks[0];
  }, [bookId, progress.customStoreBooks]);

  const slides = getBookSlides(book);
  const isOwned = progress.unlockedBookIds.includes(book.id);

  const boughtPrice =
    progress.purchasedBooksMeta[book.id]?.pricePaid ?? book.priceRupees;
  const resellRefund = Math.round(boughtPrice * 0.5);

  const sliderRef = useRef<HTMLDivElement>(null);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartScrollRef = useRef<number>(0);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [resellModalOpen, setResellModalOpen] = useState(false);

  useEffect(() => {
    onSubScreenChange?.(resellModalOpen ? 'book-resell-modal' : null);
  }, [onSubScreenChange, resellModalOpen]);

  const canAfford = progress.coins >= book.priceRupees;
  const missingCoins = Math.max(0, book.priceRupees - progress.coins);

  const handleScrollSync = () => {
    const el = sliderRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    const bounded = Math.max(0, Math.min(slides.length - 1, idx));
    if (bounded !== activeSlideIndex) {
      setActiveSlideIndex(bounded);
    }
  };

  const scrollToSlide = (targetIdx: number) => {
    const el = sliderRef.current;
    if (!el) return;
    const bounded = Math.max(0, Math.min(slides.length - 1, targetIdx));
    el.scrollTo({
      left: bounded * el.clientWidth,
      behavior: 'smooth',
    });
    setActiveSlideIndex(bounded);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!sliderRef.current) return;
    dragStartXRef.current = e.clientX;
    dragStartScrollRef.current = sliderRef.current.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null || !sliderRef.current) return;
    const deltaX = e.clientX - dragStartXRef.current;
    sliderRef.current.scrollLeft = dragStartScrollRef.current - deltaX;
  };

  const handleMouseUpOrLeave = () => {
    if (dragStartXRef.current === null || !sliderRef.current) return;
    dragStartXRef.current = null;
    const el = sliderRef.current;
    if (el.clientWidth > 0) {
      const nearest = Math.round(el.scrollLeft / el.clientWidth);
      scrollToSlide(nearest);
    }
  };

  const handlePurchase = () => {
    if (isOwned || !canAfford) return;
    onUnlockBook(book);
    setStatusMessage('Book Unlocked Successfully! Full Notes Visible Below.');
  };

  const handleFinalResell = () => {
    if (!isOwned) return;
    onResellBook(book.id, book.priceRupees);
    setResellModalOpen(false);
    setStatusMessage(
      `Resold! +${resellRefund} Coins (50% of ₹${boughtPrice}) added to your wallet.`
    );
  };

  return (
    <div className="min-h-screen w-full pt-16 sm:pt-20 pb-28">
      <main className="w-full max-w-4xl mx-auto px-3 sm:px-6 pt-3 space-y-5">
        {statusMessage && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/50 px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-emerald-300">
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              aria-label="Dismiss notice"
              className="text-emerald-200 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <section aria-label="Book Photo Gallery" className="w-full space-y-2.5">
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-[#0A0E1B] border border-amber-500/35 shadow-[0_12px_36px_rgba(0,0,0,0.5)]">
            <div
              ref={sliderRef}
              onScroll={handleScrollSync}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUpOrLeave}
              onMouseLeave={handleMouseUpOrLeave}
              className="w-full h-full flex overflow-x-auto snap-x snap-mandatory no-scrollbar touch-pan-x cursor-grab active:cursor-grabbing select-none"
            >
              {slides.map((src, idx) => (
                <div
                  key={`${book.id}-slide-${idx}`}
                  className="w-full h-full shrink-0 snap-center relative bg-[#080B14]"
                >
                  {!failedSlides[idx] ? (
                    <img
                      src={src}
                      alt={`${book.title} preview ${idx + 1}`}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      draggable={false}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedSlides((prev) => ({ ...prev, [idx]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className={`w-full h-full bg-gradient-to-br ${book.coverGradient} flex flex-col items-center justify-center p-6 text-center`}
                    >
                      <BookOpen className="w-10 h-10 text-amber-300 mb-2" />
                      <p className="text-base font-bold text-white">
                        {book.title}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => scrollToSlide(activeSlideIndex - 1)}
                  disabled={activeSlideIndex === 0}
                  aria-label="Previous image"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 disabled:opacity-25 text-white border border-white/15 flex items-center justify-center cursor-pointer disabled:cursor-default transition-all"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSlide(activeSlideIndex + 1)}
                  disabled={activeSlideIndex === slides.length - 1}
                  aria-label="Next image"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 disabled:opacity-25 text-white border border-white/15 flex items-center justify-center cursor-pointer disabled:cursor-default transition-all"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {slides.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-0.5">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  aria-label={`Show image ${idx + 1}`}
                  className="py-1 px-0.5 cursor-pointer"
                >
                  <span
                    className={`block h-[2px] rounded-[1px] transition-all duration-300 ${
                      idx === activeSlideIndex
                        ? 'w-6 bg-amber-400'
                        : 'w-2 bg-white/25 hover:bg-white/45'
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        <section
          aria-label="Book Title and Description"
          className="w-full rounded-2xl bg-[#0D101B] border border-amber-500/30 p-4 sm:p-6 space-y-3"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-amber-300/90">
            <span>{book.category}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="text-slate-400">{book.author}</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-white leading-snug text-balance">
            {book.title}
          </h1>

          <div className="border-t border-white/10 pt-3 space-y-3">
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {book.summary}
            </p>

            {(() => {
              const displayTopics =
                book.topicHeadings && book.topicHeadings.length > 0
                  ? book.topicHeadings
                  : book.storySections?.map((s) => s.heading) || [];
              if (displayTopics.length === 0) return null;
              const pageLabel =
                book.pageCount || book.storySections?.length || displayTopics.length;
              return (
                <div className="border-t border-white/10 pt-3 space-y-2">
                  <div className="text-xs font-bold text-amber-300 tracking-wide">
                    Topics Inside This Book &amp; PDF ({pageLabel} Detailed Pages)
                  </div>
                  <ul className="space-y-1.5">
                    {displayTopics.map((heading, idx) => (
                      <li
                        key={`${book.id}-topic-${idx}`}
                        className="text-xs sm:text-sm text-slate-200 flex items-start gap-2"
                      >
                        <span className="text-amber-400 font-bold shrink-0">
                          •
                        </span>
                        <span>{heading}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}

            {isOwned && (
              <div className="border-t border-white/10 pt-3 space-y-2.5">
                <div className="text-xs font-bold text-emerald-300 tracking-wide">
                  Inside Book Notes
                </div>
                <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-line">
                  {book.contentPreview}
                </p>
                {onOpenReadLearn && (
                  <button
                    type="button"
                    onClick={() => onOpenReadLearn(book.id)}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 via-green-500 to-emerald-600 hover:brightness-110 border border-emerald-300/60 text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-[0_6px_18px_rgba(16,185,129,0.3)] cursor-pointer transition-all"
                  >
                    <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Open Full Book &amp; Download PDF</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        <section
          aria-label="Unlock Methods"
          className="w-full rounded-2xl bg-[#110C09] border border-amber-500/35 p-4 sm:p-6 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm sm:text-base font-bold text-white">
              {isOwned ? 'Book Ownership & Resell' : 'Unlock Methods'}
            </h2>
            <span className="text-sm sm:text-base font-extrabold text-emerald-400 font-mono-tabular">
              {isOwned
                ? `Bought: ₹${boughtPrice}`
                : `Price: ₹${book.priceRupees}`}
            </span>
          </div>

          {isOwned ? (
            <div className="border-t border-white/10 pt-3 space-y-2.5 text-xs sm:text-sm text-slate-300">
              <div className="inline-flex items-center gap-2 text-emerald-300 font-bold">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Unlocked In Your Library</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Want to sell this book back? Tap{' '}
                <strong className="text-rose-300">RESELL BOOK</strong> in the
                bottom bar to receive 50% ({resellRefund} Coins) back into your
                wallet.
              </p>
            </div>
          ) : (
            <div className="border-t border-white/10 pt-3.5 space-y-3 text-xs sm:text-sm text-slate-300">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-lg bg-amber-400/15 border border-amber-400/35 text-amber-300 font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  <div className="font-semibold text-white">
                    Instant Buy via Bottom Bar (₹{book.priceRupees})
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Tap the Buy Book button in the bottom bar below to unlock
                    full notes immediately using your balance.
                  </p>
                </div>
              </div>

              <div className="border-t border-white/5 pt-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-emerald-400/15 border border-emerald-400/35 text-emerald-300 font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <div className="font-semibold text-white">
                      Earn Free Coins in 1019 Game &amp; Drills
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                      Play the 5-number average spin game or solve chapter
                      practice drills to earn coins free.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenCoinGame}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-amber-300 inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Play 1019</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      {resellModalOpen && (
        <div
          className="fixed inset-x-0 top-14 sm:top-16 bottom-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Final Resell"
        >
          <div
            className="fixed inset-x-0 top-14 sm:top-16 bottom-0 bg-black/45"
            onClick={() => setResellModalOpen(false)}
          />

          <div className="relative z-10 w-full max-w-md max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-2xl bg-gradient-to-b from-[#1A2544] to-[#131C34] border-2 border-amber-400/75 p-5 space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Confirm Resell Book
                </h2>
                <p className="text-xs text-slate-400 truncate mt-0.5">
                  {book.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResellModalOpen(false)}
                aria-label="Close confirmation"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs sm:text-sm text-slate-300">
              <div className="flex items-center justify-between py-1">
                <span>Original Purchase Price</span>
                <span className="font-bold font-mono-tabular text-white">
                  ₹{boughtPrice}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-white/10">
                <span>50% Wallet Refund</span>
                <span className="font-extrabold font-mono-tabular text-emerald-400 inline-flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" aria-hidden="true" />+
                  {resellRefund} Coins
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Do you want to complete the final resell? 50% ({resellRefund}{' '}
              Coins) will be added to your wallet immediately.
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setResellModalOpen(false)}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-bold text-xs sm:text-sm cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleFinalResell}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm cursor-pointer transition-colors"
              >
                Final Resell (+{resellRefund})
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="fixed bottom-[var(--vv-bottom,0px)] left-[var(--vv-left,0px)] w-full origin-bottom-left [transform:scale(var(--vv-inv-scale,1))] z-40 touch-none select-none [&_button]:touch-manipulation bg-[#0B1224] border-t border-white/15 px-3 sm:px-6 py-2.5">
        <div className="relative w-full max-w-2xl mx-auto h-11 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToStore}
            aria-label="Back To Store"
            className="w-11 sm:w-12 h-11 rounded-xl bg-[#111827] hover:bg-[#1E293B] border border-white/15 text-slate-200 flex items-center justify-center cursor-pointer transition-colors shrink-0 z-10"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          {isOwned ? (
            <button
              type="button"
              onClick={() => setResellModalOpen(true)}
              className="absolute left-1/2 -translate-x-1/2 h-11 px-5 sm:px-9 rounded-2xl bg-gradient-to-r from-[#E11D48] via-[#F43F5E] to-[#BE123C] hover:brightness-110 border border-rose-200/60 shadow-[0_0_22px_rgba(244,63,94,0.38)] text-white font-extrabold text-xs sm:text-sm tracking-wide uppercase inline-flex items-center justify-center gap-2 cursor-pointer transition-opacity whitespace-nowrap z-10 active:scale-95"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>RESELL BOOK</span>
            </button>
          ) : canAfford ? (
            <button
              type="button"
              onClick={handlePurchase}
              className="absolute left-1/2 -translate-x-1/2 h-11 px-6 sm:px-10 rounded-2xl bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B] hover:brightness-105 border border-yellow-200/75 shadow-[0_0_24px_rgba(251,191,36,0.42)] text-slate-950 font-extrabold text-xs sm:text-sm tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer transition-opacity whitespace-nowrap z-10 active:scale-95"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Buy Book · ₹{book.priceRupees}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCoinGame}
              className="absolute left-1/2 -translate-x-1/2 h-11 px-5 sm:px-8 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-200 font-extrabold text-xs sm:text-sm tracking-wide inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap z-10"
            >
              <span>Need ₹{missingCoins} More · Earn</span>
            </button>
          )}

          <CoinBalanceBox
            coins={progress.coins}
            size="standard"
            className="ml-auto z-10 origin-right"
          />
        </div>
      </footer>
    </div>
  );
};

