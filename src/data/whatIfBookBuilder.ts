import {
  BookPracticeQuestion,
  BookStorySection,
  StoreBookCategory,
  StoreBookItem,
} from '../types';

export interface WhatIfDiagramSpec {
  badge: string;
  headline: string;
  leftTitle: string;
  leftPoints: [string, string];
  rightTitle: string;
  rightPoints: [string, string];
  bridgeText: string;
  lifeTakeaway: string;
}

export interface WhatIfBookSeed {
  id: string;
  title: string;
  author: string;
  category: StoreBookCategory;
  priceRupees: number;
  coverGradient: string;
  badgeColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  summary: string;
  contentPreview: string;
  diagram: WhatIfDiagramSpec;
  illustrationCaption: string;
  sections: Omit<BookStorySection, 'illustrationUrl' | 'illustrationCaption'>[];
  practiceQuestions: BookPracticeQuestion[];
}

const SVG_FONT_FAMILY =
  'Noto Sans Devanagari, Kohinoor Devanagari, Nirmala UI, Mangal, sans-serif';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapDiagramText(
  text: string,
  maxChars: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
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

export function buildWhatIfConceptSvg(book: WhatIfBookSeed): string {
  const { diagram, primaryColor, secondaryColor, accentColor } = book;
  const leftP1 = wrapDiagramText(diagram.leftPoints[0], 26, 2);
  const leftP2 = wrapDiagramText(diagram.leftPoints[1], 26, 2);
  const rightP1 = wrapDiagramText(diagram.rightPoints[0], 26, 2);
  const rightP2 = wrapDiagramText(diagram.rightPoints[1], 26, 2);
  const takeawayLines = wrapDiagramText(
    `जीवन में उपयोग: ${diagram.lifeTakeaway}`,
    66,
    2
  );

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310" viewBox="0 0 640 310">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${secondaryColor}"/>
        <stop offset="100%" stop-color="#090D16"/>
      </linearGradient>
    </defs>
    <rect width="640" height="310" rx="16" fill="url(#bg)"/>
    <rect x="18" y="14" width="604" height="282" rx="14" fill="#0B1120" fill-opacity="0.74" stroke="${accentColor}" stroke-opacity="0.45" stroke-width="1.5"/>
    <rect x="34" y="26" width="236" height="22" rx="11" fill="${primaryColor}" fill-opacity="0.35" stroke="${accentColor}" stroke-opacity="0.65"/>
    <text x="152" y="41" text-anchor="middle" fill="${accentColor}" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="800">${escapeXml(diagram.badge)}</text>
    <text x="34" y="70" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="14" font-weight="800">${escapeXml(diagram.headline.slice(0, 66))}</text>
    <rect x="34" y="86" width="248" height="134" rx="12" fill="${primaryColor}" fill-opacity="0.22" stroke="${accentColor}" stroke-opacity="0.45"/>
    <text x="48" y="110" fill="${accentColor}" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="800">${escapeXml(diagram.leftTitle.slice(0, 30))}</text>
    <text x="48" y="135" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">• ${escapeXml(leftP1[0] || '')}</text>
    ${leftP1[1] ? `<text x="58" y="151" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">${escapeXml(leftP1[1])}</text>` : ''}
    <text x="48" y="176" fill="#CBD5E1" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">• ${escapeXml(leftP2[0] || '')}</text>
    ${leftP2[1] ? `<text x="58" y="192" fill="#CBD5E1" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">${escapeXml(leftP2[1])}</text>` : ''}
    <path d="M292 152 L344 152" stroke="${accentColor}" stroke-width="3.5" stroke-linecap="round"/>
    <polygon points="342,145 356,152 342,159" fill="${accentColor}"/>
    <text x="322" y="138" text-anchor="middle" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="9.5" font-weight="800">${escapeXml(diagram.bridgeText.slice(0, 14))}</text>
    <rect x="362" y="86" width="244" height="134" rx="12" fill="#064E3B" fill-opacity="0.32" stroke="#34D399" stroke-opacity="0.55"/>
    <text x="376" y="110" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="800">${escapeXml(diagram.rightTitle.slice(0, 30))}</text>
    <text x="376" y="135" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">• ${escapeXml(rightP1[0] || '')}</text>
    ${rightP1[1] ? `<text x="386" y="151" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">${escapeXml(rightP1[1])}</text>` : ''}
    <text x="376" y="176" fill="#D1FAE5" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">• ${escapeXml(rightP2[0] || '')}</text>
    ${rightP2[1] ? `<text x="386" y="192" fill="#D1FAE5" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">${escapeXml(rightP2[1])}</text>` : ''}
    <rect x="34" y="232" width="572" height="48" rx="10" fill="#1E293B" fill-opacity="0.72" stroke="#FFFFFF" stroke-opacity="0.12"/>
    <text x="48" y="252" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="700">${escapeXml(takeawayLines[0] || '')}</text>
    ${takeawayLines[1] ? `<text x="48" y="269" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="700">${escapeXml(takeawayLines[1])}</text>` : ''}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getWhatIfBookTopicHeadings(seed: WhatIfBookSeed): string[] {
  const baseHeadings = seed.sections.map((s) => s.heading);
  const startPage = seed.sections.length + 1;
  if (startPage > 15) return baseHeadings;
  return [
    ...baseHeadings,
    'Topic 6: ऐसा क्यों होता है? — जड़ से वैज्ञानिक और मानसिक विश्लेषण',
    'Topic 7: Exam Hall Application — 3 घंटे में Rank और Accuracy कैसे बढ़ाएं?',
    'Topic 8: जीवन में महत्व (Real-Life Value) — परीक्षा से बड़ा आपका चरित्र है',
    'Topic 9: 24-Hour Routine Integration — सुबह से रात तक का Action System',
    'Topic 10: Topper Mindset बनाम Average Trap — असली फर्क कहाँ पैदा होता है?',
    'Topic 11: 4 Fatal Traps जो सपने तोड़ती हैं — और उनसे बचने के पक्के उपाय',
    'Topic 12: 7-Day Dedication Challenge — आज से शुरू होने वाला ठोस अभ्यास',
    'Topic 13: कम नंबर, थकान और Self-Doubt आने पर खुद को कैसे संभालें?',
    'Topic 14: जीवन को हर क्षेत्र में बेहतर बनाने की 5 Golden Habits',
    'Topic 15: अंतिम संकल्प और Exam Obsession Pledge — अब पीछे मुड़कर नहीं देखना',
  ];
}

export function buildStoreBookFromSeed(seed: WhatIfBookSeed): StoreBookItem {
  return {
    id: seed.id,
    title: seed.title,
    author: seed.author,
    category: seed.category,
    priceRupees: seed.priceRupees,
    coverGradient: seed.coverGradient,
    badgeColor: seed.badgeColor,
    summary: seed.summary,
    contentPreview: seed.contentPreview,
    coverColors: {
      primary: seed.primaryColor,
      secondary: seed.secondaryColor,
      accent: seed.accentColor,
    },
    pageCount: 15,
    topicHeadings: getWhatIfBookTopicHeadings(seed),
  };
}
