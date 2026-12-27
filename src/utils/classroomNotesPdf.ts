import {
  BookPracticeQuestion,
  BookStorySection,
  MentorTrack,
} from '../types';

const PAGE_W = 794;
const PAGE_H = 1123;

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 8
): number {
  const words = text.trim().split(/\s+/);
  let line = '';
  let currY = y;
  let count = 0;

  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      currY += lineHeight;
      count++;
      if (count >= maxLines) return currY;
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line && count < maxLines) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
  lineWidth = 2
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function buildMultiPageImagePdf(canvases: HTMLCanvasElement[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;
  const offsets: number[] = [0];

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    offset += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    offset += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageCount = canvases.length;
  const pageObjIds: number[] = [];

  for (let i = 0; i < pageCount; i++) {
    pageObjIds.push(3 + i * 3);
  }

  // 1: Catalog
  offsets[1] = offset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets[2] = offset;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj\n`
  );

  // Per page: Page (3+i*3), Content (4+i*3), Image XObject (5+i*3)
  for (let i = 0; i < pageCount; i++) {
    const canvas = canvases[i];
    const pageObjId = 3 + i * 3;
    const contentObjId = 4 + i * 3;
    const imgObjId = 5 + i * 3;

    const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const jpegBytes = dataUrlToUint8Array(jpegDataUrl);

    offsets[pageObjId] = offset;
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    const contentStream = `q\n595 0 0 842 0 0 cm\n/Im0 Do\nQ\n`;
    offsets[contentObjId] = offset;
    pushStr(
      `${contentObjId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
    );

    offsets[imgObjId] = offset;
    pushStr(
      `${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');
  }

  const totalObjs = 2 + pageCount * 3;
  const xrefOffset = offset;
  pushStr(`xref\n0 ${totalObjs + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id <= totalObjs; id++) {
    pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  const merged = new Uint8Array(offset);
  let pos = 0;
  for (const chunk of chunks) {
    merged.set(chunk, pos);
    pos += chunk.length;
  }
  return merged;
}

// ============================================================================
// Mentor Motivational PDF Generator
// ============================================================================

export type MentorPdfVariant = 'blueprint' | 'mistakes' | 'exam-day';

export function generateMentorMotivationalPdf(
  track: MentorTrack,
  variant: MentorPdfVariant = 'blueprint'
): Uint8Array {
  const trackLabel =
    track === '11th'
      ? 'CLASS 11TH FOUNDATION'
      : track === '12th'
        ? 'CLASS 12TH BOARDS + JEE'
        : 'DROPPER RANK BOOSTER';

  const accent =
    track === '11th' ? '#1D4ED8' : track === '12th' ? '#047857' : '#B45309';

  const canvases: HTMLCanvasElement[] = [];

  if (variant === 'mistakes') {
    const c1 = document.createElement('canvas');
    c1.width = PAGE_W;
    c1.height = PAGE_H;
    const ctx1 = c1.getContext('2d')!;
    ctx1.fillStyle = '#FFFFFF';
    ctx1.fillRect(0, 0, PAGE_W, PAGE_H);

    drawRoundedRect(ctx1, 0, 0, PAGE_W, 134, 0, '#9A3412');
    ctx1.fillStyle = '#FDE68A';
    ctx1.font = 'bold 14px sans-serif';
    ctx1.fillText(`GURUKUL BHARTEA · ${trackLabel}`, 44, 46);
    ctx1.fillStyle = '#FFFFFF';
    ctx1.font = 'bold 26px sans-serif';
    ctx1.fillText('ZERO-MISTAKE PREPARATION CHECKLIST', 44, 88);
    ctx1.fillStyle = '#FED7AA';
    ctx1.font = '14px sans-serif';
    ctx1.fillText('Fix these 4 traps before your next mock test', 44, 116);

    const items = [
      {
        title: '1. Sign & Unit Slip In Physics Numericals',
        body: 'Always underline target units (cm vs m, eV vs J, g vs kg) before picking your final numerical answer.',
        bg: '#FFF7ED',
        border: '#FB923C',
        head: '#9A3412',
      },
      {
        title: '2. Ignoring NCERT Exceptions In Chemistry',
        body: 'Inorganic & Organic JEE Main questions frequently test exact NCERT lines, reagent conditions, and colour tables.',
        bg: '#ECFDF5',
        border: '#34D399',
        head: '#065F46',
      },
      {
        title: '3. Guessing Blindly Under Time Pressure',
        body: 'Two reckless -1 guesses wipe out a hard-earned +4 correct answer. Eliminate at least 2 options first.',
        bg: '#FFF1F2',
        border: '#FB7185',
        head: '#9F1239',
      },
      {
        title: '4. Leaving Weak Chapters Unreviewed',
        body: 'Spend 45 minutes after every test tagging errors as Concept Gap, Formula Slip, or Calculation Hurry.',
        bg: '#EFF6FF',
        border: '#60A5FA',
        head: '#1E3A8A',
      },
    ];

    let y = 168;
    items.forEach((p) => {
      drawRoundedRect(ctx1, 44, y, PAGE_W - 88, 204, 18, p.bg, p.border, 2);
      ctx1.fillStyle = p.head;
      ctx1.font = 'bold 19px sans-serif';
      ctx1.fillText(p.title, 68, y + 44);
      ctx1.fillStyle = '#0F172A';
      ctx1.font = '16px sans-serif';
      drawWrappedText(ctx1, p.body, 68, y + 84, PAGE_W - 136, 26, 4);
      y += 226;
    });

    ctx1.fillStyle = '#64748B';
    ctx1.font = 'bold 13px sans-serif';
    ctx1.fillText(`Bhartea Mistake Checklist PDF · ${track} Track · Page 1`, 44, PAGE_H - 30);
    canvases.push(c1);
    return buildMultiPageImagePdf(canvases);
  }

  if (variant === 'exam-day') {
    const c1 = document.createElement('canvas');
    c1.width = PAGE_W;
    c1.height = PAGE_H;
    const ctx1 = c1.getContext('2d')!;
    ctx1.fillStyle = '#FFFFFF';
    ctx1.fillRect(0, 0, PAGE_W, PAGE_H);

    drawRoundedRect(ctx1, 0, 0, PAGE_W, 134, 0, '#0F172A');
    ctx1.fillStyle = '#FBBF24';
    ctx1.font = 'bold 14px sans-serif';
    ctx1.fillText(`GURUKUL BHARTEA · ${trackLabel}`, 44, 46);
    ctx1.fillStyle = '#FFFFFF';
    ctx1.font = 'bold 26px sans-serif';
    ctx1.fillText('3-ROUND EXAM PAPER ATTEMPT STRATEGY', 44, 88);
    ctx1.fillStyle = '#CBD5E1';
    ctx1.font = '14px sans-serif';
    ctx1.fillText('Maximize score and stay calm across all 180 minutes', 44, 116);

    const rounds = [
      {
        title: 'Round 1 (First 50 Mins) · Sure-Shot Marks Sweep',
        body: 'Attempt direct Chemistry NCERT & straightforward Physics/Maths questions first. Build confidence and lock early +4s.',
        bg: '#ECFDF5',
        border: '#10B981',
        head: '#065F46',
      },
      {
        title: 'Round 2 (Next 80 Mins) · Medium Numericals & Derivations',
        body: 'Tackle multi-step calculation problems cleanly on rough sheets. Never spend more than 3 minutes stuck on one question.',
        bg: '#EFF6FF',
        border: '#3B82F6',
        head: '#1E40AF',
      },
      {
        title: 'Round 3 (Final 50 Mins) · Marked Review & Verification',
        body: 'Revisit flagged tricky problems, double-check numerical integer rounding, and avoid panic guessing in final 5 minutes.',
        bg: '#FFFBEB',
        border: '#F59E0B',
        head: '#92400E',
      },
    ];

    let y = 172;
    rounds.forEach((r) => {
      drawRoundedRect(ctx1, 44, y, PAGE_W - 88, 236, 18, r.bg, r.border, 2);
      ctx1.fillStyle = r.head;
      ctx1.font = 'bold 20px sans-serif';
      ctx1.fillText(r.title, 68, y + 48);
      ctx1.fillStyle = '#0F172A';
      ctx1.font = '17px sans-serif';
      drawWrappedText(ctx1, r.body, 68, y + 92, PAGE_W - 136, 28, 4);
      y += 264;
    });

    ctx1.fillStyle = '#64748B';
    ctx1.font = 'bold 13px sans-serif';
    ctx1.fillText(`Bhartea Exam Strategy PDF · ${track} Track · Page 1`, 44, PAGE_H - 30);
    canvases.push(c1);
    return buildMultiPageImagePdf(canvases);
  }

  const c1 = document.createElement('canvas');
  c1.width = PAGE_W;
  c1.height = PAGE_H;
  const ctx1 = c1.getContext('2d')!;
  ctx1.fillStyle = '#FFFFFF';
  ctx1.fillRect(0, 0, PAGE_W, PAGE_H);

  drawRoundedRect(ctx1, 0, 0, PAGE_W, 138, 0, accent);
  ctx1.fillStyle = '#FDE68A';
  ctx1.font = 'bold 14px sans-serif';
  ctx1.fillText(`GURUKUL BHARTEA · ${trackLabel}`, 44, 46);
  ctx1.fillStyle = '#FFFFFF';
  ctx1.font = 'bold 28px sans-serif';
  ctx1.fillText('DAILY CONSISTENCY & FOCUS BLUEPRINT', 44, 88);
  ctx1.fillStyle = '#E2E8F0';
  ctx1.font = '14px sans-serif';
  ctx1.fillText('Tap anywhere on this PDF to show or hide top navigation & numbers', 44, 118);

  const pillars = [
    {
      title: '1. Show Up Every Single Day (No Zero Days)',
      body: 'Even on low-energy days, complete at least 2 hours of formula recall + 20 quality questions. Momentum protects confidence.',
      bg: '#EFF6FF',
      border: '#60A5FA',
      head: '#1E3A8A',
    },
    {
      title: '2. 40% Lectures · 60% Self Problem Solving',
      body: 'Watching lectures feels comfortable, but ranks are built only when your pen struggles through unsolved Physics & Maths numericals.',
      bg: '#ECFDF5',
      border: '#34D399',
      head: '#065F46',
    },
    {
      title: '3. Mistake Diary Beats Reading Notes 5 Times',
      body: 'Write down every silly trap, sign mistake, or forgotten NCERT line after every mock test and revise that notebook every Sunday.',
      bg: '#FFFBEB',
      border: '#FBBF24',
      head: '#92400E',
    },
    {
      title: '4. Guard Your Mind From Phone Distractions',
      body: 'Keep your phone outside the study room during 50-minute focus blocks. Calm uninterrupted concentration doubles retention.',
      bg: '#FFF1F2',
      border: '#FB7185',
      head: '#9F1239',
    },
  ];

  let y1 = 172;
  pillars.forEach((p) => {
    drawRoundedRect(ctx1, 44, y1, PAGE_W - 88, 200, 18, p.bg, p.border, 2);
    ctx1.fillStyle = p.head;
    ctx1.font = 'bold 19px sans-serif';
    ctx1.fillText(p.title, 68, y1 + 44);
    ctx1.fillStyle = '#0F172A';
    ctx1.font = '16px sans-serif';
    drawWrappedText(ctx1, p.body, 68, y1 + 84, PAGE_W - 136, 26, 4);
    y1 += 224;
  });

  ctx1.fillStyle = '#64748B';
  ctx1.font = 'bold 13px sans-serif';
  ctx1.fillText(`Bhartea Motivational PDF · ${track} Track · Page 1 of 2`, 44, PAGE_H - 30);
  canvases.push(c1);

  const c2 = document.createElement('canvas');
  c2.width = PAGE_W;
  c2.height = PAGE_H;
  const ctx2 = c2.getContext('2d')!;
  ctx2.fillStyle = '#FFFFFF';
  ctx2.fillRect(0, 0, PAGE_W, PAGE_H);

  drawRoundedRect(ctx2, 0, 0, PAGE_W, 112, 0, '#0F172A');
  ctx2.fillStyle = '#FBBF24';
  ctx2.font = 'bold 24px sans-serif';
  ctx2.fillText('AVOID THESE 4 STUDY TRAPS IN PREPARATION', 44, 62);
  ctx2.fillStyle = '#CBD5E1';
  ctx2.font = '14px sans-serif';
  ctx2.fillText('Read before starting today’s study session', 44, 92);

  const traps = [
    'Trap 1: Switching books & teacher notes repeatedly instead of finishing one trusted module 100%.',
    'Trap 2: Skipping NCERT Chemistry lines & solved examples while chasing rare Olympiad questions.',
    'Trap 3: Skipping mock tests because you feel unprepared — tests diagnose what to fix next.',
    'Trap 4: Compromising 7 hours of sleep, causing brain fog and silly minus-one errors in exams.',
  ];

  let y2 = 148;
  traps.forEach((trap, idx) => {
    drawRoundedRect(ctx2, 44, y2, PAGE_W - 88, 128, 16, '#F8FAFC', '#CBD5E1', 2);
    drawRoundedRect(ctx2, 64, y2 + 24, 38, 38, 10, accent);
    ctx2.fillStyle = '#FFFFFF';
    ctx2.font = 'bold 18px sans-serif';
    ctx2.fillText(String(idx + 1), 78, y2 + 50);

    ctx2.fillStyle = '#0F172A';
    ctx2.font = '16px sans-serif';
    drawWrappedText(ctx2, trap, 120, y2 + 44, PAGE_W - 184, 25, 3);
    y2 += 150;
  });

  drawRoundedRect(ctx2, 44, 770, PAGE_W - 88, 280, 20, '#FFFBEB', '#F59E0B', 3);
  ctx2.fillStyle = '#92400E';
  ctx2.font = 'bold 20px sans-serif';
  ctx2.fillText('SWAMI VIVEKANANDA’S MESSAGE FOR YOU', 70, 822);
  ctx2.fillStyle = '#1E293B';
  ctx2.font = 'bold 20px sans-serif';
  drawWrappedText(
    ctx2,
    '"Take up one idea. Make that one idea your life - think of it, dream of it, live on that idea. This is the way to success."',
    70,
    876,
    PAGE_W - 140,
    32,
    4
  );
  ctx2.fillStyle = '#B45309';
  ctx2.font = 'bold 15px sans-serif';
  ctx2.fillText('Stay steady. Keep solving. Your honest effort never goes wasted.', 70, 1018);

  ctx2.fillStyle = '#64748B';
  ctx2.font = 'bold 13px sans-serif';
  ctx2.fillText(`Bhartea Motivational PDF · ${track} Track · Page 2 of 2`, 44, PAGE_H - 30);
  canvases.push(c2);

  return buildMultiPageImagePdf(canvases);
}

// ============================================================================
// Book Text + Visual Images PDF Exporter (Read & Learn · Hindi + English)
// ============================================================================

const PDF_FONT_STACK =
  '"Plus Jakarta Sans", "Noto Sans Devanagari", "Kohinoor Devanagari", "Nirmala UI", "Mangal", sans-serif';

interface WrappedCanvasLine {
  kind: 'sectionHead' | 'quizHead' | 'answer' | 'caption' | 'divider' | 'body' | 'image';
  text: string;
  font: string;
  color: string;
  lineHeight: number;
  spacingAfter?: number;
  img?: HTMLImageElement;
  imgWidth?: number;
  imgHeight?: number;
}

function loadImageForPdf(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => {
      resolve(null);
    }, 3000);

    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function measureWrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: string,
  maxWidth: number
): string[] {
  ctx.font = font;
  const paragraphs = text.split('\n');
  const allLines: string[] = [];

  for (const rawPara of paragraphs) {
    const clean = rawPara.replace(/\s+/g, ' ').trim();
    if (!clean) {
      allLines.push('');
      continue;
    }
    const words = clean.split(' ');
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          allLines.push(current);
          current = word;
        } else {
          let piece = '';
          for (const ch of word) {
            if (ctx.measureText(piece + ch).width > maxWidth && piece) {
              allLines.push(piece);
              piece = ch;
            } else {
              piece += ch;
            }
          }
          current = piece;
        }
      }
    }
    if (current) allLines.push(current);
  }

  return allLines.length > 0 ? allLines : [''];
}

function createBlankBookPage(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FCFBF7';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  return { canvas, ctx };
}

async function buildBookPdfBlob(params: {
  title: string;
  author: string;
  category: string;
  summary: string;
  coverImage?: string;
  sections: BookStorySection[];
  practiceQuestions: BookPracticeQuestion[];
}): Promise<Blob> {
  const marginX = 48;
  const contentW = PAGE_W - marginX * 2;
  const canvases: HTMLCanvasElement[] = [];

  // Preload cover image + all section illustrations in parallel
  const uniqueUrls = new Set<string>();
  if (params.coverImage) uniqueUrls.add(params.coverImage);
  for (const sec of params.sections) {
    if (sec.illustrationUrl) uniqueUrls.add(sec.illustrationUrl);
  }

  const imageEntries = await Promise.all(
    Array.from(uniqueUrls).map(async (url) => {
      const img = await loadImageForPdf(url);
      return [url, img] as const;
    })
  );
  const imageMap = new Map<string, HTMLImageElement>();
  for (const [url, img] of imageEntries) {
    if (img) imageMap.set(url, img);
  }

  let { canvas: currCanvas, ctx } = createBlankBookPage();
  const titleFont = `800 22px ${PDF_FONT_STACK}`;
  const metaFont = `700 13px ${PDF_FONT_STACK}`;
  const summaryFont = `500 14.5px ${PDF_FONT_STACK}`;
  const sectionFont = `800 17.5px ${PDF_FONT_STACK}`;
  const bodyFont = `400 15px ${PDF_FONT_STACK}`;
  const captionFont = `600 12.5px ${PDF_FONT_STACK}`;
  const quizPromptFont = `700 15px ${PDF_FONT_STACK}`;
  const quizOptionFont = `500 14px ${PDF_FONT_STACK}`;
  const quizAnswerFont = `600 13px ${PDF_FONT_STACK}`;

  // --- Page 1 Top Banner ---
  const titleLines = measureWrapLines(ctx, params.title, titleFont, contentW - 20);
  const bannerHeight = Math.max(126, 74 + titleLines.length * 30);

  drawRoundedRect(ctx, 0, 0, PAGE_W, bannerHeight, 0, '#0F172A');
  ctx.fillStyle = '#FBBF24';
  ctx.font = metaFont;
  ctx.fillText(
    `${params.category.toUpperCase()}  ·  ${params.author}  ·  ${params.sections.length} PAGES`,
    marginX,
    38
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = titleFont;
  let bannerY = 72;
  for (const tLine of titleLines) {
    ctx.fillText(tLine, marginX, bannerY);
    bannerY += 30;
  }

  // Summary box right below banner
  const summaryLines = measureWrapLines(
    ctx,
    params.summary,
    summaryFont,
    contentW - 36
  );
  const summaryBoxY = bannerHeight + 16;
  const summaryBoxH = 24 + summaryLines.length * 22;
  drawRoundedRect(
    ctx,
    marginX,
    summaryBoxY,
    contentW,
    summaryBoxH,
    14,
    '#FFFBEB',
    '#F59E0B',
    1.5
  );

  ctx.fillStyle = '#78350F';
  ctx.font = summaryFont;
  let sy = summaryBoxY + 26;
  for (const sLine of summaryLines) {
    ctx.fillText(sLine, marginX + 18, sy);
    sy += 22;
  }

  let currY = summaryBoxY + summaryBoxH + 18;

  // Render Book Cover Image right on Page 1 if available
  const loadedCover = params.coverImage ? imageMap.get(params.coverImage) : undefined;
  if (loadedCover) {
    const natW = loadedCover.naturalWidth || 640;
    const natH = loadedCover.naturalHeight || 360;
    const coverDrawW = contentW;
    const coverDrawH = Math.min(280, Math.round(coverDrawW * (natH / natW)));
    drawRoundedRect(
      ctx,
      marginX - 2,
      currY - 2,
      coverDrawW + 4,
      coverDrawH + 4,
      14,
      '#0F172A',
      '#CBD5E1',
      1.5
    );
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(marginX, currY, coverDrawW, coverDrawH, 12);
    ctx.clip();
    ctx.drawImage(loadedCover, marginX, currY, coverDrawW, coverDrawH);
    ctx.restore();
    currY += coverDrawH + 22;
  } else {
    currY += 8;
  }

  const bottomLimit = PAGE_H - 56;

  const startNextPage = () => {
    canvases.push(currCanvas);
    const next = createBlankBookPage();
    currCanvas = next.canvas;
    ctx = next.ctx;
    drawRoundedRect(ctx, 0, 0, PAGE_W, 44, 0, '#0F172A');
    ctx.fillStyle = '#FDE68A';
    ctx.font = `700 12px ${PDF_FONT_STACK}`;
    const shortTitle =
      params.title.length > 56 ? `${params.title.slice(0, 54)}...` : params.title;
    ctx.fillText(shortTitle, marginX, 27);
    currY = 72;
  };

  const flowItems: WrappedCanvasLine[] = [];

  for (const section of params.sections) {
    const headingText = `अध्याय ${section.pageNumber}: ${section.heading}`;
    const headLines = measureWrapLines(ctx, headingText, sectionFont, contentW - 14);
    headLines.forEach((hl, i) => {
      flowItems.push({
        text: hl,
        font: sectionFont,
        color: '#9A3412',
        lineHeight: 25,
        spacingAfter: i === headLines.length - 1 ? 8 : 0,
        kind: 'sectionHead',
      });
    });

    const firstPara = section.paragraphs[0];
    if (firstPara) {
      const pLines = measureWrapLines(ctx, firstPara, bodyFont, contentW);
      pLines.forEach((pl, i) => {
        flowItems.push({
          text: pl,
          font: bodyFont,
          color: '#1E293B',
          lineHeight: 23,
          spacingAfter: i === pLines.length - 1 ? 10 : 0,
          kind: 'body',
        });
      });
    }

    // Embed section visual diagram image directly into PDF
    const loadedSecImg = section.illustrationUrl
      ? imageMap.get(section.illustrationUrl)
      : undefined;
    if (loadedSecImg) {
      const natW = loadedSecImg.naturalWidth || 640;
      const natH = loadedSecImg.naturalHeight || 310;
      const drawW = contentW;
      const drawH = Math.min(315, Math.round(drawW * (natH / natW)));
      flowItems.push({
        kind: 'image',
        text: '',
        font: bodyFont,
        color: '#0F172A',
        lineHeight: drawH + 8,
        spacingAfter: 6,
        img: loadedSecImg,
        imgWidth: drawW,
        imgHeight: drawH,
      });
    }

    if (section.illustrationCaption) {
      const capLines = measureWrapLines(
        ctx,
        `चित्र नोट: ${section.illustrationCaption}`,
        captionFont,
        contentW - 24
      );
      capLines.forEach((cl, i) => {
        flowItems.push({
          text: cl,
          font: captionFont,
          color: '#0F766E',
          lineHeight: 19,
          spacingAfter: i === capLines.length - 1 ? 12 : 0,
          kind: 'caption',
        });
      });
    }

    for (const para of section.paragraphs.slice(1)) {
      const pLines = measureWrapLines(ctx, para, bodyFont, contentW);
      pLines.forEach((pl, i) => {
        flowItems.push({
          text: pl,
          font: bodyFont,
          color: '#1E293B',
          lineHeight: 23,
          spacingAfter: i === pLines.length - 1 ? 10 : 0,
          kind: 'body',
        });
      });
    }

    flowItems.push({
      text: '',
      font: bodyFont,
      color: '#CBD5E1',
      lineHeight: 10,
      spacingAfter: 10,
      kind: 'divider',
    });
  }

  if (params.practiceQuestions.length > 0) {
    flowItems.push({
      text: 'अभ्यास प्रश्न (Practice Questions & Real-Life Application)',
      font: sectionFont,
      color: '#1E3A8A',
      lineHeight: 28,
      spacingAfter: 10,
      kind: 'quizHead',
    });

    params.practiceQuestions.forEach((q, idx) => {
      const qLines = measureWrapLines(
        ctx,
        `प्रश्न ${idx + 1}. ${q.prompt}`,
        quizPromptFont,
        contentW
      );
      qLines.forEach((ql, i) => {
        flowItems.push({
          text: ql,
          font: quizPromptFont,
          color: '#0F172A',
          lineHeight: 23,
          spacingAfter: i === qLines.length - 1 ? 4 : 0,
          kind: 'body',
        });
      });

      q.options.forEach((opt, optIdx) => {
        const oLines = measureWrapLines(
          ctx,
          `   ${String.fromCharCode(65 + optIdx)}) ${opt}`,
          quizOptionFont,
          contentW - 12
        );
        oLines.forEach((ol, i) => {
          flowItems.push({
            text: ol,
            font: quizOptionFont,
            color: '#334155',
            lineHeight: 21,
            spacingAfter: i === oLines.length - 1 ? 2 : 0,
            kind: 'body',
          });
        });
      });

      const expLines = measureWrapLines(
        ctx,
        `सही उत्तर: ${String.fromCharCode(65 + q.correctIndex)} — ${q.explanation}`,
        quizAnswerFont,
        contentW - 18
      );
      expLines.forEach((el, i) => {
        flowItems.push({
          text: el,
          font: quizAnswerFont,
          color: '#065F46',
          lineHeight: 20,
          spacingAfter: i === expLines.length - 1 ? 14 : 0,
          kind: 'answer',
        });
      });
    });
  }

  for (let i = 0; i < flowItems.length; i++) {
    const item = flowItems[i];
    const needed = item.lineHeight + (item.spacingAfter ?? 0);

    const extraLookahead =
      item.kind === 'sectionHead' || item.kind === 'quizHead' ? 36 : 0;

    if (currY + needed + extraLookahead > bottomLimit) {
      startNextPage();
    }

    if (item.kind === 'image' && item.img && item.imgWidth && item.imgHeight) {
      drawRoundedRect(
        ctx,
        marginX - 2,
        currY,
        item.imgWidth + 4,
        item.imgHeight + 4,
        12,
        '#090D16',
        '#CBD5E1',
        1.5
      );
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(marginX, currY + 2, item.imgWidth, item.imgHeight, 10);
      ctx.clip();
      ctx.drawImage(item.img, marginX, currY + 2, item.imgWidth, item.imgHeight);
      ctx.restore();
    } else if (item.kind === 'divider') {
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(marginX, currY + 4);
      ctx.lineTo(PAGE_W - marginX, currY + 4);
      ctx.stroke();
    } else if (item.text) {
      if (item.kind === 'sectionHead' || item.kind === 'quizHead') {
        ctx.fillStyle = item.kind === 'quizHead' ? '#1D4ED8' : '#D97706';
        ctx.fillRect(marginX, currY - 16, 4, 20);
      }
      ctx.fillStyle = item.color;
      ctx.font = item.font;
      const xOffset =
        item.kind === 'sectionHead' || item.kind === 'quizHead'
          ? marginX + 12
          : item.kind === 'answer' || item.kind === 'caption'
            ? marginX + 10
            : marginX;
      ctx.fillText(item.text, xOffset, currY);
    }

    currY += needed;
  }

  canvases.push(currCanvas);

  const totalPages = canvases.length;
  canvases.forEach((c, idx) => {
    const pCtx = c.getContext('2d')!;
    pCtx.fillStyle = '#64748B';
    pCtx.font = `700 12px ${PDF_FONT_STACK}`;
    pCtx.fillText(
      `Bhartea Library Visual PDF  ·  Page ${idx + 1} / ${totalPages}`,
      marginX,
      PAGE_H - 24
    );
  });

  const pdfBytes = buildMultiPageImagePdf(canvases);
  return new Blob([pdfBytes], { type: 'application/pdf' });
}

export async function downloadBookAsPdf(params: {
  title: string;
  author: string;
  category: string;
  summary: string;
  coverImage?: string;
  sections: BookStorySection[];
  practiceQuestions: BookPracticeQuestion[];
  pdfDataUrl?: string;
}): Promise<void> {
  const asciiPart = params.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const safeSlug =
    asciiPart.length >= 4
      ? asciiPart
      : asciiPart
        ? `bhartea-${asciiPart}`
        : 'bhartea-iit-jee-book';
  const filename = `${safeSlug}.pdf`;

  if (params.pdfDataUrl) {
    const a = document.createElement('a');
    a.href = params.pdfDataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  const blob = await buildBookPdfBlob(params);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
