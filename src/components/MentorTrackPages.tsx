import {
  BookHeart,
  ClipboardCheck,
  Film,
  Library,
  PlayCircle,
  ShoppingBag,
} from 'lucide-react';
import React, { memo, useMemo } from 'react';
import { ActiveRoute, MentorTrack, SubjectId } from '../types';
import { BannerCarousel, BannerSlideItem } from './SharedChrome';
import { useSectionAdminConfig } from '../utils/sectionAdminStore';
import { AdFreeGiftSection } from './AdFreeGiftSection';

interface MentorTrackPageProps {
  onNavigate: (route: ActiveRoute) => void;
  onSelectSubject: (subjectId: SubjectId) => void;
}

const MentorTrackActionGrid: React.FC<{
  track: MentorTrack;
  onNavigate: (route: ActiveRoute) => void;
}> = memo(({ track, onNavigate }) => {
  const libraryFromView =
    track === '11th'
      ? 'mentor-11th'
      : track === '12th'
        ? 'mentor-12th'
        : 'mentor-dropper';

  const mentorAdmin = useSectionAdminConfig(libraryFromView);

  const hasTopRow =
    track === '11th' ||
    mentorAdmin.mentorShowLibrary ||
    mentorAdmin.mentorShowStore ||
    mentorAdmin.mentorShowPost ||
    mentorAdmin.mentorShowVideo;

  return (
      <section
        aria-label={`${track} Quick Access Icons`}
        className="w-full space-y-3 sm:space-y-4"
      >
        {/* 2x2 Grid: BHARTEA LIBRARY, STORE, POST, VIDEOS */}
        {hasTopRow && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full">
            {/* 1. BHARTEA LIBRARY */}
            {mentorAdmin.mentorShowLibrary && (
              <button
                type="button"
                onClick={() =>
                  onNavigate({ view: 'library', fromView: libraryFromView })
                }
                style={
                  mentorAdmin.mentorTileColors.library
                    ? {
                        background: mentorAdmin.mentorTileColors.library,
                        borderColor: 'rgba(255,255,255,0.28)',
                      }
                    : undefined
                }
                className="group w-full min-h-[112px] sm:min-h-[124px] p-3.5 sm:p-4 rounded-2xl border bg-gradient-to-br from-[#2A1708] to-[#170C05] hover:from-[#381E0A] border-amber-400/40 transition-all duration-150 active:scale-[0.98] flex flex-col items-center justify-center text-center gap-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.35)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-md transition-transform group-hover:scale-105 shrink-0">
                  <Library className="w-5.5 h-5.5 sm:w-6 sm:h-6 stroke-[2.2]" aria-hidden="true" />
                </span>
                <div className="min-w-0 w-full">
                  <div className="text-xs sm:text-sm font-extrabold text-white leading-tight truncate tracking-wide">
                    {mentorAdmin.mentorCustomLabels.library || 'BHARTEA LIBRARY'}
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-300/85 mt-0.5 truncate">
                    Books & Read & Learn
                  </div>
                </div>
              </button>
            )}

            {/* 2. STORE (on 1025 / 11th replaced with POST) */}
            {track === '11th' ? (
              mentorAdmin.mentorShowPost && (
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'mentor-post', track })}
                  style={
                    mentorAdmin.mentorTileColors.post
                      ? {
                          background: mentorAdmin.mentorTileColors.post,
                          borderColor: 'rgba(255,255,255,0.28)',
                        }
                      : undefined
                  }
                  className="group w-full min-h-[112px] sm:min-h-[124px] p-3.5 sm:p-4 rounded-2xl border bg-gradient-to-br from-[#281038] to-[#14071F] hover:from-[#36154D] border-fuchsia-400/55 transition-all duration-150 active:scale-[0.98] flex flex-col items-center justify-center text-center gap-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.35)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
                >
                  <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-fuchsia-300 to-purple-400 text-slate-950 flex items-center justify-center shadow-[0_6px_18px_rgba(232,121,249,0.38)] transition-transform group-hover:scale-105 shrink-0">
                    <BookHeart className="w-5.5 h-5.5 sm:w-6 sm:h-6 stroke-[2.2]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 w-full">
                    <div className="text-xs sm:text-sm font-extrabold text-fuchsia-100 leading-tight truncate tracking-wide">
                      {mentorAdmin.mentorCustomLabels.post || 'POST'}
                    </div>
                    <div className="text-[11px] sm:text-xs text-fuchsia-200/80 mt-0.5 truncate">
                      Quotes, Images &amp; Kahaniyan
                    </div>
                  </div>
                </button>
              )
            ) : (
              mentorAdmin.mentorShowStore && (
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'store' })}
                  style={
                    mentorAdmin.mentorTileColors.store
                      ? {
                          background: mentorAdmin.mentorTileColors.store,
                          borderColor: 'rgba(255,255,255,0.28)',
                        }
                      : undefined
                  }
                  className="group w-full min-h-[112px] sm:min-h-[124px] p-3.5 sm:p-4 rounded-2xl border bg-gradient-to-br from-[#0E1E4F] to-[#081130] hover:from-[#142A6E] border-blue-400/40 transition-all duration-150 active:scale-[0.98] flex flex-col items-center justify-center text-center gap-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.35)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                >
                  <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-blue-400 text-slate-950 flex items-center justify-center shadow-md transition-transform group-hover:scale-105 shrink-0">
                    <ShoppingBag className="w-5.5 h-5.5 sm:w-6 sm:h-6 stroke-[2.2]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 w-full">
                    <div className="text-xs sm:text-sm font-extrabold text-white leading-tight truncate tracking-wide">
                      {mentorAdmin.mentorCustomLabels.store || 'STORE'}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-300/85 mt-0.5 truncate">
                      Books & Study Guides
                    </div>
                  </div>
                </button>
              )
            )}

            {/* 3. POST (on 1025 / 11th replaced with ANIMATION Home Screen) */}
            {track === '11th' ? (
              <button
                type="button"
                onClick={() => onNavigate({ view: 'mentor-animation', track })}
                className="group w-full min-h-[112px] sm:min-h-[124px] p-3.5 sm:p-4 rounded-2xl border bg-gradient-to-br from-[#072235] to-[#041320] hover:from-[#0A2F4A] border-cyan-400/55 transition-all duration-150 active:scale-[0.98] flex flex-col items-center justify-center text-center gap-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.35)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-cyan-300 to-emerald-400 text-slate-950 flex items-center justify-center shadow-[0_6px_18px_rgba(34,211,238,0.38)] transition-transform group-hover:scale-105 shrink-0">
                  <Film className="w-5.5 h-5.5 sm:w-6 sm:h-6 stroke-[2.2]" aria-hidden="true" />
                </span>
                <div className="min-w-0 w-full">
                  <div className="text-xs sm:text-sm font-extrabold text-cyan-100 leading-tight truncate tracking-wide">
                    ANIMATION
                  </div>
                  <div className="text-[11px] sm:text-xs text-cyan-200/80 mt-0.5 truncate">
                    Double Click Videos &amp; Notes
                  </div>
                </div>
              </button>
            ) : (
              mentorAdmin.mentorShowPost && (
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'mentor-post', track })}
                  style={
                    mentorAdmin.mentorTileColors.post
                      ? {
                          background: mentorAdmin.mentorTileColors.post,
                          borderColor: 'rgba(255,255,255,0.28)',
                        }
                      : undefined
                  }
                  className="group w-full min-h-[112px] sm:min-h-[124px] p-3.5 sm:p-4 rounded-2xl border bg-gradient-to-br from-[#281038] to-[#14071F] hover:from-[#36154D] border-fuchsia-400/55 transition-all duration-150 active:scale-[0.98] flex flex-col items-center justify-center text-center gap-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.35)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
                >
                  <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-fuchsia-300 to-purple-400 text-slate-950 flex items-center justify-center shadow-[0_6px_18px_rgba(232,121,249,0.38)] transition-transform group-hover:scale-105 shrink-0">
                    <BookHeart className="w-5.5 h-5.5 sm:w-6 sm:h-6 stroke-[2.2]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 w-full">
                    <div className="text-xs sm:text-sm font-extrabold text-fuchsia-100 leading-tight truncate tracking-wide">
                      {mentorAdmin.mentorCustomLabels.post || 'POST'}
                    </div>
                    <div className="text-[11px] sm:text-xs text-fuchsia-200/80 mt-0.5 truncate">
                      Quotes, Images &amp; Kahaniyan
                    </div>
                  </div>
                </button>
              )
            )}

            {/* 4. VIDEOS */}
            {mentorAdmin.mentorShowVideo && (
              <button
                type="button"
                onClick={() => onNavigate({ view: 'mentor-video', track })}
                style={
                  mentorAdmin.mentorTileColors.video
                    ? {
                        background: mentorAdmin.mentorTileColors.video,
                        borderColor: 'rgba(255,255,255,0.28)',
                      }
                    : undefined
                }
                className="group w-full min-h-[112px] sm:min-h-[124px] p-3.5 sm:p-4 rounded-2xl border bg-gradient-to-br from-[#340D1B] to-[#1B070E] hover:from-[#441124] border-rose-400/40 transition-all duration-150 active:scale-[0.98] flex flex-col items-center justify-center text-center gap-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.35)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              >
                <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-md transition-transform group-hover:scale-105 shrink-0">
                  <PlayCircle className="w-5.5 h-5.5 sm:w-6 sm:h-6 stroke-[2.2]" aria-hidden="true" />
                </span>
                <div className="min-w-0 w-full">
                  <div className="text-xs sm:text-sm font-extrabold text-white leading-tight truncate tracking-wide">
                    {mentorAdmin.mentorCustomLabels.video || 'VIDEOS'}
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-300/85 mt-0.5 truncate">
                    Motivation & Study Talks
                  </div>
                </div>
              </button>
            )}
          </div>
        )}

        {/* Single Full-Width Icon On Its Own Line: ATTENDANCE */}
        {mentorAdmin.mentorShowAttendance && (
          <button
            type="button"
            onClick={() => onNavigate({ view: 'mentor-attendance', track })}
            style={
              mentorAdmin.mentorTileColors.attendance
                ? {
                    background: mentorAdmin.mentorTileColors.attendance,
                    borderColor: 'rgba(255,255,255,0.28)',
                  }
                : undefined
            }
            className="group w-full min-h-[88px] sm:min-h-[96px] px-4 sm:px-6 py-4 rounded-2xl border bg-gradient-to-r from-[#072B1D] via-[#0A3A27] to-[#051F15] hover:from-[#0A3D29] hover:to-[#07291C] border-emerald-400/45 transition-all duration-150 active:scale-[0.99] flex items-center justify-center gap-3.5 sm:gap-4 text-left shadow-[0_10px_26px_rgba(16,185,129,0.18)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <span className="w-12 h-12 rounded-xl bg-emerald-400 text-slate-950 flex items-center justify-center shadow-md transition-transform group-hover:scale-105 shrink-0">
              <ClipboardCheck className="w-6 h-6 stroke-[2.2]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-extrabold text-white tracking-wider uppercase">
                {mentorAdmin.mentorCustomLabels.attendance || 'ATTENDANCE'}
              </div>
              <p className="text-xs sm:text-sm text-emerald-200/90 mt-0.5">
                Select Topic & Fill Your Google Form
              </p>
            </div>
          </button>
        )}

        {/* Screen 1025 (mentor-11th): Big Offline-Animated Gift Box below ATTENDANCE */}
        {track === '11th' && <AdFreeGiftSection />}
      </section>
  );
});

MentorTrackActionGrid.displayName = 'MentorTrackActionGrid';

export const Mentor11thView: React.FC<MentorTrackPageProps> = memo(
  ({ onNavigate, onSelectSubject }) => {
    const slides: BannerSlideItem[] = useMemo(
      () => [
        {
          id: 'mentor-11-slide-1',
          kicker: 'Class 11th · Foundation',
          title: 'Build Strong Mechanics & Motion Concepts',
          subtitle:
            'Kinematics, Laws Of Motion, Work Energy & Rotational Dynamics Step By Step',
          ctaLabel: 'Open Physics 11th',
          gradientClass:
            'bg-gradient-to-br from-[#193F8E] via-[#122D68] to-[#0A1A40]',
          borderClass: 'border-sky-400/45',
          rightBoxClass: 'bg-[#0E2252]/85 border border-sky-400/30',
          rightTop: 'Class 11th',
          rightMid: 'Physics Core',
          rightBrand: 'Gurukul Bhartea',
          rightBottom: 'Strong Base',
          rightFoot: 'Concept First',
          onAction: () => onSelectSubject('physics-11'),
        },
        {
          id: 'mentor-11-slide-2',
          kicker: 'Class 11th · Chemistry',
          title: 'Master Mole Concept, Bonding & GOC',
          subtitle:
            'Physical Equilibrium, Periodic Trends & General Organic Chemistry Foundations',
          ctaLabel: 'Open Physical Chem',
          gradientClass:
            'bg-gradient-to-br from-[#082E22] via-[#051D15] to-[#030F0B]',
          borderClass: 'border-emerald-400/45',
          rightBoxClass: 'bg-[#06241B]/85 border border-emerald-400/30',
          rightTop: 'NCERT + JEE',
          rightMid: 'Chem 11th',
          rightBrand: 'Gurukul Bhartea',
          rightBottom: 'Zero Gaps',
          rightFoot: 'Daily Formulas',
          onAction: () => onSelectSubject('physical-chemistry'),
        },
        {
          id: 'mentor-11-slide-3',
          kicker: 'Class 11th · Mathematics',
          title: 'Sharpen Algebra, Trigonometry & Conics',
          subtitle:
            'Quadratic Equations, Sequence Series, Straight Lines & Circles Drill',
          ctaLabel: 'Open Maths 11th',
          gradientClass:
            'bg-gradient-to-br from-[#961946] via-[#6D1032] to-[#3D061B]',
          borderClass: 'border-rose-400/45',
          rightBoxClass: 'bg-[#4D0923]/85 border border-rose-400/30',
          rightTop: 'Speed Builder',
          rightMid: 'Maths 11th',
          rightBrand: 'Gurukul Bhartea',
          rightBottom: 'Problem Solving',
          rightFoot: 'Step By Step',
          onAction: () => onSelectSubject('maths-11'),
        },
      ],
      [onSelectSubject]
    );

    return (
      <main
        aria-label="11th Mentor Page"
        className="w-full min-h-[calc(100vh-4rem)] px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-14 space-y-5 sm:space-y-6"
      >
        <BannerCarousel
          slides={slides}
          ariaLabel="11th Track Featured Highlights"
          autoPlayMs={4200}
        />
        <MentorTrackActionGrid track="11th" onNavigate={onNavigate} />
      </main>
    );
  }
);

Mentor11thView.displayName = 'Mentor11thView';

export const Mentor12thView: React.FC<MentorTrackPageProps> = memo(
  ({ onNavigate, onSelectSubject }) => {
    const slides: BannerSlideItem[] = useMemo(
      () => [
        {
          id: 'mentor-12-slide-1',
          kicker: 'Class 12th · Physics',
          title: 'Master Electrodynamics, Optics & Modern Physics',
          subtitle:
            'High-Weightage Class 12th Chapters For Both Board Excellence & JEE Rank',
          ctaLabel: 'Open Physics 12th',
          gradientClass:
            'bg-gradient-to-br from-[#193F8E] via-[#122D68] to-[#0A1A40]',
          borderClass: 'border-sky-400/45',
          rightBoxClass: 'bg-[#0E2252]/85 border border-sky-400/30',
          rightTop: 'Class 12th',
          rightMid: 'Physics 12th',
          rightBrand: 'Gurukul Bhartea',
          rightBottom: 'High Weightage',
          rightFoot: 'Boards + JEE',
          onAction: () => onSelectSubject('physics-12'),
        },
        {
          id: 'mentor-12-slide-2',
          kicker: 'Class 12th · Organic & Inorganic',
          title: 'Crack Coordination, Electrochemistry & Carbonyls',
          subtitle:
            'Named Reactions, NCERT Line-By-Line Trends & Fast Mechanism Recall',
          ctaLabel: 'Open Organic Chem',
          gradientClass:
            'bg-gradient-to-br from-[#0E745C] via-[#0A5543] to-[#063329]',
          borderClass: 'border-emerald-400/45',
          rightBoxClass: 'bg-[#084235]/85 border border-emerald-400/30',
          rightTop: 'Score Booster',
          rightMid: 'Chem 12th',
          rightBrand: 'Gurukul Bhartea',
          rightBottom: 'Reaction Map',
          rightFoot: 'Quick Revision',
          onAction: () => onSelectSubject('organic-chemistry'),
        },
        {
          id: 'mentor-12-slide-3',
          kicker: 'Class 12th · Calculus & Vectors',
          title: 'Dominate Integration, Matrices & 3D Geometry',
          subtitle:
            'Targeted Problem Sets Across Differential Calculus, Probability & Vectors',
          ctaLabel: 'Open Maths 12th',
          gradientClass:
            'bg-gradient-to-br from-[#961946] via-[#6D1032] to-[#3D061B]',
          borderClass: 'border-rose-400/45',
          rightBoxClass: 'bg-[#4D0923]/85 border border-rose-400/30',
          rightTop: '99%ile Target',
          rightMid: 'Maths 12th',
          rightBrand: 'Gurukul Bhartea',
          rightBottom: 'Calculus Edge',
          rightFoot: 'Daily Drill',
          onAction: () => onSelectSubject('maths-12'),
        },
      ],
      [onSelectSubject]
    );

    return (
      <main
        aria-label="12th Mentor Page"
        className="w-full min-h-[calc(100vh-4rem)] px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-14 space-y-5 sm:space-y-6"
      >
        <BannerCarousel
          slides={slides}
          ariaLabel="12th Track Featured Highlights"
          autoPlayMs={4200}
        />
        <MentorTrackActionGrid track="12th" onNavigate={onNavigate} />
      </main>
    );
  }
);

Mentor12thView.displayName = 'Mentor12thView';

export const MentorDropperView: React.FC<MentorTrackPageProps> = memo(
  ({ onNavigate }) => {
    const slides: BannerSlideItem[] = useMemo(
      () => [
        {
          id: 'mentor-dropper-slide-1',
          kicker: 'Dropper · Rank Jump Strategy',
          title: 'Full 11th + 12th PYQ & High-Yield Mastery',
          subtitle:
            'Focus On Top Scoring Chapters, Latest JEE Shift Patterns & Zero Negative Marks',
          ctaLabel: 'Open PYQ Bank',
          gradientClass:
            'bg-gradient-to-br from-[#3B1B07] via-[#220F04] to-[#0E0602]',
          borderClass: 'border-amber-400/50',
          rightBoxClass: 'bg-[#2B1405]/85 border border-amber-400/35',
          rightTop: 'Dropper Track',
          rightMid: '99.9%ile Plan',
          rightBrand: 'Gurukul Bhartea',
          rightBottom: '11th + 12th',
          rightFoot: 'High Return',
          onAction: () => onNavigate({ view: 'pyq' }),
        },
        {
          id: 'mentor-dropper-slide-2',
          kicker: 'Dropper · Exam Temperament',
          title: 'Daily Timed CBT Mock Tests & Shift Drills',
          subtitle:
            'Build Speed Under +4 / -1 Pressure With Real Exam Interface & Review',
          ctaLabel: 'Open Full Tests',
          gradientClass:
            'bg-gradient-to-br from-[#1C123B] via-[#110B24] to-[#070410]',
          borderClass: 'border-violet-400/45',
          rightBoxClass: 'bg-[#150E2E]/85 border border-violet-400/30',
          rightTop: 'CBT Simulator',
          rightMid: 'Test Mode',
          rightBrand: 'Gurukul Bhartea',
          rightBottom: 'Speed & Calm',
          rightFoot: '+4 / -1 Check',
          onAction: () => onNavigate({ view: 'test' }),
        },
        {
          id: 'mentor-dropper-slide-3',
          kicker: 'Dropper · Error Elimination',
          title: 'Fix Silly Mistakes With Accuracy Analysis',
          subtitle:
            'Track Subject-Wise Accuracy, Weak Chapters & Saved Trap Questions Fast',
          ctaLabel: 'Open Analysis',
          gradientClass:
            'bg-gradient-to-br from-[#072B1D] via-[#051B12] to-[#030F0A]',
          borderClass: 'border-emerald-400/45',
          rightBoxClass: 'bg-[#062116]/85 border border-emerald-400/30',
          rightTop: 'Precision Lab',
          rightMid: 'Zero Traps',
          rightBrand: 'Gurukul Bhartea',
          rightBottom: 'Smart Review',
          rightFoot: 'Rank Ready',
          onAction: () => onNavigate({ view: 'analysis' }),
        },
      ],
      [onNavigate]
    );

    return (
      <main
        aria-label="DROPPER Mentor Page"
        className="w-full min-h-[calc(100vh-4rem)] px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-14 space-y-5 sm:space-y-6"
      >
        <BannerCarousel
          slides={slides}
          ariaLabel="Dropper Track Featured Highlights"
          autoPlayMs={4200}
        />
        <MentorTrackActionGrid track="DROPPER" onNavigate={onNavigate} />
      </main>
    );
  }
);

MentorDropperView.displayName = 'MentorDropperView';
