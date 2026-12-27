import {
  ArrowDown,
  ArrowUp,
  BellPlus,
  BookOpen,
  Check,
  Coins,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  GraduationCap,
  Layers,
  LayoutGrid,
  Minus,
  Palette,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { getSubjectById } from '../data/curriculum';
import { PYQ_YEAR_FILTERS } from '../data/pyqChapterQuestions';
import { SUBJECT_META } from '../data/subjectMeta';
import {
  ChapterLectureItem,
  ChapterTabId,
  HomeCategoryId,
  SubjectId,
} from '../types';
import { CHAPTER_TABS, getDefaultChapterParts } from './ChapterDrillView';
import {
  AbcTileItem,
  ChapterAdminSlice,
  cloneSectionAdminConfigTo,
  createDefaultSectionConfig,
  DEFAULT_STORE_CATEGORIES,
  extractChapterAdminSlice,
  HomeCustomCategoryItem,
  loadSectionAdminConfig,
  MentorModuleId,
  normalizeSectionAdminConfig,
  resetSectionAdminConfig,
  saveChapterAdminSlice,
  saveSectionAdminConfig,
  saveSectionAdminDefault,
  SECTION_DEFAULT_NAMES,
  SectionAdminConfig,
  SectionBannerItem,
  SectionBannerTarget,
  SectionCustomCardItem,
  StoreCategoryConfigItem,
} from '../utils/sectionAdminStore';
import {
  ChapterTargetKey,
  SubjectChaptersAdminEditor,
} from './SubjectChaptersAdminEditor';
import {
  RgbColorTrigger,
  TopBarColorButton,
  useTopBarTheme,
  useTopBarThemeController,
} from './TopBarThemeSystem';

interface SectionAdminModalProps {
  isOpen: boolean;
  sectionKey: string;
  config: SectionAdminConfig;
  coins: number;
  activeSubjectId?: SubjectId;
  activeChapterId?: string;
  lecturesByScope?: Record<string, ChapterLectureItem[]>;
  onUpdateLectures?: (scopeKey: string, lectures: ChapterLectureItem[]) => void;
  activeTopBarKey?: string;
  activeTopBarLabel?: string;
  onSendNotification?: (title: string, message: string) => void;
  onSetCoins: (nextCoins: number) => void;
  onClose: () => void;
}

type ModalTabId = 'studio' | 'chapters' | 'general' | 'banners' | 'design';

const COLOR_PRESETS: {
  name: string;
  pageBg: string;
  accent: string;
  text: string;
}[] = [
  { name: 'Default', pageBg: '', accent: '', text: '' },
  { name: 'Sapphire', pageBg: '#070E24', accent: '#38BDF8', text: '#F8FAFC' },
  { name: 'Emerald', pageBg: '#041A14', accent: '#34D399', text: '#ECFDF5' },
  { name: 'Royal Gold', pageBg: '#110D06', accent: '#FBBF24', text: '#FEFCE8' },
  { name: 'Violet', pageBg: '#130926', accent: '#C084FC', text: '#FAF5FF' },
  { name: 'Crimson', pageBg: '#1D0910', accent: '#FB7185', text: '#FFF1F2' },
];

const BANNER_TARGETS: { value: SectionBannerTarget; label: string }[] = [
  { value: 'none', label: 'No Action (Display Only)' },
  { value: 'home', label: 'Home Screen' },
  { value: 'pyq', label: 'PYQ Tab' },
  { value: 'test', label: 'Mock Tests Tab' },
  { value: 'store', label: 'Book Store' },
  { value: 'coin-game', label: 'Coin Game' },
  { value: 'notes', label: 'Notes Vault' },
  { value: 'library', label: 'My Library' },
  { value: 'abc', label: 'ABC Zone' },
  { value: 'bookmark', label: 'Bookmarks' },
  { value: 'analysis', label: 'Analysis' },
  { value: 'notifications', label: 'Notifications' },
  { value: 'settings', label: 'Settings' },
  { value: 'external', label: 'External URL (https://)' },
];

const CATEGORY_DEFAULT_LABELS: { id: HomeCategoryId; defaultLabel: string }[] = [
  { id: 'book', defaultLabel: 'Book' },
  { id: 'revision', defaultLabel: 'Revision' },
  { id: 'formula', defaultLabel: 'Formula' },
  { id: 'notes', defaultLabel: 'Notes' },
  { id: 'practice', defaultLabel: 'Practice' },
];

const MENTOR_MODULES: {
  id: MentorModuleId;
  defaultLabel: string;
  fallbackHex: string;
}[] = [
  { id: 'library', defaultLabel: 'BHARTEA LIBRARY', fallbackHex: '#2A1708' },
  { id: 'store', defaultLabel: 'STORE', fallbackHex: '#0E1E4F' },
  { id: 'post', defaultLabel: 'POST', fallbackHex: '#281038' },
  { id: 'video', defaultLabel: 'VIDEOS', fallbackHex: '#340D1B' },
  { id: 'attendance', defaultLabel: 'ATTENDANCE', fallbackHex: '#072B1D' },
];

function cloneAdminConfig(c: SectionAdminConfig): SectionAdminConfig {
  const cloneColorMap = (m: SectionAdminConfig['subjectBoxColorsBySubject']) => {
    const out: SectionAdminConfig['subjectBoxColorsBySubject'] = {};
    if (m && typeof m === 'object') {
      for (const [k, v] of Object.entries(m)) {
        out[k] = { ...v };
      }
    }
    return out;
  };
  const cloneOrderMap = (m: SectionAdminConfig['subjectChapterOrder']) => {
    const out: SectionAdminConfig['subjectChapterOrder'] = {};
    if (m && typeof m === 'object') {
      for (const [k, v] of Object.entries(m)) {
        out[k] = [...v];
      }
    }
    return out;
  };
  return {
    ...c,
    customBanners: c.customBanners.map((b) => ({ ...b })),
    customCards: c.customCards.map((card) => ({ ...card })),
    homeDisabledBuiltInCategories: [...c.homeDisabledBuiltInCategories],
    homeCategoriesOrder: [...c.homeCategoriesOrder],
    homeCustomCategories: c.homeCustomCategories.map((cat) => ({ ...cat })),
    homeCategoryLabels: { ...c.homeCategoryLabels },
    homeSubjectLabels: { ...c.homeSubjectLabels },
    pyqDisabledBuiltInCategories: [...c.pyqDisabledBuiltInCategories],
    pyqCategoriesOrder: [...c.pyqCategoriesOrder],
    pyqCustomCategories: c.pyqCustomCategories.map((cat) => ({ ...cat })),
    pyqCategoryLabels: { ...c.pyqCategoryLabels },
    storeCategories: c.storeCategories.map((sc) => ({ ...sc })),
    testHiddenYears: [...c.testHiddenYears],
    abcTiles: c.abcTiles.map((tile) => ({ ...tile })),
    subjectHiddenChapterIds: [...c.subjectHiddenChapterIds],
    subjectRenamedChapters: { ...c.subjectRenamedChapters },
    subjectExtraChapters: c.subjectExtraChapters.map((ch) => ({ ...ch })),
    subjectChapterOrder: cloneOrderMap(c.subjectChapterOrder),
    subjectBoxColorsBySubject: cloneColorMap(c.subjectBoxColorsBySubject),
    subjectChapterBoxColors: cloneColorMap(c.subjectChapterBoxColors),
    mentorCustomLabels: { ...c.mentorCustomLabels },
    mentorTileColors: { ...c.mentorTileColors },
    chapterDisabledTabs: [...c.chapterDisabledTabs],
    chapterTabLabels: { ...c.chapterTabLabels },
  };
}

function getSectionStudioMeta(sectionKey: string): {
  hasDedicatedStudio: boolean;
  label: string;
  subtitle: string;
  Icon: React.FC<{ className?: string }>;
} {
  if (sectionKey === 'home') {
    return {
      hasDedicatedStudio: true,
      label: 'Home Studio',
      subtitle: 'Categories Add/Remove, Subject Rows, Mentor Box & Colors',
      Icon: LayoutGrid,
    };
  }
  if (sectionKey === 'pyq') {
    return {
      hasDedicatedStudio: true,
      label: 'PYQ Studio',
      subtitle: 'PYQ Banner, Subject Cards, Mentor Box & Labels',
      Icon: Layers,
    };
  }
  if (sectionKey === 'store') {
    return {
      hasDedicatedStudio: true,
      label: 'Store Studio',
      subtitle: 'Store Categories Add/Remove, Coin Limit, Search & Grid',
      Icon: ShoppingBag,
    };
  }
  if (sectionKey === 'test') {
    return {
      hasDedicatedStudio: true,
      label: 'Test Studio',
      subtitle: 'Year Filters, Exam Modes, Marking (+4/-1) & Solutions',
      Icon: Trophy,
    };
  }
  if (sectionKey === 'abc') {
    return {
      hasDedicatedStudio: true,
      label: 'ABC Studio',
      subtitle: 'ABC Zone Tiles Add/Remove, Columns & Navigation',
      Icon: FolderKanban,
    };
  }
  if (sectionKey === 'subject' || sectionKey === 'pyq-subject') {
    return {
      hasDedicatedStudio: true,
      label: 'Chapters Studio',
      subtitle: 'Rename, Add, Reorder Chapters & Outer/Inner Box Colors',
      Icon: BookOpen,
    };
  }
  if (sectionKey === 'notes') {
    return {
      hasDedicatedStudio: true,
      label: 'Notes Studio',
      subtitle: 'Subject Rows, Add Teacher, Drive Editor & RGB Colors',
      Icon: FileText,
    };
  }
  if (sectionKey === 'notifications') {
    return {
      hasDedicatedStudio: true,
      label: 'Alert Studio',
      subtitle: 'Instant Broadcast Alert, Composer & Mark Read Controls',
      Icon: BellPlus,
    };
  }
  if (
    sectionKey === 'mentor-11th' ||
    sectionKey === 'mentor-12th' ||
    sectionKey === 'mentor-dropper'
  ) {
    return {
      hasDedicatedStudio: true,
      label: 'Mentor Studio',
      subtitle: 'Track Tiles Show/Hide, Rename & RGB Card Colors',
      Icon: GraduationCap,
    };
  }
  if (sectionKey === 'chapter') {
    return {
      hasDedicatedStudio: true,
      label: 'Chapter Studio',
      subtitle: 'Chapter Tabs, Parts & 16:9 Thumbnails, Video Status & Dot Effects',
      Icon: BookOpen,
    };
  }
  return {
    hasDedicatedStudio: false,
    label: 'Section Studio',
    subtitle: 'Panel Name, Notice Banner, Custom Note & Coins Balance',
    Icon: SlidersHorizontal,
  };
}

export const SectionAdminModal: React.FC<SectionAdminModalProps> = ({
  isOpen,
  sectionKey,
  config,
  coins,
  activeSubjectId,
  activeChapterId,
  lecturesByScope,
  onUpdateLectures,
  activeTopBarKey,
  activeTopBarLabel,
  onSendNotification,
  onSetCoins,
  onClose,
}) => {
  const [draft, setDraft] = useState<SectionAdminConfig>(() =>
    cloneAdminConfig(config)
  );
  const [activeTab, setActiveTab] = useState<ModalTabId>('studio');
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [coinsDraft, setCoinsDraft] = useState(String(coins));
  const [studioSubjectId, setStudioSubjectId] = useState<SubjectId>(
    activeSubjectId || 'physics-11'
  );
  const showChaptersTab = sectionKey === 'home' || sectionKey === 'pyq';
  const [homeChapterSlice, setHomeChapterSlice] = useState<ChapterAdminSlice>(
    () => extractChapterAdminSlice(loadSectionAdminConfig('subject'))
  );
  const [pyqChapterSlice, setPyqChapterSlice] = useState<ChapterAdminSlice>(
    () => extractChapterAdminSlice(loadSectionAdminConfig('pyq-subject'))
  );
  const [homeChaptersDirty, setHomeChaptersDirty] = useState(false);
  const [pyqChaptersDirty, setPyqChaptersDirty] = useState(false);

  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastSent, setBroadcastSent] = useState(false);
  const [jsonCopied, setJsonCopied] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [cloneTargetKey, setCloneTargetKey] = useState<string>(() =>
    sectionKey === 'home' ? 'pyq' : 'home'
  );
  const [cloneFeedback, setCloneFeedback] = useState<string | null>(null);
  const [defaultSavedFeedback, setDefaultSavedFeedback] = useState(false);

  const handleSetDefault = () => {
    saveSectionAdminDefault(sectionKey, draft);
    setDefaultSavedFeedback(true);
    window.setTimeout(() => setDefaultSavedFeedback(false), 1800);
  };

  const topBarController = useTopBarThemeController();
  const adminBarKey = `admin-panel:${sectionKey}`;
  const adminBarLabel = `${draft.panelName.trim() || sectionKey} Admin Top Bar`;
  const { headerStyle: adminBarStyle } = useTopBarTheme(adminBarKey);
  const resolvedTopBarKey = activeTopBarKey || `topbar:${sectionKey}`;
  const resolvedTopBarLabel =
    activeTopBarLabel || `${draft.panelName || sectionKey} Top Bar`;
  const activeTopBarTheme = topBarController
    ? topBarController.getTheme(resolvedTopBarKey)
    : null;

  const studioMeta = getSectionStudioMeta(sectionKey);

  const lastOpenedSessionRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      lastOpenedSessionRef.current = null;
      return;
    }
    const sessionKey = `${sectionKey}:${activeSubjectId || ''}`;
    if (lastOpenedSessionRef.current === sessionKey) {
      return;
    }
    lastOpenedSessionRef.current = sessionKey;

    setDraft(cloneAdminConfig(config));
    setCoinsDraft(String(coins));
    setSavedFeedback(false);
    setActiveTab('studio');
    if (activeSubjectId) {
      setStudioSubjectId(activeSubjectId);
    }
    setHomeChapterSlice(
      extractChapterAdminSlice(loadSectionAdminConfig('subject'))
    );
    setPyqChapterSlice(
      extractChapterAdminSlice(loadSectionAdminConfig('pyq-subject'))
    );
    setHomeChaptersDirty(false);
    setPyqChaptersDirty(false);
    setBroadcastSent(false);
    setJsonCopied(false);
    setImportOpen(false);
    setImportJsonText('');
    setImportStatus(null);
    setCloneFeedback(null);
    setCloneTargetKey(sectionKey === 'home' ? 'pyq' : 'home');
  }, [isOpen, config, coins, activeSubjectId, sectionKey]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isHomeLike = sectionKey === 'home' || sectionKey === 'pyq';

  const moveArrayItem = <T,>(items: T[], idx: number, dir: -1 | 1): T[] => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return items;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    return copy;
  };

  const handleSave = () => {
    const saved = saveSectionAdminConfig(sectionKey, draft);
    setDraft(cloneAdminConfig(saved));
    if (showChaptersTab) {
      if (sectionKey === 'home' && homeChaptersDirty) {
        const savedHome = saveChapterAdminSlice('subject', homeChapterSlice);
        setHomeChapterSlice(extractChapterAdminSlice(savedHome));
        setHomeChaptersDirty(false);
      }
      if (sectionKey === 'pyq' && pyqChaptersDirty) {
        const savedPyq = saveChapterAdminSlice('pyq-subject', pyqChapterSlice);
        setPyqChapterSlice(extractChapterAdminSlice(savedPyq));
        setPyqChaptersDirty(false);
      }
    }
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1500);
  };

  const handleResetSection = () => {
    resetSectionAdminConfig(sectionKey);
    setDraft(cloneAdminConfig(createDefaultSectionConfig(sectionKey)));
  };

  // --- Home Custom Categories Helpers ---
  const toggleBuiltInCategory = (catId: HomeCategoryId) => {
    setDraft((prev) => {
      const exists = prev.homeDisabledBuiltInCategories.includes(catId);
      return {
        ...prev,
        homeDisabledBuiltInCategories: exists
          ? prev.homeDisabledBuiltInCategories.filter((x) => x !== catId)
          : [...prev.homeDisabledBuiltInCategories, catId],
      };
    });
  };

  const addHomeCustomCategory = () => {
    const nextItem: HomeCustomCategoryItem = {
      id: `hcat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      enabled: true,
      label: 'New Tab',
      bgColor: '#0D1322',
      accentColor: '#38BDF8',
      targetType: 'store',
      externalUrl: '',
    };
    setDraft((prev) => ({
      ...prev,
      homeCustomCategories: [...prev.homeCustomCategories, nextItem],
    }));
  };

  const updateHomeCustomCategory = (
    id: string,
    patch: Partial<HomeCustomCategoryItem>
  ) => {
    setDraft((prev) => ({
      ...prev,
      homeCustomCategories: prev.homeCustomCategories.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    }));
  };

  const removeHomeCustomCategory = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      homeCustomCategories: prev.homeCustomCategories.filter((c) => c.id !== id),
    }));
  };

  // --- Store Categories Helpers ---
  const addStoreCategory = () => {
    const item: StoreCategoryConfigItem = {
      id: `store-cat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: 'New Category',
      isBuiltIn: false,
      enabled: true,
      accentColor: '#38BDF8',
    };
    setDraft((prev) => ({
      ...prev,
      storeCategories: [...prev.storeCategories, item],
    }));
  };

  const updateStoreCategory = (
    id: string,
    patch: Partial<StoreCategoryConfigItem>
  ) => {
    setDraft((prev) => ({
      ...prev,
      storeCategories: prev.storeCategories.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    }));
  };

  const removeStoreCategory = (id: string) => {
    setDraft((prev) => {
      const next = prev.storeCategories.filter((c) => c.id !== id);
      return {
        ...prev,
        storeCategories:
          next.length > 0
            ? next
            : DEFAULT_STORE_CATEGORIES.map((c) => ({ ...c })),
      };
    });
  };

  // --- Test Hidden Years Helper ---
  const toggleTestYear = (yearKey: string) => {
    setDraft((prev) => {
      const hidden = prev.testHiddenYears.includes(yearKey);
      return {
        ...prev,
        testHiddenYears: hidden
          ? prev.testHiddenYears.filter((y) => y !== yearKey)
          : [...prev.testHiddenYears, yearKey],
      };
    });
  };

  // --- ABC Zone Tiles Helpers ---
  const addAbcTile = () => {
    const tile: AbcTileItem = {
      id: `abc-tile-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      enabled: true,
      title: 'New Category Tile',
      subtitle: 'Tap to explore this section',
      badge: 'FEATURED',
      bgColor: '#111C3D',
      accentColor: '#38BDF8',
      targetType: 'home',
      externalUrl: '',
    };
    setDraft((prev) => ({
      ...prev,
      abcTiles: [...prev.abcTiles, tile],
    }));
  };

  const updateAbcTile = (id: string, patch: Partial<AbcTileItem>) => {
    setDraft((prev) => ({
      ...prev,
      abcTiles: prev.abcTiles.map((t) =>
        t.id === id ? { ...t, ...patch } : t
      ),
    }));
  };

  const removeAbcTile = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      abcTiles: prev.abcTiles.filter((t) => t.id !== id),
    }));
  };

  // --- Chapters Slice Updater (shared across ALL admin panels) ---
  const updateDraftChapterSlice = (
    updater: (prev: ChapterAdminSlice) => ChapterAdminSlice
  ) => {
    setDraft((prev) => {
      const nextSlice = updater(extractChapterAdminSlice(prev));
      return {
        ...prev,
        ...nextSlice,
      };
    });
  };

  const updateSharedChapterSlice = (
    target: ChapterTargetKey,
    updater: (prev: ChapterAdminSlice) => ChapterAdminSlice
  ) => {
    if (target === 'pyq-subject') {
      setPyqChapterSlice(updater);
      setPyqChaptersDirty(true);
    } else {
      setHomeChapterSlice(updater);
      setHomeChaptersDirty(true);
    }
  };

  // --- Banners & Custom Cards Helpers ---
  const addBanner = () => {
    const newBanner: SectionBannerItem = {
      id: `banner-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      enabled: true,
      kicker: 'NEW UPDATE',
      title: 'Apna Banner Title Yahan Likhein',
      subtitle: 'Details ya offer yahan likhein',
      ctaLabel: 'Open Now',
      rightTop: 'BHARTEA',
      rightMid: 'SPECIAL',
      rightBottom: 'ACTIVE',
      bgColor: '#111C3D',
      accentColor: '#FACC15',
      textColor: '#FFFFFF',
      targetType: 'none',
      externalUrl: '',
    };
    setDraft((prev) => ({
      ...prev,
      customBanners: [...prev.customBanners, newBanner],
    }));
  };

  const updateBanner = (
    id: string,
    patch: Partial<SectionBannerItem>
  ) => {
    setDraft((prev) => ({
      ...prev,
      customBanners: prev.customBanners.map((b) =>
        b.id === id ? { ...b, ...patch } : b
      ),
    }));
  };

  const duplicateBanner = (banner: SectionBannerItem) => {
    setDraft((prev) => ({
      ...prev,
      customBanners: [
        ...prev.customBanners,
        {
          ...banner,
          id: `banner-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: `${banner.title} (Copy)`.slice(0, 100),
        },
      ],
    }));
  };

  const removeBanner = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      customBanners: prev.customBanners.filter((b) => b.id !== id),
    }));
  };

  const addCustomCard = () => {
    const newCard: SectionCustomCardItem = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      enabled: true,
      badge: 'INFO',
      title: 'Custom Card Heading',
      body: 'Student ke liye important text ya instructions yahan likhein.',
      bgColor: '#0E162E',
      accentColor: '#38BDF8',
      textColor: '#F8FAFC',
      actionLabel: '',
      targetType: 'none',
      externalUrl: '',
    };
    setDraft((prev) => ({
      ...prev,
      customCards: [...prev.customCards, newCard],
    }));
  };

  const updateCustomCard = (
    id: string,
    patch: Partial<SectionCustomCardItem>
  ) => {
    setDraft((prev) => ({
      ...prev,
      customCards: prev.customCards.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    }));
  };

  const removeCustomCard = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      customCards: prev.customCards.filter((c) => c.id !== id),
    }));
  };

  const duplicateCustomCard = (card: SectionCustomCardItem) => {
    setDraft((prev) => ({
      ...prev,
      customCards: [
        ...prev.customCards,
        {
          ...card,
          id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: `${card.title} (Copy)`.slice(0, 90),
        },
      ],
    }));
  };

  const applyCoinsValue = (nextVal: number) => {
    const clamped = Math.max(0, Math.min(9999999, Math.round(nextVal)));
    setCoinsDraft(String(clamped));
    onSetCoins(clamped);
  };

  const isBottomTabSection =
    sectionKey === 'home' ||
    sectionKey === 'pyq' ||
    sectionKey === 'test' ||
    sectionKey === 'store' ||
    sectionKey === 'abc';

  const DEFAULT_TAB_LABEL_MAP: Record<string, string> = {
    home: 'BHARTEA',
    pyq: 'PYQ',
    test: 'TEST',
    store: 'STORE',
    abc: 'ABC',
  };

  const tabs: {
    id: ModalTabId;
    label: string;
    Icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'studio', label: studioMeta.label, Icon: studioMeta.Icon },
    ...(showChaptersTab
      ? [
          {
            id: 'chapters' as const,
            label:
              (sectionKey === 'pyq' ? pyqChaptersDirty : homeChaptersDirty)
                ? 'Chapters *'
                : 'Chapters',
            Icon: BookOpen,
          },
        ]
      : []),
    ...(studioMeta.hasDedicatedStudio
      ? [
          {
            id: 'general' as const,
            label: 'TopBar & Notice',
            Icon: SlidersHorizontal,
          },
        ]
      : []),
    {
      id: 'banners',
      label: `Banners (${draft.customBanners.length})`,
      Icon: Sparkles,
    },
    { id: 'design', label: 'Theme & Backup', Icon: Palette },
  ];

  const renderNoticeAndCoinsBlocks = () => (
    <>
      {/* Per-Section Top Navigation Bar Studio */}
      <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-amber-400/30 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs sm:text-sm font-extrabold text-amber-300">
              Top Navigation Bar Studio
            </div>
            <div className="text-[11px] text-slate-400">
              Har screen ka apna alag Top Bar title, color aur visibility
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft.topBarVisible}
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                topBarVisible: !prev.topBarVisible,
              }))
            }
            className={`px-3 py-1 rounded-xl border text-xs font-extrabold cursor-pointer shrink-0 ${
              draft.topBarVisible
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-white/5 border-white/15 text-slate-400'
            }`}
          >
            {draft.topBarVisible ? 'SHOW' : 'HIDE'}
          </button>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-300 block">
            Custom Top Bar Title (blank = default)
          </span>
          <input
            type="text"
            maxLength={40}
            value={draft.topBarTitle}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, topBarTitle: e.target.value }))
            }
            placeholder="e.g. GURUKUL BHARTEA ya custom heading..."
            className="w-full h-9 px-3 rounded-xl bg-black/60 border border-white/15 focus:border-amber-400 focus:outline-none text-xs font-bold text-white placeholder:text-slate-500"
          />
        </label>

        {isBottomTabSection && (
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-slate-300 block">
              Bottom Tab Icon Label (Default: {DEFAULT_TAB_LABEL_MAP[sectionKey]})
            </span>
            <input
              type="text"
              maxLength={14}
              value={draft.bottomTabLabel}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  bottomTabLabel: e.target.value,
                }))
              }
              placeholder={DEFAULT_TAB_LABEL_MAP[sectionKey]}
              className="w-full h-9 px-3 rounded-xl bg-black/60 border border-white/15 focus:border-amber-400 focus:outline-none text-xs font-bold text-white placeholder:text-slate-500"
            />
          </label>
        )}

        {topBarController && (
          <div className="rounded-xl bg-black/60 border border-white/10 p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-lg border border-white/25 shrink-0"
                style={{
                  backgroundColor: activeTopBarTheme
                    ? `rgb(${activeTopBarTheme.r}, ${activeTopBarTheme.g}, ${activeTopBarTheme.b})`
                    : '#2B140A',
                }}
              />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-white truncate">
                  {resolvedTopBarLabel}
                </div>
                <div className="text-[10px] font-mono-tabular text-slate-400 truncate">
                  {activeTopBarTheme
                    ? `rgb(${activeTopBarTheme.r}, ${activeTopBarTheme.g}, ${activeTopBarTheme.b}) · ${activeTopBarTheme.intensity}%`
                    : 'Default Theme'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {activeTopBarTheme && (
                <button
                  type="button"
                  onClick={() => topBarController.resetTheme(resolvedTopBarKey)}
                  className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-rose-300 cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  topBarController.openPicker({
                    barKey: resolvedTopBarKey,
                    barLabel: resolvedTopBarLabel,
                    previewTitle:
                      draft.topBarTitle.trim() ||
                      draft.panelName ||
                      sectionKey.toUpperCase(),
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                <span>RGB Color</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Panel Name Editor */}
      <label className="block rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-extrabold text-white">
            Admin Panel Ka Naam
          </span>
          <span className="text-[10.5px] text-slate-400">
            Floating icon par dikhega
          </span>
        </div>
        <input
          type="text"
          maxLength={28}
          value={draft.panelName}
          onChange={(e) =>
            setDraft((prev) => ({ ...prev, panelName: e.target.value }))
          }
          placeholder="Section Name..."
          className="w-full h-9 px-3 rounded-xl bg-black/60 border border-amber-400/35 focus:border-amber-400 focus:outline-none text-xs sm:text-sm font-bold text-white"
        />
      </label>

      {/* Coins / Admin Balance Control */}
      <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-extrabold text-white">
              Coins / Balance Manager
            </span>
          </div>
          <span className="text-xs font-extrabold font-mono-tabular text-amber-300">
            {coins} Coins (₹{(coins / 100).toFixed(2)})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={9999999}
            value={coinsDraft}
            aria-label="Set Coins Balance"
            onChange={(e) => setCoinsDraft(e.target.value)}
            className="flex-1 h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-sm font-bold font-mono-tabular text-white focus:outline-none focus:border-amber-400"
          />
          <button
            type="button"
            onClick={() => {
              const val = parseInt(coinsDraft, 10);
              if (Number.isFinite(val)) applyCoinsValue(val);
            }}
            className="h-9 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
          >
            Set Balance
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {[
            { label: '+100', delta: 100 },
            { label: '+500', delta: 500 },
            { label: '+2000', delta: 2000 },
            { label: '-100', delta: -100 },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => applyCoinsValue(coins + btn.delta)}
              className="py-1.5 rounded-lg bg-black/60 hover:bg-white/10 border border-white/10 text-[11px] font-extrabold font-mono-tabular text-slate-200 cursor-pointer"
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section Header Notice Banner */}
      <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs sm:text-sm font-extrabold text-white">
              Section Top Notice / Title
            </div>
            <div className="text-[11px] text-slate-400">
              Screen ke upar custom heading/notice dikhayein
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft.headerNoticeEnabled}
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                headerNoticeEnabled: !prev.headerNoticeEnabled,
              }))
            }
            className={`px-3 py-1 rounded-xl border text-xs font-extrabold cursor-pointer ${
              draft.headerNoticeEnabled
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-white/5 border-white/15 text-slate-300'
            }`}
          >
            {draft.headerNoticeEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <input
          type="text"
          maxLength={100}
          value={draft.headerTitle}
          onChange={(e) =>
            setDraft((prev) => ({ ...prev, headerTitle: e.target.value }))
          }
          placeholder="Section Header Title..."
          className="w-full h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
        />
        <textarea
          rows={2}
          maxLength={240}
          value={draft.headerSubtitle}
          onChange={(e) =>
            setDraft((prev) => ({
              ...prev,
              headerSubtitle: e.target.value,
            }))
          }
          placeholder="Subtitle ya message..."
          className="w-full p-2.5 rounded-xl bg-black/60 border border-white/15 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
        />

        <div className="grid grid-cols-2 gap-2">
          <RgbColorTrigger
            label="Header Bg"
            subtitle={`${draft.panelName || sectionKey} · Header Notice`}
            value={draft.headerBgColor}
            fallbackHex="#111A33"
            resetValue="#111A33"
            placeholder="Default"
            onChange={(v) =>
              setDraft((prev) => ({ ...prev, headerBgColor: v }))
            }
          />
          <RgbColorTrigger
            label="Header Text"
            subtitle={`${draft.panelName || sectionKey} · Header Notice`}
            value={draft.headerTextColor}
            fallbackHex="#F8FAFC"
            resetValue="#F8FAFC"
            placeholder="Default"
            onChange={(v) =>
              setDraft((prev) => ({ ...prev, headerTextColor: v }))
            }
          />
        </div>
      </div>

      {/* Custom Note Box */}
      <label className="block rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-1.5">
        <span className="text-xs sm:text-sm font-extrabold text-white block">
          Custom Section Note / Text
        </span>
        <textarea
          rows={3}
          maxLength={600}
          value={draft.customNoteText}
          onChange={(e) =>
            setDraft((prev) => ({
              ...prev,
              customNoteText: e.target.value,
            }))
          }
          placeholder="Koi bhi notice, timetable ya text likhein (blank chhodne par hide rahega)..."
          className="w-full p-2.5 rounded-xl bg-black/60 border border-white/15 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
        />
      </label>
    </>
  );

  const renderToggleRow = (
    label: string,
    checked: boolean,
    onToggle: () => void,
    hint?: string
  ) => (
    <div className="flex items-center justify-between gap-2 py-1.5 border-b border-white/5 last:border-b-0">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-200">{label}</div>
        {hint && <div className="text-[10.5px] text-slate-400">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`px-3 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer shrink-0 ${
          checked
            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
            : 'bg-white/5 border-white/15 text-slate-400'
        }`}
      >
        {checked ? 'SHOW' : 'HIDE'}
      </button>
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Admin Panel for ${draft.panelName || sectionKey}`}
      className="fixed inset-0 z-[120] w-screen h-[100dvh] bg-black flex flex-col overflow-hidden text-slate-100"
    >
      {/* Dedicated Per-Admin-Panel Top Navigation Bar */}
      <header
        style={adminBarStyle}
        className="relative w-full pt-[env(safe-area-inset-top,0px)] border-b border-white/15 bg-black shadow-[0_6px_22px_rgba(0,0,0,0.65)] shrink-0"
      >
        <div className="app-bar-safe-x w-full h-14 sm:h-16 px-3 sm:px-5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/50 text-amber-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold tracking-wide text-white truncate leading-tight">
                {draft.panelName.trim() || sectionKey} · Admin Panel
              </h2>
              <p className="text-[10.5px] sm:text-[11px] text-slate-300/80 truncate leading-tight mt-0.5">
                {studioMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <TopBarColorButton
              barKey={adminBarKey}
              barLabel={adminBarLabel}
              previewTitle={`${draft.panelName.trim() || sectionKey} · Admin Panel`}
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Panel and Go Back"
              title="Band karein aur back jayein"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-100 flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-transform"
            >
              <X className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Admin Panel Sections"
        className="px-3 sm:px-5 py-2 border-b border-white/10 bg-black shrink-0"
      >
        <div className="max-w-3xl mx-auto flex items-center gap-1.5 overflow-x-auto">
          {tabs.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                  active
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-[rgba(66,66,66,0.6)] text-slate-200 hover:bg-[rgba(86,86,86,0.7)] hover:text-white border border-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Section Status Strip */}
      <div className="px-3 sm:px-5 py-1.5 border-b border-white/10 bg-black shrink-0">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2 text-[10px] font-semibold text-slate-400 overflow-x-auto">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-amber-300 font-bold">
              Banners: {draft.customBanners.filter((b) => b.enabled).length}/
              {draft.customBanners.length}
            </span>
            <span>·</span>
            <span className="text-sky-300 font-bold">
              Cards: {draft.customCards.filter((c) => c.enabled).length}/
              {draft.customCards.length}
            </span>
            <span>·</span>
            <span
              className={
                activeTopBarTheme ? 'text-emerald-300 font-bold' : 'text-slate-400'
              }
            >
              Screen TopBar: {activeTopBarTheme ? 'Custom RGB' : 'Default'}
            </span>
          </div>
          {topBarController && (
            <button
              type="button"
              onClick={() =>
                topBarController.openPicker({
                  barKey: resolvedTopBarKey,
                  barLabel: resolvedTopBarLabel,
                  previewTitle:
                    draft.topBarTitle.trim() ||
                    draft.panelName ||
                    sectionKey.toUpperCase(),
                })
              }
              className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/15 text-amber-300 font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Palette className="w-3 h-3" aria-hidden="true" />
              <span>Edit Screen Bar</span>
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4">
        <div className="max-w-3xl mx-auto space-y-3.5 pb-4">
          {/* ======================== TAB 1: SECTION-TAILORED STUDIO ======================== */}
          {activeTab === 'studio' && (
            <>
              {/* HOME & PYQ STUDIO */}
              {isHomeLike && (
                <div className="space-y-3.5">
                  {sectionKey === 'home' && (
                    <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs sm:text-sm font-extrabold text-white">
                            Study Categories Manager (Add / Remove)
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Categories increase/decrease karein aur naam/color badlein
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={addHomeCustomCategory}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add Category</span>
                        </button>
                      </div>

                      {/* 5 Built-in Categories */}
                      <div className="space-y-1.5">
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                          Built-in Categories (Reorder, Rename &amp; Active/Hidden)
                        </div>
                        {(() => {
                          const currentOrder =
                            draft.homeCategoriesOrder && draft.homeCategoriesOrder.length > 0
                              ? draft.homeCategoriesOrder
                              : CATEGORY_DEFAULT_LABELS.map((c) => c.id);
                          const orderedItems = currentOrder
                            .map((id) => CATEGORY_DEFAULT_LABELS.find((c) => c.id === id))
                            .filter(Boolean) as typeof CATEGORY_DEFAULT_LABELS;

                          return orderedItems.map((cat, idx) => {
                            const isEnabled =
                              !draft.homeDisabledBuiltInCategories.includes(cat.id);
                            return (
                              <div
                                key={cat.id}
                                className="flex items-center gap-1.5 rounded-xl bg-black/60 border border-white/10 px-2.5 py-1.5"
                              >
                                <input
                                  type="text"
                                  maxLength={20}
                                  value={draft.homeCategoryLabels[cat.id] ?? ''}
                                  placeholder={cat.defaultLabel}
                                  onChange={(e) =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      homeCategoryLabels: {
                                        ...prev.homeCategoryLabels,
                                        [cat.id]: e.target.value,
                                      },
                                    }))
                                  }
                                  className="flex-1 min-w-0 h-7 px-2 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/10 text-xs font-semibold text-white placeholder:text-slate-500"
                                />
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() =>
                                    setDraft((p) => ({
                                      ...p,
                                      homeCategoriesOrder: moveArrayItem(currentOrder, idx, -1),
                                    }))
                                  }
                                  aria-label="Move built-in category up"
                                  className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === orderedItems.length - 1}
                                  onClick={() =>
                                    setDraft((p) => ({
                                      ...p,
                                      homeCategoriesOrder: moveArrayItem(currentOrder, idx, 1),
                                    }))
                                  }
                                  aria-label="Move built-in category down"
                                  className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleBuiltInCategory(cat.id)}
                                  className={`px-2 py-1 rounded-lg border text-[10px] font-extrabold cursor-pointer shrink-0 ${
                                    isEnabled
                                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                      : 'bg-white/5 border-white/15 text-slate-400'
                                  }`}
                                >
                                  {isEnabled ? 'ACTIVE' : 'HIDDEN'}
                                </button>
                              </div>
                            );
                          });
                        })()}
                      </div>

                      {/* Custom Added Categories */}
                      {draft.homeCustomCategories.length > 0 && (
                        <div className="space-y-2 pt-1">
                          <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-300">
                            Extra Categories ({draft.homeCustomCategories.length})
                          </div>
                          {draft.homeCustomCategories.map((cat, idx) => (
                            <div
                              key={cat.id}
                              className="rounded-xl bg-black/60 border border-amber-400/30 p-2.5 space-y-2"
                            >
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  maxLength={24}
                                  value={cat.label}
                                  onChange={(e) =>
                                    updateHomeCustomCategory(cat.id, {
                                      label: e.target.value,
                                    })
                                  }
                                  placeholder="Category Name..."
                                  className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs font-bold text-white"
                                />
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() =>
                                    setDraft((p) => ({
                                      ...p,
                                      homeCustomCategories: moveArrayItem(
                                        p.homeCustomCategories,
                                        idx,
                                        -1
                                      ),
                                    }))
                                  }
                                  aria-label="Move category up"
                                  className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === draft.homeCustomCategories.length - 1}
                                  onClick={() =>
                                    setDraft((p) => ({
                                      ...p,
                                      homeCustomCategories: moveArrayItem(
                                        p.homeCustomCategories,
                                        idx,
                                        1
                                      ),
                                    }))
                                  }
                                  aria-label="Move category down"
                                  className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateHomeCustomCategory(cat.id, {
                                      enabled: !cat.enabled,
                                    })
                                  }
                                  className={`px-2 py-1 rounded-lg border text-[10px] font-extrabold cursor-pointer ${
                                    cat.enabled
                                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                      : 'bg-white/5 border-white/15 text-slate-400'
                                  }`}
                                >
                                  {cat.enabled ? 'ON' : 'OFF'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeHomeCustomCategory(cat.id)}
                                  aria-label="Remove category"
                                  className="w-7 h-7 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 flex items-center justify-center cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                              <select
                                value={cat.targetType}
                                onChange={(e) =>
                                  updateHomeCustomCategory(cat.id, {
                                    targetType: e.target.value as SectionBannerTarget,
                                  })
                                }
                                className="w-full h-8 px-2 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs text-white"
                              >
                                {BANNER_TARGETS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    Open Screen: {opt.label}
                                  </option>
                                ))}
                              </select>
                              {cat.targetType === 'external' && (
                                <input
                                  type="url"
                                  value={cat.externalUrl || ''}
                                  onChange={(e) =>
                                    updateHomeCustomCategory(cat.id, {
                                      externalUrl: e.target.value,
                                    })
                                  }
                                  placeholder="https://example.com"
                                  className="w-full h-8 px-2.5 rounded-lg bg-[rgba(66,66,66,0.6)] border border-amber-400/40 text-xs text-white"
                                />
                              )}
                              <div className="grid grid-cols-2 gap-1.5">
                                <RgbColorTrigger
                                  compact
                                  label="Box Bg"
                                  subtitle={`Category · ${cat.label}`}
                                  value={cat.bgColor}
                                  fallbackHex="#0D1322"
                                  resetValue="#0D1322"
                                  onChange={(v) =>
                                    updateHomeCustomCategory(cat.id, {
                                      bgColor: v || '#0D1322',
                                    })
                                  }
                                />
                                <RgbColorTrigger
                                  compact
                                  label="Accent"
                                  subtitle={`Category · ${cat.label}`}
                                  value={cat.accentColor}
                                  fallbackHex="#38BDF8"
                                  resetValue="#38BDF8"
                                  onChange={(v) =>
                                    updateHomeCustomCategory(cat.id, {
                                      accentColor: v || '#38BDF8',
                                    })
                                  }
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Home / PYQ Sections Visibility */}
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-1">
                    <div className="text-xs sm:text-sm font-extrabold text-white mb-1">
                      Screen Blocks Show / Hide
                    </div>
                    {sectionKey === 'home' &&
                      renderToggleRow(
                        'Top Categories Bar',
                        draft.homeShowCategories,
                        () =>
                          setDraft((p) => ({
                            ...p,
                            homeShowCategories: !p.homeShowCategories,
                          }))
                      )}
                    {sectionKey === 'pyq' &&
                      renderToggleRow(
                        'PYQ Hero Banner',
                        draft.pyqBannerEnabled,
                        () =>
                          setDraft((p) => ({
                            ...p,
                            pyqBannerEnabled: !p.pyqBannerEnabled,
                          }))
                      )}
                    {renderToggleRow('Physics Row (11th & 12th)', draft.homeShowPhysics, () =>
                      setDraft((p) => ({ ...p, homeShowPhysics: !p.homeShowPhysics }))
                    )}
                    {renderToggleRow('Chemistry Section (3 Cards)', draft.homeShowChemistry, () =>
                      setDraft((p) => ({
                        ...p,
                        homeShowChemistry: !p.homeShowChemistry,
                      }))
                    )}
                    {renderToggleRow('Mathematics Row (11th & 12th)', draft.homeShowMaths, () =>
                      setDraft((p) => ({ ...p, homeShowMaths: !p.homeShowMaths }))
                    )}
                    {renderToggleRow('IIT JEE Mentor Box', draft.homeShowMentorBox, () =>
                      setDraft((p) => ({
                        ...p,
                        homeShowMentorBox: !p.homeShowMentorBox,
                      }))
                    )}
                    {draft.homeShowMentorBox && (
                      <>
                        {renderToggleRow(
                          'Mentor Box: POST Button',
                          draft.homeMentorShowPost,
                          () =>
                            setDraft((p) => ({
                              ...p,
                              homeMentorShowPost: !p.homeMentorShowPost,
                            }))
                        )}
                        {renderToggleRow(
                          'Mentor Box: VIDEO Button',
                          draft.homeMentorShowVideo,
                          () =>
                            setDraft((p) => ({
                              ...p,
                              homeMentorShowVideo: !p.homeMentorShowVideo,
                            }))
                        )}
                        {renderToggleRow(
                          'Mentor Box: Class Selector (11th/12th/Dropper)',
                          draft.homeMentorShowClass,
                          () =>
                            setDraft((p) => ({
                              ...p,
                              homeMentorShowClass: !p.homeMentorShowClass,
                            }))
                        )}
                        {renderToggleRow(
                          'Mentor Box: 5 Shortcut Icons Marquee',
                          draft.homeMentorShowShortcuts,
                          () =>
                            setDraft((p) => ({
                              ...p,
                              homeMentorShowShortcuts: !p.homeMentorShowShortcuts,
                            }))
                        )}
                      </>
                    )}
                  </div>

                  {/* Subject Card RGB Colors */}
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      Subject Button RGB Colors
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <RgbColorTrigger
                        compact
                        label="Physics"
                        subtitle="Subject Button Color"
                        value={draft.homePhysicsBg}
                        fallbackHex="#1D4ED8"
                        resetValue=""
                        onChange={(v) =>
                          setDraft((prev) => ({ ...prev, homePhysicsBg: v }))
                        }
                      />
                      <RgbColorTrigger
                        compact
                        label="Chemistry"
                        subtitle="Subject Button Color"
                        value={draft.homeChemistryBg}
                        fallbackHex="#059669"
                        resetValue=""
                        onChange={(v) =>
                          setDraft((prev) => ({ ...prev, homeChemistryBg: v }))
                        }
                      />
                      <RgbColorTrigger
                        compact
                        label="Maths"
                        subtitle="Subject Button Color"
                        value={draft.homeMathsBg}
                        fallbackHex="#7C3AED"
                        resetValue=""
                        onChange={(v) =>
                          setDraft((prev) => ({ ...prev, homeMathsBg: v }))
                        }
                      />
                    </div>
                  </div>

                  {/* Rename Subject Cards */}
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2">
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      Subject Names Edit Karein
                    </div>
                    <div className="space-y-1.5">
                      {SUBJECT_META.map((sub) => (
                        <input
                          key={sub.id}
                          type="text"
                          maxLength={40}
                          value={draft.homeSubjectLabels[sub.id] ?? ''}
                          placeholder={sub.name}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              homeSubjectLabels: {
                                ...prev.homeSubjectLabels,
                                [sub.id]: e.target.value,
                              },
                            }))
                          }
                          className="w-full h-8 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-semibold text-white placeholder:text-slate-500"
                        />
                      ))}
                    </div>
                  </div>

                  {/* Quick Jump to Chapters Manager */}
                  <div className="rounded-2xl bg-gradient-to-r from-amber-500/15 via-[rgba(66,66,66,0.6)] to-emerald-500/15 border border-amber-400/40 p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-extrabold text-amber-200">
                        {sectionKey === 'pyq' ? '1015 PYQ' : '1001 Home'} · Chapters Manager
                      </div>
                      <div className="text-[11px] text-slate-300">
                        Rename, Add, Reorder chapters aur Outer/Inner Box color badlein (All Categories)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('chapters')}
                      className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Chapters</span>
                    </button>
                  </div>
                </div>
              )}

              {/* BOOK STORE STUDIO */}
              {sectionKey === 'store' && (
                <div className="space-y-3.5">
                  {/* Store Categories Increase / Decrease */}
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs sm:text-sm font-extrabold text-white">
                          Store Book Categories (Add / Remove)
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Filter tabs aur Add Book categories badhayein ya ghatayein
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={addStoreCategory}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add Category</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {draft.storeCategories.map((cat, idx) => (
                        <div
                          key={cat.id}
                          className="rounded-xl bg-black/60 border border-white/10 p-2.5 space-y-2"
                        >
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              maxLength={32}
                              value={cat.label}
                              onChange={(e) =>
                                updateStoreCategory(cat.id, {
                                  label: e.target.value,
                                })
                              }
                              placeholder="Category Label..."
                              className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs font-bold text-white"
                            />
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  storeCategories: moveArrayItem(
                                    p.storeCategories,
                                    idx,
                                    -1
                                  ),
                                }))
                              }
                              aria-label="Move store category up"
                              className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draft.storeCategories.length - 1}
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  storeCategories: moveArrayItem(
                                    p.storeCategories,
                                    idx,
                                    1
                                  ),
                                }))
                              }
                              aria-label="Move store category down"
                              className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateStoreCategory(cat.id, {
                                  enabled: !cat.enabled,
                                })
                              }
                              className={`px-2 py-1 rounded-lg border text-[10px] font-extrabold cursor-pointer ${
                                cat.enabled
                                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                  : 'bg-white/5 border-white/15 text-slate-400'
                              }`}
                            >
                              {cat.enabled ? 'ON' : 'OFF'}
                            </button>
                            {cat.id !== 'All' && (
                              <button
                                type="button"
                                onClick={() => removeStoreCategory(cat.id)}
                                aria-label={`Remove ${cat.label}`}
                                className="w-7 h-7 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                          <RgbColorTrigger
                            compact
                            label="Category Accent Color"
                            subtitle={`Store Category · ${cat.label}`}
                            value={cat.accentColor}
                            fallbackHex="#F59E0B"
                            resetValue="#F59E0B"
                            onChange={(v) =>
                              updateStoreCategory(cat.id, {
                                accentColor: v || '#F59E0B',
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Store Header & Pricing Controls */}
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      Store Header, Grid &amp; Price Limit
                    </div>
                    <input
                      type="text"
                      maxLength={60}
                      value={draft.storeHeaderTitle}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          storeHeaderTitle: e.target.value,
                        }))
                      }
                      placeholder="Store Main Title..."
                      className="w-full h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs font-bold text-white"
                    />
                    <input
                      type="text"
                      maxLength={140}
                      value={draft.storeHeaderSubtitle}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          storeHeaderSubtitle: e.target.value,
                        }))
                      }
                      placeholder="Store Subtitle..."
                      className="w-full h-8 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-slate-200"
                    />

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="rounded-xl bg-black/60 border border-white/10 p-2.5 space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-300">
                          Grid Columns
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {([2, 3] as const).map((cols) => (
                            <button
                              key={cols}
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({ ...p, storeGridCols: cols }))
                              }
                              className={`py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                                draft.storeGridCols === cols
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-[rgba(66,66,66,0.6)] text-slate-300 border border-white/10'
                              }`}
                            >
                              {cols} Cols
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl bg-black/60 border border-white/10 p-2.5 space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-300">
                          Max Book Price (Coins)
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                storeMaxPriceLimit: Math.max(
                                  0,
                                  p.storeMaxPriceLimit - 1
                                ),
                              }))
                            }
                            aria-label="Decrease max book price"
                            className="w-7 h-7 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="flex-1 text-center text-xs font-extrabold font-mono-tabular text-amber-300">
                            {draft.storeMaxPriceLimit} Coins
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                storeMaxPriceLimit: Math.min(
                                  999,
                                  p.storeMaxPriceLimit + 1
                                ),
                              }))
                            }
                            aria-label="Increase max book price"
                            className="w-7 h-7 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Store Buttons Show / Hide */}
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-1">
                    <div className="text-xs sm:text-sm font-extrabold text-white mb-1">
                      Store Controls Show / Hide
                    </div>
                    {renderToggleRow('Search Books Box', draft.storeShowSearch, () =>
                      setDraft((p) => ({
                        ...p,
                        storeShowSearch: !p.storeShowSearch,
                      }))
                    )}
                    {renderToggleRow(
                      '"Earn Coin" Shortcut Button',
                      draft.storeShowEarnCoinBtn,
                      () =>
                        setDraft((p) => ({
                          ...p,
                          storeShowEarnCoinBtn: !p.storeShowEarnCoinBtn,
                        }))
                    )}
                    {renderToggleRow(
                      '"+ Add Book" Creator Button',
                      draft.storeShowAddBookBtn,
                      () =>
                        setDraft((p) => ({
                          ...p,
                          storeShowAddBookBtn: !p.storeShowAddBookBtn,
                        }))
                    )}
                  </div>
                </div>
              )}

              {/* MOCK TESTS STUDIO */}
              {sectionKey === 'test' && (
                <div className="space-y-3.5">
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-1">
                    <div className="text-xs sm:text-sm font-extrabold text-white mb-1">
                      Mock Test Filters &amp; Modes
                    </div>
                    {renderToggleRow(
                      'Year Filter Strip (All Years / 2026..)',
                      draft.testShowYearFilter,
                      () =>
                        setDraft((p) => ({
                          ...p,
                          testShowYearFilter: !p.testShowYearFilter,
                        }))
                    )}
                    {renderToggleRow(
                      'Exam Category Filter (Mains / Advanced)',
                      draft.testShowExamSubFilter,
                      () =>
                        setDraft((p) => ({
                          ...p,
                          testShowExamSubFilter: !p.testShowExamSubFilter,
                        }))
                    )}
                    {renderToggleRow(
                      '"Take Test" Timed Button',
                      draft.testShowTakeTestBtn,
                      () =>
                        setDraft((p) => ({
                          ...p,
                          testShowTakeTestBtn: !p.testShowTakeTestBtn,
                        }))
                    )}
                    {renderToggleRow(
                      '"Practice Mode" Button',
                      draft.testShowPracticeBtn,
                      () =>
                        setDraft((p) => ({
                          ...p,
                          testShowPracticeBtn: !p.testShowPracticeBtn,
                        }))
                    )}
                    {renderToggleRow(
                      'Show Detailed Solutions',
                      draft.testShowSolutions,
                      () =>
                        setDraft((p) => ({
                          ...p,
                          testShowSolutions: !p.testShowSolutions,
                        }))
                    )}
                  </div>

                  {/* Years Show / Hide Chips */}
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs sm:text-sm font-extrabold text-white">
                        Active Test Years (Tap to Hide / Show)
                      </div>
                      {draft.testHiddenYears.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({ ...p, testHiddenYears: [] }))
                          }
                          className="text-[11px] font-bold text-amber-300 hover:underline cursor-pointer shrink-0"
                        >
                          Show All Years
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PYQ_YEAR_FILTERS.filter((y) => y !== 'All Years').map(
                        (yr) => {
                          const key = String(yr);
                          const visible = !draft.testHiddenYears.includes(key);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => toggleTestYear(key)}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer ${
                                visible
                                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                                  : 'bg-black/60 border-white/10 text-slate-500 line-through'
                              }`}
                            >
                              {key}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  {/* Default Language & Marking Scheme */}
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      Default Language &amp; Marking Scheme
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(['en', 'hi'] as const).map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({ ...p, testDefaultLang: lang }))
                          }
                          className={`py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                            draft.testDefaultLang === lang
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-black/60 border border-white/15 text-slate-300'
                          }`}
                        >
                          {lang === 'en' ? 'English Default' : 'हिन्दी Default'}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block rounded-xl bg-black/60 border border-white/10 p-2.5 space-y-1">
                        <span className="text-[11px] font-bold text-emerald-300 block">
                          Correct Marks (+)
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={draft.testMarkingCorrect}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              testMarkingCorrect: Math.max(
                                1,
                                Math.min(20, Number(e.target.value) || 4)
                              ),
                            }))
                          }
                          className="w-full h-8 px-2 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs font-mono-tabular font-bold text-white"
                        />
                      </label>
                      <label className="block rounded-xl bg-black/60 border border-white/10 p-2.5 space-y-1">
                        <span className="text-[11px] font-bold text-rose-300 block">
                          Wrong Negative (-)
                        </span>
                        <input
                          type="number"
                          min={-10}
                          max={0}
                          value={draft.testMarkingWrong}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              testMarkingWrong: Math.max(
                                -10,
                                Math.min(0, Number(e.target.value) || 0)
                              ),
                            }))
                          }
                          className="w-full h-8 px-2 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs font-mono-tabular font-bold text-white"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* ABC ZONE STUDIO */}
              {sectionKey === 'abc' && (
                <div className="space-y-3.5">
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      ABC Zone Title &amp; Grid Columns
                    </div>
                    <input
                      type="text"
                      maxLength={40}
                      value={draft.abcTitle}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, abcTitle: e.target.value }))
                      }
                      placeholder="Zone Title..."
                      className="w-full h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs font-bold text-white"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      {([1, 2, 3] as const).map((cols) => (
                        <button
                          key={cols}
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({ ...p, abcGridCols: cols }))
                          }
                          className={`py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                            draft.abcGridCols === cols
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-black/60 border border-white/10 text-slate-300'
                          }`}
                        >
                          {cols} {cols === 1 ? 'Column' : 'Columns'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs sm:text-sm font-extrabold text-white">
                          ABC Category Tiles (Unlimited Add / Remove)
                        </div>
                        <div className="text-[11px] text-slate-400">
                          ABC screen par custom category boxes banayein
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={addAbcTile}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add Tile</span>
                      </button>
                    </div>

                    {draft.abcTiles.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-3">
                        Abhi koi ABC tile nahi hai. &quot;+ Add Tile&quot; par click karein.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {draft.abcTiles.map((tile, idx) => (
                          <div
                            key={tile.id}
                            className="rounded-xl bg-black/60 border border-white/10 p-2.5 space-y-2"
                          >
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={tile.title}
                                onChange={(e) =>
                                  updateAbcTile(tile.id, { title: e.target.value })
                                }
                                placeholder="Tile Title..."
                                className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs font-bold text-white"
                              />
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    abcTiles: moveArrayItem(p.abcTiles, idx, -1),
                                  }))
                                }
                                aria-label="Move tile up"
                                className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draft.abcTiles.length - 1}
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    abcTiles: moveArrayItem(p.abcTiles, idx, 1),
                                  }))
                                }
                                aria-label="Move tile down"
                                className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateAbcTile(tile.id, { enabled: !tile.enabled })
                                }
                                className={`px-2 py-1 rounded-lg border text-[10px] font-extrabold cursor-pointer ${
                                  tile.enabled
                                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                    : 'bg-white/5 border-white/15 text-slate-400'
                                }`}
                              >
                                {tile.enabled ? 'ON' : 'OFF'}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeAbcTile(tile.id)}
                                aria-label="Delete tile"
                                className="w-7 h-7 rounded-lg bg-rose-500/15 text-rose-300 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                value={tile.badge}
                                onChange={(e) =>
                                  updateAbcTile(tile.id, { badge: e.target.value })
                                }
                                placeholder="Badge (NEW)"
                                className="h-8 px-2 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs text-white"
                              />
                              <input
                                type="text"
                                value={tile.subtitle}
                                onChange={(e) =>
                                  updateAbcTile(tile.id, {
                                    subtitle: e.target.value,
                                  })
                                }
                                placeholder="Short subtitle..."
                                className="h-8 px-2 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs text-white"
                              />
                            </div>
                            <select
                              value={tile.targetType}
                              onChange={(e) =>
                                updateAbcTile(tile.id, {
                                  targetType: e.target.value as SectionBannerTarget,
                                })
                              }
                              className="w-full h-8 px-2 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs text-white"
                            >
                              {BANNER_TARGETS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  Action: {opt.label}
                                </option>
                              ))}
                            </select>
                            {tile.targetType === 'external' && (
                              <input
                                type="url"
                                value={tile.externalUrl || ''}
                                onChange={(e) =>
                                  updateAbcTile(tile.id, {
                                    externalUrl: e.target.value,
                                  })
                                }
                                placeholder="https://example.com"
                                className="w-full h-8 px-2 rounded-lg bg-[rgba(66,66,66,0.6)] border border-amber-400/40 text-xs text-white"
                              />
                            )}
                            <div className="grid grid-cols-2 gap-1.5">
                              <RgbColorTrigger
                                compact
                                label="Bg"
                                subtitle={`ABC Tile · ${tile.title}`}
                                value={tile.bgColor}
                                fallbackHex="#111C3D"
                                resetValue="#111C3D"
                                onChange={(v) =>
                                  updateAbcTile(tile.id, {
                                    bgColor: v || '#111C3D',
                                  })
                                }
                              />
                              <RgbColorTrigger
                                compact
                                label="Accent"
                                subtitle={`ABC Tile · ${tile.title}`}
                                value={tile.accentColor}
                                fallbackHex="#38BDF8"
                                resetValue="#38BDF8"
                                onChange={(v) =>
                                  updateAbcTile(tile.id, {
                                    accentColor: v || '#38BDF8',
                                  })
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SUBJECT CHAPTERS STUDIO */}
              {(sectionKey === 'subject' || sectionKey === 'pyq-subject') && (
                <SubjectChaptersAdminEditor
                  targetKey={sectionKey}
                  slice={extractChapterAdminSlice(draft)}
                  onChangeSlice={updateDraftChapterSlice}
                  subjectId={studioSubjectId}
                  onChangeSubjectId={setStudioSubjectId}
                />
              )}

              {/* CHAPTER DRILL STUDIO */}
              {sectionKey === 'chapter' &&
                (() => {
                  const activeSubjectMeta = getSubjectById(
                    activeSubjectId || 'physics-11'
                  );
                  const activeChapterItem =
                    activeSubjectMeta.chapters.find(
                      (c) => c.id === activeChapterId
                    ) || activeSubjectMeta.chapters[0];
                  const partsScopeKey = `${activeChapterItem.id}::parts`;
                  const defaultParts =
                    getDefaultChapterParts(activeChapterItem);
                  const chapterParts =
                    lecturesByScope?.[partsScopeKey] || defaultParts;

                  const toggleChapterTabDisabled = (tabId: ChapterTabId) => {
                    setDraft((prev) => {
                      const isDisabled =
                        prev.chapterDisabledTabs.includes(tabId);
                      const enabledCount =
                        CHAPTER_TABS.length - prev.chapterDisabledTabs.length;
                      if (!isDisabled && enabledCount <= 1) {
                        return prev;
                      }
                      const nextDisabled = isDisabled
                        ? prev.chapterDisabledTabs.filter((id) => id !== tabId)
                        : [...prev.chapterDisabledTabs, tabId];
                      return {
                        ...prev,
                        chapterDisabledTabs: nextDisabled,
                      };
                    });
                  };

                  const handleChapterPartTitleChange = (
                    partId: string,
                    nextTitle: string
                  ) => {
                    if (!onUpdateLectures) return;
                    const nextList = chapterParts.map((p) =>
                      p.id === partId ? { ...p, title: nextTitle } : p
                    );
                    onUpdateLectures(partsScopeKey, nextList);
                  };

                  const handleChapterPartThumbnailPick = (
                    partId: string,
                    e: React.ChangeEvent<HTMLInputElement>
                  ) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file || !onUpdateLectures) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        const dataUrl = reader.result;
                        const nextList = chapterParts.map((p) =>
                          p.id === partId
                            ? { ...p, thumbnailDataUrl: dataUrl }
                            : p
                        );
                        onUpdateLectures(partsScopeKey, nextList);
                      }
                    };
                    reader.readAsDataURL(file);
                  };

                  const handleClearPartThumbnail = (partId: string) => {
                    if (!onUpdateLectures) return;
                    const nextList = chapterParts.map((p) =>
                      p.id === partId
                        ? { ...p, thumbnailDataUrl: undefined }
                        : p
                    );
                    onUpdateLectures(partsScopeKey, nextList);
                  };

                  const handleAddStudioPart = () => {
                    if (!onUpdateLectures) return;
                    const nextIdx = chapterParts.length;
                    const nextNum = String(nextIdx + 1).padStart(2, '0');
                    const nextTitle =
                      activeChapterItem.keyTopics[nextIdx] ||
                      `${activeChapterItem.name} Topic ${nextNum}`;
                    onUpdateLectures(partsScopeKey, [
                      ...chapterParts,
                      {
                        id: `${activeChapterItem.id}-part-${Date.now()}`,
                        title: nextTitle,
                      },
                    ]);
                  };

                  const handleMoveStudioPart = (idx: number, dir: -1 | 1) => {
                    if (!onUpdateLectures) return;
                    onUpdateLectures(
                      partsScopeKey,
                      moveArrayItem(chapterParts, idx, dir)
                    );
                  };

                  const handleDeleteStudioPart = (partId: string) => {
                    if (!onUpdateLectures || chapterParts.length <= 1) return;
                    onUpdateLectures(
                      partsScopeKey,
                      chapterParts.filter((p) => p.id !== partId)
                    );
                  };

                  const handleResetStudioParts = () => {
                    if (!onUpdateLectures) return;
                    onUpdateLectures(partsScopeKey, defaultParts);
                  };

                  return (
                    <div className="space-y-3.5">
                      {/* 1. Live Chapter Summary & Visual Controls */}
                      <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-amber-400/30 p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-300 truncate">
                              {activeSubjectMeta.name}
                            </div>
                            <div className="text-sm sm:text-base font-extrabold text-white truncate">
                              {activeChapterItem.name}
                            </div>
                            <div className="text-[11px] text-slate-300 mt-0.5">
                              {chapterParts.length} Parts ·{' '}
                              {CHAPTER_TABS.length -
                                draft.chapterDisabledTabs.length}
                              /{CHAPTER_TABS.length} Tabs Visible
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-extrabold text-emerald-300 uppercase shrink-0">
                            LIVE STUDIO
                          </span>
                        </div>

                        {renderToggleRow(
                          'Radiating Dot Animation (Red & Green)',
                          draft.chapterDotRadiationEnabled,
                          () =>
                            setDraft((p) => ({
                              ...p,
                              chapterDotRadiationEnabled:
                                !p.chapterDotRadiationEnabled,
                            }))
                        )}

                        {renderToggleRow(
                          'Show "+ ADD PART" Button',
                          draft.chapterShowAddPartBtn,
                          () =>
                            setDraft((p) => ({
                              ...p,
                              chapterShowAddPartBtn: !p.chapterShowAddPartBtn,
                            }))
                        )}
                      </div>

                      {/* 2. Chapter Tabs & Default Tab Manager */}
                      <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-3">
                        <div>
                          <div className="text-xs sm:text-sm font-extrabold text-white">
                            Chapter Tabs &amp; Default Opening Screen
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Default tab select karein, tabs rename karein ya Show/Hide karein
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-[10.5px] font-bold uppercase tracking-wider text-amber-300 block">
                            Default Tab (Chapter open hone par)
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {CHAPTER_TABS.map((tab) => {
                              const isDef = draft.chapterDefaultTab === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() =>
                                    setDraft((p) => ({
                                      ...p,
                                      chapterDefaultTab: tab.id,
                                    }))
                                  }
                                  className={`px-2.5 py-1.5 rounded-xl border text-[10.5px] font-extrabold uppercase cursor-pointer transition-colors ${
                                    isDef
                                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                                      : 'bg-black/60 border-white/15 text-slate-300 hover:text-white'
                                  }`}
                                >
                                  {draft.chapterTabLabels[tab.id]?.trim() ||
                                    tab.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1.5 pt-1">
                          <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
                            Rename &amp; Toggle Visibility
                          </span>
                          {CHAPTER_TABS.map((tab) => {
                            const visible =
                              !draft.chapterDisabledTabs.includes(tab.id);
                            return (
                              <div
                                key={tab.id}
                                className="flex items-center gap-1.5 rounded-xl bg-black/60 border border-white/10 px-2.5 py-1.5"
                              >
                                <input
                                  type="text"
                                  maxLength={28}
                                  value={draft.chapterTabLabels[tab.id] ?? ''}
                                  placeholder={tab.label}
                                  onChange={(e) =>
                                    setDraft((p) => ({
                                      ...p,
                                      chapterTabLabels: {
                                        ...p.chapterTabLabels,
                                        [tab.id]: e.target.value,
                                      },
                                    }))
                                  }
                                  className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs font-bold text-white placeholder:text-slate-500"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleChapterTabDisabled(tab.id)
                                  }
                                  className={`px-2.5 py-1 rounded-lg border text-[10px] font-extrabold cursor-pointer shrink-0 ${
                                    visible
                                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                      : 'bg-white/5 border-white/15 text-slate-400'
                                  }`}
                                >
                                  {visible ? 'SHOW' : 'HIDE'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* 3. Topic Parts & 16:9 Thumbnails Manager */}
                      <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-xs sm:text-sm font-extrabold text-white">
                              Parts &amp; 16:9 Thumbnails ({chapterParts.length})
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Har part ka topic name, order aur 16:9 thumbnail image manage karein
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={handleResetStudioParts}
                              title="Reset parts to chapter default topics"
                              className="px-2 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-[10.5px] font-bold text-slate-300 cursor-pointer"
                            >
                              Reset
                            </button>
                            <button
                              type="button"
                              onClick={handleAddStudioPart}
                              className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Add Part</span>
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {chapterParts.map((part, idx) => {
                            const partNum = String(idx + 1).padStart(2, '0');
                            return (
                              <div
                                key={part.id}
                                className="rounded-xl bg-black/60 border border-white/10 p-2.5 space-y-2"
                              >
                                <div className="flex items-center gap-1.5">
                                  <span className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-extrabold text-emerald-300 shrink-0">
                                    PART - {partNum}
                                  </span>
                                  <input
                                    type="text"
                                    maxLength={70}
                                    value={part.title}
                                    onChange={(e) =>
                                      handleChapterPartTitleChange(
                                        part.id,
                                        e.target.value
                                      )
                                    }
                                    placeholder={`Part ${partNum} Topic Title`}
                                    className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs font-bold text-white placeholder:text-slate-500"
                                  />
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() =>
                                      handleMoveStudioPart(idx, -1)
                                    }
                                    aria-label={`Move Part ${partNum} up`}
                                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === chapterParts.length - 1}
                                    onClick={() => handleMoveStudioPart(idx, 1)}
                                    aria-label={`Move Part ${partNum} down`}
                                    className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={chapterParts.length <= 1}
                                    onClick={() =>
                                      handleDeleteStudioPart(part.id)
                                    }
                                    aria-label={`Delete Part ${partNum}`}
                                    className="w-7 h-7 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 disabled:opacity-30 border border-rose-400/35 text-rose-300 flex items-center justify-center cursor-pointer shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <label className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-[10.5px] font-bold text-sky-200 inline-flex items-center gap-1.5 cursor-pointer">
                                    <Upload className="w-3 h-3" />
                                    <span>
                                      {part.thumbnailDataUrl
                                        ? 'Change 16:9 Thumbnail'
                                        : 'Upload 16:9 Thumbnail'}
                                    </span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) =>
                                        handleChapterPartThumbnailPick(
                                          part.id,
                                          e
                                        )
                                      }
                                      className="hidden"
                                    />
                                  </label>

                                  {part.thumbnailDataUrl && (
                                    <div className="flex items-center gap-2">
                                      <img
                                        src={part.thumbnailDataUrl}
                                        alt={`Part ${partNum} preview`}
                                        className="w-16 aspect-video rounded-md object-cover border border-white/20"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleClearPartThumbnail(part.id)
                                        }
                                        className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-400/35 text-[10px] font-bold text-rose-200 cursor-pointer"
                                      >
                                        Clear
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* 4. Video Lecture Coming Soon Customizer */}
                      <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
                        <div className="text-xs sm:text-sm font-extrabold text-white">
                          Video Lecture Coming Soon Banner
                        </div>
                        <input
                          type="text"
                          maxLength={80}
                          value={draft.chapterVideoComingSoonTitle}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              chapterVideoComingSoonTitle: e.target.value,
                            }))
                          }
                          placeholder={`${activeChapterItem.name} · Video Lectures`}
                          className="w-full h-9 px-3 rounded-xl bg-black/60 border border-white/15 focus:border-amber-400 focus:outline-none text-xs font-bold text-white placeholder:text-slate-500"
                        />
                        <textarea
                          rows={2}
                          maxLength={240}
                          value={draft.chapterVideoComingSoonMsg}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              chapterVideoComingSoonMsg: e.target.value,
                            }))
                          }
                          placeholder="Custom Coming Soon message (blank = default)..."
                          className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 focus:border-amber-400 focus:outline-none text-xs text-white placeholder:text-slate-500"
                        />
                      </div>
                    </div>
                  );
                })()}

              {/* NOTES VAULT STUDIO */}
              {sectionKey === 'notes' && (
                <div className="space-y-3.5">
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-1">
                    <div className="text-xs sm:text-sm font-extrabold text-white mb-1">
                      Notes Vault Controls
                    </div>
                    {renderToggleRow('Physics Row', draft.notesShowPhysics, () =>
                      setDraft((p) => ({
                        ...p,
                        notesShowPhysics: !p.notesShowPhysics,
                      }))
                    )}
                    {renderToggleRow('Chemistry Section', draft.notesShowChemistry, () =>
                      setDraft((p) => ({
                        ...p,
                        notesShowChemistry: !p.notesShowChemistry,
                      }))
                    )}
                    {renderToggleRow('Mathematics Row', draft.notesShowMaths, () =>
                      setDraft((p) => ({ ...p, notesShowMaths: !p.notesShowMaths }))
                    )}
                    {renderToggleRow(
                      '"Add Teacher" Button',
                      draft.notesShowAddTeacherBtn,
                      () =>
                        setDraft((p) => ({
                          ...p,
                          notesShowAddTeacherBtn: !p.notesShowAddTeacherBtn,
                        }))
                    )}
                    {renderToggleRow(
                      'Google Drive Link Paste Box',
                      draft.notesShowDriveEditor,
                      () =>
                        setDraft((p) => ({
                          ...p,
                          notesShowDriveEditor: !p.notesShowDriveEditor,
                        }))
                    )}
                  </div>

                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      Subject Button RGB Colors
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <RgbColorTrigger
                        compact
                        label="Physics"
                        subtitle="Notes Physics Color"
                        value={draft.homePhysicsBg}
                        fallbackHex="#1D4ED8"
                        resetValue=""
                        onChange={(v) =>
                          setDraft((prev) => ({ ...prev, homePhysicsBg: v }))
                        }
                      />
                      <RgbColorTrigger
                        compact
                        label="Chemistry"
                        subtitle="Notes Chemistry Color"
                        value={draft.homeChemistryBg}
                        fallbackHex="#059669"
                        resetValue=""
                        onChange={(v) =>
                          setDraft((prev) => ({ ...prev, homeChemistryBg: v }))
                        }
                      />
                      <RgbColorTrigger
                        compact
                        label="Maths"
                        subtitle="Notes Maths Color"
                        value={draft.homeMathsBg}
                        fallbackHex="#B5430D"
                        resetValue=""
                        onChange={(v) =>
                          setDraft((prev) => ({ ...prev, homeMathsBg: v }))
                        }
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* NOTIFICATIONS STUDIO */}
              {sectionKey === 'notifications' && (
                <div className="space-y-3.5">
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2">
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      Notification Center Controls
                    </div>
                    <input
                      type="text"
                      maxLength={60}
                      value={draft.notifHeaderTitle}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          notifHeaderTitle: e.target.value,
                        }))
                      }
                      placeholder="Notification Header Title..."
                      className="w-full h-9 px-3 rounded-xl bg-black/60 border border-white/15 text-xs font-bold text-white"
                    />
                    {renderToggleRow(
                      'Custom Notice Composer Card',
                      draft.notifShowComposer,
                      () =>
                        setDraft((p) => ({
                          ...p,
                          notifShowComposer: !p.notifShowComposer,
                        }))
                    )}
                    {renderToggleRow(
                      '"Mark All Read" Button',
                      draft.notifShowMarkAllBtn,
                      () =>
                        setDraft((p) => ({
                          ...p,
                          notifShowMarkAllBtn: !p.notifShowMarkAllBtn,
                        }))
                    )}
                  </div>

                  {onSendNotification && (
                    <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-amber-400/35 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-extrabold text-amber-300">
                          Instant Admin Broadcast
                        </span>
                        {broadcastSent && (
                          <span className="text-[11px] font-bold text-emerald-300">
                            Notification Sent!
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        maxLength={80}
                        value={broadcastTitle}
                        onChange={(e) => setBroadcastTitle(e.target.value)}
                        placeholder="Alert Title (e.g. Live Test Today 6 PM)..."
                        className="w-full h-8 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-bold text-white"
                      />
                      <textarea
                        rows={2}
                        maxLength={240}
                        value={broadcastMsg}
                        onChange={(e) => setBroadcastMsg(e.target.value)}
                        placeholder="Student ke liye detailed alert message..."
                        className="w-full p-2 rounded-lg bg-black/60 border border-white/15 text-xs text-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!broadcastTitle.trim() && !broadcastMsg.trim()) return;
                          onSendNotification(
                            broadcastTitle.trim() || 'Admin Notice',
                            broadcastMsg.trim() || broadcastTitle.trim()
                          );
                          setBroadcastTitle('');
                          setBroadcastMsg('');
                          setBroadcastSent(true);
                          window.setTimeout(() => setBroadcastSent(false), 1800);
                        }}
                        className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        Send Notification Now
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MENTOR TRACK STUDIO (11TH / 12TH / DROPPER) */}
              {(sectionKey === 'mentor-11th' ||
                sectionKey === 'mentor-12th' ||
                sectionKey === 'mentor-dropper') && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5">
                    <div>
                      <div className="text-xs sm:text-sm font-extrabold text-white">
                        Track Quick-Access Tiles Manager
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Har tile ko show/hide karein, naam aur RGB color badlein
                      </div>
                    </div>
                    {MENTOR_MODULES.map((mod) => {
                      const showKey =
                        mod.id === 'library'
                          ? 'mentorShowLibrary'
                          : mod.id === 'store'
                            ? 'mentorShowStore'
                            : mod.id === 'post'
                              ? 'mentorShowPost'
                              : mod.id === 'video'
                                ? 'mentorShowVideo'
                                : 'mentorShowAttendance';
                      const visible = draft[showKey];
                      return (
                        <div
                          key={mod.id}
                          className="rounded-xl bg-black/60 border border-white/10 p-2.5 space-y-2"
                        >
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              maxLength={32}
                              value={draft.mentorCustomLabels[mod.id] ?? ''}
                              placeholder={mod.defaultLabel}
                              onChange={(e) =>
                                setDraft((p) => ({
                                  ...p,
                                  mentorCustomLabels: {
                                    ...p.mentorCustomLabels,
                                    [mod.id]: e.target.value,
                                  },
                                }))
                              }
                              className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-xs font-bold text-white placeholder:text-slate-500"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  [showKey]: !p[showKey],
                                }))
                              }
                              className={`px-2.5 py-1 rounded-lg border text-[10px] font-extrabold cursor-pointer shrink-0 ${
                                visible
                                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                  : 'bg-white/5 border-white/15 text-slate-400'
                              }`}
                            >
                              {visible ? 'SHOW' : 'HIDE'}
                            </button>
                          </div>
                          <RgbColorTrigger
                            compact
                            label="Card Color"
                            subtitle={`${draft.panelName || sectionKey} · ${mod.defaultLabel}`}
                            value={draft.mentorTileColors[mod.id] || ''}
                            fallbackHex={mod.fallbackHex}
                            resetValue=""
                            onChange={(v) =>
                              setDraft((p) => ({
                                ...p,
                                mentorTileColors: {
                                  ...p.mentorTileColors,
                                  [mod.id]: v,
                                },
                              }))
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* FALLBACK SECTION STUDIO FOR UTILITY / INFO SCREENS */}
              {!studioMeta.hasDedicatedStudio && renderNoticeAndCoinsBlocks()}
            </>
          )}

          {/* ======================== TAB: CHAPTERS MANAGER (1001 HOME & 1015 PYQ ONLY) ======================== */}
          {activeTab === 'chapters' && showChaptersTab && (
            <SubjectChaptersAdminEditor
              targetKey={sectionKey === 'pyq' ? 'pyq-subject' : 'subject'}
              slice={
                sectionKey === 'pyq' ? pyqChapterSlice : homeChapterSlice
              }
              onChangeSlice={(updater) =>
                updateSharedChapterSlice(
                  sectionKey === 'pyq' ? 'pyq-subject' : 'subject',
                  updater
                )
              }
              subjectId={studioSubjectId}
              onChangeSubjectId={setStudioSubjectId}
            />
          )}

          {/* ======================== TAB 2: NOTICE & COINS ======================== */}
          {activeTab === 'general' && renderNoticeAndCoinsBlocks()}

          {/* ======================== TAB 3: UNLIMITED BANNERS ======================== */}
          {activeTab === 'banners' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs sm:text-sm font-extrabold text-white">
                    Unlimited Banners Builder
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Jitne chahein utne banners add karein — koi limit nahi hai
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addBanner}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Banner</span>
                </button>
              </div>

              {draft.customBanners.length === 0 ? (
                <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-dashed border-white/15 p-5 text-center space-y-2">
                  <p className="text-xs text-slate-300 font-semibold">
                    Is section par abhi koi custom banner nahi hai.
                  </p>
                  <button
                    type="button"
                    onClick={addBanner}
                    className="px-3.5 py-2 rounded-xl bg-amber-400/20 border border-amber-400/50 text-amber-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pehla Banner Banayein</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {draft.customBanners.map((banner, idx) => (
                    <div
                      key={banner.id}
                      className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-amber-300">
                          Banner #{idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                customBanners: moveArrayItem(
                                  p.customBanners,
                                  idx,
                                  -1
                                ),
                              }))
                            }
                            aria-label="Move banner up"
                            className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.customBanners.length - 1}
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                customBanners: moveArrayItem(
                                  p.customBanners,
                                  idx,
                                  1
                                ),
                              }))
                            }
                            aria-label="Move banner down"
                            className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateBanner(banner.id, {
                                enabled: !banner.enabled,
                              })
                            }
                            aria-label="Toggle banner visibility"
                            className={`px-2 py-1 rounded-lg border text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                              banner.enabled
                                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                : 'bg-white/5 border-white/15 text-slate-400'
                            }`}
                          >
                            {banner.enabled ? (
                              <Eye className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <EyeOff className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>{banner.enabled ? 'ON' : 'OFF'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateBanner(banner)}
                            aria-label="Duplicate banner"
                            className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 text-slate-200 flex items-center justify-center cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBanner(banner.id)}
                            aria-label="Delete banner"
                            className="w-7 h-7 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={banner.kicker}
                          onChange={(e) =>
                            updateBanner(banner.id, { kicker: e.target.value })
                          }
                          placeholder="Tag / Kicker"
                          className="h-8 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-semibold text-white placeholder:text-slate-500"
                        />
                        <input
                          type="text"
                          value={banner.ctaLabel}
                          onChange={(e) =>
                            updateBanner(banner.id, { ctaLabel: e.target.value })
                          }
                          placeholder="Button Text"
                          className="h-8 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-semibold text-white placeholder:text-slate-500"
                        />
                      </div>

                      <input
                        type="text"
                        value={banner.title}
                        onChange={(e) =>
                          updateBanner(banner.id, { title: e.target.value })
                        }
                        placeholder="Banner Heading..."
                        className="w-full h-9 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-bold text-white placeholder:text-slate-500"
                      />

                      <input
                        type="text"
                        value={banner.subtitle}
                        onChange={(e) =>
                          updateBanner(banner.id, { subtitle: e.target.value })
                        }
                        placeholder="Banner Subtitle..."
                        className="w-full h-8 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs text-slate-200 placeholder:text-slate-500"
                      />

                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="text"
                          value={banner.rightTop}
                          onChange={(e) =>
                            updateBanner(banner.id, { rightTop: e.target.value })
                          }
                          placeholder="Badge Top"
                          className="h-8 px-2 rounded-lg bg-black/60 border border-white/15 text-[11px] text-white placeholder:text-slate-500"
                        />
                        <input
                          type="text"
                          value={banner.rightMid}
                          onChange={(e) =>
                            updateBanner(banner.id, { rightMid: e.target.value })
                          }
                          placeholder="Badge Big"
                          className="h-8 px-2 rounded-lg bg-black/60 border border-white/15 text-[11px] font-bold text-amber-200 placeholder:text-slate-500"
                        />
                        <input
                          type="text"
                          value={banner.rightBottom}
                          onChange={(e) =>
                            updateBanner(banner.id, {
                              rightBottom: e.target.value,
                            })
                          }
                          placeholder="Badge Bottom"
                          className="h-8 px-2 rounded-lg bg-black/60 border border-white/15 text-[11px] text-white placeholder:text-slate-500"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <select
                          value={banner.targetType}
                          onChange={(e) =>
                            updateBanner(banner.id, {
                              targetType: e.target.value as SectionBannerTarget,
                            })
                          }
                          aria-label="Banner click action"
                          className="w-full h-8 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-semibold text-white"
                        >
                          {BANNER_TARGETS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              Click Action: {opt.label}
                            </option>
                          ))}
                        </select>
                        {banner.targetType === 'external' && (
                          <input
                            type="url"
                            value={banner.externalUrl || ''}
                            onChange={(e) =>
                              updateBanner(banner.id, {
                                externalUrl: e.target.value,
                              })
                            }
                            placeholder="https://example.com"
                            className="w-full h-8 px-2.5 rounded-lg bg-black/60 border border-amber-400/40 text-xs text-white placeholder:text-slate-500"
                          />
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-1.5">
                        <RgbColorTrigger
                          compact
                          label="Bg"
                          subtitle={`Banner #${idx + 1} Background`}
                          value={banner.bgColor}
                          fallbackHex="#111C3D"
                          resetValue="#111C3D"
                          onChange={(v) =>
                            updateBanner(banner.id, { bgColor: v || '#111C3D' })
                          }
                        />
                        <RgbColorTrigger
                          compact
                          label="Accent"
                          subtitle={`Banner #${idx + 1} Accent`}
                          value={banner.accentColor}
                          fallbackHex="#FACC15"
                          resetValue="#FACC15"
                          onChange={(v) =>
                            updateBanner(banner.id, {
                              accentColor: v || '#FACC15',
                            })
                          }
                        />
                        <RgbColorTrigger
                          compact
                          label="Text"
                          subtitle={`Banner #${idx + 1} Text`}
                          value={banner.textColor}
                          fallbackHex="#FFFFFF"
                          resetValue="#FFFFFF"
                          onChange={(v) =>
                            updateBanner(banner.id, {
                              textColor: v || '#FFFFFF',
                            })
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ======================== TAB 4: RGB THEME & CUSTOM CARDS ======================== */}
          {activeTab === 'design' && (
            <div className="space-y-3.5">
              {/* Page Colors & Presets */}
              <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-3">
                <div>
                  <div className="text-xs sm:text-sm font-extrabold text-white">
                    Screen Theme &amp; Colors
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Is section ka background, accent aur text color badlein
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          pageBgColor: preset.pageBg,
                          accentColor: preset.accent,
                          textColor: preset.text,
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg bg-black/60 hover:bg-white/10 border border-white/15 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/30"
                        style={{
                          backgroundColor: preset.accent || '#FACC15',
                        }}
                      />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <RgbColorTrigger
                    compact
                    label="Page Bg"
                    subtitle={`${draft.panelName || sectionKey} · Screen Background`}
                    value={draft.pageBgColor}
                    fallbackHex="#070E24"
                    resetValue=""
                    onChange={(v) =>
                      setDraft((prev) => ({ ...prev, pageBgColor: v }))
                    }
                  />
                  <RgbColorTrigger
                    compact
                    label="Accent"
                    subtitle={`${draft.panelName || sectionKey} · Accent`}
                    value={draft.accentColor}
                    fallbackHex="#38BDF8"
                    resetValue=""
                    onChange={(v) =>
                      setDraft((prev) => ({ ...prev, accentColor: v }))
                    }
                  />
                  <RgbColorTrigger
                    compact
                    label="Text"
                    subtitle={`${draft.panelName || sectionKey} · Text`}
                    value={draft.textColor}
                    fallbackHex="#F8FAFC"
                    resetValue=""
                    onChange={(v) =>
                      setDraft((prev) => ({ ...prev, textColor: v }))
                    }
                  />
                </div>
              </div>

              {/* Unlimited Custom Content Cards */}
              <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      Custom Section Cards
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Unlimited custom info/action cards add karein
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={addCustomCard}
                    className="px-2.5 py-1.5 rounded-xl bg-sky-400/20 border border-sky-400/50 text-sky-200 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Card</span>
                  </button>
                </div>

                {draft.customCards.length === 0 ? (
                  <p className="text-[11px] text-slate-400 text-center py-2">
                    Abhi koi custom card nahi hai.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {draft.customCards.map((card, idx) => (
                      <div
                        key={card.id}
                        className="rounded-xl bg-black/60 border border-white/10 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-sky-300">
                            Card #{idx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  customCards: moveArrayItem(
                                    p.customCards,
                                    idx,
                                    -1
                                  ),
                                }))
                              }
                              aria-label="Move card up"
                              className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draft.customCards.length - 1}
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  customCards: moveArrayItem(
                                    p.customCards,
                                    idx,
                                    1
                                  ),
                                }))
                              }
                              aria-label="Move card down"
                              className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateCustomCard(card.id, {
                                  enabled: !card.enabled,
                                })
                              }
                              className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${
                                card.enabled
                                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                  : 'bg-white/5 border-white/15 text-slate-400'
                              }`}
                            >
                              {card.enabled ? 'ON' : 'OFF'}
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateCustomCard(card)}
                              aria-label="Duplicate custom card"
                              className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/15 text-slate-200 flex items-center justify-center cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeCustomCard(card.id)}
                              aria-label="Delete custom card"
                              className="w-7 h-7 rounded-md bg-rose-500/15 text-rose-300 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="text"
                            value={card.badge}
                            onChange={(e) =>
                              updateCustomCard(card.id, { badge: e.target.value })
                            }
                            placeholder="Badge (e.g. NEW)"
                            className="h-8 px-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={card.actionLabel}
                            onChange={(e) =>
                              updateCustomCard(card.id, {
                                actionLabel: e.target.value,
                              })
                            }
                            placeholder="Button Label (optional)"
                            className="h-8 px-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                          />
                        </div>

                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) =>
                            updateCustomCard(card.id, { title: e.target.value })
                          }
                          placeholder="Card Title..."
                          className="w-full h-8 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-bold text-white"
                        />
                        <textarea
                          rows={2}
                          value={card.body}
                          onChange={(e) =>
                            updateCustomCard(card.id, { body: e.target.value })
                          }
                          placeholder="Card Description..."
                          className="w-full p-2 rounded-lg bg-black/60 border border-white/15 text-xs text-slate-200"
                        />
                        <select
                          value={card.targetType}
                          onChange={(e) =>
                            updateCustomCard(card.id, {
                              targetType: e.target.value as SectionBannerTarget,
                            })
                          }
                          className="w-full h-8 px-2 rounded-lg bg-black/60 border border-white/15 text-xs text-white"
                        >
                          {BANNER_TARGETS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              Button Action: {opt.label}
                            </option>
                          ))}
                        </select>
                        {card.targetType === 'external' && (
                          <input
                            type="url"
                            value={card.externalUrl || ''}
                            onChange={(e) =>
                              updateCustomCard(card.id, {
                                externalUrl: e.target.value,
                              })
                            }
                            placeholder="https://example.com"
                            className="w-full h-8 px-2 rounded-lg bg-black/60 border border-amber-400/40 text-xs text-white"
                          />
                        )}
                        <div className="grid grid-cols-3 gap-1.5">
                          <RgbColorTrigger
                            compact
                            label="Bg"
                            subtitle={`Card #${idx + 1} Background`}
                            value={card.bgColor}
                            fallbackHex="#0E162E"
                            resetValue="#0E162E"
                            onChange={(v) =>
                              updateCustomCard(card.id, {
                                bgColor: v || '#0E162E',
                              })
                            }
                          />
                          <RgbColorTrigger
                            compact
                            label="Accent"
                            subtitle={`Card #${idx + 1} Accent`}
                            value={card.accentColor}
                            fallbackHex="#38BDF8"
                            resetValue="#38BDF8"
                            onChange={(v) =>
                              updateCustomCard(card.id, {
                                accentColor: v || '#38BDF8',
                              })
                            }
                          />
                          <RgbColorTrigger
                            compact
                            label="Text"
                            subtitle={`Card #${idx + 1} Text`}
                            value={card.textColor}
                            fallbackHex="#F8FAFC"
                            resetValue="#F8FAFC"
                            onChange={(v) =>
                              updateCustomCard(card.id, {
                                textColor: v || '#F8FAFC',
                              })
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Offline Backup, Import & Clone Tools */}
              <div className="rounded-2xl bg-[rgba(66,66,66,0.6)] border border-white/10 p-3.5 space-y-3">
                <div>
                  <div className="text-xs sm:text-sm font-extrabold text-white">
                    Offline Backup &amp; Clone Tools
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Is section ki settings JSON me backup/restore ya kisi aur section par copy karein
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const json = JSON.stringify(draft, null, 2);
                      try {
                        await navigator.clipboard.writeText(json);
                        setJsonCopied(true);
                        window.setTimeout(() => setJsonCopied(false), 1800);
                      } catch {
                        setImportOpen(true);
                        setImportJsonText(json);
                      }
                    }}
                    className="py-2 px-3 rounded-xl bg-black/60 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                    <span>{jsonCopied ? 'Copied JSON!' : 'Copy Backup JSON'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setImportOpen((prev) => !prev);
                      setImportStatus(null);
                    }}
                    className="py-2 px-3 rounded-xl bg-black/60 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                    <span>{importOpen ? 'Close Import' : 'Paste / Restore JSON'}</span>
                  </button>
                </div>

                {importOpen && (
                  <div className="space-y-2 rounded-xl bg-black/60 border border-sky-400/30 p-2.5">
                    <textarea
                      rows={4}
                      value={importJsonText}
                      onChange={(e) => setImportJsonText(e.target.value)}
                      placeholder="Backup JSON yahan paste karein..."
                      className="w-full p-2 rounded-lg bg-[rgba(66,66,66,0.6)] border border-white/15 text-[11px] font-mono-tabular text-slate-100 placeholder:text-slate-500"
                    />
                    <div className="flex items-center justify-between gap-2">
                      {importStatus ? (
                        <span className="text-[11px] font-bold text-amber-300">
                          {importStatus}
                        </span>
                      ) : (
                        <span className="text-[10.5px] text-slate-400">
                          100% offline JSON restore
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            const parsed = JSON.parse(importJsonText) as Partial<SectionAdminConfig>;
                            if (!parsed || typeof parsed !== 'object') {
                              setImportStatus('Valid JSON object daalein');
                              return;
                            }
                            const normalized = normalizeSectionAdminConfig(
                              sectionKey,
                              parsed
                            );
                            setDraft(cloneAdminConfig(normalized));
                            setImportStatus('Loaded! Ab Save & Apply dabayein.');
                          } catch {
                            setImportStatus('Invalid JSON format!');
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                      >
                        Load into Draft
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1 border-t border-white/5">
                  <select
                    value={cloneTargetKey}
                    onChange={(e) => setCloneTargetKey(e.target.value)}
                    aria-label="Target section to clone layout"
                    className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-black/60 border border-white/15 text-xs font-semibold text-white"
                  >
                    {Object.entries(SECTION_DEFAULT_NAMES)
                      .filter(([k]) => k !== sectionKey)
                      .map(([k, label]) => (
                        <option key={k} value={k}>
                          Copy to: {label}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      cloneSectionAdminConfigTo(draft, cloneTargetKey);
                      setCloneFeedback(
                        `Cloned to ${SECTION_DEFAULT_NAMES[cloneTargetKey] || cloneTargetKey}!`
                      );
                      window.setTimeout(() => setCloneFeedback(null), 2000);
                    }}
                    className="h-8 px-3 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-200 text-[11px] font-extrabold cursor-pointer shrink-0"
                  >
                    {cloneFeedback || 'Clone Settings'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <footer className="px-3 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] border-t border-white/10 bg-black shrink-0">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleResetSection}
              className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handleSetDefault}
              className="px-3 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-xs font-bold text-sky-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{defaultSavedFeedback ? 'Default Saved!' : 'Set as Default'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-105 text-slate-950 text-xs sm:text-sm font-extrabold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 shadow-[0_4px_18px_rgba(251,191,36,0.35)] cursor-pointer active:scale-[0.99]"
          >
            <Check className="w-4 h-4 stroke-[2.6]" aria-hidden="true" />
            <span>{savedFeedback ? 'Saved & Live!' : 'Save & Apply'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
