export type LifePostCategory = 'physics' | 'chemistry' | 'maths' | 'mindset';

export interface LifePostSeed {
  id: string;
  number: number;
  category: LifePostCategory;
  categoryLabel: string;
  jeeTopic: string;
  title: string;
  tagline: string;
  storyParagraphs: [string, string, string];
  problemTitle: string;
  problemPoints: [string, string];
  solutionTitle: string;
  solutionPoints: [string, string];
  bridgeText: string;
  lifeRule: string;
  actionSteps: [string, string, string];
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export interface IitJeeLifePost extends LifePostSeed {
  coverImageUrl: string;
  diagramImageUrl: string;
}

const FONT_STACK =
  'Noto Sans Devanagari, Kohinoor Devanagari, Nirmala UI, Mangal, system-ui, sans-serif';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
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

function buildCategoryArtwork(
  category: LifePostCategory,
  accentColor: string,
  number: number
): string {
  if (category === 'physics') {
    return `
      <g opacity="0.92">
        <circle cx="496" cy="122" r="56" fill="${accentColor}" fill-opacity="0.12"/>
        <ellipse cx="496" cy="122" rx="54" ry="20" transform="rotate(-28 496 122)" fill="none" stroke="${accentColor}" stroke-width="2.2" stroke-opacity="0.8"/>
        <ellipse cx="496" cy="122" rx="54" ry="20" transform="rotate(32 496 122)" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-opacity="0.5"/>
        <circle cx="496" cy="122" r="9" fill="${accentColor}"/>
        <path d="M442 150 L544 92" stroke="#FDE68A" stroke-width="2.2" stroke-dasharray="5 4" stroke-opacity="0.65"/>
        <circle cx="544" cy="92" r="4.5" fill="#FDE68A"/>
      </g>
    `;
  }
  if (category === 'chemistry') {
    return `
      <g opacity="0.92">
        <circle cx="496" cy="122" r="54" fill="${accentColor}" fill-opacity="0.12"/>
        <polygon points="496,76 534,98 534,142 496,164 458,142 458,98" fill="none" stroke="${accentColor}" stroke-width="2.5" stroke-opacity="0.85"/>
        <polygon points="496,90 522,105 522,135 496,150 470,135 470,105" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-opacity="0.45" stroke-dasharray="6 4"/>
        <circle cx="496" cy="76" r="5" fill="#FDE68A"/>
        <circle cx="534" cy="98" r="5" fill="${accentColor}"/>
        <circle cx="458" cy="142" r="5" fill="#FFFFFF"/>
      </g>
    `;
  }
  if (category === 'maths') {
    return `
      <g opacity="0.92">
        <rect x="438" y="68" width="114" height="104" rx="14" fill="#000000" fill-opacity="0.28" stroke="${accentColor}" stroke-opacity="0.45"/>
        <line x1="452" y1="154" x2="538" y2="154" stroke="#94A3B8" stroke-width="1.6"/>
        <line x1="460" y1="80" x2="460" y2="162" stroke="#94A3B8" stroke-width="1.6"/>
        <path d="M462 148 Q490 144 506 116 T536 84" fill="none" stroke="${accentColor}" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="506" cy="116" r="5" fill="#FDE68A"/>
        <circle cx="536" cy="84" r="5" fill="#FFFFFF"/>
      </g>
    `;
  }
  const waveShift = (number % 3) * 6;
  return `
    <g opacity="0.92">
      <circle cx="496" cy="114" r="48" fill="#FBBF24" fill-opacity="0.16"/>
      <circle cx="496" cy="100" r="19" fill="${accentColor}" fill-opacity="0.88"/>
      <polygon points="436,162 ${476 + waveShift},104 506,138 524,114 554,162" fill="#FFFFFF" fill-opacity="0.18" stroke="${accentColor}" stroke-width="2" stroke-linejoin="round"/>
      <line x1="496" y1="62" x2="496" y2="74" stroke="#FDE68A" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="528" y1="74" x2="519" y2="83" stroke="#FDE68A" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="464" y1="74" x2="473" y2="83" stroke="#FDE68A" stroke-width="2.4" stroke-linecap="round"/>
    </g>
  `;
}

export function buildPostCoverSvg(post: LifePostSeed): string {
  const titleLines = wrapText(post.title, 26, 3);
  const art = buildCategoryArtwork(
    post.category,
    post.accentColor,
    post.number
  );

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${post.primaryColor}"/>
        <stop offset="58%" stop-color="${post.secondaryColor}"/>
        <stop offset="100%" stop-color="#060913"/>
      </linearGradient>
      <radialGradient id="glow" cx="78%" cy="35%" r="54%">
        <stop offset="0%" stop-color="${post.accentColor}" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="${post.accentColor}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="640" height="360" fill="url(#bg)"/>
    <rect width="640" height="360" fill="url(#glow)"/>
    <g transform="translate(18, 44) scale(1.02)">
      ${art}
    </g>
    <circle cx="96" cy="306" r="16" fill="${post.accentColor}" fill-opacity="0.16"/>
    <circle cx="150" cy="306" r="8" fill="#FDE68A" fill-opacity="0.22"/>
    <text x="44" y="102" fill="#FFFFFF" font-family="${FONT_STACK}" font-size="26" font-weight="800">${escapeXml(titleLines[0] || '')}</text>
    ${titleLines[1] ? `<text x="44" y="142" fill="#FFFFFF" font-family="${FONT_STACK}" font-size="26" font-weight="800">${escapeXml(titleLines[1])}</text>` : ''}
    ${titleLines[2] ? `<text x="44" y="182" fill="#FDE68A" font-family="${FONT_STACK}" font-size="25" font-weight="800">${escapeXml(titleLines[2])}</text>` : ''}
    <line x1="44" y1="216" x2="210" y2="216" stroke="${post.accentColor}" stroke-width="4" stroke-linecap="round" stroke-opacity="0.85"/>
    <text x="44" y="256" fill="#FDE68A" font-family="${FONT_STACK}" font-size="18.5" font-weight="700">${escapeXml(post.jeeTopic)}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function buildPostConceptSvg(post: LifePostSeed): string {
  const headerTitle = wrapText(post.title, 60, 1)[0] || post.title;
  const probTitle = wrapText(post.problemTitle, 28, 1)[0] || post.problemTitle;
  const solTitle = wrapText(post.solutionTitle, 28, 1)[0] || post.solutionTitle;
  const bridgeLabel = wrapText(post.bridgeText, 16, 1)[0] || post.bridgeText;
  const p1 = wrapText(post.problemPoints[0], 28, 2);
  const p2 = wrapText(post.problemPoints[1], 28, 2);
  const s1 = wrapText(post.solutionPoints[0], 28, 2);
  const s2 = wrapText(post.solutionPoints[1], 28, 2);
  const ruleLines = wrapText(`गोल्डन नियम: ${post.lifeRule}`, 68, 2);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="320" viewBox="0 0 640 320">
    <defs>
      <linearGradient id="dbg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${post.secondaryColor}"/>
        <stop offset="100%" stop-color="#070B14"/>
      </linearGradient>
    </defs>
    <rect width="640" height="320" rx="18" fill="url(#dbg)"/>
    <rect x="16" y="14" width="608" height="292" rx="14" fill="#0B1120" fill-opacity="0.78" stroke="${post.accentColor}" stroke-opacity="0.45" stroke-width="1.5"/>
    <rect x="32" y="26" width="276" height="24" rx="10" fill="${post.primaryColor}" fill-opacity="0.35" stroke="${post.accentColor}" stroke-opacity="0.6"/>
    <text x="170" y="42" text-anchor="middle" fill="${post.accentColor}" font-family="${FONT_STACK}" font-size="11.5" font-weight="800">${escapeXml(post.jeeTopic)}</text>
    <text x="32" y="72" fill="#FFFFFF" font-family="${FONT_STACK}" font-size="14" font-weight="800">${escapeXml(headerTitle)}</text>

    <rect x="32" y="88" width="248" height="138" rx="12" fill="#4C0519" fill-opacity="0.34" stroke="#FB7185" stroke-opacity="0.5"/>
    <text x="46" y="112" fill="#FDA4AF" font-family="${FONT_STACK}" font-size="12.5" font-weight="800">${escapeXml(probTitle)}</text>
    <text x="46" y="138" fill="#F1F5F9" font-family="${FONT_STACK}" font-size="11.5" font-weight="600">• ${escapeXml(p1[0] || '')}</text>
    ${p1[1] ? `<text x="56" y="154" fill="#E2E8F0" font-family="${FONT_STACK}" font-size="11.5" font-weight="600">${escapeXml(p1[1])}</text>` : ''}
    <text x="46" y="180" fill="#CBD5E1" font-family="${FONT_STACK}" font-size="11.5" font-weight="600">• ${escapeXml(p2[0] || '')}</text>
    ${p2[1] ? `<text x="56" y="196" fill="#CBD5E1" font-family="${FONT_STACK}" font-size="11.5" font-weight="600">${escapeXml(p2[1])}</text>` : ''}

    <path d="M292 156 L344 156" stroke="${post.accentColor}" stroke-width="3.5" stroke-linecap="round"/>
    <polygon points="342,149 356,156 342,163" fill="${post.accentColor}"/>
    <text x="322" y="142" text-anchor="middle" fill="#FDE68A" font-family="${FONT_STACK}" font-size="10.5" font-weight="800">${escapeXml(bridgeLabel)}</text>

    <rect x="362" y="88" width="246" height="138" rx="12" fill="#064E3B" fill-opacity="0.34" stroke="#34D399" stroke-opacity="0.55"/>
    <text x="376" y="112" fill="#6EE7B7" font-family="${FONT_STACK}" font-size="12.5" font-weight="800">${escapeXml(solTitle)}</text>
    <text x="376" y="138" fill="#F8FAFC" font-family="${FONT_STACK}" font-size="11.5" font-weight="600">• ${escapeXml(s1[0] || '')}</text>
    ${s1[1] ? `<text x="386" y="154" fill="#F8FAFC" font-family="${FONT_STACK}" font-size="11.5" font-weight="600">${escapeXml(s1[1])}</text>` : ''}
    <text x="376" y="180" fill="#D1FAE5" font-family="${FONT_STACK}" font-size="11.5" font-weight="600">• ${escapeXml(s2[0] || '')}</text>
    ${s2[1] ? `<text x="386" y="196" fill="#D1FAE5" font-family="${FONT_STACK}" font-size="11.5" font-weight="600">${escapeXml(s2[1])}</text>` : ''}

    <rect x="32" y="238" width="576" height="52" rx="10" fill="#1E293B" fill-opacity="0.78" stroke="#FFFFFF" stroke-opacity="0.14"/>
    <text x="46" y="259" fill="#FDE68A" font-family="${FONT_STACK}" font-size="11.5" font-weight="700">${escapeXml(ruleLines[0] || '')}</text>
    ${ruleLines[1] ? `<text x="46" y="277" fill="#FDE68A" font-family="${FONT_STACK}" font-size="11.5" font-weight="700">${escapeXml(ruleLines[1])}</text>` : ''}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
