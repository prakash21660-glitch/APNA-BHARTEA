import {
  BookOpen,
  CheckCircle2,
  FileDown,
  FileUp,
  Headphones,
  Pause,
  Radio,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { getBookReaderContent } from '../data/bookReaderContent';
import { DEFAULT_STORE_BOOKS, LEGACY_LIBRARY_BOOKS } from '../data/storeBooks';
import { AppProgressState, BookPracticeQuestion } from '../types';
import {
  bookAudioEngine,
  BookAudioSnapshot,
  NarrationBlock,
} from '../utils/bookAudioEngine';
import { downloadBookAsPdf } from '../utils/classroomNotesPdf';
import {
  dataUrlToUint8Array,
  getBookPdfFromDb,
  saveBookPdfToDb,
  uint8ArrayToPdfBlobUrl,
} from '../utils/pdfStorage';

import { lazyWithRetry } from '../utils/network';

const PdfCanvasViewer = lazyWithRetry(() =>
  import('./PdfCanvasViewer').then((m) => ({ default: m.PdfCanvasViewer }))
);

interface ReadLearnViewProps {
  bookId: string;
  progress: AppProgressState;
  topBarVisible: boolean;
  menuOpen: boolean;
  onSubScreenChange?: (subId: string | null) => void;
  onCloseMenu: () => void;
  onShowTopBar: (visible: boolean) => void;
  onAudioPlayingChange: (playing: boolean) => void;
  onEarnCoins: (amount: number) => void;
}

export const ReadLearnView: React.FC<ReadLearnViewProps> = ({
  bookId,
  progress,
  topBarVisible,
  menuOpen,
  onSubScreenChange,
  onCloseMenu,
  onShowTopBar,
  onAudioPlayingChange,
  onEarnCoins,
}) => {
  const resolvedBook = useMemo(() => {
    const allBooks = [
      ...progress.customStoreBooks,
      ...DEFAULT_STORE_BOOKS,
      ...LEGACY_LIBRARY_BOOKS,
    ];
    const storeBook = allBooks.find((b) => b.id === bookId);
    const meta = progress.purchasedBooksMeta[bookId];
    if (storeBook) {
      return {
        title: storeBook.title || meta?.title,
        author: storeBook.author || meta?.author,
        category: storeBook.category || meta?.category,
        summary: storeBook.summary || meta?.summary,
        contentPreview: storeBook.contentPreview || meta?.contentPreview,
        coverImage:
          storeBook.coverImages?.[0] ||
          storeBook.coverImageUrl ||
          meta?.coverImage,
        coverImages: storeBook.coverImages,
        pdfDataUrl: storeBook.pdfDataUrl || meta?.pdfDataUrl,
        storySections: storeBook.storySections || meta?.storySections,
        practiceQuestions:
          storeBook.practiceQuestions || meta?.practiceQuestions,
      };
    }
    return {
      title: meta?.title || 'Bhartea Book',
      author: meta?.author || 'Bhartea',
      category: meta?.category || 'Study Guide',
      summary: meta?.summary || '',
      contentPreview: meta?.contentPreview || '',
      coverImage: meta?.coverImage,
      coverImages: meta?.coverImage ? [meta.coverImage] : undefined,
      pdfDataUrl: meta?.pdfDataUrl,
      storySections: meta?.storySections,
      practiceQuestions: meta?.practiceQuestions,
    };
  }, [bookId, progress.customStoreBooks, progress.purchasedBooksMeta]);

  const {
    title,
    author,
    category,
    summary,
    contentPreview,
    coverImage,
    coverImages,
    pdfDataUrl,
    storySections,
    practiceQuestions,
  } = resolvedBook;

  const readerContent = useMemo(
    () =>
      getBookReaderContent({
        bookId,
        title,
        author,
        category,
        summary,
        contentPreview,
        coverImages,
        storySections,
        practiceQuestions,
      }),
    [
      bookId,
      title,
      author,
      category,
      summary,
      contentPreview,
      coverImages,
      storySections,
      practiceQuestions,
    ]
  );

  const [audioSnap, setAudioSnap] = useState<BookAudioSnapshot>(() =>
    bookAudioEngine.getSnapshot()
  );
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [rewardedQIds, setRewardedQIds] = useState<Record<string, boolean>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pdfTextLarge, setPdfTextLarge] = useState(false);
  const [attachedPdfBytes, setAttachedPdfBytes] = useState<Uint8Array | null>(null);

  useEffect(() => {
    if (practiceOpen) {
      onSubScreenChange?.('read-learn-practice');
    } else if (menuOpen) {
      onSubScreenChange?.('read-learn-menu');
    } else {
      onSubScreenChange?.(null);
    }
  }, [menuOpen, onSubScreenChange, practiceOpen]);

  const lastScrollYRef = useRef<number>(0);
  const lastVvTopRef = useRef<number>(0);
  const lastScrollTimeRef = useRef<number>(0);
  const isScrollingRef = useRef<boolean>(false);
  const scrollStopTimerRef = useRef<number | null>(null);
  const wasScrollingAtPointerDownRef = useRef<boolean>(false);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const ignoreNextTapRef = useRef<boolean>(false);
  const topBarVisibleRef = useRef<boolean>(topBarVisible);
  topBarVisibleRef.current = topBarVisible;

  // Load any attached PDF from IndexedDB or inline pdfDataUrl
  useEffect(() => {
    let active = true;
    setAttachedPdfBytes(null);

    getBookPdfFromDb(bookId).then((dbBytes) => {
      if (!active) return;
      if (dbBytes && dbBytes.length > 0) {
        setAttachedPdfBytes(dbBytes);
        return;
      }
      if (pdfDataUrl) {
        const inlineBytes = dataUrlToUint8Array(pdfDataUrl);
        if (inlineBytes && inlineBytes.length > 0) {
          setAttachedPdfBytes(inlineBytes);
        }
      }
    });

    return () => {
      active = false;
    };
  }, [bookId, pdfDataUrl]);

  const structuredBlocks = useMemo<NarrationBlock[]>(() => {
    const blocks: NarrationBlock[] = [{ text: title, kind: 'title' }];
    if (summary) blocks.push({ text: summary, kind: 'body' });
    for (const sec of readerContent.sections) {
      if (sec.heading) blocks.push({ text: sec.heading, kind: 'heading' });
      for (const p of sec.paragraphs) {
        if (p) blocks.push({ text: p, kind: 'body' });
      }
    }
    return blocks;
  }, [title, summary, readerContent.sections]);

  const narrationLines = useMemo(
    () => structuredBlocks.map((b) => b.text),
    [structuredBlocks]
  );

  useEffect(() => {
    const unsub = bookAudioEngine.subscribe((snap) => {
      setAudioSnap(snap);
      onAudioPlayingChange(snap.activeBookId === bookId && snap.isPlaying);
    });
    return () => {
      unsub();
      bookAudioEngine.handleLeaveScreen();
      onAudioPlayingChange(false);
    };
  }, [bookId, onAudioPlayingChange]);

  // Auto-hide top navigation bar when scrolling/panning down; show again at very top
  useEffect(() => {
    lastScrollYRef.current = window.scrollY;
    lastVvTopRef.current = window.visualViewport?.offsetTop ?? 0;

    const handleScroll = () => {
      const currentY = window.scrollY;
      const vvTop = window.visualViewport?.offsetTop ?? 0;
      const scale = window.visualViewport?.scale ?? 1;
      const prevY = lastScrollYRef.current;
      const prevVvTop = lastVvTopRef.current;

      if (Math.abs(currentY - prevY) > 0.5 || Math.abs(vvTop - prevVvTop) > 0.5) {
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

      if (currentY <= 6 && vvTop <= 4 && scale <= 1.05) {
        onShowTopBar(true);
      } else if (
        (currentY > 24 && currentY > prevY + 4) ||
        (scale > 1.05 && vvTop > prevVvTop + 4)
      ) {
        onShowTopBar(false);
        onCloseMenu();
      }
      lastScrollYRef.current = currentY;
      lastVvTopRef.current = vvTop;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('scroll', handleScroll, { passive: true });
    }
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (vv) {
        vv.removeEventListener('scroll', handleScroll);
      }
      if (scrollStopTimerRef.current !== null) {
        window.clearTimeout(scrollStopTimerRef.current);
        scrollStopTimerRef.current = null;
      }
    };
  }, [onShowTopBar, onCloseMenu]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const isThisAudioPlaying =
    audioSnap.activeBookId === bookId && audioSnap.isPlaying;

  const handleToggleAudio = () => {
    bookAudioEngine.togglePlay({
      bookId,
      title,
      author,
      artworkUrl: coverImage,
      narrationLines,
      structuredBlocks,
    });
  };

  const handleToggleBackgroundPlay = () => {
    const next = bookAudioEngine.toggleBackgroundPlay();
    setToastMsg(
      next
        ? 'Background Audio ON — App minimize karne par bhi voice chalti rahegi'
        : 'Background Audio OFF — App band karne par voice ruk jayegi'
    );
  };

  const handleDownloadPdf = async () => {
    if (attachedPdfBytes) {
      const url = uint8ArrayToPdfBlobUrl(attachedPdfBytes);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'bhartea-book'
      }.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setToastMsg('Attached PDF downloaded successfully.');
      return;
    }

    setToastMsg('Visual PDF (Images + 15 Pages) तैयार हो रहा है...');
    try {
      await downloadBookAsPdf({
        title,
        author,
        category,
        summary,
        coverImage,
        sections: readerContent.sections,
        practiceQuestions: readerContent.practiceQuestions,
        pdfDataUrl,
      });
      setToastMsg('Detailed Visual PDF (Images सहित) डाउनलोड हो गया!');
    } catch {
      setToastMsg('PDF तैयार करने में समस्या आई। कृपया पुनः प्रयास करें।');
    }
  };

  const handleAttachPdfFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      await saveBookPdfToDb(bookId, bytes);
      setAttachedPdfBytes(bytes);
      onCloseMenu();
      setToastMsg(`PDF attached: ${file.name}`);
    } catch {
      setToastMsg('PDF attach karne mein samasya aayi.');
    }
  };

  const handleAnswerQuestion = (
    question: BookPracticeQuestion,
    optionIndex: number
  ) => {
    if (selectedAnswers[question.id] !== undefined) return;
    setSelectedAnswers((prev) => ({ ...prev, [question.id]: optionIndex }));
    if (optionIndex === question.correctIndex && !rewardedQIds[question.id]) {
      setRewardedQIds((prev) => ({ ...prev, [question.id]: true }));
      onEarnCoins(5);
    }
  };

  const handleReadingTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length > 1) {
      ignoreNextTapRef.current = true;
    }
  };

  const handleReadingPointerDown = (e: React.PointerEvent) => {
    if (!e.isPrimary) {
      ignoreNextTapRef.current = true;
      return;
    }
    wasScrollingAtPointerDownRef.current =
      isScrollingRef.current ||
      performance.now() - lastScrollTimeRef.current < 280;
    ignoreNextTapRef.current = false;
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleReadingPointerMove = (e: React.PointerEvent) => {
    if (!pointerDownPosRef.current) return;
    const dx = e.clientX - pointerDownPosRef.current.x;
    const dy = e.clientY - pointerDownPosRef.current.y;
    if (dx * dx + dy * dy > 100) {
      ignoreNextTapRef.current = true;
    }
  };

  const handleScreenTap = (e?: React.MouseEvent) => {
    if (e) {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a, label, input')) return;
    }
    const sel = window.getSelection?.()?.toString();
    if (sel && sel.length > 0) return;

    const recentlyScrolled =
      wasScrollingAtPointerDownRef.current ||
      isScrollingRef.current ||
      performance.now() - lastScrollTimeRef.current < 280;
    wasScrollingAtPointerDownRef.current = false;
    if (recentlyScrolled) {
      ignoreNextTapRef.current = false;
      return;
    }

    if (ignoreNextTapRef.current) {
      ignoreNextTapRef.current = false;
      return;
    }

    if (menuOpen) {
      onCloseMenu();
      return;
    }

    onShowTopBar(!topBarVisibleRef.current);
  };

  return (
    <div className="min-h-screen w-full p-0 m-0 bg-[#FAF8F2]">
      {/* CENTER TOP-BAR ICON OPTIONS DROPDOWN (Zoom-Safe Anchoring to VisualViewport) */}
      {menuOpen && (
        <>
          <div
            className="fixed inset-x-0 top-14 sm:top-16 bottom-0 z-40 bg-black/30"
            onClick={onCloseMenu}
            aria-hidden="true"
          />

          <div className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full h-0 origin-top-left [transform:scale(var(--vv-inv-scale,1))] z-50">
            <div
              role="dialog"
              aria-label="Book Study Options"
              onClick={(e) => e.stopPropagation()}
              className="absolute top-16 sm:top-[68px] left-1/2 -translate-x-1/2 w-[min(92vw,340px)] max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-2xl bg-[#162244] border-2 border-amber-400/75 shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-3 space-y-2"
            >
            {/* 1. Audio Option */}
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={handleToggleAudio}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2.5 text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  isThisAudioPlaying
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-[#141A2C] hover:bg-[#1B233B] border-white/10 text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {isThisAudioPlaying ? (
                    <Pause className="w-4 h-4 text-emerald-300 shrink-0" />
                  ) : (
                    <Headphones className="w-4 h-4 text-amber-300 shrink-0" />
                  )}
                  <span>{isThisAudioPlaying ? 'Pause Audio' : 'Play Audio'}</span>
                </span>
                <span className="text-[10px] font-semibold text-amber-200/80 uppercase tracking-wider">
                  Natural Voice
                </span>
              </button>

              {/* Compact Natural Reading Speed Selector */}
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { rate: 0.9, label: 'Calm 0.9x' },
                  { rate: 1.0, label: 'Natural 1x' },
                  { rate: 1.1, label: 'Fast 1.1x' },
                ].map((opt) => {
                  const active = Math.abs(audioSnap.playbackRate - opt.rate) < 0.03;
                  return (
                    <button
                      key={opt.rate}
                      type="button"
                      onClick={() => bookAudioEngine.setPlaybackRate(opt.rate)}
                      className={`py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-[#101627] hover:bg-[#18213A] text-slate-300 border-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Background Audio Setting */}
            <button
              type="button"
              onClick={handleToggleBackgroundPlay}
              aria-pressed={audioSnap.backgroundPlay}
              className={`w-full min-h-[44px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                audioSnap.backgroundPlay
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-[#141A2C] hover:bg-[#1B233B] border-white/10 text-slate-200'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Radio
                  className={`w-4 h-4 shrink-0 ${
                    audioSnap.backgroundPlay
                      ? 'text-emerald-300 animate-pulse'
                      : 'text-slate-400'
                  }`}
                />
                <span>Background Audio</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                  audioSnap.backgroundPlay
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {audioSnap.backgroundPlay ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* 3. PDF Download */}
            <button
              type="button"
              onClick={() => {
                handleDownloadPdf();
                onCloseMenu();
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#141A2C] hover:bg-[#1B233B] border border-white/10 text-cyan-200 text-xs sm:text-sm font-bold flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <FileDown className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>Download PDF</span>
            </button>

            {/* 4. Practice */}
            <button
              type="button"
              onClick={() => {
                setPracticeOpen(true);
                onCloseMenu();
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#141A2C] hover:bg-[#1B233B] border border-white/10 text-amber-200 text-xs sm:text-sm font-bold flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <Target className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Practice Quiz</span>
            </button>

            {/* 5. Attach / Change Book PDF Directly */}
            <label className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-dashed border-amber-400/45 text-slate-200 text-xs sm:text-sm font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors">
              <span className="inline-flex items-center gap-2.5">
                <FileUp className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{attachedPdfBytes ? 'Replace PDF' : 'Upload PDF'}</span>
              </span>
              <input
                type="file"
                accept="application/pdf"
                onChange={handleAttachPdfFile}
                className="hidden"
              />
            </label>

            {!attachedPdfBytes && (
              <button
                type="button"
                onClick={() => setPdfTextLarge((prev) => !prev)}
                className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-slate-300 cursor-pointer"
              >
                {pdfTextLarge ? 'Font Size: Large (Tap for Normal)' : 'Font Size: Normal (Tap for Large)'}
              </button>
            )}
            </div>
          </div>
        </>
      )}

      {/* Brief Floating Toast Notice */}
      {toastMsg && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,360px)] rounded-xl bg-[#0D101B]/95 border border-emerald-400/60 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-emerald-200 shadow-2xl"
        >
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            aria-label="Close message"
            className="text-emerald-200 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* PRACTICE QUIZ MODAL OVERLAY */}
      {practiceOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Book Practice Quiz"
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-x-0 top-14 sm:top-16 bottom-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/45"
        >
          <div className="w-full max-w-2xl max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-2xl bg-gradient-to-b from-[#1A2544] to-[#131C34] border-2 border-amber-400/75 p-4 sm:p-5 space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  Book Practice Quiz (+5 Coins / Correct)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPracticeOpen(false)}
                aria-label="Close Practice"
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {readerContent.practiceQuestions.map((q, qIdx) => {
                const chosen = selectedAnswers[q.id];
                const answered = chosen !== undefined;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl bg-[#070A12] border border-white/10 p-3.5 sm:p-4 space-y-3"
                  >
                    <p className="text-xs sm:text-sm font-bold text-white leading-relaxed">
                      <span className="text-amber-300 font-mono-tabular mr-1.5">
                        Q{qIdx + 1}.
                      </span>
                      {q.prompt}
                    </p>

                    <div className="grid grid-cols-1 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const isCorrect = optIdx === q.correctIndex;
                        const isPicked = chosen === optIdx;
                        let cls =
                          'bg-[#0F1526] border-white/10 text-slate-200 hover:border-amber-400/55';
                        if (answered) {
                          if (isCorrect) {
                            cls =
                              'bg-emerald-500/20 border-emerald-400 text-emerald-200';
                          } else if (isPicked) {
                            cls =
                              'bg-rose-500/20 border-rose-400 text-rose-200';
                          }
                        }

                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={answered}
                            onClick={() => handleAnswerQuestion(q, optIdx)}
                            className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                          >
                            {String.fromCharCode(65 + optIdx)}. {opt}
                          </button>
                        );
                      })}
                    </div>

                    {answered && (
                      <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/35 px-3 py-2 text-xs text-emerald-200 flex items-start gap-2">
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{q.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 100% FULL-WIDTH PDF / STORY READING SURFACE (NO RESERVED TOP SPACE, NO SIDE GAPS) */}
      <main
        onTouchStart={handleReadingTouchStart}
        onPointerDown={handleReadingPointerDown}
        onPointerMove={handleReadingPointerMove}
        className="w-full p-0 m-0"
      >
        {attachedPdfBytes ? (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center text-xs text-slate-400">
                Loading PDF...
              </div>
            }
          >
            <PdfCanvasViewer
              pdfBytes={attachedPdfBytes}
              onContentClick={(e) => handleScreenTap(e)}
            />
          </Suspense>
        ) : (
          <div
            onClick={handleScreenTap}
            className="w-full min-h-screen bg-[#FAF8F2] text-slate-900 cursor-pointer"
          >
            {readerContent.sections.map((section, idx) => {
              const firstPara = section.paragraphs[0];
              const remainingParas = section.paragraphs.slice(1);

              return (
                <article
                  key={section.id}
                  className="w-full border-b border-stone-300 px-4 sm:px-8 py-6 sm:py-8 space-y-4"
                >
                  {/* Book Opening Header on Page 1 */}
                  {idx === 0 && (
                    <header className="space-y-2 border-b border-stone-300 pb-4">
                      {coverImage && (
                        <div className="w-full aspect-video rounded-xl overflow-hidden bg-slate-900 mb-3">
                          <img
                            src={coverImage}
                            alt={title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      {!coverImage && (
                        <div className="w-full aspect-video rounded-xl bg-slate-900 flex items-center justify-center text-amber-400 mb-3">
                          <BookOpen className="w-10 h-10" aria-hidden="true" />
                        </div>
                      )}
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                        {category} · {author}
                      </div>
                      <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 leading-snug">
                        {title}
                      </h1>
                      <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-medium">
                        {summary}
                      </p>

                      <div className="pt-2 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleDownloadPdf}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-900 hover:bg-amber-800 text-amber-50 font-bold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                        >
                          <FileDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Download Detailed PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleToggleAudio}
                          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            isThisAudioPlaying
                              ? 'bg-emerald-700 text-white border-emerald-800'
                              : 'bg-stone-200 hover:bg-stone-300 text-slate-900 border-stone-300'
                          }`}
                        >
                          {isThisAudioPlaying ? (
                            <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{isThisAudioPlaying ? 'Pause Audio' : 'Listen Audio'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPracticeOpen(true)}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-stone-200 hover:bg-stone-300 border border-stone-300 text-slate-900 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Apply Quiz</span>
                        </button>
                      </div>
                    </header>
                  )}

                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-stone-500">
                    <span className="font-extrabold text-amber-900 text-base sm:text-lg leading-snug">
                      {section.heading}
                    </span>
                    <span className="font-mono-tabular shrink-0">
                      Page {section.pageNumber} / {readerContent.sections.length}
                    </span>
                  </div>

                  {firstPara && (
                    <p
                      className={`text-slate-800 leading-relaxed ${
                        pdfTextLarge
                          ? 'text-base sm:text-lg'
                          : 'text-sm sm:text-base'
                      }`}
                    >
                      {firstPara}
                    </p>
                  )}

                  {section.illustrationUrl && (
                    <figure className="my-2 w-full rounded-xl overflow-hidden border border-stone-300 bg-slate-900">
                      <img
                        src={section.illustrationUrl}
                        alt={section.illustrationCaption || section.heading}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-auto max-h-[340px] object-contain mx-auto"
                      />
                      {section.illustrationCaption && (
                        <figcaption className="bg-stone-100 border-t border-stone-200 px-3 py-2 text-[11px] sm:text-xs font-semibold text-stone-700 text-center">
                          {section.illustrationCaption}
                        </figcaption>
                      )}
                    </figure>
                  )}

                  {remainingParas.map((para, pIdx) => (
                    <p
                      key={pIdx}
                      className={`text-slate-800 leading-relaxed ${
                        pdfTextLarge
                          ? 'text-base sm:text-lg'
                          : 'text-sm sm:text-base'
                      }`}
                    >
                      {para}
                    </p>
                  ))}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
