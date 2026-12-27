import {
  ArrowLeft,
  Award,
  Bell,
  Bookmark,
  BookOpen,
  ChevronDown,
  Folder,
  Gamepad2,
  Home,
  Landmark,
  Layers,
  Library,
  Menu,
  Share2,
  SlidersHorizontal,
  Star,
  Target,
  X,
} from 'lucide-react';
import React, { memo, useEffect, useRef, useState } from 'react';
import swamiVivekanandaImg from '../assets/images/swami_vivekananda_avatar_1796831353827.jpg';
import { ExamTarget, MentorTrack } from '../types';
import { CoinBalanceBox } from './SharedChrome';
import { TopBarColorButton, useTopBarTheme } from './TopBarThemeSystem';
import { formatCompactCountdown, useFocusMode } from '../utils/focusModeStore';

interface TopBarProps {
  appName?: string;
  barKeyOverride?: string;
  barLabelOverride?: string;
  customBarTitle?: string;
  topBarVisible?: boolean;
  examTarget: ExamTarget;
  coins: number;
  streak: number;
  classroomLectureMode?: boolean;
  classroomLectureTitle?: string;
  subjectHeaderTitle?: string;
  subjectMenuOpen?: boolean;
  subjectTeacherAvatar?: string;
  subjectTeacherName?: string;
  subjectTeacherHasDrive?: boolean;
  hideSubjectActions?: boolean;
  onOpenSubjectTeacherProfile?: () => void;
  chapterHeaderTitle?: string;
  pageHeaderTitle?: string;
  mentorTrackHeader?: MentorTrack;
  isBookDetailScreen?: boolean;
  isReadLearnScreen?: boolean;
  readLearnTopBarVisible?: boolean;
  readLearnMenuOpen?: boolean;
  readLearnAudioPlaying?: boolean;
  purchasedBooksCount?: number;
  isStoreScreen?: boolean;
  isLibraryScreen?: boolean;
  hideCoinBox?: boolean;
  onBackFromClassroomLecture?: () => void;
  onBackFromChapter?: () => void;
  onBackFromPage?: () => void;
  onBackFromMentorTrack?: () => void;
  onSelectMentorTrack?: (track: MentorTrack) => void;
  onBackFromBook?: () => void;
  onBackFromLibrary?: () => void;
  onBackFromReadLearn?: () => void;
  onToggleReadLearnMenu?: () => void;
  onOpenLibrary?: () => void;
  onChangeExamTarget: (target: ExamTarget) => void;
  onGoHome: () => void;
  onBackFromSubject?: () => void;
  onOpenMenu: () => void;
  menuOpen?: boolean;
  unreadNotificationsCount?: number;
  onOpenNotifications?: () => void;
  onToggleSubjectMenu?: () => void;
  onOpenAnalysis: () => void;
  onOpenEarnCoins?: () => void;
  isHomeScreen?: boolean;
  isPyqScreen?: boolean;
  onOpenFocusMode?: () => void;
}

export const TopBar: React.FC<TopBarProps> = memo(({
  appName = 'GURUKUL BHARTEA',
  barKeyOverride,
  barLabelOverride,
  customBarTitle,
  topBarVisible = true,
  coins,
  classroomLectureMode = false,
  classroomLectureTitle,
  subjectHeaderTitle,
  subjectMenuOpen = false,
  subjectTeacherAvatar,
  subjectTeacherName,
  subjectTeacherHasDrive = false,
  hideSubjectActions = false,
  onOpenSubjectTeacherProfile,
  chapterHeaderTitle,
  pageHeaderTitle,
  mentorTrackHeader,
  isBookDetailScreen = false,
  isReadLearnScreen = false,
  readLearnTopBarVisible = true,
  readLearnMenuOpen = false,
  readLearnAudioPlaying = false,
  purchasedBooksCount = 0,
  isStoreScreen = false,
  isLibraryScreen = false,
  hideCoinBox = false,
  onBackFromClassroomLecture,
  onBackFromChapter,
  onBackFromPage,
  onBackFromMentorTrack,
  onSelectMentorTrack,
  onBackFromBook,
  onBackFromLibrary,
  onBackFromReadLearn,
  onToggleReadLearnMenu,
  onOpenLibrary,
  onGoHome,
  onBackFromSubject,
  onOpenMenu,
  menuOpen = false,
  unreadNotificationsCount = 0,
  onOpenNotifications,
  onToggleSubjectMenu,
  onOpenEarnCoins,
  isHomeScreen = false,
  isPyqScreen = false,
  onOpenFocusMode,
}) => {
  const { isActive: isFocusModeActive, remainingMs: focusRemainingMs } =
    useFocusMode();
  const [mentorMenuOpen, setMentorMenuOpen] = useState(false);
  const [libraryMenuOpen, setLibraryMenuOpen] = useState(false);
  const [selectedLibraryOption, setSelectedLibraryOption] = useState<
    string | null
  >(null);
  const mentorDropdownRef = useRef<HTMLDivElement>(null);
  const libraryDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        mentorDropdownRef.current &&
        !mentorDropdownRef.current.contains(e.target as Node)
      ) {
        setMentorMenuOpen(false);
      }
      if (
        libraryDropdownRef.current &&
        !libraryDropdownRef.current.contains(e.target as Node)
      ) {
        setLibraryMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  useEffect(() => {
    setMentorMenuOpen(false);
  }, [mentorTrackHeader]);

  useEffect(() => {
    setLibraryMenuOpen(false);
  }, [isLibraryScreen]);

  const slugify = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'default';

  const resolvedAppName = customBarTitle?.trim() || appName;
  const resolvedPageTitle = customBarTitle?.trim() || pageHeaderTitle;
  const resolvedChapterTitle = customBarTitle?.trim() || chapterHeaderTitle;
  const resolvedSubjectTitle = customBarTitle?.trim() || subjectHeaderTitle;
  const resolvedLibraryTitle = customBarTitle?.trim() || 'BHARTEA LIBRARY';
  const resolvedLectureTitle =
    customBarTitle?.trim() || classroomLectureTitle || 'LECTURE';

  const activeBarMeta = (() => {
    const fallbackMeta = (() => {
      if (classroomLectureMode) {
        return {
          key: 'topbar:classroom-lecture',
          label: 'Class Room Top Bar',
          preview: resolvedLectureTitle,
        };
      }
      if (mentorTrackHeader) {
        return {
          key: `topbar:track:${slugify(mentorTrackHeader)}`,
          label: `${mentorTrackHeader} Track Top Bar`,
          preview: mentorTrackHeader,
        };
      }
      if (resolvedChapterTitle) {
        return {
          key: 'topbar:chapter',
          label: 'Chapter Top Bar',
          preview: resolvedChapterTitle,
        };
      }
      if (resolvedPageTitle) {
        return {
          key: `topbar:page:${slugify(resolvedPageTitle)}`,
          label: `${resolvedPageTitle} Top Bar`,
          preview: resolvedPageTitle,
        };
      }
      if (isReadLearnScreen) {
        return {
          key: 'topbar:read-learn',
          label: 'Read & Learn Top Bar',
          preview: 'READ & LEARN',
        };
      }
      if (isLibraryScreen) {
        return {
          key: 'topbar:library',
          label: 'Library Top Bar',
          preview: resolvedLibraryTitle,
        };
      }
      if (isBookDetailScreen) {
        return {
          key: 'topbar:book-detail',
          label: 'Book Detail Top Bar',
          preview: 'BOOK DETAIL',
        };
      }
      if (resolvedSubjectTitle) {
        return {
          key: `topbar:subject:${slugify(resolvedSubjectTitle)}`,
          label: `${resolvedSubjectTitle} Top Bar`,
          preview: resolvedSubjectTitle,
        };
      }
      if (isStoreScreen) {
        return {
          key: 'topbar:store',
          label: 'Store Top Bar',
          preview: resolvedAppName,
        };
      }
      return {
        key: 'topbar:home',
        label: 'Home Top Bar',
        preview: resolvedAppName,
      };
    })();

    return {
      key: barKeyOverride || fallbackMeta.key,
      label: barLabelOverride || fallbackMeta.label,
      preview: customBarTitle?.trim() || fallbackMeta.preview,
    };
  })();

  const { headerStyle: topBarThemeStyle } = useTopBarTheme(activeBarMeta.key);

  if (!topBarVisible) {
    return null;
  }

  if (classroomLectureMode) {
    return (
      <>
        <header
          style={topBarThemeStyle}
          className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full origin-top-left [transform:scale(var(--vv-inv-scale,1))] z-40 touch-none select-none [&_button]:touch-manipulation bg-gradient-to-r from-[#161E3D] via-[#1F2A56] to-[#161E3D] border-b border-indigo-400/40 shadow-[0_4px_20px_rgba(0,0,0,0.45)]"
        >
          <div className="w-full px-2.5 sm:px-5 lg:px-6 app-topbar-inner app-bar-safe-x h-14 sm:h-16 relative flex items-center justify-center">
            <button
              type="button"
              onClick={onBackFromClassroomLecture}
              aria-label="Back To Class Room"
              className="absolute left-2.5 sm:left-5 lg:left-6 min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]" aria-hidden="true" />
            </button>

            <span className="text-sm sm:text-base font-bold tracking-[0.14em] text-amber-400 uppercase truncate px-14 text-center">
              {resolvedLectureTitle}
            </span>

            <div className="absolute right-2.5 sm:right-5 lg:right-6 flex items-center gap-1.5">
              <TopBarColorButton
                barKey={activeBarMeta.key}
                barLabel={activeBarMeta.label}
                previewTitle={activeBarMeta.preview}
              />
              <button
                type="button"
                onClick={onBackFromClassroomLecture}
                title="Close"
                aria-label="Close Class Room Side Bar"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/15 hover:bg-rose-500/30 border border-indigo-200/45 hover:border-rose-400/70 text-white hover:text-rose-200 flex items-center justify-center transition-colors cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              >
                <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>
        <div className="app-topbar-inner app-bar-safe-x h-14 sm:h-16 w-full shrink-0" aria-hidden="true" />
      </>
    );
  }

  if (mentorTrackHeader) {
    const trackOptions: {
      id: MentorTrack;
      label: string;
      subtitle: string;
      Icon: React.FC<{ className?: string }>;
      accentClass: string;
      pillClass: string;
    }[] = [
      {
        id: '11th',
        label: '11th',
        subtitle: 'Class 11th Foundation',
        Icon: BookOpen,
        accentClass: 'text-blue-300 border-blue-400/45 bg-blue-500/20',
        pillClass:
          'border-blue-400/50 bg-[#0D1633]/90 hover:bg-[#13204A] text-blue-100',
      },
      {
        id: '12th',
        label: '12th',
        subtitle: 'Class 12th Boards + JEE',
        Icon: Award,
        accentClass:
          'text-emerald-300 border-emerald-400/45 bg-emerald-500/20',
        pillClass:
          'border-emerald-400/50 bg-[#08261B]/90 hover:bg-[#0D3828] text-emerald-100',
      },
      {
        id: 'DROPPER',
        label: 'DROPPER',
        subtitle: 'Rank Booster Track',
        Icon: Target,
        accentClass: 'text-amber-300 border-amber-400/45 bg-amber-500/20',
        pillClass:
          'border-amber-400/50 bg-[#261408]/90 hover:bg-[#361C0B] text-amber-100',
      },
    ];

    const currentMeta =
      trackOptions.find((t) => t.id === mentorTrackHeader) || trackOptions[0];
    const TrackIcon = currentMeta.Icon;

    return (
      <>
        <header
          style={topBarThemeStyle}
          className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full origin-top-left [transform:scale(var(--vv-inv-scale,1))] z-40 touch-none select-none [&_button]:touch-manipulation bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-b border-amber-500/25 shadow-[0_6px_22px_rgba(0,0,0,0.6)]"
        >
          <div className="w-full px-14 sm:px-16 app-topbar-inner app-bar-safe-x h-14 sm:h-16 relative flex items-center justify-center">
            <button
              type="button"
              onClick={onBackFromMentorTrack || onGoHome}
              aria-label="Back"
              className="absolute left-2.5 sm:left-5 lg:left-6 min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <ArrowLeft
                className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]"
                aria-hidden="true"
              />
            </button>

            <div className="relative" ref={mentorDropdownRef}>
              <button
                type="button"
                onClick={() => setMentorMenuOpen((prev) => !prev)}
                aria-expanded={mentorMenuOpen}
                aria-haspopup="listbox"
                aria-label="Switch Class Track (11th, 12th, DROPPER)"
                className={`min-h-[38px] sm:min-h-[42px] px-3 sm:px-4 py-1.5 rounded-full border font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 transition-[transform,background-color,border-color] duration-150 cursor-pointer shadow-[0_4px_16px_rgba(0,0,0,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${currentMeta.pillClass}`}
              >
                <span
                  className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${currentMeta.accentClass}`}
                >
                  <TrackIcon className="w-3.5 h-3.5 stroke-[2.3]" aria-hidden="true" />
                </span>
                <span className="tracking-[0.08em] uppercase text-amber-200">
                  {currentMeta.label}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-amber-300 transition-transform duration-200 shrink-0 ${
                    mentorMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {mentorMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Select Class Track"
                  className="absolute left-1/2 -translate-x-1/2 mt-2 w-56 rounded-2xl bg-[#0D1326] border border-amber-400/40 shadow-[0_18px_40px_rgba(0,0,0,0.7)] p-1.5 z-50"
                >
                  {trackOptions.map((opt) => {
                    const OptIcon = opt.Icon;
                    const isSelected = mentorTrackHeader === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setMentorMenuOpen(false);
                          if (!isSelected) {
                            onSelectMentorTrack?.(opt.id);
                          }
                        }}
                        className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-400/15 border border-amber-400/45 text-amber-200'
                            : 'text-slate-200 hover:bg-white/5 border border-transparent'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${opt.accentClass}`}
                        >
                          <OptIcon className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-extrabold tracking-wide uppercase leading-tight">
                            {opt.label}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {opt.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="absolute right-2 sm:right-5 lg:right-6 flex items-center gap-1">
              <TopBarColorButton
                barKey={activeBarMeta.key}
                barLabel={activeBarMeta.label}
                previewTitle={activeBarMeta.preview}
              />
              <button
                type="button"
                onClick={onGoHome}
                aria-label="Go To Home Page"
                className="min-w-[38px] min-h-[38px] rounded-xl hover:bg-white/10 text-amber-300 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Home
                  className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </header>
        <div className="app-topbar-inner app-bar-safe-x h-14 sm:h-16 w-full shrink-0" aria-hidden="true" />
      </>
    );
  }

  if (chapterHeaderTitle) {
    return (
      <>
        <header
          style={topBarThemeStyle}
          className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full origin-top-left [transform:scale(var(--vv-inv-scale,1))] z-40 touch-none select-none [&_button]:touch-manipulation bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-b border-amber-500/25 shadow-[0_6px_22px_rgba(0,0,0,0.6)]"
        >
          <div className="w-full pl-14 pr-24 sm:pl-16 sm:pr-28 app-topbar-inner app-bar-safe-x h-14 sm:h-16 relative flex items-center justify-center">
            <button
              type="button"
              onClick={onBackFromChapter}
              aria-label="Back To Chapters"
              className="absolute left-2.5 sm:left-5 lg:left-6 min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]" aria-hidden="true" />
            </button>

            <h1 className="text-sm sm:text-base font-bold tracking-[0.06em] text-amber-400 truncate text-center">
              {resolvedChapterTitle}
            </h1>

            <div className="absolute right-2 sm:right-5 lg:right-6 flex items-center gap-1">
              <TopBarColorButton
                barKey={activeBarMeta.key}
                barLabel={activeBarMeta.label}
                previewTitle={activeBarMeta.preview}
              />
              <button
                type="button"
                onClick={onGoHome}
                aria-label="Go To Home Page"
                className="min-w-[38px] min-h-[38px] rounded-xl hover:bg-white/10 text-amber-300 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Home className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>
        <div className="app-topbar-inner app-bar-safe-x h-14 sm:h-16 w-full shrink-0" aria-hidden="true" />
      </>
    );
  }

  if (pageHeaderTitle) {
    return (
      <>
        <header
          style={topBarThemeStyle}
          className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full origin-top-left [transform:scale(var(--vv-inv-scale,1))] z-40 touch-none select-none [&_button]:touch-manipulation bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-b border-amber-500/25 shadow-[0_6px_22px_rgba(0,0,0,0.6)]"
        >
          <div className="w-full pl-14 pr-24 sm:pl-16 sm:pr-28 app-topbar-inner app-bar-safe-x h-14 sm:h-16 relative flex items-center justify-center">
            <button
              type="button"
              onClick={onBackFromPage || onGoHome}
              aria-label={`Back from ${pageHeaderTitle}`}
              className="absolute left-2.5 sm:left-5 lg:left-6 min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]" aria-hidden="true" />
            </button>

            <h1 className="text-sm sm:text-base font-bold tracking-[0.06em] text-amber-400 truncate text-center">
              {resolvedPageTitle}
            </h1>

            <div className="absolute right-2 sm:right-5 lg:right-6 flex items-center gap-1">
              <TopBarColorButton
                barKey={activeBarMeta.key}
                barLabel={activeBarMeta.label}
                previewTitle={activeBarMeta.preview}
              />
              <button
                type="button"
                onClick={onGoHome}
                aria-label="Go To Home Page"
                className="min-w-[38px] min-h-[38px] rounded-xl hover:bg-white/10 text-amber-300 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Home className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>
        <div className="app-topbar-inner app-bar-safe-x h-14 sm:h-16 w-full shrink-0" aria-hidden="true" />
      </>
    );
  }

  if (isReadLearnScreen) {
    return (
      <div className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full origin-top-left [transform:scale(var(--vv-inv-scale,1))] z-40 pointer-events-none touch-none select-none [&_button]:touch-manipulation">
        <header
          style={topBarThemeStyle}
          className={`w-full bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-b border-amber-500/25 shadow-[0_6px_22px_rgba(0,0,0,0.6)] transition-[transform,opacity] duration-300 ease-out will-change-transform ${
            readLearnTopBarVisible
              ? 'translate-y-0 opacity-100 pointer-events-auto'
              : '-translate-y-full opacity-0 pointer-events-none'
          }`}
        >
          <div className="w-full px-2.5 sm:px-5 lg:px-6 app-topbar-inner app-bar-safe-x h-14 sm:h-16 relative flex items-center justify-between gap-2">
            {/* Left Side: Back Icon + Home Icon */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onBackFromReadLearn}
                aria-label="Back To Bhartea Library"
                className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onGoHome}
                aria-label="Go To Home Page"
                className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 text-amber-300 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Home className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" aria-hidden="true" />
              </button>
            </div>

            {/* Center: Interactive Options Icon (Opens Audio, Background Audio, PDF, Practice) */}
            <button
              type="button"
              onClick={onToggleReadLearnMenu}
              aria-expanded={readLearnMenuOpen}
              aria-label="Open Book Audio, Background Audio, PDF and Practice Options"
              className={`absolute left-1/2 -translate-x-1/2 min-w-[44px] h-10 px-3 rounded-xl border flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                readLearnMenuOpen
                  ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.5)]'
                  : 'bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border-amber-400/50'
              }`}
            >
              <SlidersHorizontal className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
              {readLearnAudioPlaying && (
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"
                />
              )}
            </button>

            {/* Right Corner: Color Theme Button + Circular Swami Vivekananda Profile Photo */}
            <div className="flex items-center gap-1.5 shrink-0">
              <TopBarColorButton
                barKey={activeBarMeta.key}
                barLabel={activeBarMeta.label}
                previewTitle={activeBarMeta.preview}
              />
              <button
                type="button"
                onClick={(e) => e.preventDefault()}
                aria-label="Swami Vivekananda"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full ring-2 ring-amber-400/85 shadow-[0_0_12px_rgba(251,191,36,0.4)] overflow-hidden bg-[#1A0D06] shrink-0 cursor-default focus:outline-none"
              >
                <img
                  src={swamiVivekanandaImg}
                  alt="Swami Vivekananda"
                  width={40}
                  height={40}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.08]"
                />
              </button>
            </div>
          </div>
        </header>
      </div>
    );
  }

  if (isLibraryScreen) {
    return (
      <header
        style={topBarThemeStyle}
        className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full origin-top-left [transform:scale(var(--vv-inv-scale,1))] z-40 touch-none select-none [&_button]:touch-manipulation bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-b border-amber-500/25 shadow-[0_6px_22px_rgba(0,0,0,0.6)]"
      >
        <div className="w-full px-16 sm:px-20 app-topbar-inner app-bar-safe-x h-14 sm:h-16 relative flex items-center justify-center">
          <button
            type="button"
            onClick={onBackFromLibrary}
            aria-label="Back From Library"
            className="absolute left-2.5 sm:left-5 lg:left-6 min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]" aria-hidden="true" />
          </button>

          <div className="inline-flex items-center gap-2 text-sm sm:text-base font-bold tracking-wide text-amber-300 whitespace-nowrap">
            <Library className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{resolvedLibraryTitle}</span>
            <span className="font-mono-tabular text-amber-200">
              ({purchasedBooksCount})
            </span>
          </div>

          {/* Right Corner: Color Theme + Labeled Dropdown Trigger */}
          <div
            ref={libraryDropdownRef}
            className="absolute right-2.5 sm:right-5 lg:right-6 flex items-center gap-1.5"
          >
            <TopBarColorButton
              barKey={activeBarMeta.key}
              barLabel={activeBarMeta.label}
              previewTitle={activeBarMeta.preview}
            />
            <button
              type="button"
              onClick={() => setLibraryMenuOpen((prev) => !prev)}
              aria-label="Library options menu"
              aria-haspopup="menu"
              aria-expanded={libraryMenuOpen}
              className="group flex flex-col items-center justify-center gap-1 px-1 py-0.5 rounded-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <span
                className={`relative overflow-hidden w-7 h-7 sm:w-8 sm:h-8 rounded-lg border flex items-center justify-center transition-[transform,filter] duration-200 active:scale-90 ${
                  libraryMenuOpen
                    ? 'bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 border-amber-100 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.65)]'
                    : 'bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 group-hover:brightness-110 border-cyan-200/90 text-slate-950 shadow-[0_0_14px_rgba(34,211,238,0.5)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-lg border-2 border-white/85 bg-[radial-gradient(circle,rgba(255,255,255,0.45)_0%,rgba(255,255,255,0.12)_55%,transparent_75%)] animate-box-radiate"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-lg border border-white/65 animate-box-radiate-delay"
                />
                <ChevronDown
                  className={`relative z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.6] transition-transform duration-200 ${
                    libraryMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </span>
              <span
                className={`text-[8.5px] sm:text-[9.5px] font-extrabold tracking-wider uppercase leading-none whitespace-nowrap ${
                  libraryMenuOpen ? 'text-amber-200' : 'text-cyan-200'
                }`}
              >
                MENU
              </span>
            </button>

            {libraryMenuOpen && (
              <div
                role="menu"
                aria-label="Library icon options"
                className="absolute right-0 top-12 sm:top-14 w-max max-w-[calc(100vw-1.5rem)] p-3.5 rounded-2xl bg-[#14254A] border-2 border-cyan-400/85 shadow-[0_16px_38px_rgba(0,0,0,0.85)] grid grid-cols-[repeat(3,auto)] gap-3.5 z-50"
              >
                {[
                  {
                    id: 'lib-opt-1',
                    label: 'Option 1',
                    Icon: BookOpen,
                    idleClass:
                      'bg-cyan-500/20 hover:bg-cyan-400/35 border-cyan-300/65 text-cyan-200',
                    activeClass:
                      'bg-cyan-400 border-cyan-100 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.65)]',
                  },
                  {
                    id: 'lib-opt-2',
                    label: 'Option 2',
                    Icon: Layers,
                    idleClass:
                      'bg-amber-500/20 hover:bg-amber-400/35 border-amber-300/65 text-amber-200',
                    activeClass:
                      'bg-amber-400 border-amber-100 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.65)]',
                  },
                  {
                    id: 'lib-opt-3',
                    label: 'Option 3',
                    Icon: Bookmark,
                    idleClass:
                      'bg-emerald-500/20 hover:bg-emerald-400/35 border-emerald-300/65 text-emerald-200',
                    activeClass:
                      'bg-emerald-400 border-emerald-100 text-slate-950 shadow-[0_0_12px_rgba(52,211,153,0.65)]',
                  },
                  {
                    id: 'lib-opt-4',
                    label: 'Option 4',
                    Icon: Folder,
                    idleClass:
                      'bg-violet-500/20 hover:bg-violet-400/35 border-violet-300/65 text-violet-200',
                    activeClass:
                      'bg-violet-400 border-violet-100 text-slate-950 shadow-[0_0_12px_rgba(167,139,250,0.65)]',
                  },
                  {
                    id: 'lib-opt-5',
                    label: 'Option 5',
                    Icon: Star,
                    idleClass:
                      'bg-rose-500/20 hover:bg-rose-400/35 border-rose-300/65 text-rose-200',
                    activeClass:
                      'bg-rose-400 border-rose-100 text-slate-950 shadow-[0_0_12px_rgba(251,113,133,0.65)]',
                  },
                  {
                    id: 'lib-opt-6',
                    label: 'Option 6',
                    Icon: Share2,
                    idleClass:
                      'bg-sky-500/20 hover:bg-sky-400/35 border-sky-300/65 text-sky-200',
                    activeClass:
                      'bg-sky-400 border-sky-100 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.65)]',
                  },
                ].map(({ id, label, Icon, idleClass, activeClass }) => {
                  const isSelected = selectedLibraryOption === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="menuitem"
                      aria-label={label}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedLibraryOption((prev) =>
                          prev === id ? null : id
                        );
                      }}
                      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                        isSelected ? activeClass : idleClass
                      }`}
                    >
                      <Icon
                        className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.2]"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </header>
    );
  }

  if (isBookDetailScreen) {
    return (
      <header
        style={topBarThemeStyle}
        className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full origin-top-left [transform:scale(var(--vv-inv-scale,1))] z-40 touch-none select-none [&_button]:touch-manipulation bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-b border-amber-500/25 shadow-[0_6px_22px_rgba(0,0,0,0.6)]"
      >
        <div className="w-full px-14 sm:px-16 app-topbar-inner app-bar-safe-x h-14 sm:h-16 relative flex items-center justify-center">
          <button
            type="button"
            onClick={onBackFromBook}
            aria-label="Back To Store"
            className="absolute left-2.5 sm:left-5 lg:left-6 min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenLibrary}
            aria-label={`Open Library (${purchasedBooksCount} books bought)`}
            className="px-4 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/50 text-amber-300 font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Library className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Library</span>
            <span className="font-mono-tabular text-amber-200">
              ({purchasedBooksCount})
            </span>
          </button>

          <div className="absolute right-2.5 sm:right-5 lg:right-6 flex items-center">
            <TopBarColorButton
              barKey={activeBarMeta.key}
              barLabel={activeBarMeta.label}
              previewTitle={activeBarMeta.preview}
            />
          </div>
        </div>
      </header>
    );
  }

  if (subjectHeaderTitle) {
    return (
      <>
        <header
          style={topBarThemeStyle}
          className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full origin-top-left [transform:scale(var(--vv-inv-scale,1))] z-40 touch-none select-none [&_button]:touch-manipulation bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-b border-amber-500/25 shadow-[0_6px_22px_rgba(0,0,0,0.6)]"
        >
          <div className="w-full pl-14 pr-28 sm:pl-16 sm:pr-36 app-topbar-inner app-bar-safe-x h-14 sm:h-16 relative flex items-center justify-center">
            <button
              type="button"
              onClick={onBackFromSubject || onGoHome}
              aria-label="Back To Subjects"
              className="absolute left-2.5 sm:left-5 lg:left-6 min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]" aria-hidden="true" />
            </button>

            <h1 className="text-sm sm:text-base font-bold tracking-[0.12em] text-amber-400 truncate text-center">
              {resolvedSubjectTitle}
            </h1>

            <div className="absolute right-2 sm:right-4 lg:right-6 flex items-center gap-1">
              <TopBarColorButton
                barKey={activeBarMeta.key}
                barLabel={activeBarMeta.label}
                previewTitle={activeBarMeta.preview}
              />
            {!hideSubjectActions && (
              <>
                {subjectTeacherAvatar && onOpenSubjectTeacherProfile && (
                  <button
                    type="button"
                    onClick={onOpenSubjectTeacherProfile}
                    aria-label={
                      subjectTeacherName
                        ? `Open ${subjectTeacherName} Drive Chapters & Profile`
                        : 'Open Teacher Drive Chapters & Profile'
                    }
                    title={subjectTeacherName || 'Faculty Drive Chapters'}
                    className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 group"
                  >
                    <span className="w-9 h-9 rounded-full ring-2 ring-amber-400/85 group-hover:ring-amber-300 overflow-hidden bg-[#1D0D07] shadow-[0_0_12px_rgba(251,191,36,0.3)] block transition-transform group-active:scale-95">
                      <img
                        src={subjectTeacherAvatar}
                        alt={subjectTeacherName || subjectHeaderTitle}
                        className="w-full h-full object-cover"
                      />
                    </span>
                    {subjectTeacherHasDrive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#1D0D07]"
                      />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onToggleSubjectMenu}
                  aria-label="Open Subject Side Navigation Menu"
                  aria-expanded={subjectMenuOpen}
                  aria-haspopup="dialog"
                  className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/10 text-amber-300 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <Menu className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]" aria-hidden="true" />
                </button>
              </>
            )}
            </div>
          </div>
        </header>
        <div className="app-topbar-inner app-bar-safe-x h-14 sm:h-16 w-full shrink-0" aria-hidden="true" />
      </>
    );
  }

  return (
    <>
      <header
        style={topBarThemeStyle}
        className="fixed top-[var(--vv-top,0px)] left-[var(--vv-left,0px)] w-full origin-top-left [transform:scale(var(--vv-inv-scale,1))] z-40 touch-none select-none [&_button]:touch-manipulation bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-b border-amber-500/25 shadow-[0_6px_22px_rgba(0,0,0,0.6)]"
      >
      <div className="w-full px-2 sm:px-5 lg:px-6 app-topbar-inner app-bar-safe-x h-14 sm:h-16 relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 sm:gap-2">
        {/* Left Group: Three Horizontal Lines Menu Icon (hidden on 1001 Home Screen) */}
        <div className="flex items-center justify-start gap-2 sm:gap-2.5 min-w-0">
          {!isHomeScreen && (
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open Side Navigation Menu"
              aria-expanded={menuOpen}
              aria-haspopup="dialog"
              className="w-8 h-9 sm:w-9 sm:h-10 rounded-lg hover:bg-white/10 active:scale-95 text-amber-300 flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.3]" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Center Brand: Centered GURUKUL BHARTEA on 1001 (Home), FOCUS MODE ON on 1015 (PYQ), GURUKUL BHARTEA button elsewhere */}
        {isHomeScreen ? (
          <span className="justify-self-center text-sm sm:text-base font-extrabold tracking-[0.14em] uppercase bg-gradient-to-r from-amber-200 via-amber-300 to-yellow-100 bg-clip-text text-transparent truncate select-none px-2">
            {resolvedAppName}
          </span>
        ) : isPyqScreen ? (
          <button
            type="button"
            onClick={onOpenFocusMode}
            aria-label="Open Focus Mode Page"
            title={
              isFocusModeActive
                ? `Focus Mode Active (${formatCompactCountdown(focusRemainingMs)} left) - Tap to manage`
                : 'Tap to open Focus Mode'
            }
            className={`justify-self-center min-h-[34px] sm:min-h-[42px] px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full border font-extrabold text-[10px] sm:text-xs flex items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer whitespace-nowrap min-w-0 max-w-full active:scale-95 focus-visible:outline-none focus-visible:ring-2 ${
              isFocusModeActive
                ? 'bg-gradient-to-r from-[#072B1D] via-[#0B3C2B] to-[#08242A] border-emerald-400/80 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.35)] focus-visible:ring-emerald-300'
                : 'bg-gradient-to-r from-[#0B2336] via-[#102E44] to-[#0A1E30] hover:brightness-110 border-cyan-400/70 text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.22)] focus-visible:ring-cyan-300'
            }`}
          >
            <Target
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                isFocusModeActive ? 'text-emerald-300' : 'text-cyan-300'
              }`}
              aria-hidden="true"
            />
            <span className="truncate tracking-wide uppercase">
              {isFocusModeActive
                ? `FOCUS ON · ${formatCompactCountdown(focusRemainingMs)}`
                : 'FOCUS MODE ON'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onGoHome}
            className="justify-self-center min-h-[34px] sm:min-h-[42px] px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full bg-[#241209]/90 hover:bg-[#31190D] border border-amber-500/40 text-amber-300 font-bold text-[10px] sm:text-sm flex items-center justify-center gap-1 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap min-w-0 max-w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Landmark
              className="hidden min-[400px]:block w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300/85 shrink-0"
              aria-hidden="true"
            />
            <span className="truncate tracking-wide">{resolvedAppName}</span>
          </button>
        )}

        {/* Right Group: Coin Box (hidden on 1001 Home & 1015 PYQ) + Notes/Earn + Floating Color Picker + Bell */}
        <div className="flex items-center justify-end gap-1 sm:gap-2 min-w-0">
          {!hideCoinBox && <CoinBalanceBox coins={coins} size="topbar" />}

          {/* On 1017 (Store): Show Earn Coin Button Launching 1019 Game */}
          {isStoreScreen && (
            <button
              type="button"
              onClick={onOpenEarnCoins}
              title="Tap to Play Coin Game & Earn Coins"
              aria-label="Earn Coin Game"
              className="min-h-[34px] sm:min-h-[42px] px-2 sm:px-3.5 py-1 rounded-xl bg-gradient-to-r from-[#082E1E] via-[#0D3F29] to-[#1A2B09] border border-emerald-400/80 hover:border-amber-300 hover:scale-[1.03] active:scale-95 transition-transform shadow-[0_0_16px_rgba(16,185,129,0.34)] flex items-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <Gamepad2
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300 shrink-0"
                aria-hidden="true"
              />
              <span className="text-[10px] sm:text-xs font-extrabold text-emerald-200">
                Earn
              </span>
            </button>
          )}

          {/* Floating Color Theme Picker Icon (Draggable within Top Navigation Bar) */}
          <TopBarColorButton
            barKey={activeBarMeta.key}
            barLabel={activeBarMeta.label}
            previewTitle={activeBarMeta.preview}
          />

          {/* Right Side Corner: Notification Bell Icon (Hidden on 1001 Home Screen) */}
          {!isHomeScreen && (
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={
                unreadNotificationsCount > 0
                  ? `Open Notifications (${unreadNotificationsCount} unread)`
                  : 'Open Notifications'
              }
              className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-xl hover:bg-white/10 active:scale-95 text-amber-300 hover:text-amber-200 flex items-center justify-center transition-[transform,background-color,color] duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Bell className="w-5 h-5 sm:w-5.5 sm:h-5.5 stroke-[2.2]" aria-hidden="true" />
              {unreadNotificationsCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#1D0D07] shadow-[0_0_8px_rgba(52,211,153,0.95)]"
                />
              )}
            </button>
          )}
        </div>
      </div>
    </header>
    <div className="app-topbar-inner app-bar-safe-x h-14 sm:h-16 w-full shrink-0" aria-hidden="true" />
    </>
  );
});

TopBar.displayName = 'TopBar';
