import { AdAdapter, AdCreativePayload } from './adSystem';

/**
 * SINGLE SWITCH FOR GOOGLE ADMOB TEST ADS PREVIEW:
 * - true  => Shows realistic Google AdMob-format Test Ads at every configured ad slot (only when online).
 * - false => Disables all Test Ads instantly (use before Google Play Store release or when real AdMob SDK is connected).
 */
export const ENABLE_TEST_ADS = true;

const POST_NATIVE_TEST_CREATIVES: Omit<AdCreativePayload, 'slotId'>[] = [
  {
    id: 'test-ad-native-post-1',
    sponsorLabel: 'TopRank Learning · Sponsored',
    title: 'JEE & NEET Smart Notes App',
    subtitle: 'Short formula cards, chapterwise PYQs & offline revision.',
    ctaLabel: 'Install',
  },
  {
    id: 'test-ad-native-post-2',
    sponsorLabel: 'ConceptLens · Sponsored',
    title: 'Visual Physics & Chemistry',
    subtitle: '3D animated lectures for faster understanding & strong basics.',
    ctaLabel: 'Open',
  },
  {
    id: 'test-ad-native-post-3',
    sponsorLabel: 'MockTest Pro · Sponsored',
    title: 'Daily Mock Test Series 2026',
    subtitle: 'All-India ranking, instant error analysis & time tracker.',
    ctaLabel: 'Start Free',
  },
  {
    id: 'test-ad-native-post-4',
    sponsorLabel: 'FocusNotes · Sponsored',
    title: 'Daily Quiz & Streak Tracker',
    subtitle: 'Build a daily study habit with 10-minute practice sets.',
    ctaLabel: 'Explore',
  },
];

function extractNumericSuffix(slotId: string): number {
  const match = slotId.match(/(\d+)$/);
  return match ? Number(match[1]) : 0;
}

/**
 * Zero-internet Google AdMob-format Test Ad Adapter.
 * Strictly returns null when offline so every banner stays cleanly blank with CLS = 0.
 */
export const googleAdMobTestAdapter: AdAdapter = {
  id: 'custom-sponsor',

  async initialize() {
    // No external network calls needed for local preview test ads
  },

  async loadSlot(placement, ctx) {
    if (!ENABLE_TEST_ADS || !ctx.isOnline) {
      return null;
    }

    const { slotId, format } = placement;

    // 1. Game Screen (1019) — Top 360x150 Compact Native / Inline Adaptive Demo Ad
    if (slotId === 'coin-game-top') {
      return {
        id: 'test-ad-coin-top-360x150',
        slotId,
        sponsorLabel: 'EduPlay Studios · Sponsored',
        title: 'BrainMath Speed Quiz App',
        subtitle: 'Sharpen fast calculation & compete on daily student leaderboards.',
        ctaLabel: 'Install',
      };
    }

    // 2. Post Section Grid — Native 300x250 Test Ad after every 8 posts
    if (slotId.startsWith('mentor-post-native-')) {
      const num = extractNumericSuffix(slotId);
      const variantIdx =
        num > 0
          ? Math.floor((num - 1) / 8) % POST_NATIVE_TEST_CREATIVES.length
          : 0;
      const sample = POST_NATIVE_TEST_CREATIVES[variantIdx];
      return {
        ...sample,
        id: `${sample.id}-${num}`,
        slotId,
      };
    }

    // 3. Post Reader — Full-Screen Interstitial Test Ad on next scroll/swipe after 5 minutes
    if (slotId === 'mentor-post-reader-interstitial') {
      return {
        id: 'test-ad-post-reader-interstitial',
        slotId,
        sponsorLabel: 'FocusNotes India',
        title: 'FocusNotes — JEE & NEET Short Cards',
        subtitle:
          'Revise key Physics, Chemistry & Maths formulas in 5 minutes a day. Download free notes and daily practice quizzes.',
        ctaLabel: 'Install Free',
      };
    }

    // 4. Attendance Form — Full-Screen Interstitial Test Ad after submitting form & closing popup / going back
    if (slotId === 'mentor-attendance-next-interstitial') {
      return {
        id: 'test-ad-attendance-next-interstitial',
        slotId,
        sponsorLabel: 'TopRank Learning Labs',
        title: 'TopRank Daily Study Tracker',
        subtitle:
          'Attendance submit popup close karne ya back jaane par Google AdMob ka yeh full-screen ad aayega (universal 5-minute rule ke saath).',
        ctaLabel: 'Open on Play Store',
      };
    }

    // 5. Double-Click Videos — Full-Screen Interstitial Test Ad on next swipe after 5 minutes
    if (slotId === 'double-click-video-interstitial') {
      return {
        id: 'test-ad-double-click-video-interstitial',
        slotId,
        sponsorLabel: 'ConceptLens EdTech',
        title: 'ConceptLens — Visual Video Prep',
        subtitle:
          'Watch crisp 3-minute concept clips, save offline summaries, and master tough problems faster.',
        ctaLabel: 'Install',
      };
    }

    // 6. Game Screen (1019) — Full-Screen Interstitial Test Ad after 5 plays
    if (slotId === 'coin-game-interstitial') {
      return {
        id: 'test-ad-coin-game-interstitial',
        slotId,
        sponsorLabel: 'EduPlay Studios',
        title: 'BrainMath Quiz Arena',
        subtitle:
          'Challenge friends in 60-second mental maths battles and unlock new accuracy badges every day.',
        ctaLabel: 'Install & Play',
      };
    }

    // Generic fallback for any future inline/interstitial slot
    if (format === 'interstitial') {
      return {
        id: `test-ad-interstitial-${slotId}`,
        slotId,
        sponsorLabel: 'StudySpark Academy',
        title: 'StudySpark Practice Series',
        subtitle:
          'Daily quizzes, instant solutions, and clean progress tracking built for focused students.',
        ctaLabel: 'Learn More',
      };
    }

    return null;
  },

  async showInterstitial() {
    // Return false so the app renders the realistic visual full-screen AdMob preview modal
    return false;
  },

  async showRewarded() {
    return { rewarded: false };
  },
};
