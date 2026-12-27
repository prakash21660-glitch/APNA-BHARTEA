import { GripVertical, ShieldCheck } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';

export const GLOBAL_ADMIN_FLOATING_ENABLED_KEY =
  'bhartea_global_admin_floating_enabled_v2';
export const GLOBAL_ADMIN_FLOATING_EVENT = 'bhartea-admin-floating-toggle';
export const ADMIN_PANEL_PIN_MAX_LENGTH = 20;
export const ADMIN_PANEL_DEFAULT_PIN = '1233';

export function verifyAdminPanelPin(inputPin: string): boolean {
  const cleaned = inputPin.replace(/\D/g, '').slice(0, ADMIN_PANEL_PIN_MAX_LENGTH);
  return cleaned.length > 0 && cleaned === ADMIN_PANEL_DEFAULT_PIN;
}

export function loadAdminFloatingEnabled(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const raw = window.localStorage.getItem(GLOBAL_ADMIN_FLOATING_ENABLED_KEY);
    if (raw === null) return false;
    return raw === 'true';
  } catch {
    return false;
  }
}

export function saveAdminFloatingEnabled(enabled: boolean): boolean {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        GLOBAL_ADMIN_FLOATING_ENABLED_KEY,
        enabled ? 'true' : 'false'
      );
      window.dispatchEvent(
        new CustomEvent<boolean>(GLOBAL_ADMIN_FLOATING_EVENT, {
          detail: enabled,
        })
      );
    }
  } catch {
    // Ignore storage/event errors
  }
  return enabled;
}

export function useAdminFloatingEnabled(): [
  boolean,
  (next: boolean) => void,
] {
  const [enabled, setEnabled] = useState<boolean>(() =>
    loadAdminFloatingEnabled()
  );

  useEffect(() => {
    const handleCustom = (ev: Event) => {
      const customEv = ev as CustomEvent<boolean>;
      if (typeof customEv.detail === 'boolean') {
        setEnabled(customEv.detail);
      } else {
        setEnabled(loadAdminFloatingEnabled());
      }
    };
    const handleStorage = (ev: StorageEvent) => {
      if (ev.key === GLOBAL_ADMIN_FLOATING_ENABLED_KEY) {
        setEnabled(loadAdminFloatingEnabled());
      }
    };
    window.addEventListener(GLOBAL_ADMIN_FLOATING_EVENT, handleCustom);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(GLOBAL_ADMIN_FLOATING_EVENT, handleCustom);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const update = useCallback((next: boolean) => {
    saveAdminFloatingEnabled(next);
    setEnabled(next);
  }, []);

  return [enabled, update];
}

interface FloatingPos {
  x: number;
  y: number;
}

function clampPosition(
  pos: FloatingPos,
  width: number,
  height: number
): FloatingPos {
  if (typeof window === 'undefined') return pos;
  const margin = 8;
  const maxX = Math.max(margin, window.innerWidth - width - margin);
  const maxY = Math.max(margin, window.innerHeight - height - margin);
  return {
    x: Math.min(maxX, Math.max(margin, Math.round(pos.x))),
    y: Math.min(maxY, Math.max(margin, Math.round(pos.y))),
  };
}

function loadFloatingPos(
  storageKey: string,
  defaultBottomOffset: number
): FloatingPos {
  const fallback: FloatingPos =
    typeof window !== 'undefined'
      ? {
          x: Math.max(12, window.innerWidth - 172),
          y: Math.max(76, window.innerHeight - defaultBottomOffset),
        }
      : { x: 16, y: 120 };

  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<FloatingPos>;
    if (
      typeof parsed?.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed?.y === 'number' &&
      Number.isFinite(parsed.y)
    ) {
      return clampPosition({ x: parsed.x, y: parsed.y }, 168, 52);
    }
    return fallback;
  } catch {
    return fallback;
  }
}

interface FloatingSectionAdminButtonProps {
  sectionKey: string;
  panelName: string;
  defaultPanelName: string;
  isScheduleActive?: boolean;
  defaultBottomOffset?: number;
  onOpen: () => void;
}

export const FloatingSectionAdminButton: React.FC<
  FloatingSectionAdminButtonProps
> = ({
  sectionKey,
  panelName,
  defaultPanelName,
  isScheduleActive = true,
  defaultBottomOffset = 148,
  onOpen,
}) => {
  const [globalAdminEnabled] = useAdminFloatingEnabled();
  const storageKey = `bhartea_admin_fab_pos_${sectionKey}_v1`;
  const [pos, setPos] = useState<FloatingPos>(() =>
    loadFloatingPos(storageKey, defaultBottomOffset)
  );
  const [isDragging, setIsDragging] = useState(false);

  const btnRef = useRef<HTMLButtonElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    didMove: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    didMove: false,
  });

  useEffect(() => {
    setPos(loadFloatingPos(storageKey, defaultBottomOffset));
  }, [storageKey, defaultBottomOffset]);

  // Keep button safely inside viewport when screen rotates or resizes
  useEffect(() => {
    const reclamp = () => {
      const el = btnRef.current;
      const w = el?.offsetWidth || 168;
      const h = el?.offsetHeight || 52;
      setPos((prev) => clampPosition(prev, w, h));
    };
    window.addEventListener('resize', reclamp);
    return () => window.removeEventListener('resize', reclamp);
  }, []);

  if (!globalAdminEnabled) return null;

  const displayName = panelName.trim() || defaultPanelName;

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      didMove: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.didMove && Math.hypot(dx, dy) > 6) {
      drag.didMove = true;
    }

    if (drag.didMove) {
      const w = e.currentTarget.offsetWidth || 168;
      const h = e.currentTarget.offsetHeight || 52;
      const next = clampPosition(
        { x: drag.originX + dx, y: drag.originY + dy },
        w,
        h
      );
      setPos(next);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (drag.pointerId !== e.pointerId) return;

    const moved = drag.didMove;
    dragStateRef.current.pointerId = null;
    dragStateRef.current.didMove = false;
    setIsDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (moved) {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(pos));
      } catch {
        // Ignore storage errors
      }
    } else {
      onOpen();
    }
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
      }}
      aria-label={`Open ${displayName} Admin Panel (drag to move)`}
      title="Drag karke kahin bhi rakhein · Tap karke Admin Panel kholein"
      className={`fixed z-[85] touch-none select-none flex items-center gap-1.5 pl-1.5 pr-3 py-1.5 rounded-2xl bg-[#0D1630]/95 backdrop-blur-md border border-amber-400/65 shadow-[0_8px_24px_rgba(0,0,0,0.65),0_0_16px_rgba(251,191,36,0.22)] text-left cursor-grab active:cursor-grabbing transition-[transform,box-shadow] ${
        isDragging ? 'scale-105 ring-2 ring-amber-300/80' : 'hover:border-amber-300'
      }`}
    >
      <GripVertical
        className="w-3.5 h-3.5 text-slate-400 shrink-0"
        aria-hidden="true"
      />
      <span className="relative w-7 h-7 rounded-xl bg-amber-400/15 border border-amber-400/45 text-amber-300 flex items-center justify-center shrink-0">
        <ShieldCheck className="w-4 h-4" aria-hidden="true" />
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 flex items-center justify-center"
        >
          {isScheduleActive && (
            <span className="animate-red-radiate absolute inset-0 rounded-full bg-emerald-400/70" />
          )}
          <span
            className={`relative w-2 h-2 rounded-full ring-2 ring-[#0D1630] ${
              isScheduleActive ? 'bg-emerald-400' : 'bg-slate-500'
            }`}
          />
        </span>
      </span>
      <span className="min-w-0 max-w-[116px] leading-tight">
        <span className="block text-[8.5px] font-extrabold tracking-[0.12em] uppercase text-amber-300 truncate">
          Admin Panel
        </span>
        <span className="block text-[11.5px] font-extrabold text-white truncate">
          {displayName}
        </span>
      </span>
    </button>
  );
};
