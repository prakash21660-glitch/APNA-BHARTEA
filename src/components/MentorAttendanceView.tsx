import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardPaste,
  ExternalLink,
  Flame,
  HeartHandshake,
  HelpCircle,
  Layers,
  Link2,
  Plus,
  ShieldCheck,
  Target,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EXAMPLE_FORMS_BY_ID,
  ExampleFormSubmission,
  ExampleGoogleFormSchema,
  loadExampleFormSubmissions,
  saveExampleFormSubmission,
} from '../data/exampleAttendanceForms';
import { MentorTrack } from '../types';
import {
  AdCreativePayload,
  adSystem,
  isNonGameAdSuppressed,
} from '../utils/adSystem';
import {
  FormFrameTheme,
  getTodayKey,
  recordChallengeCheckIn,
  useAttendanceChallenges,
} from '../utils/attendanceChallengeStore';
import { useNetworkState } from '../utils/network';
import {
  ADMOB_INTERSTITIAL_DURATION_SEC,
  AdMobInterstitialModal,
} from './AdMobInterstitialModal';
import { useAdSystem } from './AdSlot';
import { AttendanceAdminModal } from './AttendanceAdminModal';
import { AttendanceAnalysisView } from './AttendanceAnalysisView';
import { useAdminFloatingEnabled } from './FloatingSectionAdminButton';
import { BannerCarousel, BannerSlideItem } from './SharedChrome';
import { SmartNativeAdBar } from './SmartNativeAdBar';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';

interface MentorAttendanceViewProps {
  track: MentorTrack;
  onSubScreenChange?: (subId: string | null) => void;
  onSelectTrack?: (track: MentorTrack) => void;
  onBack: () => void;
}

const ATTENDANCE_CLASS_OPTIONS: {
  id: MentorTrack;
  label: string;
  subtitle: string;
  Icon: React.FC<{ className?: string }>;
  accentClass: string;
}[] = [
  {
    id: '11th',
    label: '11th',
    subtitle: 'Class 11th Foundation',
    Icon: BookOpen,
    accentClass: 'text-blue-300 border-blue-400/45 bg-blue-500/20',
  },
  {
    id: '12th',
    label: '12th',
    subtitle: 'Class 12th Boards + JEE',
    Icon: Award,
    accentClass: 'text-emerald-300 border-emerald-400/45 bg-emerald-500/20',
  },
  {
    id: 'DROPPER',
    label: 'DROPPER',
    subtitle: 'Rank Booster Track',
    Icon: Target,
    accentClass: 'text-amber-300 border-amber-400/45 bg-amber-500/20',
  },
];

type ChallengeIconId =
  | 'calendar'
  | 'flame'
  | 'help'
  | 'trophy'
  | 'layers'
  | 'heart'
  | 'target';

type TopBarThemeId = 'dark' | 'emerald' | 'amber' | 'blue' | 'violet' | 'rose';

interface ChallengeBoxItem {
  id: string;
  title: string;
  description?: string;
  formPurpose: string;
  targetDays?: number;
  pointsPerSubmit?: number;
  iconId: ChallengeIconId;
  formUrl: string;
  topBarTitle?: string;
  topBarTheme?: TopBarThemeId;
  accentColor?: string;
  cardBgColor?: string;
  formFrameTheme?: FormFrameTheme;
  noticeText?: string;
  showTopBarIcon?: boolean;
  showExternalBtn?: boolean;
  isCustom?: boolean;
  createdAt?: number;
}

const CUSTOM_BOXES_STORAGE_KEY = 'bhartea_student_attendance_boxes_v1';
const LINKED_URLS_STORAGE_KEY = 'bhartea_attendance_topic_urls_v1';

const ICON_REGISTRY: Record<
  ChallengeIconId,
  {
    label: string;
    Icon: React.FC<{ className?: string }>;
    boxClass: string;
  }
> = {
  calendar: {
    label: 'Attendance',
    Icon: CalendarCheck,
    boxClass:
      'bg-emerald-400/20 border border-emerald-400/45 text-emerald-300',
  },
  flame: {
    label: 'Streak',
    Icon: Flame,
    boxClass: 'bg-amber-400/20 border border-amber-400/45 text-amber-300',
  },
  help: {
    label: 'Doubt',
    Icon: HelpCircle,
    boxClass: 'bg-sky-400/20 border border-sky-400/45 text-sky-300',
  },
  trophy: {
    label: 'Mock Rank',
    Icon: Trophy,
    boxClass: 'bg-violet-400/20 border border-violet-400/45 text-violet-300',
  },
  layers: {
    label: 'Backlog',
    Icon: Layers,
    boxClass: 'bg-rose-400/20 border border-rose-400/45 text-rose-300',
  },
  heart: {
    label: 'Mindset',
    Icon: HeartHandshake,
    boxClass: 'bg-teal-400/20 border border-teal-400/45 text-teal-300',
  },
  target: {
    label: 'Target',
    Icon: Target,
    boxClass: 'bg-orange-400/20 border border-orange-400/45 text-orange-300',
  },
};

const TOP_BAR_THEMES: Record<TopBarThemeId, { headerClass: string }> = {
  dark: {
    headerClass:
      'bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-amber-500/25',
  },
  emerald: {
    headerClass:
      'bg-gradient-to-r from-[#062217] via-[#0B3B28] to-[#062217] border-emerald-400/35',
  },
  amber: {
    headerClass:
      'bg-gradient-to-r from-[#2D1805] via-[#472608] to-[#2D1805] border-amber-400/40',
  },
  blue: {
    headerClass:
      'bg-gradient-to-r from-[#091636] via-[#0F2457] to-[#091636] border-blue-400/35',
  },
  violet: {
    headerClass:
      'bg-gradient-to-r from-[#1B0E36] via-[#2B1657] to-[#1B0E36] border-violet-400/35',
  },
  rose: {
    headerClass:
      'bg-gradient-to-r from-[#310B17] via-[#4C1124] to-[#310B17] border-rose-400/35',
  },
};

// Pre-connected default challenge Google Form items (with ready-to-use example forms)
const DEFAULT_CHALLENGES: ChallengeBoxItem[] = [
  {
    id: 'daily-attendance',
    title: '21-Day Daily Attendance Challenge',
    formPurpose: 'Google Form · Daily Class Presence & Study Slot',
    iconId: 'calendar',
    formUrl: EXAMPLE_FORMS_BY_ID['daily-attendance'].exampleShareUrl,
    topBarTheme: 'emerald',
  },
  {
    id: 'study-hours',
    title: '10-Hour Deep Study Challenge',
    formPurpose: 'Google Form · Daily Self-Study Hours & Practice Count',
    iconId: 'flame',
    formUrl: EXAMPLE_FORMS_BY_ID['study-hours'].exampleShareUrl,
    topBarTheme: 'amber',
  },
  {
    id: 'chapter-doubt',
    title: 'Zero-Doubt Concept Challenge',
    formPurpose: 'Google Form · Physics, Chemistry & Maths Doubts',
    iconId: 'help',
    formUrl: EXAMPLE_FORMS_BY_ID['chapter-doubt'].exampleShareUrl,
    topBarTheme: 'blue',
  },
  {
    id: 'mock-score',
    title: '300-Mark Ranker Mock Challenge',
    formPurpose: 'Google Form · Test Marks, Accuracy & Mistake Report',
    iconId: 'trophy',
    formUrl: EXAMPLE_FORMS_BY_ID['mock-score'].exampleShareUrl,
    topBarTheme: 'violet',
  },
  {
    id: 'backlog-recovery',
    title: '7-Day Backlog Finisher Challenge',
    formPurpose: 'Google Form · Cleared Backlogs & Next Target',
    iconId: 'layers',
    formUrl: EXAMPLE_FORMS_BY_ID['backlog-recovery'].exampleShareUrl,
    topBarTheme: 'rose',
  },
  {
    id: 'motivation-support',
    title: 'Distraction-Free Mindset Challenge',
    formPurpose: 'Google Form · Daily Focus Check-In & Guidance',
    iconId: 'heart',
    formUrl: EXAMPLE_FORMS_BY_ID['motivation-support'].exampleShareUrl,
    topBarTheme: 'dark',
  },
];

function normalizeFormUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('bhartea://')) return trimmed;
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return '';
  if (/^http:\/\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return /^https:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function isExternalWebUrl(url: string): boolean {
  return /^https:\/\//i.test(url.trim());
}

const TRUSTED_FORM_HOSTS = [
  'docs.google.com',
  'forms.gle',
  'forms.office.com',
  'typeform.com',
];

function isTrustedFormHost(hostname: string): boolean {
  const host = hostname.replace(/^www\./, '').toLowerCase();
  return TRUSTED_FORM_HOSTS.some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`)
  );
}

function toEmbedGoogleFormUrl(rawUrl: string): string {
  const normalized = normalizeFormUrl(rawUrl);
  if (!isExternalWebUrl(normalized)) return '';
  try {
    const parsed = new URL(normalized);
    if (!isTrustedFormHost(parsed.hostname)) {
      return '';
    }
    if (
      parsed.hostname.endsWith('docs.google.com') &&
      parsed.pathname.includes('/forms/')
    ) {
      parsed.pathname = parsed.pathname.replace(/\/edit\/?$/, '/viewform');
      if (!parsed.searchParams.has('embedded')) {
        parsed.searchParams.set('embedded', 'true');
      }
      return parsed.toString();
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

function loadCustomBoxes(): ChallengeBoxItem[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_BOXES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadLinkedUrls(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(LINKED_URLS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export const MentorAttendanceView: React.FC<MentorAttendanceViewProps> = memo(
  ({ track, onSubScreenChange, onSelectTrack, onBack }) => {
    const { isOnline } = useNetworkState();
    const [adminEnabled] = useAdminFloatingEnabled();
    const {
      config: attendanceConfig,
      tracker,
      currentStreak,
    } = useAttendanceChallenges();
    const { headerStyle: attendanceListHeaderStyle } = useTopBarTheme(
      'mentor:attendance'
    );
    const { headerStyle: attendanceFormHeaderStyle } = useTopBarTheme(
      'mentor:attendance-form'
    );
    const [customBoxes, setCustomBoxes] =
      useState<ChallengeBoxItem[]>(loadCustomBoxes);
    const [linkedUrls, setLinkedUrls] =
      useState<Record<string, string>>(loadLinkedUrls);

    const [openedBoxId, setOpenedBoxId] = useState<string | null>(null);
    const [analysisOpen, setAnalysisOpen] = useState(false);
    const [adminModalOpen, setAdminModalOpen] = useState(false);
    const [checkInToast, setCheckInToast] = useState<string | null>(null);
    const [classMenuOpen, setClassMenuOpen] = useState(false);
    const classDropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (!checkInToast) return;
      const t = window.setTimeout(() => setCheckInToast(null), 3200);
      return () => window.clearTimeout(t);
    }, [checkInToast]);

    useEffect(() => {
      const handleOutsideClick = (e: MouseEvent) => {
        if (
          classDropdownRef.current &&
          !classDropdownRef.current.contains(e.target as Node)
        ) {
          setClassMenuOpen(false);
        }
      };
      document.addEventListener('mousedown', handleOutsideClick);
      return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, []);

    // Create New Student Box Modal State
    const [createModalOpen, setCreateModalOpen] = useState(false);

    useEffect(() => {
      if (createModalOpen) {
        onSubScreenChange?.('mentor-attendance-create');
      } else if (openedBoxId !== null) {
        onSubScreenChange?.('mentor-attendance-form');
      } else {
        onSubScreenChange?.(null);
      }
    }, [createModalOpen, onSubScreenChange, openedBoxId]);
    const [newTitle, setNewTitle] = useState('');
    const [newPurpose, setNewPurpose] = useState('');
    const [newUrl, setNewUrl] = useState('');

    // Inside-Form Top Bar Controls State
    const [linkEditorOpen, setLinkEditorOpen] = useState(false);
    const [linkDraft, setLinkDraft] = useState('');

    // Built-in Example Google Form Answers & Submissions State
    const [formAnswers, setFormAnswers] = useState<Record<string, string>>({});
    const [formSubmitted, setFormSubmitted] = useState(false);
    const [exampleSubmissions, setExampleSubmissions] = useState<
      ExampleFormSubmission[]
    >(loadExampleFormSubmissions);

    // Post-Submit Popup -> Close or Screen Back -> Google AdMob Interstitial (universal 5-minute rule)
    const { activeProvider, runtimeContext, triggerInterstitial } =
      useAdSystem();
    const [submissionPopupOpen, setSubmissionPopupOpen] = useState(false);
    const [submissionPopupDetails, setSubmissionPopupDetails] = useState<{
      formTitle: string;
      studentName: string;
      submittedAt: string;
    } | null>(null);
    const [adLoading, setAdLoading] = useState(false);
    const [adOpen, setAdOpen] = useState(false);
    const [adElapsedSec, setAdElapsedSec] = useState(0);
    const [liveAdCreative, setLiveAdCreative] =
      useState<AdCreativePayload | null>(null);
    const isMountedRef = useRef(true);
    const pendingAdAfterSubmitRef = useRef(false);
    const pendingBackAfterAdRef = useRef(false);

    useEffect(() => {
      isMountedRef.current = true;
      return () => {
        isMountedRef.current = false;
        adSystem.destroySlot('mentor-attendance-next-interstitial');
      };
    }, []);

    const handleCloseAttendanceAdRef = useRef<() => void>(() => {});

    useEffect(() => {
      if (!adOpen) return;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const timer = window.setInterval(() => {
        setAdElapsedSec((prev) => {
          const next = prev + 1;
          if (next >= ADMOB_INTERSTITIAL_DURATION_SEC) {
            window.clearInterval(timer);
            window.setTimeout(() => {
              if (isMountedRef.current) {
                handleCloseAttendanceAdRef.current();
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
    }, [adOpen]);

    const exitFormToList = useCallback(() => {
      setOpenedBoxId(null);
      setSubmissionPopupOpen(false);
      setSubmissionPopupDetails(null);
      pendingAdAfterSubmitRef.current = false;
      pendingBackAfterAdRef.current = false;
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, []);

    const handleCloseAttendanceAd = useCallback(() => {
      if (adOpen) {
        adSystem.markUniversalInterstitialShown();
      }
      setAdOpen(false);
      setAdLoading(false);
      setAdElapsedSec(0);
      setLiveAdCreative(null);
      adSystem.destroySlot('mentor-attendance-next-interstitial');
      if (pendingBackAfterAdRef.current) {
        pendingBackAfterAdRef.current = false;
        exitFormToList();
      }
    }, [adOpen, exitFormToList]);

    useEffect(() => {
      handleCloseAttendanceAdRef.current = handleCloseAttendanceAd;
    }, [handleCloseAttendanceAd]);

    const triggerPostSubmitInterstitial = useCallback(
      (goBackAfterClose: boolean) => {
        if (adLoading || adOpen) return;

        // Check internet, active ad provider, and universal 5-minute app-wide cooldown
        if (
          !isOnline ||
          activeProvider === 'none' ||
          isNonGameAdSuppressed() ||
          !adSystem.canShowUniversalInterstitial()
        ) {
          if (goBackAfterClose) {
            exitFormToList();
          }
          return;
        }

        pendingBackAfterAdRef.current = goBackAfterClose;
        setAdLoading(true);

        void (async () => {
          let handledByGoogleSdk = false;
          try {
            handledByGoogleSdk = await triggerInterstitial(
              'mentor-attendance-next-interstitial',
              { format: 'interstitial' }
            );
          } catch {
            handledByGoogleSdk = false;
          }

          if (!isMountedRef.current) return;

          if (handledByGoogleSdk) {
            setAdLoading(false);
            if (pendingBackAfterAdRef.current) {
              pendingBackAfterAdRef.current = false;
              exitFormToList();
            }
            return;
          }

          let creative: AdCreativePayload | null = null;
          try {
            creative = await adSystem.loadSlotCreative(
              'mentor-attendance-next-interstitial',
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
            adSystem.markUniversalInterstitialShown();
            setLiveAdCreative(creative);
            setAdLoading(false);
            setAdElapsedSec(0);
            setAdOpen(true);
          } else {
            setAdLoading(false);
            if (pendingBackAfterAdRef.current) {
              pendingBackAfterAdRef.current = false;
              exitFormToList();
            }
          }
        })();
      },
      [
        activeProvider,
        adLoading,
        adOpen,
        exitFormToList,
        isOnline,
        runtimeContext,
        triggerInterstitial,
      ]
    );

    const handleDismissSubmissionPopup = useCallback(
      (goBackAfterClose = false) => {
        setSubmissionPopupOpen(false);
        if (pendingAdAfterSubmitRef.current) {
          pendingAdAfterSubmitRef.current = false;
          triggerPostSubmitInterstitial(goBackAfterClose);
          return;
        }
        if (goBackAfterClose) {
          exitFormToList();
        }
      },
      [exitFormToList, triggerPostSubmitInterstitial]
    );

    useEffect(() => {
      if (!submissionPopupOpen) return;
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          handleDismissSubmissionPopup(false);
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [handleDismissSubmissionPopup, submissionPopupOpen]);

    const persistCustomBoxes = useCallback((next: ChallengeBoxItem[]) => {
      setCustomBoxes(next);
      try {
        window.localStorage.setItem(
          CUSTOM_BOXES_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Ignore quota errors
      }
    }, []);

    const persistLinkedUrls = useCallback((next: Record<string, string>) => {
      setLinkedUrls(next);
      try {
        window.localStorage.setItem(
          LINKED_URLS_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Ignore quota errors
      }
    }, []);

    const defaultBoxes: ChallengeBoxItem[] = useMemo(
      () =>
        attendanceConfig.challenges
          .filter((item) => item.enabled)
          .map((item) => ({
            id: item.id,
            title: item.title,
            description: item.description,
            formPurpose: item.formPurpose,
            targetDays: item.targetDays,
            pointsPerSubmit: item.pointsPerSubmit,
            iconId: item.iconId,
            formUrl: linkedUrls[item.id] ?? item.formUrl,
            topBarTitle: item.topBarTitle,
            topBarTheme: item.topBarTheme,
            accentColor: item.accentColor,
            cardBgColor: item.cardBgColor,
            formFrameTheme: item.formFrameTheme,
            noticeText: item.noticeText,
            showTopBarIcon: item.showTopBarIcon,
            showExternalBtn: item.showExternalBtn,
            isCustom: false,
          })),
      [attendanceConfig.challenges, linkedUrls]
    );

    const allBoxes: ChallengeBoxItem[] = useMemo(
      () => [...defaultBoxes, ...customBoxes],
      [defaultBoxes, customBoxes]
    );

    const todayKey = getTodayKey();

    const handleMarkBoxCompleteToday = useCallback(
      (box: ChallengeBoxItem) => {
        const pts =
          typeof box.pointsPerSubmit === 'number'
            ? box.pointsPerSubmit
            : attendanceConfig.pointsRule.defaultPointsPerSubmit;
        const result = recordChallengeCheckIn(box.id, pts);
        if (result.alreadyDoneToday) {
          setCheckInToast('Aaj ka check-in pehle hi count ho chuka hai!');
          return;
        }
        const bonusText =
          result.streakBonusEarned > 0
            ? ` + ${result.streakBonusEarned} streak bonus!`
            : '';
        setCheckInToast(
          `+${result.pointsEarned} pts earned${bonusText} Streak: ${result.newStreak}d`
        );
      },
      [attendanceConfig.pointsRule.defaultPointsPerSubmit]
    );

    const openedBox = openedBoxId
      ? allBoxes.find((b) => b.id === openedBoxId) || null
      : null;

    const handleOpenBox = useCallback((box: ChallengeBoxItem) => {
      setOpenedBoxId(box.id);
      setLinkDraft(isExternalWebUrl(box.formUrl) ? box.formUrl : '');
      setLinkEditorOpen(false);
      setFormAnswers({});
      setFormSubmitted(false);
      setSubmissionPopupOpen(false);
      setSubmissionPopupDetails(null);
      pendingAdAfterSubmitRef.current = false;
      pendingBackAfterAdRef.current = false;
      setAdLoading(false);
      setAdOpen(false);
      setAdElapsedSec(0);
      setLiveAdCreative(null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, []);

    const handlePasteClipboard = useCallback(
      async (setter: (value: string) => void) => {
        try {
          const text = await navigator.clipboard.readText();
          if (text) setter(text.trim());
        } catch {
          // Clipboard read unavailable; student can paste manually
        }
      },
      []
    );

    const handleCreateBox = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmedTitle = newTitle.trim();
      if (!trimmedTitle) return;

      const normalized = normalizeFormUrl(newUrl);
      const created: ChallengeBoxItem = {
        id: `student-form-${Date.now()}`,
        title: trimmedTitle,
        formPurpose:
          newPurpose.trim() || 'Personal Challenge · Google Form',
        iconId: 'target',
        formUrl: normalized,
        topBarTitle: trimmedTitle,
        topBarTheme: 'emerald',
        showTopBarIcon: true,
        showExternalBtn: true,
        isCustom: true,
        createdAt: Date.now(),
      };

      persistCustomBoxes([...customBoxes, created]);
      setNewTitle('');
      setNewPurpose('');
      setNewUrl('');
      setCreateModalOpen(false);
    };

    const handleDeleteCustomBox = (boxId: string) => {
      persistCustomBoxes(customBoxes.filter((b) => b.id !== boxId));
      if (openedBoxId === boxId) {
        setOpenedBoxId(null);
      }
    };

    const handleSaveBoxUrl = (e: React.FormEvent) => {
      e.preventDefault();
      if (!openedBox) return;
      const normalized = normalizeFormUrl(linkDraft);

      if (openedBox.isCustom) {
        persistCustomBoxes(
          customBoxes.map((b) =>
            b.id === openedBox.id ? { ...b, formUrl: normalized } : b
          )
        );
      } else {
        const next = { ...linkedUrls };
        if (normalized) {
          next[openedBox.id] = normalized;
        } else {
          delete next[openedBox.id];
        }
        persistLinkedUrls(next);
      }
      setLinkDraft(normalized);
      setLinkEditorOpen(false);
    };

    // =========================================================================
    // VIEW 2: OPENED GOOGLE FORM VIEW WITH FIXED TOP BAR + ALWAYS-ON 150px AD
    // =========================================================================
    if (openedBox) {
      const themeKey: TopBarThemeId = openedBox.isCustom
        ? 'emerald'
        : openedBox.topBarTheme || 'dark';
      const themeConfig = TOP_BAR_THEMES[themeKey] || TOP_BAR_THEMES.dark;
      const iconEntry = openedBox.isCustom
        ? ICON_REGISTRY.target
        : ICON_REGISTRY[openedBox.iconId] || ICON_REGISTRY.target;
      const ActiveFormIcon = iconEntry.Icon;
      const embedUrl = toEmbedGoogleFormUrl(openedBox.formUrl);
      const canLoadEmbed = Boolean(embedUrl && isOnline);
      const boxPoints =
        typeof openedBox.pointsPerSubmit === 'number'
          ? openedBox.pointsPerSubmit
          : attendanceConfig.pointsRule.defaultPointsPerSubmit;
      const boxDoneToday = (
        tracker.checkInsByChallenge[openedBox.id] || []
      ).includes(todayKey);
      const isLightFrame = openedBox.formFrameTheme === 'light';

      return (
        <div
          className={`fixed inset-0 z-30 h-[100dvh] w-full flex flex-col overflow-hidden ${
            isLightFrame
              ? 'bg-slate-100 text-slate-900'
              : 'bg-[#06080F] text-slate-100'
          }`}
        >
          {/* FIXED TOP NAVIGATION BAR INSIDE GOOGLE FORM VIEW */}
          <header
            style={attendanceFormHeaderStyle}
            className={`w-full shrink-0 pt-[env(safe-area-inset-top,0px)] z-40 border-b shadow-[0_6px_22px_rgba(0,0,0,0.6)] touch-none select-none [&_button]:touch-manipulation transition-colors ${themeConfig.headerClass}`}
          >
            <div className="w-full px-3 sm:px-5 h-14 sm:h-16 flex items-center justify-between gap-2">
              {/* Left: Animated Back Icon + Optional Form Icon + Form Title */}
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    if (adLoading || adOpen) return;
                    if (submissionPopupOpen || pendingAdAfterSubmitRef.current) {
                      handleDismissSubmissionPopup(true);
                      return;
                    }
                    exitFormToList();
                  }}
                  aria-label="Back to Challenges"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <ArrowLeft
                    className="w-4 h-4 stroke-[2.5] animate-back-nudge"
                    aria-hidden="true"
                  />
                </button>

                {(!openedBox.isCustom ? openedBox.showTopBarIcon !== false : true) && (
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconEntry.boxClass}`}
                  >
                    <ActiveFormIcon className="w-4 h-4" aria-hidden="true" />
                  </span>
                )}

                <span className="text-xs sm:text-sm font-extrabold text-white truncate">
                  {openedBox.isCustom
                    ? openedBox.title
                    : openedBox.topBarTitle || openedBox.title}
                </span>
              </div>

              {/* Right: Color Theme + Connect/Edit Link + External Open */}
              <div className="flex items-center gap-1.5 shrink-0">
                <TopBarColorButton
                  barKey="mentor:attendance-form"
                  barLabel="Attendance Form Top Bar"
                  previewTitle={
                    openedBox.isCustom
                      ? openedBox.title
                      : openedBox.topBarTitle || openedBox.title
                  }
                />
                <button
                  type="button"
                  onClick={() => setLinkEditorOpen((prev) => !prev)}
                  aria-label="Add or edit Google Form link"
                  title="Edit Google Form Link"
                  className={`h-9 px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                    linkEditorOpen
                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                      : 'bg-white/10 hover:bg-white/20 border-white/20 text-amber-300'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {openedBox.formUrl ? 'Edit Link' : 'Add Link'}
                  </span>
                </button>

                {openedBox.showExternalBtn !== false && embedUrl && (
                  isOnline ? (
                    <a
                      href={openedBox.formUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open Google Form in browser"
                      title="Open in Browser"
                      className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors shrink-0"
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <span
                      title="Internet required to open live Google Form in browser"
                      aria-label="Offline: external Google Form requires internet"
                      className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 text-slate-500 flex items-center justify-center shrink-0 cursor-not-allowed"
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </span>
                  )
                )}
              </div>
            </div>

            {/* LINK EDITOR DRAWER */}
            {linkEditorOpen && (
              <form
                onSubmit={handleSaveBoxUrl}
                className="w-full px-3 sm:px-5 py-3 bg-[#090D1A] border-t border-white/15 space-y-2 touch-auto"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={linkDraft}
                    onChange={(e) => setLinkDraft(e.target.value)}
                    placeholder="Paste your live Google Form link (https://docs.google.com/forms/...)"
                    aria-label="Google Form URL"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#050811] border border-white/20 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => handlePasteClipboard(setLinkDraft)}
                    className="px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-amber-300 inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Paste</span>
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
                  >
                    Save
                  </button>
                </div>
                {!openedBox.isCustom && isExternalWebUrl(openedBox.formUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = { ...linkedUrls };
                      delete next[openedBox.id];
                      persistLinkedUrls(next);
                      setLinkDraft('');
                      setLinkEditorOpen(false);
                    }}
                    className="text-[11px] font-bold text-amber-300 hover:underline cursor-pointer"
                  >
                    Reset to built-in example form
                  </button>
                )}
              </form>
            )}

          </header>

          {/* SCROLLABLE GOOGLE FORM VIEWPORT (BETWEEN FIXED TOP BAR & FIXED 150px BOTTOM AD) */}
          <main className="w-full flex-1 min-h-0 overflow-y-auto flex flex-col">
            {/* Compact Challenge Notice & Daily Check-In Points Bar */}
            <div className="w-full px-3 sm:px-5 py-2.5 bg-[#0A1020] border-b border-white/10 flex items-center justify-between gap-2.5 flex-wrap shrink-0">
              <div className="min-w-0 flex-1 space-y-0.5">
                {openedBox.noticeText ? (
                  <p className="text-[11px] sm:text-xs text-slate-200 leading-snug">
                    {openedBox.noticeText}
                  </p>
                ) : (
                  <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                    {openedBox.description || openedBox.formPurpose}
                  </p>
                )}
                {checkInToast && (
                  <p className="text-[11px] font-extrabold text-emerald-300">
                    {checkInToast}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={boxDoneToday}
                onClick={() => handleMarkBoxCompleteToday(openedBox)}
                className={`h-8 px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                  boxDoneToday
                    ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 cursor-default'
                    : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {boxDoneToday
                    ? 'Done Today'
                    : `Mark Complete (+${boxPoints} pts)`}
                </span>
              </button>
            </div>

            {embedUrl && !isOnline && (
              <div className="mx-3 sm:mx-5 mt-3 rounded-xl bg-amber-500/15 border border-amber-400/40 px-3.5 py-2 text-xs text-amber-200 shrink-0">
                Internet required for live Google Form — Offline check-in form is active below and saves on your device.
              </div>
            )}
            {canLoadEmbed ? (
              <iframe
                key={embedUrl}
                src={embedUrl}
                title={openedBox.topBarTitle || openedBox.title}
                sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full flex-1 min-h-[420px] border-0 bg-white block"
                loading="eager"
              />
            ) : (
              (() => {
                const schema: ExampleGoogleFormSchema | null =
                  EXAMPLE_FORMS_BY_ID[openedBox.id] ||
                  (openedBox.isCustom
                    ? {
                        id: openedBox.id,
                        accentBarClass: 'bg-emerald-500',
                        title: openedBox.title,
                        description:
                          openedBox.formPurpose ||
                          'Custom Challenge Check-In Form',
                        exampleShareUrl: `bhartea://forms/${openedBox.id}`,
                        fields: [
                          {
                            id: 'studentName',
                            label: 'Student Name',
                            required: true,
                            type: 'short',
                            placeholder: 'Your full name',
                          },
                          {
                            id: 'status',
                            label: 'Today’s Challenge Status',
                            required: true,
                            type: 'radio',
                            options: [
                              'Completed Target Today',
                              'In Progress (50% Done)',
                              'Started Today',
                            ],
                          },
                          {
                            id: 'notes',
                            label: 'Summary / Progress Note',
                            type: 'paragraph',
                            placeholder: 'Write your short update...',
                          },
                        ],
                      }
                    : null);

                if (!schema) return null;

                const boxSubmissions = exampleSubmissions.filter(
                  (s) => s.formId === schema.id
                );

                return (
                  <div className="w-full max-w-2xl mx-auto px-3 sm:px-5 py-5 space-y-3.5 pb-14">
                    {/* Google-Form Header Card */}
                    <div className="rounded-2xl bg-[#0D1426] border border-white/12 overflow-hidden shadow-lg">
                      <div className={`h-2.5 w-full ${schema.accentBarClass}`} />
                      <div className="p-4 sm:p-6 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                            {track} Track · Example Form
                          </span>
                          <span className="text-[10px] font-mono-tabular text-slate-400">
                            {openedBox.formUrl || schema.exampleShareUrl}
                          </span>
                        </div>
                        <h1 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
                          {schema.title}
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {schema.description}
                        </p>
                        <div className="pt-2 border-t border-white/10 text-[11px] text-rose-400 font-semibold">
                          * Indicates required question
                        </div>
                      </div>
                    </div>

                    {formSubmitted ? (
                      <div className="rounded-2xl bg-[#0D1426] border border-emerald-400/40 p-5 sm:p-6 space-y-3 shadow-lg">
                        <div className="flex items-center gap-2.5 text-emerald-300">
                          <CheckCircle2
                            className="w-6 h-6 shrink-0"
                            aria-hidden="true"
                          />
                          <h2 className="text-base sm:text-lg font-extrabold text-white">
                            Your response has been recorded
                          </h2>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-300">
                          Saved for {track} track on your device.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setFormAnswers({});
                            setFormSubmitted(false);
                            setSubmissionPopupOpen(false);
                            setSubmissionPopupDetails(null);
                            pendingAdAfterSubmitRef.current = false;
                            pendingBackAfterAdRef.current = false;
                          }}
                          className="text-xs sm:text-sm font-bold text-amber-300 hover:underline cursor-pointer"
                        >
                          Submit another response
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (adLoading || adOpen || submissionPopupOpen) return;

                          const submittedAt = new Date().toLocaleString([], {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          });

                          const next = saveExampleFormSubmission({
                            id: `resp-${Date.now()}`,
                            formId: schema.id,
                            track,
                            answers: formAnswers,
                            submittedAt,
                          });
                          setExampleSubmissions(next);
                          const ptsAward =
                            typeof openedBox.pointsPerSubmit === 'number'
                              ? openedBox.pointsPerSubmit
                              : attendanceConfig.pointsRule.defaultPointsPerSubmit;
                          const checkRes = recordChallengeCheckIn(
                            openedBox.id,
                            ptsAward
                          );
                          if (!checkRes.alreadyDoneToday) {
                            const bonusText =
                              checkRes.streakBonusEarned > 0
                                ? ` + ${checkRes.streakBonusEarned} bonus`
                                : '';
                            setCheckInToast(
                              `+${checkRes.pointsEarned} pts${bonusText} · Streak ${checkRes.newStreak}d`
                            );
                          }
                          setFormSubmitted(true);
                          pendingAdAfterSubmitRef.current = true;
                          pendingBackAfterAdRef.current = false;
                          setSubmissionPopupDetails({
                            formTitle: schema.title,
                            studentName:
                              formAnswers.studentName?.trim() || 'Student',
                            submittedAt,
                          });
                          setSubmissionPopupOpen(true);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="space-y-3.5"
                      >
                        {schema.fields.map((field) => (
                          <div
                            key={field.id}
                            className="rounded-2xl bg-[#0D1426] border border-white/12 p-4 sm:p-5 space-y-3 shadow-md"
                          >
                            <label className="block text-sm font-bold text-white leading-snug">
                              <span>{field.label}</span>
                              {field.required && (
                                <span className="text-rose-400 ml-1">*</span>
                              )}
                            </label>

                            {field.type === 'short' && (
                              <input
                                type="text"
                                required={field.required}
                                value={formAnswers[field.id] || ''}
                                onChange={(e) =>
                                  setFormAnswers((prev) => ({
                                    ...prev,
                                    [field.id]: e.target.value,
                                  }))
                                }
                                placeholder={field.placeholder || 'Your answer'}
                                className="w-full px-3 py-2 rounded-lg bg-[#060913] border-b-2 border-white/20 focus:border-amber-400 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none transition-colors"
                              />
                            )}

                            {field.type === 'paragraph' && (
                              <textarea
                                rows={2}
                                required={field.required}
                                value={formAnswers[field.id] || ''}
                                onChange={(e) =>
                                  setFormAnswers((prev) => ({
                                    ...prev,
                                    [field.id]: e.target.value,
                                  }))
                                }
                                placeholder={field.placeholder || 'Your answer'}
                                className="w-full px-3 py-2 rounded-lg bg-[#060913] border-b-2 border-white/20 focus:border-amber-400 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none resize-none transition-colors"
                              />
                            )}

                            {field.type === 'radio' && field.options && (
                              <div className="space-y-2">
                                {field.options.map((opt) => {
                                  const checked = formAnswers[field.id] === opt;
                                  return (
                                    <label
                                      key={opt}
                                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border cursor-pointer transition-all ${
                                        checked
                                          ? 'bg-emerald-500/15 border-emerald-400/60 text-white'
                                          : 'bg-[#070B15] border-white/10 text-slate-300 hover:border-white/25'
                                      }`}
                                    >
                                      <input
                                        type="radio"
                                        name={`field-${field.id}`}
                                        value={opt}
                                        required={field.required}
                                        checked={checked}
                                        onChange={() =>
                                          setFormAnswers((prev) => ({
                                            ...prev,
                                            [field.id]: opt,
                                          }))
                                        }
                                        className="accent-emerald-400 w-4 h-4 shrink-0"
                                      />
                                      <span className="text-xs sm:text-sm font-medium">
                                        {opt}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ))}

                        <div className="flex items-center justify-between gap-3 pt-1">
                          <button
                            type="submit"
                            disabled={adLoading}
                            className="px-6 py-2.5 rounded-xl font-extrabold text-sm cursor-pointer disabled:cursor-wait disabled:opacity-70 transition-colors bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-[0_6px_18px_rgba(16,185,129,0.25)]"
                          >
                            {adLoading ? 'Loading...' : 'Submit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFormAnswers({});
                            }}
                            className="px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white cursor-pointer"
                          >
                            Clear form
                          </button>
                        </div>
                      </form>
                    )}

                    {boxSubmissions.length > 0 && (
                      <div className="pt-3 space-y-2">
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                          Previous Responses ({boxSubmissions.length})
                        </div>
                        {boxSubmissions.map((sub) => (
                          <div
                            key={sub.id}
                            className="rounded-xl bg-[#0D1426] border border-white/10 px-4 py-3 space-y-1 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-white">
                                {sub.answers.studentName || 'Student'} ·{' '}
                                <span className="text-amber-300">
                                  {sub.track}
                                </span>
                              </span>
                              <span className="text-emerald-300 font-semibold">
                                {sub.submittedAt}
                              </span>
                            </div>
                            <div className="text-slate-300">
                              {Object.entries(sub.answers)
                                .filter(([k, v]) => k !== 'studentName' && v)
                                .map(([, v]) => v)
                                .join(' · ')}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </main>

          {/* ALWAYS-ON FIXED 150px BOTTOM NATIVE BANNER AD INSIDE EVERY GOOGLE FORM */}
          <SmartNativeAdBar placementId="attendance-google-form-bottom" />

          {/* POST-SUBMIT POPUP MESSAGE (Close button or Screen Back triggers Full-Screen Ad under 5-min Universal rule) */}
          {submissionPopupOpen && submissionPopupDetails && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Attendance Submitted Confirmation"
              onClick={() => handleDismissSubmissionPopup(false)}
              className="fixed inset-0 z-[105] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-3xl bg-[#0D1426] border border-emerald-400/45 shadow-[0_24px_64px_rgba(0,0,0,0.75)] p-6 text-center space-y-4"
              >
                <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300">
                  <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg sm:text-xl font-extrabold text-white">
                    Attendance Submitted!
                  </h2>
                  <p className="text-xs sm:text-sm text-emerald-300 font-semibold">
                    आपका फॉर्म सफलतापूर्वक सबमिट हो गया है।
                  </p>
                  <p className="text-xs text-slate-300 pt-1">
                    {submissionPopupDetails.studentName} · {track} Track
                  </p>
                  <p className="text-[11px] font-mono-tabular text-slate-400">
                    {submissionPopupDetails.formTitle} · {submissionPopupDetails.submittedAt}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDismissSubmissionPopup(false)}
                  className="w-full h-11 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_8px_20px_rgba(16,185,129,0.3)] transition-transform active:scale-[0.98]"
                >
                  <X className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                  <span>Close</span>
                </button>
              </div>
            </div>
          )}

          {/* 100% REALISTIC GOOGLE ADMOB FULL-SCREEN INTERSTITIAL (30s countdown; Close unlocks at 5s) */}
          <AdMobInterstitialModal
            open={adOpen}
            creative={liveAdCreative}
            elapsedSec={adElapsedSec}
            slotId="mentor-attendance-next-interstitial"
            onClose={handleCloseAttendanceAd}
          />
        </div>
      );
    }

    // =========================================================================
    // VIEW 1: CHALLENGE LIST (1030) — ONE ICON + CHALLENGE TITLE PER LINE
    // =========================================================================
    return (
      <div className="min-h-screen w-full bg-[#06080F] text-slate-100 pb-16">
        {/* FIXED TOP NAVIGATION BAR */}
        <header
          style={attendanceListHeaderStyle}
          className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full z-40 bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-b border-emerald-400/25 shadow-[0_6px_22px_rgba(0,0,0,0.6)] touch-none select-none [&_button]:touch-manipulation"
        >
          <div className="w-full px-3 sm:px-5 h-14 sm:h-16 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <ArrowLeft
                  className="w-4 h-4 stroke-[2.5] animate-back-nudge"
                  aria-hidden="true"
                />
              </button>

              <div className="min-w-0 flex items-center gap-2">
                <span className="text-sm sm:text-base font-extrabold text-white tracking-wide truncate uppercase">
                  ATTENDANCE
                </span>
                <div className="relative shrink-0" ref={classDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setClassMenuOpen((prev) => !prev)}
                    aria-expanded={classMenuOpen}
                    aria-haspopup="listbox"
                    aria-label="Select Class (11th, 12th, DROPPER)"
                    className="px-2.5 py-1 rounded-md bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-[11px] font-extrabold text-amber-300 uppercase tracking-wider inline-flex items-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <span>{track}</span>
                    <ChevronDown
                      className={`w-3 h-3 transition-transform duration-150 ${
                        classMenuOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {classMenuOpen && (
                    <div
                      role="listbox"
                      aria-label="Select Class Track"
                      className="absolute left-0 mt-2 w-52 rounded-2xl bg-[#0D1326] border border-amber-400/40 shadow-[0_18px_40px_rgba(0,0,0,0.75)] p-1.5 z-50 touch-auto"
                    >
                      {ATTENDANCE_CLASS_OPTIONS.map((opt) => {
                        const OptIcon = opt.Icon;
                        const isSelected = track === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setClassMenuOpen(false);
                              if (!isSelected) {
                                onSelectTrack?.(opt.id);
                              }
                            }}
                            className={`w-full px-3 py-2 rounded-xl text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-amber-400/15 border border-amber-400/45 text-amber-200'
                                : 'text-slate-200 hover:bg-white/5 border border-transparent'
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${opt.accentClass}`}
                            >
                              <OptIcon className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold tracking-wide uppercase leading-tight">
                                {opt.label}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {opt.subtitle}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Analysis Icon + Color Theme + Admin Panel + Create Button */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setAnalysisOpen(true)}
                aria-label="Open Attendance & Challenge Analysis"
                title="Analysis & Tracker"
                className="h-9 px-2.5 sm:px-3 rounded-xl bg-cyan-400/20 hover:bg-cyan-400/35 border border-cyan-400/60 text-cyan-100 font-extrabold text-xs inline-flex items-center gap-1.5 shadow-[0_0_12px_rgba(34,211,238,0.22)] active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <BarChart3 className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                <span className="hidden sm:inline">Analysis</span>
              </button>
              <TopBarColorButton
                barKey="mentor:attendance"
                barLabel="Attendance Top Bar"
                previewTitle="ATTENDANCE"
              />
              {adminEnabled && (
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(true)}
                  aria-label="Open Attendance Admin Panel"
                  title="Attendance Admin Panel"
                  className="w-9 h-9 rounded-xl bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/55 text-amber-200 flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setCreateModalOpen(true)}
                className="h-9 px-2.5 sm:px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1 shadow-[0_0_14px_rgba(16,185,129,0.35)] active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                <span className="hidden min-[380px]:inline">Create</span>
              </button>
            </div>
          </div>
        </header>

        {/* CLEAN ATTENDANCE HOME SCREEN: CHALLENGE CARDS ONLY + BANNER + MY FORMS */}
        <main className="w-full max-w-3xl mx-auto px-3 sm:px-5 pt-[70px] sm:pt-[80px] space-y-3">
          {/* 1. CLEAN CHALLENGE LIST */}
          <section
            aria-label="Challenge Google Forms"
            className="flex flex-col gap-3"
          >
            {defaultBoxes.map((box) => {
              const iconEntry =
                ICON_REGISTRY[box.iconId] || ICON_REGISTRY.target;
              const BoxIcon = iconEntry.Icon;
              const doneToday = (
                tracker.checkInsByChallenge[box.id] || []
              ).includes(todayKey);

              return (
                <div
                  key={box.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenBox(box)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenBox(box);
                    }
                  }}
                  style={
                    box.cardBgColor
                      ? { backgroundColor: box.cardBgColor }
                      : undefined
                  }
                  className="group w-full rounded-2xl bg-[#0D1426] hover:bg-[#121C35] border border-white/10 hover:border-emerald-400/45 px-3.5 sm:px-5 py-3.5 sm:py-4 text-left transition-all active:scale-[0.99] flex items-center gap-3.5 sm:gap-4 shadow-[0_8px_22px_rgba(0,0,0,0.35)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <span
                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${iconEntry.boxClass}`}
                  >
                    <BoxIcon
                      className="w-5.5 h-5.5 sm:w-6 sm:h-6"
                      aria-hidden="true"
                    />
                  </span>

                  <div className="flex-1 min-w-0">
                    <h2 className="text-sm sm:text-base font-extrabold text-white leading-snug truncate">
                      {box.title}
                    </h2>
                  </div>

                  {doneToday && (
                    <CheckCircle2
                      className="w-5 h-5 text-emerald-400 shrink-0"
                      aria-label="Done today"
                    />
                  )}
                </div>
              );
            })}
          </section>

          {/* 2. 16:9 BANNER WITH PROPER VERTICAL SPACE ABOVE & BELOW */}
          <div className="my-8 sm:my-10">
            <BannerCarousel
              slides={
                [
                  {
                    id: 'att-banner-1',
                    kicker: `${track} · 21-Day Consistency`,
                    title: 'Stay Disciplined Every Single Day',
                    subtitle:
                      'Complete your daily attendance & study check-in to build unstoppable IIT JEE momentum.',
                    ctaLabel: 'Open Attendance Form',
                    gradientClass:
                      'bg-gradient-to-br from-[#072B1D] via-[#051B12] to-[#030F0A]',
                    borderClass: 'border-emerald-400/45',
                    rightBoxClass:
                      'bg-[#062116]/85 border border-emerald-400/30',
                    rightTop: `${track} Track`,
                    rightMid: '21-Day Streak',
                    rightBrand: 'Gurukul Bhartea',
                    rightBottom: 'Daily Check-In',
                    rightFoot: 'Zero Gaps',
                    onAction: () => handleOpenBox(defaultBoxes[0]),
                  },
                  {
                    id: 'att-banner-2',
                    kicker: 'Mock & Backlog Mastery',
                    title: 'Turn Every Weak Chapter Into Strength',
                    subtitle:
                      'Log mock test mistakes & backlog recovery milestones right after each study session.',
                    ctaLabel: 'Log Study Hours',
                    gradientClass:
                      'bg-gradient-to-br from-[#2B1707] via-[#1A0E04] to-[#0D0702]',
                    borderClass: 'border-amber-400/45',
                    rightBoxClass:
                      'bg-[#211105]/85 border border-amber-400/30',
                    rightTop: '10-Hour Challenge',
                    rightMid: 'Deep Focus',
                    rightBrand: 'Gurukul Bhartea',
                    rightBottom: 'Rank Booster',
                    rightFoot: 'Track Progress',
                    onAction: () => handleOpenBox(defaultBoxes[1]),
                  },
                  {
                    id: 'att-banner-3',
                    kicker: 'Personal Challenge Tracker',
                    title: 'Create Your Own Custom Challenge Form',
                    subtitle:
                      'Add your personal Google Form boxes below this banner for quick daily access.',
                    ctaLabel: 'Create My Form',
                    gradientClass:
                      'bg-gradient-to-br from-[#0E1E4F] via-[#091334] to-[#050919]',
                    borderClass: 'border-blue-400/45',
                    rightBoxClass:
                      'bg-[#0A173D]/90 border border-blue-400/35',
                    rightTop: 'My Custom Forms',
                    rightMid: '100% Private',
                    rightBrand: 'Gurukul Bhartea',
                    rightBottom: 'Your Phone Only',
                    rightFoot: 'Quick Access',
                    onAction: () => setCreateModalOpen(true),
                  },
                ] satisfies BannerSlideItem[]
              }
              ariaLabel="Attendance Challenge Highlights"
              autoPlayMs={4500}
              aspectClass="aspect-video"
            />
          </div>

          {/* 3. STUDENT-CREATED CUSTOM GOOGLE FORMS (ADDED AT BOTTOM BELOW BANNER) */}
          {customBoxes.length > 0 && (
            <section
              aria-label="My Custom Google Forms"
              className="mt-8 sm:mt-10 flex flex-col gap-3"
            >
              {customBoxes.map((box) => {
                const iconEntry = ICON_REGISTRY.target;
                const BoxIcon = iconEntry.Icon;

                return (
                  <div
                    key={box.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenBox(box)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenBox(box);
                      }
                    }}
                    className="group w-full rounded-2xl bg-[#0D1426] hover:bg-[#121C35] border border-white/10 hover:border-emerald-400/45 px-3.5 sm:px-5 py-3.5 sm:py-4 text-left transition-all active:scale-[0.99] flex items-center gap-3.5 sm:gap-4 shadow-[0_8px_22px_rgba(0,0,0,0.35)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <span
                      className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${iconEntry.boxClass}`}
                    >
                      <BoxIcon
                        className="w-5.5 h-5.5 sm:w-6 sm:h-6"
                        aria-hidden="true"
                      />
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm sm:text-base font-extrabold text-white leading-snug truncate">
                          {box.title}
                        </h2>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-400/15 border border-emerald-400/35 text-[9px] font-bold text-emerald-300 uppercase tracking-wider shrink-0">
                          My Form
                        </span>
                      </div>
                      <p className="text-xs text-slate-300/90 leading-snug mt-0.5 truncate">
                        {box.formPurpose}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCustomBox(box.id);
                      }}
                      aria-label={`Delete ${box.title}`}
                      title="Delete"
                      className="w-9 h-9 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/35 text-rose-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </section>
          )}
        </main>

        {/* STUDENT CREATE CUSTOM CHALLENGE GOOGLE FORM MODAL */}
        {createModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create My Google Form Box"
            className="fixed inset-x-0 top-14 sm:top-16 bottom-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setCreateModalOpen(false);
            }}
          >
            <form
              onSubmit={handleCreateBox}
              className="w-full max-w-lg max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-[#12283A] to-[#0D1E2C] border-2 border-emerald-400/75 p-4 sm:p-6 space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div>
                  <h2 className="text-base font-extrabold text-white">
                    Create Your Google Form Box
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Saved privately on your device only
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Box Title */}
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-300">
                  Challenge / Form Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., My 30-Day Physics Target Form"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#050811] border border-white/20 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              {/* Short Description */}
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-300">
                  Short Purpose (Optional)
                </label>
                <input
                  type="text"
                  value={newPurpose}
                  onChange={(e) => setNewPurpose(e.target.value)}
                  placeholder="e.g., Track daily PYQs & revision checklist"
                  className="w-full px-3 py-2 rounded-xl bg-[#050811] border border-white/20 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              {/* Google Form Link */}
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-300">
                  Google Form Link
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://docs.google.com/forms/..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#050811] border border-white/20 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    onClick={() => handlePasteClipboard(setNewUrl)}
                    className="px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-amber-300 inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Paste</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="w-full py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 text-slate-950 font-extrabold text-sm cursor-pointer transition-colors"
              >
                Create Form Box
              </button>
            </form>
          </div>
        )}
        {/* Dedicated Full-Screen Attendance Analysis Screen */}
        {analysisOpen && (
          <AttendanceAnalysisView
            track={track}
            challenges={allBoxes.map((b) => ({
              id: b.id,
              title: b.title,
              description: b.description,
              formPurpose: b.formPurpose,
              targetDays: b.targetDays || 21,
              pointsPerSubmit:
                typeof b.pointsPerSubmit === 'number'
                  ? b.pointsPerSubmit
                  : attendanceConfig.pointsRule.defaultPointsPerSubmit,
              accentColor: b.accentColor || '#34D399',
            }))}
            config={attendanceConfig}
            tracker={tracker}
            currentStreak={currentStreak}
            adminEnabled={adminEnabled}
            onOpenAdmin={() => setAdminModalOpen(true)}
            onOpenChallengeForm={(challengeId) => {
              const target = allBoxes.find((b) => b.id === challengeId);
              if (target) {
                setAnalysisOpen(false);
                handleOpenBox(target);
              }
            }}
            onBack={() => setAnalysisOpen(false)}
          />
        )}

        {/* Dedicated Full-Screen Attendance Admin Panel */}
        <AttendanceAdminModal
          isOpen={adminModalOpen}
          onClose={() => setAdminModalOpen(false)}
        />
      </div>
    );
  }
);

MentorAttendanceView.displayName = 'MentorAttendanceView';
