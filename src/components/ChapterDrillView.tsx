import {
  ArrowRight,
  Bookmark,
  Brain,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileQuestion,
  FileText,
  Image as ImageIcon,
  ImagePlus,
  Info,
  Lightbulb,
  Link2,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Video,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { getSubjectById } from '../data/curriculum';
import { getClassroomRevisionAndPracticeDeck } from '../data/pyqChapterQuestions';
import {
  AppProgressState,
  ChapterItem,
  ChapterLectureItem,
  ChapterTabId,
  LectureResourceContent,
  PracticeAttemptRecord,
  PracticeQuestion,
  SubjectId,
} from '../types';
import { lazyWithRetry } from '../utils/network';
import {
  getRenamedChapterName,
  useSectionAdminConfig,
} from '../utils/sectionAdminStore';

export type { ChapterTabId };

const AskRevisionModal = lazyWithRetry(() =>
  import('./AskRevisionModal').then((m) => ({ default: m.AskRevisionModal }))
);
const StudyResourceView = lazyWithRetry(() =>
  import('./StudyResourceView').then((m) => ({
    default: m.StudyResourceView,
  }))
);
const TextbookReaderView = lazyWithRetry(() =>
  import('./TextbookReaderView').then((m) => ({
    default: m.TextbookReaderView,
  }))
);

interface ChapterDrillViewProps {
  subjectId: SubjectId;
  chapterId: string;
  initialTab?: ChapterTabId;
  progress: AppProgressState;
  openedClassroomLectureId: string | null;
  onChangeOpenedClassroomLectureId: (id: string | null) => void;
  onActiveTabChange?: (tab: ChapterTabId) => void;
  onModalScreenIdChange?: (screenId: string | null) => void;
  onToggleBookmarkQuestion: (
    subjectId: SubjectId,
    chapter: ChapterItem,
    question: PracticeQuestion
  ) => void;
  onRecordAttempt: (record: PracticeAttemptRecord) => void;
  onUpdateLectures: (scopeKey: string, lectures: ChapterLectureItem[]) => void;
  onSaveLectureResource: (
    resourceKey: string,
    content: LectureResourceContent
  ) => void;
}

export const CHAPTER_TABS: { id: ChapterTabId; label: string }[] = [
  { id: 'all', label: 'ALL' },
  { id: 'video-lecture', label: 'VIDEO LECTURE' },
  { id: 'text-book', label: 'TEXT BOOK' },
  { id: 'text-book-summary', label: 'TEXT BOOK SUMMARY' },
  { id: 'ask-revision', label: 'ASK REVISION' },
  { id: 'question-practice', label: 'QUESTION PRACTICE' },
];

type ToolId =
  | 'study-bhartea'
  | 'revision'
  | 'illustrations'
  | 'solved-example'
  | 'practice-question'
  | 'short-notes'
  | 'mind-map'
  | 'video-lecture';

interface IconToolDef {
  id: ToolId;
  label: string;
  guideClass: string;
  tileClass: string;
  iconColor: string;
  fullSpan?: boolean;
  Icon: React.FC<{ className?: string }>;
}

const ICON_TOOLS: IconToolDef[] = [
  {
    id: 'study-bhartea',
    label: 'STUDY BHARTEA',
    guideClass: 'bg-[#092338] border-[#1E4D7B] text-white',
    tileClass: 'bg-[#071828] border-[#1B4A78] hover:border-cyan-400',
    iconColor: 'text-sky-400',
    Icon: BookOpen,
  },
  {
    id: 'revision',
    label: 'फटाफट REVISION',
    guideClass: 'bg-[#261907] border-[#6B4711] text-white',
    tileClass: 'bg-[#1D1206] border-[#664412] hover:border-amber-400',
    iconColor: 'text-amber-400',
    Icon: Zap,
  },
  {
    id: 'illustrations',
    label: 'CLASS ILLUSTRATIONS',
    guideClass: 'bg-[#221036] border-[#5E2894] text-white',
    tileClass: 'bg-[#170B26] border-[#59268E] hover:border-fuchsia-400',
    iconColor: 'text-fuchsia-400',
    Icon: ImageIcon,
  },
  {
    id: 'solved-example',
    label: 'SOLVED EXAMPLE',
    guideClass: 'bg-[#08291D] border-[#136947] text-white',
    tileClass: 'bg-[#061D14] border-[#146B49] hover:border-emerald-400',
    iconColor: 'text-emerald-400',
    Icon: Lightbulb,
  },
  {
    id: 'practice-question',
    label: 'PRACTICE QUESTION',
    guideClass: 'bg-[#2D0C19] border-[#6E1B3A] text-white',
    tileClass: 'bg-[#200811] border-[#6B1A39] hover:border-rose-400',
    iconColor: 'text-rose-400',
    Icon: FileQuestion,
  },
  {
    id: 'short-notes',
    label: 'SHORT NOTES',
    guideClass: 'bg-[#291408] border-[#753915] text-white',
    tileClass: 'bg-[#1E0E06] border-[#703714] hover:border-orange-400',
    iconColor: 'text-orange-400',
    Icon: FileText,
  },
  {
    id: 'mind-map',
    label: 'MIND MAP',
    guideClass: 'bg-[#13163B] border-[#343D8C] text-white col-span-2',
    tileClass: 'bg-[#0E102C] border-[#333C8A] hover:border-indigo-400',
    iconColor: 'text-indigo-400',
    fullSpan: true,
    Icon: Brain,
  },
];

const DEFAULT_ALL_LECTURES: ChapterLectureItem[] = [
  { id: 'lec-1', title: 'LECTURE - 01' },
  { id: 'lec-2', title: 'LECTURE - 02' },
];

const PART_DECK_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function getDefaultChapterParts(
  chapter: ChapterItem
): ChapterLectureItem[] {
  const fallbackTopics = [
    `${chapter.name} Fundamentals`,
    'Standard Relations & Laws',
    'Numerical & Error Analysis',
  ];
  return [0, 1, 2].map((idx) => ({
    id: `${chapter.id}-part-${String(idx + 1).padStart(2, '0')}`,
    title: chapter.keyTopics[idx] || fallbackTopics[idx],
  }));
}

function RadiatingRedDot({ animated = true }: { animated?: boolean }) {
  return (
    <span
      className="relative inline-flex items-center justify-center w-5 h-5 shrink-0"
      aria-hidden="true"
    >
      {animated && (
        <>
          <span className="animate-red-radiate absolute inset-0 rounded-full bg-rose-500/40 blur-[1px]" />
          <span className="animate-red-radiate-delay absolute inset-0 rounded-full border border-rose-400/55" />
        </>
      )}
      <span className="relative w-4 h-4 rounded-full bg-[#1C070C]/90 border border-rose-500/40 flex items-center justify-center shadow-[0_0_8px_rgba(244,63,94,0.22)]">
        <span
          className={`w-2 h-2 rounded-full bg-[radial-gradient(circle_at_30%_30%,#ffe4e6,#f43f5e_58%,#9f1239)] ring-1 ring-white/25 shadow-[0_0_8px_rgba(244,63,94,0.9)] ${
            animated ? 'animate-dot-halo' : ''
          }`}
        />
      </span>
    </span>
  );
}

function RadiatingGreenDot({ animated = true }: { animated?: boolean }) {
  return (
    <span
      className="relative inline-flex items-center justify-center w-5 h-5 shrink-0"
      aria-hidden="true"
    >
      {animated && (
        <>
          <span className="animate-red-radiate absolute inset-0 rounded-full bg-emerald-400/40 blur-[1px]" />
          <span className="animate-red-radiate-delay absolute inset-0 rounded-full border border-emerald-400/55" />
        </>
      )}
      <span className="relative w-4 h-4 rounded-full bg-[#051B14]/90 border border-emerald-500/40 flex items-center justify-center shadow-[0_0_8px_rgba(52,211,153,0.22)]">
        <span
          className={`w-2 h-2 rounded-full bg-[radial-gradient(circle_at_30%_30%,#d1fae5,#10b981_58%,#047857)] ring-1 ring-white/25 shadow-[0_0_8px_rgba(52,211,153,0.9)] ${
            animated ? 'animate-dot-halo' : ''
          }`}
        />
      </span>
    </span>
  );
}

export const ChapterDrillView: React.FC<ChapterDrillViewProps> = ({
  subjectId,
  chapterId,
  initialTab,
  progress,
  openedClassroomLectureId: _openedClassroomLectureId,
  onChangeOpenedClassroomLectureId,
  onActiveTabChange,
  onModalScreenIdChange,
  onToggleBookmarkQuestion,
  onRecordAttempt,
  onUpdateLectures,
  onSaveLectureResource,
}) => {
  const subject = getSubjectById(subjectId);
  const subjectAdmin = useSectionAdminConfig('subject');
  const chapterAdmin = useSectionAdminConfig('chapter');
  const dotRadiationEnabled = chapterAdmin.chapterDotRadiationEnabled;

  const visibleTabs = useMemo(() => {
    const disabled = new Set(chapterAdmin.chapterDisabledTabs);
    const list = CHAPTER_TABS.filter((t) => !disabled.has(t.id));
    return list.length > 0 ? list : CHAPTER_TABS;
  }, [chapterAdmin.chapterDisabledTabs]);

  const resolvedDefaultTab: ChapterTabId = useMemo(() => {
    if (initialTab && visibleTabs.some((t) => t.id === initialTab)) {
      return initialTab;
    }
    if (visibleTabs.some((t) => t.id === chapterAdmin.chapterDefaultTab)) {
      return chapterAdmin.chapterDefaultTab;
    }
    return visibleTabs[0]?.id || 'text-book';
  }, [chapterAdmin.chapterDefaultTab, initialTab, visibleTabs]);

  const rawChapter =
    subject.chapters.find((c) => c.id === chapterId) || subject.chapters[0];
  const chapter = useMemo(
    () => ({
      ...rawChapter,
      name: getRenamedChapterName(
        subjectAdmin,
        rawChapter.id,
        rawChapter.name
      ),
    }),
    [rawChapter, subjectAdmin]
  );

  const [activeTab, setActiveTab] = useState<ChapterTabId>(resolvedDefaultTab);
  const [showGuide, setShowGuide] = useState(false);

  const [editingLectureId, setEditingLectureId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const [activeModal, setActiveModal] = useState<{
    lecture: ChapterLectureItem;
    tool: IconToolDef;
    resourceScopeKey: string;
  } | null>(null);

  // Resource editor state for ALL-tab tool modals
  const [noteDraft, setNoteDraft] = useState('');
  const [imageDraft, setImageDraft] = useState<string | undefined>(undefined);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [ytDraft, setYtDraft] = useState('');
  const [ytError, setYtError] = useState<string | null>(null);

  const [studyResourceModal, setStudyResourceModal] = useState<{
    title: string;
    subtitle: string;
    mode: 'video' | 'textbook' | 'summary';
    partLetter: string;
    lecture: ChapterLectureItem;
  } | null>(null);
  const [textbookReaderModal, setTextbookReaderModal] = useState<{
    part: ChapterLectureItem;
    partNum: string;
    partLetter: string;
  } | null>(null);
  const [deckModal, setDeckModal] = useState<{
    mode: 'revision' | 'practice';
    partLetter: string;
  } | null>(null);
  const [nestedModalScreenId, setNestedModalScreenId] = useState<string | null>(
    null
  );
  const pendingJumpRef = useRef<{
    targetTab: ChapterTabId;
    part: ChapterLectureItem;
    partNum: string;
    partLetter: string;
  } | null>(null);

  // Practice quiz state inside ALL-tab modal
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(
    {}
  );
  const [submitted, setSubmitted] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);

  const tabRefs = useRef<Partial<Record<ChapterTabId, HTMLButtonElement | null>>>(
    {}
  );

  useEffect(() => {
    setActiveTab(resolvedDefaultTab);
    setShowGuide(false);
    onChangeOpenedClassroomLectureId(null);
    setActiveModal(null);
    setEditingLectureId(null);
    setYtError(null);
    setStudyResourceModal(null);
    setTextbookReaderModal(null);
    setDeckModal(null);
  }, [chapter.id, resolvedDefaultTab, onChangeOpenedClassroomLectureId]);

  useEffect(() => {
    setShowGuide(false);
    onChangeOpenedClassroomLectureId(null);
    setEditingLectureId(null);
    setTextbookReaderModal(null);

    const pending = pendingJumpRef.current;
    if (pending && pending.targetTab === activeTab) {
      pendingJumpRef.current = null;
      setNestedModalScreenId(null);
      if (pending.targetTab === 'text-book-summary') {
        setDeckModal(null);
        setStudyResourceModal({
          title: `TEXT BOOK SUMMARY · PART - ${pending.partNum}`,
          subtitle: `${chapter.name} · ${pending.part.title}`,
          mode: 'summary',
          partLetter: pending.partLetter,
          lecture: pending.part,
        });
      } else if (pending.targetTab === 'ask-revision') {
        setStudyResourceModal(null);
        setDeckModal({ mode: 'revision', partLetter: pending.partLetter });
      } else if (pending.targetTab === 'question-practice') {
        setStudyResourceModal(null);
        setDeckModal({ mode: 'practice', partLetter: pending.partLetter });
      } else {
        setStudyResourceModal(null);
        setDeckModal(null);
      }
    } else {
      setStudyResourceModal(null);
      setDeckModal(null);
      setNestedModalScreenId(null);
    }

    onActiveTabChange?.(activeTab);

    const activeEl = tabRefs.current[activeTab];
    if (activeEl) {
      activeEl.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeTab, chapter.name, onChangeOpenedClassroomLectureId, onActiveTabChange]);

  useEffect(() => {
    if (textbookReaderModal) {
      onModalScreenIdChange?.('chapter-textbook-reader');
      return;
    }
    if (studyResourceModal) {
      onModalScreenIdChange?.('chapter-textbook-pdf');
      return;
    }
    if (deckModal) {
      onModalScreenIdChange?.(
        nestedModalScreenId ||
          (deckModal.mode === 'revision'
            ? 'chapter-ask-revision'
            : 'chapter-ask-practice')
      );
      return;
    }
    if (activeModal) {
      if (activeModal.tool.id === 'video-lecture') {
        onModalScreenIdChange?.('chapter-tool-video');
      } else if (activeModal.tool.id === 'practice-question') {
        onModalScreenIdChange?.('chapter-tool-modal');
      } else {
        onModalScreenIdChange?.('chapter-tool-notes');
      }
      return;
    }
    onModalScreenIdChange?.(null);
  }, [
    activeModal,
    textbookReaderModal,
    studyResourceModal,
    deckModal,
    nestedModalScreenId,
    onModalScreenIdChange,
  ]);

  useEffect(() => {
    if (!activeModal || activeModal.tool.id !== 'practice-question' || submitted) {
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeModal, startedAt, submitted]);

  const allScopeKey = `${chapter.id}::all`;
  const allLectures =
    progress.lecturesByScope[allScopeKey] || DEFAULT_ALL_LECTURES;

  const partsScopeKey = `${chapter.id}::parts`;
  const defaultParts = useMemo(() => getDefaultChapterParts(chapter), [chapter]);
  const chapterParts = progress.lecturesByScope[partsScopeKey] || defaultParts;

  const handleAddLecture = () => {
    const nextNum = String(allLectures.length + 1).padStart(2, '0');
    const nextList = [
      ...allLectures,
      { id: `lec-${Date.now()}`, title: `LECTURE - ${nextNum}` },
    ];
    onUpdateLectures(allScopeKey, nextList);
  };

  const handleAddPart = () => {
    const nextIdx = chapterParts.length;
    const nextNum = String(nextIdx + 1).padStart(2, '0');
    const fallbackTitle =
      chapter.keyTopics[nextIdx] || `${chapter.name} Topic ${nextNum}`;
    const nextParts = [
      ...chapterParts,
      {
        id: `${chapter.id}-part-${Date.now()}`,
        title: fallbackTitle,
      },
    ];
    onUpdateLectures(partsScopeKey, nextParts);
  };

  const handleDeleteLecture = (lectureId: string) => {
    const nextList = allLectures.filter((l) => l.id !== lectureId);
    onUpdateLectures(allScopeKey, nextList);
  };

  const startRenameLecture = (lecture: ChapterLectureItem) => {
    setEditingLectureId(lecture.id);
    setEditingTitle(lecture.title);
  };

  const commitRenameLecture = (lectureId: string) => {
    const clean = editingTitle.trim();
    if (clean) {
      const nextList = allLectures.map((l) =>
        l.id === lectureId ? { ...l, title: clean.toUpperCase() } : l
      );
      onUpdateLectures(allScopeKey, nextList);
    }
    setEditingLectureId(null);
  };

  const openToolModal = (
    lecture: ChapterLectureItem,
    tool: IconToolDef,
    resourceScopeKey: string
  ) => {
    setActiveModal({ lecture, tool, resourceScopeKey });
    setSavedFeedback(false);
    if (tool.id === 'practice-question') {
      setCurrentIdx(0);
      setSelectedAnswers({});
      setSubmitted(false);
      setStartedAt(Date.now());
      setElapsedSec(0);
    } else {
      const resKey = `${resourceScopeKey}::${lecture.id}::${tool.id}`;
      const existing = progress.lectureResources[resKey];
      setNoteDraft(existing?.text || '');
      setImageDraft(existing?.imageDataUrl);
      if (tool.id === 'video-lecture') {
        const ytResKey = `${resourceScopeKey}::${lecture.id}::video-player`;
        setYtDraft(progress.lectureResources[ytResKey]?.text || '');
        setYtError(null);
      }
    }
  };

  const handleResourceImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDraft(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveResource = () => {
    if (!activeModal) return;
    const resKey = `${activeModal.resourceScopeKey}::${activeModal.lecture.id}::${activeModal.tool.id}`;
    onSaveLectureResource(resKey, {
      text: noteDraft.trim(),
      imageDataUrl: imageDraft,
    });
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  const bookmarkedIds = useMemo(
    () => progress.bookmarks.map((b) => b.id),
    [progress.bookmarks]
  );

  const activeDeckQuestions = useMemo(() => {
    if (!deckModal) return [];
    return getClassroomRevisionAndPracticeDeck(
      chapter,
      subject.domain,
      deckModal.partLetter
    );
  }, [chapter, deckModal, subject.domain]);

  const currentQuestion = chapter.questions[currentIdx];
  const selectedOption = currentQuestion
    ? selectedAnswers[currentQuestion.id]
    : undefined;
  const isQuestionSaved = currentQuestion
    ? bookmarkedIds.includes(`q-${currentQuestion.id}`)
    : false;

  const handleFinishDrill = () => {
    if (submitted) return;
    const correctCount = chapter.questions.reduce(
      (acc, q) => acc + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    const total = chapter.questions.length;
    const accuracyPercent = Math.round((correctCount / total) * 100);
    const durationSeconds = Math.max(
      1,
      Math.floor((Date.now() - startedAt) / 1000)
    );

    setElapsedSec(durationSeconds);
    setSubmitted(true);

    onRecordAttempt({
      id: `attempt-${Date.now()}`,
      subjectId: subject.id,
      subjectName: subject.name,
      domain: subject.domain,
      chapterId: chapter.id,
      chapterName: chapter.name,
      totalQuestions: total,
      correctCount,
      accuracyPercent,
      durationSeconds,
      completedAt: new Date().toISOString(),
    });
  };

  const correctTotal = chapter.questions.reduce(
    (sum, q) => sum + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0),
    0
  );

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const renderIconGuideCard = (tools: IconToolDef[] = ICON_TOOLS) => (
    <section
      aria-label="Icon Guide"
      className="w-full rounded-3xl bg-[#130B07]/95 border border-amber-500/40 p-4 sm:p-5 shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
    >
      <button
        type="button"
        onClick={() => setShowGuide((prev) => !prev)}
        aria-expanded={showGuide}
        className="w-full flex items-center justify-between gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl"
      >
        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-slate-100 min-w-0">
          <span className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-amber-500/15 border border-amber-400/50 text-amber-400">
            <Info className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <span className="truncate tracking-wide">ICON GUIDE</span>
        </div>

        <span className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors bg-amber-500/15 border border-amber-400/45 text-amber-300 hover:bg-amber-500/25">
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              showGuide ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      {showGuide && (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 mt-3.5">
          {tools.map((tool) => {
            const IconComp = tool.Icon;
            return (
              <div
                key={tool.id}
                className={`rounded-2xl border px-3 sm:px-4 py-2.5 sm:py-3 flex items-center gap-2.5 sm:gap-3 ${tool.guideClass}`}
              >
                <span className="w-7 h-7 rounded-lg bg-black/30 border border-white/10 flex items-center justify-center shrink-0">
                  <IconComp className={`w-4 h-4 ${tool.iconColor}`} />
                </span>
                <span className="text-[11px] sm:text-xs font-bold tracking-wide truncate">
                  {tool.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );

  const renderLectureSevenIconCard = (
    lecture: ChapterLectureItem,
    resourceScopeKey: string,
    allowEditDelete = true,
    tools: IconToolDef[] = ICON_TOOLS
  ) => (
    <div
      key={lecture.id}
      className="w-full rounded-3xl bg-[#130B07]/95 border border-amber-500/40 p-4 sm:p-5 space-y-3.5 shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
    >
      {/* Lecture Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span
            className="w-4 h-4 rounded-full bg-gradient-to-br from-rose-400 to-rose-600 shadow-[0_0_10px_rgba(244,63,94,0.65)] shrink-0"
            aria-hidden="true"
          />
          {editingLectureId === lecture.id ? (
            <input
              type="text"
              value={editingTitle}
              autoFocus
              onChange={(e) => setEditingTitle(e.target.value)}
              onBlur={() => commitRenameLecture(lecture.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRenameLecture(lecture.id);
                if (e.key === 'Escape') setEditingLectureId(null);
              }}
              className="w-full max-w-xs px-3 py-1 rounded-lg bg-black/50 border border-amber-400 text-sm font-bold text-white uppercase focus:outline-none"
            />
          ) : (
            <h2 className="text-sm sm:text-base font-bold text-white tracking-wider uppercase truncate">
              {lecture.title}
            </h2>
          )}
        </div>

        {allowEditDelete && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => startRenameLecture(lecture)}
              aria-label={`Rename ${lecture.title}`}
              className="w-9 h-9 rounded-full bg-[#1C120C] border border-amber-500/45 hover:border-amber-400 text-amber-300 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleDeleteLecture(lecture.id)}
              aria-label={`Delete ${lecture.title}`}
              className="w-9 h-9 rounded-full bg-[#240B12] border border-rose-500/50 hover:border-rose-400 text-rose-400 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Inner Sub-Box with Icon Tiles */}
      <div className="rounded-2xl bg-[#0A0504]/95 border border-amber-500/20 p-3.5 sm:p-4">
        <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
          {tools.map((tool) => {
            const IconComp = tool.Icon;
            const resKey = `${resourceScopeKey}::${lecture.id}::${tool.id}`;
            const hasSaved = Boolean(
              progress.lectureResources[resKey]?.text ||
                progress.lectureResources[resKey]?.imageDataUrl
            );

            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => openToolModal(lecture, tool, resourceScopeKey)}
                title={`${lecture.title} — ${tool.label}`}
                aria-label={`${lecture.title} ${tool.label}`}
                className={`relative aspect-square max-h-[76px] w-full rounded-2xl border ${tool.tileClass} flex items-center justify-center transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400`}
              >
                <IconComp
                  className={`w-6 h-6 sm:w-7 sm:h-7 ${tool.iconColor}`}
                />
                {hasSaved && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400"
                    aria-label="Saved Content"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderPartListSection = (
    sectionLabel: string,
    onSelectPart: (
      part: ChapterLectureItem,
      partNum: string,
      partLetter: string
    ) => void
  ) => (
    <section aria-label={sectionLabel} className="w-full space-y-3">
      {chapterParts.map((part, idx) => {
        const partNum = String(idx + 1).padStart(2, '0');
        const partLetter = PART_DECK_LETTERS[idx % PART_DECK_LETTERS.length];
        return (
          <button
            key={part.id}
            type="button"
            onClick={() => onSelectPart(part, partNum, partLetter)}
            className="group w-full rounded-2xl bg-[#100906] hover:bg-[#190E09] border border-amber-500/25 hover:border-amber-400/55 px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <RadiatingRedDot animated={dotRadiationEnabled} />
              <span className="text-sm sm:text-base font-bold text-white truncate">
                {part.title}
              </span>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <span className="inline-flex items-center gap-2 shrink-0">
                <RadiatingGreenDot animated={dotRadiationEnabled} />
                <span className="text-xs sm:text-sm font-extrabold text-emerald-400 tracking-wider uppercase whitespace-nowrap">
                  PART - {partNum}
                </span>
              </span>
              <ArrowRight
                className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 group-hover:translate-x-0.5 transition-transform shrink-0"
                aria-hidden="true"
              />
            </div>
          </button>
        );
      })}

      {chapterAdmin.chapterShowAddPartBtn && (
        <button
          type="button"
          onClick={handleAddPart}
          className="w-full min-h-[48px] rounded-2xl bg-[#100906]/70 hover:bg-[#1A0F0A] border border-dashed border-amber-500/35 text-amber-300 font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span>ADD PART</span>
        </button>
      )}
    </section>
  );

  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-3 pb-14 space-y-4">
      {/* Chapter Scrollable Tabs */}
      <nav
        aria-label="Chapter Sections"
        className="w-full border-b border-amber-500/20 pb-3 pt-1 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar px-0.5 py-1 flex-1 min-w-0">
          {visibleTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const label =
              chapterAdmin.chapterTabLabels[tab.id]?.trim() || tab.label;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={isActive}
                className={`min-h-[40px] px-5 py-2 rounded-full text-xs sm:text-sm font-bold tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isActive
                    ? 'bg-[#261409] border-2 border-amber-500 text-white shadow-[0_0_16px_rgba(249,115,22,0.35)]'
                    : 'bg-[#1A110E] border border-amber-500/20 text-slate-200 hover:border-amber-500/45 hover:text-white'
                }`}
              >
                <span>{label}</span>
                {isActive && (
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.85)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* TAB 1: ALL — Icon Guide + Lecture Cards */}
      {activeTab === 'all' && (
        <>
          {renderIconGuideCard()}

          <section aria-label="Lectures" className="w-full space-y-4">
            {allLectures.map((lecture) =>
              renderLectureSevenIconCard(lecture, allScopeKey, true)
            )}

            <button
              type="button"
              onClick={handleAddLecture}
              className="w-full min-h-[48px] rounded-2xl bg-[#130B07]/70 hover:bg-[#1E110B] border border-dashed border-amber-500/40 text-amber-300 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>ADD LECTURE</span>
            </button>
          </section>
        </>
      )}

      {/* TAB 2: VIDEO LECTURE — Professional Coming Soon View */}
      {activeTab === 'video-lecture' && (
        <section
          aria-label="Video Lecture Coming Soon"
          className="w-full rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#0B1222] to-[#130B07] border border-amber-500/35 p-6 sm:p-10 text-center space-y-5 shadow-[0_14px_40px_rgba(0,0,0,0.5)]"
        >
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300 mx-auto flex items-center justify-center shadow-[0_0_24px_rgba(251,191,36,0.18)]">
            <Video className="w-8 h-8" aria-hidden="true" />
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-extrabold tracking-widest uppercase">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>COMING SOON</span>
          </div>

          <div className="max-w-lg mx-auto space-y-2">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
              {chapterAdmin.chapterVideoComingSoonTitle.trim() ||
                `${chapter.name} · Video Lectures`}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {chapterAdmin.chapterVideoComingSoonMsg.trim() ||
                'Structured chapter video lectures are currently being prepared and will launch here soon. Until then, continue learning with Text Book, Summary, Ask Revision, or Question Practice.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setActiveTab('text-book')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-xs tracking-wide uppercase cursor-pointer transition-colors"
            >
              Open Text Book
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('text-book-summary')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 font-bold text-xs tracking-wide uppercase cursor-pointer transition-colors"
            >
              Text Book Summary
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('question-practice')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300 font-bold text-xs tracking-wide uppercase cursor-pointer transition-colors"
            >
              Question Practice
            </button>
          </div>
        </section>
      )}

      {/* TAB 3 (DEFAULT): TEXT BOOK — Topic Header (Red Left, Green Right) + Full-Width Square Thumbnail Cards */}
      {activeTab === 'text-book' && (
        <section aria-label="Text Book Parts" className="w-full space-y-6">
          {chapterParts.map((part, idx) => {
            const partNum = String(idx + 1).padStart(2, '0');
            const partLetter = PART_DECK_LETTERS[idx % PART_DECK_LETTERS.length];

            return (
              <div key={part.id} className="w-full space-y-2.5">
                {/* Topic Header Above Thumbnail: Left (Red Dot + Topic Title), Right (Green Dot + PART - XX) */}
                <div className="flex items-center justify-between gap-3 min-w-0 px-0.5">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <RadiatingRedDot animated={dotRadiationEnabled} />
                    <h2 className="text-sm sm:text-base font-bold text-white truncate">
                      {part.title}
                    </h2>
                  </div>

                  <span className="inline-flex items-center gap-2 shrink-0">
                    <RadiatingGreenDot animated={dotRadiationEnabled} />
                    <span className="text-xs sm:text-sm font-extrabold text-emerald-400 tracking-wider uppercase whitespace-nowrap">
                      PART - {partNum}
                    </span>
                  </span>
                </div>

                {/* 16:9 Full-Width Edge-to-Edge Thumbnail Card (Zero Left/Right Gap) */}
                <button
                  type="button"
                  onClick={() =>
                    setTextbookReaderModal({
                      part,
                      partNum,
                      partLetter,
                    })
                  }
                  aria-label={`Read Text Book Part ${partNum}: ${part.title}`}
                  className="group relative w-[calc(100%+1.5rem)] -mx-3 sm:w-[calc(100%+2.5rem)] sm:-mx-5 lg:w-[calc(100%+3rem)] lg:-mx-6 aspect-video rounded-none overflow-hidden bg-gradient-to-br from-[#0D2B54] via-[#071936] to-[#040E21] border-y border-x-0 border-sky-400/30 hover:border-cyan-400/65 shadow-[0_12px_32px_rgba(0,0,0,0.5)] p-3.5 sm:p-6 flex flex-col justify-between text-left cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  {part.thumbnailDataUrl ? (
                    <>
                      <img
                        src={part.thumbnailDataUrl}
                        alt={`${part.title} Text Book Thumbnail`}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/45" />
                    </>
                  ) : (
                    <>
                      {/* Ambient Academic Glow */}
                      <div
                        className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-sky-500/18 blur-2xl"
                        aria-hidden="true"
                      />
                      <div
                        className="pointer-events-none absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-cyan-500/12 blur-2xl"
                        aria-hidden="true"
                      />
                    </>
                  )}

                  {/* Top Metadata Bar */}
                  <div className="relative flex items-center justify-between gap-2 w-full">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B2E59]/90 border border-sky-400/40 text-[10px] sm:text-xs font-extrabold tracking-wider text-sky-200 uppercase shrink-0">
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>TEXT BOOK · PART - {partNum}</span>
                    </span>
                    <span className="text-[10px] sm:text-xs font-bold tracking-wider text-slate-300 uppercase truncate">
                      {subject.name}
                    </span>
                  </div>

                  {/* Center Chapter, Topic Title & Formula Display */}
                  <div className="relative my-auto space-y-1.5 sm:space-y-2 py-1 min-w-0">
                    <div className="text-[10px] sm:text-xs font-extrabold tracking-[0.12em] text-sky-400 uppercase truncate">
                      {chapter.name}
                    </div>
                    <h3 className="text-lg sm:text-2xl font-extrabold text-white leading-tight line-clamp-2">
                      {part.title}
                    </h3>
                    <div>
                      <span className="inline-block max-w-full px-3 py-1 rounded-lg bg-[#040B1A]/85 border border-sky-400/25 font-mono-tabular text-[11px] sm:text-xs font-semibold text-amber-200 truncate">
                        {chapter.quickFormula}
                      </span>
                    </div>
                  </div>

                  {/* Bottom Footer Bar */}
                  <div className="relative w-full pt-2 sm:pt-3 border-t border-white/15 flex items-center justify-between gap-2">
                    <span className="text-[10px] sm:text-xs font-semibold text-slate-300 truncate">
                      3-Page Hinglish Book · Offline Inside App
                    </span>
                    <span className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-cyan-400 group-hover:bg-cyan-300 text-slate-950 text-[10px] sm:text-xs font-extrabold tracking-wide uppercase inline-flex items-center gap-1.5 shrink-0 transition-colors">
                      <span>READ TEXT BOOK</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 stroke-[2.5]"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </button>
              </div>
            );
          })}

          {chapterAdmin.chapterShowAddPartBtn && (
            <button
              type="button"
              onClick={handleAddPart}
              className="w-full min-h-[48px] rounded-2xl bg-[#100906]/70 hover:bg-[#1A0F0A] border border-dashed border-amber-500/35 text-amber-300 font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>ADD PART</span>
            </button>
          )}
        </section>
      )}

      {/* TAB 4: TEXT BOOK SUMMARY */}
      {activeTab === 'text-book-summary' &&
        renderPartListSection(
          'Text Book Summary Parts',
          (part, partNum, partLetter) =>
            setStudyResourceModal({
              title: `TEXT BOOK SUMMARY · PART - ${partNum}`,
              subtitle: `${chapter.name} · ${part.title}`,
              mode: 'summary',
              partLetter,
              lecture: part,
            })
        )}

      {/* TAB 5: ASK REVISION */}
      {activeTab === 'ask-revision' &&
        renderPartListSection('Ask Revision Parts', (_part, _partNum, partLetter) =>
          setDeckModal({ mode: 'revision', partLetter })
        )}

      {/* TAB 6: QUESTION PRACTICE */}
      {activeTab === 'question-practice' &&
        renderPartListSection(
          'Question Practice Parts',
          (_part, _partNum, partLetter) =>
            setDeckModal({ mode: 'practice', partLetter })
        )}

      {/* Interactive Tool / Practice Modal (ALL tab) */}
      {activeModal && (
        <div
          className="fixed inset-x-0 top-14 sm:top-16 bottom-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeModal.lecture.title} ${activeModal.tool.label}`}
        >
          <div
            className="fixed inset-x-0 top-14 sm:top-16 bottom-0 bg-black/45"
            onClick={() => setActiveModal(null)}
          />

          <div className="relative z-10 w-full max-w-2xl max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#1A2544] to-[#131C34] border-2 border-amber-400/75 p-5 sm:p-6 space-y-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
              <div className="min-w-0">
                <div className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  {chapter.name} · {activeModal.lecture.title}
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  {activeModal.tool.label}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close Panel"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeModal.tool.id === 'practice-question' && currentQuestion ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {chapter.questions.map((q, idx) => {
                      const isAnswered = selectedAnswers[q.id] !== undefined;
                      const isCurrent = idx === currentIdx;
                      let btnStyle = 'bg-white/5 text-slate-300 border-white/10';
                      if (submitted) {
                        btnStyle =
                          selectedAnswers[q.id] === q.correctIndex
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                            : 'bg-rose-500/20 text-rose-300 border-rose-400/50';
                      } else if (isCurrent) {
                        btnStyle =
                          'bg-amber-400 text-slate-950 border-amber-300 font-bold';
                      } else if (isAnswered) {
                        btnStyle =
                          'bg-blue-500/20 text-blue-200 border-blue-400/40';
                      }

                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIdx(idx)}
                          className={`min-w-[38px] min-h-[38px] px-2.5 rounded-xl border text-xs font-mono-tabular cursor-pointer ${btnStyle}`}
                        >
                          Q{idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono-tabular text-slate-300 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">
                      {formatDuration(elapsedSec)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmarkQuestion(
                          subject.id,
                          chapter,
                          currentQuestion
                        )
                      }
                      className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                        isQuestionSaved
                          ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
                          : 'bg-white/5 border-white/10 text-slate-300'
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${
                          isQuestionSaved ? 'fill-cyan-300' : ''
                        }`}
                      />
                      <span>{isQuestionSaved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                </div>

                <p className="text-base font-semibold text-white leading-relaxed">
                  {currentQuestion.prompt}
                </p>

                <div className="grid grid-cols-1 gap-2.5">
                  {currentQuestion.options.map((option, idx) => {
                    const isSelected = selectedOption === idx;
                    const isCorrect = idx === currentQuestion.correctIndex;
                    let optionClass =
                      'bg-[#140D0A] border-white/10 text-slate-200 hover:border-white/25';

                    if (submitted) {
                      if (isCorrect) {
                        optionClass =
                          'bg-emerald-500/15 border-emerald-400/60 text-emerald-200';
                      } else if (isSelected && !isCorrect) {
                        optionClass =
                          'bg-rose-500/15 border-rose-400/60 text-rose-200';
                      }
                    } else if (isSelected) {
                      optionClass =
                        'bg-amber-400/15 border-amber-400 text-amber-100';
                    }

                    return (
                      <button
                        key={option}
                        type="button"
                        disabled={submitted}
                        onClick={() =>
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.id]: idx,
                          }))
                        }
                        className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${optionClass}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-xs font-mono-tabular shrink-0">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="text-sm">{option}</span>
                        </div>
                        {submitted && isCorrect && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        )}
                        {submitted && isSelected && !isCorrect && (
                          <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <div className="rounded-2xl bg-[#07131D] border border-cyan-500/30 p-3.5 space-y-1">
                    <div className="text-xs font-semibold text-cyan-300">
                      Hint: {currentQuestion.formulaHint}
                    </div>
                    <p className="text-sm text-slate-200">
                      {currentQuestion.explanation}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentIdx === 0}
                      onClick={() => setCurrentIdx((p) => Math.max(0, p - 1))}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 text-xs font-semibold text-white cursor-pointer"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={currentIdx >= chapter.questions.length - 1}
                      onClick={() =>
                        setCurrentIdx((p) =>
                          Math.min(chapter.questions.length - 1, p + 1)
                        )
                      }
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 text-xs font-semibold text-white cursor-pointer"
                    >
                      Next
                    </button>
                  </div>

                  {!submitted ? (
                    <button
                      type="button"
                      onClick={handleFinishDrill}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#FBBF24] hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      Submit Drill
                    </button>
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-emerald-300 font-mono-tabular">
                        Score: {correctTotal}/{chapter.questions.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentIdx(0);
                          setSelectedAnswers({});
                          setSubmitted(false);
                          setStartedAt(Date.now());
                          setElapsedSec(0);
                        }}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Retry</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {activeModal.tool.id === 'video-lecture' && (
                  <div className="rounded-2xl bg-[#071828] border border-sky-400/35 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                        <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>YouTube Video Link</span>
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={ytDraft}
                        onChange={(e) => {
                          setYtDraft(e.target.value);
                          if (ytError) setYtError(null);
                        }}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="flex-1 px-3.5 py-2 rounded-xl bg-black/50 border border-white/15 focus:border-sky-400 focus:outline-none text-xs sm:text-sm text-white placeholder:text-slate-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!ytDraft.trim()) {
                            setYtError('Valid YouTube link paste karein.');
                            return;
                          }
                          setYtError(null);
                          onSaveLectureResource(
                            `${activeModal.resourceScopeKey}::${activeModal.lecture.id}::video-player`,
                            { text: ytDraft.trim() }
                          );
                          setActiveModal(null);
                        }}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
                        <span>Save Link</span>
                      </button>
                    </div>
                    {ytError && (
                      <p className="text-[11px] font-semibold text-rose-400">
                        {ytError}
                      </p>
                    )}
                  </div>
                )}

                <div className="rounded-2xl bg-[#160F0B] border border-amber-500/25 p-3.5 space-y-1">
                  <div className="text-xs font-bold text-amber-300">
                    Quick Formula · {chapter.name}
                  </div>
                  <div className="text-sm font-mono-tabular text-amber-100">
                    {chapter.quickFormula}
                  </div>
                  <div className="text-xs text-slate-400 pt-1">
                    Topics: {chapter.keyTopics.join(' · ')}
                  </div>
                </div>

                <textarea
                  rows={4}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder={`Add ${activeModal.tool.label} Notes For ${activeModal.lecture.title}...`}
                  className="w-full px-4 py-3 rounded-xl bg-[#070504] border border-white/15 focus:border-amber-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
                />

                {imageDraft && (
                  <div className="relative rounded-xl overflow-hidden border border-white/10 max-w-xs">
                    <img
                      src={imageDraft}
                      alt={activeModal.tool.label}
                      className="w-full max-h-52 object-contain bg-black"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="min-h-[40px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-amber-300" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleResourceImagePick}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleSaveResource}
                    className="min-h-[40px] px-5 py-2 rounded-xl bg-[#FBBF24] hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    {savedFeedback ? 'Saved!' : 'Save Notes'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <Suspense fallback={null}>
        {textbookReaderModal && (
          <TextbookReaderView
            subject={subject}
            chapter={chapter}
            partId={textbookReaderModal.part.id}
            partNumber={textbookReaderModal.partNum}
            partTitle={textbookReaderModal.part.title}
            linkedRevisionCount={
              getClassroomRevisionAndPracticeDeck(
                chapter,
                subject.domain,
                textbookReaderModal.partLetter
              ).length
            }
            categoryOptions={(() => {
              const order = CHAPTER_TABS.map((t) => t.id);
              const tbIdx = order.indexOf('text-book');
              const afterTabs = visibleTabs.filter(
                (t) => order.indexOf(t.id) > tbIdx
              );
              return afterTabs.map((t) => ({
                id: t.id,
                label: chapterAdmin.chapterTabLabels[t.id]?.trim() || t.label,
              }));
            })()}
            onSelectCategory={(targetTab) => {
              const current = textbookReaderModal;
              setTextbookReaderModal(null);
              pendingJumpRef.current = {
                targetTab,
                part: current.part,
                partNum: current.partNum,
                partLetter: current.partLetter,
              };
              if (activeTab === targetTab) {
                pendingJumpRef.current = null;
                if (targetTab === 'text-book-summary') {
                  setStudyResourceModal({
                    title: `TEXT BOOK SUMMARY · PART - ${current.partNum}`,
                    subtitle: `${chapter.name} · ${current.part.title}`,
                    mode: 'summary',
                    partLetter: current.partLetter,
                    lecture: current.part,
                  });
                } else if (targetTab === 'ask-revision') {
                  setDeckModal({
                    mode: 'revision',
                    partLetter: current.partLetter,
                  });
                } else if (targetTab === 'question-practice') {
                  setDeckModal({
                    mode: 'practice',
                    partLetter: current.partLetter,
                  });
                }
              } else {
                setActiveTab(targetTab);
              }
            }}
            onClose={() => setTextbookReaderModal(null)}
          />
        )}

        {studyResourceModal && (
          <StudyResourceView
            title={studyResourceModal.title}
            subtitle={studyResourceModal.subtitle}
            mode={studyResourceModal.mode}
            subjectName={subject.name}
            chapterName={chapter.name}
            quickFormula={chapter.quickFormula}
            keyTopics={chapter.keyTopics}
            questionCount={chapter.questions.length}
            onOpenRevision={() => {
              const { partLetter } = studyResourceModal;
              setNestedModalScreenId(null);
              setStudyResourceModal(null);
              setDeckModal({ mode: 'revision', partLetter });
            }}
            onOpenPractice={() => {
              const { partLetter } = studyResourceModal;
              setNestedModalScreenId(null);
              setStudyResourceModal(null);
              setDeckModal({ mode: 'practice', partLetter });
            }}
            onOpenNotes={() => {
              const { lecture: targetLecture } = studyResourceModal;
              setNestedModalScreenId(null);
              setStudyResourceModal(null);
              openToolModal(targetLecture, ICON_TOOLS[5], partsScopeKey);
            }}
            onClose={() => {
              setNestedModalScreenId(null);
              setStudyResourceModal(null);
            }}
          />
        )}

        {deckModal && (
          <AskRevisionModal
            mode={deckModal.mode}
            subjectId={subject.id}
            chapter={chapter}
            partLetter={deckModal.partLetter}
            questions={activeDeckQuestions}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={onToggleBookmarkQuestion}
            onSubScreenChange={setNestedModalScreenId}
            onClose={() => {
              setNestedModalScreenId(null);
              setDeckModal(null);
            }}
          />
        )}
      </Suspense>
    </main>
  );
};
