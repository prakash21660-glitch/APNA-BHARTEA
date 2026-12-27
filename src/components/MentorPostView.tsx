import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Home,
  LayoutGrid,
  ListOrdered,
  Menu,
  Pause,
  Share2,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';
import {
  buildPostConceptSvg,
  buildPostCoverSvg,
  LifePostCategory,
  LifePostSeed,
} from '../data/iitJeeLifePosts';
import { IIT_JEE_LIFE_POSTS_PART1 } from '../data/iitJeeLifePostsPart1';
import { IIT_JEE_LIFE_POSTS_PART2 } from '../data/iitJeeLifePostsPart2';
import { ActiveRoute, MentorTrack } from '../types';
import {
  AdCreativePayload,
  adSystem,
  isNonGameAdSuppressed,
} from '../utils/adSystem';
import {
  ADMOB_INTERSTITIAL_DURATION_SEC,
  AdMobInterstitialModal,
} from './AdMobInterstitialModal';
import { NativeBannerAd300x250, useAdSystem } from './AdSlot';
import {
  DOUBLE_CLICK_VIDEO_SCREENS,
  PostDoubleClickVideos,
} from './PostDoubleClickVideos';
import { SmartNativeAdBar } from './SmartNativeAdBar';

interface MentorPostViewProps {
  track: MentorTrack;
  initialTab?: 'posts' | 'double-click';
  menuOpen?: boolean;
  onOpenMenu?: () => void;
  onNavigate?: (route: ActiveRoute) => void;
  onSubScreenChange?: (subId: string | null) => void;
  onBack: () => void;
}

type CategoryTabId = 'all' | LifePostCategory | 'double-click';

const ALL_LIFE_POSTS: LifePostSeed[] = [
  ...IIT_JEE_LIFE_POSTS_PART1,
  ...IIT_JEE_LIFE_POSTS_PART2,
];

const POST_READER_AD_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const DOUBLE_CLICK_AD_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

const POST_CATEGORY_TABS: { id: CategoryTabId; label: string }[] = [
  { id: 'all', label: `सभी (${ALL_LIFE_POSTS.length})` },
  { id: 'physics', label: 'जीवन में भौतिकी' },
  { id: 'chemistry', label: 'जीवन में रसायन' },
  { id: 'maths', label: 'जीवन में गणित' },
  { id: 'mindset', label: 'सोच और आदतें' },
  { id: 'double-click', label: 'डबल क्लिक' },
];

interface PostGridCardProps {
  post: LifePostSeed;
  onOpen: (postId: string) => void;
}

const PostGridCard: React.FC<PostGridCardProps> = memo(({ post, onOpen }) => {
  const coverUrl = useMemo(() => buildPostCoverSvg(post), [post]);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen(post.id);
      }}
      aria-label={`पोस्ट ${post.number}: ${post.title}`}
      className="group w-full text-left flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 active:opacity-90"
    >
      {/* Edge-to-Edge Visual 16:9 Post Image */}
      <div className="w-full aspect-video bg-[#070B16] overflow-hidden relative">
        <img
          src={coverUrl}
          alt={post.title}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
        />
      </div>

      {/* Title Directly Below Post Image */}
      <div className="w-full px-2 sm:px-3 pt-2 pb-1">
        <h2 className="text-xs sm:text-sm font-semibold text-slate-100 leading-snug line-clamp-2">
          {post.title}
        </h2>
      </div>
    </button>
  );
});

PostGridCard.displayName = 'PostGridCard';

export const MentorPostView: React.FC<MentorPostViewProps> = memo(
  ({
    track,
    initialTab = 'posts',
    menuOpen = false,
    onOpenMenu,
    onNavigate,
    onSubScreenChange,
    onBack,
  }) => {
    const [activeTab, setActiveTab] = useState<'posts' | 'double-click'>(
      initialTab
    );
    const { headerStyle: postHeaderStyle } = useTopBarTheme('mentor:post');
    const { headerStyle: postReaderHeaderStyle } = useTopBarTheme(
      'mentor:post-reader'
    );
    const [activeCategory, setActiveCategory] = useState<'all' | LifePostCategory>(
      'all'
    );
    const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
    const [doubleClickIndex, setDoubleClickIndex] = useState(0);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [topBarVisible, setTopBarVisible] = useState(true);
    const [isCategoryHidden, setIsCategoryHidden] = useState(false);
    const [doubleClickPdfOpen, setDoubleClickPdfOpen] = useState(false);
    const [showNumbering, setShowNumbering] = useState(false);
    const [isSpeakingPost, setIsSpeakingPost] = useState(false);
    const [readerBarVisible, setReaderBarVisible] = useState(true);
    const [savedOnlyFilter, setSavedOnlyFilter] = useState(false);
    const [readerFontScale, setReaderFontScale] = useState<'sm' | 'base' | 'lg'>(
      'base'
    );
    const [copiedToast, setCopiedToast] = useState(false);
    const [savedPostIds, setSavedPostIds] = useState<string[]>(() => {
      try {
        const raw = window.localStorage.getItem('bhartea_saved_life_posts_v1');
        return raw ? (JSON.parse(raw) as string[]) : [];
      } catch {
        return [];
      }
    });

    const { isOnline, activeProvider, runtimeContext, triggerInterstitial } =
      useAdSystem();
    const [interstitialOpen, setInterstitialOpen] = useState(false);
    const [interstitialLoading, setInterstitialLoading] = useState(false);
    const [interstitialElapsedSec, setInterstitialElapsedSec] = useState(0);
    const [liveInterstitialCreative, setLiveInterstitialCreative] =
      useState<AdCreativePayload | null>(null);

    const gridScrollYRef = useRef<number>(0);
    const lastScrollYRef = useRef<number>(0);
    const readerScrollRef = useRef<HTMLElement | null>(null);
    const touchStartRef = useRef<{ x: number; y: number } | null>(null);
    const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
    const suppressReaderClickRef = useRef(false);
    const programmaticScrollUntilRef = useRef(0);
    const numBtnRefs = useRef<Record<number, HTMLButtonElement | null>>({});
    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
    // STRICTLY SEPARATE active-time accumulators (time spent in Posts NEVER counts toward Double-Click and vice-versa)
    const postElapsedMsRef = useRef<number>(0);
    const postSegmentStartRef = useRef<number | null>(null);
    const doubleClickElapsedMsRef = useRef<number>(0);
    const doubleClickSegmentStartRef = useRef<number | null>(null);
    const pendingPostIdRef = useRef<string | null>(null);
    const pendingDoubleClickIdxRef = useRef<number | null>(null);
    const activeInterstitialSlotRef = useRef<string>(
      'mentor-post-reader-interstitial'
    );
    const isMountedRef = useRef<boolean>(true);

    const flushPostTimer = useCallback(() => {
      if (postSegmentStartRef.current !== null) {
        postElapsedMsRef.current += Math.max(
          0,
          Date.now() - postSegmentStartRef.current
        );
        postSegmentStartRef.current = null;
      }
    }, []);

    const flushDoubleClickTimer = useCallback(() => {
      if (doubleClickSegmentStartRef.current !== null) {
        doubleClickElapsedMsRef.current += Math.max(
          0,
          Date.now() - doubleClickSegmentStartRef.current
        );
        doubleClickSegmentStartRef.current = null;
      }
    }, []);

    const resetPostTimer = useCallback((resumeNow: boolean) => {
      postElapsedMsRef.current = 0;
      postSegmentStartRef.current = resumeNow ? Date.now() : null;
    }, []);

    const resetDoubleClickTimer = useCallback((resumeNow: boolean) => {
      doubleClickElapsedMsRef.current = 0;
      doubleClickSegmentStartRef.current = resumeNow ? Date.now() : null;
    }, []);

    useEffect(() => {
      isMountedRef.current = true;
      return () => {
        isMountedRef.current = false;
        adSystem.destroySlot('mentor-post-reader-interstitial');
        adSystem.destroySlot('double-click-video-interstitial');
      };
    }, []);

    // Run ONLY the active section's own 5-minute timer (pause the other tab & pause during ads)
    useEffect(() => {
      const now = Date.now();
      if (interstitialOpen) {
        flushPostTimer();
        flushDoubleClickTimer();
        return;
      }
      if (activeTab === 'double-click') {
        flushPostTimer();
        if (doubleClickSegmentStartRef.current === null) {
          doubleClickSegmentStartRef.current = now;
        }
      } else {
        flushDoubleClickTimer();
        if (postSegmentStartRef.current === null) {
          postSegmentStartRef.current = now;
        }
      }
      return () => {
        flushPostTimer();
        flushDoubleClickTimer();
      };
    }, [activeTab, flushDoubleClickTimer, flushPostTimer, interstitialOpen]);

    const handleCloseInterstitialRef = useRef<() => void>(() => {});

    // Run real 30-second countdown (Close button unlocks at 5s; auto-closes cleanly at 30s)
    useEffect(() => {
      if (!interstitialOpen) return;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const timer = window.setInterval(() => {
        setInterstitialElapsedSec((prev) => {
          const next = prev + 1;
          if (next >= ADMOB_INTERSTITIAL_DURATION_SEC) {
            window.clearInterval(timer);
            window.setTimeout(() => {
              if (isMountedRef.current) {
                handleCloseInterstitialRef.current();
              }
            }, 0);
            return ADMOB_INTERSTITIAL_DURATION_SEC;
          }
          return next;
        });
      }, 1000);
      return () => {
        window.clearInterval(timer);
        document.body.style.overflow = prevOverflow;
      };
    }, [interstitialOpen]);

    const stopSpeaking = useCallback(() => {
      utteranceRef.current = null;
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Ignore
      }
      setIsSpeakingPost(false);
    }, []);

    useEffect(() => {
      setActiveTab(initialTab);
      setTopBarVisible(true);
      setIsCategoryHidden(false);
    }, [initialTab]);

    useEffect(() => {
      setActiveCategory('all');
      setSelectedPostId(null);
      setIsCategoryHidden(false);
      stopSpeaking();
    }, [stopSpeaking, track]);

    useEffect(() => {
      if (activeTab === 'double-click') {
        onSubScreenChange?.('mentor-post-double-click');
      } else if (selectedPostId) {
        onSubScreenChange?.('mentor-post-reader');
      } else {
        onSubScreenChange?.(null);
      }
    }, [activeTab, onSubScreenChange, selectedPostId]);

    useEffect(() => stopSpeaking, [stopSpeaking]);

    const filteredPosts = useMemo(() => {
      const base =
        activeCategory === 'all'
          ? ALL_LIFE_POSTS
          : ALL_LIFE_POSTS.filter((p) => p.category === activeCategory);
      if (savedOnlyFilter) {
        return base.filter((p) => savedPostIds.includes(p.id));
      }
      return base;
    }, [activeCategory, savedOnlyFilter, savedPostIds]);

    const selectedPostIndex = useMemo(() => {
      if (!selectedPostId) return -1;
      const idx = filteredPosts.findIndex((p) => p.id === selectedPostId);
      if (idx >= 0) return idx;
      return ALL_LIFE_POSTS.findIndex((p) => p.id === selectedPostId);
    }, [filteredPosts, selectedPostId]);

    const activeReaderPost = useMemo(() => {
      if (!selectedPostId) return null;
      return (
        filteredPosts.find((p) => p.id === selectedPostId) ||
        ALL_LIFE_POSTS.find((p) => p.id === selectedPostId) ||
        null
      );
    }, [filteredPosts, selectedPostId]);

    const activeConceptSvg = useMemo(
      () => (activeReaderPost ? buildPostConceptSvg(activeReaderPost) : ''),
      [activeReaderPost]
    );

    const activeReaderCoverSvg = useMemo(
      () => (activeReaderPost ? buildPostCoverSvg(activeReaderPost) : ''),
      [activeReaderPost]
    );

    const isReaderMode = activeTab === 'posts' && activeReaderPost !== null;
    const isCurrentPostSaved = activeReaderPost
      ? savedPostIds.includes(activeReaderPost.id)
      : false;

    const handleToggleSavePost = useCallback(() => {
      if (!activeReaderPost) return;
      setSavedPostIds((prev) => {
        const next = prev.includes(activeReaderPost.id)
          ? prev.filter((id) => id !== activeReaderPost.id)
          : [...prev, activeReaderPost.id];
        try {
          window.localStorage.setItem(
            'bhartea_saved_life_posts_v1',
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    }, [activeReaderPost]);

    const safeDoubleClickIndex = Math.min(
      doubleClickIndex,
      Math.max(0, DOUBLE_CLICK_VIDEO_SCREENS.length - 1)
    );

    // Close boxed icon panel on outside tap
    useEffect(() => {
      if (!dropdownOpen) return;
      const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
        const target = e.target;
        if (!(target instanceof Node)) return;
        const inTrigger = dropdownRef.current?.contains(target) ?? false;
        const inPanel = panelRef.current?.contains(target) ?? false;
        if (!inTrigger && !inPanel) {
          setDropdownOpen(false);
        }
      };
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('touchstart', handleOutsideClick);
      return () => {
        document.removeEventListener('mousedown', handleOutsideClick);
        document.removeEventListener('touchstart', handleOutsideClick);
      };
    }, [dropdownOpen]);

    const handleShareOrCopyPost = useCallback(async () => {
      const targetPost = activeReaderPost || filteredPosts[0] || ALL_LIFE_POSTS[0];
      if (!targetPost) return;
      const shareText = `${targetPost.title}\n${targetPost.lifeRule}`;
      try {
        if (navigator.share) {
          await navigator.share({
            title: targetPost.title,
            text: shareText,
          });
          setCopiedToast(true);
          window.setTimeout(() => setCopiedToast(false), 1800);
          return;
        }
      } catch {
        // Fallback to clipboard
      }
      try {
        await navigator.clipboard?.writeText(shareText);
        setCopiedToast(true);
        window.setTimeout(() => setCopiedToast(false), 1800);
      } catch {
        // Ignore clipboard denial
      }
    }, [activeReaderPost, filteredPosts]);

    const openPostImmediate = useCallback(
      (postId: string) => {
        if (selectedPostId === null) {
          gridScrollYRef.current = window.scrollY || window.pageYOffset || 0;
        }
        stopSpeaking();
        setDropdownOpen(false);
        setSelectedPostId(postId);
        setReaderBarVisible(true);
        setTopBarVisible(true);
        setIsCategoryHidden(false);
        lastScrollYRef.current = 0;
        programmaticScrollUntilRef.current = Date.now() + 250;
        readerScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
        window.scrollTo({ top: 0, behavior: 'auto' });
      },
      [selectedPostId, stopSpeaking]
    );

    const applyDoubleClickIndex = useCallback((clamped: number) => {
      setDoubleClickIndex(clamped);
      setDoubleClickPdfOpen(false);
      setTopBarVisible(true);
      setIsCategoryHidden(false);
      lastScrollYRef.current = 0;
      programmaticScrollUntilRef.current = Date.now() + 250;
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, []);

    const handleCloseInterstitial = useCallback(() => {
      const slotUsed = activeInterstitialSlotRef.current;
      const targetPostId = pendingPostIdRef.current;
      const targetVideoIdx = pendingDoubleClickIdxRef.current;

      pendingPostIdRef.current = null;
      pendingDoubleClickIdxRef.current = null;
      setInterstitialOpen(false);
      setInterstitialLoading(false);
      setInterstitialElapsedSec(0);
      setLiveInterstitialCreative(null);
      adSystem.destroySlot(slotUsed);
      adSystem.markUniversalInterstitialShown();

      if (slotUsed === 'double-click-video-interstitial') {
        // Reset ONLY Double-Click's own 5-minute clock (Post timer stays completely untouched)
        resetDoubleClickTimer(activeTab === 'double-click');
        if (targetVideoIdx !== null) {
          applyDoubleClickIndex(targetVideoIdx);
        }
        return;
      }

      // Reset ONLY Post section's own 5-minute clock (Double-Click timer stays completely untouched)
      resetPostTimer(activeTab === 'posts');
      if (targetPostId) {
        openPostImmediate(targetPostId);
      }
    }, [
      activeTab,
      applyDoubleClickIndex,
      openPostImmediate,
      resetDoubleClickTimer,
      resetPostTimer,
    ]);

    useEffect(() => {
      handleCloseInterstitialRef.current = handleCloseInterstitial;
    }, [handleCloseInterstitial]);

    const handleOpenPost = useCallback(
      (postId: string) => {
        if (interstitialOpen || interstitialLoading) return;
        const isSamePost = selectedPostId !== null && selectedPostId === postId;
        if (isSamePost) {
          openPostImmediate(postId);
          return;
        }

        // Check ONLY Post section's own active 5-minute timer
        // NEVER interrupts the currently open post — triggers ONLY on next scroll/swipe/open
        const elapsedMs =
          postElapsedMsRef.current +
          (postSegmentStartRef.current !== null
            ? Math.max(0, Date.now() - postSegmentStartRef.current)
            : 0);

        if (elapsedMs >= POST_READER_AD_INTERVAL_MS) {
          if (
            !isOnline ||
            activeProvider === 'none' ||
            isNonGameAdSuppressed() ||
            !adSystem.canShowUniversalInterstitial()
          ) {
            // No internet, provider inactive, or universal 5-min cooldown still active: open seamlessly
            resetPostTimer(true);
            openPostImmediate(postId);
            return;
          }

          pendingPostIdRef.current = postId;
          pendingDoubleClickIdxRef.current = null;
          activeInterstitialSlotRef.current = 'mentor-post-reader-interstitial';
          setInterstitialLoading(true);
          stopSpeaking();

          void (async () => {
            let handledByGoogleSdk = false;
            try {
              handledByGoogleSdk = await triggerInterstitial(
                'mentor-post-reader-interstitial',
                { format: 'interstitial' }
              );
            } catch {
              handledByGoogleSdk = false;
            }

            if (!isMountedRef.current) return;

            if (handledByGoogleSdk) {
              setInterstitialLoading(false);
              pendingPostIdRef.current = null;
              resetPostTimer(true);
              openPostImmediate(postId);
              return;
            }

            let creative: AdCreativePayload | null = null;
            try {
              creative = await adSystem.loadSlotCreative(
                'mentor-post-reader-interstitial',
                runtimeContext,
                {
                  format: 'interstitial',
                  offlineBehavior: 'collapse',
                }
              );
            } catch {
              creative = null;
            }

            if (!isMountedRef.current) return;

            if (creative) {
              flushPostTimer();
              adSystem.markUniversalInterstitialShown();
              setLiveInterstitialCreative(creative);
              setInterstitialLoading(false);
              setInterstitialElapsedSec(0);
              setInterstitialOpen(true);
            } else {
              // No fill from ad provider: reset ONLY Post timer and open the next post seamlessly
              setInterstitialLoading(false);
              pendingPostIdRef.current = null;
              resetPostTimer(true);
              openPostImmediate(postId);
            }
          })();
          return;
        }

        openPostImmediate(postId);
      },
      [
        activeProvider,
        flushPostTimer,
        interstitialLoading,
        interstitialOpen,
        isOnline,
        openPostImmediate,
        resetPostTimer,
        runtimeContext,
        selectedPostId,
        stopSpeaking,
        triggerInterstitial,
      ]
    );

    const handleCloseReader = useCallback(() => {
      stopSpeaking();
      setDropdownOpen(false);
      setSelectedPostId(null);
      setTopBarVisible(true);
      setIsCategoryHidden(false);
      const restoreY = gridScrollYRef.current;
      programmaticScrollUntilRef.current = Date.now() + 250;
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: restoreY, behavior: 'auto' });
      });
    }, [stopSpeaking]);

    const handleHeaderBack = useCallback(() => {
      if (activeTab === 'posts' && selectedPostId !== null) {
        handleCloseReader();
        return;
      }
      stopSpeaking();
      onBack();
    }, [activeTab, handleCloseReader, onBack, selectedPostId, stopSpeaking]);

    const switchReaderOrDoubleClick = useCallback(
      (targetIdx: number) => {
        if (interstitialOpen || interstitialLoading) return;
        if (activeTab === 'double-click') {
          const clamped = Math.max(
            0,
            Math.min(DOUBLE_CLICK_VIDEO_SCREENS.length - 1, targetIdx)
          );
          if (clamped === safeDoubleClickIndex) return;

          // Check ONLY Double-Click's own active 5-minute timer
          // NEVER interrupts the currently playing video — triggers ONLY on next swipe
          const elapsedMs =
            doubleClickElapsedMsRef.current +
            (doubleClickSegmentStartRef.current !== null
              ? Math.max(0, Date.now() - doubleClickSegmentStartRef.current)
              : 0);

          if (elapsedMs >= DOUBLE_CLICK_AD_INTERVAL_MS) {
            if (
              !isOnline ||
              activeProvider === 'none' ||
              isNonGameAdSuppressed() ||
              !adSystem.canShowUniversalInterstitial()
            ) {
              resetDoubleClickTimer(true);
              applyDoubleClickIndex(clamped);
              return;
            }

            pendingDoubleClickIdxRef.current = clamped;
            pendingPostIdRef.current = null;
            activeInterstitialSlotRef.current = 'double-click-video-interstitial';
            setInterstitialLoading(true);

            void (async () => {
              let handledByGoogleSdk = false;
              try {
                handledByGoogleSdk = await triggerInterstitial(
                  'double-click-video-interstitial',
                  { format: 'interstitial' }
                );
              } catch {
                handledByGoogleSdk = false;
              }

              if (!isMountedRef.current) return;

              if (handledByGoogleSdk) {
                setInterstitialLoading(false);
                pendingDoubleClickIdxRef.current = null;
                resetDoubleClickTimer(true);
                applyDoubleClickIndex(clamped);
                return;
              }

              let creative: AdCreativePayload | null = null;
              try {
                creative = await adSystem.loadSlotCreative(
                  'double-click-video-interstitial',
                  runtimeContext,
                  {
                    format: 'interstitial',
                    offlineBehavior: 'collapse',
                  }
                );
              } catch {
                creative = null;
              }

              if (!isMountedRef.current) return;

              if (creative) {
                flushDoubleClickTimer();
                adSystem.markUniversalInterstitialShown();
                setLiveInterstitialCreative(creative);
                setInterstitialLoading(false);
                setInterstitialElapsedSec(0);
                setInterstitialOpen(true);
              } else {
                setInterstitialLoading(false);
                pendingDoubleClickIdxRef.current = null;
                resetDoubleClickTimer(true);
                applyDoubleClickIndex(clamped);
              }
            })();
            return;
          }

          applyDoubleClickIndex(clamped);
          return;
        }
        const list = filteredPosts.length > 0 ? filteredPosts : ALL_LIFE_POSTS;
        const clamped = Math.max(0, Math.min(list.length - 1, targetIdx));
        const nextPost = list[clamped];
        if (!nextPost) return;
        handleOpenPost(nextPost.id);
      },
      [
        activeProvider,
        activeTab,
        applyDoubleClickIndex,
        filteredPosts,
        handleOpenPost,
        interstitialLoading,
        interstitialOpen,
        isOnline,
        runtimeContext,
        safeDoubleClickIndex,
        triggerInterstitial,
      ]
    );

    // Keep active number centered when Show 123 is visible
    useEffect(() => {
      const idx =
        activeTab === 'double-click'
          ? safeDoubleClickIndex
          : selectedPostIndex >= 0
            ? selectedPostIndex
            : 0;
      const btn = numBtnRefs.current[idx];
      if (btn && showNumbering) {
        btn.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      }
    }, [activeTab, safeDoubleClickIndex, selectedPostIndex, showNumbering]);

    // Keyboard arrow + Escape support
    useEffect(() => {
      const handleKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && selectedPostId !== null && activeTab === 'posts') {
          handleCloseReader();
          return;
        }
        if (activeTab === 'double-click') {
          if (e.key === 'ArrowRight') {
            switchReaderOrDoubleClick(safeDoubleClickIndex + 1);
          } else if (e.key === 'ArrowLeft') {
            switchReaderOrDoubleClick(safeDoubleClickIndex - 1);
          }
        } else if (selectedPostId !== null) {
          if (e.key === 'ArrowRight') {
            switchReaderOrDoubleClick(selectedPostIndex + 1);
          } else if (e.key === 'ArrowLeft') {
            switchReaderOrDoubleClick(selectedPostIndex - 1);
          }
        }
      };
      window.addEventListener('keydown', handleKey);
      return () => window.removeEventListener('keydown', handleKey);
    }, [
      activeTab,
      handleCloseReader,
      safeDoubleClickIndex,
      selectedPostId,
      selectedPostIndex,
      switchReaderOrDoubleClick,
    ]);

    // Hide top navigation bar on scroll only inside opened Post page (and Double Click mode), never on Post home screen
    useEffect(() => {
      lastScrollYRef.current = Math.max(
        0,
        window.scrollY || window.pageYOffset || 0
      );

      const handleScroll = () => {
        const currentY = Math.max(
          0,
          window.scrollY || window.pageYOffset || 0
        );
        if (Date.now() < programmaticScrollUntilRef.current) {
          lastScrollYRef.current = currentY;
          return;
        }
        const delta = currentY - lastScrollYRef.current;
        if (Math.abs(delta) < 8) return;

        if (isReaderMode) {
          setDropdownOpen(false);
          setReaderBarVisible(false);
        } else if (activeTab === 'double-click') {
          setDropdownOpen(false);
          setIsCategoryHidden(true);
          setTopBarVisible(false);
        }
        lastScrollYRef.current = currentY;
      };

      const handleWheel = (e: WheelEvent) => {
        if (doubleClickPdfOpen) return;
        const isScrollable =
          document.documentElement.scrollHeight > window.innerHeight + 4;
        if (isScrollable) return;
        if (Math.abs(e.deltaY) > 8) {
          if (isReaderMode) {
            setDropdownOpen(false);
            setReaderBarVisible(false);
          } else if (activeTab === 'double-click') {
            setDropdownOpen(false);
            setIsCategoryHidden(true);
            setTopBarVisible(false);
          }
        }
      };

      window.addEventListener('scroll', handleScroll, { passive: true });
      window.addEventListener('wheel', handleWheel, { passive: true });
      return () => {
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('wheel', handleWheel);
      };
    }, [activeTab, doubleClickPdfOpen, isReaderMode]);

    const handleToggleReadAloud = useCallback(() => {
      if (!activeReaderPost) return;
      if (isSpeakingPost) {
        stopSpeaking();
        return;
      }
      if (!('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const textToRead = [
          activeReaderPost.title,
          ...activeReaderPost.storyParagraphs,
          `आज का गोल्डन नियम: ${activeReaderPost.lifeRule}`,
        ].join('. ');
        const utter = new SpeechSynthesisUtterance(textToRead);
        utter.lang = 'hi-IN';
        utter.rate = 0.96;
        const voices = window.speechSynthesis.getVoices?.() || [];
        const hiVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith('hi-in')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
        if (hiVoice) {
          utter.voice = hiVoice;
        }
        utter.onend = () => {
          utteranceRef.current = null;
          setIsSpeakingPost(false);
        };
        utter.onerror = () => {
          utteranceRef.current = null;
          setIsSpeakingPost(false);
        };
        utteranceRef.current = utter;
        setIsSpeakingPost(true);
        window.speechSynthesis.speak(utter);
      } catch {
        utteranceRef.current = null;
        setIsSpeakingPost(false);
      }
    }, [activeReaderPost, isSpeakingPost, stopSpeaking]);

    const handleSelectPostCategory = useCallback(
      (catId: CategoryTabId) => {
        setDropdownOpen(false);
        stopSpeaking();
        if (catId === 'double-click') {
          setActiveTab('double-click');
          setSelectedPostId(null);
          setTopBarVisible(true);
          setIsCategoryHidden(false);
          lastScrollYRef.current = 0;
          window.scrollTo({ top: 0, behavior: 'auto' });
          return;
        }

        if (activeTab === 'double-click') {
          setActiveTab('posts');
          setDoubleClickPdfOpen(false);
        }
        setSelectedPostId(null);
        setActiveCategory(catId);
        setTopBarVisible(true);
        setIsCategoryHidden(false);
        lastScrollYRef.current = 0;
        programmaticScrollUntilRef.current = Date.now() + 250;
        window.scrollTo({ top: 0, behavior: 'auto' });
      },
      [activeTab, stopSpeaking]
    );

    const handlePdfVisibilityChange = useCallback((isOpen: boolean) => {
      setDoubleClickPdfOpen(isOpen);
      if (isOpen) {
        setDropdownOpen(false);
        setTopBarVisible(false);
      } else {
        setTopBarVisible(true);
      }
    }, []);

    const handleBlankSpaceTap = useCallback(() => {
      if (doubleClickPdfOpen) return;
      setTopBarVisible((prev) => {
        const next = !prev;
        if (!next) {
          setDropdownOpen(false);
          setIsCategoryHidden(true);
        } else {
          setIsCategoryHidden(false);
        }
        return next;
      });
    }, [doubleClickPdfOpen]);

    const handleToggleNumbering = useCallback(() => {
      setShowNumbering((prev) => {
        const next = !prev;
        if (next) setTopBarVisible(true);
        return next;
      });
      setDropdownOpen(false);
    }, []);

    // Swipe navigation in Reader or Double Click mode
    const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
      if (
        e.touches.length !== 1 ||
        (e.target instanceof Element &&
          e.target.closest(
            'input, textarea, [data-scrubber="true"], [data-pdf-toggle="true"], [data-height-panel="true"]'
          ))
      ) {
        touchStartRef.current = null;
        return;
      }
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    };

    const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
      if (!touchStartRef.current || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
      const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
      touchStartRef.current = null;

      if (
        (activeTab === 'double-click' || selectedPostId !== null) &&
        Math.abs(dx) > 52 &&
        Math.abs(dx) > Math.abs(dy) * 1.25
      ) {
        suppressReaderClickRef.current = true;
        window.setTimeout(() => {
          suppressReaderClickRef.current = false;
        }, 120);
        const baseIdx =
          activeTab === 'double-click' ? safeDoubleClickIndex : selectedPostIndex;
        if (dx < 0) {
          switchReaderOrDoubleClick(baseIdx + 1);
        } else {
          switchReaderOrDoubleClick(baseIdx - 1);
        }
      }
    };

    const handleContentPointerDown = (e: React.PointerEvent<HTMLElement>) => {
      pointerDownRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleContentPointerUp = (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse' || !pointerDownRef.current) return;
      const dx = e.clientX - pointerDownRef.current.x;
      const dy = e.clientY - pointerDownRef.current.y;
      pointerDownRef.current = null;

      if (
        (activeTab === 'double-click' || selectedPostId !== null) &&
        Math.abs(dx) > 56 &&
        Math.abs(dx) > Math.abs(dy) * 1.3
      ) {
        suppressReaderClickRef.current = true;
        window.setTimeout(() => {
          suppressReaderClickRef.current = false;
        }, 120);
        const baseIdx =
          activeTab === 'double-click' ? safeDoubleClickIndex : selectedPostIndex;
        if (dx < 0) {
          switchReaderOrDoubleClick(baseIdx + 1);
        } else {
          switchReaderOrDoubleClick(baseIdx - 1);
        }
      }
    };

    const handleMainScreenClick = useCallback(() => {
      if (!isReaderMode) return;
      if (suppressReaderClickRef.current) {
        suppressReaderClickRef.current = false;
        return;
      }
      const selectedText = window.getSelection()?.toString().trim();
      if (selectedText) return;

      setReaderBarVisible((prev) => {
        if (prev) setDropdownOpen(false);
        return !prev;
      });
    }, [isReaderMode]);

    const showTopBar =
      activeTab !== 'double-click' || (!doubleClickPdfOpen && topBarVisible);

    useEffect(() => {
      if (!showTopBar) {
        setShowNumbering(false);
      }
    }, [showTopBar]);

    const activeCategoryLabel =
      POST_CATEGORY_TABS.find(
        (c) =>
          c.id ===
          (activeTab === 'double-click' ? 'double-click' : activeCategory)
      )?.label || 'सभी';

    const hasFixedBottomAd = isReaderMode || activeTab === 'double-click';

    const handleInternalScrollHideBars = useCallback(
      (currentY: number, mode: 'reader' | 'double-click') => {
        const safeY = Math.max(0, currentY);
        if (Date.now() < programmaticScrollUntilRef.current) {
          lastScrollYRef.current = safeY;
          return;
        }
        const delta = safeY - lastScrollYRef.current;
        if (Math.abs(delta) < 8) return;
        if (mode === 'reader') {
          setDropdownOpen(false);
          setReaderBarVisible(false);
        } else {
          setDropdownOpen(false);
          setIsCategoryHidden(true);
          setTopBarVisible(false);
        }
        lastScrollYRef.current = safeY;
      },
      []
    );

    return (
      <div
        className={
          hasFixedBottomAd
            ? 'h-[100dvh] w-full bg-[#06080F] text-slate-100 relative overflow-hidden flex flex-col'
            : 'min-h-screen w-full bg-[#06080F] text-slate-100 relative overflow-x-hidden flex flex-col'
        }
      >
        {isReaderMode ? (
          /* CLEAN READER TOP BAR: Back Icon + 4 Action Icons (Toggled by Tap Anywhere on Screen) */
          <header
            onClick={(e) => e.stopPropagation()}
            style={postReaderHeaderStyle}
            className={`fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full z-40 bg-[#0B101E]/92 backdrop-blur-md border-b border-white/10 shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-[transform,opacity] duration-200 ease-out select-none [&_button]:touch-manipulation ${
              readerBarVisible
                ? 'translate-y-0 opacity-100 pointer-events-auto'
                : '-translate-y-full opacity-0 pointer-events-none'
            }`}
          >
            <div className="w-full px-2 sm:px-5 h-14 sm:h-16 app-topbar-inner app-bar-safe-x flex items-center justify-between gap-2 touch-none">
              <button
                type="button"
                onClick={handleCloseReader}
                aria-label="वापस जाएं"
                className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-white/10 active:scale-95 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <ArrowLeft className="w-5 h-5 stroke-[2.3]" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                <TopBarColorButton
                  barKey="mentor:post-reader"
                  barLabel="Post Reader Top Bar"
                  previewTitle="POST READER"
                />
                <button
                  type="button"
                  onClick={handleToggleReadAloud}
                  aria-label={isSpeakingPost ? 'ऑडियो रोकें' : 'सुनने के लिए चलाएं'}
                  aria-pressed={isSpeakingPost}
                  className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isSpeakingPost
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'hover:bg-white/10 text-slate-200'
                  }`}
                >
                  {isSpeakingPost ? (
                    <Pause className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleToggleSavePost}
                  aria-label={isCurrentPostSaved ? 'सेव से हटाएं' : 'पोस्ट सेव करें'}
                  aria-pressed={isCurrentPostSaved}
                  className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isCurrentPostSaved
                      ? 'bg-amber-400/20 text-amber-300'
                      : 'hover:bg-white/10 text-slate-200'
                  }`}
                >
                  <Bookmark
                    className={`w-5 h-5 stroke-[2.2] ${
                      isCurrentPostSaved ? 'fill-amber-300' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  disabled={selectedPostIndex <= 0}
                  onClick={() => switchReaderOrDoubleClick(selectedPostIndex - 1)}
                  aria-label="पिछला पोस्ट"
                  className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-white/10 disabled:opacity-30 active:scale-95 text-slate-200 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2.3]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  disabled={selectedPostIndex >= filteredPosts.length - 1}
                  onClick={() => switchReaderOrDoubleClick(selectedPostIndex + 1)}
                  aria-label="अगला पोस्ट"
                  className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-white/10 disabled:opacity-30 active:scale-95 text-slate-200 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <ChevronRight className="w-5 h-5 stroke-[2.3]" aria-hidden="true" />
                </button>

                <div ref={dropdownRef} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    aria-label="और विकल्प और आइकन खोलें"
                    aria-haspopup="menu"
                    aria-expanded={dropdownOpen}
                    className={`min-h-[40px] px-2.5 rounded-xl border flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer shrink-0 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                      dropdownOpen
                        ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.65)]'
                        : 'bg-cyan-500/20 hover:bg-cyan-400/30 border-cyan-300/65 text-cyan-200'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4 stroke-[2.3]" aria-hidden="true" />
                    <ChevronDown
                      className={`w-3.5 h-3.5 stroke-[2.5] transition-transform duration-200 ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            </div>
          </header>
        ) : (
          <>
            {/* TOP NAVIGATION BAR (ROW 1) */}
            <header
              style={postHeaderStyle}
              className={`fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full z-40 bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-b border-amber-500/25 shadow-[0_6px_22px_rgba(0,0,0,0.6)] transition-[transform,opacity] duration-200 ease-out select-none [&_button]:touch-manipulation ${
                showTopBar
                  ? 'translate-y-0 opacity-100 pointer-events-auto'
                  : '-translate-y-full opacity-0 pointer-events-none'
              }`}
            >
              <div className="w-full pl-1 pr-2.5 sm:pl-1.5 sm:pr-5 h-14 sm:h-16 app-topbar-inner app-bar-safe-x flex items-center justify-between gap-2 sm:gap-3 touch-none">
                {/* Left Group: Flush-Left 3-Line Menu Icon + Back Icon */}
                <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onOpenMenu}
                    aria-label="Open Side Navigation Menu"
                    aria-expanded={menuOpen}
                    aria-haspopup="dialog"
                    className="-ml-1.5 w-8 h-9 sm:w-9 sm:h-10 rounded-lg hover:bg-white/10 active:scale-95 text-amber-300 flex items-center justify-start transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <Menu className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={handleHeaderBack}
                    aria-label="Back"
                    className="group w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-[transform,background-color] duration-200 hover:scale-105 active:scale-90 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <ArrowLeft
                      className="w-4 h-4 stroke-[2.5] animate-back-nudge"
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {/* Center: Numbering Strip (Show 123) OR Clean POST Heading */}
                {showNumbering ? (
                  <nav
                    aria-label={
                      activeTab === 'double-click'
                        ? 'Double Click Video Pages Navigation'
                        : 'Post Numbering Navigation'
                    }
                    className="flex-1 min-w-0 flex items-center gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar py-1 px-1"
                  >
                    {activeTab === 'double-click'
                      ? DOUBLE_CLICK_VIDEO_SCREENS.map((video, idx) => {
                          const isActive = idx === safeDoubleClickIndex;
                          return (
                            <button
                              key={`dc-nav-${video.id}`}
                              ref={(el) => {
                                numBtnRefs.current[idx] = el;
                              }}
                              type="button"
                              onClick={() => switchReaderOrDoubleClick(idx)}
                              aria-current={isActive ? 'page' : undefined}
                              aria-label={`Video ${idx + 1}: ${video.title}`}
                              className={`min-w-[26px] h-7 sm:min-w-[30px] sm:h-7 px-2 rounded-lg font-mono-tabular text-[11px] sm:text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                                isActive
                                  ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.55)] scale-105'
                                  : 'bg-[#141A2E] hover:bg-[#1E2744] text-white border border-white/25'
                              }`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })
                      : filteredPosts.map((post, idx) => {
                          const isActive = post.id === selectedPostId;
                          return (
                            <button
                              key={post.id}
                              ref={(el) => {
                                numBtnRefs.current[idx] = el;
                              }}
                              type="button"
                              onClick={() => handleOpenPost(post.id)}
                              aria-current={isActive ? 'page' : undefined}
                              aria-label={`Post ${post.number}: ${post.title}`}
                              className={`min-w-[26px] h-7 sm:min-w-[30px] sm:h-7 px-2 rounded-lg font-mono-tabular text-[11px] sm:text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                                isActive
                                  ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.55)] scale-105'
                                  : 'bg-[#141A2E] hover:bg-[#1E2744] text-white border border-white/25'
                              }`}
                            >
                              {post.number}
                            </button>
                          );
                        })}
                  </nav>
                ) : (
                  <div className="flex-1 min-w-0 flex items-center justify-center px-1">
                    <h1 className="text-sm sm:text-base font-extrabold tracking-[0.14em] text-amber-300 uppercase truncate">
                      POST
                    </h1>
                  </div>
                )}

                {/* Right Controls: Color Theme + Student-Clear Grid + Arrow Trigger */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <TopBarColorButton
                    barKey="mentor:post"
                    barLabel="Post Top Bar"
                    previewTitle={activeTab === 'double-click' ? 'DOUBLE CLICK' : 'POST'}
                  />
                  <div ref={dropdownRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setDropdownOpen((prev) => !prev)}
                      aria-label="और आइकन व विकल्प खोलें"
                      aria-haspopup="menu"
                      aria-expanded={dropdownOpen}
                      className={`relative overflow-hidden h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl border flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer shrink-0 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                        dropdownOpen
                          ? 'bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 border-amber-100 text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.65)]'
                          : 'bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 hover:brightness-110 border-cyan-200/90 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.55)]'
                      }`}
                    >
                      <LayoutGrid
                        className="relative z-10 w-4 h-4 stroke-[2.4]"
                        aria-hidden="true"
                      />
                      <span className="relative z-10 text-[11px] font-extrabold tracking-tight">
                        और
                      </span>
                      <ChevronDown
                        className={`relative z-10 w-3.5 h-3.5 stroke-[2.6] transition-transform duration-200 ${
                          dropdownOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </div>
            </header>

        {/* YOUTUBE-STYLE SECOND TOP CATEGORY BAR BELOW TOP NAVIGATION BAR */}
        <nav
          aria-label={`Post Categories (Selected: ${activeCategoryLabel})`}
          className={`fixed top-[calc(var(--vv-top,0px)+3.5rem)] sm:top-[calc(var(--vv-top,0px)+4rem)] left-[var(--vv-left,0px)] w-full z-30 h-11 app-video-catbar app-bar-safe-x px-2.5 sm:px-5 border-b border-amber-500/20 bg-[#110805]/95 shadow-[0_6px_18px_rgba(0,0,0,0.45)] flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x select-none [&_button]:touch-manipulation transition-[transform,opacity] duration-200 ease-out will-change-transform ${
            !showTopBar || isCategoryHidden
              ? '-translate-y-full opacity-0 pointer-events-none'
              : 'translate-y-0 opacity-100 pointer-events-auto'
          }`}
        >
          {POST_CATEGORY_TABS.map((cat) => {
            const isSelected =
              cat.id === 'double-click'
                ? activeTab === 'double-click'
                : activeTab === 'posts' && activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectPostCategory(cat.id)}
                className={`h-8 px-3 rounded-lg border text-[11px] sm:text-xs font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isSelected
                    ? 'bg-amber-400 border-amber-300 text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.3)]'
                    : 'bg-white/5 hover:bg-white/15 border-white/10 text-slate-300'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </nav>
          </>
        )}

        {/* VIEWPORT-SAFE BOXED MULTI-ICON POPUP PANEL (100% VISIBLE ON EVERY SCREEN) */}
        {dropdownOpen && (
          <div
            ref={panelRef}
            role="menu"
            aria-label="पोस्ट के और आइकन व टूल्स"
            onClick={(e) => e.stopPropagation()}
            className="fixed right-2.5 top-[calc(var(--vv-top,0px)+3.85rem)] sm:right-5 sm:top-[calc(var(--vv-top,0px)+4.35rem)] z-50 w-[min(336px,calc(100vw-1.25rem))] p-3 rounded-2xl bg-[#0D1529] border-2 border-amber-400/75 shadow-[0_22px_54px_rgba(0,0,0,0.92)] max-h-[calc(100dvh-5rem)] overflow-y-auto"
          >
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  if (isReaderMode) {
                    handleToggleReadAloud();
                  } else {
                    const first = filteredPosts[0] || ALL_LIFE_POSTS[0];
                    if (first) handleOpenPost(first.id);
                  }
                  setDropdownOpen(false);
                }}
                className={`min-h-[68px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer active:scale-95 ${
                  isSpeakingPost
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : 'bg-[#15203B] hover:bg-[#1D2B4F] border-cyan-400/35 text-cyan-200'
                }`}
              >
                {isSpeakingPost ? (
                  <Pause className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                )}
                <span className="text-[11px] font-bold leading-tight text-slate-100">
                  {isSpeakingPost ? 'ऑडियो रोकें' : 'सुनकर पढ़ें'}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  if (isReaderMode) {
                    handleToggleSavePost();
                  } else {
                    setSavedOnlyFilter((prev) => !prev);
                  }
                  setDropdownOpen(false);
                }}
                className={`min-h-[68px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer active:scale-95 ${
                  (isReaderMode ? isCurrentPostSaved : savedOnlyFilter)
                    ? 'bg-amber-400/25 border-amber-300 text-amber-200'
                    : 'bg-[#15203B] hover:bg-[#1D2B4F] border-amber-400/35 text-amber-200'
                }`}
              >
                <Bookmark
                  className={`w-5 h-5 stroke-[2.2] ${
                    (isReaderMode ? isCurrentPostSaved : savedOnlyFilter)
                      ? 'fill-amber-300'
                      : ''
                  }`}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-bold leading-tight text-slate-100">
                  {isReaderMode
                    ? isCurrentPostSaved
                      ? 'सेव है'
                      : 'सेव करें'
                    : `सेव (${savedPostIds.length})`}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  void handleShareOrCopyPost();
                }}
                className={`min-h-[68px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer active:scale-95 ${
                  copiedToast
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : 'bg-[#15203B] hover:bg-[#1D2B4F] border-sky-400/35 text-sky-200'
                }`}
              >
                <Share2 className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                <span className="text-[11px] font-bold leading-tight text-slate-100">
                  {copiedToast ? 'कॉपी हुआ!' : 'शेयर करें'}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setReaderFontScale((prev) =>
                    prev === 'sm' ? 'base' : 'lg'
                  );
                }}
                className={`min-h-[68px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer active:scale-95 ${
                  readerFontScale === 'lg'
                    ? 'bg-violet-500/25 border-violet-300 text-violet-200'
                    : 'bg-[#15203B] hover:bg-[#1D2B4F] border-violet-400/35 text-violet-200'
                }`}
              >
                <ZoomIn className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                <span className="text-[11px] font-bold leading-tight text-slate-100">
                  अक्षर बड़े
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setReaderFontScale((prev) =>
                    prev === 'lg' ? 'base' : 'sm'
                  );
                }}
                className={`min-h-[68px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer active:scale-95 ${
                  readerFontScale === 'sm'
                    ? 'bg-violet-500/25 border-violet-300 text-violet-200'
                    : 'bg-[#15203B] hover:bg-[#1D2B4F] border-violet-400/35 text-violet-200'
                }`}
              >
                <ZoomOut className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                <span className="text-[11px] font-bold leading-tight text-slate-100">
                  अक्षर छोटे
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  if (isReaderMode) {
                    handleCloseReader();
                    setShowNumbering(true);
                  } else {
                    handleToggleNumbering();
                  }
                  setDropdownOpen(false);
                }}
                className={`min-h-[68px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer active:scale-95 ${
                  showNumbering
                    ? 'bg-amber-400/25 border-amber-300 text-amber-200'
                    : 'bg-[#15203B] hover:bg-[#1D2B4F] border-amber-400/35 text-amber-200'
                }`}
              >
                <ListOrdered className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                <span className="text-[11px] font-bold leading-tight text-slate-100">
                  {showNumbering ? '123 बंद' : '123 नंबर'}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setActiveTab((prev) =>
                    prev === 'double-click' ? 'posts' : 'double-click'
                  );
                  setSelectedPostId(null);
                  setTopBarVisible(true);
                  setIsCategoryHidden(false);
                  setDropdownOpen(false);
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                className={`min-h-[68px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer active:scale-95 ${
                  activeTab === 'double-click'
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : 'bg-[#15203B] hover:bg-[#1D2B4F] border-emerald-400/35 text-emerald-200'
                }`}
              >
                <Film className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                <span className="text-[11px] font-bold leading-tight text-slate-100">
                  डबल क्लिक
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setActiveTab('posts');
                  setActiveCategory('all');
                  setSavedOnlyFilter(false);
                  handleCloseReader();
                  setDropdownOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="min-h-[68px] p-2 rounded-xl border bg-[#15203B] hover:bg-[#1D2B4F] border-rose-400/35 text-rose-200 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer active:scale-95"
              >
                <LayoutGrid className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                <span className="text-[11px] font-bold leading-tight text-slate-100">
                  सभी पोस्ट
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  stopSpeaking();
                  setDropdownOpen(false);
                  if (onNavigate) {
                    onNavigate({ view: 'home' });
                  } else {
                    onBack();
                  }
                }}
                className="min-h-[68px] p-2 rounded-xl border bg-[#15203B] hover:bg-[#1D2B4F] border-indigo-400/35 text-indigo-200 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer active:scale-95"
              >
                <Home className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                <span className="text-[11px] font-bold leading-tight text-slate-100">
                  होम पेज
                </span>
              </button>
            </div>
          </div>
        )}

        {/* MAIN CONTENT (Separate scrollable container when fixed bottom ad is active) */}
        <main
          ref={readerScrollRef}
          onScroll={
            isReaderMode
              ? (e) =>
                  handleInternalScrollHideBars(
                    e.currentTarget.scrollTop,
                    'reader'
                  )
              : undefined
          }
          onClick={handleMainScreenClick}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onPointerDown={handleContentPointerDown}
          onPointerUp={handleContentPointerUp}
          className={
            activeTab === 'double-click'
              ? 'flex-1 min-h-0 w-full flex flex-col overflow-hidden touch-pan-y select-none'
              : isReaderMode
                ? 'flex-1 min-h-0 w-full overflow-y-auto overscroll-contain touch-pan-y select-none'
                : 'w-full min-h-[100dvh] touch-pan-y select-none'
          }
        >
          {activeTab === 'double-click' ? (
            <PostDoubleClickVideos
              screenIndex={safeDoubleClickIndex}
              showNumbering={showNumbering}
              controlsVisible={showTopBar}
              onToggleNumbering={handleToggleNumbering}
              onNavigate={onNavigate}
              onPdfVisibilityChange={handlePdfVisibilityChange}
              onBlankSpaceTap={handleBlankSpaceTap}
              onContentScroll={(scrollTop) =>
                handleInternalScrollHideBars(scrollTop, 'double-click')
              }
            />
          ) : activeReaderPost ? (
            /* CLEAN DISTRACTION-FREE POST READER PAGE (NO CLUTTER, TAP ANYWHERE TO TOGGLE TOP BAR) */
            <article
              key={activeReaderPost.id}
              aria-label={`पोस्ट ${activeReaderPost.number}: ${activeReaderPost.title}`}
              className="w-full max-w-3xl mx-auto pt-[64px] sm:pt-[72px] pb-16 animate-fade-slide-up cursor-pointer"
            >
              {/* 16:9 Post Image Starts Directly Below Small Top Gap */}
              <div className="w-full aspect-video bg-[#070B16] overflow-hidden">
                <img
                  src={activeReaderCoverSvg}
                  alt={activeReaderPost.title}
                  className="w-full h-full object-cover block"
                />
              </div>

              <div className="px-4 sm:px-6 pt-5 space-y-6 select-text">
                <h1 className="text-xl sm:text-3xl font-extrabold text-white leading-snug">
                  {activeReaderPost.title}
                </h1>

                <div
                  className={`space-y-4 text-slate-200 leading-[1.85] ${
                    readerFontScale === 'lg'
                      ? 'text-lg sm:text-xl'
                      : readerFontScale === 'sm'
                        ? 'text-sm sm:text-[15px]'
                        : 'text-[15px] sm:text-base'
                  }`}
                >
                  {activeReaderPost.storyParagraphs.map((para, pIdx) => (
                    <p key={`${activeReaderPost.id}-p-${pIdx}`}>{para}</p>
                  ))}
                </div>

                {/* Visual Concept Diagram */}
                <img
                  src={activeConceptSvg}
                  alt={`${activeReaderPost.jeeTopic} वास्तविक जीवन आरेख`}
                  className="w-full h-auto block rounded-xl"
                />

                <div className="pt-4 border-t border-white/10 space-y-3">
                  <ol className="space-y-2.5 list-decimal list-inside text-sm sm:text-base text-slate-200 leading-relaxed">
                    {activeReaderPost.actionSteps.map((step, sIdx) => (
                      <li key={`${activeReaderPost.id}-s-${sIdx}`}>{step}</li>
                    ))}
                  </ol>
                  <p className="pt-2 text-sm sm:text-base font-bold text-amber-300 leading-relaxed">
                    {activeReaderPost.lifeRule}
                  </p>
                </div>
              </div>
            </article>
          ) : (
            /* EDGE-TO-EDGE 2-COLUMN VISUAL POST GRID (NO BOXES, FLUSH LEFT & RIGHT) */
            <section
              aria-label="सभी पोस्ट ग्रिड"
              className="w-full px-0 pt-[100px] sm:pt-[112px] pb-12"
            >
              {filteredPosts.length === 0 ? (
                <div className="px-6 py-16 text-center space-y-3">
                  <p className="text-sm sm:text-base text-slate-300 font-medium">
                    अभी कोई सेव किया हुआ पोस्ट नहीं है। किसी पोस्ट को खोलकर सेव करें।
                  </p>
                  <button
                    type="button"
                    onClick={() => setSavedOnlyFilter(false)}
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    सभी पोस्ट दिखाएं
                  </button>
                </div>
              ) : (
                <div className="w-full grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-1 gap-y-4 sm:gap-x-1.5 sm:gap-y-5">
                  {filteredPosts.map((post, index) => {
                    const shouldShowNativeAd = (index + 1) % 8 === 0;
                    return (
                      <React.Fragment key={post.id}>
                        <PostGridCard
                          post={post}
                          onOpen={handleOpenPost}
                        />
                        {shouldShowNativeAd && (
                          <NativeBannerAd300x250
                            slotId={`mentor-post-native-${activeCategory}-${savedOnlyFilter ? 'saved-' : ''}${index + 1}`}
                            variantIndex={Math.floor(index / 8)}
                            className="my-4 sm:my-5"
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </main>

        {/* FIXED BOTTOM AD EXCLUSIVELY INSIDE OPENED POST READER (NOT ON POST GRID HOME PAGE) */}
        {isReaderMode && (
          <SmartNativeAdBar placementId="post-reader-bottom" />
        )}

        {/* 100% REALISTIC GOOGLE ADMOB FULL-SCREEN INTERSTITIAL (30s countdown; Close unlocks at 5s) */}
        <AdMobInterstitialModal
          open={interstitialOpen}
          creative={liveInterstitialCreative}
          elapsedSec={interstitialElapsedSec}
          slotId={activeInterstitialSlotRef.current}
          onClose={handleCloseInterstitial}
        />
      </div>
    );
  }
);

MentorPostView.displayName = 'MentorPostView';
