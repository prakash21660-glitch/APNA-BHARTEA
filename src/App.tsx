import React, { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdSystemProvider } from './components/AdSlot';
import { CloudMediaProvider } from './components/CloudMediaVault';
import { TopBarThemeProvider } from './components/TopBarThemeSystem';
import {
  BottomNavBar,
  BottomNavTabId,
  FloatingScreenBadge,
} from './components/SharedChrome';
import { type ChapterTabId } from './components/ChapterDrillView';
import { HomeView } from './components/HomeView';
import { TopBar } from './components/TopBar';
import { getSubjectMetaById, SUBJECT_META } from './data/subjectMeta';
import {
  getSubjectTeacherProfile,
  prewarmDriveFolder,
  SUBJECT_TEACHER_UPDATED_EVENT,
} from './data/subjectTeacherProfiles';
import { parseCloudDriveLink } from './utils/cloudMediaSystem';
import { FloatingSectionAdminButton } from './components/FloatingSectionAdminButton';
import { AbcZoneStage, SectionCustomStage } from './components/SectionCustomStage';
import {
  getRenamedChapterName,
  resolveSectionKeyFromRoute,
  useSectionAdminConfig,
} from './utils/sectionAdminStore';
import {
  lazyWithRetry,
  prefetchRouteView,
  useNetworkState,
  warmEssentialStudyRoutes,
} from './utils/network';

const SectionAdminModal = lazyWithRetry(() =>
  import('./components/SectionAdminModal').then((m) => ({
    default: m.SectionAdminModal,
  }))
);

const FocusModeView = lazyWithRetry(() =>
  import('./components/FocusModeView').then((m) => ({
    default: m.FocusModeView,
  }))
);

const QuickMenuDrawer = lazyWithRetry(() =>
  import('./components/QuickMenuDrawer').then((m) => ({
    default: m.QuickMenuDrawer,
  }))
);
const SubjectSideDrawer = lazyWithRetry(() =>
  import('./components/SubjectSideDrawer').then((m) => ({
    default: m.SubjectSideDrawer,
  }))
);
const SubjectTeacherDriveModal = lazyWithRetry(() =>
  import('./components/SubjectTeacherDriveModal').then((m) => ({
    default: m.SubjectTeacherDriveModal,
  }))
);

const SubjectChaptersView = lazyWithRetry(() =>
  import('./components/UtilityViews').then((m) => ({
    default: m.SubjectChaptersView,
  }))
);

const BookDetailView = lazyWithRetry(() =>
  import('./components/UtilityViews').then((m) => ({
    default: m.BookDetailView,
  }))
);
const ChapterDrillView = lazyWithRetry(() =>
  import('./components/ChapterDrillView').then((m) => ({
    default: m.ChapterDrillView,
  }))
);
const CoinAverageGameView = lazyWithRetry(() =>
  import('./components/CoinAverageGameView').then((m) => ({
    default: m.CoinAverageGameView,
  }))
);
const LibraryView = lazyWithRetry(() =>
  import('./components/UtilityViews').then((m) => ({
    default: m.LibraryView,
  }))
);
const PyqChapterView = lazyWithRetry(() =>
  import('./components/PyqChapterView').then((m) => ({
    default: m.PyqChapterView,
  }))
);
const ReadLearnView = lazyWithRetry(() =>
  import('./components/ReadLearnView').then((m) => ({
    default: m.ReadLearnView,
  }))
);
const StoreView = lazyWithRetry(() =>
  import('./components/StoreView').then((m) => ({
    default: m.StoreView,
  }))
);
const TestView = lazyWithRetry(() =>
  import('./components/TestView').then((m) => ({
    default: m.TestView,
  }))
);
const AnalysisView = lazyWithRetry(() =>
  import('./components/UtilityViews').then((m) => ({
    default: m.AnalysisView,
  }))
);
const BookmarkView = lazyWithRetry(() =>
  import('./components/UtilityViews').then((m) => ({
    default: m.BookmarkView,
  }))
);
const ClassroomUploadView = lazyWithRetry(() =>
  import('./components/UtilityViews').then((m) => ({
    default: m.ClassroomUploadView,
  }))
);
const HistoryView = lazyWithRetry(() =>
  import('./components/UtilityViews').then((m) => ({
    default: m.HistoryView,
  }))
);
const NotificationsView = lazyWithRetry(() =>
  import('./components/NotificationsView').then((m) => ({
    default: m.NotificationsView,
  }))
);
const NotesView = lazyWithRetry(() =>
  import('./components/NotesView').then((m) => ({
    default: m.NotesView,
  }))
);
const Mentor11thView = lazyWithRetry(() =>
  import('./components/MentorTrackPages').then((m) => ({
    default: m.Mentor11thView,
  }))
);
const Mentor12thView = lazyWithRetry(() =>
  import('./components/MentorTrackPages').then((m) => ({
    default: m.Mentor12thView,
  }))
);
const MentorDropperView = lazyWithRetry(() =>
  import('./components/MentorTrackPages').then((m) => ({
    default: m.MentorDropperView,
  }))
);
const MentorPostView = lazyWithRetry(() =>
  import('./components/MentorPostView').then((m) => ({
    default: m.MentorPostView,
  }))
);
const MentorVideoView = lazyWithRetry(() =>
  import('./components/MentorVideoView').then((m) => ({
    default: m.MentorVideoView,
  }))
);
const MentorAnimationView = lazyWithRetry(() =>
  import('./components/MentorAnimationView').then((m) => ({
    default: m.MentorAnimationView,
  }))
);
const MentorAttendanceView = lazyWithRetry(() =>
  import('./components/MentorAttendanceView').then((m) => ({
    default: m.MentorAttendanceView,
  }))
);
const GiftCardsView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.GiftCardsView,
  }))
);
const RedeemGiftCardView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.RedeemGiftCardView,
  }))
);
const SettingsView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.SettingsView,
  }))
);
const ShareAppView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.ShareAppView,
  }))
);
const RateUsView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.RateUsView,
  }))
);
const FeedbackView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.FeedbackView,
  }))
);
const OurAppsView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.OurAppsView,
  }))
);
const OthersDirectoryView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.OthersDirectoryView,
  }))
);
const AboutUsView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.AboutUsView,
  }))
);
const ContactUsView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.ContactUsView,
  }))
);
const PrivacyPolicyView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.PrivacyPolicyView,
  }))
);
const TermsConditionsView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.TermsConditionsView,
  }))
);
const RefundsPolicyView = lazyWithRetry(() =>
  import('./components/SideMenuViews').then((m) => ({
    default: m.RefundsPolicyView,
  }))
);
import {
  ActiveRoute,
  AppProgressState,
  ChapterItem,
  ClassroomUploadNote,
  FeedbackEntry,
  GiftCardItem,
  HomeCategoryId,
  MentorTrack,
  PracticeAttemptRecord,
  PracticeQuestion,
  StoreBookItem,
  SubjectId,
  UserProfile,
} from './types';
import {
  clearAllLocalStudyData,
  createDefaultProgressState,
  loadProgressState,
  saveProgressState,
} from './utils/storage';

interface NavigationState {
  current: ActiveRoute;
  history: ActiveRoute[];
}

const LAST_OPENED_ROUTE_KEY = 'bhartea_last_opened_route_v1';

const NON_RESUMABLE_VIEWS = new Set<ActiveRoute['view']>([
  'home',
  'settings',
  'share-app',
  'rate-us',
  'feedback',
  'our-apps',
  'others',
  'about-us',
  'contact-us',
  'privacy-policy',
  'terms-conditions',
  'refunds-policy',
  'gift-cards',
  'redeem-gift-card',
  'abc',
]);

const RESUMABLE_VIEWS = new Set<string>([
  'notes',
  'pyq',
  'test',
  'store',
  'book-detail',
  'library',
  'read-learn',
  'coin-game',
  'subject',
  'chapter',
  'pyq-subject',
  'pyq-chapter',
  'bookmark',
  'analysis',
  'history',
  'notifications',
  'classroom',
  'mentor-11th',
  'mentor-12th',
  'mentor-dropper',
  'mentor-post',
  'mentor-video',
  'mentor-animation',
  'mentor-attendance',
]);

const VALID_SUBJECT_IDS = new Set<string>(SUBJECT_META.map((s) => s.id));
const VALID_MENTOR_TRACKS = new Set<string>(['11th', '12th', 'DROPPER']);

function formatRouteResumeLabel(r: ActiveRoute): string {
  switch (r.view) {
    case 'subject':
      return `${getSubjectMetaById(r.subjectId)?.name || r.subjectId} Chapters`;
    case 'chapter':
      return `${getSubjectMetaById(r.subjectId)?.name || r.subjectId} · Chapter`;
    case 'pyq-subject':
      return `${getSubjectMetaById(r.subjectId)?.name || r.subjectId} PYQs`;
    case 'pyq-chapter':
      return `${getSubjectMetaById(r.subjectId)?.name || r.subjectId} · PYQ Chapter`;
    case 'notes':
      return r.subjectId
        ? `${getSubjectMetaById(r.subjectId)?.name || r.subjectId} Notes`
        : 'Study Notes';
    case 'test':
      return 'Mock Tests';
    case 'library':
      return 'My Library';
    case 'store':
      return 'Study Store';
    case 'book-detail':
      return 'Book Details';
    case 'read-learn':
      return 'Read & Learn Reader';
    case 'bookmark':
      return 'Bookmarks';
    case 'history':
      return 'Study History';
    case 'analysis':
      return 'Performance Analysis';
    case 'classroom':
      return 'Classroom Uploads';
    case 'coin-game':
      return 'Focus Coin Game';
    case 'mentor-11th':
      return 'Mentor Track · 11th';
    case 'mentor-12th':
      return 'Mentor Track · 12th';
    case 'mentor-dropper':
      return 'Mentor Track · Dropper';
    case 'mentor-video':
      return `Mentor Videos · ${r.track}`;
    case 'mentor-animation':
      return `Animation Videos · ${r.track}`;
    case 'mentor-post':
      return `Mentor Posts · ${r.track}`;
    case 'mentor-attendance':
      return `Mentor Attendance · ${r.track}`;
    case 'notifications':
      return 'Notifications';
    default:
      return r.view;
  }
}

function loadSavedLastRoute(): ActiveRoute | null {
  try {
    const raw = window.localStorage.getItem(LAST_OPENED_ROUTE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.view !== 'string') {
      return null;
    }
    if (NON_RESUMABLE_VIEWS.has(parsed.view as ActiveRoute['view'])) return null;
    if (!RESUMABLE_VIEWS.has(parsed.view)) return null;

    if (
      (parsed.view === 'subject' ||
        parsed.view === 'chapter' ||
        parsed.view === 'pyq-subject' ||
        parsed.view === 'pyq-chapter') &&
      (typeof parsed.subjectId !== 'string' || !VALID_SUBJECT_IDS.has(parsed.subjectId))
    ) {
      return null;
    }
    if (
      parsed.view === 'notes' &&
      parsed.subjectId !== undefined &&
      (typeof parsed.subjectId !== 'string' || !VALID_SUBJECT_IDS.has(parsed.subjectId))
    ) {
      return null;
    }
    if (
      (parsed.view === 'chapter' || parsed.view === 'pyq-chapter') &&
      (typeof parsed.chapterId !== 'string' || !parsed.chapterId.trim())
    ) {
      return null;
    }
    if (
      (parsed.view === 'book-detail' || parsed.view === 'read-learn') &&
      (typeof parsed.bookId !== 'string' || !parsed.bookId.trim())
    ) {
      return null;
    }
    if (
      (parsed.view === 'mentor-post' ||
        parsed.view === 'mentor-video' ||
        parsed.view === 'mentor-animation' ||
        parsed.view === 'mentor-attendance') &&
      (typeof parsed.track !== 'string' || !VALID_MENTOR_TRACKS.has(parsed.track))
    ) {
      return null;
    }

    if (parsed.categoryId === 'normal') {
      delete parsed.categoryId;
    }

    return parsed as unknown as ActiveRoute;
  } catch {
    return null;
  }
}

function isSameRoute(a: ActiveRoute, b: ActiveRoute): boolean {
  if (a.view !== b.view) return false;
  if (a.view === 'notes' && b.view === 'notes') {
    return a.subjectId === b.subjectId && a.teacherId === b.teacherId;
  }
  if (a.view === 'subject' && b.view === 'subject') {
    return (
      a.subjectId === b.subjectId &&
      (a.categoryId || null) === (b.categoryId || null)
    );
  }
  if (a.view === 'pyq-subject' && b.view === 'pyq-subject') {
    return a.subjectId === b.subjectId;
  }
  if (
    a.view === 'chapter' &&
    b.view === 'chapter'
  ) {
    return (
      a.subjectId === b.subjectId &&
      a.chapterId === b.chapterId &&
      (a.initialTab || 'text-book') === (b.initialTab || 'text-book') &&
      (a.categoryId || null) === (b.categoryId || null)
    );
  }
  if (a.view === 'pyq-chapter' && b.view === 'pyq-chapter') {
    return a.subjectId === b.subjectId && a.chapterId === b.chapterId;
  }
  if (
    (a.view === 'book-detail' && b.view === 'book-detail') ||
    (a.view === 'read-learn' && b.view === 'read-learn')
  ) {
    return a.bookId === b.bookId;
  }
  if (a.view === 'mentor-video' && b.view === 'mentor-video') {
    return (
      a.track === b.track &&
      (a.initialCategory || 'bhartea') === (b.initialCategory || 'bhartea')
    );
  }
  if (a.view === 'mentor-post' && b.view === 'mentor-post') {
    return (
      a.track === b.track &&
      (a.initialTab || 'posts') === (b.initialTab || 'posts')
    );
  }
  if (a.view === 'mentor-animation' && b.view === 'mentor-animation') {
    return (
      a.track === b.track &&
      (a.initialVideoIndex ?? null) === (b.initialVideoIndex ?? null)
    );
  }
  if (a.view === 'mentor-attendance' && b.view === 'mentor-attendance') {
    return a.track === b.track;
  }
  return true;
}

interface ErrorBoundaryProps {
  routeKey: string;
  onGoHome: () => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ScreenErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.routeKey !== this.props.routeKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-[65vh] w-full px-4 py-12 flex items-center justify-center">
          <div className="w-full max-w-md rounded-2xl bg-[#0D1326] border border-amber-400/35 p-6 text-center space-y-3 shadow-xl">
            <h2 className="text-base font-bold text-amber-300">
              Screen Refresh Needed
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Is screen ko load karne me temporary rukawat aayi. Niche button par tap karke wapas shuru karein.
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  this.props.onGoHome();
                }}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Go Home
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 font-bold text-xs cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [nav, setNav] = useState<NavigationState>(() => ({
    current: { view: 'home' },
    history: [],
  }));
  const route = nav.current;
  const [menuOpen, setMenuOpen] = useState(false);
  const [hasOpenedMenu, setHasOpenedMenu] = useState(false);
  const [subjectMenuOpen, setSubjectMenuOpen] = useState(false);
  const [hasOpenedSubjectMenu, setHasOpenedSubjectMenu] = useState(false);
  const [subjectTeacherModalOpen, setSubjectTeacherModalOpen] = useState(false);
  const [teacherProfileRevision, setTeacherProfileRevision] = useState(0);
  const [openedClassroomLectureId, setOpenedClassroomLectureId] = useState<
    string | null
  >(null);
  const [activeChapterTab, setActiveChapterTab] = useState<ChapterTabId>('text-book');
  const [chapterModalScreenId, setChapterModalScreenId] = useState<string | null>(null);
  const [subScreenId, setSubScreenId] = useState<string | null>(null);
  const [readLearnTopBarVisible, setReadLearnTopBarVisible] = useState(true);
  const [readLearnMenuOpen, setReadLearnMenuOpen] = useState(false);
  const [readLearnAudioPlaying, setReadLearnAudioPlaying] = useState(false);
  const [coinGameSessionId, setCoinGameSessionId] = useState(1);
  const [homeCategory, setHomeCategory] = useState<HomeCategoryId | null>(null);
  const [sectionAdminOpen, setSectionAdminOpen] = useState(false);
  const activeSectionKey = resolveSectionKeyFromRoute(route);
  const activeSectionConfig = useSectionAdminConfig(activeSectionKey);
  const homeSubjectAdminConfig = useSectionAdminConfig('subject');
  const [progress, setProgress] = useState<AppProgressState>(() =>
    loadProgressState()
  );
  const [lastSavedRoute, setLastSavedRoute] = useState<ActiveRoute | null>(() =>
    loadSavedLastRoute()
  );
  const { isOnline, isWeakConnection } = useNetworkState();

  useEffect(() => {
    if (NON_RESUMABLE_VIEWS.has(route.view)) return;
    try {
      window.localStorage.setItem(LAST_OPENED_ROUTE_KEY, JSON.stringify(route));
      setLastSavedRoute(route);
    } catch {
      // Ignore storage quota issues
    }
  }, [route]);

  useEffect(() => {
    const handleTeacherUpdated = () => {
      setTeacherProfileRevision((v) => v + 1);
    };
    window.addEventListener(
      SUBJECT_TEACHER_UPDATED_EVENT,
      handleTeacherUpdated
    );
    return () => {
      window.removeEventListener(
        SUBJECT_TEACHER_UPDATED_EVENT,
        handleTeacherUpdated
      );
    };
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'BHARTEA.600K — Master Physics, Chemistry & Mathematics';
    }
  }, []);

  // Gently pre-cache essential study routes during idle time without competing with active Home interactions
  useEffect(() => {
    if (import.meta.env.DEV || !isOnline || progress.lowDataMode) return;
    const warmStudyChunks = () => {
      warmEssentialStudyRoutes(isWeakConnection);
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(warmStudyChunks, { timeout: 3500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(warmStudyChunks, 2200);
    return () => window.clearTimeout(timer);
  }, [isOnline, isWeakConnection, progress.lowDataMode]);

  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveProgressState(progress);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [progress]);

  useEffect(() => {
    const flushSave = () => saveProgressState(progressRef.current);
    window.addEventListener('pagehide', flushSave);
    window.addEventListener('beforeunload', flushSave);
    return () => {
      window.removeEventListener('pagehide', flushSave);
      window.removeEventListener('beforeunload', flushSave);
    };
  }, []);

  // Keep all Top & Bottom Navigation Bars locked at 1:1 scale across the entire app during zoom
  useEffect(() => {
    const rootStyle = document.documentElement.style;
    const syncVisualViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        rootStyle.setProperty('--vv-top', '0px');
        rootStyle.setProperty('--vv-left', '0px');
        rootStyle.setProperty('--vv-bottom', '0px');
        rootStyle.setProperty('--vv-inv-scale', '1');
        return;
      }
      const scale = vv.scale || 1;
      if (
        Math.abs(scale - 1) < 0.01 &&
        Math.abs(vv.offsetTop) < 1 &&
        Math.abs(vv.offsetLeft) < 1
      ) {
        rootStyle.setProperty('--vv-top', '0px');
        rootStyle.setProperty('--vv-left', '0px');
        rootStyle.setProperty('--vv-bottom', '0px');
        rootStyle.setProperty('--vv-inv-scale', '1');
        return;
      }
      const clientH =
        document.documentElement.clientHeight || window.innerHeight;
      const bottomOffset = clientH - (vv.offsetTop + vv.height);
      rootStyle.setProperty('--vv-top', `${vv.offsetTop}px`);
      rootStyle.setProperty('--vv-left', `${vv.offsetLeft}px`);
      rootStyle.setProperty('--vv-bottom', `${bottomOffset}px`);
      rootStyle.setProperty('--vv-inv-scale', String(1 / scale));
    };

    // Ensure standalone PWA never retains a stale programmatic orientation lock
    try {
      const orientationApi = window.screen?.orientation as
        | { unlock?: () => void }
        | undefined;
      orientationApi?.unlock?.();
    } catch {
      // Ignore unsupported environments
    }

    let rotateTimer = 0;
    let rafSync = 0;
    const handleRotate = () => {
      syncVisualViewport();
      if (rafSync) window.cancelAnimationFrame(rafSync);
      rafSync = window.requestAnimationFrame(syncVisualViewport);
      if (rotateTimer) window.clearTimeout(rotateTimer);
      rotateTimer = window.setTimeout(syncVisualViewport, 120);
    };

    syncVisualViewport();
    window.addEventListener('resize', syncVisualViewport);
    window.addEventListener('orientationchange', handleRotate);
    const orientationObj = window.screen?.orientation;
    orientationObj?.addEventListener?.('change', handleRotate);
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', syncVisualViewport);
      vv.addEventListener('scroll', syncVisualViewport);
    }

    return () => {
      window.removeEventListener('resize', syncVisualViewport);
      window.removeEventListener('orientationchange', handleRotate);
      orientationObj?.removeEventListener?.('change', handleRotate);
      if (rafSync) window.cancelAnimationFrame(rafSync);
      if (rotateTimer) window.clearTimeout(rotateTimer);
      if (vv) {
        vv.removeEventListener('resize', syncVisualViewport);
        vv.removeEventListener('scroll', syncVisualViewport);
      }
      rootStyle.removeProperty('--vv-top');
      rootStyle.removeProperty('--vv-left');
      rootStyle.removeProperty('--vv-bottom');
      rootStyle.removeProperty('--vv-inv-scale');
    };
  }, []);

  // Prevent browser pinch/ctrl zoom outside PDF viewer surfaces without blocking native touch scrolling
  useEffect(() => {
    const isInsidePdfZoomSurface = (target: EventTarget | null): boolean => {
      return (
        target instanceof Element &&
        Boolean(target.closest('[data-pdf-zoom-surface="true"]'))
      );
    };

    const handleGesture = (e: Event) => {
      if (!isInsidePdfZoomSurface(e.target)) {
        e.preventDefault();
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if ((e.ctrlKey || e.metaKey) && !isInsidePdfZoomSurface(e.target)) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === '+' || e.key === '-' || e.key === '=' || e.key === '0') &&
        !document.querySelector('[data-pdf-zoom-surface="true"]')
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener('gesturestart', handleGesture, {
      passive: false,
    });
    document.addEventListener('gesturechange', handleGesture, {
      passive: false,
    });
    document.addEventListener('gestureend', handleGesture, {
      passive: false,
    });
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('gesturestart', handleGesture);
      document.removeEventListener('gesturechange', handleGesture);
      document.removeEventListener('gestureend', handleGesture);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const resetTransientScreenState = useCallback(() => {
    setMenuOpen(false);
    setSubjectMenuOpen(false);
    setSubjectTeacherModalOpen(false);
    setSectionAdminOpen(false);
    setOpenedClassroomLectureId(null);
    setActiveChapterTab('text-book');
    setChapterModalScreenId(null);
    setSubScreenId(null);
    setReadLearnTopBarVisible(true);
    setReadLearnMenuOpen(false);
  }, []);

  const isHandlingPopStateRef = useRef(false);
  const backHandlersRef = useRef({
    sectionAdminOpen: false,
    subjectTeacherModalOpen: false,
    subjectMenuOpen: false,
    menuOpen: false,
    readLearnMenuOpen: false,
    openedClassroomLectureId: null as string | null,
    historyLength: 0,
    routeView: 'home' as ActiveRoute['view'],
  });
  backHandlersRef.current = {
    sectionAdminOpen,
    subjectTeacherModalOpen,
    subjectMenuOpen,
    menuOpen,
    readLearnMenuOpen,
    openedClassroomLectureId,
    historyLength: nav.history.length,
    routeView: route.view,
  };

  useEffect(() => {
    const handleBackAction = () => {
      const state = backHandlersRef.current;
      if (state.sectionAdminOpen) {
        setSectionAdminOpen(false);
        return true;
      }
      if (state.subjectTeacherModalOpen) {
        setSubjectTeacherModalOpen(false);
        return true;
      }
      if (state.subjectMenuOpen) {
        setSubjectMenuOpen(false);
        return true;
      }
      if (state.menuOpen) {
        setMenuOpen(false);
        return true;
      }
      if (state.readLearnMenuOpen) {
        setReadLearnMenuOpen(false);
        return true;
      }
      if (state.openedClassroomLectureId) {
        setOpenedClassroomLectureId(null);
        return true;
      }
      if (state.historyLength > 0) {
        resetTransientScreenState();
        setNav((prev) => {
          if (prev.history.length === 0) return prev;
          return {
            current: prev.history[prev.history.length - 1],
            history: prev.history.slice(0, -1),
          };
        });
        window.scrollTo(0, 0);
        return true;
      }
      if (state.routeView !== 'home') {
        resetTransientScreenState();
        setNav({ current: { view: 'home' }, history: [] });
        window.scrollTo(0, 0);
        return true;
      }
      return false;
    };

    const onPopState = () => {
      if (isHandlingPopStateRef.current) {
        isHandlingPopStateRef.current = false;
        return;
      }
      handleBackAction();
    };

    const onBackButton = (e: Event) => {
      if (handleBackAction()) {
        e.preventDefault();
      }
    };

    window.addEventListener('popstate', onPopState);
    document.addEventListener('backbutton', onBackButton);
    return () => {
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('backbutton', onBackButton);
    };
  }, [resetTransientScreenState]);

  const navigate = useCallback(
    (nextRoute: ActiveRoute) => {
      resetTransientScreenState();
      if (nextRoute.view === 'chapter' && nextRoute.initialTab) {
        setActiveChapterTab(nextRoute.initialTab);
      }
      if (nextRoute.view === 'coin-game') {
        setCoinGameSessionId((prev) => prev + 1);
      }
      setNav((prev) => {
        if (isSameRoute(prev.current, nextRoute)) return prev;
        try {
          window.history.pushState(
            { bharteaRoute: true, depth: prev.history.length + 1 },
            ''
          );
        } catch {
          // Ignore restricted history API errors
        }
        return {
          current: nextRoute,
          history: [...prev.history, prev.current].slice(-50),
        };
      });
      window.scrollTo(0, 0);
    },
    [resetTransientScreenState]
  );

  const goBack = useCallback(
    (fallbackRoute: ActiveRoute = { view: 'home' }) => {
      resetTransientScreenState();
      setNav((prev) => {
        if (prev.history.length === 0) {
          return { current: fallbackRoute, history: [] };
        }
        return {
          current: prev.history[prev.history.length - 1],
          history: prev.history.slice(0, -1),
        };
      });
      window.scrollTo(0, 0);
    },
    [resetTransientScreenState]
  );

  const getActiveScreenId = (): string => {
    if (menuOpen) return 'side-drawer';
    if (route.view === 'home') return 'home';
    if (route.view === 'notes') {
      if (route.teacherId) return 'notes-teacher';
      if (route.subjectId) return `notes-${route.subjectId}`;
      return 'notes';
    }
    if (route.view === 'pyq') return 'pyq';
    if (route.view === 'test') return subScreenId || 'test';
    if (route.view === 'store') return subScreenId || 'store';
    if (route.view === 'book-detail') return subScreenId || 'book-detail';
    if (route.view === 'library') return 'library';
    if (route.view === 'read-learn') {
      if (subScreenId) return subScreenId;
      if (readLearnMenuOpen) return 'read-learn-menu';
      return 'read-learn';
    }
    if (route.view === 'coin-game') return 'coin-game';
    if (route.view === 'focus-mode') return 'focus-mode';
    if (route.view === 'abc') return 'abc';
    if (route.view === 'subject') {
      if (subjectTeacherModalOpen) return 'subject-teacher-drive';
      return route.subjectId === 'physics-11'
        ? 'subject'
        : `subject-${route.subjectId}`;
    }
    if (route.view === 'pyq-subject') {
      if (subjectTeacherModalOpen) return 'subject-teacher-drive';
      return route.subjectId === 'physics-11'
        ? 'pyq-subject'
        : `pyq-subject-${route.subjectId}`;
    }
    if (route.view === 'pyq-chapter') return subScreenId || 'pyq-chapter';
    if (route.view === 'bookmark') return 'bookmark';
    if (route.view === 'analysis') return 'analysis';
    if (route.view === 'history') return 'history';
    if (route.view === 'notifications') return 'notifications';
    if (route.view === 'classroom') return 'classroom-upload';
    if (route.view === 'mentor-11th') return 'mentor-11th';
    if (route.view === 'mentor-12th') return 'mentor-12th';
    if (route.view === 'mentor-dropper') return 'mentor-dropper';
    if (route.view === 'mentor-post') return subScreenId || 'mentor-post';
    if (route.view === 'mentor-video') return subScreenId || 'mentor-video';
    if (route.view === 'mentor-attendance') return subScreenId || 'mentor-attendance';
    if (route.view === 'gift-cards') return 'gift-cards';
    if (route.view === 'redeem-gift-card') return 'redeem-gift-card';
    if (route.view === 'settings') return 'settings';
    if (route.view === 'share-app') return 'share-app';
    if (route.view === 'rate-us') return 'rate-us';
    if (route.view === 'feedback') return 'feedback';
    if (route.view === 'our-apps') return 'our-apps';
    if (route.view === 'others') return 'others';
    if (route.view === 'about-us') return 'about-us';
    if (route.view === 'contact-us') return 'contact-us';
    if (route.view === 'privacy-policy') return 'privacy-policy';
    if (route.view === 'terms-conditions') return 'terms-conditions';
    if (route.view === 'refunds-policy') return 'refunds-policy';
    if (route.view === 'chapter') {
      if (chapterModalScreenId) return chapterModalScreenId;
      if (openedClassroomLectureId !== null) return 'classroom-lecture-inside';
      if (activeChapterTab === 'video-lecture') return 'chapter-video-lecture';
      if (activeChapterTab === 'text-book') return 'chapter-text-book';
      if (activeChapterTab === 'text-book-summary') return 'chapter-text-book-summary';
      if (activeChapterTab === 'ask-revision') return 'chapter-ask-revision';
      if (activeChapterTab === 'question-practice') return 'chapter-question-practice';
      return 'chapter-all';
    }
    return 'home';
  };

  const isBottomNavScreen =
    route.view === 'home' ||
    route.view === 'pyq' ||
    route.view === 'test' ||
    route.view === 'store' ||
    route.view === 'abc';

  const handleToggleBookmarkQuestion = useCallback(
    (subjectId: SubjectId, chapter: ChapterItem, question: PracticeQuestion) => {
      const subject = getSubjectMetaById(subjectId);
      const id = `q-${question.id}`;
      setProgress((prev) => {
        const exists = prev.bookmarks.some((b) => b.id === id);
        return {
          ...prev,
          bookmarks: exists
            ? prev.bookmarks.filter((b) => b.id !== id)
            : [
                {
                  id,
                  type: 'question',
                  subjectId,
                  subjectName: subject.name,
                  chapterId: chapter.id,
                  chapterName: chapter.name,
                  questionPrompt: question.prompt,
                  formulaHint: question.formulaHint,
                  savedAt: new Date().toISOString(),
                },
                ...prev.bookmarks,
              ],
        };
      });
    },
    []
  );

  const handleRecordAttempt = useCallback((record: PracticeAttemptRecord) => {
    const earnedCoins = Math.max(10, record.correctCount * 15);
    setProgress((prev) => ({
      ...prev,
      coins: prev.coins + earnedCoins,
      history: [record, ...prev.history],
      completedChapterIds: prev.completedChapterIds.includes(record.chapterId)
        ? prev.completedChapterIds
        : [...prev.completedChapterIds, record.chapterId],
    }));
  }, []);

  const handleRemoveBookmark = useCallback((id: string) => {
    setProgress((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.filter((b) => b.id !== id),
    }));
  }, []);

  const handleClearHistory = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      history: [],
    }));
  }, []);

  const handleAddClassroomNote = useCallback((note: ClassroomUploadNote) => {
    setProgress((prev) => ({
      ...prev,
      classroomNotes: [note, ...prev.classroomNotes],
    }));
  }, []);

  const handleDeleteClassroomNote = useCallback((id: string) => {
    setProgress((prev) => ({
      ...prev,
      classroomNotes: prev.classroomNotes.filter((n) => n.id !== id),
    }));
  }, []);

  const handleUpdateLectures = useCallback(
    (
      scopeKey: string,
      lectures: AppProgressState['lecturesByScope'][string]
    ) => {
      setProgress((prev) => ({
        ...prev,
        lecturesByScope: {
          ...prev.lecturesByScope,
          [scopeKey]: lectures,
        },
      }));
    },
    []
  );

  const handleSaveLectureResource = useCallback(
    (
      resourceKey: string,
      content: AppProgressState['lectureResources'][string]
    ) => {
      setProgress((prev) => ({
        ...prev,
        lectureResources: {
          ...prev.lectureResources,
          [resourceKey]: content,
        },
      }));
    },
    []
  );

  const handleUnlockBook = useCallback((book: StoreBookItem) => {
    setProgress((prev) => {
      if (prev.unlockedBookIds.includes(book.id)) return prev;
      if (prev.coins < book.priceRupees) return prev;
      // Built-in books resolve rich sections & SVG covers lazily from code;
      // storing them inside localStorage would cause 5MB quota overflow.
      const metaRecord = book.isCustom
        ? {
            bookId: book.id,
            title: book.title,
            author: book.author,
            category: book.category,
            pricePaid: book.priceRupees,
            summary: book.summary,
            contentPreview: book.contentPreview,
            coverImage: book.coverImages?.[0] || book.coverImageUrl,
            pdfDataUrl: book.pdfDataUrl,
            storySections: book.storySections,
            practiceQuestions: book.practiceQuestions,
            purchasedAt: new Date().toISOString(),
          }
        : {
            bookId: book.id,
            title: book.title,
            author: book.author,
            category: book.category,
            pricePaid: book.priceRupees,
            summary: book.summary,
            contentPreview: book.contentPreview,
            purchasedAt: new Date().toISOString(),
          };

      return {
        ...prev,
        coins: prev.coins - book.priceRupees,
        unlockedBookIds: [...prev.unlockedBookIds, book.id],
        purchasedBooksMeta: {
          ...prev.purchasedBooksMeta,
          [book.id]: metaRecord,
        },
      };
    });
  }, []);

  const handleResellBook = useCallback((bookId: string, fallbackPrice: number) => {
    setProgress((prev) => {
      if (!prev.unlockedBookIds.includes(bookId)) return prev;
      const recordedPrice =
        prev.purchasedBooksMeta[bookId]?.pricePaid ?? fallbackPrice;
      const refundCoins = Math.max(0, Math.round(recordedPrice * 0.5));
      const nextMeta = { ...prev.purchasedBooksMeta };
      delete nextMeta[bookId];
      return {
        ...prev,
        coins: prev.coins + refundCoins,
        unlockedBookIds: prev.unlockedBookIds.filter((id) => id !== bookId),
        purchasedBooksMeta: nextMeta,
      };
    });
  }, []);

  const handleAddCustomBook = useCallback((book: StoreBookItem) => {
    setProgress((prev) => ({
      ...prev,
      customStoreBooks: [book, ...prev.customStoreBooks],
    }));
  }, []);

  const handleDeleteCustomBook = useCallback((bookId: string) => {
    setProgress((prev) => ({
      ...prev,
      customStoreBooks: prev.customStoreBooks.filter((b) => b.id !== bookId),
    }));
  }, []);

  const handleEarnCoins = useCallback((amount: number) => {
    setProgress((prev) => ({
      ...prev,
      coins: prev.coins + amount,
    }));
  }, []);

  const handleSetCoins = useCallback((nextCoins: number) => {
    setProgress((prev) => ({
      ...prev,
      coins: Math.max(0, Math.round(nextCoins)),
    }));
  }, []);

  const handleSpendCoins = useCallback(
    (amount: number): boolean => {
      const safeAmount = Math.max(0, Math.round(amount));
      if (safeAmount <= 0) return true;
      if (progress.coins < safeAmount) return false;
      setProgress((prev) => {
        if (prev.coins < safeAmount) return prev;
        return {
          ...prev,
          coins: prev.coins - safeAmount,
        };
      });
      return true;
    },
    [progress.coins]
  );

  const handleBuyGiftCard = (
    amountCoins: number,
    note?: string
  ): GiftCardItem | null => {
    if (progress.coins < amountCoins || amountCoins <= 0) return null;
    const seg1 = Math.random().toString(36).slice(2, 6).toUpperCase();
    const seg2 = Math.random().toString(36).slice(2, 6).toUpperCase();
    const newCard: GiftCardItem = {
      id: `gc-${Date.now()}`,
      code: `BHRT-${seg1}-${seg2}`,
      amountCoins,
      createdAt: new Date().toISOString(),
      status: 'active',
      note,
    };
    setProgress((prev) => ({
      ...prev,
      coins: prev.coins - amountCoins,
      giftCards: [newCard, ...prev.giftCards],
    }));
    return newCard;
  };

  const handleRedeemGiftCode = (
    rawCode: string
  ): { ok: boolean; message: string } => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      return { ok: false, message: 'Please enter a valid gift card code.' };
    }

    const promoMap: Record<string, number> = {
      BHARTEA100: 100,
      GURUKUL250: 250,
      SANKALP500: 500,
    };

    if (promoMap[code]) {
      if (progress.redeemedPromoCodes.includes(code)) {
        return {
          ok: false,
          message: `Voucher ${code} has already been claimed on this account.`,
        };
      }
      const reward = promoMap[code];
      setProgress((prev) => ({
        ...prev,
        coins: prev.coins + reward,
        redeemedPromoCodes: [...prev.redeemedPromoCodes, code],
      }));
      return {
        ok: true,
        message: `Success! +${reward} Coins added from voucher ${code}.`,
      };
    }

    const found = progress.giftCards.find((g) => g.code.toUpperCase() === code);
    if (!found) {
      return {
        ok: false,
        message: 'Gift card code not found. Try a starter voucher or create a card first.',
      };
    }
    if (found.status === 'redeemed') {
      return {
        ok: false,
        message: `Gift card ${found.code} has already been redeemed.`,
      };
    }

    setProgress((prev) => ({
      ...prev,
      coins: prev.coins + found.amountCoins,
      giftCards: prev.giftCards.map((g) =>
        g.id === found.id
          ? { ...g, status: 'redeemed', redeemedAt: new Date().toISOString() }
          : g
      ),
    }));
    return {
      ok: true,
      message: `Redeemed ${found.code}! +${found.amountCoins} Coins added to your balance.`,
    };
  };

  const handleUpdateProfile = useCallback((userProfile: UserProfile) => {
    setProgress((prev) => ({ ...prev, userProfile }));
  }, []);

  const handleToggleSoundEffects = useCallback((soundEffectsEnabled: boolean) => {
    setProgress((prev) => ({ ...prev, soundEffectsEnabled }));
  }, []);

  const handleToggleLowDataMode = useCallback((lowDataMode: boolean) => {
    setProgress((prev) => ({ ...prev, lowDataMode }));
  }, []);

  const handleSaveRating = useCallback((appRating: number) => {
    setProgress((prev) => ({ ...prev, appRating }));
  }, []);

  const handleAddFeedback = useCallback((entry: FeedbackEntry) => {
    setProgress((prev) => ({
      ...prev,
      feedbackHistory: [entry, ...prev.feedbackHistory],
    }));
  }, []);

  const handleResetAllProgress = useCallback(() => {
    clearAllLocalStudyData();
    setLastSavedRoute(null);
    const fresh = createDefaultProgressState();
    setProgress(fresh);
    saveProgressState(fresh);
  }, []);

  const handleCloseReadLearnMenu = useCallback(
    () => setReadLearnMenuOpen(false),
    []
  );
  const handleOpenBookDetail = useCallback(
    (bookId: string) => navigate({ view: 'book-detail', bookId }),
    [navigate]
  );
  const handleOpenReadLearn = useCallback(
    (bookId: string) => navigate({ view: 'read-learn', bookId }),
    [navigate]
  );
  const handleGoToStore = useCallback(
    () => navigate({ view: 'store' }),
    [navigate]
  );

  const [activeChapterTitle, setActiveChapterTitle] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    if (route.view !== 'chapter') {
      setActiveChapterTitle(undefined);
      return;
    }
    let cancelled = false;
    import('./data/curriculum')
      .then(({ getSubjectById }) => {
        if (cancelled) return;
        const subject = getSubjectById(route.subjectId);
        const ch =
          subject.chapters.find((c) => c.id === route.chapterId) ||
          subject.chapters[0];
        setActiveChapterTitle(
          ch
            ? getRenamedChapterName(homeSubjectAdminConfig, ch.id, ch.name)
            : undefined
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [route, homeSubjectAdminConfig]);

  const handleSendNotification = useCallback(
    (title: string, message: string) => {
      const nextItem = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        message,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setProgress((prev) => ({
        ...prev,
        notifications: [nextItem, ...prev.notifications],
      }));
    },
    []
  );

  const handleSetNotificationRead = useCallback(
    (id: string, read: boolean) => {
      setProgress((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id ? { ...n, read } : n
        ),
      }));
    },
    []
  );

  const handleMarkAllNotificationsRead = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const handleDeleteNotification = useCallback((id: string) => {
    setProgress((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
  }, []);

  const unreadNotificationsCount = useMemo(
    () => progress.notifications.filter((n) => !n.read).length,
    [progress.notifications]
  );

  const handleCloseMenu = useCallback(() => setMenuOpen(false), []);
  const handleOpenMenu = useCallback(() => {
    setHasOpenedMenu(true);
    setMenuOpen(true);
  }, []);
  const handleOpenNotifications = useCallback(() => {
    setProgress((prev) =>
      prev.notifications.some((n) => !n.read)
        ? {
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.read ? n : { ...n, read: true }
            ),
          }
        : prev
    );
    navigate({ view: 'notifications' });
  }, [navigate]);
  const handleCloseSubjectMenu = useCallback(() => setSubjectMenuOpen(false), []);
  const handleToggleSubjectMenu = useCallback(() => {
    setHasOpenedSubjectMenu(true);
    setSubjectMenuOpen((prev) => !prev);
  }, []);
  const handleOpenSubjectTeacherProfile = useCallback(
    () => setSubjectTeacherModalOpen(true),
    []
  );
  const handleCloseSubjectTeacherProfile = useCallback(
    () => setSubjectTeacherModalOpen(false),
    []
  );
  const handleTeacherProfileChanged = useCallback(
    () => setTeacherProfileRevision((v) => v + 1),
    []
  );
  const activeSubjectTeacherProfile = useMemo(() => {
    if (route.view === 'subject' || route.view === 'pyq-subject') {
      return getSubjectTeacherProfile(route.subjectId);
    }
    return undefined;
  }, [route, teacherProfileRevision]);

  useEffect(() => {
    if (
      !activeSubjectTeacherProfile?.driveUrl ||
      !isOnline ||
      progress.lowDataMode
    ) {
      return;
    }
    prefetchRouteView('subject-teacher-drive');
    const parsed = parseCloudDriveLink(activeSubjectTeacherProfile.driveUrl);
    if (parsed.type === 'drive-folder') {
      const timer = window.setTimeout(() => {
        void prewarmDriveFolder(parsed.folderId);
      }, 250);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [
    activeSubjectTeacherProfile?.driveUrl,
    isOnline,
    progress.lowDataMode,
  ]);
  const handleGoHome = useCallback(() => navigate({ view: 'home' }), [navigate]);
  const handleOpenAnalysis = useCallback(
    () => navigate({ view: 'analysis' }),
    [navigate]
  );
  const handleOpenEarnCoins = useCallback(
    () => navigate({ view: 'coin-game' }),
    [navigate]
  );
  const handleOpenFocusMode = useCallback(
    () => navigate({ view: 'focus-mode' }),
    [navigate]
  );
  const handleSelectHomeSubject = useCallback(
    (subjectId: SubjectId) =>
      navigate(
        route.view === 'pyq'
          ? { view: 'pyq-subject', subjectId }
          : { view: 'subject', subjectId, categoryId: homeCategory ?? undefined }
      ),
    [homeCategory, navigate, route.view]
  );
  const handleOpenSubjectChapter = useCallback(
    (subjectId: SubjectId, chapterId: string) =>
      navigate({
        view: 'chapter',
        subjectId,
        chapterId,
        categoryId: route.view === 'subject' ? route.categoryId : undefined,
      }),
    [navigate, route]
  );
  const handleOpenPyqChapter = useCallback(
    (subjectId: SubjectId, chapterId: string) =>
      navigate({ view: 'pyq-chapter', subjectId, chapterId }),
    [navigate]
  );
  const handleBackFromClassroomLecture = useCallback(
    () => setOpenedClassroomLectureId(null),
    []
  );
  const handleBackFromChapter = useCallback(
    () =>
      goBack(
        route.view === 'chapter'
          ? {
              view: 'subject',
              subjectId: route.subjectId,
              categoryId: route.categoryId,
            }
          : { view: 'home' }
      ),
    [goBack, route]
  );
  const handleBackToHome = useCallback(() => goBack({ view: 'home' }), [goBack]);
  const handleBackToStore = useCallback(
    () => goBack({ view: 'store' }),
    [goBack]
  );
  const handleBackFromReadLearn = useCallback(
    () => goBack({ view: 'library' }),
    [goBack]
  );
  const handleToggleReadLearnMenu = useCallback(
    () => setReadLearnMenuOpen((prev) => !prev),
    []
  );
  const handleOpenLibraryFromHeader = useCallback(() => {
    if (route.view === 'book-detail') {
      navigate({ view: 'library', fromBookId: route.bookId });
    } else {
      navigate({ view: 'library' });
    }
  }, [navigate, route]);
  const handleChangeExamTarget = useCallback(
    (examTarget: AppProgressState['examTarget']) =>
      setProgress((prev) => ({ ...prev, examTarget })),
    []
  );
  const handleBackFromSubject = useCallback(
    () =>
      goBack({
        view: route.view === 'pyq-subject' ? 'pyq' : 'home',
      }),
    [goBack, route.view]
  );

  const handleChangeMentorTrack = useCallback((track: MentorTrack) => {
    setProgress((prev) => ({
      ...prev,
      mentorTrack: track,
    }));
  }, []);

  const handleSelectMentorTrack = useCallback(
    (track: MentorTrack) => {
      setProgress((prev) => ({
        ...prev,
        mentorTrack: track,
      }));
      const fromView: 'home' | 'pyq' =
        route.view === 'pyq'
          ? 'pyq'
          : route.view === 'mentor-11th' ||
              route.view === 'mentor-12th' ||
              route.view === 'mentor-dropper'
            ? route.fromView || 'home'
            : 'home';
      if (track === '11th') {
        navigate({ view: 'mentor-11th', fromView });
      } else if (track === '12th') {
        navigate({ view: 'mentor-12th', fromView });
      } else {
        navigate({ view: 'mentor-dropper', fromView });
      }
    },
    [navigate, route]
  );

  const activeTopBarMeta = useMemo((): { key: string; label: string } => {
    switch (route.view) {
      case 'home':
        return { key: 'topbar:home', label: 'Home Top Bar' };
      case 'pyq':
        return { key: 'topbar:pyq', label: 'PYQ Top Bar' };
      case 'focus-mode':
        return { key: 'topbar:focus-mode', label: 'Focus Mode Top Bar' };
      case 'test':
        return subScreenId === 'test-runner' || subScreenId === 'test-result'
          ? { key: 'topbar:test-runner', label: 'Test Runner Top Bar' }
          : { key: 'topbar:test', label: 'Mock Tests Top Bar' };
      case 'store':
        return { key: 'topbar:store', label: 'Book Store Top Bar' };
      case 'abc':
        return { key: 'topbar:abc', label: 'ABC Zone Top Bar' };
      case 'subject':
        return {
          key: `topbar:subject:${route.subjectId}${route.categoryId ? `:${route.categoryId}` : ''}`,
          label: `${getSubjectMetaById(route.subjectId).name} Top Bar`,
        };
      case 'pyq-subject':
        return {
          key: `topbar:pyq-subject:${route.subjectId}`,
          label: `PYQ ${getSubjectMetaById(route.subjectId).name} Top Bar`,
        };
      case 'chapter':
        return openedClassroomLectureId !== null
          ? { key: 'topbar:classroom-lecture', label: 'Class Room Top Bar' }
          : {
              key: `topbar:chapter:${route.subjectId}`,
              label: `${activeChapterTitle || 'Chapter'} Top Bar`,
            };
      case 'pyq-chapter':
        return { key: 'pyq:chapter', label: 'PYQ Chapter Top Bar' };
      case 'notes':
        if (route.teacherId) {
          return {
            key: `topbar:notes:teacher:${route.teacherId}`,
            label: 'Notes Teacher Top Bar',
          };
        }
        if (route.subjectId) {
          return {
            key: `topbar:notes:${route.subjectId}`,
            label: 'Notes Subject Top Bar',
          };
        }
        return { key: 'topbar:notes', label: 'Notes Vault Top Bar' };
      case 'library':
        return { key: 'topbar:library', label: 'Library Top Bar' };
      case 'book-detail':
        return { key: 'topbar:book-detail', label: 'Book Detail Top Bar' };
      case 'read-learn':
        return { key: 'topbar:read-learn', label: 'Read & Learn Top Bar' };
      case 'bookmark':
        return { key: 'topbar:bookmark', label: 'Bookmarks Top Bar' };
      case 'analysis':
        return { key: 'topbar:analysis', label: 'Analysis Top Bar' };
      case 'history':
        return { key: 'topbar:history', label: 'History Top Bar' };
      case 'notifications':
        return { key: 'topbar:notifications', label: 'Notifications Top Bar' };
      case 'classroom':
        return { key: 'topbar:classroom', label: 'Upload Space Top Bar' };
      case 'mentor-11th':
        return { key: 'topbar:track:11th', label: '11th Track Top Bar' };
      case 'mentor-12th':
        return { key: 'topbar:track:12th', label: '12th Track Top Bar' };
      case 'mentor-dropper':
        return { key: 'topbar:track:dropper', label: 'DROPPER Track Top Bar' };
      case 'mentor-post':
        return subScreenId === 'mentor-post-reader'
          ? { key: 'mentor:post-reader', label: 'Post Reader Top Bar' }
          : { key: 'mentor:post', label: 'Mentor Posts Top Bar' };
      case 'mentor-video':
        return { key: 'mentor:video', label: 'Mentor Videos Top Bar' };
      case 'mentor-animation':
        return subScreenId === 'mentor-animation-player'
          ? { key: 'mentor:animation-player', label: 'Animation Player Top Bar' }
          : { key: 'mentor:animation', label: 'Animation Top Bar' };
      case 'mentor-attendance':
        return subScreenId === 'mentor-attendance-form'
          ? { key: 'mentor:attendance-form', label: 'Attendance Form Top Bar' }
          : { key: 'mentor:attendance', label: 'Attendance Top Bar' };
      default:
        return {
          key: `topbar:${route.view}`,
          label: `${activeSectionConfig.panelName || route.view} Top Bar`,
        };
    }
  }, [
    route,
    subScreenId,
    openedClassroomLectureId,
    activeChapterTitle,
    activeSectionConfig.panelName,
  ]);

  const showGlobalTopBar =
    route.view !== 'coin-game' &&
    route.view !== 'focus-mode' &&
    !(route.view === 'test' && (subScreenId === 'test-runner' || subScreenId === 'test-result')) &&
    route.view !== 'pyq-chapter' &&
    route.view !== 'mentor-post' &&
    route.view !== 'mentor-video' &&
    route.view !== 'mentor-animation' &&
    route.view !== 'mentor-attendance';

  return (
    <AdSystemProvider lowDataMode={Boolean(progress.lowDataMode)}>
      <TopBarThemeProvider>
        <CloudMediaProvider>
        <div
          style={
            route.view !== 'coin-game'
              ? {
                  backgroundColor: activeSectionConfig.pageBgColor || undefined,
                  color: activeSectionConfig.textColor || undefined,
                }
              : undefined
          }
          className="min-h-[100dvh] w-full overflow-x-clip bg-[#06080F] text-slate-100 app-content-safe-x transition-colors duration-200"
        >
      {showGlobalTopBar && (
        <TopBar
          appName="GURUKUL BHARTEA"
          barKeyOverride={activeTopBarMeta.key}
          barLabelOverride={activeTopBarMeta.label}
          customBarTitle={activeSectionConfig.topBarTitle}
          topBarVisible={activeSectionConfig.topBarVisible}
          examTarget={progress.examTarget}
          coins={progress.coins}
          streak={progress.streak}
          classroomLectureMode={
            route.view === 'chapter' && openedClassroomLectureId !== null
          }
          classroomLectureTitle={
            route.view === 'chapter' && openedClassroomLectureId !== null
              ? (
                  progress.lecturesByScope[
                    `${route.chapterId}::${activeChapterTab}`
                  ]?.find((l) => l.id === openedClassroomLectureId)?.title ||
                  (openedClassroomLectureId === 'cls-lec-1'
                    ? 'LECTURE - 01'
                    : openedClassroomLectureId === 'cls-lec-2'
                      ? 'LECTURE - 02'
                      : openedClassroomLectureId === 'cls-lec-3'
                        ? 'LECTURE - 03'
                        : 'LECTURE')
                )
              : undefined
          }
          subjectHeaderTitle={
            route.view === 'subject' || route.view === 'pyq-subject'
              ? getSubjectMetaById(route.subjectId).name
              : undefined
          }
          subjectMenuOpen={subjectMenuOpen}
          subjectTeacherAvatar={activeSubjectTeacherProfile?.avatarUrl}
          subjectTeacherName={activeSubjectTeacherProfile?.teacherName}
          subjectTeacherHasDrive={Boolean(activeSubjectTeacherProfile?.driveUrl)}
          hideSubjectActions={
            route.view === 'subject' && Boolean(route.categoryId)
          }
          onOpenSubjectTeacherProfile={handleOpenSubjectTeacherProfile}
          chapterHeaderTitle={activeChapterTitle}
          pageHeaderTitle={
            route.view === 'notes'
              ? 'NOTES'
              : route.view === 'gift-cards'
                ? 'Buy or Manage Gift Cards'
                : route.view === 'redeem-gift-card'
                  ? 'Redeem a Gift Card'
                  : route.view === 'settings'
                    ? 'Settings'
                    : route.view === 'share-app'
                      ? 'Share'
                      : route.view === 'rate-us'
                        ? 'Rate us'
                        : route.view === 'feedback'
                          ? 'Give us Feedback'
                          : route.view === 'our-apps'
                            ? 'Our Apps'
                            : route.view === 'notifications'
                              ? 'Notifications'
                              : route.view === 'others' ||
                                  route.view === 'about-us' ||
                                  route.view === 'contact-us' ||
                                  route.view === 'privacy-policy' ||
                                  route.view === 'terms-conditions' ||
                                  route.view === 'refunds-policy'
                                ? 'Others'
                                : undefined
          }
          mentorTrackHeader={
            route.view === 'mentor-11th'
              ? '11th'
              : route.view === 'mentor-12th'
                ? '12th'
                : route.view === 'mentor-dropper'
                  ? 'DROPPER'
                  : undefined
          }
          isBookDetailScreen={route.view === 'book-detail'}
          isReadLearnScreen={route.view === 'read-learn'}
          readLearnTopBarVisible={readLearnTopBarVisible}
          readLearnMenuOpen={readLearnMenuOpen}
          readLearnAudioPlaying={readLearnAudioPlaying}
          purchasedBooksCount={progress.unlockedBookIds.length}
          isStoreScreen={route.view === 'store'}
          isLibraryScreen={route.view === 'library'}
          hideCoinBox={route.view === 'home' || route.view === 'pyq'}
          onBackFromClassroomLecture={handleBackFromClassroomLecture}
          onBackFromChapter={handleBackFromChapter}
          onBackFromPage={handleBackToHome}
          onBackFromMentorTrack={handleBackToHome}
          onSelectMentorTrack={handleSelectMentorTrack}
          onBackFromBook={handleBackToStore}
          onBackFromLibrary={handleBackToStore}
          onBackFromReadLearn={handleBackFromReadLearn}
          onToggleReadLearnMenu={handleToggleReadLearnMenu}
          onOpenLibrary={handleOpenLibraryFromHeader}
          onChangeExamTarget={handleChangeExamTarget}
          onGoHome={handleGoHome}
          onBackFromSubject={handleBackFromSubject}
          onOpenMenu={handleOpenMenu}
          menuOpen={menuOpen}
          unreadNotificationsCount={unreadNotificationsCount}
          onOpenNotifications={handleOpenNotifications}
          onToggleSubjectMenu={handleToggleSubjectMenu}
          onOpenAnalysis={handleOpenAnalysis}
          onOpenEarnCoins={handleOpenEarnCoins}
          isHomeScreen={route.view === 'home'}
          isPyqScreen={route.view === 'pyq'}
          onOpenFocusMode={handleOpenFocusMode}
        />
      )}

      {(menuOpen || hasOpenedMenu) && (
        <Suspense fallback={null}>
          <QuickMenuDrawer
            isOpen={menuOpen}
            progress={progress}
            onClose={handleCloseMenu}
            onNavigate={navigate}
            onChangeExamTarget={handleChangeExamTarget}
            onUpdateProfile={handleUpdateProfile}
          />
        </Suspense>
      )}

      {(route.view === 'subject' || route.view === 'pyq-subject') &&
        (subjectMenuOpen || hasOpenedSubjectMenu) && (
          <Suspense fallback={null}>
            <SubjectSideDrawer
              isOpen={subjectMenuOpen}
              subjectId={route.subjectId}
              isPyq={route.view === 'pyq-subject'}
              onClose={handleCloseSubjectMenu}
              onNavigate={navigate}
            />
          </Suspense>
        )}

      {(route.view === 'subject' || route.view === 'pyq-subject') &&
        subjectTeacherModalOpen && (
          <Suspense fallback={null}>
            <SubjectTeacherDriveModal
              isOpen={subjectTeacherModalOpen}
              subjectId={route.subjectId}
              onClose={handleCloseSubjectTeacherProfile}
              onProfileChanged={handleTeacherProfileChanged}
            />
          </Suspense>
        )}

      {route.view !== 'coin-game' && route.view !== 'focus-mode' && (
        <SectionCustomStage
          config={activeSectionConfig}
          onNavigate={navigate}
        />
      )}

      {(route.view === 'home' || route.view === 'pyq') && (
        <HomeView
          progress={progress}
          mode={route.view === 'pyq' ? 'pyq' : 'home'}
          selectedCategory={homeCategory}
          onSelectCategory={setHomeCategory}
          onSelectSubject={handleSelectHomeSubject}
          onChangeMentorTrack={handleChangeMentorTrack}
          onSelectMentorTrack={handleSelectMentorTrack}
          onNavigate={navigate}
        />
      )}

      <ScreenErrorBoundary
        routeKey={route.view}
        onGoHome={handleGoHome}
      >
      <Suspense fallback={<div className="min-h-[60vh] bg-[#06080F]" />}>
        {route.view === 'subject' && (
          <SubjectChaptersView
            subjectId={route.subjectId}
            minimal={Boolean(route.categoryId)}
            onOpenChapter={handleOpenSubjectChapter}
          />
        )}

        {route.view === 'pyq-subject' && (
          <SubjectChaptersView
            subjectId={route.subjectId}
            isPyq
            onOpenChapter={handleOpenPyqChapter}
          />
        )}
        {route.view === 'pyq-chapter' && (
          <PyqChapterView
            subjectId={route.subjectId}
            chapterId={route.chapterId}
            onSubScreenChange={setSubScreenId}
            onBack={() =>
              goBack({ view: 'pyq-subject', subjectId: route.subjectId })
            }
          />
        )}

        {route.view === 'chapter' &&
          (route.categoryId ? (
            <main
              aria-label={activeChapterTitle || 'Chapter'}
              className="w-full min-h-[calc(100dvh-4rem)] bg-[#06080F]"
            />
          ) : (
            <ChapterDrillView
              subjectId={route.subjectId}
              chapterId={route.chapterId}
              initialTab={route.initialTab}
              progress={progress}
              openedClassroomLectureId={openedClassroomLectureId}
              onChangeOpenedClassroomLectureId={setOpenedClassroomLectureId}
              onActiveTabChange={setActiveChapterTab}
              onModalScreenIdChange={setChapterModalScreenId}
              onToggleBookmarkQuestion={handleToggleBookmarkQuestion}
              onRecordAttempt={handleRecordAttempt}
              onUpdateLectures={handleUpdateLectures}
              onSaveLectureResource={handleSaveLectureResource}
            />
          ))}

        {route.view === 'bookmark' && (
          <BookmarkView
            progress={progress}
            onBackHome={() => goBack({ view: 'home' })}
            onOpenChapter={(subjectId, chapterId) =>
              navigate({ view: 'chapter', subjectId, chapterId })
            }
            onRemoveBookmark={handleRemoveBookmark}
          />
        )}

        {route.view === 'analysis' && (
          <AnalysisView
            progress={progress}
            onBackHome={() => goBack({ view: 'home' })}
          />
        )}

        {route.view === 'history' && (
          <HistoryView
            progress={progress}
            onBackHome={() => goBack({ view: 'home' })}
            onOpenChapter={(subjectId, chapterId) =>
              navigate({ view: 'chapter', subjectId, chapterId })
            }
            onClearHistory={handleClearHistory}
          />
        )}

        {route.view === 'notifications' && (
          <NotificationsView
            notifications={progress.notifications}
            onSendNotification={handleSendNotification}
            onSetNotificationRead={handleSetNotificationRead}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onDeleteNotification={handleDeleteNotification}
          />
        )}

        {route.view === 'notes' && (
          <NotesView
            selectedSubjectId={route.subjectId}
            selectedTeacherId={route.teacherId}
            onSelectSubject={(subjectId) =>
              navigate({ view: 'notes', subjectId })
            }
            onBackToSubjects={() => goBack({ view: 'notes' })}
            onSelectTeacher={(subjectId, teacherId) =>
              navigate({ view: 'notes', subjectId, teacherId })
            }
            onBackToTeachers={(subjectId) =>
              goBack({ view: 'notes', subjectId })
            }
          />
        )}

        {route.view === 'classroom' && (
          <ClassroomUploadView
            progress={progress}
            onBackHome={() => goBack({ view: 'home' })}
            onAddNote={handleAddClassroomNote}
            onDeleteNote={handleDeleteClassroomNote}
          />
        )}

        {route.view === 'store' && (
          <StoreView
            progress={progress}
            onSubScreenChange={setSubScreenId}
            onOpenBookDetail={handleOpenBookDetail}
            onOpenCoinGame={handleOpenEarnCoins}
            onAddCustomBook={handleAddCustomBook}
            onDeleteCustomBook={handleDeleteCustomBook}
          />
        )}

        {route.view === 'book-detail' && (
          <BookDetailView
            bookId={route.bookId}
            progress={progress}
            onSubScreenChange={setSubScreenId}
            onUnlockBook={handleUnlockBook}
            onResellBook={handleResellBook}
            onOpenReadLearn={handleOpenReadLearn}
            onOpenCoinGame={handleOpenEarnCoins}
            onBackToStore={handleBackToStore}
          />
        )}

        {route.view === 'library' && (
          <LibraryView
            progress={progress}
            onOpenReadLearn={handleOpenReadLearn}
            onGoToStore={handleGoToStore}
          />
        )}

        {route.view === 'read-learn' && (
          <ReadLearnView
            bookId={route.bookId}
            progress={progress}
            topBarVisible={readLearnTopBarVisible}
            menuOpen={readLearnMenuOpen}
            onSubScreenChange={setSubScreenId}
            onCloseMenu={handleCloseReadLearnMenu}
            onShowTopBar={setReadLearnTopBarVisible}
            onAudioPlayingChange={setReadLearnAudioPlaying}
            onEarnCoins={handleEarnCoins}
          />
        )}

        {route.view === 'coin-game' && (
          <CoinAverageGameView
            key={`coin-game-${coinGameSessionId}`}
            sessionNonce={coinGameSessionId}
            coins={progress.coins}
            onEarnCoins={handleEarnCoins}
            onSetCoins={handleSetCoins}
            onBackToStore={() => goBack({ view: 'store' })}
          />
        )}

        {route.view === 'focus-mode' && (
          <FocusModeView
            coins={progress.coins}
            onSpendCoins={handleSpendCoins}
            onOpenCoinGame={handleOpenEarnCoins}
            onBack={() => goBack({ view: 'pyq' })}
          />
        )}

        {route.view === 'test' && (
          <TestView
            onSubScreenChange={setSubScreenId}
            onRecordAttempt={handleRecordAttempt}
          />
        )}

        {route.view === 'mentor-11th' && (
          <Mentor11thView
            onNavigate={navigate}
            onSelectSubject={(subjectId) =>
              navigate({ view: 'subject', subjectId })
            }
          />
        )}
        {route.view === 'mentor-12th' && (
          <Mentor12thView
            onNavigate={navigate}
            onSelectSubject={(subjectId) =>
              navigate({ view: 'subject', subjectId })
            }
          />
        )}
        {route.view === 'mentor-dropper' && (
          <MentorDropperView
            onNavigate={navigate}
            onSelectSubject={(subjectId) =>
              navigate({ view: 'subject', subjectId })
            }
          />
        )}
        {route.view === 'mentor-post' && (
          <MentorPostView
            track={route.track}
            initialTab={route.initialTab}
            menuOpen={menuOpen}
            onOpenMenu={handleOpenMenu}
            onNavigate={navigate}
            onSubScreenChange={setSubScreenId}
            onBack={() =>
              goBack({
                view:
                  route.track === '11th'
                    ? 'mentor-11th'
                    : route.track === '12th'
                      ? 'mentor-12th'
                      : 'mentor-dropper',
              })
            }
          />
        )}
        {route.view === 'mentor-video' && (
          <MentorVideoView
            track={route.track}
            initialCategory={route.initialCategory}
            lowDataMode={Boolean(progress.lowDataMode)}
            menuOpen={menuOpen}
            onOpenMenu={handleOpenMenu}
            onSubScreenChange={setSubScreenId}
            onBack={() =>
              goBack({
                view:
                  route.track === '11th'
                    ? 'mentor-11th'
                    : route.track === '12th'
                      ? 'mentor-12th'
                      : 'mentor-dropper',
              })
            }
          />
        )}
        {route.view === 'mentor-animation' && (
          <MentorAnimationView
            track={route.track}
            initialVideoIndex={route.initialVideoIndex}
            menuOpen={menuOpen}
            onOpenMenu={handleOpenMenu}
            onNavigate={navigate}
            onSubScreenChange={setSubScreenId}
            onBack={() =>
              goBack({
                view:
                  route.track === '11th'
                    ? 'mentor-11th'
                    : route.track === '12th'
                      ? 'mentor-12th'
                      : 'mentor-dropper',
              })
            }
          />
        )}
        {route.view === 'mentor-attendance' && (
          <MentorAttendanceView
            track={route.track}
            onSubScreenChange={setSubScreenId}
            onSelectTrack={(nextTrack) => {
              setProgress((prev) => ({
                ...prev,
                mentorTrack: nextTrack,
              }));
              setNav((prev) =>
                prev.current.view === 'mentor-attendance'
                  ? {
                      ...prev,
                      current: { view: 'mentor-attendance', track: nextTrack },
                    }
                  : prev
              );
            }}
            onBack={() =>
              goBack({
                view:
                  route.track === '11th'
                    ? 'mentor-11th'
                    : route.track === '12th'
                      ? 'mentor-12th'
                      : 'mentor-dropper',
              })
            }
          />
        )}

        {route.view === 'gift-cards' && (
          <GiftCardsView
            progress={progress}
            onBuyGiftCard={handleBuyGiftCard}
            onRedeemCode={handleRedeemGiftCode}
          />
        )}

        {route.view === 'redeem-gift-card' && (
          <RedeemGiftCardView
            progress={progress}
            onRedeemCode={handleRedeemGiftCode}
          />
        )}

        {route.view === 'settings' && (
          <SettingsView
            progress={progress}
            lastOpenedRouteLabel={
              lastSavedRoute ? formatRouteResumeLabel(lastSavedRoute) : null
            }
            onResumeLastRoute={
              lastSavedRoute ? () => navigate(lastSavedRoute) : undefined
            }
            onUpdateProfile={handleUpdateProfile}
            onChangeExamTarget={(examTarget) =>
              setProgress((prev) => ({ ...prev, examTarget }))
            }
            onSelectMentorTrack={handleSelectMentorTrack}
            onToggleSoundEffects={handleToggleSoundEffects}
            onToggleLowDataMode={handleToggleLowDataMode}
            onResetAllProgress={handleResetAllProgress}
          />
        )}

        {route.view === 'share-app' && <ShareAppView />}

        {route.view === 'rate-us' && (
          <RateUsView
            currentRating={progress.appRating}
            onSaveRating={handleSaveRating}
          />
        )}

        {route.view === 'feedback' && (
          <FeedbackView
            feedbackHistory={progress.feedbackHistory}
            onAddFeedback={handleAddFeedback}
          />
        )}

        {route.view === 'our-apps' && (
          <OurAppsView onNavigate={navigate} />
        )}

        {route.view === 'others' && (
          <OthersDirectoryView onNavigate={navigate} />
        )}

        {route.view === 'about-us' && (
          <AboutUsView onNavigate={navigate} />
        )}

        {route.view === 'contact-us' && (
          <ContactUsView onNavigate={navigate} />
        )}

        {route.view === 'privacy-policy' && (
          <PrivacyPolicyView onNavigate={navigate} />
        )}

        {route.view === 'terms-conditions' && (
          <TermsConditionsView onNavigate={navigate} />
        )}

        {route.view === 'refunds-policy' && (
          <RefundsPolicyView onNavigate={navigate} />
        )}
      </Suspense>
      </ScreenErrorBoundary>

      {route.view === 'abc' && (
        <AbcZoneStage config={activeSectionConfig} onNavigate={navigate} />
      )}

      {isBottomNavScreen && (
        <BottomNavBar
          activeTab={route.view as BottomNavTabId}
          onSelectTab={navigate}
          onPrefetchTab={prefetchRouteView}
        />
      )}

      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-3 z-50 pointer-events-none select-none flex items-center gap-2 rounded-xl bg-[#1C1206]/95 border border-amber-400/50 px-3 py-1.5 text-[11px] font-semibold text-amber-200 shadow-lg transition-[bottom] duration-200 ${
            isBottomNavScreen ||
            route.view === 'coin-game' ||
            route.view === 'book-detail' ||
            route.view === 'pyq-chapter'
              ? 'bottom-20'
              : 'bottom-3'
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
          <span>Offline Mode · Notes, PYQs, Tests &amp; PDFs Ready</span>
        </div>
      )}

        {route.view !== 'coin-game' && route.view !== 'focus-mode' && (
          <FloatingSectionAdminButton
            key={activeSectionKey}
            sectionKey={activeSectionKey}
            panelName={activeSectionConfig.panelName}
            defaultPanelName={activeSectionConfig.panelName}
            isScheduleActive={
              activeSectionConfig.headerNoticeEnabled ||
              activeSectionConfig.customBanners.some((b) => b.enabled) ||
              activeSectionConfig.customCards.some((c) => c.enabled) ||
              Boolean(activeSectionConfig.pageBgColor) ||
              Boolean(activeSectionConfig.customNoteText.trim())
            }
            defaultBottomOffset={
              isBottomNavScreen ||
              route.view === 'book-detail' ||
              route.view === 'pyq-chapter'
                ? 148
                : 88
            }
            onOpen={() => setSectionAdminOpen(true)}
          />
        )}

        {route.view !== 'coin-game' &&
          route.view !== 'focus-mode' &&
          sectionAdminOpen && (
          <Suspense fallback={null}>
            <SectionAdminModal
              isOpen={sectionAdminOpen}
              sectionKey={activeSectionKey}
              config={activeSectionConfig}
              coins={progress.coins}
              activeSubjectId={
                route.view === 'subject' ||
                route.view === 'pyq-subject' ||
                route.view === 'chapter'
                  ? route.subjectId
                  : undefined
              }
              activeChapterId={
                route.view === 'chapter' ? route.chapterId : undefined
              }
              lecturesByScope={progress.lecturesByScope}
              onUpdateLectures={handleUpdateLectures}
              activeTopBarKey={activeTopBarMeta.key}
              activeTopBarLabel={activeTopBarMeta.label}
              onSendNotification={handleSendNotification}
              onSetCoins={handleSetCoins}
              onClose={() => setSectionAdminOpen(false)}
            />
          </Suspense>
        )}

        <FloatingScreenBadge
          activeScreenId={getActiveScreenId()}
          liftAboveBottomNav={
            isBottomNavScreen ||
            route.view === 'coin-game' ||
            route.view === 'book-detail' ||
            route.view === 'pyq-chapter'
          }
        />
        </div>
        </CloudMediaProvider>
      </TopBarThemeProvider>
    </AdSystemProvider>
  );
}
