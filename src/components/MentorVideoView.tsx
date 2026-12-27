import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ChevronDown,
  ClipboardPaste,
  Folder,
  Layers,
  Link2,
  LocateFixed,
  Menu,
  Play,
  Plus,
  Sparkles,
  WifiOff,
  X,
  Youtube,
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
  extractYouTubeVideoId,
  getOrderedMentorVideos,
  MENTOR_VIDEO_TOPIC_CATEGORIES,
  MentorVideoCategory,
  MentorVideoItem,
  MentorVideoTopicCategory,
  saveCustomMentorVideo,
  updateCustomMentorVideoTitle,
} from '../data/mentorPosts';
import { MentorTrack } from '../types';
import { useNetworkState } from '../utils/network';

interface MentorVideoViewProps {
  track: MentorTrack;
  initialCategory?: MentorVideoCategory;
  lowDataMode?: boolean;
  menuOpen?: boolean;
  onOpenMenu?: () => void;
  onSubScreenChange?: (subId: string | null) => void;
  onBack: () => void;
}

export const MentorVideoView: React.FC<MentorVideoViewProps> = memo(
  ({
    track,
    initialCategory = 'bhartea',
    lowDataMode = false,
    menuOpen = false,
    onOpenMenu,
    onSubScreenChange,
    onBack,
  }) => {
    const { isOnline, isWeakConnection } = useNetworkState();
    const { headerStyle: videoHeaderStyle } = useTopBarTheme('mentor:video');
    const saveBandwidth = Boolean(
      lowDataMode || isWeakConnection || import.meta.env.DEV
    );
    const preferredQuality = saveBandwidth ? 'small' : 'medium';

    const [activeCategory, setActiveCategory] =
      useState<MentorVideoCategory>(initialCategory);
    const [activeTopic, setActiveTopic] =
      useState<MentorVideoTopicCategory>('ALL');
    const [videos, setVideos] = useState<MentorVideoItem[]>(() =>
      getOrderedMentorVideos(track, initialCategory, 'ALL')
    );
    const [playingInstanceKey, setPlayingInstanceKey] = useState<string | null>(
      null
    );
    const [cycleCount, setCycleCount] = useState(1);

    const [viewportSize, setViewportSize] = useState<{
      width: number;
      height: number;
      orientationType: string;
      isLandscapeMedia: boolean;
    }>(() => ({
      width: typeof window !== 'undefined' ? window.innerWidth : 390,
      height: typeof window !== 'undefined' ? window.innerHeight : 844,
      orientationType:
        typeof window !== 'undefined'
          ? window.screen?.orientation?.type ?? ''
          : '',
      isLandscapeMedia:
        typeof window !== 'undefined'
          ? Boolean(window.matchMedia?.('(orientation: landscape)').matches)
          : false,
    }));

    const [pasteOpen, setPasteOpen] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [isCategoryHidden, setIsCategoryHidden] = useState(false);
    const [selectedMenuOption, setSelectedMenuOption] = useState<string | null>(
      null
    );
    const [linkInput, setLinkInput] = useState('');
    const [linkError, setLinkError] = useState<string | null>(null);
    const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>(
      {}
    );

    useEffect(() => {
      setActiveCategory(initialCategory);
    }, [initialCategory]);

    useEffect(() => {
      if (playingInstanceKey !== null) {
        onSubScreenChange?.('mentor-video-player');
      } else if (pasteOpen) {
        onSubScreenChange?.('mentor-video-paste');
      } else if (activeCategory === 'youtube') {
        onSubScreenChange?.('mentor-video-youtube');
      } else {
        onSubScreenChange?.(null);
      }
    }, [activeCategory, onSubScreenChange, pasteOpen, playingInstanceKey]);

    const activeIframeRef = useRef<HTMLIFrameElement | null>(null);
    const playingArticleRef = useRef<HTMLElement | null>(null);
    const qualityInitializedForRef = useRef<string | null>(null);
    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const bottomSentinelRef = useRef<HTMLDivElement | null>(null);
    const lastScrollYRef = useRef(0);

    // Sync silently with device's official OS screen orientation
    useEffect(() => {
      if (typeof window === 'undefined') return;
      try {
        const orientationApi = window.screen?.orientation as
          | { unlock?: () => void }
          | undefined;
        orientationApi?.unlock?.();
      } catch {
        // Ignore unsupported environments
      }

      const landscapeMedia = window.matchMedia?.('(orientation: landscape)');
      const syncViewport = () => {
        setViewportSize({
          width: window.innerWidth,
          height: window.innerHeight,
          orientationType: window.screen?.orientation?.type ?? '',
          isLandscapeMedia: Boolean(
            landscapeMedia ? landscapeMedia.matches : window.innerWidth > window.innerHeight
          ),
        });
      };

      let rotateTimer1 = 0;
      let rotateTimer2 = 0;
      const handleOrientationShift = () => {
        syncViewport();
        if (rotateTimer1) window.clearTimeout(rotateTimer1);
        if (rotateTimer2) window.clearTimeout(rotateTimer2);
        rotateTimer1 = window.setTimeout(syncViewport, 80);
        rotateTimer2 = window.setTimeout(syncViewport, 220);
      };

      syncViewport();
      window.addEventListener('resize', syncViewport, { passive: true });
      window.addEventListener('orientationchange', handleOrientationShift, {
        passive: true,
      });
      const orientationObj = window.screen?.orientation;
      orientationObj?.addEventListener?.('change', handleOrientationShift);
      landscapeMedia?.addEventListener?.('change', handleOrientationShift);

      return () => {
        window.removeEventListener('resize', syncViewport);
        window.removeEventListener('orientationchange', handleOrientationShift);
        orientationObj?.removeEventListener?.('change', handleOrientationShift);
        landscapeMedia?.removeEventListener?.('change', handleOrientationShift);
        if (rotateTimer1) window.clearTimeout(rotateTimer1);
        if (rotateTimer2) window.clearTimeout(rotateTimer2);
      };
    }, []);

    const isMobileViewport =
      Math.min(viewportSize.width, viewportSize.height) <= 900;
    const isDeviceLandscape =
      viewportSize.width > viewportSize.height + 24 &&
      (viewportSize.isLandscapeMedia ||
        viewportSize.orientationType.startsWith('landscape') ||
        isMobileViewport);
    const isLandscapeOverlay =
      Boolean(playingInstanceKey) && isMobileViewport && isDeviceLandscape;

    // Prevent background feed scroll when mobile is in landscape playback
    useEffect(() => {
      if (typeof document === 'undefined') return;
      if (!isLandscapeOverlay) return;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }, [isLandscapeOverlay]);

    const stopVideoPlayback = useCallback(() => {
      setPlayingInstanceKey(null);
      qualityInitializedForRef.current = null;
      try {
        if (typeof document !== 'undefined' && document.fullscreenElement) {
          void document.exitFullscreen?.().catch(() => undefined);
        }
      } catch {
        // Ignore fullscreen exit errors
      }
    }, []);

    const handleScrollToPlayingVideo = useCallback(() => {
      const target = playingArticleRef.current;
      if (!target) return;
      setDropdownOpen(false);
      setPasteOpen(false);
      const rect = target.getBoundingClientRect();
      const headerOffset = window.innerWidth >= 640 ? 112 : 104;
      const targetTop = Math.max(0, window.scrollY + rect.top - headerOffset);
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    }, []);

    const loopedFeed = useMemo(() => {
      if (videos.length === 0) return [];
      const items: { video: MentorVideoItem; instanceKey: string }[] = [];
      for (let cycle = 0; cycle < cycleCount; cycle += 1) {
        for (let i = 0; i < videos.length; i += 1) {
          const video = videos[i];
          items.push({
            video,
            instanceKey: `${cycle}-${video.id}`,
          });
        }
      }
      return items;
    }, [videos, cycleCount]);

    const appendNextLoopCycle = useCallback(() => {
      setCycleCount((prev) => prev + 1);
    }, []);

    // Reload videos cleanly on track, tab, or category topic updates
    useEffect(() => {
      setVideos(getOrderedMentorVideos(track, activeCategory, activeTopic));
      setPlayingInstanceKey(null);
      setCycleCount(1);
      setIsCategoryHidden(false);
      lastScrollYRef.current = 0;
      qualityInitializedForRef.current = null;
      setLinkError(null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, [track, activeCategory, activeTopic]);

    // Hide category strip when scrolling down + append next loop cycle near bottom
    useEffect(() => {
      if (videos.length === 0) return;

      const sentinel = bottomSentinelRef.current;
      let observer: IntersectionObserver | null = null;
      if (sentinel && typeof IntersectionObserver !== 'undefined') {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              appendNextLoopCycle();
            }
          },
          { rootMargin: '900px 0px' }
        );
        observer.observe(sentinel);
      }

      let ticking = false;
      const handleScroll = () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          ticking = false;
          const docEl = document.documentElement;
          const currentY = Math.max(0, window.scrollY || docEl.scrollTop || 0);
          const delta = currentY - lastScrollYRef.current;

          if (currentY <= 16) {
            setIsCategoryHidden(false);
          } else if (delta > 4 && currentY > 24) {
            setIsCategoryHidden(true);
          } else if (delta < -6) {
            setIsCategoryHidden(false);
          }
          lastScrollYRef.current = currentY;

          const scrollBottom = window.innerHeight + currentY;
          if (scrollBottom >= docEl.scrollHeight - 900) {
            appendNextLoopCycle();
          }
        });
      };

      window.addEventListener('scroll', handleScroll, { passive: true });
      return () => {
        observer?.disconnect();
        window.removeEventListener('scroll', handleScroll);
      };
    }, [appendNextLoopCycle, videos.length]);

    // Close dropdown when clicking outside
    useEffect(() => {
      if (!dropdownOpen) return;
      const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
        if (
          dropdownRef.current &&
          e.target instanceof Node &&
          !dropdownRef.current.contains(e.target)
        ) {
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

    // Listen to YouTube IFrame API state to initialize 360p quality once per video
    // while keeping playback uninterrupted during any scrolling or rotation.
    useEffect(() => {
      if (!playingInstanceKey) return;

      const handleYouTubeMessage = (event: MessageEvent) => {
        if (
          typeof event.origin === 'string' &&
          !event.origin.includes('youtube.com') &&
          !event.origin.includes('youtube-nocookie.com')
        ) {
          return;
        }

        let payload: unknown = event.data;
        if (typeof payload === 'string') {
          try {
            payload = JSON.parse(payload);
          } catch {
            return;
          }
        }

        if (!payload || typeof payload !== 'object') return;
        const msg = payload as {
          event?: string;
          info?:
            | number
            | {
                playerState?: number;
                videoData?: { video_id?: string; title?: string };
              };
        };

        if (
          msg.event === 'infoDelivery' &&
          msg.info &&
          typeof msg.info === 'object' &&
          msg.info.videoData?.video_id &&
          msg.info.videoData?.title
        ) {
          const liveId = msg.info.videoData.video_id;
          const liveTitle = msg.info.videoData.title.trim();
          if (liveTitle) {
            updateCustomMentorVideoTitle(track, activeCategory, liveId, liveTitle);
            setVideos((prev) =>
              prev.some((v) => v.youtubeId === liveId && v.title !== liveTitle)
                ? prev.map((v) =>
                    v.youtubeId === liveId ? { ...v, title: liveTitle } : v
                  )
                : prev
            );
          }
        }

        let nextState: number | undefined;
        if (msg.event === 'onStateChange' && typeof msg.info === 'number') {
          nextState = msg.info;
        } else if (
          msg.event === 'infoDelivery' &&
          msg.info &&
          typeof msg.info === 'object' &&
          typeof msg.info.playerState === 'number'
        ) {
          nextState = msg.info.playerState;
        }

        // Request 240p ('small') on weak/low-data connections, else 360p ('medium')
        if (
          (nextState === 1 || nextState === 3 || nextState === 5) &&
          qualityInitializedForRef.current !== playingInstanceKey
        ) {
          qualityInitializedForRef.current = playingInstanceKey;
          const win = activeIframeRef.current?.contentWindow;
          if (win) {
            try {
              win.postMessage(
                JSON.stringify({
                  event: 'command',
                  func: 'setPlaybackQuality',
                  args: [preferredQuality],
                }),
                '*'
              );
            } catch {
              // Ignore cross-origin restrictions
            }
          }
        }
      };

      window.addEventListener('message', handleYouTubeMessage);
      return () => window.removeEventListener('message', handleYouTubeMessage);
    }, [activeCategory, playingInstanceKey, preferredQuality, track]);

    const handleIframeLoad = useCallback(() => {
      const win = activeIframeRef.current?.contentWindow;
      if (!win) return;
      try {
        win.postMessage(JSON.stringify({ event: 'listening' }), '*');
        win.postMessage(
          JSON.stringify({
            event: 'command',
            func: 'addEventListener',
            args: ['onStateChange'],
          }),
          '*'
        );
        win.postMessage(
          JSON.stringify({
            event: 'command',
            func: 'setPlaybackQuality',
            args: [preferredQuality],
          }),
          '*'
        );
      } catch {
        // Cross-origin frame might block messaging in restricted WebViews
      }
    }, [preferredQuality]);

    const handlePasteFromClipboard = useCallback(async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text) {
          setLinkInput(text.trim());
          setLinkError(null);
        }
      } catch {
        // Clipboard permission unavailable; user can paste manually
      }
    }, []);

    const handleAddVideoLink = useCallback(
      (e: React.FormEvent) => {
        e.preventDefault();
        const ytId = extractYouTubeVideoId(linkInput);
        if (!ytId) {
          setLinkError('Valid YouTube link ya video ID paste karein.');
          return;
        }

        const targetTopic =
          activeTopic === 'ALL' ? 'BHARTEA.500K' : activeTopic;
        saveCustomMentorVideo(track, activeCategory, ytId, undefined, targetTopic);
        setVideos(getOrderedMentorVideos(track, activeCategory, activeTopic));
        setPlayingInstanceKey(null);
        setCycleCount(1);
        setIsCategoryHidden(false);
        lastScrollYRef.current = 0;
        setLinkInput('');
        setLinkError(null);
        setPasteOpen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        if (isOnline && typeof fetch === 'function') {
          void fetch(
            `https://noembed.com/embed?url=${encodeURIComponent(
              `https://www.youtube.com/watch?v=${ytId}`
            )}`
          )
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { title?: string } | null) => {
              if (data?.title) {
                updateCustomMentorVideoTitle(
                  track,
                  activeCategory,
                  ytId,
                  data.title
                );
                setVideos(
                  getOrderedMentorVideos(track, activeCategory, activeTopic)
                );
              }
            })
            .catch(() => undefined);
        }
      },
      [activeCategory, activeTopic, isOnline, linkInput, track]
    );

    const embedOrigin =
      typeof window !== 'undefined'
        ? encodeURIComponent(window.location.origin)
        : '';

    return (
      <div className="min-h-[100dvh] w-full bg-[#06080F] text-slate-100 pb-14 app-footer-pad">
        {/* FIXED TOP NAVIGATION BAR + CATEGORY STRIP BELOW IT */}
        <header
          style={videoHeaderStyle}
          className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full z-40 bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-b border-amber-500/25 shadow-[0_6px_22px_rgba(0,0,0,0.6)] select-none [&_button]:touch-manipulation"
        >
          {/* Top Action Row */}
          <div className="w-full pl-1 pr-2.5 sm:pl-1.5 sm:pr-5 h-14 sm:h-16 app-topbar-inner app-bar-safe-x flex items-center justify-between gap-1.5 touch-none">
            {/* Left: Flush-Left 3-Line Menu Icon + Back Icon */}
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
                onClick={onBack}
                aria-label="Back"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-[transform,background-color] active:scale-90 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <ArrowLeft
                  className="w-4 h-4 stroke-[2.5] animate-back-nudge"
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* Middle: VIDEO Title */}
            <div className="flex-1 min-w-0 flex items-center justify-center px-1">
              <h1 className="text-sm sm:text-base font-extrabold tracking-[0.14em] text-amber-300 uppercase truncate">
                VIDEO
              </h1>
            </div>

            {/* Right: Color Theme + Jump to Playing Video + Dropdown Options + Paste Link Button */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <TopBarColorButton
                barKey="mentor:video"
                barLabel="Video Top Bar"
                previewTitle="VIDEO"
              />
              <button
                type="button"
                onClick={handleScrollToPlayingVideo}
                disabled={!playingInstanceKey}
                title={
                  playingInstanceKey
                    ? 'Jump to playing video'
                    : 'Play a video first to jump to it'
                }
                aria-label="Jump to currently playing video"
                className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-[transform,background-color,opacity] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  playingInstanceKey
                    ? 'bg-amber-400 hover:bg-amber-300 border-amber-300 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.45)] cursor-pointer active:scale-90'
                    : 'bg-white/5 border-white/10 text-slate-500 opacity-50 cursor-not-allowed'
                }`}
              >
                <LocateFixed className="w-4 h-4" aria-hidden="true" />
              </button>

              <div ref={dropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setPasteOpen(false);
                    setDropdownOpen((prev) => !prev);
                  }}
                  aria-label="More options"
                  aria-haspopup="menu"
                  aria-expanded={dropdownOpen}
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                    dropdownOpen
                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                      : 'bg-white/10 hover:bg-white/15 border-white/20 text-slate-100'
                  }`}
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      dropdownOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {dropdownOpen && (
                  <div
                    role="menu"
                    aria-label="Dropdown icon options"
                    className="absolute right-0 top-11 p-2 rounded-2xl bg-[#271610] border-2 border-amber-400/75 shadow-[0_14px_34px_rgba(0,0,0,0.85)] flex items-center gap-2 z-50"
                  >
                    {[
                      { id: 'opt-1', label: 'Option 1', Icon: BookOpen },
                      { id: 'opt-2', label: 'Option 2', Icon: Layers },
                      { id: 'opt-3', label: 'Option 3', Icon: Bookmark },
                      { id: 'opt-4', label: 'Option 4', Icon: Folder },
                    ].map(({ id, label, Icon }) => {
                      const isSelected = selectedMenuOption === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="menuitem"
                          aria-label={label}
                          onClick={() => {
                            setSelectedMenuOption(id);
                            setDropdownOpen(false);
                          }}
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-[transform,background-color] active:scale-90 cursor-pointer ${
                            isSelected
                              ? 'bg-amber-400/20 border-amber-400 text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.25)]'
                              : 'bg-white/10 hover:bg-white/20 border-white/15 text-slate-200'
                          }`}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setDropdownOpen(false);
                  setPasteOpen((prev) => !prev);
                  setLinkError(null);
                }}
                aria-label={pasteOpen ? 'Close Paste Link' : 'Paste Video Link'}
                aria-expanded={pasteOpen}
                className={`w-9 h-9 sm:w-auto sm:px-3 rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                  pasteOpen
                    ? 'bg-amber-400 border-amber-300 text-slate-950'
                    : 'bg-white/10 hover:bg-white/15 border-white/20 text-amber-300'
                }`}
              >
                {pasteOpen ? (
                  <X className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Link2 className="w-4 h-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {pasteOpen ? 'Close' : 'Add Link'}
                </span>
              </button>
            </div>
          </div>

          {/* PASTE YOUTUBE LINK DRAWER (UPLOADS TO SELECTED CATEGORY AT TOP) */}
          {pasteOpen && (
            <form
              onSubmit={handleAddVideoLink}
              className="w-full px-3 sm:px-5 pb-3 pt-2 bg-[#120906] border-t border-amber-500/20 space-y-2 touch-auto"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={linkInput}
                  onChange={(e) => {
                    setLinkInput(e.target.value);
                    setLinkError(null);
                  }}
                  placeholder={`Paste YouTube link for ${activeCategory.toUpperCase()}...`}
                  aria-label="YouTube video link"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#070A14] border border-white/20 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={handlePasteFromClipboard}
                  title="Paste from clipboard"
                  className="px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-amber-300 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Paste</span>
                </button>
                <button
                  type="submit"
                  disabled={!linkInput.trim()}
                  className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>

              {linkError && (
                <p className="text-[11px] font-semibold text-rose-400">
                  {linkError}
                </p>
              )}
            </form>
          )}
        </header>

        {/* CATEGORY FILTER BAR BELOW TOP NAVIGATION BAR — HIDES SMOOTHLY ON SCROLL */}
        <nav
          aria-label="Video Sources and Topic Categories"
          className={`fixed top-[calc(var(--vv-top,0px)+3.5rem)] sm:top-[calc(var(--vv-top,0px)+4rem)] left-[var(--vv-left,0px)] w-full z-30 h-11 app-video-catbar app-bar-safe-x px-2.5 sm:px-5 border-b border-amber-500/20 bg-[#110805]/95 shadow-[0_6px_18px_rgba(0,0,0,0.45)] flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x select-none [&_button]:touch-manipulation transition-[transform,opacity] duration-200 ease-out will-change-transform ${
            isCategoryHidden || pasteOpen
              ? '-translate-y-full opacity-0 pointer-events-none'
              : 'translate-y-0 opacity-100 pointer-events-auto'
          }`}
        >
          <button
            type="button"
            aria-pressed={activeCategory === 'bhartea'}
            onClick={() => {
              setDropdownOpen(false);
              setActiveCategory('bhartea');
            }}
            className={`h-8 px-3 rounded-lg border text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              activeCategory === 'bhartea'
                ? 'bg-amber-400 border-amber-300 text-slate-950 shadow-[0_0_10px_rgba(251,191,36,0.35)]'
                : 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>BHARTEA</span>
          </button>

          <button
            type="button"
            aria-pressed={activeCategory === 'youtube'}
            onClick={() => {
              setDropdownOpen(false);
              setActiveCategory('youtube');
            }}
            className={`h-8 px-3 rounded-lg border text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
              activeCategory === 'youtube'
                ? 'bg-rose-500 border-rose-400 text-white shadow-[0_0_10px_rgba(244,63,94,0.4)]'
                : 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
            }`}
          >
            <Youtube className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>YOUTUBE</span>
          </button>

          <span aria-hidden="true" className="w-px h-5 bg-white/20 shrink-0" />

          {MENTOR_VIDEO_TOPIC_CATEGORIES.map((cat) => {
            const isSelected = activeTopic === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setDropdownOpen(false);
                  setActiveTopic(cat.id);
                }}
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

        {/* MAIN CONTENT — INFINITE MOBILE-ADJUSTABLE VIDEO FEED */}
        <main className="w-full pt-[100px] sm:pt-[108px] app-video-main space-y-5 sm:space-y-7">
          {!isOnline && (
            <div className="mx-3 sm:mx-5 mt-3 rounded-xl bg-amber-500/15 border border-amber-400/40 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-amber-200">
              <WifiOff
                className="w-4 h-4 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              <span>
                Internet required to stream YouTube videos — Notes, PYQs, CBT
                Tests, PDFs &amp; Library work completely offline.
              </span>
            </div>
          )}

          {loopedFeed.length === 0 && (
            <div className="mx-3 sm:mx-5 rounded-2xl bg-[#0C1222] border border-white/10 p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-200">
                Is tab me {activeTopic} category ke videos nahi hain.
              </p>
              <button
                type="button"
                onClick={() => setActiveTopic('ALL')}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Show ALL Videos
              </button>
            </div>
          )}

          <div className="w-full max-w-7xl mx-auto grid grid-cols-1 landscape:grid-cols-2 lg:grid-cols-3 gap-y-5 sm:gap-y-7 landscape:gap-4 landscape:px-4">
          {loopedFeed.map(({ video, instanceKey }) => {
            const isPlaying = playingInstanceKey === instanceKey;
            const thumbUrl = saveBandwidth
              ? `https://i.ytimg.com/vi/${video.youtubeId}/mqdefault.jpg`
              : `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`;

            return (
              <article
                key={instanceKey}
                ref={isPlaying ? playingArticleRef : undefined}
                className={
                  isPlaying
                    ? 'w-full bg-[#090C14] relative landscape:col-span-full landscape:max-w-4xl landscape:mx-auto'
                    : 'w-full bg-[#090C14] landscape:rounded-2xl landscape:overflow-hidden landscape:border landscape:border-white/10 cv-auto-card'
                }
              >
                {isPlaying ? (
                  <>
                    {/* Preserve exact inline feed height when player expands into full-screen landscape overlay */}
                    {isLandscapeOverlay && (
                      <div
                        className="w-full aspect-video bg-black"
                        aria-hidden="true"
                      />
                    )}

                    {/* Persistent player stage — expands edge-to-edge when mobile device rotates to landscape */}
                    <div
                      className={
                        isLandscapeOverlay
                          ? 'fixed inset-0 z-[90] bg-black flex items-center justify-center overflow-hidden pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]'
                          : 'w-full aspect-video bg-black relative overflow-hidden'
                      }
                    >
                      <div className="w-full h-full relative bg-black flex items-center justify-center">
                        {isOnline ? (
                          <iframe
                            key={instanceKey}
                            ref={activeIframeRef}
                            onLoad={handleIframeLoad}
                            src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&loop=1&playlist=${video.youtubeId}&rel=0&playsinline=1&vq=${preferredQuality}&enablejsapi=1${
                              embedOrigin ? `&origin=${embedOrigin}` : ''
                            }`}
                            title={video.title}
                            referrerPolicy="strict-origin-when-cross-origin"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share"
                            allowFullScreen
                            className="w-full h-full border-0 block"
                          />
                        ) : (
                          <div className="w-full h-full bg-[#0B1020] flex flex-col items-center justify-center p-4 text-center gap-2">
                            <WifiOff
                              className="w-6 h-6 text-amber-300"
                              aria-hidden="true"
                            />
                            <p className="text-xs sm:text-sm font-semibold text-slate-200">
                              Waiting for internet to stream this video
                            </p>
                            <button
                              type="button"
                              onClick={stopVideoPlayback}
                              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-amber-300 cursor-pointer"
                            >
                              Close Player
                            </button>
                          </div>
                        )}

                        {isLandscapeOverlay && (
                          <button
                            type="button"
                            onClick={stopVideoPlayback}
                            aria-label="Close Video Player"
                            className="absolute top-[max(0.75rem,env(safe-area-inset-top,0px))] right-[max(0.75rem,env(safe-area-inset-right,0px))] z-20 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 border border-white/25 text-white flex items-center justify-center backdrop-blur-md cursor-pointer"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="w-full aspect-video bg-black relative overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        setPasteOpen(false);
                        setDropdownOpen(false);
                        qualityInitializedForRef.current = null;
                        setPlayingInstanceKey(instanceKey);
                      }}
                      aria-label={`Play ${video.title}`}
                      className="group w-full h-full relative block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                    >
                      {!brokenThumbs[video.youtubeId] ? (
                        <img
                          src={thumbUrl}
                          alt={video.title}
                          loading="lazy"
                          decoding="async"
                          onError={() =>
                            setBrokenThumbs((prev) => ({
                              ...prev,
                              [video.youtubeId]: true,
                            }))
                          }
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#0F172A] via-[#0B1020] to-[#06080F] flex items-end p-3">
                          <span className="text-[11px] font-semibold text-slate-400">
                            {isOnline
                              ? 'Video Ready'
                              : 'Offline Thumbnail Unavailable'}
                          </span>
                        </div>
                      )}
                      <div className="pointer-events-none absolute inset-0 bg-black/15 group-hover:bg-black/5 transition-colors flex items-center justify-center">
                        <span className="w-11 h-11 rounded-full bg-red-600/85 group-hover:bg-red-500 border border-white/25 text-white flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.55)] transition-transform group-hover:scale-110">
                          <Play
                            className="w-4 h-4 fill-white ml-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </button>
                  </div>
                )}

                {/* ONLY THE VIDEO TITLE BELOW EACH VIDEO */}
                <div className="px-3.5 sm:px-5 py-3 bg-[#090C14] border-b border-white/10">
                  <h3 className="text-sm sm:text-base font-semibold text-slate-100 leading-snug line-clamp-2">
                    {video.title}
                  </h3>
                </div>
              </article>
            );
          })}
          </div>
          <div
            ref={bottomSentinelRef}
            className="h-4 w-full"
            aria-hidden="true"
          />
        </main>
      </div>
    );
  }
);

MentorVideoView.displayName = 'MentorVideoView';
