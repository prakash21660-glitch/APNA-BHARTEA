import { BookStorySection } from '../types';
import { WhatIfBookSeed } from './whatIfBookBuilder';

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

function toDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function extractCoreTopic(title: string): string {
  return title
    .replace(/^अगर\s+/u, '')
    .replace(/\s*तो क्या होता\??$/u, '')
    .trim();
}

function getSubjectTrack(seed: WhatIfBookSeed): {
  domainLabel: string;
  examHook: string;
  subjectAction: string;
} {
  const authorLower = seed.author.toLowerCase();
  if (authorLower.includes('physics')) {
    return {
      domainLabel: 'IIT JEE Physics & Real-World Mechanics',
      examHook:
        'Physics के सवाल में बिना Free Body Diagram या Conservation सोच के सीधे Formula लगाना सबसे बड़ा Trap है। पहले Physical Picture दिमाग में बनाइए, फिर Equations लिखिए।',
      subjectAction:
        'आज कम से कम 15 Physics Conceptual Questions को बिना Solution देखे खुद Derive करके Solve करें।',
    };
  }
  if (authorLower.includes('chemistry')) {
    return {
      domainLabel: 'IIT JEE Chemistry & Molecular Logic',
      examHook:
        'Chemistry में NCERT के Mechanism, Exceptions और Stability Order को रटने के बजाय "ऐसा क्यों हुआ?" पूछकर समझना आपको 99%ile के पार ले जाता है।',
      subjectAction:
        'आज NCERT Chemistry के 4 Pages की हर एक Line से कम से कम 3 Concept Questions खुद बनाएं।',
    };
  }
  if (authorLower.includes('math')) {
    return {
      domainLabel: 'IIT JEE Mathematics & Decision Logic',
      examHook:
        'Maths के कठिन सवाल में पहली 30 Seconds में Approach चुनना ही असली कला है। सही Substitution, Graph या Boundary Check आपका 4 मिनट बचाता है।',
      subjectAction:
        'आज 12 Unsolved JEE Maths Problems पर कम से कम 5-5 मिनट पूरा दम लगाकर Pen चलाएं, फिर Solution देखें।',
    };
  }
  return {
    domainLabel: 'Topper Psychology, Obsession & Life Mastery',
    examHook:
      'IIT JEE की Rank केवल Intelligence से नहीं, बल्कि रोज़ की Emotional Stability, Mistake Review और 3 घंटे के Exam Hall Temperament से तय होती है।',
    subjectAction:
      'आज का पूरा Study Block बिना Phone के पूरा करें और सोने से पहले अपनी सभी गलतियों का 10-Minute Audit करें।',
  };
}

// Visual 2 (Page 3): 3-Stage Chain Flow Diagram
function buildChainFlowSvg(seed: WhatIfBookSeed): string {
  const { primaryColor, secondaryColor, accentColor, diagram } = seed;
  const s1Lines = wrapDiagramText(diagram.rightPoints[0] || diagram.rightTitle, 20, 2);
  const s2Lines = wrapDiagramText(diagram.bridgeText + ' · 90 Days', 20, 2);
  const s3Lines = wrapDiagramText(diagram.lifeTakeaway, 22, 2);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310" viewBox="0 0 640 310">
    <defs>
      <linearGradient id="bg3" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#090D16"/>
        <stop offset="100%" stop-color="${secondaryColor}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="310" rx="16" fill="url(#bg3)"/>
    <rect x="16" y="14" width="608" height="282" rx="14" fill="#0B1120" fill-opacity="0.78" stroke="${accentColor}" stroke-opacity="0.4"/>
    <text x="34" y="42" fill="${accentColor}" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="800">CHAIN REACTION BLUEPRINT · आज की सोच से कल का परिणाम</text>
    <text x="34" y="66" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="14" font-weight="800">${escapeXml(diagram.headline.slice(0, 62))}</text>

    <rect x="32" y="92" width="166" height="132" rx="12" fill="${primaryColor}" fill-opacity="0.28" stroke="${accentColor}" stroke-opacity="0.6"/>
    <text x="115" y="118" text-anchor="middle" fill="${accentColor}" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="800">STAGE 1 · आज का Step</text>
    <text x="115" y="148" text-anchor="middle" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">${escapeXml(s1Lines[0] || '')}</text>
    ${s1Lines[1] ? `<text x="115" y="166" text-anchor="middle" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">${escapeXml(s1Lines[1])}</text>` : ''}
    <text x="115" y="204" text-anchor="middle" fill="#CBD5E1" font-family="${SVG_FONT_FAMILY}" font-size="10" font-weight="700">Daily Seed Habit</text>

    <path d="M204 158 L228 158" stroke="${accentColor}" stroke-width="3" stroke-linecap="round"/>
    <polygon points="226,152 236,158 226,164" fill="${accentColor}"/>

    <rect x="238" y="92" width="164" height="132" rx="12" fill="#1E293B" fill-opacity="0.75" stroke="#FBBF24" stroke-opacity="0.6"/>
    <text x="320" y="118" text-anchor="middle" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="800">STAGE 2 · Compounding</text>
    <text x="320" y="148" text-anchor="middle" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="700">${escapeXml(s2Lines[0] || '')}</text>
    ${s2Lines[1] ? `<text x="320" y="166" text-anchor="middle" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="700">${escapeXml(s2Lines[1])}</text>` : ''}
    <text x="320" y="204" text-anchor="middle" fill="#FCD34D" font-family="${SVG_FONT_FAMILY}" font-size="10" font-weight="700">No-Zero-Day Rule</text>

    <path d="M408 158 L432 158" stroke="#34D399" stroke-width="3" stroke-linecap="round"/>
    <polygon points="430,152 440,158 430,164" fill="#34D399"/>

    <rect x="442" y="92" width="166" height="132" rx="12" fill="#064E3B" fill-opacity="0.45" stroke="#34D399" stroke-opacity="0.65"/>
    <text x="525" y="118" text-anchor="middle" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="800">STAGE 3 · Life &amp; Rank</text>
    <text x="525" y="148" text-anchor="middle" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">${escapeXml(s3Lines[0] || '')}</text>
    ${s3Lines[1] ? `<text x="525" y="166" text-anchor="middle" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">${escapeXml(s3Lines[1])}</text>` : ''}
    <text x="525" y="204" text-anchor="middle" fill="#A7F3D0" font-family="${SVG_FONT_FAMILY}" font-size="10" font-weight="700">Unshakable Confidence</text>

    <rect x="32" y="240" width="576" height="40" rx="10" fill="#111827" stroke="#FFFFFF" stroke-opacity="0.14"/>
    <text x="320" y="264" text-anchor="middle" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="700">छोटे-छोटे ईमानदार Steps 90 दिनों में Massive Momentum बन जाते हैं</text>
  </svg>`;
  return toDataUrl(svg);
}

// Visual 3 (Page 5): Exam Hall vs Real Life Dual Mirror
function buildMirrorDualSvg(seed: WhatIfBookSeed): string {
  const { primaryColor, secondaryColor, accentColor, diagram } = seed;
  const examLines = wrapDiagramText(diagram.rightPoints[1] || diagram.headline, 26, 2);
  const lifeLines = wrapDiagramText(diagram.lifeTakeaway, 26, 2);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310" viewBox="0 0 640 310">
    <defs>
      <linearGradient id="bg5" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stop-color="${secondaryColor}"/>
        <stop offset="100%" stop-color="#0B1324"/>
      </linearGradient>
    </defs>
    <rect width="640" height="310" rx="16" fill="url(#bg5)"/>
    <rect x="16" y="14" width="608" height="282" rx="14" fill="#090D18" fill-opacity="0.78" stroke="${accentColor}" stroke-opacity="0.4"/>
    <text x="320" y="44" text-anchor="middle" fill="${accentColor}" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="800">एक नियम · दो दुनिया (EXAM HALL + REAL LIFE)</text>
    <line x1="320" y1="62" x2="320" y2="262" stroke="${accentColor}" stroke-opacity="0.35" stroke-dasharray="5 5" stroke-width="2"/>

    <rect x="34" y="72" width="268" height="184" rx="14" fill="${primaryColor}" fill-opacity="0.24" stroke="${accentColor}" stroke-opacity="0.55"/>
    <text x="168" y="102" text-anchor="middle" fill="${accentColor}" font-family="${SVG_FONT_FAMILY}" font-size="13" font-weight="800">IIT JEE EXAM HALL</text>
    <text x="50" y="136" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="600">• ${escapeXml(examLines[0] || '')}</text>
    ${examLines[1] ? `<text x="60" y="156" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="600">${escapeXml(examLines[1])}</text>` : ''}
    <text x="50" y="190" fill="#CBD5E1" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">• Negative Marking से बचाव (+4/-1)</text>
    <text x="50" y="214" fill="#CBD5E1" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">• High-Speed Concept Recall</text>

    <rect x="338" y="72" width="268" height="184" rx="14" fill="#064E3B" fill-opacity="0.34" stroke="#34D399" stroke-opacity="0.55"/>
    <text x="472" y="102" text-anchor="middle" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="13" font-weight="800">REAL LIFE CHARACTER</text>
    <text x="354" y="136" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="600">• ${escapeXml(lifeLines[0] || '')}</text>
    ${lifeLines[1] ? `<text x="364" y="156" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="600">${escapeXml(lifeLines[1])}</text>` : ''}
    <text x="354" y="190" fill="#D1FAE5" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">• शांत दिमाग और मजबूत फैसले</text>
    <text x="354" y="214" fill="#D1FAE5" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">• माता-पिता व समाज का भरोसा</text>

    <text x="320" y="280" text-anchor="middle" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="700">जो विद्यार्थी जीवन में ईमानदार और व्यवस्थित है, वह Exam Hall में कभी नहीं घबराता</text>
  </svg>`;
  return toDataUrl(svg);
}

// Visual 4 (Page 7): Exam Hall Obsession Scoreboard & Marks Gauge
function buildExamStrategySvg(seed: WhatIfBookSeed): string {
  const { primaryColor, secondaryColor, accentColor } = seed;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310" viewBox="0 0 640 310">
    <defs>
      <linearGradient id="bg7" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0F172A"/>
        <stop offset="100%" stop-color="${secondaryColor}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="310" rx="16" fill="url(#bg7)"/>
    <rect x="18" y="14" width="604" height="282" rx="14" fill="#090D16" fill-opacity="0.82" stroke="${accentColor}" stroke-opacity="0.45"/>
    <text x="36" y="42" fill="${accentColor}" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="800">EXAM HALL OBSESSION BLUEPRINT · SCORE IMPACT</text>
    <text x="36" y="66" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="14.5" font-weight="800">सही Mindset कैसे आपके Mock Score को +20 से +40 Marks बढ़ाता है</text>

    <text x="36" y="102" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="700">1. Silly Mistakes Control (Unit, Sign &amp; Reading Check)</text>
    <rect x="36" y="112" width="568" height="16" rx="8" fill="#1E293B"/>
    <rect x="36" y="112" width="495" height="16" rx="8" fill="#34D399"/>
    <text x="542" y="124" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="800">88% Saved</text>

    <text x="36" y="156" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="700">2. Time Allocation Speed (No Ego Trap on 1 Tough Question)</text>
    <rect x="36" y="166" width="568" height="16" rx="8" fill="#1E293B"/>
    <rect x="36" y="166" width="465" height="16" rx="8" fill="${accentColor}"/>
    <text x="515" y="178" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="800">3-Round Flow</text>

    <text x="36" y="210" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="700">3. High-Pressure Calmness (First 20 Minutes Accuracy)</text>
    <rect x="36" y="220" width="568" height="16" rx="8" fill="#1E293B"/>
    <rect x="36" y="220" width="520" height="16" rx="8" fill="#FBBF24"/>
    <text x="564" y="232" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="800">+24 Marks</text>

    <rect x="36" y="252" width="568" height="32" rx="8" fill="${primaryColor}" fill-opacity="0.32" stroke="${accentColor}" stroke-opacity="0.5"/>
    <text x="320" y="272" text-anchor="middle" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="700">Topper Secret: आसान सवाल पहले चुनें + गलत होने पर कारण लिखें = Rank Surge</text>
  </svg>`;
  return toDataUrl(svg);
}

// Visual 5 (Page 9): 24-Hour Obsession & Daily Study Routine Timeline
function buildDailyRoutineSvg(seed: WhatIfBookSeed): string {
  const { primaryColor, secondaryColor, accentColor } = seed;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310" viewBox="0 0 640 310">
    <defs>
      <linearGradient id="bg9" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${secondaryColor}"/>
        <stop offset="100%" stop-color="#070B14"/>
      </linearGradient>
    </defs>
    <rect width="640" height="310" rx="16" fill="url(#bg9)"/>
    <rect x="16" y="14" width="608" height="282" rx="14" fill="#0B1120" fill-opacity="0.8" stroke="${accentColor}" stroke-opacity="0.45"/>
    <text x="34" y="42" fill="${accentColor}" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="800">24-HOUR RANKER ROUTINE · जीवन और तैयारी का संतुलन</text>
    <text x="34" y="66" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="14" font-weight="800">हर दिन को 4 Focused Blocks में बाँटें — Phone और आलस से आज़ाद</text>

    <rect x="32" y="88" width="134" height="156" rx="12" fill="#1E3A8A" fill-opacity="0.4" stroke="#60A5FA" stroke-opacity="0.6"/>
    <text x="99" y="114" text-anchor="middle" fill="#93C5FD" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="800">सुबह 05:30 - 09:00</text>
    <text x="99" y="138" text-anchor="middle" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="800">Peak Focus</text>
    <text x="99" y="164" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• 10 Min योग/पानी</text>
    <text x="99" y="186" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• सबसे कठिन Topic</text>
    <text x="99" y="208" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• Zero Phone Zone</text>

    <rect x="178" y="88" width="134" height="156" rx="12" fill="${primaryColor}" fill-opacity="0.28" stroke="${accentColor}" stroke-opacity="0.6"/>
    <text x="245" y="114" text-anchor="middle" fill="${accentColor}" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="800">दिन 10:00 - 16:00</text>
    <text x="245" y="138" text-anchor="middle" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="800">Deep Solving</text>
    <text x="245" y="164" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• Class + Active</text>
    <text x="245" y="186" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• PYQs &amp; Timer</text>
    <text x="245" y="208" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• Concept Clarity</text>

    <rect x="324" y="88" width="134" height="156" rx="12" fill="#064E3B" fill-opacity="0.38" stroke="#34D399" stroke-opacity="0.6"/>
    <text x="391" y="114" text-anchor="middle" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="800">शाम 17:00 - 21:00</text>
    <text x="391" y="138" text-anchor="middle" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="800">Recall &amp; Reset</text>
    <text x="391" y="164" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• 30 Min Walk/खेल</text>
    <text x="391" y="186" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• NCERT Revision</text>
    <text x="391" y="208" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• परिवार से संवाद</text>

    <rect x="470" y="88" width="138" height="156" rx="12" fill="#78350F" fill-opacity="0.38" stroke="#FBBF24" stroke-opacity="0.6"/>
    <text x="539" y="114" text-anchor="middle" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="800">रात 21:30 - 05:30</text>
    <text x="539" y="138" text-anchor="middle" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="800">Audit &amp; Sleep</text>
    <text x="539" y="164" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• Mistake Diary</text>
    <text x="539" y="186" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• कल के 3 Targets</text>
    <text x="539" y="208" text-anchor="middle" fill="#E2E8F0" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="600">• 7+ Hours Sleep</text>

    <text x="320" y="274" text-anchor="middle" fill="#FCD34D" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="700">अच्छा स्वास्थ्य + अनुशासित दिनचर्या = बिना Stress के दोगुनी Output</text>
  </svg>`;
  return toDataUrl(svg);
}

// Visual 6 (Page 11): 4 Fatal Traps vs Smart Topper Fixes 2x2 Diagnostic Grid
function buildTrapsGridSvg(seed: WhatIfBookSeed): string {
  const { secondaryColor, accentColor } = seed;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310" viewBox="0 0 640 310">
    <defs>
      <linearGradient id="bg11" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#111827"/>
        <stop offset="100%" stop-color="${secondaryColor}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="310" rx="16" fill="url(#bg11)"/>
    <rect x="16" y="14" width="608" height="282" rx="14" fill="#090D16" fill-opacity="0.82" stroke="${accentColor}" stroke-opacity="0.45"/>
    <text x="34" y="42" fill="#FDA4AF" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="800">4 FATAL TRAPS VS TOPPER FIXES · अपनी कमियाँ पहचानें</text>

    <rect x="34" y="58" width="278" height="104" rx="12" fill="#4C0519" fill-opacity="0.45" stroke="#FB7185" stroke-opacity="0.6"/>
    <text x="48" y="82" fill="#FDA4AF" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="800">TRAP 1: Passive Video Watching</text>
    <text x="48" y="106" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">सिर्फ Lecture देखना, खुद Pen न चलाना</text>
    <text x="48" y="132" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="800">FIX: 1 hr Lecture = 1.5 hr Self-Solving</text>

    <rect x="328" y="58" width="278" height="104" rx="12" fill="#451A03" fill-opacity="0.45" stroke="#FBBF24" stroke-opacity="0.6"/>
    <text x="342" y="82" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="800">TRAP 2: Revision टालना</text>
    <text x="342" y="106" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">नया पढ़ते रहना, पुराना भूलते जाना</text>
    <text x="342" y="132" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="800">FIX: Sunday = 100% Old Revision Day</text>

    <rect x="34" y="176" width="278" height="104" rx="12" fill="#1E1B4B" fill-opacity="0.5" stroke="#818CF8" stroke-opacity="0.6"/>
    <text x="48" y="200" fill="#C7D2FE" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="800">TRAP 3: Phone &amp; Comparison</text>
    <text x="48" y="224" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">दूसरों के Marks व Reels से ध्यान टूटना</text>
    <text x="48" y="250" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="800">FIX: सिर्फ अपने कल के Score से तुलना</text>

    <rect x="328" y="176" width="278" height="104" rx="12" fill="#064E3B" fill-opacity="0.35" stroke="#34D399" stroke-opacity="0.6"/>
    <text x="342" y="200" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="800">TRAP 4: Mock Test से डर</text>
    <text x="342" y="224" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">"Syllabus बाकी है" कहकर Test छोड़ना</text>
    <text x="342" y="250" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="800">FIX: हर Test एक Diagnostic Checkup है</text>
  </svg>`;
  return toDataUrl(svg);
}

// Visual 7 (Page 13): Resilience & Low-Score Rebound Trajectory Graph
function buildRecoveryCurveSvg(seed: WhatIfBookSeed): string {
  const { secondaryColor, accentColor } = seed;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310" viewBox="0 0 640 310">
    <defs>
      <linearGradient id="bg13" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${secondaryColor}"/>
        <stop offset="100%" stop-color="#060A13"/>
      </linearGradient>
    </defs>
    <rect width="640" height="310" rx="16" fill="url(#bg13)"/>
    <rect x="16" y="14" width="608" height="282" rx="14" fill="#090D16" fill-opacity="0.84" stroke="${accentColor}" stroke-opacity="0.45"/>
    <text x="34" y="42" fill="${accentColor}" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="800">COMEBACK CURVE · कम नंबर आने पर हार नहीं, विश्लेषण करें</text>

    <line x1="68" y1="226" x2="588" y2="226" stroke="#475569" stroke-width="2"/>
    <line x1="68" y1="74" x2="68" y2="226" stroke="#475569" stroke-width="2"/>
    <text x="54" y="88" text-anchor="end" fill="#94A3B8" font-family="${SVG_FONT_FAMILY}" font-size="10">Rank</text>
    <text x="588" y="244" text-anchor="end" fill="#94A3B8" font-family="${SVG_FONT_FAMILY}" font-size="10">Time &amp; Patience</text>

    <!-- Quitters Flat/Falling Path -->
    <path d="M76 146 Q160 198 240 198 L490 214" fill="none" stroke="#FB7185" stroke-width="2.5" stroke-dasharray="6 5"/>
    <text x="410" y="205" fill="#FDA4AF" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="700">Quitters: डर से रुक गए</text>

    <!-- Resilient Topper Path -->
    <path d="M76 146 Q155 196 226 184 Q310 164 395 122 T572 82" fill="none" stroke="#34D399" stroke-width="4" stroke-linecap="round"/>
    <circle cx="226" cy="184" r="6" fill="#FBBF24" stroke="#FFFFFF" stroke-width="2"/>
    <text x="226" y="168" text-anchor="middle" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="10.5" font-weight="800">Low Score Turning Point</text>
    <circle cx="572" cy="82" r="7" fill="#34D399" stroke="#FFFFFF" stroke-width="2"/>
    <text x="515" y="75" text-anchor="middle" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="800">IIT Selection Zone</text>

    <rect x="34" y="252" width="572" height="32" rx="8" fill="#1E293B" fill-opacity="0.75"/>
    <text x="320" y="272" text-anchor="middle" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="700">हर गिरावट एक Feedback है: Mistake Diary भरें, 7 दिन बाद वही Topic आपकी ताकत बनेगा</text>
  </svg>`;
  return toDataUrl(svg);
}

// Visual 8 (Page 15): Life Mastery & Exam Obsession Shield
function buildMasteryShieldSvg(seed: WhatIfBookSeed): string {
  const { primaryColor, secondaryColor, accentColor, diagram } = seed;
  const mantra = wrapDiagramText(diagram.lifeTakeaway, 56, 2);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310" viewBox="0 0 640 310">
    <defs>
      <linearGradient id="bg15" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${primaryColor}"/>
        <stop offset="100%" stop-color="${secondaryColor}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="310" rx="16" fill="url(#bg15)"/>
    <rect x="18" y="16" width="604" height="278" rx="14" fill="#070A12" fill-opacity="0.82" stroke="#FBBF24" stroke-opacity="0.55" stroke-width="1.5"/>
    <text x="320" y="48" text-anchor="middle" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="12.5" font-weight="800">EXAM OBSESSION &amp; LIFE OATH · अंतिम संकल्प</text>

    <rect x="40" y="70" width="174" height="106" rx="12" fill="#1E293B" fill-opacity="0.7" stroke="${accentColor}" stroke-opacity="0.5"/>
    <text x="127" y="102" text-anchor="middle" fill="${accentColor}" font-family="${SVG_FONT_FAMILY}" font-size="13" font-weight="800">1. स्पष्ट उद्देश्य</text>
    <text x="127" y="130" text-anchor="middle" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">क्यों पढ़ रहे हैं?</text>
    <text x="127" y="150" text-anchor="middle" fill="#CBD5E1" font-family="${SVG_FONT_FAMILY}" font-size="10.5">परिवार और खुद का गर्व</text>

    <rect x="233" y="70" width="174" height="106" rx="12" fill="#1E293B" fill-opacity="0.7" stroke="#34D399" stroke-opacity="0.5"/>
    <text x="320" y="102" text-anchor="middle" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="13" font-weight="800">2. रोज़ का अभ्यास</text>
    <text x="320" y="130" text-anchor="middle" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">No-Zero-Day नियम</text>
    <text x="320" y="150" text-anchor="middle" fill="#CBD5E1" font-family="${SVG_FONT_FAMILY}" font-size="10.5">कठिन दिन में भी 2 घंटे</text>

    <rect x="426" y="70" width="174" height="106" rx="12" fill="#1E293B" fill-opacity="0.7" stroke="#FBBF24" stroke-opacity="0.5"/>
    <text x="513" y="102" text-anchor="middle" fill="#FDE68A" font-family="${SVG_FONT_FAMILY}" font-size="13" font-weight="800">3. जीवन में उपयोग</text>
    <text x="513" y="130" text-anchor="middle" fill="#F8FAFC" font-family="${SVG_FONT_FAMILY}" font-size="11" font-weight="600">सीखो और Apply करो</text>
    <text x="513" y="150" text-anchor="middle" fill="#CBD5E1" font-family="${SVG_FONT_FAMILY}" font-size="10.5">बेहतर इंसान + Top Rank</text>

    <rect x="40" y="196" width="560" height="74" rx="12" fill="#064E3B" fill-opacity="0.35" stroke="#34D399" stroke-opacity="0.5"/>
    <text x="320" y="220" text-anchor="middle" fill="#6EE7B7" font-family="${SVG_FONT_FAMILY}" font-size="11.5" font-weight="800">आज का संकल्प मंत्र:</text>
    <text x="320" y="242" text-anchor="middle" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="700">${escapeXml(mantra[0] || '')}</text>
    ${mantra[1] ? `<text x="320" y="260" text-anchor="middle" fill="#FFFFFF" font-family="${SVG_FONT_FAMILY}" font-size="12" font-weight="700">${escapeXml(mantra[1])}</text>` : ''}
  </svg>`;
  return toDataUrl(svg);
}

export function buildExpanded15Sections(
  seed: WhatIfBookSeed,
  primaryDiagramUrl: string
): BookStorySection[] {
  const coreTopic = extractCoreTopic(seed.title);
  const track = getSubjectTrack(seed);
  const { diagram } = seed;
  const q1 = seed.practiceQuestions[0];
  const q1Answer = q1 ? q1.options[q1.correctIndex] : diagram.lifeTakeaway;

  const chainSvg = buildChainFlowSvg(seed);
  const mirrorSvg = buildMirrorDualSvg(seed);
  const examSvg = buildExamStrategySvg(seed);
  const routineSvg = buildDailyRoutineSvg(seed);
  const trapsSvg = buildTrapsGridSvg(seed);
  const recoverySvg = buildRecoveryCurveSvg(seed);
  const shieldSvg = buildMasteryShieldSvg(seed);

  // Base 5 bespoke sections with visual diagrams on Pages 1, 3, 5
  const baseSections: BookStorySection[] = seed.sections.map((sec, idx) => {
    if (idx === 0) {
      return {
        ...sec,
        illustrationUrl: primaryDiagramUrl,
        illustrationCaption: seed.illustrationCaption,
      };
    }
    if (idx === 2) {
      return {
        ...sec,
        illustrationUrl: chainSvg,
        illustrationCaption: `चित्र ${seed.id.replace('book-', '')}.2 — ${coreTopic} का Chain Reaction और 90-Day Compounding असर।`,
      };
    }
    if (idx === 4) {
      return {
        ...sec,
        illustrationUrl: mirrorSvg,
        illustrationCaption: `चित्र ${seed.id.replace('book-', '')}.3 — Exam Hall और Real Life दोनों में एक ही नियम कैसे जीत दिलाता है।`,
      };
    }
    return { ...sec };
  });

  // If seed already had 15+ sections (e.g., future seeds), preserve and enrich them; otherwise append Pages 6..15
  if (baseSections.length >= 15) {
    return baseSections;
  }

  const startPage = baseSections.length + 1;
  const idPrefix = seed.id.replace(/[^a-z0-9]/gi, '');

  const deepPages: BookStorySection[] = [
    {
      id: `${idPrefix}-s6`,
      pageNumber: startPage,
      heading: 'Topic 6: वैज्ञानिक और मनोवैज्ञानिक गहराई — हमारा दिमाग यहाँ क्यों भटकता है?',
      paragraphs: [
        `हमने देखा कि "${coreTopic}" कितना असरदार नियम है, फिर भी 90% विद्यार्थी जानते हुए भी इसे अपने रोज़ाना के जीवन और पढ़ाई में लागू नहीं कर पाते। ऐसा क्यों होता है? क्योंकि हमारा Brain हमेशा Immediate Comfort ("${diagram.leftTitle}") चुनता है, जबकि असली सफलता हमेशा Delayed Discipline ("${diagram.rightTitle}") मांगती है।`,
        `जब आप "${diagram.leftPoints[0]}" वाली आदत में रहते हैं, तो दिमाग को कुछ मिनट के लिए आराम या Dopamine ज़रूर मिलता है, लेकिन अंदर ही अंदर आपका Self-Confidence कमजोर होने लगता है। दूसरी तरफ, जब आप "${diagram.bridgeText}" अपनाकर "${diagram.rightPoints[0]}" शुरू करते हैं, तो पहले 3 दिन दिमाग विरोध करता है, और 7वें दिन से यही आपका Natural System बन जाता है।`,
        `${track.domainLabel} के नज़रिए से समझें: कोई भी बदलाव केवल एक दिन जोश में वीडियो देखने से नहीं आता। जब आप बार-बार एक ही सही Choice चुनते हैं — जैसे ${q1Answer} — तो आपके दिमाग के Neural Pathways मजबूत होकर आपको भीतर से शांत और निडर बना देते हैं।`,
      ],
    },
    {
      id: `${idPrefix}-s7`,
      pageNumber: startPage + 1,
      heading: 'Topic 7: Exam Hall Obsession Blueprint — JEE में +20 से +40 Marks कैसे बढ़ाएं?',
      paragraphs: [
        `अब बात करते हैं कि "${coreTopic}" का असली उपयोग IIT JEE Main और Advanced के 3 घंटे में कैसे किया जाए। Exam Hall में जीत केवल उसे नहीं मिलती जिसने 10 किताबें खरीदी हैं — जीत उसे मिलती है जिसका दिमाग आखिरी 60 मिनट में भी ठंडा और Laser-Focused रहता है।`,
        `${track.examHook} जब भी सामने कोई घुमावदार सवाल आए, घबराकर Guess मत कीजिए; पहले 15 सेकंड में Concept का Core पहचानिए, "${diagram.rightPoints[1]}" लागू कीजिए और तभी Pen से Calculation आगे बढ़ाइए। याद रखिए: एक गलत तुक्का (-1) आपकी हज़ारों रैंक नीचे गिरा सकता है।`,
        `Exam Dedication का मतलब सिर्फ 14 घंटे कुर्सी पर बैठना नहीं, बल्कि पढ़ाई के प्रति एक पवित्र Obsession होना है: "आज जो Topic मैं उठाऊँगा, उसे इतना साफ समझूँगा कि Exam Hall में कैसा भी Twist आ जाए, मेरा Concept नहीं हिलेगा।" इसी जिद से साधारण विद्यार्थी Top 1000 AIR तक पहुंचते हैं।`,
      ],
      illustrationUrl: examSvg,
      illustrationCaption: `चित्र ${seed.id.replace('book-', '')}.4 — Exam Hall Scoreboard: सही Strategy से Silly Mistakes और Panic कैसे खत्म होता है।`,
    },
    {
      id: `${idPrefix}-s8`,
      pageNumber: startPage + 2,
      heading: 'Topic 8: जीवन में महत्व (Real-Life Value) — परीक्षा से बड़ा आपका चरित्र है',
      paragraphs: [
        `एक क्षण रुककर अपने आप से पूछिए: IIT में जाने या किसी बड़े एग्जाम को Crack करने का असली उद्देश्य क्या है? सिर्फ एक Degree या Package नहीं — बल्कि एक ऐसा मजबूत, जिम्मेदार और शांत इंसान बनना जो अपने माता-पिता के चेहरे पर सच्ची मुस्कान ला सके और समाज में सकारात्मक बदलाव कर सके।`,
        `"${diagram.lifeTakeaway}" — यह केवल एक लाइन नहीं है, बल्कि जीवन जीने का तरीका है। अगर आप विद्यार्थी जीवन में ईमानदारी, समय की कद्र, बड़ों का सम्मान और अपने शब्दों पर टिके रहने की आदत डाल लेते हैं, तो दुनिया की कोई भी परिस्थिति आपको कभी हरा नहीं सकती।`,
        `अपने जीवन को बेहतर बनाने के लिए हर संभव प्रयास करने का अर्थ है: रोज़ शाम खुद से पूछना कि क्या आज मैंने अपने स्वास्थ्य, अपने व्यवहार, अपनी पढ़ाई और अपने परिवार के साथ संबंधों को कल से 1% बेहतर बनाया? यही छोटी-छोटी जीत मिलकर एक महान जीवन बनाती है।`,
      ],
    },
    {
      id: `${idPrefix}-s9`,
      pageNumber: startPage + 3,
      heading: 'Topic 9: 24-Hour Routine Integration — सुबह से रात तक का Action System',
      paragraphs: [
        `महान विचार तब तक काम नहीं आते जब तक वे आपके 24 घंटे के Time Table में न उतर जाएं। नीचे दिए गए चार Focus Blocks को अपनाकर आप "${coreTopic}" को हर दिन की जीवनशैली बना सकते हैं:`,
        `1. सुबह का Peak Block (Phone से दूर): उठने के पहले 90 मिनट में Social Media या Messages न खोलें। एक गिलास पानी पीकर 10 मिनट गहरी सांस लें और दिन का सबसे कठिन Concept या Numerical Block पूरा करें। 2. दोपहर का Solving Block: स्कूल/कोचिंग के बाद खुद Timer लगाकर अनसुलझे सवाल हल करें — क्योंकि बिना Pen चलाए सिर्फ देखने से Rank नहीं आती।`,
        `3. शाम का Reset & Family Block: 25-30 मिनट टहलना या हल्की Exercise दिमाग में Oxygen और New Memory Consolidation बढ़ाता है। परिवार के साथ 15 मिनट मुस्कुराकर बात करें। 4. रात का Mistake Audit Block: सोने से पहले 10 मिनट लिखें कि आज कहाँ गलती हुई और कल सुबह सबसे पहले क्या पढ़ना है।`,
      ],
      illustrationUrl: routineSvg,
      illustrationCaption: `चित्र ${seed.id.replace('book-', '')}.5 — 24-Hour Ranker Routine: बिना Burnout के हर दिन High Productivity पाने का संतुलित ढाँचा।`,
    },
    {
      id: `${idPrefix}-s10`,
      pageNumber: startPage + 4,
      heading: 'Topic 10: Topper Mindset बनाम Average Trap — असली फर्क कहाँ पैदा होता है?',
      paragraphs: [
        `दो विद्यार्थी एक ही कोचिंग, एक ही Teacher और एक ही Notes से पढ़ते हैं — फिर भी एक Top Rank लाता है और दूसरा बीच रास्ते में थक जाता है। दोनों के बीच 90% अंतर किताबों का नहीं, बल्कि कठिनाई आने पर उनकी सोच का होता है।`,
        `Average Trap वाला विद्यार्थी "${diagram.leftPoints[1]}" में फंस जाता है — जैसे ही कोई Chapter कठिन लगता है या Mock Test में नंबर कम आते हैं, वह किताब बदल लेता है, Strategy ढूंढने के नाम पर YouTube Videos देखता रहता है या खुद को कमज़ोर मान लेता है।`,
        `दूसरी तरफ, Obsessed Topper अपनी किताब और टीचर पर 100% भरोसा रखता है। वह कहता है: "अगर यह सवाल मुझसे अभी नहीं बना, तो यही सवाल मुझे आज कुछ नया सिखाने आया है।" वह उसी कमज़ोरी पर 3 दिन काम करके उसे अपनी सबसे मजबूत ढाल बना लेता है।`,
      ],
    },
    {
      id: `${idPrefix}-s11`,
      pageNumber: startPage + 5,
      heading: 'Topic 11: 4 Fatal Traps जो सपने तोड़ती हैं — और उनसे बचने के पक्के उपाय',
      paragraphs: [
        `तैयारी और जीवन के सफर में ज़्यादातर विद्यार्थी मेहनत की कमी से नहीं, बल्कि इन 4 अनदेखी गलतियों (Fatal Traps) की वजह से पीछे रह जाते हैं:`,
        `Trap 1 (सिर्फ Comfort Zone में पढ़ना): जो Chapter पहले से आता है उसी को बार-बार पढ़ना आसान लगता है, लेकिन Rank हमेशा Weak Chapters को सुधारने से बढ़ती है। Trap 2 (Notes इकट्ठा करना): 50 PDF डाउनलोड करने से अच्छा है एक ही नोटबुक को 5 बार Revise करना।`,
        `Trap 3 (तुलना और ईर्ष्या): दोस्तों के Marks देखकर घबराने से आपकी Focus Energy नष्ट होती है — आपकी प्रतियोगिता केवल अपने कल के Score से है। Trap 4 (Exam से भागना): "मेरा Syllabus पूरा नहीं है" कहकर Mock Test छोड़ना सबसे बड़ा नुकसान है; हर Test एक Doctor का Checkup है जो आपको समय रहते गलती बताता है।`,
      ],
      illustrationUrl: trapsSvg,
      illustrationCaption: `चित्र ${seed.id.replace('book-', '')}.6 — 4 Fatal Study & Life Traps बनाम Topper Fixes का 2×2 Diagnostic Matrix।`,
    },
    {
      id: `${idPrefix}-s12`,
      pageNumber: startPage + 6,
      heading: 'Topic 12: 7-Day Dedication Challenge — आज से शुरू होने वाला ठोस अभ्यास',
      paragraphs: [
        `सिर्फ पढ़कर छोड़ देने से कोई किताब जीवन नहीं बदलती। अगले 7 दिनों का यह Challenge आज ही शुरू करें और अपनी डायरी में हर शाम Tick लगाएं:`,
        `Day 1–2 (सफाई और Focus): अपनी Study Table से सारा फालतू कचरा और Phone दूर रखें; "${track.subjectAction}" इसे पूरा किए बिना न सोएं। Day 3–4 (गहराई और Accuracy): हर Solved Question के बगल में लिखें कि यहाँ कौन-सा Concept लगा और कौन-सा Silly Trap छिपा था।`,
        `Day 5–6 (Real-Life Apply): घर पर माता-पिता की बिना कहे मदद करें, गुस्से या झुंझलाहट पर 3-Second Pause लगाएं और समय से सोएं। Day 7 (रविवार महा-रिवीज़न): पूरे हफ्ते की Mistake Diary को दोहराएं और एक Timed Mini-Test देकर खुद की प्रगति नापें।`,
      ],
    },
    {
      id: `${idPrefix}-s13`,
      pageNumber: startPage + 7,
      heading: 'Topic 13: कम नंबर, थकान और Self-Doubt आने पर खुद को कैसे संभालें?',
      paragraphs: [
        `हर सीरियस JEE Aspirant के जीवन में ऐसे दिन ज़रूर आते हैं जब Mock Test में स्कोर अचानक गिर जाता है, कुछ भी याद नहीं रहता और मन कहता है — "शायद मुझसे नहीं होगा।" याद रखिए, यह कमज़ोरी की निशानी नहीं है; यह हर बड़े पहाड़ की चढ़ाई का स्वाभाविक हिस्सा है।`,
        `ऐसे Low Days पर भावुक होकर बड़ा फैसला कभी न लें। इसके बजाय तीन आसान काम करें: (1) सबसे पहले 20 मिनट तेज़ चलें या गहरी नींद लें ताकि दिमाग का Cortisol (Stress Hormone) शांत हो। (2) अपनी पिछली 3 जीती हुई लड़ाइयों को याद करें — जब आपने कोई कठिन Topic पहली बार समझ लिया था।`,
        `(3) अपने Test की 5 सबसे आसान छूटी हुई गलतियों को अलग कागज़ पर लिखें और सिर्फ उन 5 पर काम करें। जैसे ही आप अगले 48 घंटों में उन गलतियों को सुधारते हैं, आपका ग्राफ फिर ऊपर उठने लगता है। यही True Anti-Fragile Resilience है।`,
      ],
      illustrationUrl: recoverySvg,
      illustrationCaption: `चित्र ${seed.id.replace('book-', '')}.7 — Low Mock Score के बाद हार मानने वाले बनाम Mistake Audit से ऊपर उठने वाले विद्यार्थी का ग्राफ।`,
    },
    {
      id: `${idPrefix}-s14`,
      pageNumber: startPage + 8,
      heading: 'Topic 14: जीवन को हर क्षेत्र में बेहतर बनाने की 5 Golden Habits',
      paragraphs: [
        `"${coreTopic}" से सीखी गई समझ को अब पढ़ाई के बाहर अपने पूरे व्यक्तित्व को निखारने में लगाइए। ये 5 आदतें आपको किसी भी शहर, किसी भी कॉलेज और किसी भी करियर में अलग पहचान दिलाएंगी:`,
        `1. Health First (शरीर मंदिर है): 7 घंटे की नींद, साफ पानी और 20 मिनट की Physical Activity आपके दिमाग की Memory Retention को 40% तक बढ़ा देती है। 2. कम बोलें, साफ सोचें: गपशप और बिना वजह की बहसों में अपनी Mental Energy बर्बाद करना तुरंत बंद करें।`,
        `3. Gratitude & Humility: अपने माता-पिता और शिक्षकों के संघर्ष को रोज़ याद रखें — जब उद्देश्य बड़ा और पवित्र होता है, तो मेहनत बोझ नहीं रहती। 4. Financial & Time Discipline: हर एक रुपये और हर एक मिनट का हिसाब रखें। 5. सीखने की भूख: जीवन भर "Student Mindset" बनाए रखें; जो सीखना बंद नहीं करता, वह कभी बूढ़ा या असफल नहीं होता।`,
      ],
    },
    {
      id: `${idPrefix}-s15`,
      pageNumber: startPage + 9,
      heading: 'Topic 15: अंतिम संकल्प और Exam Obsession Pledge — अब पीछे मुड़कर नहीं देखना',
      paragraphs: [
        `अगर आपने इस किताब के सभी 15 Pages ध्यान से पढ़े हैं, तो अब आपके पास केवल जानकारी नहीं — एक स्पष्ट Roadmap और जगा हुआ संकल्प है। "${diagram.headline}" इस सत्य को आज से अपने स्टडी रूम की दीवार या नोटबुक के पहले पन्ने पर लिख लीजिए।`,
        `खुद से ये 3 ईमानदार सवाल रोज़ रात पूछें: (क) क्या आज मैंने अपने एग्जाम लक्ष्य के प्रति सच्चा Obsession और ईमानदारी दिखाई? (ख) क्या मैंने आज कम से कम एक पुरानी गलती को जड़ से सुधारा? (ग) क्या मैंने आज अपने व्यवहार, स्वास्थ्य या अनुशासन से अपना जीवन थोड़ा और बेहतर बनाया?`,
        `अंतिम प्रतिज्ञा: "मैं बहाने नहीं, समाधान खोजूँगा। मैं कमज़ोर दिनों में भी 2 घंटे ईमानदारी से टिकूँगा। मैं हर नियम को केवल रटूँगा नहीं, बल्कि उसे समझकर Exam Hall में Rank और Real Life में एक शानदार चरित्र बनाऊँगा।" आपका सुनहरा भविष्य आज के इसी एक पक्के कदम का इंतज़ार कर रहा है — उठिए और कर दिखाइए!`,
      ],
      illustrationUrl: shieldSvg,
      illustrationCaption: `चित्र ${seed.id.replace('book-', '')}.8 — Exam Obsession और Life Mastery के 3 स्तंभ एवं आज का अंतिम संकल्प मंत्र।`,
    },
  ];

  return [...baseSections, ...deepPages];
}
