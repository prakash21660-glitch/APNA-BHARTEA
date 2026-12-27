import amitabhInorganicAvatar from '../assets/images/amitabh_inorganic_avatar_1797597304013.jpg';
import rahulPhysicalAvatar from '../assets/images/rahul_physical_avatar_1797597301906.jpg';
import rohitOrganicAvatar from '../assets/images/rohit_organic_avatar_1797597302612.jpg';
import sachinMathsAvatar from '../assets/images/sachin_maths_avatar_1797597303421.jpg';
import saleemPhysicsAvatar from '../assets/images/saleem_physics_avatar_1797597302814.jpg';
import { SubjectId } from '../types';

export interface SubjectTeacherProfile {
  subjectId: SubjectId;
  teacherName: string;
  teacherSubtitle: string;
  defaultAvatar: string;
  avatarUrl: string;
  hasCustomAvatar: boolean;
  driveUrl?: string;
}

interface StoredSubjectTeacherOverride {
  customAvatarDataUrl?: string;
  driveUrl?: string;
  teacherName?: string;
}

type StoredSubjectTeacherMap = Partial<
  Record<SubjectId, StoredSubjectTeacherOverride>
>;

const STORAGE_KEY = 'bhartea_subject_teacher_profiles_v1';
export const SUBJECT_TEACHER_UPDATED_EVENT = 'bhartea-subject-teacher-updated';

const DEFAULT_FACULTY_BY_SUBJECT: Record<
  SubjectId,
  {
    teacherName: string;
    teacherSubtitle: string;
    defaultAvatar: string;
  }
> = {
  'physics-11': {
    teacherName: 'Saleem Sir',
    teacherSubtitle: 'Physics · Class 11th',
    defaultAvatar: saleemPhysicsAvatar,
  },
  'physics-12': {
    teacherName: 'Saleem Sir',
    teacherSubtitle: 'Physics · Class 12th',
    defaultAvatar: saleemPhysicsAvatar,
  },
  'maths-11': {
    teacherName: 'Sachin Sir',
    teacherSubtitle: 'Mathematics · Class 11th',
    defaultAvatar: sachinMathsAvatar,
  },
  'maths-12': {
    teacherName: 'Sachin Sir',
    teacherSubtitle: 'Mathematics · Class 12th',
    defaultAvatar: sachinMathsAvatar,
  },
  'physical-chemistry': {
    teacherName: 'Rahul Dudi Sir',
    teacherSubtitle: 'Physical Chemistry',
    defaultAvatar: rahulPhysicalAvatar,
  },
  'organic-chemistry': {
    teacherName: 'Rohit Agrawal Sir',
    teacherSubtitle: 'Organic Chemistry',
    defaultAvatar: rohitOrganicAvatar,
  },
  'inorganic-chemistry': {
    teacherName: 'Amitabh Sir',
    teacherSubtitle: 'Inorganic Chemistry',
    defaultAvatar: amitabhInorganicAvatar,
  },
};

function loadOverrides(): StoredSubjectTeacherMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredSubjectTeacherMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveOverrides(next: StoredSubjectTeacherMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SUBJECT_TEACHER_UPDATED_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function makeSubjectTeacherDriveSlotId(subjectId: SubjectId): string {
  return `subject-teacher-drive-${subjectId}`;
}

export function getSubjectTeacherProfile(
  subjectId: SubjectId
): SubjectTeacherProfile {
  const base =
    DEFAULT_FACULTY_BY_SUBJECT[subjectId] ||
    DEFAULT_FACULTY_BY_SUBJECT['physics-11'];
  const overrides = loadOverrides();
  const saved = overrides[subjectId];
  const customAvatar =
    typeof saved?.customAvatarDataUrl === 'string' &&
    saved.customAvatarDataUrl.startsWith('data:image/')
      ? saved.customAvatarDataUrl
      : undefined;
  const customName =
    typeof saved?.teacherName === 'string' && saved.teacherName.trim()
      ? saved.teacherName.trim()
      : undefined;
  const savedDrive =
    typeof saved?.driveUrl === 'string' && saved.driveUrl.trim()
      ? saved.driveUrl.trim()
      : undefined;

  return {
    subjectId,
    teacherName: customName || base.teacherName,
    teacherSubtitle: base.teacherSubtitle,
    defaultAvatar: base.defaultAvatar,
    avatarUrl: customAvatar || base.defaultAvatar,
    hasCustomAvatar: Boolean(customAvatar),
    driveUrl: savedDrive,
  };
}

export function updateSubjectTeacherAvatar(
  subjectId: SubjectId,
  customAvatarDataUrl: string
): void {
  const current = loadOverrides();
  const prevEntry = current[subjectId] || {};
  saveOverrides({
    ...current,
    [subjectId]: {
      ...prevEntry,
      customAvatarDataUrl,
    },
  });
}

export function resetSubjectTeacherAvatar(subjectId: SubjectId): void {
  const current = loadOverrides();
  const prevEntry = current[subjectId];
  if (!prevEntry) return;
  const nextEntry: StoredSubjectTeacherOverride = { ...prevEntry };
  delete nextEntry.customAvatarDataUrl;
  saveOverrides({
    ...current,
    [subjectId]: nextEntry,
  });
}

export function updateSubjectTeacherDriveUrl(
  subjectId: SubjectId,
  driveUrl: string | undefined
): void {
  const current = loadOverrides();
  const prevEntry = current[subjectId] || {};
  const nextEntry: StoredSubjectTeacherOverride = { ...prevEntry };
  if (driveUrl && driveUrl.trim()) {
    nextEntry.driveUrl = driveUrl.trim();
  } else {
    delete nextEntry.driveUrl;
  }
  saveOverrides({
    ...current,
    [subjectId]: nextEntry,
  });
}

/**
 * Compresses & crops an uploaded photo into a crisp square JPEG data URL (max 320px)
 * so custom faculty photos stay lightweight inside localStorage.
 */
export function compressTeacherAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Photo read nahi ho saki.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Empty image file.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const targetSize = 320;
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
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
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        } catch {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export interface CachedDriveFolderEntry {
  folderId: string;
  folderTitle: string;
  items: Array<{
    id: string;
    title: string;
    kind:
      | 'folder'
      | 'pdf'
      | 'video'
      | 'image'
      | 'doc'
      | 'sheet'
      | 'slides'
      | 'audio'
      | 'file';
    previewUrl: string;
    openUrl: string;
    thumbnailUrl?: string;
  }>;
  updatedAt: number;
}

const DRIVE_FOLDER_LOCAL_CACHE_KEY = 'bhartea_inapp_drive_folders_v1';

function readAllCachedDriveFolders(): Record<string, CachedDriveFolderEntry> {
  try {
    const raw = window.localStorage.getItem(DRIVE_FOLDER_LOCAL_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CachedDriveFolderEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function readLocalDriveFolderCache(
  folderId: string
): CachedDriveFolderEntry | null {
  const all = readAllCachedDriveFolders();
  const entry = all[folderId];
  if (entry && Array.isArray(entry.items)) {
    return entry;
  }
  return null;
}

export function writeLocalDriveFolderCache(
  entry: CachedDriveFolderEntry
): void {
  try {
    const all = readAllCachedDriveFolders();
    all[entry.folderId] = entry;
    // Keep most recent 40 folders to stay comfortably within localStorage quota
    const keys = Object.keys(all);
    if (keys.length > 40) {
      keys
        .sort((a, b) => (all[a]?.updatedAt || 0) - (all[b]?.updatedAt || 0))
        .slice(0, keys.length - 40)
        .forEach((oldestKey) => {
          delete all[oldestKey];
        });
    }
    window.localStorage.setItem(
      DRIVE_FOLDER_LOCAL_CACHE_KEY,
      JSON.stringify(all)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function prewarmDriveFolder(folderId: string): Promise<void> {
  if (!folderId || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return;
  }
  try {
    const [{ buildBackendApiUrl }, { loadCloudMediaConfig }] =
      await Promise.all([
        import('../utils/apiBase'),
        import('../utils/cloudMediaSystem'),
      ]);
    const apiUrl = buildBackendApiUrl(
      `/api/drive-folder/${encodeURIComponent(folderId)}`,
      loadCloudMediaConfig().proxyBaseUrl
    );
    if (!apiUrl) return;
    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return;
    const data = (await res.json()) as {
      ok?: boolean;
      folderTitle?: string;
      items?: CachedDriveFolderEntry['items'];
    };
    if (data?.ok && Array.isArray(data.items)) {
      writeLocalDriveFolderCache({
        folderId,
        folderTitle: data.folderTitle || 'Drive Folder',
        items: data.items,
        updatedAt: Date.now(),
      });
    }
  } catch {
    // Ignore silent background warmup errors
  }
}

