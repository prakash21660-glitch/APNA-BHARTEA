import swamiVivekanandaImg from '../assets/images/swami_vivekananda_avatar_1796831353827.jpg';
import { MentorTrack } from '../types';
import { MentorPdfVariant } from '../utils/classroomNotesPdf';

export type PostKind =
  | 'poster-compact'
  | 'poster-tall'
  | 'image'
  | 'video'
  | 'pdf';

export interface PostItem {
  id: string;
  /** Higher order = newer post (always displayed first as #1, shifting older posts down). */
  order: number;
  kind: PostKind;
  tag: string;
  title: string;
  subtitle?: string;
  author?: string;
  gradientClass?: string;
  bullets?: { heading: string; text: string }[];
  imageUrl?: string;
  imageFit?: 'compact' | 'screen' | 'tall';
  videoTranscript?: string[];
  pdfVariant?: MentorPdfVariant;
}

function sortMentorPostsNewestFirst(posts: PostItem[]): PostItem[] {
  return [...posts].sort((a, b) => b.order - a.order);
}

function createSvgPosterDataUrl(params: {
  kicker: string;
  headline: string;
  subline: string;
  footer: string;
  bgTop: string;
  bgBottom: string;
  accent: string;
  tall?: boolean;
}): string {
  const h = params.tall ? 1400 : 1000;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="${h}" viewBox="0 0 800 ${h}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="${params.bgTop}"/>
      <stop offset="100%" stop-color="${params.bgBottom}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="${h}" fill="url(#g)"/>
  <circle cx="670" cy="180" r="220" fill="${params.accent}" fill-opacity="0.12"/>
  <circle cx="130" cy="${h - 180}" r="240" fill="${params.accent}" fill-opacity="0.1"/>
  <rect x="48" y="64" width="704" height="${h - 128}" rx="34" fill="none" stroke="${params.accent}" fill-opacity="0" stroke-opacity="0.35" stroke-width="2.5"/>
  <rect x="86" y="130" width="280" height="40" rx="20" fill="${params.accent}" fill-opacity="0.18"/>
  <text x="108" y="156" fill="${params.accent}" font-family="sans-serif" font-size="18" font-weight="700" letter-spacing="2">${params.kicker}</text>
  <text x="86" y="${Math.round(h * 0.4)}" fill="#FFFFFF" font-family="sans-serif" font-size="46" font-weight="800">${params.headline}</text>
  <text x="86" y="${Math.round(h * 0.5)}" fill="#CBD5E1" font-family="sans-serif" font-size="25" font-weight="500">${params.subline}</text>
  <line x1="86" y1="${h - 170}" x2="714" y2="${h - 170}" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="2"/>
  <text x="86" y="${h - 118}" fill="${params.accent}" font-family="sans-serif" font-size="22" font-weight="700">${params.footer}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Add any newly published built-in posts here with an incrementing `order` (> 20),
 * e.g., 21, 22, 23... so the latest post automatically appears at #1 and existing
 * posts shift down in numbering (#2, #3, #4...).
 */
function buildNewBuiltinPosts(_track: MentorTrack): PostItem[] {
  return [];
}

function buildBaseTwentyPosts(track: MentorTrack): PostItem[] {
  const trackName =
    track === '11th'
      ? 'Class 11th Foundation'
      : track === '12th'
        ? 'Class 12th Boards + JEE'
        : 'Dropper Rank Booster';

  const rawBasePosts: Omit<PostItem, 'order'>[] = [
    // Base Post 1
    {
      id: `${track}-p1`,
      kind: 'poster-compact',
      tag: `${trackName} · Quote Poster`,
      title:
        track === '11th'
          ? '“Arise, awake, and stop not until the goal is reached.”'
          : track === '12th'
            ? '“Dream, dream, dream. Dreams transform into thoughts and thoughts result in action.”'
            : '“A setback is only the setup for a stronger comeback. Stay steady every single day.”',
      subtitle:
        track === '11th'
          ? 'Build unshakable basics today so next year feels effortless.'
          : track === '12th'
            ? 'Protect your daily study hours and finish today’s chapter target before sleep.'
            : 'One focused year of honest discipline can change your entire trajectory.',
      author:
        track === '11th'
          ? 'Swami Vivekananda'
          : track === '12th'
            ? 'Dr. A.P.J. Abdul Kalam'
            : 'Gurukul Bhartea Mentor',
      gradientClass:
        'bg-gradient-to-br from-[#1E1238] via-[#120A24] to-[#080512]',
    },
    // Base Post 2
    {
      id: `${track}-p2`,
      kind: 'image',
      tag: 'Inspirational Photo Poster',
      title: 'Take Up One Idea. Make That One Idea Your Life.',
      subtitle:
        'Swami Vivekananda · Focus on your daily target without fear or distraction.',
      imageUrl: swamiVivekanandaImg,
      imageFit: 'screen',
    },
    // Base Post 3
    {
      id: `${track}-p3`,
      kind: 'poster-tall',
      tag: `${trackName} · Tall Study Poster`,
      title: '5 Golden Rules For Daily Consistency',
      subtitle: 'Scroll down through all 5 rules — swipe right to left for next.',
      gradientClass:
        'bg-gradient-to-b from-[#0C1D42] via-[#09142E] to-[#050916]',
      bullets: [
        {
          heading: 'Rule 01 · Never Break Two Days In A Row',
          text: 'Even on busy days, complete at least 60 minutes of formula revision and 15 solved PYQs so your chain stays unbroken.',
        },
        {
          heading: 'Rule 02 · Fight Every Problem Before Checking Solutions',
          text: 'Give every tough Physics or Maths problem 3 honest minutes on rough paper before peeking at hints.',
        },
        {
          heading: 'Rule 03 · Zero Phone Inside Focus Zone',
          text: 'Keep your phone in another room during 50-minute focus blocks. Five minutes of reels steals 40 minutes of deep concentration.',
        },
        {
          heading: 'Rule 04 · Keep One Mistake Notebook',
          text: 'Log every calculation slip, sign mistake, and forgotten NCERT line. Revise it every Sunday morning.',
        },
        {
          heading: 'Rule 05 · Protect 7 Hours Of Sleep',
          text: 'Exhausted brains make minus-one errors. Fresh sleep locks memory recall for exam day.',
        },
      ],
    },
    // Base Post 4
    {
      id: `${track}-p4`,
      kind: 'video',
      tag: `${trackName} · Video Briefing`,
      title:
        track === '11th'
          ? 'How To Stay Consistent In Class 11th Without Backlogs'
          : track === '12th'
            ? 'Balancing Class 12th Boards & JEE Smoothly'
            : 'Dropper Mindset: Turning Pressure Into 99.9%ile Focus',
      subtitle: 'Tap Play to listen to this motivational study briefing.',
      videoTranscript:
        track === '11th'
          ? [
              'Welcome Class 11th warrior. Most students lose confidence early simply because Physics and Mole Concept feel unfamiliar.',
              'Struggling with hard questions does not mean you are weak — it means your brain is building real problem-solving strength.',
              'Stick to 40 percent lecture watching and 60 percent solving on paper. Finish today’s small target and sleep proud.',
            ]
          : track === '12th'
            ? [
                'Welcome Class 12th aspirant. You do not need 16 hours a day — you need 8 distraction-free hours every single day.',
                'Keep Class 12th NCERT crystal clear for Boards while solving timed JEE questions every evening.',
                'Revise one Class 11th chapter every Sunday so your full syllabus stays warm till exam day.',
              ]
            : [
                'Welcome Dropper fighter. Forget last year’s score — today is a clean slate and every single hour counts.',
                'Stop switching books every week. Pick one trusted material, solve past shifts with a timer, and record every mistake.',
                'Stay away from comparison noise. Six months of quiet discipline will surprise everyone.',
              ],
    },
    // Base Post 5
    {
      id: `${track}-p5`,
      kind: 'pdf',
      tag: `${trackName} · Study Blueprint PDF`,
      title: 'Daily Consistency & Focus Blueprint (PDF)',
      pdfVariant: 'blueprint',
    },
    // Base Post 6
    {
      id: `${track}-p6`,
      kind: 'image',
      tag: 'Graphic Poster',
      title: '1% Better Every Single Day',
      imageUrl: createSvgPosterDataUrl({
        kicker: 'DAILY DISCIPLINE',
        headline: '1% BETTER EVERY DAY',
        subline: 'Small daily wins beat occasional 14-hour marathons.',
        footer: `GURUKUL BHARTEA · ${track} TRACK`,
        bgTop: '#0B2447',
        bgBottom: '#060B19',
        accent: '#60A5FA',
      }),
      imageFit: 'screen',
    },
    // Base Post 7
    {
      id: `${track}-p7`,
      kind: 'poster-compact',
      tag: 'Mindset Reminder',
      title:
        '“Discipline is choosing between what you want now and what you want most.”',
      subtitle:
        'Close distracting tabs. Open your notebook. Solve 10 problems right now.',
      author: 'IIT JEE Toppers’ Rule',
      gradientClass:
        'bg-gradient-to-br from-[#082E22] via-[#051B14] to-[#020C09]',
    },
    // Base Post 8
    {
      id: `${track}-p8`,
      kind: 'poster-tall',
      tag: 'Preparation Alert · Tall Poster',
      title: 'Common Mistakes To Avoid During Study',
      subtitle: 'Check these traps before starting today’s practice.',
      gradientClass:
        'bg-gradient-to-b from-[#2E1308] via-[#1B0B05] to-[#0B0503]',
      bullets: [
        {
          heading: 'Mistake 01 · Passive Video Bingeing',
          text: 'Watching hours of lectures without solving 35–40 questions on your own builds false confidence.',
        },
        {
          heading: 'Mistake 02 · Skipping Mock Test Analysis',
          text: 'A mock test without 45 minutes of mistake analysis wastes most of its learning value.',
        },
        {
          heading: 'Mistake 03 · Ignoring NCERT Chemistry',
          text: 'Direct NCERT lines, tables, and exceptions score rapid marks in JEE Main — read 3 pages daily.',
        },
        {
          heading: 'Mistake 04 · Comparing With Others',
          text: 'Your only benchmark is yesterday’s accuracy and focus hours.',
        },
      ],
    },
    // Base Post 9
    {
      id: `${track}-p9`,
      kind: 'pdf',
      tag: 'Mistake Checklist PDF',
      title: 'Zero-Mistake Preparation Checklist (PDF)',
      pdfVariant: 'mistakes',
    },
    // Base Post 10
    {
      id: `${track}-p10`,
      kind: 'video',
      tag: 'Video Briefing · Focus',
      title: 'How To Beat Distraction & Study With Calm Deep Focus',
      subtitle: 'Tap Play for a 60-second audio-guided focus reset.',
      videoTranscript: [
        'Before opening your books, take three slow deep breaths and silence every notification.',
        'Pick one single chapter goal for the next 50 minutes — do not multitask across three subjects.',
        'At the end of 50 minutes, take a 10-minute walk away from screens, then begin your next block.',
      ],
    },
    // Base Post 11
    {
      id: `${track}-p11`,
      kind: 'image',
      tag: 'Compact Visual Poster',
      title: 'Silence The Noise. Trust Your Effort.',
      imageUrl: createSvgPosterDataUrl({
        kicker: 'INNER STRENGTH',
        headline: 'SILENCE THE NOISE',
        subline: 'Let your mock accuracy speak louder than worries.',
        footer: 'STAY STEADY · KEEP SOLVING',
        bgTop: '#2D1039',
        bgBottom: '#0C0612',
        accent: '#C084FC',
      }),
      imageFit: 'compact',
    },
    // Base Post 12
    {
      id: `${track}-p12`,
      kind: 'poster-compact',
      tag: 'Daily Courage',
      title: '“All power is within you; you can do anything and everything.”',
      subtitle:
        'Never underestimate what 6 months of honest preparation can achieve.',
      author: 'Swami Vivekananda',
      gradientClass:
        'bg-gradient-to-br from-[#3B1806] via-[#1F0C03] to-[#0D0502]',
    },
    // Base Post 13
    {
      id: `${track}-p13`,
      kind: 'poster-tall',
      tag: 'Daily Routine · Tall Poster',
      title: 'High-Retention Daily Study Cycle',
      subtitle:
        'Follow this 4-step rhythm to finish syllabus + revision together.',
      gradientClass:
        'bg-gradient-to-b from-[#072636] via-[#051621] to-[#030A10]',
      bullets: [
        {
          heading: 'Morning · Fresh Recall & Chemistry NCERT',
          text: 'Use fresh morning memory for Inorganic reactions, Organic mechanisms, and Physics formulas.',
        },
        {
          heading: 'Afternoon · Timed Problem Solving',
          text: 'Attempt Physics and Maths sets in 50-minute stopwatch sprints without checking solutions mid-way.',
        },
        {
          heading: 'Evening · Doubt Clearing & Backlog Slot',
          text: 'Spend 45 minutes fixing stuck problems or finishing one pending old topic.',
        },
        {
          heading: 'Night · 20-Minute Closed-Book Recall',
          text: 'Write down today’s key equations from memory before sleeping to lock long-term retention.',
        },
      ],
    },
    // Base Post 14
    {
      id: `${track}-p14`,
      kind: 'pdf',
      tag: 'Exam Strategy PDF',
      title: '3-Round Exam Paper Attempt Strategy (PDF)',
      pdfVariant: 'exam-day',
    },
    // Base Post 15
    {
      id: `${track}-p15`,
      kind: 'image',
      tag: 'Tall Visual Poster',
      title: 'Hard Chapters Become Easy With Repetition',
      imageUrl: createSvgPosterDataUrl({
        kicker: 'CONSISTENCY WINS',
        headline: 'REPETITION BUILDS MASTERY',
        subline:
          'Every tough numerical solved once trains your brain for ten more.',
        footer: `TARGET IIT JEE · ${track}`,
        bgTop: '#063226',
        bgBottom: '#03120E',
        accent: '#34D399',
        tall: true,
      }),
      imageFit: 'tall',
    },
    // Base Post 16
    {
      id: `${track}-p16`,
      kind: 'video',
      tag: 'Video Briefing · Mock Tests',
      title: 'Why Low Mock Scores Are Stepping Stones, Not The Final Result',
      subtitle: 'Tap Play to hear how toppers bounce back after weak mock tests.',
      videoTranscript: [
        'A low mock test score hurts for ten minutes, and that feeling is completely natural.',
        'But every single mark lost in practice today is one mark saved on the actual JEE exam day.',
        'Open your paper calmly, list the exact three topics that cost you marks, and fix them this week.',
      ],
    },
    // Base Post 17
    {
      id: `${track}-p17`,
      kind: 'poster-compact',
      tag: 'Self-Belief',
      title:
        '“Hard work beats talent when talent does not work consistently.”',
      subtitle: 'Show up at your desk tomorrow at the exact same hour.',
      author: 'Gurukul Bhartea',
      gradientClass:
        'bg-gradient-to-br from-[#2B0C1B] via-[#17060F] to-[#0A0307]',
    },
    // Base Post 18
    {
      id: `${track}-p18`,
      kind: 'poster-tall',
      tag: 'Backlog Rescue · Tall Poster',
      title: 'How To Clear Backlogs Without Stress',
      subtitle:
        'Do not panic about pending chapters — clear them systematically.',
      gradientClass:
        'bg-gradient-to-b from-[#171B3E] via-[#0E1029] to-[#060714]',
      bullets: [
        {
          heading: 'Step 01 · Freeze New Backlogs Immediately',
          text: 'Attend current classes and finish today’s homework first so the backlog pile stops growing.',
        },
        {
          heading: 'Step 02 · Pick High-Weightage Chapters First',
          text: 'Prioritize Mole Concept, Vectors, Kinematics, GOC, and Quadratic Equations before minor topics.',
        },
        {
          heading: 'Step 03 · Use One-Shot Summary + 30 PYQs',
          text: 'Do not spend 15 hours on one old chapter; revise concise notes and solve 30 key PYQs.',
        },
        {
          heading: 'Step 04 · Dedicate Sunday Mornings',
          text: 'Two focused Sunday hours each week clears 4 full backlog chapters in a single month.',
        },
      ],
    },
    // Base Post 19
    {
      id: `${track}-p19`,
      kind: 'image',
      tag: 'Exam Mindset Poster',
      title: 'Stay Calm Under Pressure',
      imageUrl: createSvgPosterDataUrl({
        kicker: 'EXAM TEMPERAMENT',
        headline: 'CALM MIND. SHARP PEN.',
        subline: 'Accuracy rises when panic drops. Trust your preparation.',
        footer: 'ONE QUESTION AT A TIME',
        bgTop: '#331B07',
        bgBottom: '#120903',
        accent: '#FBBF24',
      }),
      imageFit: 'screen',
    },
    // Base Post 20
    {
      id: `${track}-p20`,
      kind: 'poster-compact',
      tag: `${trackName} · Daily Pledge`,
      title:
        '“Today I will protect my focus, fix my mistakes, and finish my target honestly.”',
      subtitle:
        'You have reached the end of the motivational feed — now go crush today’s study block!',
      author: 'Gurukul Bhartea Mentor Desk',
      gradientClass:
        'bg-gradient-to-br from-[#0F2447] via-[#09152B] to-[#040914]',
    },
  ];

  const totalBase = rawBasePosts.length;
  return rawBasePosts.map((item, idx) => ({
    ...item,
    order: totalBase - idx,
  }));
}

export function getOrderedMentorPosts(track: MentorTrack): PostItem[] {
  const basePosts = buildBaseTwentyPosts(track);
  const newBuiltin = buildNewBuiltinPosts(track);

  // Deduplicate by id while ensuring newly added posts sit at #1 (highest order)
  const seen = new Set<string>();
  const combined: PostItem[] = [];
  for (const item of sortMentorPostsNewestFirst([
    ...newBuiltin,
    ...basePosts,
  ])) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    combined.push(item);
  }
  return combined;
}

// ============================================================================
// Mentor Videos (YouTube & Bhartea Curated Playlists)
// ============================================================================

export type MentorVideoCategory = 'bhartea' | 'youtube';

export type MentorVideoTopicCategory =
  | 'ALL'
  | 'BHARTEA.500K'
  | 'MOTIVATION'
  | 'PHYSICS'
  | 'CHEMISTRY'
  | 'ONE SHOT'
  | 'STRATEGY'
  | 'BACKLOG'
  | 'TOPPER';

export const MENTOR_VIDEO_TOPIC_CATEGORIES: {
  id: MentorVideoTopicCategory;
  label: string;
}[] = [
  { id: 'ALL', label: 'ALL' },
  { id: 'BHARTEA.500K', label: 'BHARTEA.500K' },
  { id: 'MOTIVATION', label: 'MOTIVATION' },
  { id: 'PHYSICS', label: 'PHYSICS' },
  { id: 'CHEMISTRY', label: 'CHEMISTRY' },
  { id: 'ONE SHOT', label: 'ONE SHOT' },
  { id: 'STRATEGY', label: 'STRATEGY' },
  { id: 'BACKLOG', label: 'BACKLOG' },
  { id: 'TOPPER', label: 'TOPPER' },
];

export interface MentorVideoItem {
  id: string;
  youtubeId: string;
  url: string;
  title: string;
  topics: MentorVideoTopicCategory[];
  order: number;
  isCustom?: boolean;
}

const CUSTOM_VIDEOS_KEY_PREFIX = 'bhartea_mentor_videos_cat_v2_';

export function extractYouTubeVideoId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0];
      return seg && /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;

      const segments = parsed.pathname.split('/').filter(Boolean);
      const markerIdx = segments.findIndex((s) =>
        ['embed', 'live', 'shorts', 'v'].includes(s)
      );
      if (markerIdx >= 0 && segments[markerIdx + 1]) {
        const candidate = segments[markerIdx + 1];
        if (/^[a-zA-Z0-9_-]{11}$/.test(candidate)) return candidate;
      }
    }
  } catch {
    // Fallback regex below
  }

  const fallbackMatch = trimmed.match(
    /(?:youtu\.be\/|v=|\/live\/|\/shorts\/|\/embed\/)([a-zA-Z0-9_-]{11})/
  );
  return fallbackMatch ? fallbackMatch[1] : null;
}

interface PresetMentorVideo {
  youtubeId: string;
  title: string;
  topics: MentorVideoTopicCategory[];
}

const BHARTEA_CATEGORY_VIDEOS: PresetMentorVideo[] = [
  {
    youtubeId: 'd4wTTXoX8fo',
    title: 'बस 01 महीने ऐसे पढ़कर बन जाओ AIR 01🔥| STUDY MOTIVATION',
    topics: ['BHARTEA.500K', 'MOTIVATION', 'TOPPER'],
  },
  {
    youtubeId: 'XAi3DXTHnlA',
    title: '03 महीने LOCK IN होकर ऐसे पढ़ लेना🔥| Study Motivation',
    topics: ['BHARTEA.500K', 'MOTIVATION', 'STRATEGY'],
  },
  {
    youtubeId: '-RRoOZL6oqo',
    title: 'गायब होकर AIR 01 ऐसे बनोगे तुम🔥| STUDY MOTIVATION',
    topics: ['BHARTEA.500K', 'MOTIVATION', 'TOPPER'],
  },
  {
    youtubeId: 'Z3GhL1_TkcI',
    title: 'ऐसे पढ़कर तू भी 200 Marks पार कर देगा बेटा🔥| Study Motivation',
    topics: ['BHARTEA.500K', 'MOTIVATION', 'STRATEGY'],
  },
  {
    youtubeId: 'ue514bNRT2k',
    title:
      'पागलों जैसी पढ़ाई😡| Rajwant Sir Talk | 16Hr Study Motivation | IIT JEE NEET motivation|PhysicsWallah',
    topics: ['BHARTEA.500K', 'MOTIVATION', 'PHYSICS'],
  },
  {
    youtubeId: 'voBHnsLHfsg',
    title:
      'दुनिया बहुत खराब है 😡| Pankaj Sir Motivation | IIT JEE NEET UPSC Motivation | PhysicsWallah',
    topics: ['BHARTEA.500K', 'MOTIVATION', 'CHEMISTRY'],
  },
  {
    youtubeId: 'C9XTw_YuRxc',
    title:
      "Complete ELECTROSTATIC in One Shot || All Concepts & PYQ's || JEE Main",
    topics: ['PHYSICS', 'ONE SHOT', 'STRATEGY'],
  },
  {
    youtubeId: 'GLEZZdGwuXU',
    title:
      'ELECTRIC CHARGES AND FIELDS in One Shot: All Concepts & PYQs Covered | JEE Main & Advanced',
    topics: ['PHYSICS', 'ONE SHOT', 'TOPPER'],
  },
  {
    youtubeId: 'StwUNDxdw2c',
    title:
      'ELECTROSTATICS in 1 Shot - All Concepts Covered || JEE Main & Advanced || Class 12',
    topics: ['PHYSICS', 'ONE SHOT', 'TOPPER'],
  },
  {
    youtubeId: 'bMQBhwFSgvQ',
    title:
      'Manzil 2027: GOC in One Shot: Complete Concepts & PYQs | JEE Main & Advanced',
    topics: ['CHEMISTRY', 'ONE SHOT', 'STRATEGY'],
  },
];

const YOUTUBE_CATEGORY_VIDEOS: PresetMentorVideo[] = [
  {
    youtubeId: 's6k-QTqbxpQ',
    title: 'JEE 2027: NOW OR NEVER! 🔥| Complete Roadmap | Physics Wallah',
    topics: ['BHARTEA.500K', 'STRATEGY', 'MOTIVATION'],
  },
  {
    youtubeId: 'zwGxg5BFyJY',
    title: 'LIVE ORIENTATION || ARJUNA JEE 2027 for Class 11th + JEE',
    topics: ['BHARTEA.500K', 'STRATEGY'],
  },
  {
    youtubeId: 'iqyNsyHs3es',
    title: 'LIVE ORIENTATION || PRAYAS JEE 3.0 2027 for JEE DROPPERS🔥',
    topics: ['BHARTEA.500K', 'STRATEGY', 'MOTIVATION'],
  },
  {
    youtubeId: 'pXlY7P1e7vw',
    title: '99%ile in 60 Days 🔥 | Complete Strategy for JEE Main 2027',
    topics: ['BHARTEA.500K', 'STRATEGY', 'TOPPER'],
  },
  {
    youtubeId: 'r27xUGVL8nw',
    title:
      'Backlog !! क्योंकि तू कामचोर है 😡 | Alakh Sir Hard Motivation | Physicswallah',
    topics: ['MOTIVATION', 'BACKLOG', 'PHYSICS'],
  },
  {
    youtubeId: 'YyQzPF9GPuM',
    title:
      'Backlogs !!😡 How to Clear || Alakh sir Strategy for Class 12th Stduents',
    topics: ['STRATEGY', 'BACKLOG', 'MOTIVATION'],
  },
  {
    youtubeId: 'F-Irp-VX608',
    title:
      'LAST HOPE for JEE 2026: 3 Months COMEBACK PLAN || Strategy by Alakh Sir',
    topics: ['STRATEGY', 'BACKLOG', 'MOTIVATION'],
  },
  {
    youtubeId: 'KIx0yx9AF6U',
    title:
      'How To Study 12HR+ Best Strategy 🤯 || IIT JEE NEET Motivation || PhysicsWallah',
    topics: ['MOTIVATION', 'STRATEGY', 'TOPPER'],
  },
  {
    youtubeId: 'Zba5JYwmqd8',
    title:
      'ARJUNA, LAKSHYA और PRAYAS JEE से IIT तक का SAFAR !!😇 JEE Advanced 2024 Results🤯',
    topics: ['TOPPER', 'MOTIVATION', 'BHARTEA.500K'],
  },
  {
    youtubeId: 'qnAkIYetjPg',
    title: 'Best Way To Attempt PYQs🔥 Strategy for JEE 2027',
    topics: ['STRATEGY', 'TOPPER', 'BHARTEA.500K'],
  },
];

function getVideoStorageKey(
  track: MentorTrack,
  category: MentorVideoCategory
): string {
  return `${CUSTOM_VIDEOS_KEY_PREFIX}${track}_${category}`;
}

function loadCustomMentorVideos(
  track: MentorTrack,
  category: MentorVideoCategory
): MentorVideoItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getVideoStorageKey(track, category));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<MentorVideoItem>[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Partial<MentorVideoItem> & { youtubeId: string } =>
        Boolean(item && typeof item.youtubeId === 'string')
      )
      .map((item, idx) => ({
        id: item.id || `custom-${category}-${item.youtubeId}-${idx}`,
        youtubeId: item.youtubeId,
        url: item.url || `https://www.youtube.com/watch?v=${item.youtubeId}`,
        title:
          typeof item.title === 'string' && item.title.trim()
            ? item.title.trim()
            : 'Added IIT JEE Video Session',
        topics:
          Array.isArray(item.topics) && item.topics.length > 0
            ? (item.topics as MentorVideoTopicCategory[])
            : ['BHARTEA.500K', 'MOTIVATION'],
        order: typeof item.order === 'number' ? item.order : Date.now() - idx,
        isCustom: true,
      }));
  } catch {
    return [];
  }
}

export function saveCustomMentorVideo(
  track: MentorTrack,
  category: MentorVideoCategory,
  youtubeId: string,
  title?: string,
  topic?: MentorVideoTopicCategory
): MentorVideoItem[] {
  const existing = loadCustomMentorVideos(track, category);
  const filtered = existing.filter((v) => v.youtubeId !== youtubeId);
  const maxOrder = existing.reduce((max, item) => Math.max(max, item.order), 0);
  const nextOrder = Math.max(Date.now(), maxOrder + 1);
  const resolvedTopic: MentorVideoTopicCategory =
    topic && topic !== 'ALL' ? topic : 'BHARTEA.500K';

  const newItem: MentorVideoItem = {
    id: `custom-${category}-${youtubeId}-${nextOrder}`,
    youtubeId,
    url: `https://www.youtube.com/watch?v=${youtubeId}`,
    title:
      title && title.trim()
        ? title.trim()
        : `${resolvedTopic === 'BHARTEA.500K' ? 'BHARTEA.500K' : resolvedTopic} Study Video`,
    topics: Array.from(new Set<MentorVideoTopicCategory>(['BHARTEA.500K', resolvedTopic])),
    order: nextOrder,
    isCustom: true,
  };

  const next = [newItem, ...filtered];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        getVideoStorageKey(track, category),
        JSON.stringify(next)
      );
    } catch {
      // Ignore storage error cleanly
    }
  }
  return next;
}

export function updateCustomMentorVideoTitle(
  track: MentorTrack,
  category: MentorVideoCategory,
  youtubeId: string,
  resolvedTitle: string
): void {
  const cleanTitle = resolvedTitle.trim();
  if (!cleanTitle || typeof window === 'undefined') return;
  const existing = loadCustomMentorVideos(track, category);
  let changed = false;
  const next = existing.map((item) => {
    if (item.youtubeId === youtubeId && item.title !== cleanTitle) {
      changed = true;
      return { ...item, title: cleanTitle };
    }
    return item;
  });
  if (!changed) return;
  try {
    window.localStorage.setItem(
      getVideoStorageKey(track, category),
      JSON.stringify(next)
    );
  } catch {
    // Ignore storage error cleanly
  }
}

export function getOrderedMentorVideos(
  track: MentorTrack,
  category: MentorVideoCategory,
  topic: MentorVideoTopicCategory = 'ALL'
): MentorVideoItem[] {
  const custom = loadCustomMentorVideos(track, category);
  const presets =
    category === 'bhartea' ? BHARTEA_CATEGORY_VIDEOS : YOUTUBE_CATEGORY_VIDEOS;

  const totalBase = presets.length;
  const baseItems: MentorVideoItem[] = presets.map((preset, idx) => ({
    id: `base-${category}-${preset.youtubeId}`,
    youtubeId: preset.youtubeId,
    url: `https://www.youtube.com/watch?v=${preset.youtubeId}`,
    title: preset.title,
    topics: preset.topics,
    order: totalBase - idx,
  }));

  const seen = new Set<string>();
  const combined = [...custom, ...baseItems].sort((a, b) => b.order - a.order);
  const result: MentorVideoItem[] = [];
  for (const item of combined) {
    if (seen.has(item.youtubeId)) continue;
    if (topic !== 'ALL' && !item.topics.includes(topic)) continue;
    seen.add(item.youtubeId);
    result.push(item);
  }
  return result;
}
