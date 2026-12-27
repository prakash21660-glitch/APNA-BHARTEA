import { DEFAULT_LIBRARY_HINDI_STORY_BOOK_IDS } from '../data/subjectMeta';
import { AppProgressState } from '../types';
import { clearNativeMediaAssets } from './nativeMediaStorage';

const STORAGE_KEY = 'bhartea_pcm_progress_v1';
const DEFAULT_HINDI_STORIES_SEED_KEY = 'bhartea_hindi_library_seeded_v1';
const COINS_50K_MIGRATION_KEY = 'bhartea_coins_50k_v1';

const DEFAULT_STATE: AppProgressState = {
  examTarget: 'IIT JEE',
  mentorTrack: null,
  userProfile: {
    name: 'IIT JEE Aspirant',
    email: 'student@gurukulbhartea.edu',
    tagline: '',
    avatarDataUrl: undefined,
    googleEmail: undefined,
  },
  coins: 50000,
  streak: 12,
  bookmarks: [],
  history: [],
  completedChapterIds: [],
  classroomNotes: [],
  lecturesByScope: {},
  lectureResources: {},
  unlockedBookIds: [...DEFAULT_LIBRARY_HINDI_STORY_BOOK_IDS],
  purchasedBooksMeta: {},
  customStoreBooks: [],
  giftCards: [],
  redeemedPromoCodes: [],
  soundEffectsEnabled: true,
  lowDataMode: true,
  appRating: undefined,
  feedbackHistory: [],
  notifications: [],
};

export function createDefaultProgressState(): AppProgressState {
  return {
    ...DEFAULT_STATE,
    userProfile: { ...DEFAULT_STATE.userProfile },
    unlockedBookIds: [...DEFAULT_LIBRARY_HINDI_STORY_BOOK_IDS],
  };
}

export function loadProgressState(): AppProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(DEFAULT_HINDI_STORIES_SEED_KEY, 'true');
      window.localStorage.setItem(COINS_50K_MIGRATION_KEY, 'true');
      return createDefaultProgressState();
    }
    const parsed = JSON.parse(raw) as Partial<AppProgressState>;
    const existingUnlocked = Array.isArray(parsed.unlockedBookIds)
      ? parsed.unlockedBookIds
      : [];
    const alreadySeeded =
      window.localStorage.getItem(DEFAULT_HINDI_STORIES_SEED_KEY) === 'true';

    let finalUnlocked = existingUnlocked;
    if (!alreadySeeded) {
      const merged = new Set([
        ...DEFAULT_LIBRARY_HINDI_STORY_BOOK_IDS,
        ...existingUnlocked,
      ]);
      finalUnlocked = Array.from(merged);
      window.localStorage.setItem(DEFAULT_HINDI_STORIES_SEED_KEY, 'true');
    }

    const baseCoins = typeof parsed.coins === 'number' ? parsed.coins : 50000;
    const coins50kApplied =
      window.localStorage.getItem(COINS_50K_MIGRATION_KEY) === 'true';
    let finalCoins = baseCoins;
    if (!coins50kApplied) {
      finalCoins = Math.max(baseCoins, 50000);
      window.localStorage.setItem(COINS_50K_MIGRATION_KEY, 'true');
    }

    const rawProfile = parsed.userProfile;
    const userProfile =
      rawProfile &&
      typeof rawProfile === 'object' &&
      typeof rawProfile.name === 'string' &&
      typeof rawProfile.email === 'string'
        ? {
            name: rawProfile.name.trim() || DEFAULT_STATE.userProfile.name,
            email: rawProfile.email.trim() || DEFAULT_STATE.userProfile.email,
            tagline:
              typeof rawProfile.tagline === 'string'
                ? rawProfile.tagline.slice(0, 100)
                : '',
            avatarDataUrl:
              typeof rawProfile.avatarDataUrl === 'string' &&
              rawProfile.avatarDataUrl.startsWith('data:image/')
                ? rawProfile.avatarDataUrl
                : undefined,
            googleEmail:
              typeof rawProfile.googleEmail === 'string' &&
              rawProfile.googleEmail.trim()
                ? rawProfile.googleEmail.trim()
                : undefined,
          }
        : { ...DEFAULT_STATE.userProfile };

    return {
      examTarget:
        parsed.examTarget === 'JEE Main' ||
        parsed.examTarget === 'JEE Advanced' ||
        parsed.examTarget === 'IIT JEE'
          ? parsed.examTarget
          : 'IIT JEE',
      mentorTrack:
        parsed.mentorTrack === '11th' ||
        parsed.mentorTrack === 'DROPPER' ||
        parsed.mentorTrack === '12th'
          ? parsed.mentorTrack
          : null,
      userProfile,
      coins: finalCoins,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 12,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      completedChapterIds: Array.isArray(parsed.completedChapterIds) ? parsed.completedChapterIds : [],
      classroomNotes: Array.isArray(parsed.classroomNotes) ? parsed.classroomNotes : [],
      lecturesByScope:
        parsed.lecturesByScope && typeof parsed.lecturesByScope === 'object'
          ? parsed.lecturesByScope
          : {},
      lectureResources:
        parsed.lectureResources && typeof parsed.lectureResources === 'object'
          ? parsed.lectureResources
          : {},
      unlockedBookIds: finalUnlocked,
      purchasedBooksMeta: (() => {
        const rawMeta =
          parsed.purchasedBooksMeta &&
          typeof parsed.purchasedBooksMeta === 'object'
            ? parsed.purchasedBooksMeta
            : {};
        const cleanedMeta: AppProgressState['purchasedBooksMeta'] = {};
        for (const [bookId, record] of Object.entries(rawMeta)) {
          if (!record || typeof record !== 'object') continue;
          if (bookId.startsWith('custom-book-')) {
            cleanedMeta[bookId] = record;
          } else {
            cleanedMeta[bookId] = {
              bookId: record.bookId,
              title: record.title,
              author: record.author,
              category: record.category,
              pricePaid: record.pricePaid,
              summary: record.summary,
              contentPreview: record.contentPreview,
              purchasedAt: record.purchasedAt,
            };
          }
        }
        return cleanedMeta;
      })(),
      customStoreBooks: Array.isArray(parsed.customStoreBooks)
        ? parsed.customStoreBooks
        : [],
      giftCards: Array.isArray(parsed.giftCards) ? parsed.giftCards : [],
      redeemedPromoCodes: Array.isArray(parsed.redeemedPromoCodes)
        ? parsed.redeemedPromoCodes
        : [],
      soundEffectsEnabled:
        typeof parsed.soundEffectsEnabled === 'boolean'
          ? parsed.soundEffectsEnabled
          : true,
      lowDataMode:
        typeof parsed.lowDataMode === 'boolean' ? parsed.lowDataMode : true,
      appRating:
        typeof parsed.appRating === 'number' ? parsed.appRating : undefined,
      feedbackHistory: Array.isArray(parsed.feedbackHistory)
        ? parsed.feedbackHistory
        : [],
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications.filter(
            (n): n is AppProgressState['notifications'][number] =>
              Boolean(
                n &&
                  typeof n === 'object' &&
                  typeof n.id === 'string' &&
                  typeof n.message === 'string'
              )
          )
        : [],
    };
  } catch {
    return createDefaultProgressState();
  }
}

export function saveProgressState(state: AppProgressState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearAllLocalStudyData(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && (k.includes('bhartea') || k.includes('pyq'))) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore storage cleanup errors
  }

  try {
    if (typeof window !== 'undefined' && 'indexedDB' in window) {
      [
        'bhartea_book_pdfs_db',
        'bhartea_classroom_pdfs_v1',
        'bhartea_double_click_media_v1',
        'bhartea_cloud_media_v1',
      ].forEach((dbName) => {
        try {
          window.indexedDB.deleteDatabase(dbName);
        } catch {
          // Ignore individual DB deletion failure
        }
      });
    }
  } catch {
    // Ignore IndexedDB cleanup errors
  }

  void clearNativeMediaAssets().catch(() => {
    // Ignore native storage cleanup errors outside Android wrapper
  });
}

export async function compressProfilePhotoFile(
  file: File
): Promise<string | null> {
  if (!file.type.startsWith('image/')) return null;

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(null);
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(null);
      img.onload = () => {
        try {
          const targetSize = 220;
          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(src);
            return;
          }
          const minSide = Math.min(img.width, img.height);
          const sx = Math.max(0, (img.width - minSide) / 2);
          const sy = Math.max(0, (img.height - minSide) / 2);
          ctx.drawImage(
            img,
            sx,
            sy,
            minSide,
            minSide,
            0,
            0,
            targetSize,
            targetSize
          );
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        } catch {
          resolve(src);
        }
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

