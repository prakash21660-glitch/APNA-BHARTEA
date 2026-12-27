export type SubjectDomain = 'physics' | 'chemistry' | 'mathematics';

export type SubjectId =
  | 'physics-11'
  | 'physics-12'
  | 'physical-chemistry'
  | 'inorganic-chemistry'
  | 'organic-chemistry'
  | 'maths-11'
  | 'maths-12';

export interface PracticeQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  formulaHint: string;
}

export interface ChapterItem {
  id: string;
  order: number;
  name: string; // Strict Title Case
  classLevel: 'Class 11' | 'Class 12' | 'Class 11 & 12';
  keyTopics: string[];
  quickFormula: string;
  questions: PracticeQuestion[];
}

export interface SubjectSection {
  id: SubjectId;
  name: string; // Strict Title Case
  domain: SubjectDomain;
  subtitle: string;
  chapters: ChapterItem[];
}

export type ChapterTabId =
  | 'all'
  | 'video-lecture'
  | 'text-book'
  | 'text-book-summary'
  | 'ask-revision'
  | 'question-practice';

export type HomeCategoryId =
  | 'book'
  | 'revision'
  | 'formula'
  | 'notes'
  | 'practice';

export type ActiveRoute =
  | { view: 'home' }
  | { view: 'notes'; subjectId?: SubjectId; teacherId?: string }
  | { view: 'pyq' }
  | { view: 'test' }
  | { view: 'store' }
  | { view: 'book-detail'; bookId: string }
  | {
      view: 'library';
      fromBookId?: string;
      fromView?: 'home' | 'store' | 'mentor-11th' | 'mentor-12th' | 'mentor-dropper';
    }
  | { view: 'read-learn'; bookId: string }
  | { view: 'abc' }
  | { view: 'coin-game' }
  | { view: 'subject'; subjectId: SubjectId; categoryId?: HomeCategoryId }
  | {
      view: 'chapter';
      subjectId: SubjectId;
      chapterId: string;
      initialTab?: ChapterTabId;
      categoryId?: HomeCategoryId;
    }
  | { view: 'pyq-subject'; subjectId: SubjectId }
  | { view: 'pyq-chapter'; subjectId: SubjectId; chapterId: string }
  | { view: 'bookmark' }
  | { view: 'analysis' }
  | { view: 'history' }
  | { view: 'notifications' }
  | { view: 'classroom' }
  | { view: 'gift-cards' }
  | { view: 'redeem-gift-card' }
  | { view: 'settings' }
  | { view: 'share-app' }
  | { view: 'rate-us' }
  | { view: 'feedback' }
  | { view: 'our-apps' }
  | { view: 'others' }
  | { view: 'about-us' }
  | { view: 'contact-us' }
  | { view: 'privacy-policy' }
  | { view: 'terms-conditions' }
  | { view: 'refunds-policy' }
  | { view: 'mentor-11th'; fromView?: 'home' | 'pyq' }
  | { view: 'mentor-12th'; fromView?: 'home' | 'pyq' }
  | { view: 'mentor-dropper'; fromView?: 'home' | 'pyq' }
  | { view: 'mentor-post'; track: MentorTrack; initialTab?: 'posts' | 'double-click' }
  | { view: 'mentor-video'; track: MentorTrack; initialCategory?: 'bhartea' | 'youtube' }
  | { view: 'mentor-animation'; track: MentorTrack; initialVideoIndex?: number }
  | { view: 'mentor-attendance'; track: MentorTrack }
  | { view: 'focus-mode' };

export interface BookmarkedItem {
  id: string;
  type: 'chapter' | 'question';
  subjectId: SubjectId;
  subjectName: string;
  chapterId: string;
  chapterName: string;
  questionPrompt?: string;
  formulaHint?: string;
  savedAt: string;
}

export interface PracticeAttemptRecord {
  id: string;
  subjectId: SubjectId;
  subjectName: string;
  domain: SubjectDomain;
  chapterId: string;
  chapterName: string;
  totalQuestions: number;
  correctCount: number;
  accuracyPercent: number;
  durationSeconds: number;
  completedAt: string;
}

export interface ClassroomUploadNote {
  id: string;
  title: string;
  subjectDomain: SubjectDomain;
  noteText: string;
  imageDataUrl?: string;
  createdAt: string;
}

export type ExamTarget = 'IIT JEE' | 'JEE Main' | 'JEE Advanced';

export interface ChapterLectureItem {
  id: string;
  title: string;
  thumbnailDataUrl?: string;
}

export interface LectureResourceContent {
  text: string;
  imageDataUrl?: string;
}

export type StoreBookCategory = 'IIT JEE' | 'Motivational Story';

export interface BookStorySection {
  id: string;
  pageNumber: number;
  heading: string;
  paragraphs: string[];
  illustrationUrl?: string;
  illustrationCaption?: string;
}

export interface BookPracticeQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface StoreBookItem {
  id: string;
  title: string;
  author: string;
  category: StoreBookCategory;
  priceRupees: number;
  coverGradient: string;
  badgeColor: string;
  summary: string;
  contentPreview: string;
  coverColors?: {
    primary: string;
    secondary: string;
    accent: string;
  };
  pageCount?: number;
  topicHeadings?: string[];
  coverImageUrl?: string;
  coverImages?: string[];
  pdfDataUrl?: string;
  storySections?: BookStorySection[];
  practiceQuestions?: BookPracticeQuestion[];
  isCustom?: boolean;
}

export interface PurchasedBookRecord {
  bookId: string;
  title: string;
  author: string;
  category: StoreBookCategory;
  pricePaid: number;
  summary: string;
  contentPreview: string;
  coverImage?: string;
  pdfDataUrl?: string;
  storySections?: BookStorySection[];
  practiceQuestions?: BookPracticeQuestion[];
  purchasedAt: string;
}

export type MentorTrack = '11th' | 'DROPPER' | '12th';

export interface UserProfile {
  name: string;
  email: string;
  tagline?: string;
  avatarDataUrl?: string;
  googleEmail?: string;
}

export interface GiftCardItem {
  id: string;
  code: string;
  amountCoins: number;
  createdAt: string;
  status: 'active' | 'redeemed';
  redeemedAt?: string;
  note?: string;
}

export interface FeedbackEntry {
  id: string;
  category: string;
  message: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface AppProgressState {
  examTarget: ExamTarget;
  mentorTrack?: MentorTrack | null;
  userProfile: UserProfile;
  coins: number;
  streak: number;
  bookmarks: BookmarkedItem[];
  history: PracticeAttemptRecord[];
  completedChapterIds: string[];
  classroomNotes: ClassroomUploadNote[];
  lecturesByScope: Record<string, ChapterLectureItem[]>;
  lectureResources: Record<string, LectureResourceContent>;
  unlockedBookIds: string[];
  purchasedBooksMeta: Record<string, PurchasedBookRecord>;
  customStoreBooks: StoreBookItem[];
  giftCards: GiftCardItem[];
  redeemedPromoCodes: string[];
  soundEffectsEnabled: boolean;
  lowDataMode?: boolean;
  appRating?: number;
  feedbackHistory: FeedbackEntry[];
  notifications: NotificationItem[];
}
