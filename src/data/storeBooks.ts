import { StoreBookCategory, StoreBookItem } from '../types';
import { IIT_JEE_WHAT_IF_BOOKS_A } from './iitJeeWhatIfBooksA';
import { IIT_JEE_WHAT_IF_BOOKS_B } from './iitJeeWhatIfBooksB';
import { IIT_JEE_WHAT_IF_BOOKS_C } from './iitJeeWhatIfBooksC';
import { buildStoreBookFromSeed } from './whatIfBookBuilder';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxChars) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

const THUMB_FONT_FAMILY =
  'Noto Sans Devanagari, Kohinoor Devanagari, Nirmala UI, Mangal, sans-serif';

function buildSubjectCoverArtwork(
  author: string,
  category: StoreBookCategory,
  accentColor: string
): string {
  const lower = author.toLowerCase();
  if (lower.includes('physics')) {
    return `
      <g opacity="0.9">
        <circle cx="486" cy="118" r="56" fill="${accentColor}" fill-opacity="0.1"/>
        <ellipse cx="486" cy="118" rx="52" ry="20" transform="rotate(-28 486 118)" fill="none" stroke="${accentColor}" stroke-width="2" stroke-opacity="0.72"/>
        <ellipse cx="486" cy="118" rx="52" ry="20" transform="rotate(32 486 118)" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-opacity="0.5"/>
        <ellipse cx="486" cy="118" rx="52" ry="20" transform="rotate(90 486 118)" fill="none" stroke="${accentColor}" stroke-width="1.6" stroke-opacity="0.45"/>
        <circle cx="486" cy="118" r="8" fill="${accentColor}"/>
        <circle cx="445" cy="96" r="3.5" fill="#FDE68A"/>
        <circle cx="526" cy="138" r="3.5" fill="#FFFFFF"/>
      </g>
    `;
  }
  if (lower.includes('chemistry')) {
    return `
      <g opacity="0.9">
        <circle cx="488" cy="118" r="54" fill="${accentColor}" fill-opacity="0.1"/>
        <polygon points="488,76 522,96 522,136 488,156 454,136 454,96" fill="none" stroke="${accentColor}" stroke-width="2.4" stroke-opacity="0.82"/>
        <polygon points="488,88 511,102 511,130 488,144 465,130 465,102" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-opacity="0.45" stroke-dasharray="6 4"/>
        <circle cx="488" cy="76" r="5" fill="#FDE68A"/>
        <circle cx="522" cy="96" r="5" fill="${accentColor}"/>
        <circle cx="454" cy="136" r="5" fill="#FFFFFF"/>
        <line x1="522" y1="96" x2="544" y2="82" stroke="${accentColor}" stroke-width="2" stroke-opacity="0.75"/>
        <circle cx="544" cy="82" r="4" fill="#6EE7B7"/>
      </g>
    `;
  }
  if (lower.includes('math')) {
    return `
      <g opacity="0.92">
        <rect x="436" y="70" width="102" height="96" rx="12" fill="#000000" fill-opacity="0.24" stroke="${accentColor}" stroke-opacity="0.35"/>
        <line x1="448" y1="146" x2="528" y2="146" stroke="#94A3B8" stroke-width="1.5"/>
        <line x1="454" y1="80" x2="454" y2="154" stroke="#94A3B8" stroke-width="1.5"/>
        <path d="M456 142 Q482 138 498 114 T524 84" fill="none" stroke="${accentColor}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="498" cy="114" r="4.5" fill="#FDE68A"/>
        <circle cx="524" cy="84" r="4.5" fill="#FFFFFF"/>
      </g>
    `;
  }
  if (category === 'Motivational Story') {
    return `
      <g opacity="0.92">
        <circle cx="488" cy="108" r="46" fill="#FBBF24" fill-opacity="0.16"/>
        <circle cx="488" cy="96" r="18" fill="${accentColor}" fill-opacity="0.88"/>
        <polygon points="434,158 474,104 504,136 520,116 544,158" fill="#FFFFFF" fill-opacity="0.2" stroke="${accentColor}" stroke-width="2" stroke-linejoin="round"/>
        <line x1="488" y1="62" x2="488" y2="72" stroke="#FDE68A" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="518" y1="74" x2="511" y2="81" stroke="#FDE68A" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="458" y1="74" x2="465" y2="81" stroke="#FDE68A" stroke-width="2.5" stroke-linecap="round"/>
      </g>
    `;
  }
  return `
    <g opacity="0.9">
      <circle cx="488" cy="116" r="46" fill="${accentColor}" fill-opacity="0.14" stroke="${accentColor}" stroke-opacity="0.45" stroke-width="1.5"/>
      <polygon points="488,80 520,116 488,152 456,116" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-opacity="0.65"/>
      <circle cx="488" cy="116" r="8" fill="${accentColor}"/>
    </g>
  `;
}

export function createThreeBookImages(params: {
  title: string;
  author: string;
  category: StoreBookCategory;
  summary: string;
  contentPreview: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}): string[] {
  const {
    title,
    author,
    category,
    summary,
    contentPreview,
    primaryColor,
    secondaryColor,
    accentColor,
  } = params;

  const titleLines = wrapLines(title, 18, 3);
  const summaryLines = wrapLines(summary, 28, 4);
  const pageLines = wrapLines(contentPreview, 30, 3);
  const artworkSvg = buildSubjectCoverArtwork(author, category, accentColor);

  // Slide 1: Play-Store Bookshop Quality Cover Art (safe horizontal zone x=84..556 for 4:3 crop)
  const slide1Svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${primaryColor}"/>
        <stop offset="55%" stop-color="${secondaryColor}"/>
        <stop offset="100%" stop-color="#060912"/>
      </linearGradient>
      <radialGradient id="glow1" cx="76%" cy="34%" r="48%">
        <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="${accentColor}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="640" height="360" fill="url(#g1)"/>
    <rect width="640" height="360" fill="url(#glow1)"/>
    <!-- Subtle architectural blueprint lines -->
    <g stroke="#FFFFFF" stroke-opacity="0.06" stroke-width="1">
      <line x1="80" y1="72" x2="560" y2="72"/>
      <line x1="80" y1="264" x2="560" y2="264"/>
      <line x1="420" y1="0" x2="420" y2="360"/>
    </g>
    <!-- Realistic book spine & page depth inside 4:3 safe frame -->
    <rect x="82" y="16" width="476" height="328" rx="14" fill="#070B14" fill-opacity="0.32" stroke="${accentColor}" stroke-opacity="0.48" stroke-width="1.5"/>
    <rect x="82" y="16" width="12" height="328" rx="4" fill="#000000" fill-opacity="0.45"/>
    <line x1="96" y1="18" x2="96" y2="342" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="1"/>
    <!-- Decorative Right Artwork -->
    ${artworkSvg}
    <!-- Top Unboxed Editorial Kicker -->
    <text x="112" y="50" fill="${accentColor}" font-family="${THUMB_FONT_FAMILY}" font-size="11.5" font-weight="800">${escapeXml(category.toUpperCase())}  ·  15+ PAGES  ·  8 IMAGES</text>
    <line x1="112" y1="62" x2="360" y2="62" stroke="${accentColor}" stroke-opacity="0.45" stroke-width="1.5"/>
    <!-- Bold Hindi + English Book Title -->
    <text x="112" y="106" fill="#FFFFFF" font-family="${THUMB_FONT_FAMILY}" font-size="22.5" font-weight="800">${escapeXml(titleLines[0] || title)}</text>
    ${titleLines[1] ? `<text x="112" y="140" fill="#FFFFFF" font-family="${THUMB_FONT_FAMILY}" font-size="22.5" font-weight="800">${escapeXml(titleLines[1])}</text>` : ''}
    ${titleLines[2] ? `<text x="112" y="174" fill="#F8FAFC" font-family="${THUMB_FONT_FAMILY}" font-size="22" font-weight="800">${escapeXml(titleLines[2])}</text>` : ''}
    <!-- Subtitle / Author -->
    <line x1="112" y1="204" x2="210" y2="204" stroke="${accentColor}" stroke-width="3.5" stroke-linecap="round"/>
    <text x="112" y="238" fill="#E2E8F0" font-family="${THUMB_FONT_FAMILY}" font-size="14.5" font-weight="700">${escapeXml(author)}</text>
    <!-- Bottom Highlight Strip -->
    <rect x="112" y="276" width="426" height="44" rx="10" fill="#000000" fill-opacity="0.45" stroke="${accentColor}" stroke-opacity="0.38"/>
    <text x="128" y="302" fill="#FDE68A" font-family="${THUMB_FONT_FAMILY}" font-size="12.5" font-weight="800">अगर ऐसा होता तो · Visual Images + Detailed PDF</text>
  </svg>`;

  // Slide 2: Inside Preview Card (15 Pages + 8 Visual Diagrams + Key Topics)
  const slide2Svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0B1120"/>
        <stop offset="100%" stop-color="${secondaryColor}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#g2)"/>
    <rect x="86" y="20" width="468" height="320" rx="16" fill="#080C17" fill-opacity="0.86" stroke="${accentColor}" stroke-opacity="0.5"/>
    <text x="108" y="52" fill="${accentColor}" font-family="${THUMB_FONT_FAMILY}" font-size="12.5" font-weight="800">किताब के अंदर क्या मिलेगा? (INSIDE PREVIEW)</text>

    <!-- 3 Feature Metric Boxes -->
    <rect x="108" y="68" width="134" height="54" rx="10" fill="${primaryColor}" fill-opacity="0.28" stroke="${accentColor}" stroke-opacity="0.45"/>
    <text x="175" y="92" text-anchor="middle" fill="#FFFFFF" font-family="${THUMB_FONT_FAMILY}" font-size="15" font-weight="800">15 Pages</text>
    <text x="175" y="110" text-anchor="middle" fill="#CBD5E1" font-family="${THUMB_FONT_FAMILY}" font-size="10.5" font-weight="600">गहन अध्ययन</text>

    <rect x="253" y="68" width="134" height="54" rx="10" fill="#064E3B" fill-opacity="0.4" stroke="#34D399" stroke-opacity="0.5"/>
    <text x="320" y="92" text-anchor="middle" fill="#6EE7B7" font-family="${THUMB_FONT_FAMILY}" font-size="15" font-weight="800">8 Images</text>
    <text x="320" y="110" text-anchor="middle" fill="#D1FAE5" font-family="${THUMB_FONT_FAMILY}" font-size="10.5" font-weight="600">चित्रों से समझें</text>

    <rect x="398" y="68" width="134" height="54" rx="10" fill="#78350F" fill-opacity="0.4" stroke="#FBBF24" stroke-opacity="0.5"/>
    <text x="465" y="92" text-anchor="middle" fill="#FDE68A" font-family="${THUMB_FONT_FAMILY}" font-size="15" font-weight="800">PDF + Quiz</text>
    <text x="465" y="110" text-anchor="middle" fill="#FEF3C7" font-family="${THUMB_FONT_FAMILY}" font-size="10.5" font-weight="600">डाउनलोड तैयार</text>

    <line x1="108" y1="138" x2="532" y2="138" stroke="#FFFFFF" stroke-opacity="0.14"/>
    ${pageLines
      .map(
        (line, i) =>
          `<text x="108" y="${172 + i * 36}" fill="#F1F5F9" font-family="${THUMB_FONT_FAMILY}" font-size="15.5" font-weight="600">${escapeXml(line)}</text>`
      )
      .join('')}
    <text x="108" y="314" fill="#94A3B8" font-family="${THUMB_FONT_FAMILY}" font-size="12" font-weight="700">${escapeXml(title.slice(0, 40))}</text>
  </svg>`;

  // Slide 3: Real-Life & Exam Impact Card
  const slide3Svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g3" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stop-color="${secondaryColor}"/>
        <stop offset="60%" stop-color="${primaryColor}"/>
        <stop offset="100%" stop-color="#090D16"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#g3)"/>
    <rect x="86" y="22" width="468" height="316" rx="18" fill="#050811" fill-opacity="0.65" stroke="#FBBF24" stroke-opacity="0.42"/>
    <text x="108" y="60" fill="#FDE68A" font-family="${THUMB_FONT_FAMILY}" font-size="13" font-weight="800">EXAM DEDICATION + जीवन में उपयोग (LIFE APPLY)</text>
    <line x1="108" y1="74" x2="532" y2="74" stroke="#FBBF24" stroke-opacity="0.3"/>
    ${summaryLines
      .map(
        (line, i) =>
          `<text x="108" y="${112 + i * 36}" fill="#FFFFFF" font-family="${THUMB_FONT_FAMILY}" font-size="16" font-weight="600">${escapeXml(line)}</text>`
      )
      .join('')}
    <rect x="108" y="268" width="424" height="44" rx="10" fill="#064E3B" fill-opacity="0.45" stroke="#34D399" stroke-opacity="0.5"/>
    <text x="320" y="295" text-anchor="middle" fill="#6EE7B7" font-family="${THUMB_FONT_FAMILY}" font-size="13" font-weight="800">पढ़ें · महत्व समझें · जीवन व Exam में जीत हासिल करें</text>
  </svg>`;

  return [
    `data:image/svg+xml;utf8,${encodeURIComponent(slide1Svg)}`,
    `data:image/svg+xml;utf8,${encodeURIComponent(slide2Svg)}`,
    `data:image/svg+xml;utf8,${encodeURIComponent(slide3Svg)}`,
  ];
}

export { DEFAULT_LIBRARY_HINDI_STORY_BOOK_IDS } from './subjectMeta';

export const LEGACY_LIBRARY_BOOKS: StoreBookItem[] = [
  {
    id: 'story-hi-1',
    title: 'टूटी पेंसिल और बड़ा सपना',
    author: 'गुरुकुल कहानी मंच',
    category: 'Motivational Story',
    priceRupees: 5,
    coverGradient: 'from-[#B45309] via-[#78350F] to-[#271104]',
    badgeColor: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
    summary:
      'एक छोटे गाँव के छात्र रोहन की प्रेरक हिंदी कहानी, जिसने संसाधनों की कमी के बावजूद मेहनत और धैर्य से अपना मुकाम हासिल किया।',
    contentPreview:
      'बड़े सपने महँगी किताबों से नहीं, बल्कि हर दिन की ईमानदार मेहनत और कभी हार न मानने के हौसले से पूरे होते हैं।',
    coverColors: {
      primary: '#B45309',
      secondary: '#271104',
      accent: '#FCD34D',
    },
    pageCount: 3,
  },
  {
    id: 'story-hi-2',
    title: 'सफलता की कुंजी: एक कदम रोज़',
    author: 'भारती प्रेरणा डेस्क',
    category: 'Motivational Story',
    priceRupees: 5,
    coverGradient: 'from-[#0F766E] via-[#115E59] to-[#042422]',
    badgeColor: 'bg-teal-500/25 text-teal-200 border-teal-400/50',
    summary:
      'अनन्या की हिंदी कहानी जो दिखाती है कि बड़े लक्ष्य एक दिन में नहीं, बल्कि रोज़ के छोटे-छोटे अनुशासन से पूरे होते हैं।',
    contentPreview:
      'जब पहाड़ बहुत ऊँचा लगे, तो चोटी देखकर डरने के बजाय बस अगले एक कदम पर ध्यान देना शुरू कर दो।',
    coverColors: {
      primary: '#0F766E',
      secondary: '#042422',
      accent: '#5EEAD4',
    },
    pageCount: 3,
  },
  {
    id: 'story-hi-3',
    title: 'पत्थर पर पड़ी बूँद',
    author: 'गुरुकुल कथा संग्रह',
    category: 'Motivational Story',
    priceRupees: 5,
    coverGradient: 'from-[#BE123C] via-[#881337] to-[#2C0512]',
    badgeColor: 'bg-rose-500/25 text-rose-200 border-rose-400/50',
    summary:
      'हार मान चुके एक विद्यार्थी और एक कुम्हार की मुलाक़ात की सुंदर हिंदी कहानी, जो लगातार अभ्यास की शक्ति सिखाती है।',
    contentPreview:
      'जैसे रस्सी के बार-बार आने-जाने से कठोर पत्थर पर भी निशान पड़ जाता है, वैसे ही लगातार अभ्यास से कठिन विषय भी आसान हो जाता है।',
    coverColors: {
      primary: '#BE123C',
      secondary: '#2C0512',
      accent: '#FDA4AF',
    },
    pageCount: 3,
  },
];

export const DEFAULT_STORE_BOOKS: StoreBookItem[] = [
  ...IIT_JEE_WHAT_IF_BOOKS_A,
  ...IIT_JEE_WHAT_IF_BOOKS_B,
  ...IIT_JEE_WHAT_IF_BOOKS_C,
].map(buildStoreBookFromSeed);

const bookSlidesCache = new Map<string, string[]>();

export function getBookSlides(book: StoreBookItem): string[] {
  if (book.coverImages && book.coverImages.length > 0) {
    return book.coverImages;
  }
  if (book.coverImageUrl) {
    return [book.coverImageUrl];
  }
  const cached = bookSlidesCache.get(book.id);
  if (cached) {
    return cached;
  }
  const generated = createThreeBookImages({
    title: book.title,
    author: book.author,
    category: book.category,
    summary: book.summary,
    contentPreview: book.contentPreview,
    primaryColor:
      book.coverColors?.primary ||
      (book.category === 'IIT JEE' ? '#1D4ED8' : '#B45309'),
    secondaryColor:
      book.coverColors?.secondary ||
      (book.category === 'IIT JEE' ? '#0B173D' : '#271104'),
    accentColor:
      book.coverColors?.accent ||
      (book.category === 'IIT JEE' ? '#93C5FD' : '#FCD34D'),
  });
  bookSlidesCache.set(book.id, generated);
  return generated;
}
