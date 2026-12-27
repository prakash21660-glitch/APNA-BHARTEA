import React, { lazy, useEffect, useState } from 'react';
import swamiVivekanandaImg from '../assets/images/swami_vivekananda_avatar_1796831353827.jpg';
import { isNativePlatformActive } from './apiBase';

interface NetworkInformationLike {
  effectiveType?: 'slow-2g' | '2g' | '3g' | '4g';
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function getConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const nav = navigator as unknown as {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  return nav.connection || nav.mozConnection || nav.webkitConnection;
}

export interface NetworkState {
  isOnline: boolean;
  effectiveType: 'slow-2g' | '2g' | '3g' | '4g';
  saveData: boolean;
  isWeakConnection: boolean;
}

function readNetworkSnapshot(): NetworkState {
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const conn = getConnection();
  const effectiveType = conn?.effectiveType || '4g';
  const saveData = Boolean(conn?.saveData);
  const isWeakConnection =
    !isOnline ||
    saveData ||
    effectiveType === 'slow-2g' ||
    effectiveType === '2g';

  return {
    isOnline,
    effectiveType,
    saveData,
    isWeakConnection,
  };
}

export function useNetworkState(): NetworkState {
  const [state, setState] = useState<NetworkState>(() => readNetworkSnapshot());

  useEffect(() => {
    const sync = () => setState(readNetworkSnapshot());
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    const conn = getConnection();
    conn?.addEventListener?.('change', sync);

    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
      conn?.removeEventListener?.('change', sync);
    };
  }, []);

  return state;
}

/**
 * Wraps React.lazy with automatic retry + offline-friendly fallback card
 * so flaky mobile/2G internet never triggers a blank white screen.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await importer();
    } catch {
      await new Promise((resolve) => window.setTimeout(resolve, 300));
      try {
        return await importer();
      } catch {
        await new Promise((resolve) => window.setTimeout(resolve, 900));
        try {
          return await importer();
        } catch {
        const OfflineChunkFallback: React.FC = () =>
          React.createElement(
            'main',
            {
              className:
                'min-h-[65vh] w-full px-4 py-10 flex items-center justify-center',
            },
            React.createElement(
              'div',
              {
                className:
                  'w-full max-w-md rounded-2xl bg-[#0D1326] border border-amber-400/35 p-6 text-center space-y-3 shadow-xl',
              },
              React.createElement(
                'h2',
                { className: 'text-base font-bold text-amber-300' },
                'Slow or Offline Connection'
              ),
              React.createElement(
                'p',
                { className: 'text-xs sm:text-sm text-slate-300 leading-relaxed' },
                'This screen could not load right now due to weak internet. Check connection and retry, or return to Home.'
              ),
              React.createElement(
                'div',
                { className: 'flex items-center justify-center gap-2.5 pt-1' },
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    onClick: () => window.location.reload(),
                    className:
                      'px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer',
                  },
                  'Retry'
                ),
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    onClick: () => {
                      window.location.href = '/';
                    },
                    className:
                      'px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 font-bold text-xs cursor-pointer',
                  },
                  'Go Home'
                )
              )
            )
          );
        return { default: OfflineChunkFallback as unknown as T };
        }
      }
    }
  });
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export interface OfflineReadinessState {
  isNativeBundled: boolean;
  swOfflineReady: boolean;
  allScreensWarmed: boolean;
  isPreparing: boolean;
  persistentStorage: boolean;
}

const OFFLINE_WARMED_KEY = 'bhartea_offline_warmed_v1';

let offlineReadinessSnapshot: OfflineReadinessState = {
  isNativeBundled: isNativePlatformActive(),
  swOfflineReady:
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    Boolean(navigator.serviceWorker.controller),
  allScreensWarmed: (() => {
    try {
      return (
        typeof window !== 'undefined' &&
        window.localStorage.getItem(OFFLINE_WARMED_KEY) === 'true'
      );
    } catch {
      return false;
    }
  })(),
  isPreparing: false,
  persistentStorage: false,
};

const offlineListeners = new Set<(state: OfflineReadinessState) => void>();

function emitOfflineReadiness(patch: Partial<OfflineReadinessState>) {
  offlineReadinessSnapshot = { ...offlineReadinessSnapshot, ...patch };
  offlineListeners.forEach((listener) => listener(offlineReadinessSnapshot));
}

export function markServiceWorkerOfflineReady() {
  emitOfflineReadiness({ swOfflineReady: true });
}

export async function requestPersistentDeviceStorage(): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.persisted !== 'function'
  ) {
    return false;
  }
  try {
    const alreadyPersisted = await navigator.storage.persisted();
    if (alreadyPersisted) {
      emitOfflineReadiness({ persistentStorage: true });
      return true;
    }
    if (typeof navigator.storage.persist === 'function') {
      const granted = await navigator.storage.persist();
      emitOfflineReadiness({ persistentStorage: granted });
      return granted;
    }
  } catch {
    // Ignore storage permission errors on unsupported browsers
  }
  return false;
}

let activeWarmPromise: Promise<boolean> | null = null;
const prefetchedRoutes = new Set<string>();

export function isLowDataActive(): boolean {
  if (typeof window === 'undefined') return false;
  if (import.meta.env.DEV) return true;
  const conn = getConnection();
  if (
    conn?.saveData ||
    conn?.effectiveType === 'slow-2g' ||
    conn?.effectiveType === '2g'
  ) {
    return true;
  }
  try {
    const raw = window.localStorage.getItem('bhartea_pcm_progress_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as { lowDataMode?: unknown };
      if (typeof parsed.lowDataMode === 'boolean') {
        return parsed.lowDataMode;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return true;
}

export function prefetchRouteView(view: string): void {
  if (
    typeof window === 'undefined' ||
    prefetchedRoutes.has(view) ||
    isLowDataActive()
  ) {
    return;
  }
  prefetchedRoutes.add(view);

  switch (view) {
    case 'test':
      void import('../components/TestView').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'store':
      void import('../components/StoreView').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'subject':
    case 'pyq-subject':
    case 'bookmark':
    case 'analysis':
    case 'history':
    case 'classroom':
    case 'book-detail':
    case 'library':
      void import('../components/UtilityViews').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'chapter':
      void import('../components/ChapterDrillView').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'pyq-chapter':
      void import('../components/PyqChapterView').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'coin-game':
      void import('../components/CoinAverageGameView').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'notes':
      void import('../components/NotesView').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'notifications':
      void import('../components/NotificationsView').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'mentor-11th':
    case 'mentor-12th':
    case 'mentor-dropper':
      void import('../components/MentorTrackPages').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'mentor-post':
      void import('../components/MentorPostView').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'mentor-video':
      void import('../components/MentorVideoView').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'mentor-animation':
      void import('../components/MentorAnimationView').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'mentor-attendance':
      void import('../components/MentorAttendanceView').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    case 'subject-teacher-drive':
      void import('../components/SubjectTeacherDriveModal').catch(() => {
        prefetchedRoutes.delete(view);
      });
      break;
    default:
      break;
  }
}

export function warmEssentialStudyRoutes(isWeakConnection: boolean): void {
  if (isWeakConnection || isLowDataActive()) return;
  prefetchRouteView('subject');
  prefetchRouteView('subject-teacher-drive');
  prefetchRouteView('chapter');
  prefetchRouteView('pyq-chapter');
  window.setTimeout(() => {
    prefetchRouteView('test');
    prefetchRouteView('notes');
  }, 320);
}

export async function prepareAllScreensOffline(): Promise<boolean> {
  if (activeWarmPromise) return activeWarmPromise;

  activeWarmPromise = (async () => {
    emitOfflineReadiness({ isPreparing: true });
    try {
      await requestPersistentDeviceStorage();

      const pause = () =>
        new Promise<void>((resolve) => window.setTimeout(resolve, 350));

      await Promise.allSettled([
        import('../components/QuickMenuDrawer'),
        import('../components/SubjectSideDrawer'),
        import('../components/UtilityViews'),
        import('../components/ChapterDrillView'),
      ]);
      await pause();

      await Promise.allSettled([
        import('../components/PyqChapterView'),
        import('../components/TestView'),
        import('../components/StoreView'),
        import('../components/ReadLearnView'),
      ]);
      await pause();

      await Promise.allSettled([
        import('../components/CoinAverageGameView'),
        import('../components/NotificationsView'),
        import('../components/NotesView'),
        import('../components/MentorTrackPages'),
      ]);
      await pause();

      await Promise.allSettled([
        import('../components/MentorPostView'),
        import('../components/MentorVideoView'),
        import('../components/MentorAnimationView'),
        import('../components/MentorAttendanceView'),
        import('../components/SideMenuViews'),
        import('../components/SubjectTeacherDriveModal'),
        import('../components/PdfCanvasViewer'),
        import('../components/AskRevisionModal'),
        import('../components/StudyResourceView'),
        import('../components/InAppDriveExplorer'),
        import('../data/curriculum'),
        fetch(swamiVivekanandaImg).catch(() => undefined),
      ]);

      try {
        window.localStorage.setItem(OFFLINE_WARMED_KEY, 'true');
      } catch {
        // Ignore storage write errors
      }
      emitOfflineReadiness({ allScreensWarmed: true, isPreparing: false });
      return true;
    } catch {
      emitOfflineReadiness({ isPreparing: false });
      return false;
    } finally {
      activeWarmPromise = null;
    }
  })();

  return activeWarmPromise;
}

export function useOfflineReadiness() {
  const [state, setState] = useState<OfflineReadinessState>(
    () => offlineReadinessSnapshot
  );

  useEffect(() => {
    offlineListeners.add(setState);

    const nativeBundled = isNativePlatformActive();
    if (nativeBundled) {
      if (!offlineReadinessSnapshot.isNativeBundled) {
        emitOfflineReadiness({ isNativeBundled: true });
      }
    } else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      if (navigator.serviceWorker.controller) {
        emitOfflineReadiness({ swOfflineReady: true });
      }
      navigator.serviceWorker.ready
        .then(() => {
          emitOfflineReadiness({ swOfflineReady: true });
        })
        .catch(() => {});
    }

    requestPersistentDeviceStorage().catch(() => {});

    return () => {
      offlineListeners.delete(setState);
    };
  }, []);

  const bundledAssetsAvailable =
    state.isNativeBundled || state.swOfflineReady || state.allScreensWarmed;

  return {
    ...state,
    bundledAssetsAvailable,
    isOfflineReady: bundledAssetsAvailable,
    prepareAllScreensOffline,
  };
}

