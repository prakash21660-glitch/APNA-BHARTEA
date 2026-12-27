import { useEffect, useState } from 'react';
import { ActiveRoute, ChapterTabId, HomeCategoryId, SubjectId } from '../types';

export const SECTION_ADMIN_STORAGE_KEY = 'bhartea_section_admin_configs_v1';
export const SECTION_ADMIN_UPDATED_EVENT = 'bhartea-section-admin-updated';

export type SectionBannerTarget =
  | 'none'
  | 'home'
  | 'pyq'
  | 'test'
  | 'store'
  | 'abc'
  | 'coin-game'
  | 'notes'
  | 'library'
  | 'notifications'
  | 'bookmark'
  | 'analysis'
  | 'settings'
  | 'external';

export interface SectionBannerItem {
  id: string;
  enabled: boolean;
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  rightTop: string;
  rightMid: string;
  rightBottom: string;
  bgColor: string;
  accentColor: string;
  textColor: string;
  targetType: SectionBannerTarget;
  externalUrl?: string;
}

export interface SectionCustomCardItem {
  id: string;
  enabled: boolean;
  badge: string;
  title: string;
  body: string;
  bgColor: string;
  accentColor: string;
  textColor: string;
  actionLabel: string;
  targetType: SectionBannerTarget;
  externalUrl?: string;
}

export interface HomeCustomCategoryItem {
  id: string;
  enabled: boolean;
  label: string;
  iconName?: string;
  bgColor: string;
  accentColor: string;
  targetType: SectionBannerTarget;
  externalUrl?: string;
}

export interface StoreCategoryConfigItem {
  id: string;
  label: string;
  isBuiltIn?: boolean;
  enabled: boolean;
  accentColor: string;
}

export interface AbcTileItem {
  id: string;
  enabled: boolean;
  title: string;
  subtitle: string;
  badge: string;
  bgColor: string;
  accentColor: string;
  targetType: SectionBannerTarget;
  externalUrl?: string;
}

export interface ExtraChapterItem {
  id: string;
  subjectId: string;
  orderLabel: string;
  name: string;
  linkUrl: string;
  enabled: boolean;
  outerColor?: string;
  innerColor?: string;
  textColor?: string;
}

export interface ChapterBoxColors {
  outer?: string;
  inner?: string;
  text?: string;
}

export interface ChapterAdminSlice {
  subjectShowOfflineBadge: boolean;
  subjectShowChapterNumbers: boolean;
  subjectHiddenChapterIds: string[];
  subjectRenamedChapters: Record<string, string>;
  subjectExtraChapters: ExtraChapterItem[];
  subjectChapterOrder: Record<string, string[]>;
  subjectChapterOuterColor: string;
  subjectChapterInnerColor: string;
  subjectChapterTextColor: string;
  subjectBoxColorsBySubject: Record<string, ChapterBoxColors>;
  subjectChapterBoxColors: Record<string, ChapterBoxColors>;
}

export type MentorModuleId =
  | 'library'
  | 'store'
  | 'post'
  | 'video'
  | 'attendance';

export interface SectionAdminConfig {
  sectionKey: string;
  panelName: string;
  /** Per-section Top Navigation Bar & Bottom Tab customization */
  topBarTitle: string;
  topBarVisible: boolean;
  bottomTabLabel: string;
  /** Visual colors ('' = app default) */
  pageBgColor: string;
  accentColor: string;
  textColor: string;
  /** Custom top header notice inside this section */
  headerNoticeEnabled: boolean;
  headerTitle: string;
  headerSubtitle: string;
  headerBgColor: string;
  headerTextColor: string;
  /** Unlimited banners & custom feature cards */
  customBanners: SectionBannerItem[];
  customCards: SectionCustomCardItem[];
  /** Custom section text note */
  customNoteText: string;
  /** Home specific controls */
  homeShowCategories: boolean;
  homeShowPhysics: boolean;
  homeShowChemistry: boolean;
  homeShowMaths: boolean;
  homeShowMentorBox: boolean;
  homeMentorShowPost: boolean;
  homeMentorShowVideo: boolean;
  homeMentorShowClass: boolean;
  homeMentorShowShortcuts: boolean;
  homeDisabledBuiltInCategories: HomeCategoryId[];
  homeCategoriesOrder: string[];
  homeCustomCategories: HomeCustomCategoryItem[];
  homeCategoryLabels: Partial<Record<HomeCategoryId, string>>;
  homeSubjectLabels: Partial<Record<SubjectId, string>>;
  homePhysicsBg: string;
  homeChemistryBg: string;
  homeMathsBg: string;
  /** PYQ specific controls */
  pyqBannerEnabled: boolean;
  pyqShowCategories: boolean;
  pyqDisabledBuiltInCategories: string[];
  pyqCategoriesOrder: string[];
  pyqCustomCategories: HomeCustomCategoryItem[];
  pyqCategoryLabels: Record<string, string>;
  /** Store specific controls */
  storeHeaderTitle: string;
  storeHeaderSubtitle: string;
  storeShowSearch: boolean;
  storeShowEarnCoinBtn: boolean;
  storeShowAddBookBtn: boolean;
  storeMaxPriceLimit: number;
  storeGridCols: 2 | 3;
  storeCategories: StoreCategoryConfigItem[];
  /** Mock Test specific controls */
  testShowYearFilter: boolean;
  testShowExamSubFilter: boolean;
  testShowTakeTestBtn: boolean;
  testShowPracticeBtn: boolean;
  testDefaultLang: 'en' | 'hi';
  testShowSolutions: boolean;
  testHiddenYears: string[];
  testMarkingCorrect: number;
  testMarkingWrong: number;
  /** ABC Zone specific controls */
  abcTitle: string;
  abcGridCols: 1 | 2 | 3;
  abcTiles: AbcTileItem[];
  /** Subject Chapters specific controls */
  subjectShowOfflineBadge: boolean;
  subjectShowChapterNumbers: boolean;
  subjectHiddenChapterIds: string[];
  subjectRenamedChapters: Record<string, string>;
  subjectExtraChapters: ExtraChapterItem[];
  subjectChapterOrder: Record<string, string[]>;
  subjectChapterOuterColor: string;
  subjectChapterInnerColor: string;
  subjectChapterTextColor: string;
  subjectBoxColorsBySubject: Record<string, ChapterBoxColors>;
  subjectChapterBoxColors: Record<string, ChapterBoxColors>;
  /** Notes Vault specific controls */
  notesShowPhysics: boolean;
  notesShowChemistry: boolean;
  notesShowMaths: boolean;
  notesShowAddTeacherBtn: boolean;
  notesShowDriveEditor: boolean;
  /** Notifications specific controls */
  notifShowComposer: boolean;
  notifShowMarkAllBtn: boolean;
  notifHeaderTitle: string;
  /** Mentor Track specific controls */
  mentorShowLibrary: boolean;
  mentorShowStore: boolean;
  mentorShowPost: boolean;
  mentorShowVideo: boolean;
  mentorShowAttendance: boolean;
  mentorCustomLabels: Partial<Record<MentorModuleId, string>>;
  mentorTileColors: Partial<Record<MentorModuleId, string>>;
  /** Chapter Drill specific controls */
  chapterDefaultTab: ChapterTabId;
  chapterDisabledTabs: ChapterTabId[];
  chapterTabLabels: Partial<Record<ChapterTabId, string>>;
  chapterDotRadiationEnabled: boolean;
  chapterVideoComingSoonTitle: string;
  chapterVideoComingSoonMsg: string;
  chapterShowAddPartBtn: boolean;
}

export const SECTION_DEFAULT_NAMES: Record<string, string> = {
  home: 'Home',
  pyq: 'PYQ Hub',
  test: 'Mock Tests',
  store: 'Book Store',
  abc: 'ABC Zone',
  subject: 'Subjects',
  'pyq-subject': 'PYQ Subjects',
  chapter: 'Chapter Drill',
  'pyq-chapter': 'PYQ Solver',
  notes: 'Notes Vault',
  library: 'My Library',
  'book-detail': 'Book Detail',
  'read-learn': 'Read & Learn',
  bookmark: 'Bookmarks',
  analysis: 'Analysis',
  history: 'History',
  notifications: 'Notifications',
  classroom: 'Upload Space',
  'mentor-11th': 'Mentor 11th',
  'mentor-12th': 'Mentor 12th',
  'mentor-dropper': 'Mentor Dropper',
  'mentor-post': 'Mentor Posts',
  'mentor-video': 'Mentor Videos',
  'mentor-animation': 'Animation Videos',
  'mentor-attendance': 'Attendance',
  'gift-cards': 'Gift Cards',
  'redeem-gift-card': 'Redeem Card',
  settings: 'Settings',
  'share-app': 'Share App',
  'rate-us': 'Rate Us',
  feedback: 'Feedback',
  'our-apps': 'Our Apps',
  others: 'Others',
  'about-us': 'About Us',
  'contact-us': 'Contact Us',
  'privacy-policy': 'Privacy Policy',
  'terms-conditions': 'Terms',
  'refunds-policy': 'Refunds',
};

export const DEFAULT_STORE_CATEGORIES: StoreCategoryConfigItem[] = [
  { id: 'All', label: 'All', isBuiltIn: true, enabled: true, accentColor: '#F59E0B' },
  { id: 'IIT JEE', label: 'IIT JEE', isBuiltIn: true, enabled: true, accentColor: '#3B82F6' },
  {
    id: 'Motivational Story',
    label: 'Motivational Story',
    isBuiltIn: true,
    enabled: true,
    accentColor: '#F59E0B',
  },
];

export function getDefaultPanelNameForSection(sectionKey: string): string {
  return SECTION_DEFAULT_NAMES[sectionKey] || sectionKey.toUpperCase();
}

export function resolveSectionKeyFromRoute(route: ActiveRoute): string {
  return route.view;
}

export function sanitizeHexColor(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export function createDefaultSectionConfig(
  sectionKey: string
): SectionAdminConfig {
  return {
    sectionKey,
    panelName: getDefaultPanelNameForSection(sectionKey),
    topBarTitle: '',
    topBarVisible: true,
    bottomTabLabel: '',
    pageBgColor: '',
    accentColor: '',
    textColor: '',
    headerNoticeEnabled: false,
    headerTitle: '',
    headerSubtitle: '',
    headerBgColor: '#111A33',
    headerTextColor: '#F8FAFC',
    customBanners: [],
    customCards: [],
    customNoteText: '',
    homeShowCategories: true,
    homeShowPhysics: true,
    homeShowChemistry: true,
    homeShowMaths: true,
    homeShowMentorBox: true,
    homeMentorShowPost: true,
    homeMentorShowVideo: true,
    homeMentorShowClass: true,
    homeMentorShowShortcuts: true,
    homeDisabledBuiltInCategories: [],
    homeCategoriesOrder: ['book', 'revision', 'formula', 'notes', 'practice'],
    homeCustomCategories: [],
    homeCategoryLabels: {},
    homeSubjectLabels: {},
    homePhysicsBg: '',
    homeChemistryBg: '',
    homeMathsBg: '',
    pyqBannerEnabled: true,
    pyqShowCategories: true,
    pyqDisabledBuiltInCategories: [],
    pyqCategoriesOrder: ['pyq-all', 'pyq-physics', 'pyq-chemistry', 'pyq-maths', 'pyq-shifts', 'pyq-mock'],
    pyqCustomCategories: [],
    pyqCategoryLabels: {},
    storeHeaderTitle: 'BHARTEA BOOK STORE',
    storeHeaderSubtitle:
      'Virtual ₹ Coins Format · IIT JEE & Motivational Story Library',
    storeShowSearch: true,
    storeShowEarnCoinBtn: true,
    storeShowAddBookBtn: true,
    storeMaxPriceLimit: 9,
    storeGridCols: 2,
    storeCategories: DEFAULT_STORE_CATEGORIES.map((c) => ({ ...c })),
    testShowYearFilter: true,
    testShowExamSubFilter: true,
    testShowTakeTestBtn: true,
    testShowPracticeBtn: true,
    testDefaultLang: 'en',
    testShowSolutions: true,
    testHiddenYears: [],
    testMarkingCorrect: 4,
    testMarkingWrong: -1,
    abcTitle: 'ABC Zone',
    abcGridCols: 2,
    abcTiles: [],
    subjectShowOfflineBadge: true,
    subjectShowChapterNumbers: true,
    subjectHiddenChapterIds: [],
    subjectRenamedChapters: {},
    subjectExtraChapters: [],
    subjectChapterOrder: {},
    subjectChapterOuterColor: '',
    subjectChapterInnerColor: '',
    subjectChapterTextColor: '',
    subjectBoxColorsBySubject: {},
    subjectChapterBoxColors: {},
    notesShowPhysics: true,
    notesShowChemistry: true,
    notesShowMaths: true,
    notesShowAddTeacherBtn: true,
    notesShowDriveEditor: true,
    notifShowComposer: true,
    notifShowMarkAllBtn: true,
    notifHeaderTitle: 'Notification Center',
    mentorShowLibrary: true,
    mentorShowStore: true,
    mentorShowPost: true,
    mentorShowVideo: true,
    mentorShowAttendance: true,
    mentorCustomLabels: {},
    mentorTileColors: {},
    chapterDefaultTab: 'text-book',
    chapterDisabledTabs: [],
    chapterTabLabels: {},
    chapterDotRadiationEnabled: true,
    chapterVideoComingSoonTitle: '',
    chapterVideoComingSoonMsg: '',
    chapterShowAddPartBtn: true,
  };
}

function normalizeBannerItem(raw: unknown, idx: number): SectionBannerItem {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<SectionBannerItem>;
  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : `banner-${Date.now()}-${idx}`,
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
    kicker: typeof obj.kicker === 'string' ? obj.kicker.slice(0, 48) : 'ANNOUNCEMENT',
    title: typeof obj.title === 'string' ? obj.title.slice(0, 100) : 'New Section Banner',
    subtitle: typeof obj.subtitle === 'string' ? obj.subtitle.slice(0, 200) : '',
    ctaLabel: typeof obj.ctaLabel === 'string' ? obj.ctaLabel.slice(0, 32) : 'Open Now',
    rightTop: typeof obj.rightTop === 'string' ? obj.rightTop.slice(0, 36) : 'BHARTEA',
    rightMid: typeof obj.rightMid === 'string' ? obj.rightMid.slice(0, 36) : 'SPECIAL',
    rightBottom: typeof obj.rightBottom === 'string' ? obj.rightBottom.slice(0, 36) : 'UPDATE',
    bgColor: sanitizeHexColor(obj.bgColor) || '#111C3D',
    accentColor: sanitizeHexColor(obj.accentColor) || '#FACC15',
    textColor: sanitizeHexColor(obj.textColor) || '#FFFFFF',
    targetType: typeof obj.targetType === 'string' ? (obj.targetType as SectionBannerTarget) : 'none',
    externalUrl: typeof obj.externalUrl === 'string' ? obj.externalUrl.slice(0, 500) : '',
  };
}

function normalizeCardItem(raw: unknown, idx: number): SectionCustomCardItem {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<SectionCustomCardItem>;
  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : `card-${Date.now()}-${idx}`,
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
    badge: typeof obj.badge === 'string' ? obj.badge.slice(0, 36) : 'NOTICE',
    title: typeof obj.title === 'string' ? obj.title.slice(0, 90) : 'Custom Card Title',
    body: typeof obj.body === 'string' ? obj.body.slice(0, 400) : '',
    bgColor: sanitizeHexColor(obj.bgColor) || '#0E162E',
    accentColor: sanitizeHexColor(obj.accentColor) || '#38BDF8',
    textColor: sanitizeHexColor(obj.textColor) || '#F8FAFC',
    actionLabel: typeof obj.actionLabel === 'string' ? obj.actionLabel.slice(0, 32) : '',
    targetType: typeof obj.targetType === 'string' ? (obj.targetType as SectionBannerTarget) : 'none',
    externalUrl: typeof obj.externalUrl === 'string' ? obj.externalUrl.slice(0, 500) : '',
  };
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function normalizeSectionAdminConfig(
  sectionKey: string,
  raw: Partial<SectionAdminConfig> | null | undefined
): SectionAdminConfig {
  const base = createDefaultSectionConfig(sectionKey);
  if (!raw || typeof raw !== 'object') return base;

  const cleanPanelName =
    typeof raw.panelName === 'string' && raw.panelName.trim()
      ? raw.panelName.trim().slice(0, 28)
      : base.panelName;

  const cleanCatLabels: Partial<Record<HomeCategoryId, string>> = {};
  if (raw.homeCategoryLabels && typeof raw.homeCategoryLabels === 'object') {
    for (const [k, v] of Object.entries(raw.homeCategoryLabels)) {
      if (typeof v === 'string' && v.trim()) {
        cleanCatLabels[k as HomeCategoryId] = v.trim().slice(0, 24);
      }
    }
  }

  const cleanSubLabels: Partial<Record<SubjectId, string>> = {};
  if (raw.homeSubjectLabels && typeof raw.homeSubjectLabels === 'object') {
    for (const [k, v] of Object.entries(raw.homeSubjectLabels)) {
      if (typeof v === 'string' && v.trim()) {
        cleanSubLabels[k as SubjectId] = v.trim().slice(0, 40);
      }
    }
  }

  const cleanHomeCustomCategories: HomeCustomCategoryItem[] = Array.isArray(
    raw.homeCustomCategories
  )
    ? raw.homeCustomCategories.map((c, idx) => {
        const obj = (c && typeof c === 'object' ? c : {}) as Partial<HomeCustomCategoryItem>;
        return {
          id: typeof obj.id === 'string' && obj.id ? obj.id : `hcat-${Date.now()}-${idx}`,
          enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
          label: typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim().slice(0, 24) : 'Category',
          iconName: typeof obj.iconName === 'string' ? obj.iconName : 'BookOpen',
          bgColor: sanitizeHexColor(obj.bgColor) || '#0D1322',
          accentColor: sanitizeHexColor(obj.accentColor) || '#F59E0B',
          targetType: typeof obj.targetType === 'string' ? (obj.targetType as SectionBannerTarget) : 'home',
          externalUrl: typeof obj.externalUrl === 'string' ? obj.externalUrl.slice(0, 500) : '',
        };
      })
    : [];

  const cleanPyqCustomCategories: HomeCustomCategoryItem[] = Array.isArray(
    raw.pyqCustomCategories
  )
    ? raw.pyqCustomCategories.map((c, idx) => {
        const obj = (c && typeof c === 'object' ? c : {}) as Partial<HomeCustomCategoryItem>;
        return {
          id: typeof obj.id === 'string' && obj.id ? obj.id : `pcat-${Date.now()}-${idx}`,
          enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
          label: typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim().slice(0, 24) : 'PYQ Cat',
          iconName: typeof obj.iconName === 'string' ? obj.iconName : 'BookOpen',
          bgColor: sanitizeHexColor(obj.bgColor) || '#0D1322',
          accentColor: sanitizeHexColor(obj.accentColor) || '#F59E0B',
          targetType: typeof obj.targetType === 'string' ? (obj.targetType as SectionBannerTarget) : 'pyq',
          externalUrl: typeof obj.externalUrl === 'string' ? obj.externalUrl.slice(0, 500) : '',
        };
      })
    : [];

  const cleanPyqCatLabels: Record<string, string> = {};
  if (raw.pyqCategoryLabels && typeof raw.pyqCategoryLabels === 'object') {
    for (const [k, v] of Object.entries(raw.pyqCategoryLabels)) {
      if (typeof v === 'string' && v.trim()) {
        cleanPyqCatLabels[k] = v.trim().slice(0, 24);
      }
    }
  }

  const cleanStoreCategories: StoreCategoryConfigItem[] =
    Array.isArray(raw.storeCategories) && raw.storeCategories.length > 0
      ? raw.storeCategories.map((c, idx) => {
          const obj = (c && typeof c === 'object' ? c : {}) as Partial<StoreCategoryConfigItem>;
          return {
            id: typeof obj.id === 'string' && obj.id ? obj.id : `scat-${Date.now()}-${idx}`,
            label: typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim().slice(0, 32) : 'Category',
            isBuiltIn: Boolean(obj.isBuiltIn),
            enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
            accentColor: sanitizeHexColor(obj.accentColor) || '#F59E0B',
          };
        })
      : DEFAULT_STORE_CATEGORIES.map((c) => ({ ...c }));

  const cleanAbcTiles: AbcTileItem[] = Array.isArray(raw.abcTiles)
    ? raw.abcTiles.map((t, idx) => {
        const obj = (t && typeof t === 'object' ? t : {}) as Partial<AbcTileItem>;
        return {
          id: typeof obj.id === 'string' && obj.id ? obj.id : `abc-${Date.now()}-${idx}`,
          enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
          title: typeof obj.title === 'string' ? obj.title.slice(0, 60) : 'ABC Module',
          subtitle: typeof obj.subtitle === 'string' ? obj.subtitle.slice(0, 120) : '',
          badge: typeof obj.badge === 'string' ? obj.badge.slice(0, 24) : 'NEW',
          bgColor: sanitizeHexColor(obj.bgColor) || '#111C3D',
          accentColor: sanitizeHexColor(obj.accentColor) || '#38BDF8',
          targetType: typeof obj.targetType === 'string' ? (obj.targetType as SectionBannerTarget) : 'none',
          externalUrl: typeof obj.externalUrl === 'string' ? obj.externalUrl.slice(0, 500) : '',
        };
      })
    : [];

  const cleanExtraChapters: ExtraChapterItem[] = Array.isArray(raw.subjectExtraChapters)
    ? raw.subjectExtraChapters.map((ch, idx) => {
        const obj = (ch && typeof ch === 'object' ? ch : {}) as Partial<ExtraChapterItem>;
        const outerColor = sanitizeHexColor(obj.outerColor);
        const innerColor = sanitizeHexColor(obj.innerColor);
        const textColor = sanitizeHexColor(obj.textColor);
        return {
          id: typeof obj.id === 'string' && obj.id ? obj.id : `xchap-${Date.now()}-${idx}`,
          subjectId: typeof obj.subjectId === 'string' && obj.subjectId ? obj.subjectId : 'all',
          orderLabel: typeof obj.orderLabel === 'string' ? obj.orderLabel.slice(0, 8) : String(idx + 1).padStart(2, '0'),
          name: typeof obj.name === 'string' ? obj.name.slice(0, 80) : 'Custom Chapter',
          linkUrl: typeof obj.linkUrl === 'string' ? obj.linkUrl.slice(0, 500) : '',
          enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
          ...(outerColor ? { outerColor } : {}),
          ...(innerColor ? { innerColor } : {}),
          ...(textColor ? { textColor } : {}),
        };
      })
    : [];

  const cleanRenamedChapters: Record<string, string> = {};
  if (raw.subjectRenamedChapters && typeof raw.subjectRenamedChapters === 'object') {
    for (const [k, v] of Object.entries(raw.subjectRenamedChapters)) {
      if (typeof v === 'string' && v.trim()) {
        cleanRenamedChapters[k] = v.trim().slice(0, 80);
      }
    }
  }

  const cleanChapterOrder: Record<string, string[]> = {};
  if (raw.subjectChapterOrder && typeof raw.subjectChapterOrder === 'object') {
    for (const [k, v] of Object.entries(raw.subjectChapterOrder)) {
      if (Array.isArray(v)) {
        const seen = new Set<string>();
        const ids: string[] = [];
        for (const item of v) {
          if (typeof item === 'string' && item && !seen.has(item)) {
            seen.add(item);
            ids.push(item);
          }
        }
        if (ids.length > 0) {
          cleanChapterOrder[k] = ids;
        }
      }
    }
  }

  const normalizeColorMap = (
    input: unknown
  ): Record<string, ChapterBoxColors> => {
    const out: Record<string, ChapterBoxColors> = {};
    if (input && typeof input === 'object') {
      for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
        if (!v || typeof v !== 'object') continue;
        const obj = v as Partial<ChapterBoxColors>;
        const outer = sanitizeHexColor(obj.outer);
        const inner = sanitizeHexColor(obj.inner);
        const text = sanitizeHexColor(obj.text);
        if (outer || inner || text) {
          out[k] = {
            ...(outer ? { outer } : {}),
            ...(inner ? { inner } : {}),
            ...(text ? { text } : {}),
          };
        }
      }
    }
    return out;
  };

  const cleanBoxColorsBySubject = normalizeColorMap(raw.subjectBoxColorsBySubject);
  const cleanChapterBoxColors = normalizeColorMap(raw.subjectChapterBoxColors);

  const cleanMentorLabels: Partial<Record<MentorModuleId, string>> = {};
  if (raw.mentorCustomLabels && typeof raw.mentorCustomLabels === 'object') {
    for (const [k, v] of Object.entries(raw.mentorCustomLabels)) {
      if (typeof v === 'string' && v.trim()) {
        cleanMentorLabels[k as MentorModuleId] = v.trim().slice(0, 32);
      }
    }
  }

  const cleanMentorColors: Partial<Record<MentorModuleId, string>> = {};
  if (raw.mentorTileColors && typeof raw.mentorTileColors === 'object') {
    for (const [k, v] of Object.entries(raw.mentorTileColors)) {
      const hex = sanitizeHexColor(v);
      if (hex) cleanMentorColors[k as MentorModuleId] = hex;
    }
  }

  const validChapterTabs = new Set<ChapterTabId>([
    'all',
    'video-lecture',
    'text-book',
    'text-book-summary',
    'ask-revision',
    'question-practice',
  ]);
  const cleanChapterTabLabels: Partial<Record<ChapterTabId, string>> = {};
  if (raw.chapterTabLabels && typeof raw.chapterTabLabels === 'object') {
    for (const [k, v] of Object.entries(raw.chapterTabLabels)) {
      if (validChapterTabs.has(k as ChapterTabId) && typeof v === 'string' && v.trim()) {
        cleanChapterTabLabels[k as ChapterTabId] = v.trim().slice(0, 28);
      }
    }
  }

  return {
    sectionKey,
    panelName: cleanPanelName,
    topBarTitle:
      typeof raw.topBarTitle === 'string'
        ? raw.topBarTitle.trim().slice(0, 40)
        : '',
    topBarVisible:
      typeof raw.topBarVisible === 'boolean' ? raw.topBarVisible : true,
    bottomTabLabel:
      typeof raw.bottomTabLabel === 'string'
        ? raw.bottomTabLabel.trim().slice(0, 14)
        : '',
    pageBgColor: sanitizeHexColor(raw.pageBgColor),
    accentColor: sanitizeHexColor(raw.accentColor),
    textColor: sanitizeHexColor(raw.textColor),
    headerNoticeEnabled: Boolean(raw.headerNoticeEnabled),
    headerTitle: typeof raw.headerTitle === 'string' ? raw.headerTitle.slice(0, 100) : '',
    headerSubtitle: typeof raw.headerSubtitle === 'string' ? raw.headerSubtitle.slice(0, 240) : '',
    headerBgColor: sanitizeHexColor(raw.headerBgColor) || base.headerBgColor,
    headerTextColor: sanitizeHexColor(raw.headerTextColor) || base.headerTextColor,
    customBanners: Array.isArray(raw.customBanners)
      ? raw.customBanners.map((b, i) => normalizeBannerItem(b, i))
      : [],
    customCards: Array.isArray(raw.customCards)
      ? raw.customCards.map((c, i) => normalizeCardItem(c, i))
      : [],
    customNoteText: typeof raw.customNoteText === 'string' ? raw.customNoteText.slice(0, 600) : '',
    homeShowCategories:
      typeof raw.homeShowCategories === 'boolean' ? raw.homeShowCategories : true,
    homeShowPhysics:
      typeof raw.homeShowPhysics === 'boolean' ? raw.homeShowPhysics : true,
    homeShowChemistry:
      typeof raw.homeShowChemistry === 'boolean' ? raw.homeShowChemistry : true,
    homeShowMaths:
      typeof raw.homeShowMaths === 'boolean' ? raw.homeShowMaths : true,
    homeShowMentorBox:
      typeof raw.homeShowMentorBox === 'boolean' ? raw.homeShowMentorBox : true,
    homeMentorShowPost:
      typeof raw.homeMentorShowPost === 'boolean' ? raw.homeMentorShowPost : true,
    homeMentorShowVideo:
      typeof raw.homeMentorShowVideo === 'boolean' ? raw.homeMentorShowVideo : true,
    homeMentorShowClass:
      typeof raw.homeMentorShowClass === 'boolean' ? raw.homeMentorShowClass : true,
    homeMentorShowShortcuts:
      typeof raw.homeMentorShowShortcuts === 'boolean' ? raw.homeMentorShowShortcuts : true,
    homeDisabledBuiltInCategories: Array.isArray(raw.homeDisabledBuiltInCategories)
      ? raw.homeDisabledBuiltInCategories.filter((x): x is HomeCategoryId => typeof x === 'string')
      : [],
    homeCategoriesOrder: Array.isArray(raw.homeCategoriesOrder) && raw.homeCategoriesOrder.length > 0
      ? raw.homeCategoriesOrder.filter((x): x is string => typeof x === 'string')
      : ['book', 'revision', 'formula', 'notes', 'practice'],
    homeCustomCategories: cleanHomeCustomCategories,
    homeCategoryLabels: cleanCatLabels,
    homeSubjectLabels: cleanSubLabels,
    homePhysicsBg: sanitizeHexColor(raw.homePhysicsBg),
    homeChemistryBg: sanitizeHexColor(raw.homeChemistryBg),
    homeMathsBg: sanitizeHexColor(raw.homeMathsBg),
    pyqBannerEnabled:
      typeof raw.pyqBannerEnabled === 'boolean' ? raw.pyqBannerEnabled : true,
    pyqShowCategories:
      typeof raw.pyqShowCategories === 'boolean' ? raw.pyqShowCategories : true,
    pyqDisabledBuiltInCategories: Array.isArray(raw.pyqDisabledBuiltInCategories)
      ? raw.pyqDisabledBuiltInCategories.filter((x): x is string => typeof x === 'string')
      : [],
    pyqCategoriesOrder: Array.isArray(raw.pyqCategoriesOrder) && raw.pyqCategoriesOrder.length > 0
      ? raw.pyqCategoriesOrder.filter((x): x is string => typeof x === 'string')
      : ['pyq-all', 'pyq-physics', 'pyq-chemistry', 'pyq-maths', 'pyq-shifts', 'pyq-mock'],
    pyqCustomCategories: cleanPyqCustomCategories,
    pyqCategoryLabels: cleanPyqCatLabels,
    storeHeaderTitle:
      typeof raw.storeHeaderTitle === 'string' && raw.storeHeaderTitle.trim()
        ? raw.storeHeaderTitle.slice(0, 60)
        : base.storeHeaderTitle,
    storeHeaderSubtitle:
      typeof raw.storeHeaderSubtitle === 'string'
        ? raw.storeHeaderSubtitle.slice(0, 140)
        : base.storeHeaderSubtitle,
    storeShowSearch:
      typeof raw.storeShowSearch === 'boolean' ? raw.storeShowSearch : true,
    storeShowEarnCoinBtn:
      typeof raw.storeShowEarnCoinBtn === 'boolean' ? raw.storeShowEarnCoinBtn : true,
    storeShowAddBookBtn:
      typeof raw.storeShowAddBookBtn === 'boolean' ? raw.storeShowAddBookBtn : true,
    storeMaxPriceLimit: clampNum(raw.storeMaxPriceLimit, 0, 999, 9),
    storeGridCols: raw.storeGridCols === 3 ? 3 : 2,
    storeCategories: cleanStoreCategories,
    testShowYearFilter:
      typeof raw.testShowYearFilter === 'boolean' ? raw.testShowYearFilter : true,
    testShowExamSubFilter:
      typeof raw.testShowExamSubFilter === 'boolean' ? raw.testShowExamSubFilter : true,
    testShowTakeTestBtn:
      typeof raw.testShowTakeTestBtn === 'boolean' ? raw.testShowTakeTestBtn : true,
    testShowPracticeBtn:
      typeof raw.testShowPracticeBtn === 'boolean' ? raw.testShowPracticeBtn : true,
    testDefaultLang: raw.testDefaultLang === 'hi' ? 'hi' : 'en',
    testShowSolutions:
      typeof raw.testShowSolutions === 'boolean' ? raw.testShowSolutions : true,
    testHiddenYears: Array.isArray(raw.testHiddenYears)
      ? raw.testHiddenYears.filter((x): x is string => typeof x === 'string')
      : [],
    testMarkingCorrect: clampNum(raw.testMarkingCorrect, 1, 20, 4),
    testMarkingWrong: clampNum(raw.testMarkingWrong, -10, 0, -1),
    abcTitle:
      typeof raw.abcTitle === 'string' && raw.abcTitle.trim()
        ? raw.abcTitle.slice(0, 40)
        : base.abcTitle,
    abcGridCols: raw.abcGridCols === 1 || raw.abcGridCols === 3 ? raw.abcGridCols : 2,
    abcTiles: cleanAbcTiles,
    subjectShowOfflineBadge:
      typeof raw.subjectShowOfflineBadge === 'boolean' ? raw.subjectShowOfflineBadge : true,
    subjectShowChapterNumbers:
      typeof raw.subjectShowChapterNumbers === 'boolean' ? raw.subjectShowChapterNumbers : true,
    subjectHiddenChapterIds: Array.isArray(raw.subjectHiddenChapterIds)
      ? raw.subjectHiddenChapterIds.filter((x): x is string => typeof x === 'string')
      : [],
    subjectRenamedChapters: cleanRenamedChapters,
    subjectExtraChapters: cleanExtraChapters,
    subjectChapterOrder: cleanChapterOrder,
    subjectChapterOuterColor: sanitizeHexColor(raw.subjectChapterOuterColor),
    subjectChapterInnerColor: sanitizeHexColor(raw.subjectChapterInnerColor),
    subjectChapterTextColor: sanitizeHexColor(raw.subjectChapterTextColor),
    subjectBoxColorsBySubject: cleanBoxColorsBySubject,
    subjectChapterBoxColors: cleanChapterBoxColors,
    notesShowPhysics:
      typeof raw.notesShowPhysics === 'boolean' ? raw.notesShowPhysics : true,
    notesShowChemistry:
      typeof raw.notesShowChemistry === 'boolean' ? raw.notesShowChemistry : true,
    notesShowMaths:
      typeof raw.notesShowMaths === 'boolean' ? raw.notesShowMaths : true,
    notesShowAddTeacherBtn:
      typeof raw.notesShowAddTeacherBtn === 'boolean' ? raw.notesShowAddTeacherBtn : true,
    notesShowDriveEditor:
      typeof raw.notesShowDriveEditor === 'boolean' ? raw.notesShowDriveEditor : true,
    notifShowComposer:
      typeof raw.notifShowComposer === 'boolean' ? raw.notifShowComposer : true,
    notifShowMarkAllBtn:
      typeof raw.notifShowMarkAllBtn === 'boolean' ? raw.notifShowMarkAllBtn : true,
    notifHeaderTitle:
      typeof raw.notifHeaderTitle === 'string' && raw.notifHeaderTitle.trim()
        ? raw.notifHeaderTitle.slice(0, 60)
        : base.notifHeaderTitle,
    mentorShowLibrary:
      typeof raw.mentorShowLibrary === 'boolean' ? raw.mentorShowLibrary : true,
    mentorShowStore:
      typeof raw.mentorShowStore === 'boolean' ? raw.mentorShowStore : true,
    mentorShowPost:
      typeof raw.mentorShowPost === 'boolean' ? raw.mentorShowPost : true,
    mentorShowVideo:
      typeof raw.mentorShowVideo === 'boolean' ? raw.mentorShowVideo : true,
    mentorShowAttendance:
      typeof raw.mentorShowAttendance === 'boolean' ? raw.mentorShowAttendance : true,
    mentorCustomLabels: cleanMentorLabels,
    mentorTileColors: cleanMentorColors,
    chapterDefaultTab: validChapterTabs.has(raw.chapterDefaultTab as ChapterTabId)
      ? (raw.chapterDefaultTab as ChapterTabId)
      : 'text-book',
    chapterDisabledTabs: Array.isArray(raw.chapterDisabledTabs)
      ? raw.chapterDisabledTabs.filter((x): x is ChapterTabId =>
          validChapterTabs.has(x as ChapterTabId)
        )
      : [],
    chapterTabLabels: cleanChapterTabLabels,
    chapterDotRadiationEnabled:
      typeof raw.chapterDotRadiationEnabled === 'boolean'
        ? raw.chapterDotRadiationEnabled
        : true,
    chapterVideoComingSoonTitle:
      typeof raw.chapterVideoComingSoonTitle === 'string'
        ? raw.chapterVideoComingSoonTitle.slice(0, 80)
        : '',
    chapterVideoComingSoonMsg:
      typeof raw.chapterVideoComingSoonMsg === 'string'
        ? raw.chapterVideoComingSoonMsg.slice(0, 240)
        : '',
    chapterShowAddPartBtn:
      typeof raw.chapterShowAddPartBtn === 'boolean'
        ? raw.chapterShowAddPartBtn
        : true,
  };
}

function loadAllConfigsMap(): Record<string, Partial<SectionAdminConfig>> {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(SECTION_ADMIN_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, Partial<SectionAdminConfig>>;
  } catch {
    return {};
  }
}

export function loadSectionAdminConfig(sectionKey: string): SectionAdminConfig {
  const map = loadAllConfigsMap();
  return normalizeSectionAdminConfig(sectionKey, map[sectionKey]);
}

export function saveSectionAdminConfig(
  sectionKey: string,
  config: SectionAdminConfig
): SectionAdminConfig {
  const normalized = normalizeSectionAdminConfig(sectionKey, config);
  try {
    if (typeof window !== 'undefined') {
      const map = loadAllConfigsMap();
      map[sectionKey] = normalized;
      window.localStorage.setItem(SECTION_ADMIN_STORAGE_KEY, JSON.stringify(map));
      window.dispatchEvent(
        new CustomEvent<{ sectionKey: string }>(SECTION_ADMIN_UPDATED_EVENT, {
          detail: { sectionKey },
        })
      );
    }
  } catch {
    // Ignore storage quota errors
  }
  return normalized;
}

export const SECTION_ADMIN_DEFAULTS_KEY = 'bhartea_section_admin_defaults_v1';

function loadAllDefaultsMap(): Record<string, Partial<SectionAdminConfig>> {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(SECTION_ADMIN_DEFAULTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, Partial<SectionAdminConfig>>;
  } catch {
    return {};
  }
}

export function loadSectionAdminDefault(sectionKey: string): SectionAdminConfig {
  const map = loadAllDefaultsMap();
  if (map[sectionKey]) {
    return normalizeSectionAdminConfig(sectionKey, map[sectionKey]);
  }
  return createDefaultSectionConfig(sectionKey);
}

export function saveSectionAdminDefault(
  sectionKey: string,
  config: SectionAdminConfig
): SectionAdminConfig {
  const normalized = normalizeSectionAdminConfig(sectionKey, config);
  try {
    if (typeof window !== 'undefined') {
      const map = loadAllDefaultsMap();
      map[sectionKey] = normalized;
      window.localStorage.setItem(SECTION_ADMIN_DEFAULTS_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage quota errors
  }
  return normalized;
}

export function resetSectionAdminConfig(sectionKey: string): SectionAdminConfig {
  const userDefault = loadAllDefaultsMap()[sectionKey];
  const fresh = userDefault
    ? normalizeSectionAdminConfig(sectionKey, userDefault)
    : createDefaultSectionConfig(sectionKey);
  try {
    if (typeof window !== 'undefined') {
      const map = loadAllConfigsMap();
      delete map[sectionKey];
      window.localStorage.setItem(SECTION_ADMIN_STORAGE_KEY, JSON.stringify(map));
      window.dispatchEvent(
        new CustomEvent<{ sectionKey: string }>(SECTION_ADMIN_UPDATED_EVENT, {
          detail: { sectionKey },
        })
      );
    }
  } catch {
    // Ignore storage quota errors
  }
  return fresh;
}

export function cloneSectionAdminConfigTo(
  sourceConfig: SectionAdminConfig,
  targetSectionKey: string
): SectionAdminConfig {
  const targetDefaultName = getDefaultPanelNameForSection(targetSectionKey);
  const cloned: SectionAdminConfig = {
    ...sourceConfig,
    sectionKey: targetSectionKey,
    panelName: targetDefaultName,
    bottomTabLabel: '',
  };
  return saveSectionAdminConfig(targetSectionKey, cloned);
}

export function useSectionAdminConfig(sectionKey: string): SectionAdminConfig {
  const [config, setConfig] = useState<SectionAdminConfig>(() =>
    loadSectionAdminConfig(sectionKey)
  );

  useEffect(() => {
    setConfig(loadSectionAdminConfig(sectionKey));
  }, [sectionKey]);

  useEffect(() => {
    const handleUpdate = (ev: Event) => {
      const customEv = ev as CustomEvent<{ sectionKey?: string }>;
      if (!customEv.detail?.sectionKey || customEv.detail.sectionKey === sectionKey) {
        setConfig(loadSectionAdminConfig(sectionKey));
      }
    };
    const handleStorage = (ev: StorageEvent) => {
      if (ev.key === SECTION_ADMIN_STORAGE_KEY) {
        setConfig(loadSectionAdminConfig(sectionKey));
      }
    };
    window.addEventListener(SECTION_ADMIN_UPDATED_EVENT, handleUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(SECTION_ADMIN_UPDATED_EVENT, handleUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, [sectionKey]);

  return config;
}

export function extractChapterAdminSlice(
  config: SectionAdminConfig
): ChapterAdminSlice {
  const cloneColorMap = (m: Record<string, ChapterBoxColors>) => {
    const out: Record<string, ChapterBoxColors> = {};
    for (const [k, v] of Object.entries(m)) {
      out[k] = { ...v };
    }
    return out;
  };
  const cloneOrderMap = (m: Record<string, string[]>) => {
    const out: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(m)) {
      out[k] = [...v];
    }
    return out;
  };
  return {
    subjectShowOfflineBadge: config.subjectShowOfflineBadge,
    subjectShowChapterNumbers: config.subjectShowChapterNumbers,
    subjectHiddenChapterIds: [...config.subjectHiddenChapterIds],
    subjectRenamedChapters: { ...config.subjectRenamedChapters },
    subjectExtraChapters: config.subjectExtraChapters.map((ch) => ({ ...ch })),
    subjectChapterOrder: cloneOrderMap(config.subjectChapterOrder),
    subjectChapterOuterColor: config.subjectChapterOuterColor,
    subjectChapterInnerColor: config.subjectChapterInnerColor,
    subjectChapterTextColor: config.subjectChapterTextColor,
    subjectBoxColorsBySubject: cloneColorMap(config.subjectBoxColorsBySubject),
    subjectChapterBoxColors: cloneColorMap(config.subjectChapterBoxColors),
  };
}

export function saveChapterAdminSlice(
  targetKey: 'subject' | 'pyq-subject',
  slice: ChapterAdminSlice
): SectionAdminConfig {
  const current = loadSectionAdminConfig(targetKey);
  return saveSectionAdminConfig(targetKey, {
    ...current,
    ...slice,
  });
}

export function resolveChapterBoxColors(
  config: Pick<
    ChapterAdminSlice,
    | 'subjectChapterOuterColor'
    | 'subjectChapterInnerColor'
    | 'subjectChapterTextColor'
    | 'subjectBoxColorsBySubject'
    | 'subjectChapterBoxColors'
  >,
  subjectId: string,
  chapterId: string,
  extraFallback?: { outerColor?: string; innerColor?: string; textColor?: string }
): { outerColor: string; innerColor: string; textColor: string } {
  const perChap = config.subjectChapterBoxColors?.[chapterId];
  const perSub = config.subjectBoxColorsBySubject?.[subjectId];
  return {
    outerColor:
      perChap?.outer ||
      extraFallback?.outerColor ||
      perSub?.outer ||
      config.subjectChapterOuterColor ||
      '',
    innerColor:
      perChap?.inner ||
      extraFallback?.innerColor ||
      perSub?.inner ||
      config.subjectChapterInnerColor ||
      '',
    textColor:
      perChap?.text ||
      extraFallback?.textColor ||
      perSub?.text ||
      config.subjectChapterTextColor ||
      '',
  };
}

export type OrderedChapterEntry<TBuiltIn extends { id: string }> =
  | { kind: 'built-in'; id: string; chapter: TBuiltIn }
  | { kind: 'extra'; id: string; extra: ExtraChapterItem };

export function buildOrderedChapterList<TBuiltIn extends { id: string }>(
  savedOrder: string[] | undefined,
  builtInChapters: TBuiltIn[],
  extraChapters: ExtraChapterItem[]
): OrderedChapterEntry<TBuiltIn>[] {
  const byId = new Map<string, OrderedChapterEntry<TBuiltIn>>();
  for (const ch of builtInChapters) {
    byId.set(ch.id, { kind: 'built-in', id: ch.id, chapter: ch });
  }
  for (const extra of extraChapters) {
    byId.set(extra.id, { kind: 'extra', id: extra.id, extra });
  }

  const ordered: OrderedChapterEntry<TBuiltIn>[] = [];
  const used = new Set<string>();

  if (Array.isArray(savedOrder)) {
    for (const id of savedOrder) {
      const entry = byId.get(id);
      if (entry && !used.has(id)) {
        ordered.push(entry);
        used.add(id);
      }
    }
  }

  for (const ch of builtInChapters) {
    if (!used.has(ch.id)) {
      ordered.push({ kind: 'built-in', id: ch.id, chapter: ch });
      used.add(ch.id);
    }
  }
  for (const extra of extraChapters) {
    if (!used.has(extra.id)) {
      ordered.push({ kind: 'extra', id: extra.id, extra });
      used.add(extra.id);
    }
  }

  return ordered;
}

export function getRenamedChapterName(
  config: Pick<ChapterAdminSlice, 'subjectRenamedChapters'>,
  chapterId: string,
  fallbackName: string
): string {
  return config.subjectRenamedChapters?.[chapterId]?.trim() || fallbackName;
}

