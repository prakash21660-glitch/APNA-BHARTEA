import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardCheck,
  CloudDownload,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  LayoutGrid,
  Lightbulb,
  Lock,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  buildHinglishTextbookDocument,
  TextbookBlock,
  TextbookDocument,
} from '../data/hinglishTextbookContent';
import { ChapterItem, ChapterTabId, SubjectSection } from '../types';
import {
  getOfflineTextbook,
  isTextbookMarkedOffline,
  removeOfflineTextbook,
  saveTextbookOffline,
} from '../utils/textbookOfflineStore';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

export interface PostTextbookCategoryOption {
  id: ChapterTabId;
  label: string;
}

interface TextbookReaderViewProps {
  subject: SubjectSection;
  chapter: ChapterItem;
  partId: string;
  partNumber: string;
  partTitle: string;
  categoryOptions: PostTextbookCategoryOption[];
  linkedRevisionCount?: number;
  onSelectCategory: (tabId: ChapterTabId) => void;
  onClose: () => void;
}

function renderRichHinglishText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((segment, idx) => {
    if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
      const term = segment.slice(2, -2);
      return (
        <strong
          key={idx}
          className="font-bold text-[#0F2F52] tracking-[0.005em]"
        >
          {term}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{segment}</React.Fragment>;
  });
}

function getCategoryMeta(id: ChapterTabId) {
  if (id === 'text-book-summary') {
    return {
      desc: 'Short & crisp revision notes',
      Icon: FileText,
      iconClass: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/35',
    };
  }
  if (id === 'ask-revision') {
    return {
      desc: 'Concept flashcards & recall',
      Icon: Sparkles,
      iconClass: 'text-amber-300 bg-amber-500/15 border-amber-400/35',
    };
  }
  if (id === 'question-practice') {
    return {
      desc: 'Solve MCQs & test accuracy',
      Icon: ClipboardCheck,
      iconClass: 'text-sky-300 bg-sky-500/15 border-sky-400/35',
    };
  }
  return {
    desc: 'Open chapter section',
    Icon: BookOpen,
    iconClass: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/35',
  };
}

type FontScale = 'normal' | 'large' | 'xlarge';

type ReaderContentFilter =
  | 'all'
  | 'theory'
  | 'questions'
  | 'concepts-formulas'
  | 'extra-examples'
  | 'ask-revision';

const FILTER_META: Record<
  ReaderContentFilter,
  { label: string; shortLabel: string; desc: string }
> = {
  all: {
    label: 'ALL',
    shortLabel: 'ALL',
    desc: 'Complete 3-page Hinglish text book',
  },
  theory: {
    label: 'THEORY ONLY',
    shortLabel: 'THEORY',
    desc: 'Explanations, definitions, diagrams & steps',
  },
  questions: {
    label: 'QUESTIONS ONLY',
    shortLabel: 'QUESTIONS',
    desc: 'Concept checks & chapter practice MCQs',
  },
  'concepts-formulas': {
    label: 'IMPORTANT CONCEPT / FORMULA',
    shortLabel: 'CONCEPT / FORMULA',
    desc: 'Key formulas, definitions, terms & exam traps',
  },
  'extra-examples': {
    label: 'EXTRA SOLVED EXAMPLES',
    shortLabel: 'SOLVED EXAMPLES',
    desc: 'Step-by-step solved numericals & examples',
  },
  'ask-revision': {
    label: 'ASK REVISION',
    shortLabel: 'ASK REVISION',
    desc: 'Topic-wise questions with written answers',
  },
};

export const TextbookReaderView: React.FC<TextbookReaderViewProps> = memo(
  ({
    subject,
    chapter,
    partId,
    partNumber,
    partTitle,
    categoryOptions,
    linkedRevisionCount,
    onSelectCategory,
    onClose,
  }) => {
    const { headerStyle } = useTopBarTheme('study:textbook-reader');

    const freshDoc = useMemo<TextbookDocument>(
      () =>
        buildHinglishTextbookDocument(
          subject,
          chapter,
          partId,
          partNumber,
          partTitle
        ),
      [subject, chapter, partId, partNumber, partTitle]
    );

    const [doc, setDoc] = useState<TextbookDocument>(freshDoc);
    const [topBarVisible, setTopBarVisible] = useState(true);
    const [isNearTop, setIsNearTop] = useState(true);
    const [menuOpen, setMenuOpen] = useState(false);
    const [filterPopupOpen, setFilterPopupOpen] = useState(false);
    const [contentFilter, setContentFilter] =
      useState<ReaderContentFilter>('all');
    const [fontScale, setFontScale] = useState<FontScale>('normal');

    const [isOfflineSaved, setIsOfflineSaved] = useState(() =>
      isTextbookMarkedOffline(freshDoc.id)
    );
    const [isSavingOffline, setIsSavingOffline] = useState(false);
    const [toastMsg, setToastMsg] = useState<string | null>(null);

    const [selectedAnswers, setSelectedAnswers] = useState<
      Record<string, number>
    >({});
    const [revealedAnswerIds, setRevealedAnswerIds] = useState<
      Record<string, boolean>
    >({});
    const [shownHintIds, setShownHintIds] = useState<Record<string, boolean>>(
      {}
    );
    const [activePage, setActivePage] = useState(1);

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const lastScrollTopRef = useRef(0);
    const lastScrollTimeRef = useRef(0);
    const isScrollingRef = useRef(false);
    const scrollStopTimerRef = useRef<number | null>(null);
    const wasScrollingAtPointerDownRef = useRef(false);
    const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
    const movedRef = useRef(false);
    const topBarVisibleRef = useRef(topBarVisible);
    topBarVisibleRef.current = topBarVisible;

    useEffect(() => {
      return () => {
        if (scrollStopTimerRef.current !== null) {
          window.clearTimeout(scrollStopTimerRef.current);
        }
      };
    }, []);

    // Reset doc when chapter/part changes & hydrate offline copy if present
    useEffect(() => {
      setDoc(freshDoc);
      setIsOfflineSaved(isTextbookMarkedOffline(freshDoc.id));
      let active = true;
      getOfflineTextbook(freshDoc.id).then((record) => {
        if (!active || !record) return;
        setIsOfflineSaved(true);
        if (
          record.document?.pages?.length === 3 &&
          Array.isArray(record.document.extraSolvedExamples) &&
          Array.isArray(record.document.topicAskRevision)
        ) {
          setDoc(record.document);
        }
      });
      return () => {
        active = false;
      };
    }, [freshDoc]);

    // Lock background body scroll while full-screen textbook is open
    useEffect(() => {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }, []);

    // Block accidental Print / Save shortcuts so textbook stays inside app only
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S' || e.key === 'p' || e.key === 'P')) {
          e.preventDefault();
          setToastMsg(
            'Yeh Text Book device mein download nahi hoti. Sirf app ke andar Offline save karein.'
          );
          return;
        }
        if (e.key === 'Escape') {
          if (filterPopupOpen) {
            setFilterPopupOpen(false);
          } else if (menuOpen) {
            setMenuOpen(false);
          } else {
            onClose();
          }
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [filterPopupOpen, menuOpen, onClose]);

    // Outside click for category dropdown
    useEffect(() => {
      if (!menuOpen) return;
      const handleOutside = (e: MouseEvent | TouchEvent) => {
        if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
          setMenuOpen(false);
        }
      };
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      return () => {
        document.removeEventListener('mousedown', handleOutside);
        document.removeEventListener('touchstart', handleOutside);
      };
    }, [menuOpen]);

    useEffect(() => {
      if (!toastMsg) return;
      const t = window.setTimeout(() => setToastMsg(null), 3200);
      return () => window.clearTimeout(t);
    }, [toastMsg]);

    // Scroll handler: hide top bar on scroll down (no reserved space), track active page & scroll motion
    const handleScroll = useCallback(() => {
      const el = scrollContainerRef.current;
      if (!el) return;
      const currentTop = el.scrollTop;
      const prevTop = lastScrollTopRef.current;

      if (Math.abs(currentTop - prevTop) > 0.5) {
        lastScrollTimeRef.current = performance.now();
        isScrollingRef.current = true;
        if (scrollStopTimerRef.current !== null) {
          window.clearTimeout(scrollStopTimerRef.current);
        }
        scrollStopTimerRef.current = window.setTimeout(() => {
          isScrollingRef.current = false;
          scrollStopTimerRef.current = null;
        }, 260);
      }

      setIsNearTop(currentTop <= 6);

      if (currentTop > 16 && currentTop > prevTop + 4) {
        if (topBarVisibleRef.current) {
          setTopBarVisible(false);
        }
        setMenuOpen(false);
      } else if (currentTop <= 4 && prevTop > 4) {
        setTopBarVisible(true);
      }

      // Track visible page indicator
      const pageNodes = el.querySelectorAll<HTMLElement>('[data-textbook-page]');
      let bestPage = 1;
      const probeY = currentTop + el.clientHeight * 0.35;
      pageNodes.forEach((node) => {
        if (node.offsetTop <= probeY) {
          const num = Number(node.dataset.textbookPage || '1');
          if (num >= 1 && num <= 3) bestPage = num;
        }
      });
      setActivePage(bestPage);

      lastScrollTopRef.current = currentTop;
    }, []);

    // Single tap toggles top navigation bar ONLY when page is already stopped (not while scrolling)
    const handlePointerDown = (e: React.PointerEvent) => {
      if (!e.isPrimary) {
        movedRef.current = true;
        return;
      }
      const now = performance.now();
      wasScrollingAtPointerDownRef.current =
        isScrollingRef.current || now - lastScrollTimeRef.current < 280;
      movedRef.current = false;
      pointerDownRef.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: React.PointerEvent) => {
      if (!pointerDownRef.current) return;
      const dx = e.clientX - pointerDownRef.current.x;
      const dy = e.clientY - pointerDownRef.current.y;
      if (dx * dx + dy * dy > 81) {
        movedRef.current = true;
      }
    };

    const handleContentClick = (e: React.MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a, input, label, [role="menu"]')) {
        return;
      }
      const recentlyScrolled =
        wasScrollingAtPointerDownRef.current ||
        isScrollingRef.current ||
        performance.now() - lastScrollTimeRef.current < 280;
      wasScrollingAtPointerDownRef.current = false;
      if (recentlyScrolled) {
        movedRef.current = false;
        return;
      }
      if (movedRef.current) {
        movedRef.current = false;
        return;
      }
      if (filterPopupOpen) {
        return;
      }
      if (menuOpen) {
        setMenuOpen(false);
        return;
      }
      setTopBarVisible((prev) => !prev);
    };

    const handleToggleOfflineSave = async () => {
      if (isSavingOffline) return;
      setIsSavingOffline(true);
      try {
        if (isOfflineSaved) {
          await removeOfflineTextbook(doc.id);
          setIsOfflineSaved(false);
          setToastMsg('Offline copy app se hata di gayi.');
        } else {
          await saveTextbookOffline(doc.id, doc);
          setIsOfflineSaved(true);
          setToastMsg(
            'App ke andar Offline save ho gaya! (Gallery mein download nahi hoga)'
          );
        }
      } catch {
        setToastMsg('Offline save karne mein samasya aayi.');
      } finally {
        setIsSavingOffline(false);
      }
    };

    const bodyTextClass =
      fontScale === 'xlarge'
        ? 'text-[17.5px] sm:text-[19px] leading-[1.9]'
        : fontScale === 'large'
          ? 'text-[16px] sm:text-[17.5px] leading-[1.85]'
          : 'text-[14.5px] sm:text-[16px] leading-[1.8]';

    // Derived collections for the 6-category popup filter
    const allBlocksWithPage = useMemo(
      () =>
        doc.pages.flatMap((page) =>
          page.blocks.map((block, bIdx) => ({
            pageNumber: page.pageNumber,
            block,
            key: `p${page.pageNumber}-b${bIdx}`,
          }))
        ),
      [doc.pages]
    );

    const theoryPages = useMemo(() => {
      const theoryTypes = new Set<TextbookBlock['type']>([
        'heading',
        'paragraph',
        'definition',
        'terms-table',
        'diagram',
        'steps',
        'bullet-list',
      ]);
      return doc.pages
        .map((page) => ({
          ...page,
          blocks: page.blocks.filter((b) => theoryTypes.has(b.type)),
        }))
        .filter((page) => page.blocks.length > 0);
    }, [doc.pages]);

    const conceptFormulaBlocks = useMemo(() => {
      const targetTypes = new Set<TextbookBlock['type']>([
        'definition',
        'formula',
        'note',
        'terms-table',
      ]);
      return allBlocksWithPage.filter((entry) =>
        targetTypes.has(entry.block.type)
      );
    }, [allBlocksWithPage]);

    const textbookCheckQuestions = useMemo(
      () =>
        allBlocksWithPage.filter(
          (entry): entry is {
            pageNumber: number;
            block: Extract<TextbookBlock, { type: 'check-question' }>;
            key: string;
          } => entry.block.type === 'check-question'
        ),
      [allBlocksWithPage]
    );

    const textbookExamples = useMemo(
      () =>
        allBlocksWithPage.filter(
          (entry): entry is {
            pageNumber: number;
            block: Extract<TextbookBlock, { type: 'example' }>;
            key: string;
          } => entry.block.type === 'example'
        ),
      [allBlocksWithPage]
    );

    const extraExamplesList = useMemo(
      () => doc.extraSolvedExamples ?? [],
      [doc.extraSolvedExamples]
    );

    const topicAskRevisionList = useMemo(
      () => doc.topicAskRevision ?? [],
      [doc.topicAskRevision]
    );

    const totalQuestionsCount =
      textbookCheckQuestions.length + chapter.questions.length;
    const totalExamplesCount =
      textbookExamples.length + extraExamplesList.length;

    const allAskAnswersRevealed =
      topicAskRevisionList.length > 0 &&
      topicAskRevisionList.every((item) => Boolean(revealedAnswerIds[item.id]));

    const hasAskRevisionTab = useMemo(
      () => categoryOptions.some((opt) => opt.id === 'ask-revision'),
      [categoryOptions]
    );

    const handleSelectFilter = useCallback((next: ReaderContentFilter) => {
      setContentFilter(next);
      setActivePage(1);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
      }
      lastScrollTopRef.current = 0;
      setIsNearTop(true);
      setTopBarVisible(true);
    }, []);

    const handleToggleAllAskAnswers = useCallback(() => {
      setRevealedAnswerIds((prev) => {
        const shouldHide = topicAskRevisionList.every((item) =>
          Boolean(prev[item.id])
        );
        const next: Record<string, boolean> = { ...prev };
        topicAskRevisionList.forEach((item) => {
          next[item.id] = !shouldHide;
        });
        return next;
      });
    }, [topicAskRevisionList]);

    const filterOptions = useMemo<
      {
        id: ReaderContentFilter;
        label: string;
        desc: string;
        countLabel: string;
        Icon: React.ComponentType<{ className?: string }>;
        accent: string;
      }[]
    >(
      () => [
        {
          id: 'all',
          label: FILTER_META.all.label,
          desc: FILTER_META.all.desc,
          countLabel: '3 Pages',
          Icon: BookOpen,
          accent: 'text-sky-300 bg-sky-500/15 border-sky-400/35',
        },
        {
          id: 'theory',
          label: FILTER_META.theory.label,
          desc: FILTER_META.theory.desc,
          countLabel: `${theoryPages.reduce((sum, p) => sum + p.blocks.length, 0)} Blocks`,
          Icon: FileText,
          accent: 'text-indigo-300 bg-indigo-500/15 border-indigo-400/35',
        },
        {
          id: 'questions',
          label: FILTER_META.questions.label,
          desc: FILTER_META.questions.desc,
          countLabel: `${totalQuestionsCount} Qs`,
          Icon: ClipboardCheck,
          accent: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/35',
        },
        {
          id: 'concepts-formulas',
          label: FILTER_META['concepts-formulas'].label,
          desc: FILTER_META['concepts-formulas'].desc,
          countLabel: `${conceptFormulaBlocks.length} Key`,
          Icon: Calculator,
          accent: 'text-amber-300 bg-amber-500/15 border-amber-400/35',
        },
        {
          id: 'extra-examples',
          label: FILTER_META['extra-examples'].label,
          desc: FILTER_META['extra-examples'].desc,
          countLabel: `${totalExamplesCount} Solved`,
          Icon: Lightbulb,
          accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/35',
        },
        {
          id: 'ask-revision',
          label: FILTER_META['ask-revision'].label,
          desc: 'Linked topic-wise Q&A with written answers',
          countLabel: `${topicAskRevisionList.length} Q&A`,
          Icon: HelpCircle,
          accent: 'text-rose-300 bg-rose-500/15 border-rose-400/35',
        },
      ],
      [
        theoryPages,
        totalQuestionsCount,
        conceptFormulaBlocks.length,
        totalExamplesCount,
        topicAskRevisionList.length,
      ]
    );

    const renderBlock = (block: TextbookBlock, idx: number) => {
      switch (block.type) {
        case 'heading':
          return (
            <div
              key={idx}
              className="pt-3 pb-1.5 border-b-2 border-[#0F2F52]/20 flex items-baseline gap-2.5"
            >
              <span className="font-mono-tabular text-sm sm:text-base font-extrabold text-[#92400E] shrink-0">
                {block.number}
              </span>
              <div className="min-w-0">
                <h2 className="text-[17px] sm:text-xl font-extrabold text-[#0F2942] leading-snug">
                  {block.title}
                </h2>
                {block.englishSubtitle && (
                  <div className="text-[11px] sm:text-xs font-semibold tracking-wide text-stone-500 uppercase mt-0.5">
                    {block.englishSubtitle}
                  </div>
                )}
              </div>
            </div>
          );

        case 'paragraph':
          return (
            <p
              key={idx}
              className={`${bodyTextClass} text-[#1F242B] text-left sm:text-justify`}
            >
              {renderRichHinglishText(block.text)}
            </p>
          );

        case 'definition':
          return (
            <div
              key={idx}
              className="rounded-lg bg-[#EFF5FB] border-l-4 border-[#0F2F52] border-y border-r border-[#0F2F52]/15 px-3.5 sm:px-4 py-3 space-y-1.5"
            >
              <div className="flex items-center gap-2 text-xs sm:text-[13px] font-extrabold tracking-wide text-[#0F2F52] uppercase">
                <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Definition · {block.term}</span>
              </div>
              <p className={`${bodyTextClass} text-[#182230]`}>
                {renderRichHinglishText(block.body)}
              </p>
            </div>
          );

        case 'formula':
          return (
            <div
              key={idx}
              className="rounded-lg bg-[#FFF8E7] border border-[#D9A441]/60 border-l-4 border-l-[#B45309] px-3.5 sm:px-4 py-3 space-y-2"
            >
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#92400E]">
                Formula Box · {block.label}
              </div>
              <div className="rounded bg-white border border-[#E6D5B3] px-3 py-2.5 text-center font-mono-tabular text-[13.5px] sm:text-base font-extrabold text-[#1E1B18] tracking-wide overflow-x-auto no-scrollbar">
                {block.expression}
              </div>
              {block.notes.length > 0 && (
                <ul className="space-y-1 pl-4 list-disc text-[12.5px] sm:text-[13.5px] text-[#44403C] leading-relaxed">
                  {block.notes.map((n, nIdx) => (
                    <li key={nIdx}>{renderRichHinglishText(n)}</li>
                  ))}
                </ul>
              )}
            </div>
          );

        case 'terms-table':
          return (
            <div
              key={idx}
              className="rounded-lg border border-stone-300 overflow-hidden bg-white"
            >
              <div className="bg-[#0F2942] px-3.5 py-2 text-[11.5px] sm:text-xs font-extrabold text-amber-200 tracking-wide">
                {block.title}
              </div>
              <div className="divide-y divide-stone-200">
                {block.rows.map((row, rIdx) => (
                  <div
                    key={rIdx}
                    className="grid grid-cols-[minmax(0,1.05fr)_minmax(0,1.4fr)_auto] items-center gap-2 px-3 py-2 text-[12.5px] sm:text-[13.5px] odd:bg-[#FDFBF6]"
                  >
                    <span className="font-bold text-[#0F2F52] break-words">
                      {row.englishTerm}
                    </span>
                    <span className="text-stone-700 leading-snug">
                      {row.hindiMeaning}
                    </span>
                    {row.symbol && (
                      <span className="font-mono-tabular text-[11px] font-bold text-[#92400E] bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded whitespace-nowrap">
                        {row.symbol}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );

        case 'diagram':
          return (
            <figure
              key={idx}
              className="rounded-lg bg-[#F4F7FA] border border-[#0F2942]/20 p-3.5 sm:p-4 space-y-3"
            >
              <div className="text-xs sm:text-[13px] font-extrabold text-[#0F2942] tracking-wide text-center">
                {block.title}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {block.nodes.map((node, nIdx) => (
                  <div
                    key={nIdx}
                    className="rounded-md bg-white border border-[#0F2942]/25 px-2.5 py-2.5 text-center space-y-1 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                  >
                    <div className="text-[11px] sm:text-xs font-extrabold text-[#0F2F52] leading-tight">
                      {node.label}
                    </div>
                    <div className="text-[11px] text-stone-600 leading-snug">
                      {node.sub}
                    </div>
                  </div>
                ))}
              </div>
              <figcaption className="text-[11px] sm:text-xs text-stone-600 italic text-center border-t border-stone-200 pt-2">
                Fig. {doc.partNumber} — {block.caption}
              </figcaption>
            </figure>
          );

        case 'steps':
          return (
            <div key={idx} className="space-y-2.5">
              <div className="text-xs sm:text-sm font-extrabold text-[#0F2942] uppercase tracking-wide">
                {block.title}
              </div>
              <ol className="space-y-2">
                {block.items.map((item, sIdx) => (
                  <li
                    key={sIdx}
                    className="rounded-lg bg-white border border-stone-200 px-3.5 py-2.5 flex items-start gap-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#0F2942] text-white font-mono-tabular text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {sIdx + 1}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[13px] sm:text-sm font-extrabold text-[#0F2F52]">
                        {item.title}
                      </div>
                      <p className="text-[13px] sm:text-[14.5px] text-stone-700 leading-relaxed">
                        {renderRichHinglishText(item.detail)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          );

        case 'note': {
          const styles =
            block.tone === 'trap'
              ? {
                  wrap: 'bg-[#FFF1F2] border-l-4 border-l-[#BE123C] border border-[#FDA4AF]/70',
                  head: 'text-[#9F1239]',
                  Icon: AlertTriangle,
                }
              : block.tone === 'tip'
                ? {
                    wrap: 'bg-[#ECFDF5] border-l-4 border-l-[#047857] border border-[#6EE7B7]/80',
                    head: 'text-[#065F46]',
                    Icon: Lightbulb,
                  }
                : {
                    wrap: 'bg-[#FEF3C7]/60 border-l-4 border-l-[#B45309] border border-[#FCD34D]/80',
                    head: 'text-[#92400E]',
                    Icon: Sparkles,
                  };
          const NoteIcon = styles.Icon;
          return (
            <div
              key={idx}
              className={`rounded-lg px-3.5 sm:px-4 py-3 space-y-1 ${styles.wrap}`}
            >
              <div
                className={`flex items-center gap-1.5 text-xs sm:text-[13px] font-extrabold ${styles.head}`}
              >
                <NoteIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{block.title}</span>
              </div>
              <p className="text-[13px] sm:text-[14.5px] text-[#292524] leading-relaxed">
                {renderRichHinglishText(block.body)}
              </p>
            </div>
          );
        }

        case 'bullet-list':
          return (
            <div
              key={idx}
              className="rounded-lg bg-[#FBF9F4] border border-stone-200 px-3.5 sm:px-4 py-3 space-y-2"
            >
              <div className="text-xs sm:text-sm font-extrabold text-[#0F2942]">
                {block.title}
              </div>
              <ul className="space-y-1.5 pl-4 list-disc text-[13.5px] sm:text-[15px] text-[#292524] leading-relaxed">
                {block.items.map((item, bIdx) => (
                  <li key={bIdx}>{renderRichHinglishText(item)}</li>
                ))}
              </ul>
            </div>
          );

        case 'example':
          return (
            <div
              key={idx}
              className="rounded-lg border border-[#065F46]/30 bg-white overflow-hidden"
            >
              <div className="bg-[#065F46] text-white px-3.5 py-2 flex items-center justify-between gap-2 text-xs sm:text-[13px] font-extrabold tracking-wide">
                <span>Solved Example {block.number}</span>
                <span className="text-emerald-200 text-[10.5px] uppercase">
                  हल सहित उदाहरण
                </span>
              </div>
              <div className="p-3.5 sm:p-4 space-y-2.5">
                <p className={`${bodyTextClass} font-semibold text-[#111827]`}>
                  {renderRichHinglishText(block.problem)}
                </p>
                <div className="text-[12.5px] sm:text-[13.5px] text-stone-700 bg-stone-50 border border-stone-200 rounded px-3 py-2 space-y-0.5">
                  <div>
                    <strong className="text-[#0F2F52]">Given (दिया है):</strong>{' '}
                    {block.given}
                  </div>
                  <div>
                    <strong className="text-[#065F46]">Formula:</strong>{' '}
                    <span className="font-mono-tabular font-semibold">
                      {block.formulaUsed}
                    </span>
                  </div>
                </div>
                <ol className="space-y-1.5 pl-5 list-decimal text-[13.5px] sm:text-[15px] text-stone-800 leading-relaxed">
                  {block.steps.map((step, stIdx) => (
                    <li key={stIdx}>{renderRichHinglishText(step)}</li>
                  ))}
                </ol>
                <div className="pt-1.5 border-t border-dashed border-stone-300 flex items-center justify-between gap-2 text-[13px] sm:text-sm font-extrabold text-[#065F46]">
                  <span>Final Answer (उत्तर):</span>
                  <span className="font-mono-tabular bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 rounded">
                    {block.answer}
                  </span>
                </div>
              </div>
            </div>
          );

        case 'check-question': {
          const picked = selectedAnswers[block.id];
          const answered = picked !== undefined;
          return (
            <div
              key={idx}
              className="rounded-lg border border-[#0F2942]/25 bg-[#F8FAFC] p-3.5 sm:p-4 space-y-2.5"
            >
              <div className="text-xs font-extrabold text-[#0F2F52] uppercase tracking-wider">
                Concept Check · {block.number}
              </div>
              <p className="text-[14px] sm:text-[15px] font-bold text-[#111827] leading-relaxed">
                {renderRichHinglishText(block.question)}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {block.options.map((opt, optIdx) => {
                  const isCorrect = optIdx === block.correctIndex;
                  const isPicked = picked === optIdx;
                  let cls =
                    'bg-white border-stone-300 text-stone-800 hover:border-[#0F2F52]';
                  if (answered) {
                    if (isCorrect) {
                      cls =
                        'bg-emerald-50 border-emerald-600 text-emerald-900 font-bold';
                    } else if (isPicked) {
                      cls = 'bg-rose-50 border-rose-500 text-rose-900';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAnswers((prev) => ({
                          ...prev,
                          [block.id]: optIdx,
                        }));
                      }}
                      className={`w-full px-3 py-2 rounded-md border text-left text-[13px] sm:text-[14px] transition-colors cursor-pointer ${cls}`}
                    >
                      <span className="font-mono-tabular font-bold mr-2">
                        {String.fromCharCode(65 + optIdx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>
              {answered && (
                <div className="rounded-md bg-emerald-50 border border-emerald-300 px-3 py-2 text-[12.5px] sm:text-[13.5px] text-emerald-950 leading-relaxed flex items-start gap-2">
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{renderRichHinglishText(block.explanation)}</span>
                </div>
              )}
            </div>
          );
        }

        default:
          return null;
      }
    };

    const showTopSpacer = isNearTop && topBarVisible;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${doc.chapterName} Text Book Part ${doc.partNumber}`}
        onContextMenu={(e) => e.preventDefault()}
        className="fixed inset-0 z-50 w-full h-[100dvh] bg-[#EFE9DC] select-none print:hidden"
      >
        {/* FIXED TOP NAVIGATION BAR (NO RESERVED SPACE WHEN HIDDEN OR SCROLLED) */}
        <header
          style={headerStyle}
          className={`fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full origin-top-left [transform:scale(var(--vv-inv-scale,1))] z-40 bg-gradient-to-r from-[#0B1C31] via-[#122A48] to-[#0B1C31] border-b border-amber-400/35 shadow-[0_6px_22px_rgba(0,0,0,0.5)] transition-[transform,opacity] duration-250 ease-out will-change-transform ${
            topBarVisible
              ? 'translate-y-0 opacity-100 pointer-events-auto'
              : '-translate-y-full opacity-0 pointer-events-none'
          }`}
        >
          <div className="w-full h-14 sm:h-16 px-2 sm:px-4 app-bar-safe-x flex items-center justify-between gap-2">
            {/* Left: Back + Title */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={onClose}
                aria-label="Back to Chapter"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors active:scale-95"
              >
                <ArrowLeft className="w-5 h-5 stroke-[2.3]" aria-hidden="true" />
              </button>

              <div className="min-w-0">
                <div className="text-[10.5px] sm:text-xs font-extrabold tracking-wider text-amber-300 uppercase truncate leading-tight">
                  TEXT BOOK · PART - {doc.partNumber}
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate leading-tight">
                  {doc.partTitle}
                </div>
              </div>
            </div>

            {/* Right: Content Filter Popup Icon + Offline Save + Category Switcher Menu + Theme Color */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setFilterPopupOpen(true);
                }}
                aria-expanded={filterPopupOpen}
                aria-haspopup="dialog"
                aria-label="Open Content Filter Menu"
                title="Filter Content: ALL, Theory, Questions, Concepts, Examples, Ask Revision"
                className={`relative min-w-[40px] min-h-[40px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors active:scale-95 ${
                  filterPopupOpen || contentFilter !== 'all'
                    ? 'bg-cyan-400 border-cyan-200 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.4)]'
                    : 'bg-cyan-400/15 hover:bg-cyan-400/25 border-cyan-400/45 text-cyan-200'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4 sm:w-[18px] sm:h-[18px] stroke-[2.3]" aria-hidden="true" />
                {contentFilter !== 'all' && !filterPopupOpen && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 border border-[#0B1C31]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={handleToggleOfflineSave}
                disabled={isSavingOffline}
                aria-pressed={isOfflineSaved}
                title={
                  isOfflineSaved
                    ? 'App ke andar Offline saved hai (Gallery mein nahi)'
                    : 'App ke andar Offline padhne ke liye save karein'
                }
                aria-label={
                  isOfflineSaved ? 'Saved Offline inside app' : 'Save Offline inside app'
                }
                className={`min-h-[38px] px-2 sm:px-3 rounded-xl border text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors active:scale-95 ${
                  isOfflineSaved
                    ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200 hover:bg-emerald-500/30'
                    : 'bg-white/10 border-white/20 text-slate-100 hover:bg-white/20'
                }`}
              >
                {isOfflineSaved ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" aria-hidden="true" />
                ) : (
                  <CloudDownload className="w-4 h-4 shrink-0 text-amber-300" aria-hidden="true" />
                )}
                <span className="hidden min-[440px]:inline">
                  {isOfflineSaved ? 'Offline' : 'Save Offline'}
                </span>
              </button>

              <TopBarColorButton
                barKey="study:textbook-reader"
                barLabel="Text Book Top Bar"
                previewTitle={`PART - ${doc.partNumber}`}
              />

              {/* Category Switcher Dropdown Icon */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Open Chapter Categories Menu"
                  className={`min-w-[40px] min-h-[40px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors active:scale-95 ${
                    menuOpen
                      ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                      : 'bg-amber-400/15 hover:bg-amber-400/25 border-amber-400/50 text-amber-300'
                  }`}
                >
                  <LayoutGrid className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="Text Book Categories & Reader Options"
                    className="absolute right-0 top-12 sm:top-14 w-[min(86vw,290px)] rounded-2xl bg-[#0F1B2E] border-2 border-amber-400/65 shadow-[0_20px_48px_rgba(0,0,0,0.75)] p-2.5 space-y-2 z-50"
                  >
                    <div className="px-2 pt-1 pb-1.5 border-b border-white/10 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold tracking-wider text-amber-300 uppercase">
                        Direct Switch
                      </span>
                      <span className="font-mono-tabular text-[10px] font-bold text-slate-400">
                        Page {activePage} / 3
                      </span>
                    </div>

                    <div className="space-y-1">
                      {categoryOptions.map((opt) => {
                        const meta = getCategoryMeta(opt.id);
                        const OptIcon = meta.Icon;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpen(false);
                              onSelectCategory(opt.id);
                            }}
                            className="w-full px-2.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/12 border border-white/10 hover:border-amber-400/45 flex items-center gap-2.5 text-left cursor-pointer transition-colors"
                          >
                            <span
                              className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${meta.iconClass}`}
                            >
                              <OptIcon className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-white tracking-wide truncate">
                                {opt.label}
                              </div>
                              <div className="text-[10.5px] text-slate-400 truncate">
                                {meta.desc}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Reading Font Size Control */}
                    <div className="pt-1.5 border-t border-white/10 space-y-1.5">
                      <div className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        Text Size
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'normal', label: 'A' },
                            { id: 'large', label: 'A+' },
                            { id: 'xlarge', label: 'A++' },
                          ] as const
                        ).map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => setFontScale(sz.id)}
                            className={`py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer transition-colors ${
                              fontScale === sz.id
                                ? 'bg-amber-400 text-slate-950 border-amber-200'
                                : 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/10'
                            }`}
                          >
                            {sz.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* App-Private Offline Status Note */}
                    <div className="pt-1.5 border-t border-white/10 px-2 pb-0.5 flex items-center justify-between gap-2 text-[10.5px] text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>
                          {isOfflineSaved
                            ? 'Saved Offline (App Only)'
                            : 'No Gallery Download'}
                        </span>
                      </span>
                      {isOfflineSaved && (
                        <button
                          type="button"
                          onClick={handleToggleOfflineSave}
                          aria-label="Remove Offline Copy"
                          className="text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer font-bold"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* FULL-SCREEN 100% WIDTH SCROLLABLE TEXTBOOK PAGES */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onClick={handleContentClick}
          className="w-full h-full overflow-y-auto overflow-x-hidden bg-[#EFE9DC] cursor-pointer"
        >
          {/* Spacer collapses smoothly when hidden or scrolled so zero top gap is reserved */}
          <div
            aria-hidden="true"
            className={`w-full transition-[height] duration-200 ease-out shrink-0 ${
              showTopSpacer ? 'h-14 sm:h-16' : 'h-0'
            }`}
          />

          <main className="w-full space-y-2.5 sm:space-y-4 pb-6">
            {/* Active Filter Banner (shown whenever user filters away from ALL) */}
            {contentFilter !== 'all' && (
              <div className="w-full bg-[#0F2942] border-b border-amber-400/45 px-3.5 sm:px-8 lg:px-14 py-2.5 flex flex-wrap items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2 min-w-0">
                  <SlidersHorizontal className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                  <span className="text-xs sm:text-sm font-extrabold tracking-wide text-amber-200 truncate">
                    {FILTER_META[contentFilter].label}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFilterPopupOpen(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-bold text-white cursor-pointer"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectFilter('all');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-[11px] font-extrabold text-slate-950 cursor-pointer"
                  >
                    Show ALL
                  </button>
                </div>
              </div>
            )}

            {/* MODE 1: ALL (Original 3-page complete Hinglish Text Book) */}
            {contentFilter === 'all' &&
              doc.pages.map((page) => (
                <article
                  key={page.pageNumber}
                  data-textbook-page={page.pageNumber}
                  className="w-full bg-[#FFFDF7] text-[#1C1917] border-y border-stone-300/90 shadow-[0_2px_10px_rgba(28,25,23,0.06)] flex flex-col"
                >
                  {/* Classic Textbook Running Header */}
                  <div className="w-full px-3.5 sm:px-8 lg:px-14 py-2.5 border-b border-stone-300/80 bg-[#FBF7ED] flex items-center justify-between gap-2 text-[10.5px] sm:text-xs font-bold tracking-wide text-stone-600">
                    <span className="uppercase text-[#0F2F52] truncate">
                      {doc.subjectName} · {doc.chapterName}
                    </span>
                    <span className="font-mono-tabular text-[#92400E] shrink-0 uppercase">
                      Page {page.pageNumber} / 3
                    </span>
                  </div>

                  {/* Page Body — 100% width with clean book margins */}
                  <div className="w-full max-w-4xl mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-7 space-y-4 sm:space-y-5">
                    {page.pageNumber === 1 && (
                      <header className="pb-4 border-b-2 border-[#0F2942] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#92400E]">
                            TEXT BOOK · PART - {doc.partNumber}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-stone-500">
                            <Lock className="w-3 h-3 text-[#0F2F52]" />
                            <span>In-App Offline Edition</span>
                          </span>
                        </div>
                        <h1 className="text-[22px] sm:text-[28px] font-extrabold text-[#0F2942] leading-tight">
                          {doc.partTitle}
                        </h1>
                        <p className="text-xs sm:text-sm font-medium text-stone-600 leading-relaxed">
                          {doc.editionNote} — Technical Terms English में और सहायक व्याख्या सरल हिंदी में।
                        </p>
                      </header>
                    )}

                    {page.pageNumber > 1 && (
                      <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-stone-500">
                        {page.runningLabel}
                      </div>
                    )}

                    {page.blocks.map((block, bIdx) => renderBlock(block, bIdx))}
                  </div>

                  {/* Classic Textbook Running Footer */}
                  <footer className="w-full px-3.5 sm:px-8 lg:px-14 py-2.5 border-t border-stone-300/80 bg-[#FBF7ED] flex items-center justify-between gap-2 text-[10.5px] sm:text-xs text-stone-500">
                    <span className="font-semibold truncate">
                      BHARTEA TEXT BOOK · PART - {doc.partNumber}
                    </span>
                    <span className="inline-flex items-center gap-2 shrink-0 font-mono-tabular font-bold text-[#0F2F52]">
                      {isOfflineSaved && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-sans">
                          <Check className="w-3 h-3" aria-hidden="true" />
                          Offline
                        </span>
                      )}
                      <span>{page.pageNumber} / 3</span>
                    </span>
                  </footer>
                </article>
              ))}

            {/* MODE 2: THEORY ONLY */}
            {contentFilter === 'theory' &&
              theoryPages.map((page) => (
                <article
                  key={page.pageNumber}
                  data-textbook-page={page.pageNumber}
                  className="w-full bg-[#FFFDF7] text-[#1C1917] border-y border-stone-300/90 shadow-[0_2px_10px_rgba(28,25,23,0.06)] flex flex-col"
                >
                  <div className="w-full px-3.5 sm:px-8 lg:px-14 py-2.5 border-b border-stone-300/80 bg-[#FBF7ED] flex items-center justify-between gap-2 text-[10.5px] sm:text-xs font-bold tracking-wide text-stone-600">
                    <span className="uppercase text-[#0F2F52] truncate">
                      THEORY ONLY · {doc.chapterName}
                    </span>
                    <span className="font-mono-tabular text-[#92400E] shrink-0 uppercase">
                      Page {page.pageNumber} / 3
                    </span>
                  </div>
                  <div className="w-full max-w-4xl mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-7 space-y-4 sm:space-y-5">
                    {page.blocks.map((block, bIdx) => renderBlock(block, bIdx))}
                  </div>
                </article>
              ))}

            {/* MODE 3: QUESTIONS ONLY */}
            {contentFilter === 'questions' && (
              <article className="w-full bg-[#FFFDF7] text-[#1C1917] border-y border-stone-300/90 shadow-[0_2px_10px_rgba(28,25,23,0.06)]">
                <div className="w-full max-w-4xl mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-7 space-y-5">
                  <header className="pb-3.5 border-b-2 border-[#0F2942] space-y-1">
                    <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#92400E]">
                      QUESTIONS ONLY · PART - {doc.partNumber}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2942]">
                      {doc.chapterName} — Practice & Concept Checks
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600">
                      नीचे दिए गए सभी प्रश्नों को हल करें; सही उत्तर और व्याख्या तुरंत दिखाई देगी।
                    </p>
                  </header>

                  {textbookCheckQuestions.length > 0 && (
                    <div className="space-y-3.5">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#0F2F52]">
                        Textbook Concept Checks ({textbookCheckQuestions.length})
                      </div>
                      {textbookCheckQuestions.map((entry, idx) => (
                        <React.Fragment key={entry.key}>
                          {renderBlock(entry.block, idx)}
                        </React.Fragment>
                      ))}
                    </div>
                  )}

                  {chapter.questions.length > 0 && (
                    <div className="space-y-3.5 pt-2">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#0F2F52]">
                        Chapter Practice Questions ({chapter.questions.length})
                      </div>
                      {chapter.questions.map((q, qIdx) => {
                        const ansKey = `chapter-q-${q.id}`;
                        const picked = selectedAnswers[ansKey];
                        const answered = picked !== undefined;
                        return (
                          <div
                            key={q.id}
                            className="rounded-lg border border-[#0F2942]/25 bg-[#F8FAFC] p-3.5 sm:p-4 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#0F2F52] uppercase tracking-wider">
                              <span>Question {qIdx + 1}</span>
                              {q.formulaHint && (
                                <span className="font-mono-tabular text-[11px] font-bold text-[#92400E] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded normal-case">
                                  {q.formulaHint}
                                </span>
                              )}
                            </div>
                            <p className="text-[14px] sm:text-[15px] font-bold text-[#111827] leading-relaxed">
                              {renderRichHinglishText(q.prompt)}
                            </p>
                            <div className="grid grid-cols-1 gap-2">
                              {q.options.map((opt, optIdx) => {
                                const isCorrect = optIdx === q.correctIndex;
                                const isPicked = picked === optIdx;
                                let cls =
                                  'bg-white border-stone-300 text-stone-800 hover:border-[#0F2F52]';
                                if (answered) {
                                  if (isCorrect) {
                                    cls =
                                      'bg-emerald-50 border-emerald-600 text-emerald-900 font-bold';
                                  } else if (isPicked) {
                                    cls =
                                      'bg-rose-50 border-rose-500 text-rose-900';
                                  }
                                }
                                return (
                                  <button
                                    key={`${q.id}-${optIdx}`}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedAnswers((prev) => ({
                                        ...prev,
                                        [ansKey]: optIdx,
                                      }));
                                    }}
                                    className={`w-full px-3 py-2 rounded-md border text-left text-[13px] sm:text-[14px] transition-colors cursor-pointer ${cls}`}
                                  >
                                    <span className="font-mono-tabular font-bold mr-2">
                                      {String.fromCharCode(65 + optIdx)}.
                                    </span>
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                            {answered && (
                              <div className="rounded-md bg-emerald-50 border border-emerald-300 px-3 py-2 text-[12.5px] sm:text-[13.5px] text-emerald-950 leading-relaxed flex items-start gap-2">
                                <CheckCircle2
                                  className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{renderRichHinglishText(q.explanation)}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {totalQuestionsCount === 0 && (
                    <p className="text-sm text-stone-600 py-6 text-center">
                      Is part ke liye abhi koi question uplabdh nahi hai.
                    </p>
                  )}
                </div>
              </article>
            )}

            {/* MODE 4: IMPORTANT CONCEPT / FORMULA */}
            {contentFilter === 'concepts-formulas' && (
              <article className="w-full bg-[#FFFDF7] text-[#1C1917] border-y border-stone-300/90 shadow-[0_2px_10px_rgba(28,25,23,0.06)]">
                <div className="w-full max-w-4xl mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-7 space-y-4 sm:space-y-5">
                  <header className="pb-3.5 border-b-2 border-[#B45309] space-y-1">
                    <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#92400E]">
                      IMPORTANT CONCEPT / FORMULA · PART - {doc.partNumber}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2942]">
                      {doc.partTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600">
                      सभी मुख्य Definitions, Formula Boxes, Key Terms और Exam Traps एक जगह।
                    </p>
                  </header>

                  {doc.quickFormula && (
                    <div className="rounded-lg bg-[#FFF8E7] border-2 border-[#D9A441] px-4 py-3 space-y-1.5">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#92400E]">
                        Core Chapter Formula
                      </div>
                      <div className="font-mono-tabular text-sm sm:text-base font-extrabold text-[#1E1B18] text-center bg-white rounded border border-[#E6D5B3] px-3 py-2.5 overflow-x-auto no-scrollbar">
                        {doc.quickFormula}
                      </div>
                    </div>
                  )}

                  {conceptFormulaBlocks.map((entry, idx) => (
                    <div key={entry.key} className="space-y-1">
                      <div className="text-[10.5px] font-mono-tabular font-bold uppercase tracking-wider text-stone-500">
                        From Page {entry.pageNumber}
                      </div>
                      {renderBlock(entry.block, idx)}
                    </div>
                  ))}
                </div>
              </article>
            )}

            {/* MODE 5: EXTRA SOLVED EXAMPLES */}
            {contentFilter === 'extra-examples' && (
              <article className="w-full bg-[#FFFDF7] text-[#1C1917] border-y border-stone-300/90 shadow-[0_2px_10px_rgba(28,25,23,0.06)]">
                <div className="w-full max-w-4xl mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-7 space-y-5">
                  <header className="pb-3.5 border-b-2 border-[#065F46] space-y-1">
                    <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#065F46]">
                      EXTRA SOLVED EXAMPLES · PART - {doc.partNumber}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2942]">
                      {doc.partTitle} — Step-by-Step Numericals
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600">
                      Textbook Examples और Extra Exam-Level Solved Examples (हल सहित)।
                    </p>
                  </header>

                  {textbookExamples.length > 0 && (
                    <div className="space-y-3.5">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#065F46]">
                        In-Chapter Solved Examples ({textbookExamples.length})
                      </div>
                      {textbookExamples.map((entry, idx) => (
                        <React.Fragment key={entry.key}>
                          {renderBlock(entry.block, idx)}
                        </React.Fragment>
                      ))}
                    </div>
                  )}

                  {extraExamplesList.length > 0 && (
                    <div className="space-y-3.5 pt-2">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#065F46]">
                        Extra Solved Examples ({extraExamplesList.length})
                      </div>
                      {extraExamplesList.map((ex, idx) => (
                        <React.Fragment key={`extra-${ex.number}-${idx}`}>
                          {renderBlock(ex, idx + 50)}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            )}

            {/* MODE 6: ASK REVISION (Linked to chapter Ask Revision + Topic-wise Q&A with written answers) */}
            {contentFilter === 'ask-revision' && (
              <article className="w-full bg-[#FFFDF7] text-[#1C1917] border-y border-stone-300/90 shadow-[0_2px_10px_rgba(28,25,23,0.06)]">
                <div className="w-full max-w-4xl mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-7 space-y-5">
                  <header className="pb-4 border-b-2 border-[#9F1239] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9F1239]">
                        ASK REVISION · LINKED EDITION
                      </div>
                      <span className="font-mono-tabular text-[11px] font-bold text-[#0F2F52] bg-[#EFF5FB] border border-[#0F2F52]/20 px-2 py-0.5 rounded">
                        {topicAskRevisionList.length} Topic Q&A
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2942]">
                      {doc.partTitle} — Active Recall Questions & Written Answers
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                      हर topic को question format में दिया गया है ताकि student पहले खुद जवाब सोचे, फिर नीचे लिखा हुआ पूरा उत्तर (Written Answer) देखकर verify करे।
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {hasAskRevisionTab && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCategory('ask-revision');
                          }}
                          className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#0F2942] hover:bg-[#16395c] text-amber-200 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                          <span>
                            Open Full ASK REVISION Deck
                            {typeof linkedRevisionCount === 'number'
                              ? ` (${linkedRevisionCount})`
                              : ''}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleAllAskAnswers();
                        }}
                        className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#FFF1F2] hover:bg-[#FFE4E6] border border-[#FDA4AF] text-[#9F1239] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        {allAskAnswersRevealed ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Hide All Answers</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Show All Answers</span>
                          </>
                        )}
                      </button>
                    </div>
                  </header>

                  <div className="space-y-4">
                    {topicAskRevisionList.map((item, idx) => {
                      const isAnswerOpen = Boolean(revealedAnswerIds[item.id]);
                      const isHintOpen = Boolean(shownHintIds[item.id]);
                      return (
                        <section
                          key={item.id}
                          className="rounded-xl border border-[#0F2942]/20 bg-white shadow-[0_1px_4px_rgba(0,0,0,0.04)] overflow-hidden"
                        >
                          <div className="bg-[#F4F7FA] border-b border-stone-200 px-3.5 sm:px-4 py-2 flex items-center justify-between gap-2">
                            <span className="text-[11px] sm:text-xs font-extrabold text-[#0F2942] uppercase tracking-wide truncate">
                              Topic {idx + 1} · {item.topic}
                            </span>
                            <span className="text-[10.5px] font-bold text-[#9F1239] shrink-0">
                              Q{idx + 1}
                            </span>
                          </div>

                          <div className="p-3.5 sm:p-4 space-y-3">
                            <p className={`${bodyTextClass} font-bold text-[#111827]`}>
                              {renderRichHinglishText(item.question)}
                            </p>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShownHintIds((prev) => ({
                                    ...prev,
                                    [item.id]: !prev[item.id],
                                  }));
                                }}
                                className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[#92400E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{isHintOpen ? 'Hide Hint' : 'Hint (संकेत)'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRevealedAnswerIds((prev) => ({
                                    ...prev,
                                    [item.id]: !prev[item.id],
                                  }));
                                }}
                                className={`px-3 py-1.5 rounded-lg border text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                                  isAnswerOpen
                                    ? 'bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700'
                                    : 'bg-[#EFF5FB] border-[#0F2F52]/30 text-[#0F2F52] hover:bg-[#E1EEF9]'
                                }`}
                              >
                                {isAnswerOpen ? (
                                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>
                                  {isAnswerOpen
                                    ? 'Hide Answer (उत्तर छुपाएं)'
                                    : 'Show Answer (उत्तर देखें)'}
                                </span>
                              </button>
                            </div>

                            {isHintOpen && (
                              <div className="rounded-lg bg-[#FFF8E7] border-l-4 border-l-[#B45309] border border-[#FCD34D]/70 px-3 py-2 text-[12.5px] sm:text-[13.5px] text-[#44403C] leading-relaxed">
                                <strong className="text-[#92400E]">Hint: </strong>
                                {renderRichHinglishText(item.hint)}
                              </div>
                            )}

                            {isAnswerOpen && (
                              <div className="rounded-lg bg-[#ECFDF5] border-l-4 border-l-[#047857] border border-[#6EE7B7]/80 px-3.5 py-3 space-y-1">
                                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#065F46]">
                                  Written Answer (लिखित उत्तर)
                                </div>
                                <p className={`${bodyTextClass} text-[#14261E]`}>
                                  {renderRichHinglishText(item.writtenAnswer)}
                                </p>
                              </div>
                            )}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </div>
              </article>
            )}
          </main>
        </div>

        {/* PERSISTENT 6-CATEGORY FILTER POPUP (Closes ONLY on outside click, Close X, or Escape) */}
        {filterPopupOpen &&
          createPortal(
            <div
              role="presentation"
              onClick={() => setFilterPopupOpen(false)}
              className="fixed inset-0 z-[9990] bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Text Book Content Categories"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-2xl bg-[#0D1A2D] border-2 border-cyan-400/55 shadow-[0_24px_60px_rgba(0,0,0,0.8)] overflow-hidden text-white"
              >
                <div className="px-4 py-3.5 bg-gradient-to-r from-[#0B1C31] to-[#132C4A] border-b border-white/10 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold tracking-wider text-cyan-300 uppercase">
                      Text Book View Mode
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">
                      Bahar click karein ya Close (X) dabayein band karne ke liye
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFilterPopupOpen(false)}
                    aria-label="Close popup"
                    className="min-w-[36px] min-h-[36px] rounded-xl bg-white/10 hover:bg-rose-500/25 border border-white/15 hover:border-rose-400/60 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
                  >
                    <X className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  </button>
                </div>

                <div className="p-3 space-y-1.5 max-h-[70dvh] overflow-y-auto">
                  {filterOptions.map((opt) => {
                    const isSelected = contentFilter === opt.id;
                    const OptIcon = opt.Icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectFilter(opt.id)}
                        aria-pressed={isSelected}
                        className={`w-full px-3 py-2.5 rounded-xl border flex items-center gap-3 text-left cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-cyan-400/20 border-cyan-300 shadow-[0_0_0_1px_rgba(103,232,249,0.35)]'
                            : 'bg-white/5 hover:bg-white/10 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${opt.accent}`}
                        >
                          <OptIcon className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs sm:text-[13px] font-extrabold text-white tracking-wide truncate">
                              {opt.label}
                            </span>
                            <span className="font-mono-tabular text-[10px] font-bold text-slate-300 bg-white/10 px-1.5 py-0.5 rounded shrink-0">
                              {opt.countLabel}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {opt.desc}
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-cyan-300 shrink-0 stroke-[3]" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="px-4 py-2.5 bg-[#091423] border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="truncate">
                    Active:{' '}
                    <strong className="text-amber-300">
                      {FILTER_META[contentFilter].shortLabel}
                    </strong>
                  </span>
                  {contentFilter === 'ask-revision' && hasAskRevisionTab ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFilterPopupOpen(false);
                        onSelectCategory('ask-revision');
                      }}
                      className="text-cyan-300 hover:text-cyan-200 font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <span>Open Linked Deck</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setFilterPopupOpen(false)}
                      className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer shrink-0"
                    >
                      Close
                    </button>
                  )}
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* Toast Notification */}
        {toastMsg && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,380px)] rounded-xl bg-[#0F1B2E] border border-amber-400/70 px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-xs font-bold text-amber-100 shadow-2xl"
          >
            <span>{toastMsg}</span>
            <button
              type="button"
              onClick={() => setToastMsg(null)}
              aria-label="Close message"
              className="text-amber-300 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  }
);

TextbookReaderView.displayName = 'TextbookReaderView';
