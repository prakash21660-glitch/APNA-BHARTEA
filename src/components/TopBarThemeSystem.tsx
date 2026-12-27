import { Check, Copy, Palette, RotateCcw, X } from 'lucide-react';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  GLOBAL_ADMIN_FLOATING_ENABLED_KEY,
  GLOBAL_ADMIN_FLOATING_EVENT,
  loadAdminFloatingEnabled,
} from './FloatingSectionAdminButton';

export interface TopBarColorConfig {
  r: number;
  g: number;
  b: number;
  /** 0 to 100 */
  intensity: number;
}

type ThemeStoreMap = Record<string, TopBarColorConfig>;

interface ActivePickerTarget {
  barKey: string;
  barLabel: string;
  previewTitle: string;
}

interface TopBarThemeContextValue {
  themes: ThemeStoreMap;
  getTheme: (barKey: string) => TopBarColorConfig | null;
  setTheme: (barKey: string, next: TopBarColorConfig) => void;
  resetTheme: (barKey: string) => void;
  openPicker: (target: ActivePickerTarget) => void;
}

const STORAGE_KEY = 'bhartea_topbar_themes_v1';

const DEFAULT_DRAFT_COLOR: TopBarColorConfig = {
  r: 242,
  g: 108,
  b: 54,
  intensity: 39,
};

interface ColorPreset {
  id: string;
  name: string;
  r: number;
  g: number;
  b: number;
  intensity: number;
}

const QUICK_PRESETS: ColorPreset[] = [
  { id: 'sunset', name: 'Sunset', r: 242, g: 108, b: 54, intensity: 40 },
  { id: 'amber', name: 'Amber', r: 245, g: 158, b: 11, intensity: 38 },
  { id: 'royal', name: 'Royal', r: 59, g: 130, b: 246, intensity: 42 },
  { id: 'indigo', name: 'Indigo', r: 99, g: 102, b: 241, intensity: 42 },
  { id: 'emerald', name: 'Emerald', r: 16, g: 185, b: 129, intensity: 38 },
  { id: 'teal', name: 'Teal', r: 20, g: 184, b: 166, intensity: 40 },
  { id: 'violet', name: 'Violet', r: 139, g: 92, b: 246, intensity: 42 },
  { id: 'rose', name: 'Rose', r: 244, g: 63, b: 94, intensity: 40 },
  { id: 'cyan', name: 'Cyan', r: 6, g: 182, b: 212, intensity: 38 },
  { id: 'slate', name: 'Slate', r: 100, g: 116, b: 139, intensity: 45 },
];

const INTENSITY_STEPS = [0, 25, 50, 75, 100] as const;

function clampByte(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(255, Math.round(n)));
}

function clampIntensity(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function blendRgbWithDarkBase(
  r: number,
  g: number,
  b: number,
  intensity: number
): { r: number; g: number; b: number } {
  const t = clampIntensity(intensity) / 100;
  const baseR = 17;
  const baseG = 18;
  const baseB = 24;
  return {
    r: clampByte(baseR + (r - baseR) * t),
    g: clampByte(baseG + (g - baseG) * t),
    b: clampByte(baseB + (b - baseB) * t),
  };
}

function buildSolidColorPreviewStyle(
  cfg: TopBarColorConfig
): React.CSSProperties {
  const eff = blendRgbWithDarkBase(cfg.r, cfg.g, cfg.b, cfg.intensity);
  const lum = (0.299 * eff.r + 0.587 * eff.g + 0.114 * eff.b) / 255;
  return {
    backgroundColor: rgbToHex(eff.r, eff.g, eff.b),
    color: lum > 0.62 ? '#0F172A' : '#FFFFFF',
    borderColor: `rgba(${cfg.r}, ${cfg.g}, ${cfg.b}, 0.55)`,
    boxShadow: `0 6px 22px rgba(0,0,0,0.52), 0 1px 0 rgba(${cfg.r}, ${cfg.g}, ${cfg.b}, 0.35)`,
  };
}

function parseColorInput(
  raw: string
): { r: number; g: number; b: number } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Hex format: #rgb or #rrggbb
  const hexMatch = trimmed.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (hexMatch) {
    const h = hexMatch[1];
    if (h.length === 3) {
      return {
        r: parseInt(h[0] + h[0], 16),
        g: parseInt(h[1] + h[1], 16),
        b: parseInt(h[2] + h[2], 16),
      };
    }
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }

  // RGB format: "242, 108, 54" or "rgb(242, 108, 54)" or "242 108 54"
  const numMatches = trimmed.match(/\d{1,3}/g);
  if (numMatches && numMatches.length === 3) {
    const r = Number(numMatches[0]);
    const g = Number(numMatches[1]);
    const b = Number(numMatches[2]);
    if (r <= 255 && g <= 255 && b <= 255) {
      return { r: clampByte(r), g: clampByte(g), b: clampByte(b) };
    }
  }
  return null;
}

function loadSavedThemes(): ThemeStoreMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: ThemeStoreMap = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v && typeof v === 'object') {
        const entry = v as Partial<TopBarColorConfig>;
        if (
          typeof entry.r === 'number' &&
          typeof entry.g === 'number' &&
          typeof entry.b === 'number' &&
          typeof entry.intensity === 'number'
        ) {
          clean[k] = {
            r: clampByte(entry.r),
            g: clampByte(entry.g),
            b: clampByte(entry.b),
            intensity: clampIntensity(entry.intensity),
          };
        }
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function persistThemes(store: ThemeStoreMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors silently
  }
}

/**
 * Computes rich layered header CSS properties blending the chosen RGB color
 * smoothly over a deep dark base so icons and titles stay crisp at every intensity.
 */
export function buildTopBarStyle(
  cfg: TopBarColorConfig | null
): React.CSSProperties | undefined {
  if (!cfg) return undefined;
  const { r, g, b, intensity } = cfg;
  const t = clampIntensity(intensity) / 100;
  // Blend from deep neutral charcoal (#111218) at 0% toward rich chosen RGB at 100%
  const baseR = 17;
  const baseG = 18;
  const baseB = 24;
  const mix = (channel: number, base: number, factor: number) =>
    Math.round(base + (channel - base) * factor);

  const edgeFactor = t * 0.72;
  const midFactor = t * 0.92;
  const left = `rgb(${mix(r, baseR, edgeFactor)}, ${mix(g, baseG, edgeFactor)}, ${mix(b, baseB, edgeFactor)})`;
  const mid = `rgb(${mix(r, baseR, midFactor)}, ${mix(g, baseG, midFactor)}, ${mix(b, baseB, midFactor)})`;
  const right = `rgb(${mix(r, baseR, edgeFactor * 1.05)}, ${mix(g, baseG, edgeFactor * 1.05)}, ${mix(b, baseB, edgeFactor * 1.05)})`;
  const borderAlpha = Math.min(0.68, 0.16 + t * 0.52);

  return {
    backgroundImage: `linear-gradient(90deg, ${left} 0%, ${mid} 50%, ${right} 100%)`,
    backgroundColor: mid,
    borderBottomColor: `rgba(${r}, ${g}, ${b}, ${borderAlpha.toFixed(2)})`,
    boxShadow: `0 6px 22px rgba(0,0,0,0.52), 0 1px 0 rgba(${r}, ${g}, ${b}, ${(borderAlpha * 0.6).toFixed(2)})`,
  };
}

const TopBarThemeContext = createContext<TopBarThemeContextValue | null>(null);

interface ThickSliderProps {
  id: string;
  label?: string;
  labelClassName?: string;
  value: number;
  min: number;
  max: number;
  fillColor: string;
  thumbColor: string;
  dotColor: string;
  displayValue: string;
  ariaLabel: string;
  onChange: (next: number) => void;
}

const ThickMaterialSlider: React.FC<ThickSliderProps> = ({
  id,
  label,
  labelClassName,
  value,
  min,
  max,
  fillColor,
  thumbColor,
  dotColor,
  displayValue,
  ariaLabel,
  onChange,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const ratio = max > min ? (value - min) / (max - min) : 0;
  const pct = Math.max(0, Math.min(100, ratio * 100));

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const clampedRatio = Math.max(
        0,
        Math.min(1, (clientX - rect.left) / rect.width)
      );
      onChange(Math.round(min + clampedRatio * (max - min)));
    },
    [max, min, onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(Math.min(max, value + step));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(Math.max(min, value - step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(min);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(max);
    }
  };

  return (
    <div className="flex items-center gap-3 select-none">
      {label ? (
        <span
          className={`w-4 text-xs sm:text-sm font-extrabold shrink-0 ${labelClassName || 'text-slate-300'}`}
        >
          {label}
        </span>
      ) : null}

      <div
        ref={trackRef}
        id={id}
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className="relative flex-1 h-9 flex items-center cursor-pointer touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-full"
      >
        {/* Left active fill track */}
        <div
          className="h-3.5 rounded-l-full rounded-r-[3px] transition-[background-color] duration-75"
          style={{
            width: `calc(${pct}% - 6px)`,
            minWidth: pct > 0 ? '6px' : '0px',
            backgroundColor: fillColor,
            display: pct <= 0 ? 'none' : undefined,
          }}
        />

        {/* Crisp gap */}
        <div className="w-[5px] shrink-0" style={{ display: pct <= 0 ? 'none' : undefined }} />

        {/* Vertical bar thumb (Material 3 style) */}
        <div
          className="w-[4.5px] h-7 rounded-full shrink-0 shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
          style={{ backgroundColor: thumbColor }}
        />

        {/* Crisp gap */}
        <div className="w-[5px] shrink-0" style={{ display: pct >= 100 ? 'none' : undefined }} />

        {/* Right inactive track */}
        <div
          className="flex-1 h-3.5 rounded-r-full rounded-l-[3px] bg-[#3C3847] relative overflow-hidden"
          style={{ display: pct >= 100 ? 'none' : undefined }}
        >
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: dotColor }}
          />
        </div>
      </div>

      {label ? (
        <span className="w-8 text-right text-xs sm:text-sm font-bold font-mono-tabular text-slate-200 shrink-0">
          {displayValue}
        </span>
      ) : null}
    </div>
  );
};

export const TopBarThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [themes, setThemes] = useState<ThemeStoreMap>(() => loadSavedThemes());
  const [activeTarget, setActiveTarget] = useState<ActivePickerTarget | null>(
    null
  );
  const [draft, setDraft] = useState<TopBarColorConfig>(DEFAULT_DRAFT_COLOR);
  const [codeInput, setCodeInput] = useState('242, 108, 54');
  const [inputError, setInputError] = useState(false);
  const [copied, setCopied] = useState(false);

  const getTheme = useCallback(
    (barKey: string): TopBarColorConfig | null => themes[barKey] ?? null,
    [themes]
  );

  const setTheme = useCallback((barKey: string, next: TopBarColorConfig) => {
    const clean: TopBarColorConfig = {
      r: clampByte(next.r),
      g: clampByte(next.g),
      b: clampByte(next.b),
      intensity: clampIntensity(next.intensity),
    };
    setThemes((prev) => {
      const updated = { ...prev, [barKey]: clean };
      persistThemes(updated);
      return updated;
    });
  }, []);

  const resetTheme = useCallback((barKey: string) => {
    setThemes((prev) => {
      if (!(barKey in prev)) return prev;
      const updated = { ...prev };
      delete updated[barKey];
      persistThemes(updated);
      return updated;
    });
  }, []);

  const openPicker = useCallback(
    (target: ActivePickerTarget) => {
      const existing = themes[target.barKey] ?? DEFAULT_DRAFT_COLOR;
      setDraft(existing);
      setCodeInput(`${existing.r}, ${existing.g}, ${existing.b}`);
      setInputError(false);
      setCopied(false);
      setActiveTarget(target);
    },
    [themes]
  );

  const closePicker = useCallback(() => {
    setActiveTarget(null);
  }, []);

  useEffect(() => {
    if (!activeTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePicker();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTarget, closePicker]);

  const applyDraft = useCallback(
    (next: TopBarColorConfig, syncInput = true) => {
      const clean: TopBarColorConfig = {
        r: clampByte(next.r),
        g: clampByte(next.g),
        b: clampByte(next.b),
        intensity: clampIntensity(next.intensity),
      };
      setDraft(clean);
      if (syncInput) {
        setCodeInput(`${clean.r}, ${clean.g}, ${clean.b}`);
        setInputError(false);
      }
      if (activeTarget) {
        setTheme(activeTarget.barKey, clean);
      }
    },
    [activeTarget, setTheme]
  );

  const handleCodeChange = (raw: string) => {
    setCodeInput(raw);
    const parsed = parseColorInput(raw);
    if (parsed) {
      setInputError(false);
      applyDraft({ ...draft, ...parsed }, false);
    } else {
      setInputError(raw.trim().length > 0);
    }
  };

  const handleCopyColor = async () => {
    const text = `rgb(${draft.r}, ${draft.g}, ${draft.b})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const handleResetActive = () => {
    if (!activeTarget) return;
    resetTheme(activeTarget.barKey);
    setDraft(DEFAULT_DRAFT_COLOR);
    setCodeInput(
      `${DEFAULT_DRAFT_COLOR.r}, ${DEFAULT_DRAFT_COLOR.g}, ${DEFAULT_DRAFT_COLOR.b}`
    );
    setInputError(false);
  };

  const ctxValue = useMemo<TopBarThemeContextValue>(
    () => ({ themes, getTheme, setTheme, resetTheme, openPicker }),
    [themes, getTheme, setTheme, resetTheme, openPicker]
  );

  const previewStyle = buildTopBarStyle(draft);

  return (
    <TopBarThemeContext.Provider value={ctxValue}>
      {children}

      {activeTarget && (
        <RgbPickerDialogFrame
          dialogLabel="Top Bar Color Theme Picker"
          title="Top Bar Color"
          subtitle={activeTarget.barLabel}
          previewTitle={activeTarget.previewTitle}
          previewStyle={previewStyle}
          draft={draft}
          codeInput={codeInput}
          inputError={inputError}
          copied={copied}
          usePresetIntensity
          onCodeChange={handleCodeChange}
          onCopyColor={handleCopyColor}
          onApplyDraft={applyDraft}
          onReset={handleResetActive}
          onClose={closePicker}
        />
      )}
    </TopBarThemeContext.Provider>
  );
};

interface RgbPickerDialogFrameProps {
  dialogLabel: string;
  title: string;
  subtitle: string;
  previewTitle: string;
  previewStyle?: React.CSSProperties;
  draft: TopBarColorConfig;
  codeInput: string;
  inputError: boolean;
  copied: boolean;
  usePresetIntensity: boolean;
  onCodeChange: (raw: string) => void;
  onCopyColor: () => void;
  onApplyDraft: (next: TopBarColorConfig, syncInput?: boolean) => void;
  onReset: () => void;
  onClose: () => void;
}

const RgbPickerDialogFrame: React.FC<RgbPickerDialogFrameProps> = ({
  dialogLabel,
  title,
  subtitle,
  previewTitle,
  previewStyle,
  draft,
  codeInput,
  inputError,
  copied,
  usePresetIntensity,
  onCodeChange,
  onCopyColor,
  onApplyDraft,
  onReset,
  onClose,
}) => {
  const currentHex = rgbToHex(draft.r, draft.g, draft.b);
  const uid = React.useId();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={dialogLabel}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 z-[160] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] rounded-3xl bg-[#1A1A1D] border border-white/12 shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden text-slate-100 my-auto"
      >
        {/* Header Row */}
        <div className="px-4 sm:px-6 py-4 flex items-center justify-between gap-3 border-b border-white/8">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-10 h-10 rounded-xl border border-white/15 flex items-center justify-center shrink-0 shadow-inner"
              style={{
                backgroundColor: `rgba(${draft.r}, ${draft.g}, ${draft.b}, 0.35)`,
              }}
            >
              <Palette className="w-5 h-5 text-white" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white leading-tight truncate">
                {title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 truncate">
                {subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close color picker"
            className="w-9 h-9 rounded-full hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 space-y-5">
          {/* Live Preview Banner */}
          <div
            className="w-full rounded-2xl px-4 py-3.5 border border-white/15 flex items-center justify-between gap-3 transition-colors duration-150"
            style={previewStyle}
          >
            <span className="text-sm sm:text-base font-extrabold tracking-wide uppercase truncate">
              {previewTitle}
            </span>
            <span className="text-xs sm:text-sm font-mono-tabular font-semibold opacity-95 whitespace-nowrap shrink-0">
              rgb({draft.r}, {draft.g}, {draft.b}) · {draft.intensity}%
            </span>
          </div>

          {/* RGB / HEX Color Code Input */}
          <div className="relative">
            <label
              htmlFor={`${uid}-rgb-input`}
              className="absolute -top-2.5 left-3.5 px-1.5 bg-[#1A1A1D] text-xs font-semibold text-slate-300"
            >
              RGB or HEX Color Code
            </label>
            <div
              className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 bg-transparent transition-colors ${
                inputError
                  ? 'border-rose-400/80'
                  : 'border-white/30 focus-within:border-white/70'
              }`}
            >
              <input
                id={`${uid}-rgb-input`}
                type="text"
                value={codeInput}
                onChange={(e) => onCodeChange(e.target.value)}
                placeholder="242, 108, 54  ya  #F26C36"
                className="flex-1 min-w-0 bg-transparent text-base sm:text-lg font-medium text-white font-mono-tabular focus:outline-none placeholder:text-slate-500"
              />

              {/* Native Spectrum Color Wheel Trigger */}
              <label
                title="Pick any color"
                className="relative w-9 h-9 rounded-xl border border-white/25 cursor-pointer shrink-0 overflow-hidden shadow-sm hover:scale-105 transition-transform"
                style={{ backgroundColor: currentHex }}
              >
                <input
                  type="color"
                  aria-label="Pick custom color from wheel"
                  value={currentHex}
                  onChange={(e) => {
                    const parsed = parseColorInput(e.target.value);
                    if (parsed) {
                      onApplyDraft({
                        ...draft,
                        ...parsed,
                        intensity: usePresetIntensity ? draft.intensity : 100,
                      });
                    }
                  }}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={onCopyColor}
                title="Copy RGB code"
                aria-label="Copy RGB color code"
                className="w-9 h-9 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-slate-200 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
            <div className="flex items-center justify-between px-1 mt-1">
              <span className="text-[11px] text-slate-400">
                {inputError
                  ? 'Valid RGB (e.g. 242, 108, 54) ya HEX (#F26C36) daalein'
                  : 'R, G, B ya #HEX type karein ya swatch par tap karein'}
              </span>
              <span className="text-[11px] font-mono-tabular font-semibold text-slate-300">
                {currentHex}
              </span>
            </div>
          </div>

          {/* R / G / B Sliders */}
          <div className="space-y-3">
            <ThickMaterialSlider
              id={`${uid}-slider-r`}
              label="R"
              labelClassName="text-rose-400"
              value={draft.r}
              min={0}
              max={255}
              fillColor="#EF4444"
              thumbColor="#F87171"
              dotColor="#EF4444"
              displayValue={String(draft.r)}
              ariaLabel="Red channel"
              onChange={(r) => onApplyDraft({ ...draft, r })}
            />
            <ThickMaterialSlider
              id={`${uid}-slider-g`}
              label="G"
              labelClassName="text-emerald-400"
              value={draft.g}
              min={0}
              max={255}
              fillColor="#10B981"
              thumbColor="#34D399"
              dotColor="#10B981"
              displayValue={String(draft.g)}
              ariaLabel="Green channel"
              onChange={(g) => onApplyDraft({ ...draft, g })}
            />
            <ThickMaterialSlider
              id={`${uid}-slider-b`}
              label="B"
              labelClassName="text-blue-400"
              value={draft.b}
              min={0}
              max={255}
              fillColor="#3B82F6"
              thumbColor="#60A5FA"
              dotColor="#3B82F6"
              displayValue={String(draft.b)}
              ariaLabel="Blue channel"
              onChange={(b) => onApplyDraft({ ...draft, b })}
            />
          </div>

          {/* Color Intensity Slider + Percentage Quick Buttons */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-white">
                Color Intensity
              </span>
              <span className="text-sm font-bold font-mono-tabular text-slate-200">
                {draft.intensity}%
              </span>
            </div>

            <ThickMaterialSlider
              id={`${uid}-slider-intensity`}
              value={draft.intensity}
              min={0}
              max={100}
              fillColor={currentHex}
              thumbColor="#FFFFFF"
              dotColor={currentHex}
              displayValue={`${draft.intensity}%`}
              ariaLabel="Color intensity percentage"
              onChange={(intensity) => onApplyDraft({ ...draft, intensity })}
            />

            <div className="grid grid-cols-5 gap-2">
              {INTENSITY_STEPS.map((step) => {
                const isActive = draft.intensity === step;
                return (
                  <button
                    key={step}
                    type="button"
                    onClick={() => onApplyDraft({ ...draft, intensity: step })}
                    className={`min-h-[40px] rounded-xl border text-xs sm:text-sm font-bold font-mono-tabular transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-950 border-white shadow-sm'
                        : 'bg-white/[0.04] hover:bg-white/[0.1] border-white/18 text-slate-200'
                    }`}
                  >
                    {step}%
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Presets */}
          <div className="space-y-2.5">
            <div className="text-sm font-extrabold text-white">
              Quick Presets
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {QUICK_PRESETS.map((preset) => {
                const swatchHex = rgbToHex(preset.r, preset.g, preset.b);
                const isSelected =
                  draft.r === preset.r &&
                  draft.g === preset.g &&
                  draft.b === preset.b;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.name}
                    aria-label={`Apply ${preset.name} preset`}
                    aria-pressed={isSelected}
                    onClick={() =>
                      onApplyDraft({
                        r: preset.r,
                        g: preset.g,
                        b: preset.b,
                        intensity: usePresetIntensity ? preset.intensity : 100,
                      })
                    }
                    className={`h-9 rounded-xl border flex items-center justify-center transition-transform cursor-pointer active:scale-90 ${
                      isSelected
                        ? 'border-white ring-2 ring-white/60 scale-105'
                        : 'border-white/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatchHex }}
                  >
                    {isSelected && (
                      <Check
                        className="w-4 h-4 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] stroke-[3]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-4 border-t border-white/10 flex items-center justify-between gap-3 bg-[#151518]">
          <button
            type="button"
            onClick={onReset}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-7 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-950 text-sm font-extrabold cursor-pointer transition-colors active:scale-95 shadow-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export interface RgbColorPickerDialogProps {
  isOpen: boolean;
  label: string;
  subtitle?: string;
  value: string;
  fallbackHex?: string;
  resetValue?: string;
  onChange: (nextHex: string) => void;
  onClose: () => void;
}

export const RgbColorPickerDialog: React.FC<RgbColorPickerDialogProps> = ({
  isOpen,
  label,
  subtitle = 'RGB Color & Intensity Picker',
  value,
  fallbackHex = '#F26C36',
  resetValue = '',
  onChange,
  onClose,
}) => {
  const resolveDraftFromValue = useCallback(
    (rawVal: string): TopBarColorConfig => {
      const parsed = parseColorInput(rawVal) || parseColorInput(fallbackHex);
      if (parsed) {
        return { r: parsed.r, g: parsed.g, b: parsed.b, intensity: 100 };
      }
      return { ...DEFAULT_DRAFT_COLOR, intensity: 100 };
    },
    [fallbackHex]
  );

  const [draft, setDraft] = useState<TopBarColorConfig>(() =>
    resolveDraftFromValue(value)
  );
  const [codeInput, setCodeInput] = useState('');
  const [inputError, setInputError] = useState(false);
  const [copied, setCopied] = useState(false);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const init = resolveDraftFromValue(value);
      setDraft(init);
      setCodeInput(`${init.r}, ${init.g}, ${init.b}`);
      setInputError(false);
      setCopied(false);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, value, resolveDraftFromValue]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose]);

  const applyDraft = useCallback(
    (next: TopBarColorConfig, syncInput = true) => {
      const clean: TopBarColorConfig = {
        r: clampByte(next.r),
        g: clampByte(next.g),
        b: clampByte(next.b),
        intensity: clampIntensity(next.intensity),
      };
      setDraft(clean);
      if (syncInput) {
        setCodeInput(`${clean.r}, ${clean.g}, ${clean.b}`);
        setInputError(false);
      }
      const eff = blendRgbWithDarkBase(
        clean.r,
        clean.g,
        clean.b,
        clean.intensity
      );
      onChange(rgbToHex(eff.r, eff.g, eff.b));
    },
    [onChange]
  );

  const handleCodeChange = (raw: string) => {
    setCodeInput(raw);
    const parsed = parseColorInput(raw);
    if (parsed) {
      setInputError(false);
      applyDraft({ ...draft, ...parsed, intensity: 100 }, false);
    } else {
      setInputError(raw.trim().length > 0);
    }
  };

  const handleCopyColor = async () => {
    const eff = blendRgbWithDarkBase(
      draft.r,
      draft.g,
      draft.b,
      draft.intensity
    );
    const text = `rgb(${eff.r}, ${eff.g}, ${eff.b})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const handleReset = () => {
    onChange(resetValue);
    const resetTarget =
      parseColorInput(resetValue) || parseColorInput(fallbackHex);
    const init: TopBarColorConfig = resetTarget
      ? { ...resetTarget, intensity: 100 }
      : { ...DEFAULT_DRAFT_COLOR, intensity: 100 };
    setDraft(init);
    setCodeInput(`${init.r}, ${init.g}, ${init.b}`);
    setInputError(false);
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <RgbPickerDialogFrame
      dialogLabel={`${label} RGB Color Picker`}
      title={label}
      subtitle={subtitle}
      previewTitle={label}
      previewStyle={buildSolidColorPreviewStyle(draft)}
      draft={draft}
      codeInput={codeInput}
      inputError={inputError}
      copied={copied}
      usePresetIntensity={false}
      onCodeChange={handleCodeChange}
      onCopyColor={handleCopyColor}
      onApplyDraft={applyDraft}
      onReset={handleReset}
      onClose={onClose}
    />,
    document.body
  );
};

export interface RgbColorTriggerProps {
  label: string;
  subtitle?: string;
  value: string;
  fallbackHex?: string;
  resetValue?: string;
  placeholder?: string;
  compact?: boolean;
  onChange: (nextHex: string) => void;
}

export const RgbColorTrigger: React.FC<RgbColorTriggerProps> = ({
  label,
  subtitle = 'RGB Color & Intensity',
  value,
  fallbackHex = '#111C3D',
  resetValue = '',
  placeholder = 'Default',
  compact = false,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const parsed = parseColorInput(value);
  const displaySwatch = value.trim() || fallbackHex;
  const rgbText = parsed
    ? `rgb(${parsed.r}, ${parsed.g}, ${parsed.b})`
    : placeholder;

  return (
    <div
      className={`rounded-xl bg-[#080D1B] border border-white/10 ${
        compact ? 'p-2 space-y-1' : 'p-2.5 space-y-1.5'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[11px] font-bold text-slate-300 truncate">
          {label}
        </span>
        {value && value !== resetValue && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange(resetValue);
            }}
            className="text-[10px] font-bold text-amber-300 hover:underline cursor-pointer shrink-0"
          >
            Reset
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(true);
        }}
        aria-label={`Change ${label} RGB Color`}
        className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[#111936] hover:bg-[#17234B] border border-white/15 hover:border-amber-400/50 transition-colors cursor-pointer text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="w-5 h-5 rounded-md border border-white/25 shrink-0 shadow-sm"
            style={{ backgroundColor: displaySwatch }}
          />
          <span className="text-[10.5px] font-mono-tabular font-semibold text-slate-100 truncate">
            {rgbText}
          </span>
        </div>
        <Palette className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
      </button>

      <RgbColorPickerDialog
        isOpen={isOpen}
        label={label}
        subtitle={subtitle}
        value={value}
        fallbackHex={fallbackHex}
        resetValue={resetValue}
        onChange={onChange}
        onClose={() => setIsOpen(false)}
      />
    </div>
  );
};

export function useTopBarTheme(barKey: string): {
  theme: TopBarColorConfig | null;
  headerStyle: React.CSSProperties | undefined;
} {
  const ctx = useContext(TopBarThemeContext);
  const theme = ctx ? ctx.getTheme(barKey) : null;
  const headerStyle = useMemo(() => buildTopBarStyle(theme), [theme]);
  return { theme, headerStyle };
}

export function useTopBarThemeController(): TopBarThemeContextValue | null {
  return useContext(TopBarThemeContext);
}

interface BarFloatingPos {
  x: number;
  y: number;
}

function getBarColorPosKey(barKey: string): string {
  return `bhartea_topbar_color_pos_${barKey}_v1`;
}

function loadBarColorPos(barKey: string): BarFloatingPos | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(getBarColorPosKey(barKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BarFloatingPos>;
    if (
      typeof parsed?.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed?.y === 'number' &&
      Number.isFinite(parsed.y)
    ) {
      return { x: Math.round(parsed.x), y: Math.round(parsed.y) };
    }
    return null;
  } catch {
    return null;
  }
}

function saveBarColorPos(barKey: string, pos: BarFloatingPos): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(getBarColorPosKey(barKey), JSON.stringify(pos));
  } catch {
    // Ignore storage quota errors
  }
}

function getSafeHeaderBounds(
  headerEl: HTMLElement,
  btnEl: HTMLElement
) {
  const headerRect = headerEl.getBoundingClientRect();
  const scaleX = headerEl.offsetWidth ? headerRect.width / headerEl.offsetWidth : 1;
  const scaleY = headerEl.offsetHeight ? headerRect.height / headerEl.offsetHeight : 1;
  const bw = (btnEl.offsetWidth || 36) * scaleX;
  const bh = (btnEl.offsetHeight || 36) * scaleY;
  const padX = 4;
  const padY = 2;

  const vpWidth =
    typeof window !== 'undefined' ? window.innerWidth : headerRect.right;
  const minVPX = Math.max(headerRect.left + padX, padX);
  const maxVPX = Math.max(
    minVPX,
    Math.min(headerRect.right - bw - padX, vpWidth - bw - padX)
  );
  const minVPY = headerRect.top + padY;
  const maxVPY = Math.max(minVPY, headerRect.bottom - bh - padY);

  return {
    headerRect,
    scaleX: scaleX || 1,
    scaleY: scaleY || 1,
    minVPX,
    maxVPX,
    minVPY,
    maxVPY,
  };
}

interface TopBarColorButtonProps {
  barKey: string;
  barLabel: string;
  previewTitle?: string;
  className?: string;
}

export const TopBarColorButton: React.FC<TopBarColorButtonProps> = ({
  barKey,
  barLabel,
  previewTitle,
  className,
}) => {
  const ctx = useContext(TopBarThemeContext);
  const [adminEnabled, setAdminEnabled] = useState(() =>
    loadAdminFloatingEnabled()
  );
  const [pos, setPos] = useState<BarFloatingPos | null>(() =>
    loadBarColorPos(barKey)
  );
  const [offset, setOffset] = useState<{ dx: number; dy: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const btnRef = useRef<HTMLButtonElement | null>(null);
  const latestPosRef = useRef<BarFloatingPos | null>(pos);
  const offsetRef = useRef<{ dx: number; dy: number } | null>(offset);
  const suppressClickRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    originVPX: number;
    originVPY: number;
    natLeft: number;
    natTop: number;
    scaleX: number;
    scaleY: number;
    didMove: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    originVPX: 0,
    originVPY: 0,
    natLeft: 0,
    natTop: 0,
    scaleX: 1,
    scaleY: 1,
    didMove: false,
  });

  offsetRef.current = offset;

  useEffect(() => {
    const handleToggle = (ev: Event) => {
      const customEv = ev as CustomEvent<boolean>;
      if (typeof customEv.detail === 'boolean') {
        setAdminEnabled(customEv.detail);
      } else {
        setAdminEnabled(loadAdminFloatingEnabled());
      }
    };
    const handleStorage = (ev: StorageEvent) => {
      if (ev.key === GLOBAL_ADMIN_FLOATING_ENABLED_KEY) {
        setAdminEnabled(loadAdminFloatingEnabled());
      }
    };
    window.addEventListener(GLOBAL_ADMIN_FLOATING_EVENT, handleToggle);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(GLOBAL_ADMIN_FLOATING_EVENT, handleToggle);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    const loaded = loadBarColorPos(barKey);
    setPos(loaded);
    latestPosRef.current = loaded;
    setOffset(null);
    offsetRef.current = null;
  }, [barKey]);

  // Keep the button strictly inside its <header> and the horizontal viewport using transforms
  // (never collapsing flex/absolute wrapper divs or drifting off-screen).
  useEffect(() => {
    if (!adminEnabled || isDragging) return;
    if (typeof window === 'undefined') return;

    const btnEl = btnRef.current;
    const headerEl = btnEl?.closest('header') as HTMLElement | null;
    if (!btnEl || !headerEl) return;

    const reclamp = () => {
      if (!btnEl.isConnected || !headerEl.isConnected) return;
      const bounds = getSafeHeaderBounds(headerEl, btnEl);
      if (bounds.headerRect.width <= 0 || bounds.headerRect.height <= 0) return;

      const btnRect = btnEl.getBoundingClientRect();
      const curDx = offsetRef.current?.dx ?? 0;
      const curDy = offsetRef.current?.dy ?? 0;
      const natLeft = btnRect.left - curDx * bounds.scaleX;
      const natTop = btnRect.top - curDy * bounds.scaleY;

      let targetVPX = natLeft;
      let targetVPY = natTop;

      if (pos) {
        const desiredVPX = bounds.headerRect.left + pos.x * bounds.scaleX;
        const desiredVPY = bounds.headerRect.top + pos.y * bounds.scaleY;
        targetVPX = Math.min(bounds.maxVPX, Math.max(bounds.minVPX, desiredVPX));
        targetVPY = Math.min(bounds.maxVPY, Math.max(bounds.minVPY, desiredVPY));
      } else {
        targetVPX = Math.min(bounds.maxVPX, Math.max(bounds.minVPX, natLeft));
        targetVPY = Math.min(bounds.maxVPY, Math.max(bounds.minVPY, natTop));
      }

      const nextDx = Math.round((targetVPX - natLeft) / bounds.scaleX);
      const nextDy = Math.round((targetVPY - natTop) / bounds.scaleY);

      if (!pos && nextDx === 0 && nextDy === 0) {
        if (offsetRef.current !== null) {
          offsetRef.current = null;
          setOffset(null);
        }
        return;
      }

      const prevOff = offsetRef.current;
      if (!prevOff || prevOff.dx !== nextDx || prevOff.dy !== nextDy) {
        const nextOff = { dx: nextDx, dy: nextDy };
        offsetRef.current = nextOff;
        setOffset(nextOff);
      }

      if (pos) {
        const safePos: BarFloatingPos = {
          x: Math.round((targetVPX - bounds.headerRect.left) / bounds.scaleX),
          y: Math.round((targetVPY - bounds.headerRect.top) / bounds.scaleY),
        };
        latestPosRef.current = safePos;
      }
    };

    const rafId = window.requestAnimationFrame(reclamp);
    window.addEventListener('resize', reclamp);
    window.addEventListener('orientationchange', reclamp);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', reclamp);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(reclamp);
      ro.observe(headerEl);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', reclamp);
      window.removeEventListener('orientationchange', reclamp);
      vv?.removeEventListener('resize', reclamp);
      ro?.disconnect();
    };
  }, [adminEnabled, pos, barKey, isDragging]);

  if (!adminEnabled || !ctx) return null;

  const activeColor = ctx.getTheme(barKey);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const btnEl = e.currentTarget;
    const headerEl = btnEl.closest('header') as HTMLElement | null;
    if (!headerEl) return;

    const bounds = getSafeHeaderBounds(headerEl, btnEl);
    const btnRect = btnEl.getBoundingClientRect();
    const curDx = offsetRef.current?.dx ?? 0;
    const curDy = offsetRef.current?.dy ?? 0;
    const natLeft = btnRect.left - curDx * bounds.scaleX;
    const natTop = btnRect.top - curDy * bounds.scaleY;

    btnEl.setPointerCapture(e.pointerId);
    suppressClickRef.current = false;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originVPX: btnRect.left,
      originVPY: btnRect.top,
      natLeft,
      natTop,
      scaleX: bounds.scaleX,
      scaleY: bounds.scaleY,
      didMove: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.didMove && Math.hypot(dx, dy) > 5) {
      drag.didMove = true;
    }

    if (drag.didMove) {
      const btnEl = e.currentTarget;
      const headerEl = btnEl.closest('header') as HTMLElement | null;
      if (!headerEl) return;

      const bounds = getSafeHeaderBounds(headerEl, btnEl);
      const targetVPX = Math.min(
        bounds.maxVPX,
        Math.max(bounds.minVPX, drag.originVPX + dx)
      );
      const targetVPY = Math.min(
        bounds.maxVPY,
        Math.max(bounds.minVPY, drag.originVPY + dy)
      );

      const nextOff = {
        dx: Math.round((targetVPX - drag.natLeft) / bounds.scaleX),
        dy: Math.round((targetVPY - drag.natTop) / bounds.scaleY),
      };
      const nextPos: BarFloatingPos = {
        x: Math.round((targetVPX - bounds.headerRect.left) / bounds.scaleX),
        y: Math.round((targetVPY - bounds.headerRect.top) / bounds.scaleY),
      };

      offsetRef.current = nextOff;
      latestPosRef.current = nextPos;
      setOffset(nextOff);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== e.pointerId) return;

    const moved = drag.didMove;
    dragRef.current.pointerId = null;
    dragRef.current.didMove = false;
    setIsDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
      if (latestPosRef.current) {
        setPos(latestPosRef.current);
        saveBarColorPos(barKey, latestPosRef.current);
      }
    }
  };

  const transformStyle: React.CSSProperties = {
    zIndex: 50,
    ...(offset || isDragging
      ? {
          transform: `translate3d(${offset?.dx ?? 0}px, ${offset?.dy ?? 0}px, 0)${
            isDragging ? ' scale(1.08)' : ''
          }`,
        }
      : {}),
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClick={(e) => {
        e.stopPropagation();
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          return;
        }
        ctx.openPicker({
          barKey,
          barLabel,
          previewTitle: previewTitle || barLabel,
        });
      }}
      style={transformStyle}
      title={`Change ${barLabel} Color (Drag anywhere on top bar)`}
      aria-label={`Change ${barLabel} Color (drag on top bar to reposition)`}
      className={`${
        className ||
        'relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#111936]/95 hover:bg-[#1A254E] border border-amber-400/55 hover:border-amber-300 shadow-[0_4px_14px_rgba(0,0,0,0.55),0_0_10px_rgba(251,191,36,0.2)] text-slate-100 hover:text-white flex items-center justify-center transition-[background-color,color,box-shadow] duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400'
      } touch-none select-none cursor-grab active:cursor-grabbing ${
        isDragging ? 'ring-2 ring-amber-300/80 z-50' : ''
      }`}
    >
      <Palette className="w-4 h-4 sm:w-[18px] sm:h-[18px] stroke-[2.2]" aria-hidden="true" />
      {activeColor && (
        <span
          aria-hidden="true"
          className="absolute bottom-1 right-1 w-2 h-2 rounded-full ring-1 ring-black/80"
          style={{
            backgroundColor: `rgb(${activeColor.r}, ${activeColor.g}, ${activeColor.b})`,
          }}
        />
      )}
    </button>
  );
};
