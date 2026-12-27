import {
  Award,
  BarChart3,
  BookHeart,
  BookMarked,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Cpu,
  FileText,
  Flame,
  FolderKanban,
  Gamepad2,
  GraduationCap,
  Library,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Youtube,
  Zap,
} from 'lucide-react';
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { SUBJECT_META } from '../data/subjectMeta';
import {
  ActiveRoute,
  AppProgressState,
  HomeCategoryId,
  MentorTrack,
  SubjectId,
} from '../types';
import { adSystem } from '../utils/adSystem';
import { prefetchRouteView } from '../utils/network';
import { useSectionAdminConfig } from '../utils/sectionAdminStore';
import { useAdSystem } from './AdSlot';
import { useCloudMedia } from './CloudMediaVault';
import { BannerCarousel, BannerSlideItem } from './SharedChrome';
import { DisciplinePushAnimation } from './DisciplinePushAnimation';
import { runBannerTargetAction } from './SectionCustomStage';

export const HOME_CATEGORIES: {
  id: HomeCategoryId;
  label: string;
  Icon: React.FC<{ className?: string }>;
  activeClass: string;
  iconActiveClass: string;
  badgeTextClass: string;
}[] = [
  {
    id: 'book',
    label: 'Book',
    Icon: BookOpen,
    activeClass:
      'bg-gradient-to-b from-amber-500/25 to-amber-600/10 border-amber-400/80 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.28)]',
    iconActiveClass: 'text-amber-300',
    badgeTextClass: 'text-amber-300',
  },
  {
    id: 'revision',
    label: 'Revision',
    Icon: Zap,
    activeClass:
      'bg-gradient-to-b from-sky-500/25 to-blue-600/10 border-sky-400/80 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.28)]',
    iconActiveClass: 'text-sky-300',
    badgeTextClass: 'text-sky-300',
  },
  {
    id: 'formula',
    label: 'Formula',
    Icon: Sparkles,
    activeClass:
      'bg-gradient-to-b from-emerald-500/25 to-emerald-700/10 border-emerald-400/80 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.28)]',
    iconActiveClass: 'text-emerald-300',
    badgeTextClass: 'text-emerald-300',
  },
  {
    id: 'notes',
    label: 'Notes',
    Icon: FileText,
    activeClass:
      'bg-gradient-to-b from-violet-500/25 to-purple-700/10 border-violet-400/80 text-violet-100 shadow-[0_0_16px_rgba(167,139,250,0.28)]',
    iconActiveClass: 'text-violet-300',
    badgeTextClass: 'text-violet-300',
  },
  {
    id: 'practice',
    label: 'Practice',
    Icon: Target,
    activeClass:
      'bg-gradient-to-b from-orange-500/25 to-rose-700/10 border-orange-400/80 text-orange-100 shadow-[0_0_16px_rgba(251,146,60,0.28)]',
    iconActiveClass: 'text-orange-300',
    badgeTextClass: 'text-orange-300',
  },
];

export const ICON_LIBRARY: {
  id: string;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'BookOpen', label: 'Book Open', Icon: BookOpen },
  { id: 'Zap', label: 'Lightning Zap', Icon: Zap },
  { id: 'Sparkles', label: 'Sparkles Formula', Icon: Sparkles },
  { id: 'FileText', label: 'Notes Document', Icon: FileText },
  { id: 'Target', label: 'Practice Target', Icon: Target },
  { id: 'Trophy', label: 'Trophy Rank', Icon: Trophy },
  { id: 'Award', label: 'Award Badge', Icon: Award },
  { id: 'Bookmark', label: 'Bookmark', Icon: Bookmark },
  { id: 'BarChart3', label: 'Analysis Chart', Icon: BarChart3 },
  { id: 'Gamepad2', label: 'Game Coin', Icon: Gamepad2 },
  { id: 'GraduationCap', label: 'Graduation Cap', Icon: GraduationCap },
  { id: 'CheckCircle2', label: 'Check Circle', Icon: CheckCircle2 },
  { id: 'Library', label: 'Library Vault', Icon: Library },
  { id: 'FolderKanban', label: 'Kanban Folder', Icon: FolderKanban },
  { id: 'Star', label: 'Star Gold', Icon: Star },
  { id: 'ShieldCheck', label: 'Shield Security', Icon: ShieldCheck },
  { id: 'Flame', label: 'Flame Hot', Icon: Flame },
  { id: 'Compass', label: 'Compass Nav', Icon: Compass },
  { id: 'Cpu', label: 'Processor CPU', Icon: Cpu },
  { id: 'BookMarked', label: 'Book Marked', Icon: BookMarked },
];

export function resolveCategoryIcon(
  iconName?: string
): React.FC<{ className?: string; style?: React.CSSProperties }> {
  const found = ICON_LIBRARY.find((i) => i.id === iconName);
  return found ? found.Icon : BookOpen;
}

export const PYQ_CATEGORIES: {
  id: string;
  label: string;
  Icon: React.FC<{ className?: string }>;
  activeClass: string;
  iconActiveClass: string;
  badgeTextClass: string;
}[] = [
  {
    id: 'pyq-all',
    label: 'All PYQs',
    Icon: BookOpen,
    activeClass:
      'bg-gradient-to-b from-violet-500/25 to-purple-600/10 border-violet-400/80 text-violet-100 shadow-[0_0_16px_rgba(167,139,250,0.28)]',
    iconActiveClass: 'text-violet-300',
    badgeTextClass: 'text-violet-300',
  },
  {
    id: 'pyq-physics',
    label: 'Physics PYQ',
    Icon: Zap,
    activeClass:
      'bg-gradient-to-b from-blue-500/25 to-blue-600/10 border-blue-400/80 text-blue-100 shadow-[0_0_16px_rgba(59,130,246,0.28)]',
    iconActiveClass: 'text-blue-300',
    badgeTextClass: 'text-blue-300',
  },
  {
    id: 'pyq-chemistry',
    label: 'Chem PYQ',
    Icon: Sparkles,
    activeClass:
      'bg-gradient-to-b from-emerald-500/25 to-emerald-700/10 border-emerald-400/80 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.28)]',
    iconActiveClass: 'text-emerald-300',
    badgeTextClass: 'text-emerald-300',
  },
  {
    id: 'pyq-maths',
    label: 'Maths PYQ',
    Icon: Target,
    activeClass:
      'bg-gradient-to-b from-orange-500/25 to-rose-700/10 border-orange-400/80 text-orange-100 shadow-[0_0_16px_rgba(251,146,60,0.28)]',
    iconActiveClass: 'text-orange-300',
    badgeTextClass: 'text-orange-300',
  },
  {
    id: 'pyq-shifts',
    label: 'Shift Papers',
    Icon: FileText,
    activeClass:
      'bg-gradient-to-b from-cyan-500/25 to-sky-700/10 border-cyan-400/80 text-cyan-100 shadow-[0_0_16px_rgba(6,182,212,0.28)]',
    iconActiveClass: 'text-cyan-300',
    badgeTextClass: 'text-cyan-300',
  },
  {
    id: 'pyq-mock',
    label: 'Mock PYQ',
    Icon: Trophy,
    activeClass:
      'bg-gradient-to-b from-amber-500/25 to-yellow-700/10 border-amber-400/80 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.28)]',
    iconActiveClass: 'text-amber-300',
    badgeTextClass: 'text-amber-300',
  },
];

interface HomeViewProps {
  progress: AppProgressState;
  mode?: 'home' | 'pyq';
  selectedCategory?: HomeCategoryId | null;
  onSelectCategory?: (category: HomeCategoryId | null) => void;
  onSelectSubject: (subjectId: SubjectId) => void;
  onChangeMentorTrack?: (track: MentorTrack) => void;
  onSelectMentorTrack?: (track: MentorTrack) => void;
  onNavigate: (route: ActiveRoute) => void;
}

const MENTOR_TRACKS: {
  id: MentorTrack;
  label: string;
  subtitle: string;
  Icon: React.FC<{ className?: string }>;
  activeClass: string;
  dividerClass: string;
  iconIdleClass: string;
  iconActiveClass: string;
}[] = [
  {
    id: '11th',
    label: '11th',
    subtitle: 'Foundation',
    Icon: BookOpen,
    activeClass:
      'bg-gradient-to-b from-[#1A357A] to-[#0F2052] border-blue-300/80 text-white shadow-[0_0_20px_rgba(59,130,246,0.34)]',
    dividerClass: 'border-blue-300/40',
    iconIdleClass: 'bg-blue-500/20 border-blue-400/35 text-blue-300',
    iconActiveClass: 'bg-blue-400 border-blue-200 text-slate-950',
  },
  {
    id: '12th',
    label: '12th',
    subtitle: 'Boards + JEE',
    Icon: Award,
    activeClass:
      'bg-gradient-to-b from-[#0F5239] to-[#083021] border-emerald-300/80 text-white shadow-[0_0_20px_rgba(16,185,129,0.34)]',
    dividerClass: 'border-emerald-300/40',
    iconIdleClass: 'bg-emerald-500/20 border-emerald-400/35 text-emerald-300',
    iconActiveClass: 'bg-emerald-400 border-emerald-200 text-slate-950',
  },
  {
    id: 'DROPPER',
    label: 'DROPPER',
    subtitle: 'Full Syllabus',
    Icon: Target,
    activeClass:
      'bg-gradient-to-b from-[#592F0E] to-[#331906] border-amber-300/80 text-amber-50 shadow-[0_0_22px_rgba(251,191,36,0.36)]',
    dividerClass: 'border-amber-300/40',
    iconIdleClass: 'bg-amber-400/20 border-amber-400/40 text-amber-300',
    iconActiveClass: 'bg-amber-400 border-amber-200 text-slate-950',
  },
];

export const HomeView: React.FC<HomeViewProps> = memo(({
  progress,
  mode = 'home',
  selectedCategory = null,
  onSelectCategory,
  onSelectSubject,
  onChangeMentorTrack,
  onSelectMentorTrack,
  onNavigate,
}) => {
  const adminSection = useSectionAdminConfig(mode === 'pyq' ? 'pyq' : 'home');
  const physics11 = SUBJECT_META.find((s) => s.id === 'physics-11')!;
  const physics12 = SUBJECT_META.find((s) => s.id === 'physics-12')!;
  const physicalChem = SUBJECT_META.find((s) => s.id === 'physical-chemistry')!;
  const inorganicChem = SUBJECT_META.find((s) => s.id === 'inorganic-chemistry')!;
  const organicChem = SUBJECT_META.find((s) => s.id === 'organic-chemistry')!;
  const maths11 = SUBJECT_META.find((s) => s.id === 'maths-11')!;
  const maths12 = SUBJECT_META.find((s) => s.id === 'maths-12')!;

  const chemistryList = [physicalChem, inorganicChem, organicChem];

  const lastTapAtRef = useRef<number>(0);
  const lastOpenedAtRef = useRef<number>(0);
  const classDropdownRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const pullSlotRef = useRef<HTMLDivElement | null>(null);
  const pullIconRef = useRef<HTMLSpanElement | null>(null);
  const gestureRef = useRef<{
    active: boolean;
    dragging: boolean;
    startY: number;
    startX: number;
    pullPx: number;
    source: 'touch' | 'mouse' | null;
  }>({
    active: false,
    dragging: false,
    startY: 0,
    startX: 0,
    pullPx: 0,
    source: null,
  });
  const refreshTimerRef = useRef<number | null>(null);

  const [classMenuOpen, setClassMenuOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(true);
  const [menuLeftPx, setMenuLeftPx] = useState<number>(8);
  const [categoryClickCount, setCategoryClickCount] = useState(0);
  const [pullPhase, setPullPhase] = useState<
    'idle' | 'pulling' | 'ready' | 'refreshing' | 'done'
  >('idle');
  const [refreshCycle, setRefreshCycle] = useState(0);
  const pullPhaseRef = useRef(pullPhase);
  pullPhaseRef.current = pullPhase;
  const classMenuOpenRef = useRef(classMenuOpen);
  classMenuOpenRef.current = classMenuOpen;

  const { isOnline, runtimeContext } = useAdSystem();
  const { syncRemoteManifest, refreshVault } = useCloudMedia();

  const PULL_THRESHOLD = 66;
  const MAX_PULL_PX = 104;

  const applyPullVisual = useCallback((heightPx: number, immediate: boolean) => {
    const slot = pullSlotRef.current;
    if (slot) {
      slot.style.transitionDuration = immediate ? '0ms' : '220ms';
      slot.style.height = `${Math.max(0, Math.round(heightPx))}px`;
      slot.style.opacity = heightPx > 4 ? '1' : '0';
    }
    const iconEl = pullIconRef.current;
    if (iconEl) {
      iconEl.style.transform = `rotate(${Math.round(heightPx * 3.2)}deg)`;
    }
  }, []);

  const triggerHomeRefresh = useCallback(async () => {
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }

    setPullPhase('refreshing');
    applyPullVisual(56, false);

    const minFeedbackDelay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 560);
    });

    const swUpdateTask =
      isOnline &&
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator
        ? navigator.serviceWorker
            .getRegistration()
            .then((reg) => reg?.update())
            .catch(() => {})
        : Promise.resolve();

    const adRefreshTask = isOnline
      ? adSystem.initializeForNetwork(runtimeContext).catch(() => {})
      : Promise.resolve();

    await Promise.allSettled([
      minFeedbackDelay,
      syncRemoteManifest(true),
      refreshVault(),
      swUpdateTask,
      adRefreshTask,
    ]);

    setRefreshCycle((c) => c + 1);
    setPullPhase('done');
    applyPullVisual(48, false);

    refreshTimerRef.current = window.setTimeout(() => {
      setPullPhase('idle');
      applyPullVisual(0, false);
      refreshTimerRef.current = null;
    }, 850);
  }, [
    applyPullVisual,
    isOnline,
    refreshVault,
    runtimeContext,
    syncRemoteManifest,
  ]);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;

    const getScrollTop = () =>
      window.scrollY ||
      document.documentElement.scrollTop ||
      document.body.scrollTop ||
      0;

    const startGesture = (
      clientX: number,
      clientY: number,
      source: 'touch' | 'mouse'
    ) => {
      if (pullPhaseRef.current === 'refreshing' || classMenuOpenRef.current) {
        return;
      }
      if (getScrollTop() > 2) return;
      gestureRef.current = {
        active: true,
        dragging: false,
        startY: clientY,
        startX: clientX,
        pullPx: 0,
        source,
      };
    };

    const moveGesture = (
      clientX: number,
      clientY: number,
      source: 'touch' | 'mouse',
      preventNative?: () => void
    ) => {
      const g = gestureRef.current;
      if (!g.active || g.source !== source) return;

      const dx = Math.abs(clientX - g.startX);
      const dy = clientY - g.startY;

      if (!g.dragging) {
        if (dy < 8) return;
        if (dx > dy || getScrollTop() > 2) {
          g.active = false;
          return;
        }
        g.dragging = true;
      }

      if (dy <= 0) {
        g.pullPx = 0;
        applyPullVisual(0, true);
        if (pullPhaseRef.current !== 'idle') {
          setPullPhase('idle');
        }
        return;
      }

      preventNative?.();
      const damped = Math.min(MAX_PULL_PX, dy * 0.48);
      g.pullPx = damped;
      applyPullVisual(damped, true);
      const nextPhase = damped >= PULL_THRESHOLD ? 'ready' : 'pulling';
      if (pullPhaseRef.current !== nextPhase) {
        setPullPhase(nextPhase);
      }
    };

    const endGesture = (source: 'touch' | 'mouse') => {
      const g = gestureRef.current;
      if (!g.active || g.source !== source) return;
      const shouldRefresh = g.dragging && g.pullPx >= PULL_THRESHOLD;
      g.active = false;
      g.dragging = false;
      g.pullPx = 0;
      g.source = null;

      if (shouldRefresh) {
        void triggerHomeRefresh();
      } else {
        setPullPhase('idle');
        applyPullVisual(0, false);
      }
    };

    const detachActiveTouchListeners = () => {
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
    };

    const detachActiveMouseListeners = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    const finishGesture = (source: 'touch' | 'mouse') => {
      if (source === 'touch') {
        detachActiveTouchListeners();
      } else {
        detachActiveMouseListeners();
      }
      endGesture(source);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      startGesture(t.clientX, t.clientY, 'touch');
      if (gestureRef.current.active && gestureRef.current.source === 'touch') {
        el.addEventListener('touchmove', handleTouchMove, { passive: false });
        el.addEventListener('touchend', handleTouchEnd, { passive: true });
        el.addEventListener('touchcancel', handleTouchEnd, { passive: true });
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      moveGesture(t.clientX, t.clientY, 'touch', () => {
        if (e.cancelable) e.preventDefault();
      });
      if (!gestureRef.current.active) {
        detachActiveTouchListeners();
      }
    };

    const handleTouchEnd = () => finishGesture('touch');

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      startGesture(e.clientX, e.clientY, 'mouse');
      if (gestureRef.current.active && gestureRef.current.source === 'mouse') {
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      moveGesture(e.clientX, e.clientY, 'mouse');
      if (!gestureRef.current.active) {
        detachActiveMouseListeners();
      }
    };

    const handleMouseUp = () => finishGesture('mouse');

    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('mousedown', handleMouseDown);

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('mousedown', handleMouseDown);
      detachActiveTouchListeners();
      detachActiveMouseListeners();
    };
  }, [applyPullVisual, triggerHomeRefresh]);

  const selectedTrackMeta = useMemo(
    () => MENTOR_TRACKS.find((t) => t.id === progress.mentorTrack) || null,
    [progress.mentorTrack]
  );

  const lowerShortcutIcons = useMemo(
    () => [
      {
        id: 'marquee-attendance',
        label: 'ATTENDANCE',
        route: {
          view: 'mentor-attendance',
          track: progress.mentorTrack || '11th',
        } as ActiveRoute,
        Icon: ClipboardCheck,
        boxClass: 'bg-emerald-400/15 border-emerald-400/45 text-emerald-300',
        textClass: 'text-emerald-200',
      },
      {
        id: 'marquee-library',
        label: 'LIBRARY',
        route: { view: 'library', fromView: 'home' } as ActiveRoute,
        Icon: Library,
        boxClass: 'bg-amber-400/15 border-amber-400/45 text-amber-300',
        textClass: 'text-amber-200',
      },
      {
        id: 'marquee-earn-coin',
        label: 'EARN COIN',
        route: { view: 'coin-game' } as ActiveRoute,
        Icon: Gamepad2,
        boxClass: 'bg-yellow-400/20 border-yellow-400/50 text-yellow-300',
        textClass: 'text-yellow-200',
      },
      {
        id: 'marquee-bookmark',
        label: 'BOOKMARK',
        route: { view: 'bookmark' } as ActiveRoute,
        Icon: Bookmark,
        boxClass: 'bg-cyan-400/15 border-cyan-400/45 text-cyan-300',
        textClass: 'text-cyan-200',
      },
      {
        id: 'marquee-analysis',
        label: 'ANALYSIS',
        route: { view: 'analysis' } as ActiveRoute,
        Icon: BarChart3,
        boxClass: 'bg-sky-400/15 border-sky-400/45 text-sky-300',
        textClass: 'text-sky-200',
      },
    ],
    [progress.mentorTrack]
  );

  const toggleClassMenu = useCallback((triggerEl?: HTMLElement | null) => {
    setClassMenuOpen((prev) => {
      const next = !prev;
      if (next && classDropdownRef.current && typeof window !== 'undefined') {
        const containerRect = classDropdownRef.current.getBoundingClientRect();
        const targetRect = triggerEl
          ? triggerEl.getBoundingClientRect()
          : containerRect;
        const spaceBelow = window.innerHeight - containerRect.bottom - 88;
        const spaceAbove = containerRect.top - 68;
        setOpenUpward(spaceBelow < 160 && spaceAbove >= spaceBelow);

        const menuWidth = window.innerWidth >= 640 ? 192 : 176;
        const centerX =
          targetRect.left - containerRect.left + targetRect.width / 2;
        const minLeft = 4;
        const maxLeft = Math.max(minLeft, containerRect.width - menuWidth - 4);
        const clampedLeft = Math.min(
          maxLeft,
          Math.max(minLeft, centerX - menuWidth / 2)
        );
        setMenuLeftPx(clampedLeft);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!classMenuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        classDropdownRef.current &&
        e.target instanceof Node &&
        !classDropdownRef.current.contains(e.target)
      ) {
        setClassMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setClassMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [classMenuOpen]);

  const openDisciplineVideos = useCallback(() => {
    const now = Date.now();
    if (now - lastOpenedAtRef.current < 450) return;
    lastOpenedAtRef.current = now;
    lastTapAtRef.current = 0;
    onNavigate({
      view: 'mentor-post',
      track: progress.mentorTrack || '11th',
      initialTab: 'double-click',
    });
  }, [onNavigate, progress.mentorTrack]);

  const handleCenterBoxClick = useCallback(() => {
    const now = Date.now();
    if (now - lastTapAtRef.current <= 380) {
      openDisciplineVideos();
    } else {
      lastTapAtRef.current = now;
    }
  }, [openDisciplineVideos]);

  const topSlides: BannerSlideItem[] = useMemo(
    () =>
      mode === 'pyq'
        ? [
            {
              id: 'pyq-top-1',
              kicker: '2019–2026 PYQ Bank',
              title: 'Chapter-Wise JEE Main & Adv PYQs',
              subtitle:
                'Solve Shift-Based Practice Questions With Matching Tables, Numericals & Solutions',
              ctaLabel: 'Open Physics PYQs',
              gradientClass:
                'bg-gradient-to-br from-[#231042] via-[#130928] to-[#080412]',
              borderClass: 'border-violet-400/45',
              rightBoxClass: 'bg-[#1A0D33]/85 border border-violet-400/30',
              rightTop: '2019 – 2026',
              rightMid: 'PYQ Vault',
              rightBrand: 'Gurukul Bhartea',
              rightBottom: 'Shift Verified',
              rightFoot: 'Chapter Wise',
              onAction: () => onSelectSubject('physics-11'),
            },
            {
              id: 'pyq-top-2',
              kicker: 'High-Weightage Trends',
              title: 'Repeated Chemistry PYQ Concept Sets',
              subtitle:
                'Filter By Structure, Topic Wise Breakdown & Year-Wise Trends',
              ctaLabel: 'Open Chemistry PYQs',
              gradientClass:
                'bg-gradient-to-br from-[#062E2B] via-[#041C1A] to-[#020E0D]',
              borderClass: 'border-teal-400/45',
              rightBoxClass: 'bg-[#052422]/85 border border-teal-400/30',
              rightTop: 'PYQ Archive',
              rightMid: 'Chem PYQs',
              rightBrand: 'Gurukul Bhartea',
              rightBottom: 'All 3 Tracks',
              rightFoot: 'Topic Sorted',
              onAction: () => onSelectSubject('physical-chemistry'),
            },
            {
              id: 'pyq-top-3',
              kicker: 'Speed & Rank Booster',
              title: 'Master Tough Maths PYQs By Shift',
              subtitle:
                'Practice Assertion Reason, Table Data & Numerical Traps Fast',
              ctaLabel: 'Open Maths PYQs',
              gradientClass:
                'bg-gradient-to-br from-[#3B1510] via-[#210A08] to-[#0E0403]',
              borderClass: 'border-rose-400/45',
              rightBoxClass: 'bg-[#2B0E0A]/85 border border-rose-400/30',
              rightTop: '99.9%ile Drill',
              rightMid: 'Maths PYQs',
              rightBrand: 'Gurukul Bhartea',
              rightBottom: 'Exact Pattern',
              rightFoot: 'Instant Check',
              onAction: () => onSelectSubject('maths-11'),
            },
          ]
        : [
            {
              id: 'top-arjuna',
              kicker: 'Gurukul · Class 11th IIT JEE',
              title: 'Sankalp 11th JEE Track',
              subtitle:
                'Complete Class 11th Physics, Chemistry & Mathematics Foundation For IIT JEE',
              ctaLabel: 'Open Class 11th',
              gradientClass:
                'bg-gradient-to-br from-[#0E1E4F] via-[#091334] to-[#050919]',
              borderClass: 'border-blue-400/45',
              rightBoxClass: 'bg-[#0A173D]/90 border border-blue-400/35',
              rightTop: 'Gurukul Bhartea',
              rightMid: 'SANKALP 11TH',
              rightBrand: 'Class 11th',
              rightBottom: 'IIT JEE Base',
              rightFoot: 'PCM Study Track',
              onAction: () =>
                onSelectMentorTrack
                  ? onSelectMentorTrack('11th')
                  : onSelectSubject('physics-11'),
            },
            {
              id: 'top-lakshya',
              kicker: 'Gurukul · Class 12th IIT JEE',
              title: 'Shikhar 12th JEE Track',
              subtitle:
                'Class 12th Complete IIT JEE Main & Advanced + Board Mastery With Revision',
              ctaLabel: 'Open Class 12th',
              gradientClass:
                'bg-gradient-to-br from-[#092E22] via-[#061C15] to-[#030E0A]',
              borderClass: 'border-emerald-400/45',
              rightBoxClass: 'bg-[#062319]/90 border border-emerald-400/35',
              rightTop: 'Gurukul Bhartea',
              rightMid: 'SHIKHAR 12TH',
              rightBrand: 'Class 12th',
              rightBottom: 'IIT JEE + Boards',
              rightFoot: 'Rank Builder',
              onAction: () =>
                onSelectMentorTrack
                  ? onSelectMentorTrack('12th')
                  : onSelectSubject('physics-12'),
            },
            {
              id: 'top-prayas',
              kicker: 'Gurukul · Dropper IIT JEE',
              title: 'Ranker Dropper Track',
              subtitle:
                'Dedicated 1-Year Dropper Program Covering Full 11th + 12th IIT JEE Syllabus',
              ctaLabel: 'Open Dropper Track',
              gradientClass:
                'bg-gradient-to-br from-[#3B1907] via-[#210D04] to-[#0E0502]',
              borderClass: 'border-amber-400/45',
              rightBoxClass: 'bg-[#2B1205]/90 border border-amber-400/35',
              rightTop: 'Gurukul Bhartea',
              rightMid: 'RANKER TRACK',
              rightBrand: 'Dropper Batch',
              rightBottom: '11th + 12th',
              rightFoot: 'Rank Booster',
              onAction: () =>
                onSelectMentorTrack
                  ? onSelectMentorTrack('DROPPER')
                  : onSelectSubject('physical-chemistry'),
            },
          ],
    [mode, onSelectMentorTrack, onSelectSubject]
  );

  return (
    <main ref={mainRef} className="w-full px-0 pt-4 sm:pt-5 pb-24 app-footer-pad">
      {/* Pull-To-Refresh Indicator Slot (Hidden at rest, slides down smoothly on swipe) */}
      <div
        ref={pullSlotRef}
        aria-live="polite"
        className="h-0 opacity-0 overflow-hidden transition-[height,opacity] ease-out flex items-center justify-center select-none pointer-events-none"
      >
        <div
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold tracking-wide shadow-[0_6px_18px_rgba(0,0,0,0.45)] ${
            pullPhase === 'done'
              ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
              : pullPhase === 'ready' || pullPhase === 'refreshing'
                ? 'bg-cyan-500/15 border-cyan-400/55 text-cyan-200'
                : 'bg-[#0E1528] border-white/15 text-slate-300'
          }`}
        >
          {pullPhase === 'done' ? (
            <CheckCircle2
              className="w-3.5 h-3.5 text-emerald-300 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <span
              ref={pullIconRef}
              className="inline-flex items-center justify-center shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  pullPhase === 'refreshing' ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
            </span>
          )}
          <span>
            {pullPhase === 'done'
              ? isOnline
                ? 'Refreshed'
                : 'Updated (Offline)'
              : pullPhase === 'refreshing'
                ? 'Refreshing...'
                : pullPhase === 'ready'
                  ? 'Release to refresh'
                  : 'Pull down to refresh'}
          </span>
        </div>
      </div>

      {/* Top Category Grid Slot on both Home & PYQ */}
      {(() => {
        const isPyq = mode === 'pyq';
        const disabledSet = new Set(
          isPyq ? adminSection.pyqDisabledBuiltInCategories : adminSection.homeDisabledBuiltInCategories
        );
        const sourceBuiltIns = isPyq ? PYQ_CATEGORIES : HOME_CATEGORIES;
        const visibleBuiltIns = sourceBuiltIns.filter(
          (cat) => !disabledSet.has(cat.id)
        );
        const defaultOrder = isPyq
          ? ['pyq-all', 'pyq-physics', 'pyq-chemistry', 'pyq-maths', 'pyq-shifts', 'pyq-mock']
          : ['book', 'revision', 'formula', 'notes', 'practice'];
        const orderMap = new Map(
          (isPyq ? adminSection.pyqCategoriesOrder : adminSection.homeCategoriesOrder || defaultOrder).map((id, idx) => [id, idx])
        );
        const sortedBuiltIns = [...visibleBuiltIns].sort((a, b) => {
          const ia = orderMap.has(a.id) ? orderMap.get(a.id)! : 99;
          const ib = orderMap.has(b.id) ? orderMap.get(b.id)! : 99;
          return ia - ib;
        });
        const activeCustomCats = (
          isPyq ? adminSection.pyqCustomCategories : adminSection.homeCustomCategories
        ).filter((c) => c.enabled);
        const totalItems = sortedBuiltIns.length + activeCustomCats.length;
        if (totalItems === 0) return null;

        return (
          <section
            aria-label={isPyq ? 'PYQ Categories' : 'Study Categories'}
            style={{ backgroundColor: '#000000' }}
            className="w-full h-[74px] sm:h-[84px] border-y border-neutral-900 bg-black shadow-[0_10px_28px_rgba(0,0,0,0.65)] px-2 sm:px-5 lg:px-6 flex items-center transition-colors duration-300 ease-out"
          >
            <div
              role="group"
              aria-label="Select Study Category"
              className="flex items-center gap-1.5 sm:gap-3 w-full max-w-5xl mx-auto overflow-x-auto no-scrollbar"
            >
              {sortedBuiltIns.map((category, catIdx) => {
                const IconComp = category.Icon;
                const isActive = selectedCategory === category.id;
                const customLabel = isPyq
                  ? adminSection.pyqCategoryLabels?.[category.id] || category.label
                  : adminSection.homeCategoryLabels?.[category.id as HomeCategoryId] || category.label;
                const chasePalettes: [string, string][] = [
                  ['#22d3ee', '#f43f5e'],
                  ['#facc15', '#a855f7'],
                  ['#34d399', '#fb7185'],
                  ['#38bdf8', '#fb923c'],
                  ['#e879f9', '#4ade80'],
                  ['#f472b6', '#2dd4bf'],
                ];
                const [chaseC1, chaseC2] =
                  chasePalettes[
                    (categoryClickCount + catIdx) % chasePalettes.length
                  ];
                return (
                  <button
                    key={category.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setCategoryClickCount((c) => c + 1);
                      onSelectCategory?.(isActive ? null : (category.id as HomeCategoryId));
                    }}
                    style={
                      isActive
                        ? {
                            boxShadow: `0 0 14px ${chaseC1}59, 0 0 14px ${chaseC2}47`,
                          }
                        : undefined
                    }
                    className={`relative grow shrink-0 min-w-[64px] sm:min-w-[104px] h-[56px] sm:h-[62px] p-[3px] rounded-xl overflow-hidden flex cursor-pointer transition-[background-color,box-shadow] duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      isActive
                        ? 'bg-black'
                        : 'bg-white/10 hover:bg-white/25'
                    }`}
                  >
                    {isActive && (
                      /* Two contrasting outer colors chasing each other with wide dark gaps so they never touch */
                      <span
                        aria-hidden="true"
                        className="cat-chase-ring"
                        style={
                          {
                            '--chase-c1': chaseC1,
                            '--chase-c2': chaseC2,
                          } as React.CSSProperties
                        }
                      />
                    )}
                    <span
                      className={`relative z-10 grow h-full rounded-[9px] px-1.5 sm:px-3 flex flex-col items-center justify-center gap-1 transition-colors duration-300 ease-out ${
                        isActive
                          ? 'bg-black text-white'
                          : 'bg-black hover:bg-neutral-950 text-slate-300'
                      }`}
                    >
                      <IconComp
                        className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 transition-colors duration-300 ease-out ${
                          isActive
                            ? 'text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]'
                            : 'text-slate-300/85'
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={`text-[10px] sm:text-xs font-bold tracking-wide leading-none whitespace-nowrap ${
                          isActive ? 'drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]' : ''
                        }`}
                      >
                        {customLabel}
                      </span>
                    </span>
                  </button>
                );
              })}

              {activeCustomCats.map((customCat) => {
                const CustomIcon = resolveCategoryIcon(customCat.iconName);
                return (
                  <button
                    key={customCat.id}
                    type="button"
                    onClick={() =>
                      runBannerTargetAction(
                        customCat.targetType,
                        customCat.externalUrl,
                        onNavigate
                      )
                    }
                    style={{
                      backgroundColor: customCat.bgColor || '#000000',
                      borderColor: customCat.accentColor || '#F59E0B',
                    }}
                    className="relative grow shrink-0 min-w-[64px] sm:min-w-[104px] h-[56px] sm:h-[62px] rounded-xl border px-1.5 sm:px-3 py-1.5 flex flex-col items-center justify-center gap-1 transition-colors duration-300 ease-out cursor-pointer hover:brightness-110"
                  >
                    <CustomIcon
                      className="w-4 h-4 sm:w-5 sm:h-5 shrink-0"
                      style={{ color: customCat.accentColor || '#F59E0B' }}
                      aria-hidden="true"
                    />
                    <span className="text-[10px] sm:text-xs font-bold tracking-wide leading-none whitespace-nowrap text-white">
                      {customCat.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* Physics, Chemistry & Mathematics Subject Grid — ONLY Subject Names */}
      <section
        aria-label="Subjects"
        className="w-full px-3 sm:px-5 lg:px-6 space-y-3 sm:space-y-3.5 mt-4 landscape:mt-2.5 sm:mt-5"
      >
        {/* Physics Row (2 Columns on 1 Line) */}
        {adminSection.homeShowPhysics && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full">
            {[physics11, physics12].map((subject) => (
              <button
                key={subject.id}
                type="button"
                onPointerEnter={() => prefetchRouteView('subject')}
                onTouchStart={() => prefetchRouteView('subject')}
                onClick={() => onSelectSubject(subject.id)}
                style={
                  adminSection.homePhysicsBg
                    ? {
                        backgroundImage: 'none',
                        backgroundColor: adminSection.homePhysicsBg,
                        borderColor: adminSection.homePhysicsBg,
                      }
                    : undefined
                }
                className="w-full h-[56px] sm:h-[62px] px-3 sm:px-6 rounded-2xl bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#17398E] hover:from-[#3B82F6] hover:via-[#2563EB] hover:to-[#1D4ED8] border border-blue-400/70 shadow-[0_8px_22px_rgba(29,78,216,0.35),inset_0_1px_0_rgba(255,255,255,0.18)] transition-[background-color,border-color,box-shadow] duration-300 ease-out flex items-center justify-center text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <span className="text-[clamp(0.95rem,2.7vw,1.22rem)] font-bold text-white tracking-wide leading-none truncate max-w-full">
                  {adminSection.homeSubjectLabels[subject.id] || subject.name}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Chemistry Section (3 Lines — Centered Between the Two Physics Boxes Above) */}
        {adminSection.homeShowChemistry && (
          <div className="flex flex-col items-center gap-3 sm:gap-3.5 w-full">
            {chemistryList.map((subject) => (
              <button
                key={subject.id}
                type="button"
                onPointerEnter={() => prefetchRouteView('subject')}
                onTouchStart={() => prefetchRouteView('subject')}
                onClick={() => onSelectSubject(subject.id)}
                style={
                  adminSection.homeChemistryBg
                    ? {
                        backgroundImage: 'none',
                        backgroundColor: adminSection.homeChemistryBg,
                        borderColor: adminSection.homeChemistryBg,
                      }
                    : undefined
                }
                className="w-[76%] sm:w-[62%] landscape:w-[58%] lg:w-[52%] mx-auto h-[56px] sm:h-[62px] px-3 sm:px-6 rounded-2xl bg-gradient-to-r from-[#109B68] via-[#0B7B52] to-[#064E37] hover:from-[#14B87A] hover:via-[#0E9262] hover:to-[#086346] border border-emerald-400/65 shadow-[0_8px_22px_rgba(6,78,59,0.4),inset_0_1px_0_rgba(255,255,255,0.15)] transition-[background-color,border-color,box-shadow] duration-300 ease-out flex items-center justify-center text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <span className="text-[clamp(0.9rem,2.5vw,1.2rem)] font-bold text-white tracking-wide leading-none whitespace-nowrap truncate max-w-full">
                  {adminSection.homeSubjectLabels[subject.id] || subject.name}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Mathematics Row (2 Columns on 1 Line) */}
        {adminSection.homeShowMaths && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full">
            {[maths11, maths12].map((subject) => (
              <button
                key={subject.id}
                type="button"
                onPointerEnter={() => prefetchRouteView('subject')}
                onTouchStart={() => prefetchRouteView('subject')}
                onClick={() => onSelectSubject(subject.id)}
                style={
                  adminSection.homeMathsBg
                    ? {
                        backgroundImage: 'none',
                        backgroundColor: adminSection.homeMathsBg,
                        borderColor: adminSection.homeMathsBg,
                      }
                    : undefined
                }
                className="w-full h-[56px] sm:h-[62px] px-3 sm:px-6 rounded-2xl bg-gradient-to-r from-[#D95B16] via-[#B5430D] to-[#7F2A09] hover:from-[#EA6820] hover:via-[#C94D12] hover:to-[#96330C] border border-orange-400/70 shadow-[0_8px_22px_rgba(180,67,13,0.38),inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,border-color,box-shadow] duration-300 ease-out flex items-center justify-center text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <span className="text-[clamp(0.95rem,2.7vw,1.22rem)] font-bold text-white tracking-wide leading-none truncate max-w-full">
                  {adminSection.homeSubjectLabels[subject.id] || subject.name}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* IIT JEE MENTOR Box (Shifted Down With Space Below Subjects on both 1001 Home & 1015 PYQ) */}
      {adminSection.homeShowMentorBox && (
      <section aria-label="IIT JEE Mentor" className="w-full mt-10 landscape:mt-6 sm:mt-12 px-3 sm:px-5 lg:px-6">
        <div className="w-full rounded-2xl bg-gradient-to-br from-[#141A30] via-[#0B1020] to-[#080B14] border border-amber-400/40 pb-3.5 pt-0 sm:pb-4 shadow-[0_10px_28px_rgba(0,0,0,0.48)]">
          {/* Top Row: Left Icon (POST) | Wide Center Top-Connected Rectangle | Right Icon (VIDEO) */}
          <div className="grid grid-cols-[36px_minmax(0,1fr)_36px] sm:grid-cols-[46px_minmax(0,1fr)_46px] items-start gap-1 sm:gap-2 px-1.5 sm:px-2.5 w-full">
            {/* Top Left: POST */}
            <div className="flex items-center justify-center w-full pt-4 sm:pt-5">
              {adminSection.homeMentorShowPost && (
                <button
                  type="button"
                  onPointerEnter={() => prefetchRouteView('mentor-post')}
                  onTouchStart={() => prefetchRouteView('mentor-post')}
                  onClick={() =>
                    onNavigate({
                      view: 'mentor-post',
                      track: progress.mentorTrack || '11th',
                    })
                  }
                  aria-label="Open Mentor Posts"
                  className="group flex flex-col items-center justify-center gap-1 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400 rounded-lg py-0.5 min-w-0"
                >
                  <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-fuchsia-400/30 to-purple-500/25 border border-fuchsia-300/75 text-fuchsia-200 shadow-[0_0_12px_rgba(232,121,249,0.32)] flex items-center justify-center group-hover:from-fuchsia-400/40 group-hover:to-purple-500/35 transition-colors">
                    <BookHeart className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" aria-hidden="true" />
                  </span>
                  <span className="text-[7px] sm:text-[9.5px] font-extrabold tracking-tight sm:tracking-wide text-fuchsia-200 uppercase leading-none whitespace-nowrap">
                    POST
                  </span>
                </button>
              )}
            </div>

            {/* Top Center: Black 5-Part Boy Pushing Square -> Circle Discipline Animation (Double-click to open 5 Discipline Videos) */}
            <div
              role="button"
              tabIndex={0}
              onClick={handleCenterBoxClick}
              onDoubleClick={openDisciplineVideos}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openDisciplineVideos();
                }
              }}
              aria-label="Double click to open Discipline and Consistency Videos"
              className="relative w-full h-[74px] sm:h-[90px] -mt-px rounded-b-2xl border-x border-b border-amber-400/40 bg-black overflow-hidden select-none cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <DisciplinePushAnimation
                variant={mode === 'pyq' ? 'drop-old-habit' : 'square-to-circle'}
              />
            </div>

            {/* Top Right: VIDEO section */}
            <div className="flex items-center justify-center w-full pt-4 sm:pt-5">
              {adminSection.homeMentorShowVideo && (
                <button
                  type="button"
                  onPointerEnter={() => prefetchRouteView('mentor-video')}
                  onTouchStart={() => prefetchRouteView('mentor-video')}
                  onClick={() =>
                    onNavigate({
                      view: 'mentor-video',
                      track: progress.mentorTrack || '11th',
                    })
                  }
                  aria-label="Open Mentor Videos"
                  className="group flex flex-col items-center justify-center gap-1 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded-lg py-0.5 min-w-0"
                >
                  <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-rose-500/15 border border-rose-400/45 text-rose-300 flex items-center justify-center group-hover:bg-rose-500/25 transition-colors">
                    <Youtube className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.1]" aria-hidden="true" />
                  </span>
                  <span className="text-[7px] sm:text-[9.5px] font-extrabold tracking-tight sm:tracking-wide text-rose-200 uppercase leading-none whitespace-nowrap">
                    VIDEO
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Lower Looping Row Inside Outer Box: Moving Connected Class Box + 5 Shortcut Icons (Right -> Left) */}
          {(adminSection.homeMentorShowClass || adminSection.homeMentorShowShortcuts) && (
            <div className="mt-2.5 sm:mt-3 w-full">
              <div ref={classDropdownRef} className="relative w-full">
                <div className="w-full h-[68px] sm:h-[78px] flex items-center overflow-hidden select-none marquee-edge-mask">
                  <div
                    className={`animate-marquee-rtl items-center ${
                      classMenuOpen ? 'marquee-paused' : ''
                    }`}
                  >
                    {[0, 1, 2].map((copyIndex) => (
                      <div
                        key={copyIndex}
                        className="flex items-center gap-4 sm:gap-6 pr-4 sm:pr-6 shrink-0"
                      >
                        {/* Moving Connected Class Box + Small Dropdown Trigger */}
                        {adminSection.homeMentorShowClass && (
                          <div
                            className={`flex items-stretch w-[128px] sm:w-[144px] shrink-0 rounded-lg border overflow-hidden transition-colors duration-150 ${
                              selectedTrackMeta
                                ? selectedTrackMeta.activeClass
                                : 'bg-gradient-to-b from-[#121D3D] to-[#0A1126] border-amber-400/45 text-amber-100 shadow-[0_5px_14px_rgba(0,0,0,0.42)]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                if (selectedTrackMeta) {
                                  setClassMenuOpen(false);
                                  onSelectMentorTrack?.(selectedTrackMeta.id);
                                } else {
                                  toggleClassMenu(e.currentTarget.parentElement);
                                }
                              }}
                              aria-label={
                                selectedTrackMeta
                                  ? `Open ${selectedTrackMeta.label} Class Page`
                                  : 'Select your class'
                              }
                              className="flex-1 min-w-0 min-h-[34px] sm:min-h-[38px] px-2 sm:px-2.5 flex items-center justify-center gap-1.5 hover:bg-white/[0.06] active:bg-white/[0.1] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300"
                            >
                              <span
                                className={`w-4 h-4 sm:w-4.5 sm:h-4.5 rounded border shrink-0 flex items-center justify-center transition-colors ${
                                  selectedTrackMeta
                                    ? selectedTrackMeta.iconActiveClass
                                    : 'bg-amber-400/20 border-amber-400/45 text-amber-300'
                                }`}
                              >
                                {selectedTrackMeta ? (
                                  <selectedTrackMeta.Icon
                                    className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[2.3]"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <GraduationCap
                                    className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[2.3]"
                                    aria-hidden="true"
                                  />
                                )}
                              </span>
                              <span className="text-[10.5px] sm:text-xs font-extrabold tracking-wide leading-none whitespace-nowrap truncate">
                                {selectedTrackMeta ? selectedTrackMeta.label : 'Class'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) =>
                                toggleClassMenu(e.currentTarget.parentElement)
                              }
                              aria-label="Choose Class (11th, 12th, DROPPER)"
                              aria-haspopup="listbox"
                              aria-expanded={classMenuOpen}
                              className={`shrink-0 w-7 sm:w-8 border-l bg-black/20 hover:bg-black/35 active:bg-black/45 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300 ${
                                selectedTrackMeta
                                  ? selectedTrackMeta.dividerClass
                                  : 'border-amber-400/35'
                              }`}
                            >
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                  classMenuOpen ? 'rotate-180' : ''
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        )}

                        {/* 5 Looping Shortcut Icons */}
                        {adminSection.homeMentorShowShortcuts &&
                          lowerShortcutIcons.map(
                            ({ id, label, route, Icon, boxClass, textClass }) => (
                              <button
                                key={`${id}-${copyIndex}`}
                                type="button"
                                onPointerEnter={() => prefetchRouteView(route.view)}
                                onTouchStart={() => prefetchRouteView(route.view)}
                                onClick={() => {
                                  setClassMenuOpen(false);
                                  onNavigate(route);
                                }}
                                aria-label={label}
                                className="group shrink-0 flex flex-col items-center justify-center gap-1 text-center cursor-pointer rounded-lg px-1.5 py-1 min-w-[54px] sm:min-w-[64px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                              >
                                <span
                                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors duration-150 ${boxClass}`}
                                >
                                  <Icon
                                    className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.2]"
                                    aria-hidden="true"
                                  />
                                </span>
                                <span
                                  className={`text-[7.5px] sm:text-[9.5px] font-extrabold tracking-tight sm:tracking-wide uppercase leading-none whitespace-nowrap ${textClass}`}
                                >
                                  {label}
                                </span>
                              </button>
                            )
                          )}
                      </div>
                    ))}
                  </div>
                </div>

              {classMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Select Class"
                  style={{ left: `${menuLeftPx}px` }}
                  className={`animate-fade-slide-up absolute w-[176px] sm:w-[192px] z-[70] rounded-xl bg-[#162244] border-2 border-amber-400/75 shadow-[0_14px_34px_rgba(0,0,0,0.85)] p-1 space-y-0.5 ${
                    openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                  }`}
                >
                  {MENTOR_TRACKS.map((track) => {
                    const isSelected = progress.mentorTrack === track.id;
                    const TrackIcon = track.Icon;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChangeMentorTrack?.(track.id);
                          setClassMenuOpen(false);
                        }}
                        className={`w-full px-2 py-1.5 rounded-lg border text-left flex items-center justify-between gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                          isSelected
                            ? 'bg-amber-400/15 border-amber-400/45 text-white'
                            : 'bg-transparent border-transparent hover:bg-white/5 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-md border shrink-0 flex items-center justify-center ${
                              isSelected ? track.iconActiveClass : track.iconIdleClass
                            }`}
                          >
                            <TrackIcon
                              className="w-3 h-3 stroke-[2.2]"
                              aria-hidden="true"
                            />
                          </span>
                          <div className="min-w-0">
                            <div className="text-[11px] sm:text-xs font-extrabold tracking-wide leading-tight">
                              {track.label}
                            </div>
                            <div className="text-[9.5px] text-slate-400 leading-tight">
                              {track.subtitle}
                            </div>
                          </div>
                        </div>
                        {isSelected && (
                          <Check
                            className="w-3.5 h-3.5 text-amber-300 shrink-0 stroke-[2.6]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          )}
        </div>
      </section>
      )}

    </main>
  );
});

HomeView.displayName = 'HomeView';
