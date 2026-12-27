import {
  ArrowRight,
  ClipboardCheck,
  FileText,
  Landmark,
  LayoutGrid,
  ShoppingBag,
} from 'lucide-react';
import React, { memo, useEffect, useState } from 'react';
import { ActiveRoute } from '../types';
import { useSectionAdminConfig } from '../utils/sectionAdminStore';
import { useAdminFloatingEnabled } from './FloatingSectionAdminButton';

// ============================================================================
// 1. CoinBalanceBox
// ============================================================================

interface CoinBalanceBoxProps {
  coins: number;
  size?: 'topbar' | 'standard';
  highlightAward?: number | null;
  className?: string;
}

export const CoinBalanceBox: React.FC<CoinBalanceBoxProps> = memo(
  ({ coins, size = 'standard', highlightAward = null, className = '' }) => {
    const [balanceMode, setBalanceMode] = useState<'coins' | 'rupees'>(
      'coins'
    );
    const formattedRupees = `₹${(coins / 100).toFixed(2)}`;

    const sizeClasses =
      size === 'topbar'
        ? 'h-8 sm:h-[42px] min-w-[64px] sm:min-w-[90px] px-2 sm:px-2.5 rounded-xl'
        : 'h-11 min-w-[88px] sm:min-w-[98px] px-2.5 rounded-xl';

    return (
      <button
        type="button"
        onClick={() =>
          setBalanceMode((prev) => (prev === 'coins' ? 'rupees' : 'coins'))
        }
        title="Tap to convert Coins to Rupees (100 Coins = ₹1)"
        aria-label={`Balance ${balanceMode === 'coins' ? `${coins} coins` : formattedRupees}, tap to toggle`}
        className={`relative ${sizeClasses} bg-[#10131C] hover:bg-[#161B28] active:scale-95 border border-amber-400/55 flex flex-col items-center justify-center leading-tight shrink-0 cursor-pointer transition-transform duration-150 ${
          highlightAward !== null
            ? 'ring-2 ring-amber-400/70 shadow-[0_0_18px_rgba(251,191,36,0.45)]'
            : ''
        } ${className}`}
      >
        {highlightAward !== null && (
          <span
            key={highlightAward}
            className="animate-award-float absolute right-0 -top-2 px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[11px] font-extrabold font-mono-tabular shadow-lg whitespace-nowrap pointer-events-none"
          >
            +{highlightAward} Coins!
          </span>
        )}

        <span className="w-full overflow-hidden flex items-center justify-center pointer-events-none">
          <span
            key={balanceMode}
            className="animate-fade-slide-up flex flex-col items-center justify-center leading-tight"
          >
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
              {balanceMode === 'coins' ? 'COIN' : 'RUPEES'}
            </span>
            <span
              className={`text-xs sm:text-sm font-extrabold font-mono-tabular whitespace-nowrap ${
                balanceMode === 'coins' ? 'text-amber-300' : 'text-emerald-400'
              }`}
            >
              {balanceMode === 'coins' ? coins : formattedRupees}
            </span>
          </span>
        </span>
      </button>
    );
  }
);

CoinBalanceBox.displayName = 'CoinBalanceBox';

// ============================================================================
// 2. BottomNavBar
// ============================================================================

export type BottomNavTabId = 'home' | 'pyq' | 'test' | 'store' | 'abc';

interface BottomNavBarProps {
  activeTab: BottomNavTabId;
  onSelectTab: (route: ActiveRoute) => void;
  onPrefetchTab?: (tab: BottomNavTabId) => void;
}

const BOTTOM_NAV_ITEMS: {
  id: BottomNavTabId;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'home', label: 'BHARTEA', Icon: Landmark },
  { id: 'pyq', label: 'PYQ', Icon: FileText },
  { id: 'test', label: 'TEST', Icon: ClipboardCheck },
  { id: 'store', label: 'STORE', Icon: ShoppingBag },
  { id: 'abc', label: 'ABC', Icon: LayoutGrid },
];

export const BottomNavBar: React.FC<BottomNavBarProps> = memo(
  ({ activeTab, onSelectTab, onPrefetchTab }) => {
    const homeCfg = useSectionAdminConfig('home');
    const pyqCfg = useSectionAdminConfig('pyq');
    const testCfg = useSectionAdminConfig('test');
    const storeCfg = useSectionAdminConfig('store');
    const abcCfg = useSectionAdminConfig('abc');

    const customLabelMap: Record<BottomNavTabId, string> = {
      home: homeCfg.bottomTabLabel,
      pyq: pyqCfg.bottomTabLabel,
      test: testCfg.bottomTabLabel,
      store: storeCfg.bottomTabLabel,
      abc: abcCfg.bottomTabLabel,
    };

    return (
      <nav
        aria-label="Primary Bottom Navigation"
        className="fixed bottom-[var(--vv-bottom,0px)] left-[var(--vv-left,0px)] w-full origin-bottom-left [transform:scale(var(--vv-inv-scale,1))] z-40 touch-none select-none [&_button]:touch-manipulation bg-gradient-to-r from-[#170B06] via-[#2B140A] to-[#1D0D07] border-t border-amber-500/25 shadow-[0_-6px_24px_rgba(0,0,0,0.6)]"
      >
        <div className="w-full h-16 app-bottomnav-inner app-bar-safe-x px-1.5 sm:px-6 grid grid-cols-5 items-center gap-1">
          {BOTTOM_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const IconComp = item.Icon;
            const labelText = customLabelMap[item.id]?.trim() || item.label;

            return (
              <button
                key={item.id}
                type="button"
                onPointerEnter={() => onPrefetchTab?.(item.id)}
                onTouchStart={() => onPrefetchTab?.(item.id)}
                onFocus={() => onPrefetchTab?.(item.id)}
                onClick={() => onSelectTab({ view: item.id })}
                aria-current={isActive ? 'page' : undefined}
                className={`h-12 app-bottomnav-item rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isActive
                    ? 'bg-amber-500/15 border border-amber-400/45 text-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.2)]'
                    : 'text-slate-300/80 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <IconComp
                  className={`w-5 h-5 shrink-0 ${
                    isActive ? 'text-amber-400' : 'text-slate-300/85'
                  }`}
                />
                <span className="text-[10px] sm:text-xs font-bold tracking-wider leading-none truncate max-w-full px-1">
                  {labelText}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    );
  }
);

BottomNavBar.displayName = 'BottomNavBar';

// ============================================================================
// 3. FloatingScreenBadge
// ============================================================================

interface ScreenCodeEntry {
  id: string;
  name: string;
}

const SCREEN_REGISTRY: ScreenCodeEntry[] = [
  { id: 'home', name: 'Home Screen' },
  { id: 'subject', name: 'Subject Chapters List' },
  { id: 'chapter-all', name: 'Chapter ALL Tab' },
  { id: 'chapter-video-lecture', name: 'Chapter Video Lecture Tab' },
  { id: 'chapter-text-book', name: 'Chapter Text Book Tab' },
  { id: 'chapter-text-book-summary', name: 'Chapter Text Book Summary Tab' },
  { id: 'chapter-ask-revision', name: 'Chapter Ask Revision Tab' },
  { id: 'chapter-question-practice', name: 'Chapter Question Practice Tab' },
  { id: 'chapter-tool-modal', name: 'Lecture Tool / Practice Modal' },
  { id: 'bookmark', name: 'Bookmark Screen' },
  { id: 'analysis', name: 'Analysis Screen' },
  { id: 'history', name: 'History Screen' },
  { id: 'classroom-upload', name: 'Bhartea Upload Space' },
  { id: 'side-drawer', name: 'Side Navigation Drawer' },
  { id: 'pyq', name: 'PYQ Tab' },
  { id: 'test', name: 'TEST Tab' },
  { id: 'store', name: 'STORE Tab' },
  { id: 'abc', name: 'ABC Tab' },
  { id: 'coin-game', name: 'Average Coin Game' },
  { id: 'book-detail', name: 'Book Detail Screen' },
  { id: 'library', name: 'Purchased Library' },
  { id: 'read-learn', name: 'Read & Learn Page' },
  { id: 'pyq-subject', name: 'PYQ Subject Chapters List' },
  { id: 'pyq-chapter', name: 'PYQ Chapter Questions' },
  { id: 'mentor-11th', name: 'IIT JEE Mentor 11th Page' },
  { id: 'mentor-12th', name: 'IIT JEE Mentor 12th Page' },
  { id: 'mentor-dropper', name: 'IIT JEE Mentor Dropper Page' },
  { id: 'mentor-post', name: 'Mentor Motivational Posts Page' },
  { id: 'mentor-video', name: 'Mentor IIT JEE Videos Page' },
  { id: 'mentor-attendance', name: 'Mentor Attendance Challenges Page' },
  { id: 'gift-cards', name: 'Buy or Manage Gift Cards' },
  { id: 'redeem-gift-card', name: 'Redeem a Gift Card' },
  { id: 'settings', name: 'App Settings' },
  { id: 'share-app', name: 'Share App' },
  { id: 'rate-us', name: 'Rate Us' },
  { id: 'feedback', name: 'Give Us Feedback' },
  { id: 'our-apps', name: 'Our Apps' },
  { id: 'others', name: 'Others Directory' },
  { id: 'about-us', name: 'About Us' },
  { id: 'contact-us', name: 'Contact Us' },
  { id: 'privacy-policy', name: 'Privacy Policy' },
  { id: 'terms-conditions', name: 'Terms & Conditions' },
  { id: 'refunds-policy', name: 'Refunds Policy' },
  { id: 'chapter-textbook-pdf', name: 'Classroom Text Book PDF Modal' },
  { id: 'chapter-ask-revision', name: 'Ask Revision Modal' },
  { id: 'chapter-ask-practice', name: 'Question Practice Modal' },
  { id: 'chapter-tool-video', name: 'Lecture Video Modal' },
  { id: 'chapter-tool-notes', name: 'Lecture Notes / Resource Modal' },
  { id: 'test-runner', name: 'Active CBT Test / Practice Runner' },
  { id: 'test-result', name: 'Submitted Test / Practice Result' },
  { id: 'pyq-chapter-overview', name: 'PYQ Chapter Overview Tab' },
  { id: 'pyq-chapter-topic-wise', name: 'PYQ Chapter Topic Wise Tab' },
  { id: 'pyq-chapter-analysis', name: 'PYQ Chapter Analysis Tab' },
  { id: 'pyq-chapter-more', name: 'PYQ Chapter More Tab' },
  { id: 'pyq-chapter-question', name: 'PYQ Chapter Active Question Solver' },
  { id: 'pyq-chapter-filter', name: 'PYQ Chapter Filter Sheet' },
  { id: 'store-add-book', name: 'Add Custom Book Modal' },
  { id: 'store-image-cropper', name: 'Book Image Cropper Modal' },
  { id: 'book-resell-modal', name: 'Book Resell Confirmation Modal' },
  { id: 'read-learn-menu', name: 'Read & Learn Menu Overlay' },
  { id: 'read-learn-practice', name: 'Read & Learn Practice Quiz Modal' },
  { id: 'mentor-video-youtube', name: 'Mentor YouTube Videos Tab' },
  { id: 'mentor-video-paste', name: 'Mentor Video Paste Link Drawer' },
  { id: 'mentor-video-player', name: 'Mentor Video Active Player' },
  { id: 'mentor-attendance-form', name: 'Mentor Attendance Form View' },
  { id: 'mentor-attendance-create', name: 'Mentor Attendance Create Challenge Modal' },
  { id: 'mentor-post-video', name: 'Mentor Post Briefing Player' },
  { id: 'chapter-ask-revision-palette', name: 'Ask Revision Question Palette' },
  { id: 'chapter-ask-practice-palette', name: 'Ask Practice Question Palette' },
  { id: 'chapter-ask-revision-settings', name: 'Ask Revision Settings' },
  { id: 'chapter-ask-practice-settings', name: 'Ask Practice Settings' },
  { id: 'chapter-textbook-pdf-options', name: 'Classroom Text Book PDF Options' },
  { id: 'subject-physics-12', name: 'Physics 12th Chapters List' },
  { id: 'subject-physical-chemistry', name: 'Physical Chemistry Chapters List' },
  { id: 'subject-inorganic-chemistry', name: 'Inorganic Chemistry Chapters List' },
  { id: 'subject-organic-chemistry', name: 'Organic Chemistry Chapters List' },
  { id: 'subject-maths-11', name: 'Mathematics 11th Chapters List' },
  { id: 'subject-maths-12', name: 'Mathematics 12th Chapters List' },
  { id: 'pyq-subject-physics-12', name: 'PYQ Physics 12th Chapters List' },
  { id: 'pyq-subject-physical-chemistry', name: 'PYQ Physical Chemistry Chapters List' },
  { id: 'pyq-subject-inorganic-chemistry', name: 'PYQ Inorganic Chemistry Chapters List' },
  { id: 'pyq-subject-organic-chemistry', name: 'PYQ Organic Chemistry Chapters List' },
  { id: 'pyq-subject-maths-11', name: 'PYQ Mathematics 11th Chapters List' },
  { id: 'pyq-subject-maths-12', name: 'PYQ Mathematics 12th Chapters List' },
  { id: 'discipline-videos', name: 'Discipline & Consistency Videos Page' },
  { id: 'mentor-video-double-click', name: 'Mentor Double Click Videos Tab' },
  { id: 'mentor-post-double-click', name: 'Mentor Post Double Click Videos' },
  { id: 'notifications', name: 'Notifications Page' },
  { id: 'mentor-post-reader', name: 'Mentor Post Story Reader' },
  { id: 'subject-teacher-drive', name: 'Subject Teacher Drive Folder' },
  { id: 'focus-mode', name: 'Focus Mode Page' },
  { id: 'mentor-animation', name: 'Mentor Animation Videos Home' },
  { id: 'mentor-animation-player', name: 'Mentor Animation Video Player' },
];

const SCREEN_CODE_MAP: Map<string, string> = (() => {
  const map = new Map<string, string>();
  SCREEN_REGISTRY.forEach((entry, idx) => {
    if (!map.has(entry.id)) {
      map.set(entry.id, String(1001 + idx));
    }
  });
  return map;
})();

function getScreenCode(screenId: string): string {
  return SCREEN_CODE_MAP.get(screenId) ?? '9999';
}

interface FloatingScreenBadgeProps {
  activeScreenId: string;
  liftAboveBottomNav?: boolean;
}

export const FloatingScreenBadge: React.FC<FloatingScreenBadgeProps> =
  React.memo(({ activeScreenId, liftAboveBottomNav = false }) => {
    const [adminEnabled] = useAdminFloatingEnabled();
    if (!adminEnabled) return null;

    const code = getScreenCode(activeScreenId);

    return (
      <div
        aria-label={`Screen code ${code}`}
        className={`fixed right-3 z-[80] pointer-events-none select-none px-3 py-1.5 rounded-xl bg-[#140B07]/95 border border-amber-400/60 shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition-[bottom] duration-200 ${
          liftAboveBottomNav ? 'bottom-20' : 'bottom-3'
        }`}
      >
        <span className="text-sm font-extrabold font-mono-tabular text-amber-300 tracking-widest">
          {code}
        </span>
      </div>
    );
  });

FloatingScreenBadge.displayName = 'FloatingScreenBadge';

// ============================================================================
// 4. BannerCarousel
// ============================================================================

export interface BannerSlideItem {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  gradientClass: string;
  borderClass: string;
  rightBoxClass: string;
  rightTop: string;
  rightMid: string;
  rightBrand: string;
  rightBottom: string;
  rightFoot: string;
  onAction: () => void;
}

interface BannerCarouselProps {
  slides: BannerSlideItem[];
  ariaLabel: string;
  autoPlayMs?: number;
  aspectClass?: string;
  compact?: boolean;
  slim?: boolean;
  showIndicators?: boolean;
  fullBleed?: boolean;
  className?: string;
}

export const BannerCarousel: React.FC<BannerCarouselProps> = memo(
  ({
    slides,
    ariaLabel,
    autoPlayMs = 4200,
    aspectClass = 'aspect-video',
    compact = false,
    slim = false,
    showIndicators = true,
    fullBleed = false,
    className = '',
  }) => {
    const [activeSlide, setActiveSlide] = useState(0);

    useEffect(() => {
      if (slides.length <= 1) return;
      const timer = window.setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        setActiveSlide((prev) => (prev + 1) % slides.length);
      }, autoPlayMs);
      return () => window.clearInterval(timer);
    }, [slides.length, autoPlayMs]);

    const safeIndex = slides.length > 0 ? activeSlide % slides.length : 0;
    const currentSlide = slides[safeIndex] || slides[0];

    return (
      <section aria-label={ariaLabel} className={`w-full ${className}`.trim()}>
        <div
          className={`w-full ${aspectClass} relative overflow-hidden ${
            fullBleed
              ? 'rounded-none border-y border-x-0 shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
              : 'rounded-2xl sm:rounded-3xl border shadow-[0_14px_40px_rgba(0,0,0,0.55)]'
          } ${currentSlide.gradientClass} ${currentSlide.borderClass} transition-colors duration-300`}
        >
          <div
            style={{ transform: `translate3d(-${safeIndex * 100}%, 0, 0)` }}
            className="flex w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          >
            {slides.map((slide) => (
              <div
                key={slide.id}
                className={`w-full h-full shrink-0 flex items-center justify-between ${
                  slim
                    ? 'px-2.5 py-0.5 sm:px-6 sm:py-1.5 lg:px-10 lg:py-2 gap-2 sm:gap-5'
                    : compact
                      ? 'px-3 py-1.5 sm:px-6 sm:py-3 lg:px-10 lg:py-4 gap-2 sm:gap-6'
                      : 'p-4 sm:p-8 lg:p-12 gap-3 sm:gap-8'
                } ${slide.gradientClass}`}
              >
                <div
                  className={`flex-1 min-w-0 flex ${
                    slim
                      ? 'flex-row items-center justify-between gap-2 sm:gap-4 max-w-3xl'
                      : `flex-col justify-center max-w-2xl ${
                          compact
                            ? 'space-y-0.5 sm:space-y-1.5 lg:space-y-2'
                            : 'space-y-1.5 sm:space-y-3.5'
                        }`
                  }`}
                >
                  {slim ? (
                    <>
                      <div className="min-w-0 flex flex-col justify-center space-y-0 sm:space-y-0.5">
                        <div className="hidden sm:inline-block self-start font-semibold text-indigo-100/95 bg-black/35 border border-white/15 rounded-full leading-none text-[10px] px-2.5 py-0.5">
                          {slide.kicker}
                        </div>
                        <h2 className="font-bold text-white tracking-tight leading-tight text-[11px] sm:text-base lg:text-xl truncate">
                          {slide.title}
                        </h2>
                      </div>

                      <button
                        type="button"
                        onClick={slide.onAction}
                        className="rounded-full bg-[#FBBF24] hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-bold inline-flex items-center transition-[transform,background-color] duration-150 shadow-[0_4px_14px_rgba(251,191,36,0.28)] cursor-pointer whitespace-nowrap shrink-0 min-h-[20px] sm:min-h-[30px] px-2 sm:px-3.5 py-0.5 sm:py-1 text-[9px] sm:text-xs gap-1"
                      >
                        <span>{slide.ctaLabel}</span>
                        <ArrowRight className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 stroke-[2.5]" aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <>
                      <div
                        className={`inline-block self-start font-semibold text-indigo-100/95 bg-black/35 border border-white/15 rounded-full leading-none ${
                          compact
                            ? 'text-[8.5px] sm:text-[11px] px-2 sm:px-3 py-0.5 sm:py-1'
                            : 'text-[10px] sm:text-xs px-2.5 sm:px-3.5 py-0.5 sm:py-1'
                        }`}
                      >
                        {slide.kicker}
                      </div>

                      <h2
                        className={`font-bold text-white tracking-tight leading-tight ${
                          compact
                            ? 'text-[12px] sm:text-lg lg:text-2xl truncate'
                            : 'text-[clamp(1rem,3.4vw,2.5rem)] text-balance'
                        }`}
                      >
                        {slide.title}
                      </h2>

                      <p
                        className={
                          compact
                            ? 'hidden sm:block text-xs lg:text-sm text-slate-200/90 leading-snug line-clamp-1'
                            : 'text-[11px] sm:text-sm lg:text-lg text-slate-200/90 leading-snug sm:leading-relaxed line-clamp-2'
                        }
                      >
                        {slide.subtitle}
                      </p>

                      <div className={compact ? 'pt-0.5 sm:pt-1' : 'pt-1 sm:pt-2'}>
                        <button
                          type="button"
                          onClick={slide.onAction}
                          className={`rounded-full bg-[#FBBF24] hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-bold inline-flex items-center transition-[transform,background-color] duration-150 shadow-[0_6px_20px_rgba(251,191,36,0.3)] cursor-pointer whitespace-nowrap ${
                            compact
                              ? 'min-h-[22px] sm:min-h-[34px] px-2.5 sm:px-4 py-0.5 sm:py-1.5 text-[9.5px] sm:text-xs lg:text-sm gap-1 sm:gap-1.5'
                              : 'min-h-[34px] sm:min-h-[46px] px-3.5 sm:px-6 py-1.5 sm:py-2.5 text-[11px] sm:text-sm lg:text-base gap-1.5 sm:gap-2'
                          }`}
                        >
                          <span>{slide.ctaLabel}</span>
                          <ArrowRight
                            className={
                              compact
                                ? 'w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 stroke-[2.5]'
                                : 'w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]'
                            }
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </>
                  )}
                </div>

                <div
                  className={`rounded-xl sm:rounded-2xl ${slide.rightBoxClass} text-center flex flex-col items-center justify-center shrink-0 ${
                    slim
                      ? 'w-20 sm:w-40 lg:w-52 px-1.5 py-0.5 sm:px-3 sm:py-1.5 gap-0 sm:gap-0.5'
                      : compact
                        ? 'w-22 sm:w-40 lg:w-56 px-1.5 py-1 sm:px-3.5 sm:py-2.5 gap-0.5 sm:gap-1'
                        : 'w-28 sm:w-56 lg:w-72 px-2.5 py-2.5 sm:px-5 sm:py-6 gap-0.5 sm:gap-1.5'
                  }`}
                >
                  {slim ? (
                    <>
                      <span className="font-bold text-amber-300 truncate max-w-full text-[9px] sm:text-xs lg:text-sm leading-tight">
                        {slide.rightMid}
                      </span>
                      <span className="font-bold text-white truncate max-w-full text-[8px] sm:text-xs leading-tight">
                        {slide.rightBottom}
                      </span>
                    </>
                  ) : (
                    <>
                      <span
                        className={`font-semibold text-amber-400 tracking-wide truncate max-w-full ${
                          compact ? 'text-[8px] sm:text-[11px]' : 'text-[9px] sm:text-xs'
                        }`}
                      >
                        {slide.rightTop}
                      </span>
                      <span
                        className={`font-bold text-amber-300 truncate max-w-full ${
                          compact
                            ? 'text-[10px] sm:text-sm lg:text-base'
                            : 'text-[11px] sm:text-base'
                        }`}
                      >
                        {slide.rightMid}
                      </span>
                      <span
                        className={`font-semibold text-cyan-300 truncate max-w-full ${
                          compact ? 'hidden sm:block text-xs' : 'text-[10px] sm:text-sm'
                        }`}
                      >
                        {slide.rightBrand}
                      </span>
                      <span
                        className={`font-bold text-white truncate max-w-full ${
                          compact
                            ? 'text-[9px] sm:text-xs lg:text-sm'
                            : 'text-[11px] sm:text-base'
                        }`}
                      >
                        {slide.rightBottom}
                      </span>
                      <span
                        className={`text-slate-300/80 truncate max-w-full ${
                          compact
                            ? 'hidden sm:block text-[10px] sm:text-xs'
                            : 'text-[9px] sm:text-xs mt-0.5'
                        }`}
                      >
                        {slide.rightFoot}
                      </span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {showIndicators && (
          <div
            className="mt-1.5 sm:mt-2 flex items-center justify-center gap-1.5"
            role="tablist"
            aria-label={`${ariaLabel} Slides`}
          >
            {slides.map((item, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Slide ${idx + 1}: ${item.kicker}`}
                  onClick={() => setActiveSlide(idx)}
                  className="py-1 px-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm"
                >
                  <span
                    className={`relative block h-[2px] rounded-[1px] overflow-hidden transition-[width,background-color] duration-300 ease-out ${
                      isActive
                        ? 'w-6 bg-white/20'
                        : 'w-2 bg-slate-600/75 hover:bg-slate-400'
                    }`}
                  >
                    {isActive && (
                      <span
                        key={`progress-${item.id}-${safeIndex}`}
                        style={{ animationDuration: `${autoPlayMs}ms` }}
                        className="animate-banner-progress absolute inset-0 bg-amber-400"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    );
  }
);

BannerCarousel.displayName = 'BannerCarousel';
