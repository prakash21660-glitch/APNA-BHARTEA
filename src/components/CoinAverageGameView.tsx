import {
  ArrowLeft,
  ExternalLink,
  Play,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  AdCreativePayload,
  adSystem,
} from '../utils/adSystem';
import { coinGameAudio } from '../utils/bookAudioEngine';
import {
  AdMobInterstitialModal,
} from './AdMobInterstitialModal';
import { useAdSystem } from './AdSlot';
import {
  CoinGameAdminConfig,
  CoinGameAdminModal,
  CoinGameDailyProgress,
  getNextAdClickTarget,
  getTodayDateKey,
  loadCoinGameAdminConfig,
  loadCoinGameDailyProgress,
  saveCoinGameDailyProgress,
} from './CoinGameAdminModal';
import { CoinBalanceBox } from './SharedChrome';
import { FloatingSectionAdminButton } from './FloatingSectionAdminButton';
import { SmartNativeAdBar } from './SmartNativeAdBar';

interface CoinAverageGameViewProps {
  coins: number;
  sessionNonce?: number;
  onEarnCoins: (amount: number) => void;
  onSetCoins?: (nextCoins: number) => void;
  onBackToStore: () => void;
}

interface PromoAdSlide {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  highlight: string;
  footerText: string;
  bgClass: string;
  borderClass: string;
  badgeClass: string;
}

const INITIAL_NUMBERS = [83, 34, 37, 43, 25];
const FAST_SPIN_MS = 4000;
const BRAKE_DURATION_MS = 3000;
const TOTAL_SPIN_MS = FAST_SPIN_MS + BRAKE_DURATION_MS; // 7000ms total
const AVERAGE_VISIBLE_MS = 3000;
const INTERSTITIAL_DURATION_SEC = 30;
const INTERSTITIAL_SKIP_AFTER_SEC = 5;

type SpinPhase = 'idle' | 'fast' | 'braking';

interface SpinColorTheme {
  boxClass: string;
  textClass: string;
  shimmerClass: string;
  lineWave: string;
  lineBeamRight: string;
  lineBeamLeft: string;
}

const SPIN_COLOR_THEMES: SpinColorTheme[] = [
  {
    boxClass:
      'bg-gradient-to-b from-[#0C203D] via-[#112C52] to-[#081529] border-cyan-300/90 shadow-[0_0_22px_rgba(34,211,238,0.34),inset_0_1px_0_rgba(255,255,255,0.2)]',
    textClass: 'text-cyan-200 drop-shadow-[0_0_10px_rgba(34,211,238,0.7)]',
    shimmerClass: 'from-transparent via-cyan-300/25 to-transparent',
    lineWave: 'from-transparent via-cyan-300 to-transparent',
    lineBeamRight: 'bg-gradient-to-r from-cyan-300 via-sky-200 to-transparent',
    lineBeamLeft: 'bg-gradient-to-l from-cyan-300 via-sky-200 to-transparent',
  },
  {
    boxClass:
      'bg-gradient-to-b from-[#092921] via-[#0E3B2E] to-[#061A15] border-emerald-300/90 shadow-[0_0_22px_rgba(52,211,153,0.34),inset_0_1px_0_rgba(255,255,255,0.2)]',
    textClass: 'text-emerald-200 drop-shadow-[0_0_10px_rgba(52,211,153,0.7)]',
    shimmerClass: 'from-transparent via-emerald-300/25 to-transparent',
    lineWave: 'from-transparent via-emerald-300 to-transparent',
    lineBeamRight: 'bg-gradient-to-r from-emerald-300 via-teal-200 to-transparent',
    lineBeamLeft: 'bg-gradient-to-l from-emerald-300 via-teal-200 to-transparent',
  },
  {
    boxClass:
      'bg-gradient-to-b from-[#201242] via-[#2C1859] to-[#130A29] border-violet-300/90 shadow-[0_0_22px_rgba(167,139,250,0.36),inset_0_1px_0_rgba(255,255,255,0.2)]',
    textClass: 'text-violet-200 drop-shadow-[0_0_10px_rgba(167,139,250,0.75)]',
    shimmerClass: 'from-transparent via-violet-300/25 to-transparent',
    lineWave: 'from-transparent via-violet-300 to-transparent',
    lineBeamRight: 'bg-gradient-to-r from-violet-300 via-fuchsia-200 to-transparent',
    lineBeamLeft: 'bg-gradient-to-l from-violet-300 via-fuchsia-200 to-transparent',
  },
  {
    boxClass:
      'bg-gradient-to-b from-[#381123] via-[#4C162E] to-[#210914] border-rose-300/90 shadow-[0_0_22px_rgba(251,113,133,0.36),inset_0_1px_0_rgba(255,255,255,0.2)]',
    textClass: 'text-rose-200 drop-shadow-[0_0_10px_rgba(251,113,133,0.75)]',
    shimmerClass: 'from-transparent via-rose-300/25 to-transparent',
    lineWave: 'from-transparent via-rose-300 to-transparent',
    lineBeamRight: 'bg-gradient-to-r from-rose-300 via-pink-200 to-transparent',
    lineBeamLeft: 'bg-gradient-to-l from-rose-300 via-pink-200 to-transparent',
  },
  {
    boxClass:
      'bg-gradient-to-b from-[#2B1D08] via-[#3A270B] to-[#181004] border-amber-300/95 shadow-[0_0_24px_rgba(251,191,36,0.4),inset_0_1px_0_rgba(255,255,255,0.22)]',
    textClass: 'text-yellow-200 drop-shadow-[0_0_10px_rgba(251,191,36,0.75)]',
    shimmerClass: 'from-transparent via-amber-300/25 to-transparent',
    lineWave: 'from-transparent via-yellow-300 to-transparent',
    lineBeamRight: 'bg-gradient-to-r from-yellow-300 via-amber-200 to-transparent',
    lineBeamLeft: 'bg-gradient-to-l from-yellow-300 via-amber-200 to-transparent',
  },
];

const CenterOutwardLightLine: React.FC<{
  position: 'top' | 'bottom';
  phase: SpinPhase;
  celebration: boolean;
  spinTheme: SpinColorTheme;
}> = ({ position, phase, celebration, spinTheme }) => {
  const duration =
    phase === 'fast' ? 1.05 : phase === 'braking' ? 1.45 : 2.6;

  const isSpinning = phase !== 'idle';

  const waveGradient = isSpinning
    ? spinTheme.lineWave
    : celebration
      ? 'from-transparent via-emerald-300 to-transparent'
      : 'from-transparent via-yellow-300 to-transparent';

  const beamColor = isSpinning
    ? spinTheme.lineBeamRight
    : celebration
      ? 'bg-gradient-to-r from-emerald-300 via-yellow-200 to-transparent'
      : 'bg-gradient-to-r from-yellow-300 via-amber-300 to-transparent';

  const beamColorLeft = isSpinning
    ? spinTheme.lineBeamLeft
    : celebration
      ? 'bg-gradient-to-l from-emerald-300 via-yellow-200 to-transparent'
      : 'bg-gradient-to-l from-yellow-300 via-amber-300 to-transparent';

  const coreStyle = {
    '--line-core-dur': `${(duration * 0.8).toFixed(2)}s`,
    '--core-min': phase === 'idle' ? '0.55' : '0.75',
    '--core-max': phase === 'idle' ? '0.95' : '1',
    '--core-smin': phase === 'idle' ? '0.85' : '0.9',
    '--core-smax': phase === 'idle' ? '1.15' : '1.35',
  } as React.CSSProperties;

  const primaryWaveStyle = {
    '--line-dur': `${duration}s`,
    '--wave-start-op': '0.95',
  } as React.CSSProperties;

  const secondaryWaveStyle = {
    '--line-dur': `${duration}s`,
    '--wave-start-op': '0.85',
    animationDelay: `${(duration / 2).toFixed(2)}s`,
  } as React.CSSProperties;

  const beamStyle = {
    '--line-dur': `${duration}s`,
  } as React.CSSProperties;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 ${
        position === 'top' ? 'top-0' : 'bottom-0'
      } h-[2px] overflow-hidden z-20`}
    >
      {/* Base Subtle Gold Structural Track */}
      <span className="absolute inset-0 bg-amber-400/20" />

      {/* Center Emitter Core Glow */}
      <span className="absolute left-1/2 -translate-x-1/2 inset-y-0 w-24">
        <span
          style={coreStyle}
          className={`coin-line-core block w-full h-full bg-gradient-to-r ${waveGradient} blur-[0.5px]`}
        />
      </span>

      {/* Primary Wave Expanding From Exact Center Outward to Both Edges */}
      <span
        style={primaryWaveStyle}
        className={`coin-line-wave absolute inset-0 origin-center bg-gradient-to-r ${waveGradient}`}
      />

      {/* Secondary Staggered Wave for Continuous Center-Outward Flow */}
      <span
        style={secondaryWaveStyle}
        className={`coin-line-wave absolute inset-0 origin-center bg-gradient-to-r ${waveGradient}`}
      />

      {/* Twin GPU-Composited Light Streaks Shooting Right & Left From Exact Center */}
      <span className="absolute left-1/2 w-1/2 inset-y-0 overflow-hidden">
        <span
          style={beamStyle}
          className={`coin-beam-right absolute left-0 inset-y-0 w-1/4 ${beamColor}`}
        />
      </span>
      <span className="absolute left-0 w-1/2 inset-y-0 overflow-hidden">
        <span
          style={beamStyle}
          className={`coin-beam-left absolute right-0 inset-y-0 w-1/4 ${beamColorLeft}`}
        />
      </span>
    </div>
  );
};

// Clickable local 60fps canvas video animation (0 internet usage, works offline & online)
const GameVideoAnimation: React.FC<{
  phase: SpinPhase;
  celebration: boolean;
  isOnline: boolean;
  disabled: boolean;
  onStart: () => void;
}> = React.memo(({ phase, celebration, isOnline, disabled, onStart }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<SpinPhase>(phase);
  const celebrationRef = useRef<boolean>(celebration);
  phaseRef.current = phase;
  celebrationRef.current = celebration;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 360;
    let height = 210;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(240, Math.round(rect.width));
      height = Math.max(150, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const particles = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 37) % 100,
      y: (i * 53) % 100,
      r: 1.4 + (i % 4) * 0.75,
      speed: 0.14 + (i % 5) * 0.06,
      hue: (i * 29) % 360,
      drift: (i % 2 === 0 ? 1 : -1) * (0.2 + (i % 3) * 0.12),
    }));

    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();

    const draw = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const p = phaseRef.current;
      const speedMult = p === 'fast' ? 3.2 : p === 'braking' ? 1.85 : 1;
      time += dt * speedMult;

      // Deep luminous night background
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      const baseHue = (time * 24) % 360;
      bgGrad.addColorStop(0, `hsl(${(baseHue + 220) % 360}, 62%, 7%)`);
      bgGrad.addColorStop(0.5, `hsl(${(baseHue + 265) % 360}, 58%, 11%)`);
      bgGrad.addColorStop(1, `hsl(${(baseHue + 310) % 360}, 64%, 8%)`);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Flowing multi-color aurora wave ribbons
      for (let wIdx = 0; wIdx < 4; wIdx++) {
        ctx.beginPath();
        const waveHue = (baseHue + wIdx * 78) % 360;
        const amp = (14 + wIdx * 7) * (p === 'fast' ? 1.35 : 1);
        const freq = 0.0085 + wIdx * 0.0022;
        const yBase = height * (0.34 + wIdx * 0.13);
        for (let x = 0; x <= width; x += 8) {
          const y =
            yBase +
            Math.sin(x * freq + time * (1.2 + wIdx * 0.35) + wIdx) * amp +
            Math.cos(x * freq * 0.5 - time * 0.8 + wIdx * 2) * (amp * 0.35);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `hsla(${waveHue}, 95%, 64%, ${p === 'fast' ? 0.52 : 0.36})`;
        ctx.lineWidth = p === 'fast' ? 3 : 2.2;
        ctx.stroke();
      }

      // Central kinetic rings
      const cx = width / 2;
      const cy = height / 2 - 4;
      const maxR = Math.min(width, height) * 0.42;

      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR * 1.15);
      const centerHue = celebrationRef.current ? 46 : (baseHue + 30) % 360;
      glow.addColorStop(
        0,
        `hsla(${centerHue}, 100%, 68%, ${celebrationRef.current ? 0.5 : 0.28})`
      );
      glow.addColorStop(0.55, `hsla(${(centerHue + 90) % 360}, 95%, 55%, 0.12)`);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * 1.15, 0, Math.PI * 2);
      ctx.fill();

      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const radius = maxR * (0.48 + rIdx * 0.24) + Math.sin(time * 2 + rIdx) * 3.5;
        const startAngle = time * (rIdx % 2 === 0 ? 1.15 : -0.9) + rIdx * 1.7;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, startAngle + Math.PI * 1.25);
        ctx.strokeStyle = `hsla(${(baseHue + rIdx * 105) % 360}, 96%, 68%, 0.72)`;
        ctx.lineWidth = rIdx === 0 ? 3 : 2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Orbiting glowing sparks on outer ring
      const orbitCount = 6;
      for (let o = 0; o < orbitCount; o++) {
        const ang = time * 1.45 + (o * Math.PI * 2) / orbitCount;
        const ox = cx + Math.cos(ang) * (maxR * 0.96);
        const oy = cy + Math.sin(ang) * (maxR * 0.52);
        const orbHue = (baseHue + o * 60) % 360;
        ctx.beginPath();
        ctx.arc(ox, oy, p === 'fast' ? 4.2 : 3.1, 0, Math.PI * 2);
        ctx.fillStyle = `hsl(${orbHue}, 100%, 76%)`;
        ctx.fill();
      }

      // Center pulsing ring emblem
      const pulse = 1 + Math.sin(time * 3.2) * 0.08;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(6, 9, 19, 0.72)';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = `hsl(${(baseHue + 40) % 360}, 98%, 66%)`;
      ctx.stroke();

      // Play triangle inside center orb
      ctx.beginPath();
      ctx.moveTo(-6, -10);
      ctx.lineTo(11, 0);
      ctx.lineTo(-6, 10);
      ctx.closePath();
      ctx.fillStyle = `hsl(${(baseHue + 50) % 360}, 100%, 82%)`;
      ctx.fill();
      ctx.restore();

      // Rising floating light particles
      for (const pt of particles) {
        pt.y -= pt.speed * speedMult;
        pt.x += Math.sin(time + pt.hue) * pt.drift * 0.14;
        if (pt.y < -4) pt.y = 104;
        if (pt.x < -2) pt.x = 102;
        if (pt.x > 102) pt.x = -2;
        const px = (pt.x / 100) * width;
        const py = (pt.y / 100) * height;
        ctx.beginPath();
        ctx.arc(px, py, pt.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${(pt.hue + baseHue) % 360}, 100%, 74%, 0.72)`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, []);

  const label =
    phase === 'fast' || phase === 'braking'
      ? 'SPINNING...'
      : isOnline
        ? 'TAP TO PLAY'
        : 'INTERNET OFF';

  return (
    <button
      type="button"
      onClick={onStart}
      disabled={disabled}
      aria-label="Play game from video animation"
      className="group relative w-full aspect-video overflow-hidden bg-[#070B14] border-y border-white/15 hover:border-amber-300/60 shadow-[0_14px_36px_rgba(0,0,0,0.6)] cursor-pointer disabled:cursor-wait active:opacity-95 transition-[opacity,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300 block"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 px-4 py-2.5 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-center justify-center">
        <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.18em] uppercase text-white/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
          {label}
        </span>
      </div>
    </button>
  );
});

GameVideoAnimation.displayName = 'GameVideoAnimation';

const INTERSTITIAL_PROMO_ADS: PromoAdSlide[] = [
  {
    id: 'interstitial-ad-1',
    tag: 'GURUKUL BHARTEA · SMART TEST LAB',
    title: 'Real NTA Exam Interface · 2019–2026 Shifts',
    subtitle:
      'Practice 175+ original IIT JEE Main shifts with instant accuracy breakdown & speed tracking.',
    highlight: '100% EXAM READY',
    footerText: 'Physics · Chemistry · Mathematics Full Mock Drills',
    bgClass: 'bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#090D1F]',
    borderClass: 'border-indigo-400/40',
    badgeClass: 'bg-[#FACC15] text-slate-950',
  },
  {
    id: 'interstitial-ad-2',
    tag: 'MENTOR VIDEO VAULT · IIT JEE',
    title: 'Learn Concept Shortcuts & High-Weightage Tricks',
    subtitle:
      'Watch structured video lessons, save favorite chapters, and sharpen problem-solving speed daily.',
    highlight: 'TOPPER STRATEGY',
    footerText: 'Step-by-Step Clarity · Fast Concept Revision',
    bgClass: 'bg-gradient-to-br from-[#064E3B] via-[#065F46] to-[#041D17]',
    borderClass: 'border-emerald-400/40',
    badgeClass: 'bg-amber-300 text-slate-950',
  },
  {
    id: 'interstitial-ad-3',
    tag: 'BHARTEA BOOK STORE · COIN REWARDS',
    title: 'Redeem Your Earned Coins For Premium Guides',
    subtitle:
      'Collect coins across rounds and unlock motivational stories & chapter formula pocketbooks.',
    highlight: 'UNLOCK REWARDS',
    footerText: 'Keep Playing · Keep Learning · Target Top Rank',
    bgClass: 'bg-gradient-to-br from-[#4C1D95] via-[#6D28D9] to-[#170930]',
    borderClass: 'border-violet-400/40',
    badgeClass: 'bg-[#FACC15] text-slate-950',
  },
];

const CONFETTI_PIECES = [
  'top-5 left-[12%] bg-amber-300/65 rotate-12',
  'top-12 left-[28%] bg-cyan-300/55 -rotate-12',
  'top-8 right-[22%] bg-rose-300/60 rotate-45',
  'top-20 right-[10%] bg-emerald-300/60 -rotate-45',
  'bottom-10 left-[18%] bg-white/50 rotate-12',
  'bottom-14 right-[26%] bg-amber-200/65 -rotate-12',
];

function randomOneToHundred(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return (arr[0] % 100) + 1;
  }
  return Math.floor(1 + Math.random() * 100);
}

function getTopThreeStats(nums: number[]): {
  topIndices: Set<number>;
  topValues: number[];
  sum: number;
  award: number;
} {
  const ranked = nums
    .map((value, idx) => ({ value, idx }))
    .sort((a, b) => (b.value !== a.value ? b.value - a.value : a.idx - b.idx))
    .slice(0, 3);
  const topIndices = new Set(ranked.map((item) => item.idx));
  const topValues = nums.filter((_, idx) => topIndices.has(idx));
  const sum = topValues.reduce((acc, n) => acc + n, 0);
  const award = Math.round(sum / nums.length);
  return { topIndices, topValues, sum, award };
}

export const CoinAverageGameView: React.FC<CoinAverageGameViewProps> = ({
  coins,
  sessionNonce = 1,
  onEarnCoins,
  onSetCoins,
  onBackToStore,
}) => {
  const [roundOffset, setRoundOffset] = useState(0);
  const effectiveRefreshKey = sessionNonce * 100 + roundOffset;

  const [numbers, setNumbers] = useState<number[]>(INITIAL_NUMBERS);
  const [prevNumbers, setPrevNumbers] = useState<number[]>(INITIAL_NUMBERS);
  const [isRolling, setIsRolling] = useState(false);
  const [dailyProgress, setDailyProgress] = useState<CoinGameDailyProgress>(() =>
    loadCoinGameDailyProgress()
  );
  const [adminConfig, setAdminConfig] = useState<CoinGameAdminConfig>(() =>
    loadCoinGameAdminConfig()
  );
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [showAverageBox, setShowAverageBox] = useState(false);
  const [lastAward, setLastAward] = useState<number | null>(null);

  // Full-screen Interstitial Ad modal state triggered by admin schedule
  const [interstitialOpen, setInterstitialOpen] = useState(false);
  const [interstitialLoading, setInterstitialLoading] = useState(false);
  const [interstitialElapsedSec, setInterstitialElapsedSec] = useState(0);
  const [liveInterstitialCreative, setLiveInterstitialCreative] =
    useState<AdCreativePayload | null>(null);

  const [allLockedFlash, setAllLockedFlash] = useState(false);
  const [spinPhase, setSpinPhase] = useState<SpinPhase>('idle');
  const [spinThemeIdx, setSpinThemeIdx] = useState(0);
  const [spinTick, setSpinTick] = useState(0);
  const [stepDurationSec, setStepDurationSec] = useState(0.28);

  const { isOnline, activeProvider, runtimeContext, triggerInterstitial } =
    useAdSystem();
  const [offlineNotice, setOfflineNotice] = useState(false);

  const stepTimeoutRef = useRef<number | null>(null);
  const hideAverageTimeoutRef = useRef<number | null>(null);
  const gameCardRef = useRef<HTMLElement | null>(null);
  const numbersRef = useRef<number[]>(INITIAL_NUMBERS);
  const isMountedRef = useRef(true);

  const clearSpinTimers = () => {
    if (stepTimeoutRef.current !== null) {
      window.clearTimeout(stepTimeoutRef.current);
      stepTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearSpinTimers();
      if (hideAverageTimeoutRef.current !== null) {
        window.clearTimeout(hideAverageTimeoutRef.current);
      }
    };
  }, []);

  // Automatically clear offline warning as soon as internet comes back on
  useEffect(() => {
    if (isOnline) {
      setOfflineNotice(false);
    }
  }, [isOnline]);

  // Scroll game area cleanly to top whenever a fresh game session or NEXT round opens
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [effectiveRefreshKey]);

  const beginReelSpin = () => {
    clearSpinTimers();
    if (hideAverageTimeoutRef.current !== null) {
      window.clearTimeout(hideAverageTimeoutRef.current);
      hideAverageTimeoutRef.current = null;
    }

    coinGameAudio.playStartTap();
    setShowAverageBox(false);
    setLastAward(null);
    setAllLockedFlash(false);
    setSpinPhase('fast');
    setSpinThemeIdx(0);
    setIsRolling(true);

    const startedAt = Date.now();
    let tickCount = 0;

    const lockCurrentVisibleNumbers = () => {
      const stoppedNumbers = numbersRef.current;
      const { award: finalAvg } = getTopThreeStats(stoppedNumbers);

      setIsRolling(false);
      setSpinPhase('idle');
      setStepDurationSec(0.28);
      setAllLockedFlash(true);
      setShowAverageBox(true);
      setLastAward(finalAvg);
      onEarnCoins(finalAvg);
      coinGameAudio.playRewardChime();

      hideAverageTimeoutRef.current = window.setTimeout(() => {
        setShowAverageBox(false);
        setLastAward(null);
        setAllLockedFlash(false);
      }, AVERAGE_VISIBLE_MS);
    };

    const advanceOneReelStep = () => {
      const elapsed = Date.now() - startedAt;
      const remaining = TOTAL_SPIN_MS - elapsed;

      let nextDelayMs = 260;
      let nextPhase: SpinPhase = 'fast';

      if (elapsed >= FAST_SPIN_MS) {
        nextPhase = 'braking';
        const brakeProgress = Math.min(
          1,
          (elapsed - FAST_SPIN_MS) / BRAKE_DURATION_MS
        );
        // Smooth continuous deceleration from 260ms -> 520ms
        nextDelayMs = Math.round(260 + Math.pow(brakeProgress, 1.4) * 260);
      }

      const isFinalStep = remaining <= nextDelayMs + 60;
      const stepMs = isFinalStep ? Math.max(240, remaining) : nextDelayMs;
      const stepGlideSec = Number((stepMs / 1000).toFixed(3));

      tickCount += 1;
      const nextThemeIdx = Math.min(
        SPIN_COLOR_THEMES.length - 1,
        Math.floor((Math.min(TOTAL_SPIN_MS, elapsed) / TOTAL_SPIN_MS) * SPIN_COLOR_THEMES.length)
      );

      // Fair, transparent step: the exact numbers generated here roll onto screen now,
      // and on the final step they stay locked right where they stop (never swapped afterward)
      const nextNums = Array.from({ length: 5 }, randomOneToHundred);
      setPrevNumbers(numbersRef.current);
      numbersRef.current = nextNums;
      setSpinPhase(nextPhase);
      setSpinThemeIdx(nextThemeIdx);
      setSpinTick(tickCount);
      setStepDurationSec(stepGlideSec);
      setNumbers(nextNums);

      coinGameAudio.playSpinStep(
        tickCount,
        Math.min(1, elapsed / TOTAL_SPIN_MS)
      );

      stepTimeoutRef.current = window.setTimeout(() => {
        if (isFinalStep) {
          lockCurrentVisibleNumbers();
        } else {
          advanceOneReelStep();
        }
      }, stepMs);
    };

    advanceOneReelStep();
  };

  const completeNextRoundRefresh = (adWasShown = true) => {
    if (adWasShown) {
      adSystem.markUniversalInterstitialShown();
      setDailyProgress((prev) => {
        const today = getTodayDateKey();
        const base =
          prev.dateKey === today
            ? prev
            : { dateKey: today, startClicks: 0, adsShown: 0 };
        const updated: CoinGameDailyProgress = {
          ...base,
          adsShown: base.adsShown + 1,
        };
        saveCoinGameDailyProgress(updated);
        return updated;
      });
    }
    setInterstitialOpen(false);
    setInterstitialLoading(false);
    setInterstitialElapsedSec(0);
    setLiveInterstitialCreative(null);

    setRoundOffset((prev) => prev + 1);
    // Start the next round's spin automatically as soon as the ad ends or is skipped
    beginReelSpin();
  };

  // Drive the 30s full-screen ad clock (skip unlocks at 5s; auto-closes cleanly at 30s)
  useEffect(() => {
    if (!interstitialOpen) return;

    const timer = window.setInterval(() => {
      setInterstitialElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= INTERSTITIAL_DURATION_SEC) {
          window.clearInterval(timer);
          window.setTimeout(() => {
            if (isMountedRef.current) {
              completeNextRoundRefresh(true);
            }
          }, 0);
          return INTERSTITIAL_DURATION_SEC;
        }
        return next;
      });
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [interstitialOpen]);

  const {
    topIndices: topThreeIndices,
    sum: topThreeSum,
    award: topThreeAward,
  } = getTopThreeStats(numbers);
  const nextAdClickTarget = getNextAdClickTarget(
    adminConfig,
    dailyProgress.adsShown
  );
  const isSixthClickReady =
    !isRolling &&
    nextAdClickTarget !== null &&
    dailyProgress.startClicks + 1 >= nextAdClickTarget;

  const handleScheduledAdFlow = async () => {
    if (isRolling || interstitialLoading || interstitialOpen) return;

    if (!isOnline) {
      setOfflineNotice(true);
      gameCardRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return;
    }

    setOfflineNotice(false);
    setInterstitialLoading(true);
    coinGameAudio.playStartTap();

    // 1. Prefer real native/Google AdMob Interstitial when configured
    let handledByExternalInterstitial = false;
    try {
      handledByExternalInterstitial = await triggerInterstitial(
        'coin-game-next-interstitial',
        {
          refreshKey: effectiveRefreshKey,
          bypassGlobalCooldown: true,
        }
      );
    } catch {
      handledByExternalInterstitial = false;
    }

    if (!isMountedRef.current) return;

    if (handledByExternalInterstitial) {
      setInterstitialLoading(false);
      completeNextRoundRefresh(true);
      return;
    }

    // 2. Otherwise load sponsor/test interstitial creative following Admin schedule
    let creative: AdCreativePayload | null = null;
    if (activeProvider !== 'none') {
      try {
        creative = await adSystem.loadSlotCreative(
          'coin-game-interstitial',
          runtimeContext,
          {
            format: 'interstitial',
            refreshKey: effectiveRefreshKey,
            bypassGlobalCooldown: true,
          }
        );
      } catch {
        creative = null;
      }
    }

    if (!isMountedRef.current) return;

    if (!creative) {
      setInterstitialLoading(false);
      completeNextRoundRefresh(false);
      return;
    }

    adSystem.markUniversalInterstitialShown();
    setLiveInterstitialCreative(creative);
    setInterstitialLoading(false);
    setInterstitialElapsedSec(0);
    setInterstitialOpen(true);
  };

  const handleStart = () => {
    if (isRolling || interstitialLoading || interstitialOpen) return;
    if (!isOnline) {
      setOfflineNotice(true);
      gameCardRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return;
    }
    setOfflineNotice(false);

    const todayKey = getTodayDateKey();
    const baseProgress: CoinGameDailyProgress =
      dailyProgress.dateKey === todayKey
        ? dailyProgress
        : { dateKey: todayKey, startClicks: 0, adsShown: 0 };

    const nextClickCount = baseProgress.startClicks + 1;
    const updatedProgress: CoinGameDailyProgress = {
      ...baseProgress,
      startClicks: nextClickCount,
    };
    setDailyProgress(updatedProgress);
    saveCoinGameDailyProgress(updatedProgress);

    const activeTarget = getNextAdClickTarget(
      adminConfig,
      baseProgress.adsShown
    );

    if (activeTarget !== null && nextClickCount >= activeTarget) {
      void handleScheduledAdFlow();
      return;
    }

    beginReelSpin();
  };

  const activeSpinTheme = SPIN_COLOR_THEMES[spinThemeIdx];

  const activeInterstitialAd =
    INTERSTITIAL_PROMO_ADS[
      Math.abs(effectiveRefreshKey) % INTERSTITIAL_PROMO_ADS.length
    ];
  const interstitialRemainingSec = Math.max(
    0,
    INTERSTITIAL_DURATION_SEC - interstitialElapsedSec
  );
  const skipCountdownSec = Math.max(
    0,
    INTERSTITIAL_SKIP_AFTER_SEC - interstitialElapsedSec
  );
  const canSkipInterstitial =
    interstitialElapsedSec >= INTERSTITIAL_SKIP_AFTER_SEC;

  const renderInterstitialOverlay = () => {
    if (!interstitialOpen) return null;

    const fallbackCreative: AdCreativePayload = liveInterstitialCreative ?? {
      id: 'test-ad-coin-game-interstitial',
      slotId: 'coin-game-interstitial',
      sponsorLabel: 'EduPlay Studios',
      title: activeInterstitialAd.title,
      subtitle: activeInterstitialAd.subtitle,
      ctaLabel: 'Install & Play',
    };

    return (
      <AdMobInterstitialModal
        open={interstitialOpen}
        creative={fallbackCreative}
        elapsedSec={interstitialElapsedSec}
        slotId="coin-game-interstitial"
        onClose={() => completeNextRoundRefresh(true)}
      />
    );
  };

  return (
    <div
      style={
        adminConfig.pageBgColor
          ? { backgroundColor: adminConfig.pageBgColor }
          : undefined
      }
      className="h-[100dvh] w-full bg-[#060913] text-slate-100 flex flex-col overflow-hidden [overflow-anchor:none]"
    >
      {renderInterstitialOverlay()}

      {/* FIXED TOP AD — 100% Width, 150px Mobile / 250px Tablet (Demo Mode; Blank Reserved When Unfilled/Offline in Real Mode) */}
      <SmartNativeAdBar placementId="coin-game-top" />

      {/* SEPARATE SCROLLABLE GAME CONTENT AREA (Never moves behind or overlaps Top Ad) */}
      <main className="flex-1 min-h-0 w-full overflow-y-auto overscroll-contain touch-pan-y pt-3 pb-24 app-footer-pad space-y-3 [overflow-anchor:none]">

        {/* CENTER AVERAGE NUMBER GAME CARD — Full Screen Width, Rich Sapphire-Obsidian & Royal Gold Palette */}
        <section
          ref={gameCardRef}
          aria-label="Average Number Game"
          className="relative w-full rounded-none bg-gradient-to-b from-[#0A0F24] via-[#0E1633] to-[#080C1C] border-y border-x-0 border-amber-400/75 px-3 sm:px-6 py-4 sm:py-5 shadow-[0_0_32px_rgba(251,191,36,0.18)] overflow-hidden [overflow-anchor:none]"
        >
          {/* Ambient Royal Gold Spotlight Behind Reels */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.11)_0%,rgba(56,189,248,0.05)_45%,transparent_75%)]"
          />

          {/* Center-Outward Light-Spreading Top & Bottom Animated Border Lines */}
          <CenterOutwardLightLine
            position="top"
            phase={spinPhase}
            celebration={allLockedFlash}
            spinTheme={activeSpinTheme}
          />
          <CenterOutwardLightLine
            position="bottom"
            phase={spinPhase}
            celebration={allLockedFlash}
            spinTheme={activeSpinTheme}
          />

          <div className="relative z-10 w-full max-w-3xl mx-auto">
            {/* 5 Spinner Drum Boxes (1-100) — Crystal-Clear 7s Multi-Color Spin */}
            <div className="grid grid-cols-5 gap-2 sm:gap-3.5">
              {numbers.map((num, idx) => {
                const isReelSpinning = isRolling;
                const isBraking = spinPhase === 'braking';
                const isTopThreeHighlighted =
                  !isReelSpinning && showAverageBox && topThreeIndices.has(idx);
                const isNonTopDimmed =
                  !isReelSpinning && showAverageBox && !topThreeIndices.has(idx);
                const isJustLockedAll = allLockedFlash && isTopThreeHighlighted;
                const boxAnimClass = isJustLockedAll
                  ? 'coin-reel-lock-pop'
                  : isReelSpinning
                    ? isBraking
                      ? 'coin-reel-wobble-brake'
                      : 'coin-reel-wobble'
                    : '';

                return (
                  <div
                    key={idx}
                    style={
                      isReelSpinning && !isBraking
                        ? ({ '--wobble-dur': `${0.22 + idx * 0.02}s` } as React.CSSProperties)
                        : undefined
                    }
                    className={`relative h-16 sm:h-20 rounded-xl border flex items-center justify-center overflow-hidden transition-[background-color,border-color,box-shadow,opacity] duration-500 ${boxAnimClass} ${
                      isReelSpinning
                        ? activeSpinTheme.boxClass
                        : isTopThreeHighlighted
                          ? 'bg-gradient-to-b from-[#332206] via-[#1F1505] to-[#120C03] border-yellow-300 ring-1 ring-yellow-300/60 shadow-[0_0_24px_rgba(250,204,21,0.5),inset_0_0_14px_rgba(251,191,36,0.24)]'
                          : isNonTopDimmed
                            ? 'bg-gradient-to-b from-[#0E142B] via-[#0A0F20] to-[#070A16] border-white/15 opacity-55 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                            : 'bg-gradient-to-b from-[#151D3D] via-[#0E142B] to-[#090D1D] border-amber-400/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-8px_16px_rgba(0,0,0,0.65)]'
                    }`}
                  >
                    {/* Subtle Edge Shading Behind Number (z-0 so digits stay 100% crisp) */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/25 z-0"
                    />

                    {/* Subtle Traveling Shimmer Behind Number (z-0, zero blur over digits) */}
                    {isReelSpinning && (
                      <span
                        aria-hidden="true"
                        style={
                          {
                            '--shimmer-dur': `${isBraking ? 0.85 + idx * 0.06 : 0.45 + idx * 0.04}s`,
                          } as React.CSSProperties
                        }
                        className={`coin-reel-shimmer pointer-events-none absolute inset-x-0 h-5 bg-gradient-to-b ${activeSpinTheme.shimmerClass} z-0`}
                      />
                    )}

                    {/* Precision VFX Lock-In Shockwave Ring + Golden Glow Flash On Top 3 Reels */}
                    {isJustLockedAll && (
                      <>
                        <span
                          key={`flash-${idx}-${num}`}
                          aria-hidden="true"
                          className="coin-lock-flash pointer-events-none absolute inset-0 rounded-xl bg-radial from-yellow-200/70 via-amber-400/30 to-transparent z-10"
                        />
                        <span
                          key={`ring-${idx}-${num}`}
                          aria-hidden="true"
                          className="coin-lock-ring pointer-events-none absolute inset-1 rounded-lg border border-yellow-200/90 z-10"
                        />
                        {/* 4 Clean Geometric Corner Light Rays */}
                        {[
                          { x: -16, y: -16, rot: -45 },
                          { x: 16, y: -16, rot: 45 },
                          { x: -16, y: 16, rot: 45 },
                          { x: 16, y: 16, rot: -45 },
                        ].map((ray, rIdx) => (
                          <span
                            key={`ray-${idx}-${num}-${rIdx}`}
                            aria-hidden="true"
                            style={
                              {
                                '--ray-x': `${ray.x}px`,
                                '--ray-y': `${ray.y}px`,
                                '--ray-rot': `${ray.rot}deg`,
                              } as React.CSSProperties
                            }
                            className="coin-lock-ray pointer-events-none absolute w-3 h-[1.5px] rounded-full bg-gradient-to-r from-yellow-200 to-amber-400 z-10"
                          />
                        ))}
                      </>
                    )}

                    {/* Luxury Glass Sheen Sweep Across Highlighted Top 3 Reels When Result Lands */}
                    {showAverageBox && isTopThreeHighlighted && (
                      <span
                        aria-hidden="true"
                        style={{ animationDelay: `${idx * 0.06}s` }}
                        className="coin-result-sheen pointer-events-none absolute inset-y-0 w-8 bg-gradient-to-r from-transparent via-white/25 to-transparent z-10"
                      />
                    )}

                    {/* Continuous Top-to-Bottom Pass-Through Numbers */}
                    {isReelSpinning ? (
                      <>
                        {spinTick > 1 && (
                          <span
                            key={`spin-out-${idx}-${spinTick}`}
                            style={{ '--reel-dur': `${stepDurationSec}s` } as React.CSSProperties}
                            className={`coin-num-exit pointer-events-none absolute inset-0 z-20 flex items-center justify-center text-xl sm:text-3xl font-extrabold font-mono-tabular select-none ${activeSpinTheme.textClass}`}
                          >
                            {prevNumbers[idx]}
                          </span>
                        )}
                        <span
                          key={`spin-${idx}-${spinTick}`}
                          style={{ '--reel-dur': `${stepDurationSec}s` } as React.CSSProperties}
                          className={`coin-num-enter absolute inset-0 z-20 flex items-center justify-center text-xl sm:text-3xl font-extrabold font-mono-tabular select-none transition-colors duration-300 ${activeSpinTheme.textClass}`}
                        >
                          {num}
                        </span>
                      </>
                    ) : (
                      <span
                        key={`locked-${idx}-${num}`}
                        className={`coin-num-land absolute inset-0 z-20 flex items-center justify-center text-xl sm:text-3xl font-extrabold font-mono-tabular select-none transition-colors duration-300 ${
                          isTopThreeHighlighted
                            ? 'text-yellow-300 drop-shadow-[0_0_14px_rgba(253,224,71,0.9)]'
                            : isNonTopDimmed
                              ? 'text-slate-400'
                              : 'text-amber-200 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                        }`}
                      >
                        {num}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Calculation Box — Visible Only for 3 Seconds After Spin Stops */}
            {showAverageBox && (
              <div className="coin-avg-reveal mt-3 overflow-hidden">
                <div className="w-full rounded-xl bg-gradient-to-r from-[#072621] via-[#0B362E] to-[#072621] border border-emerald-400/65 py-2.5 sm:py-3 px-4 text-center shadow-[0_0_20px_rgba(16,185,129,0.25)]">
                  <span className="text-base sm:text-lg font-extrabold font-mono-tabular text-emerald-200 tracking-wide">
                    {topThreeSum} / 5 ={' '}
                    <span className="text-yellow-300 drop-shadow-[0_0_10px_rgba(253,224,71,0.65)]">
                      {topThreeAward}
                    </span>
                  </span>
                </div>
              </div>
            )}

            {/* Internet Required Notice (Shown when user taps START while offline) */}
            {offlineNotice && !isOnline && (
              <div
                role="alert"
                className="mt-3 rounded-xl bg-amber-500/15 border border-amber-400/50 px-3.5 py-2.5 flex items-center justify-center gap-2 text-center"
              >
                <WifiOff
                  className="w-4 h-4 text-amber-300 shrink-0"
                  aria-hidden="true"
                />
                <span className="text-xs sm:text-sm font-bold text-amber-200">
                  Internet Open Karo — Coin game aur prachar chalane ke liye internet on karein.
                </span>
              </div>
            )}

            {/* Card Action Button — Auto All-Color Animated START Button */}
            <div className="flex justify-center mt-3.5">
              <button
                type="button"
                disabled={isRolling || interstitialLoading}
                onClick={handleStart}
                className={`min-h-[44px] px-12 sm:px-16 py-2 rounded-xl border font-extrabold text-xs sm:text-sm tracking-wider uppercase inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-wait transition-transform duration-200 active:scale-95 ${
                  !isOnline
                    ? 'bg-[#172033] hover:bg-[#1E293B] border-amber-400/35 text-amber-200 shadow-none'
                    : `start-all-color-btn disabled:opacity-75 border-white/55 text-slate-950 ${
                        isSixthClickReady ? 'ring-2 ring-white/50' : ''
                      }`
                }`}
              >
                {isOnline ? (
                  <Play
                    className="relative z-10 w-3.5 h-3.5 fill-slate-950"
                    aria-hidden="true"
                  />
                ) : (
                  <WifiOff
                    className="relative z-10 w-3.5 h-3.5 text-amber-300"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">
                  {isRolling
                    ? 'SPINNING...'
                    : interstitialLoading
                      ? 'LOADING...'
                      : isOnline
                        ? 'START'
                        : 'INTERNET OFF · START'}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* ANIMATED VIDEO SECTION — Full-Width 16:9 Below Game Box, Lifted Upward To Fit Cleanly Above Bottom Bar */}
        <section
          aria-label="Animated Video Play Section"
          className="w-full pt-2 sm:pt-3 pb-1 shrink-0 [overflow-anchor:none]"
        >
          <GameVideoAnimation
            phase={spinPhase}
            celebration={allLockedFlash}
            isOnline={isOnline}
            disabled={isRolling || interstitialLoading}
            onStart={handleStart}
          />
        </section>
      </main>

      <CoinGameAdminModal
        isOpen={adminModalOpen}
        config={adminConfig}
        coins={coins}
        todayStartClicks={dailyProgress.startClicks}
        todayAdsShown={dailyProgress.adsShown}
        nextAdClickTarget={nextAdClickTarget}
        onSetCoins={onSetCoins}
        onClose={() => setAdminModalOpen(false)}
        onApplyConfig={(next) => setAdminConfig(next)}
        onResetTodayProgress={() => {
          const fresh = saveCoinGameDailyProgress({
            dateKey: getTodayDateKey(),
            startClicks: 0,
            adsShown: 0,
          });
          setDailyProgress(fresh);
        }}
      />

      <FloatingSectionAdminButton
        sectionKey="coin-game"
        panelName={adminConfig.panelName}
        defaultPanelName="Coin Game"
        isScheduleActive={nextAdClickTarget !== null}
        onOpen={() => setAdminModalOpen(true)}
      />

      {/* Bottom Fixed Game Control Bar — Back, START & Coin Box */}
      <footer className="fixed bottom-[var(--vv-bottom,0px)] left-[var(--vv-left,0px)] w-full origin-bottom-left [transform:scale(var(--vv-inv-scale,1))] z-40 touch-none select-none [&_button]:touch-manipulation bg-[#0B1224] border-t border-white/15 app-bar-safe-x px-3 sm:px-6 py-2.5 landscape:py-1.5">
        <div className="relative w-full max-w-2xl mx-auto h-11 flex items-center justify-between">
          {/* Bottom-Left Back Button */}
          <button
            type="button"
            onClick={onBackToStore}
            aria-label="Back To Store"
            className="w-11 sm:w-12 h-11 rounded-xl bg-[#111827] hover:bg-[#1E293B] border border-white/15 text-slate-200 flex items-center justify-center cursor-pointer transition-colors shrink-0 z-10"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          {/* Bottom-Center Auto All-Color Animated START Button */}
          <button
            type="button"
            disabled={isRolling || interstitialLoading}
            onClick={handleStart}
            className={`absolute left-1/2 -translate-x-1/2 h-11 px-6 sm:px-12 rounded-2xl border font-extrabold text-xs sm:text-sm tracking-wider uppercase inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-wait transition-transform duration-200 active:scale-95 whitespace-nowrap z-10 ${
              !isOnline
                ? 'bg-[#172033] hover:bg-[#1E293B] border-amber-400/35 text-amber-200 shadow-none'
                : `start-all-color-btn disabled:opacity-75 border-white/55 text-slate-950 ${
                    isSixthClickReady ? 'ring-2 ring-white/50' : ''
                  }`
            }`}
          >
            {isOnline ? (
              <Play
                className="relative z-10 w-3.5 h-3.5 fill-slate-950 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <WifiOff
                className="relative z-10 w-3.5 h-3.5 text-amber-300 shrink-0"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">
              {isRolling
                ? 'SPINNING...'
                : interstitialLoading
                  ? 'LOADING...'
                  : isOnline
                    ? 'START'
                    : 'INTERNET OFF'}
            </span>
            {isOnline && (
              <Sparkles
                className="relative z-10 w-3.5 h-3.5 shrink-0"
                aria-hidden="true"
              />
            )}
          </button>

          {/* Bottom-Right COIN / RUPEES Box — Matches 1020 System */}
          <CoinBalanceBox
            coins={coins}
            size="standard"
            highlightAward={lastAward}
            className="ml-auto z-10 origin-right overflow-visible"
          />
        </div>
      </footer>
    </div>
  );
};
