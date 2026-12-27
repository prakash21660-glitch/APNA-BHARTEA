import { StoryCategory } from '../data/disciplineVideoStories';

interface VideoPdfSource {
  id: string;
  number: string;
  title: string;
  category: StoryCategory;
  durationSec: number;
  lesson: string;
}

const prefetchedVideoIds = new Set<string>();

// ---------- BUILT-IN VIDEO LEARNING-POINTS SHEET GENERATOR ----------

interface DoubleClickLearningSheet {
  pageDataUrls: string[];
}

const PAGE_W = 794;
const PAGE_H = 1123;
const sheetCache = new Map<string, DoubleClickLearningSheet>();

interface CategoryTheme {
  headerBg: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
  points: { title: string; detail: string }[];
  actionSteps: string[];
}

const CATEGORY_THEMES: Record<StoryCategory, CategoryTheme> = {
  Discipline: {
    headerBg: '#1E1B4B',
    accent: '#F59E0B',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    points: [
      {
        title: '1. Shuruat Sabse Kathin Hota Hai',
        detail:
          'Pehle 10 minute bina phone dekhe book ya numericals par tik jaana hi aadhi jung jeet lena hai.',
      },
      {
        title: '2. Mood Par Nahi, Timetable Par Chalo',
        detail:
          'Toppers har din motivate nahi hote — woh fixed slot par bas kaam shuru kar dete hain.',
      },
      {
        title: '3. Friction Kam Karo, Output Badhao',
        detail:
          'Roz ek hi time aur ek hi desk par baithne se dimaag apne aap focus mode mein aa jaata hai.',
      },
      {
        title: '4. Purani Aadat Ko Peeche Chhodo',
        detail:
          'Kal ki galti ya aalas aaj ke ek sahi session se kamzor pad jaata hai. Bas chain tootne mat do.',
      },
    ],
    actionSteps: [
      'Timer 45 min par set karke phone doosre kamre mein rakho.',
      'Aaj ke sabse tough chapter ke kam se kam 15 questions bina skip kiye solve karo.',
      'Session khatam hone par 1 line likho ki aaj kya naya seekha.',
    ],
  },
  Consistency: {
    headerBg: '#064E3B',
    accent: '#10B981',
    badgeBg: '#D1FAE5',
    badgeText: '#065F46',
    points: [
      {
        title: '1. Chhote Steps Bada Fark Laate Hain',
        detail:
          'Roz 4 ghante imaandari se padhna, hafte mein ek din 14 ghante padhne se kai guna behtar hai.',
      },
      {
        title: '2. Zero-Day Mat Aane Do',
        detail:
          'Agar tabiyat ya kaam ki wajah se time kam ho, tab bhi 30 minute revision karke streak zinda rakho.',
      },
      {
        title: '3. Momentum Apne Aap Speed Banata Hai',
        detail:
          'Lagaatar 21 din tak ek hi niyam nibhaane par mushkil topics bhi aasaan lagne lagte hain.',
      },
      {
        title: '4. Kal Se Behtar Aaj Bano',
        detail:
          'Kisi doosre se nahi, apne pichhle hafte ke score aur speed se mukabla karo.',
      },
    ],
    actionSteps: [
      'Aaj raat sone se pehle kal ke 3 fixed study targets likh kar rakho.',
      'Har solved PYQ ke saath date note karo taaki consistency dikhe.',
      'Hafte ke aakhri din sirf purane weak chapters ka fast revision karo.',
    ],
  },
  Motivation: {
    headerBg: '#312E81',
    accent: '#FBBF24',
    badgeBg: '#FEF3C7',
    badgeText: '#78350F',
    points: [
      {
        title: '1. Apna "Why" Hamesha Saamne Rakho',
        detail:
          'Jab man thak jaaye, yaad karo ki aapne yeh safar kyun shuru kiya tha — wahi yaad nayi urja deti hai.',
      },
      {
        title: '2. Nirantar Chalte Rehna Hi Jeet Hai',
        detail:
          'Speed chahe kam ho, par roz ek kadam aage badhna aapko bheed se bahut aage nikal deta hai.',
      },
      {
        title: '3. Subah Ki Pehli Jeet Din Badalti Hai',
        detail:
          'Uthne ke 1 ghante ke andar pehla important study goal poora karne se poore din confidence rehta hai.',
      },
      {
        title: '4. Har Din Ek Naya Chance Hai',
        detail:
          'Kal jaisa bhi gaya ho, aaj ki imaandar mehnat aapke poore graph ko upar mod sakti hai.',
      },
    ],
    actionSteps: [
      'Apni study table par 1 line mein apna main target aur reason likh kar rakho.',
      'Aaj ka sabse pehla 1 ghanta bina kisi distraction ke pure energy se padho.',
      'Raat ko sone se pehle aaj ki 2 acchi mehnat wali baatein diary mein likho.',
    ],
  },
  Inspiration: {
    headerBg: '#0F172A',
    accent: '#38BDF8',
    badgeBg: '#E0F2FE',
    badgeText: '#0C4A6E',
    points: [
      {
        title: '1. Andhere Mein Chhoti Roshni Bhi Kaafi Hai',
        detail:
          'Jab raasta mushkil lage, sirf agle ek kadam par dhyan do — aage ka raasta khud roshan hota jaayega.',
      },
      {
        title: '2. Har Setback Ek Nayi Udan Ki Taiyari Hai',
        detail:
          'Girna aapki kahani khatam nahi karta — wahan se uthkar chalna aapko doosron ke liye prerna banata hai.',
      },
      {
        title: '3. Khamosh Mehnat Sabse Tez Shor Machati Hai',
        detail:
          'Bina dikhawe ke roz kaam karne wale students ek din apne result se sabko chaunka dete hain.',
      },
      {
        title: '4. Khud Par Bharosa Sabse Bada Hathiyar Hai',
        detail:
          'Duniya ke kehne se pehle khud par vishwas rakho ki aapki lagatar mehnat rang zaroor laayegi.',
      },
    ],
    actionSteps: [
      'Aaj 2 minute aankh band karke apne goal ko poora hote hue visualize karo.',
      'Kisi tough chapter ko darr ke bajay challenge maankar shuru karo.',
      'Aaj kam se kam 1 naya concept itne dhyan se seekho ki kisi ko samjha sako.',
    ],
  },
  'Hard Work': {
    headerBg: '#7C2D12',
    accent: '#FB923C',
    badgeBg: '#FFEDD5',
    badgeText: '#9A3412',
    points: [
      {
        title: '1. Imaandar Mehnat Ka Koi Shortcut Nahi',
        detail:
          'Jo pasina aap aaj practice aur numericals mein bahaate ho, wahi exam hall mein aapka confidence banta hai.',
      },
      {
        title: '2. Extra Questions Hi Rank Decide Karte Hain',
        detail:
          'Jahan baaki log thak kar ruk jaate hain, wahan kiye gaye 10 extra sawal aapko top mein le aate hain.',
      },
      {
        title: '3. Practice Talent Se Aage Nikal Jaati Hai',
        detail:
          'Tez dimaag bina practice ke atak sakta hai, par lagatar hard work har darwaza khol deta hai.',
      },
      {
        title: '4. Ghisai Se Hi Chamak Aati Hai',
        detail:
          'Har tough chapter aur har mock test aapki problem-solving edge ko aur tez dhar deta hai.',
      },
    ],
    actionSteps: [
      'Aaj apne regular target ke baad 10 extra tough questions aur solve karo.',
      'Solution dekhne se pehle har sawal par kam se kam 4 minute khud dimaag lagao.',
      'Haath se rough work aur derivations likh-likh kar speed tez karo.',
    ],
  },
  Struggle: {
    headerBg: '#7F1D1D',
    accent: '#F43F5E',
    badgeBg: '#FFE4E6',
    badgeText: '#881337',
    points: [
      {
        title: '1. Shuruati Sangharsh Sabse Bhaari Hota Hai',
        detail:
          'Pehle kuch din ya pehle kuch minute sabse zyada zor lagta hai — tik jaane par wahi kaam aasaan ban jaata hai.',
      },
      {
        title: '2. Mushkilein Aapko Majboot Banane Aati Hain',
        detail:
          'Pressure aur struggle hi ek sadharan student ko heere ki tarah tarash kar mazboot banate hain.',
      },
      {
        title: '3. Bojh Hi Pankh Banta Hai',
        detail:
          'Jis topic se aaj darr lag raha hai, roz thoda-thoda ladne se wahi aapka sabse strong point banega.',
      },
      {
        title: '4. Ruko Mat — Chahe Dheere Chalo',
        detail:
          'Struggle ke samay speed kam lag sakti hai, par har imaandar koshish aapko manzil ke kareeb laati hai.',
      },
    ],
    actionSteps: [
      'Aaj apni sabse weak unit ka ek chhota sub-topic chuno aur 30 minute sirf uspar lagao.',
      'Jab sawal na bane toh ghabrao mat — galti note karke ek aur try do.',
      'Khud se kaho: "Mushkil hai, par namumkin nahi — main roz seekh raha hoon."',
    ],
  },
  Dedication: {
    headerBg: '#134E4A',
    accent: '#2DD4BF',
    badgeBg: '#CCFBF1',
    badgeText: '#115E59',
    points: [
      {
        title: '1. Khamosh Lagan Result Likhti Hai',
        detail:
          'Jab sab aaram kar rahe hote hain tab aapke study hours aur focus hi aapki asli pehchan banate hain.',
      },
      {
        title: '2. Apne Schedule Ke Saath Wafadaar Raho',
        detail:
          'Baar-baar plan badalne se behtar hai ek simple plan pakad kar poori lagan se poora karna.',
      },
      {
        title: '3. Jadein Mazboot Toh Ped Aasman Chhoota Hai',
        detail:
          'Basics par diya gaya dedicated samay shuru mein kam dikhta hai par aakhir mein sabse bada phal deta hai.',
      },
      {
        title: '4. Aakhiri Din Tak Mashaal Jalaye Rakho',
        detail:
          'Shuruat har koi karta hai, par jo ant tak apni lagan zinda rakhta hai wahi asli jeet haasil karta hai.',
      },
    ],
    actionSteps: [
      'Aaj ke fixed study hours ko bina kisi bahane ke poora protect karo.',
      'Ek hafte ka clear revision tracker banakar har completed chapter tick karo.',
      'Phone aur social media ke liye strict fixed window ke baahar screen mat chhuo.',
    ],
  },
  'Life Lesson': {
    headerBg: '#0C4A6E',
    accent: '#38BDF8',
    badgeBg: '#E0F2FE',
    badgeText: '#075985',
    points: [
      {
        title: '1. Shor Band Karo, Kaam Bolne Do',
        detail:
          'Logon ko apna plan batane ke bajay apni silence aur result ko jawab dene do.',
      },
      {
        title: '2. Har Girawat Ek Nayi Seekh Hai',
        detail:
          'Mock test mein kam marks aana ant nahi hai — yeh batata hai ki exam se pehle kya sudharna hai.',
      },
      {
        title: '3. Comparison Dhyan Bighadta Hai',
        detail:
          'Doosron ki speed dekhkar ghabrane ke bajay apni accuracy aur concept depth par dhyan do.',
      },
      {
        title: '4. Shanti Aur Sabr Asli Taqat Hai',
        detail:
          'Exam hall mein pressure ke beech shaant dimaag rakhne wala student hamesha +4 nikalta hai.',
      },
    ],
    actionSteps: [
      'Padhai shuru karne se pehle 1 minute gehri saans lekar mind calm karo.',
      'Ek din mein 10 kitaabein badalne ke bajay ek trusted material 3 baar padho.',
      'Apne progress diary mein har chhoti jeet zaroor note karo.',
    ],
  },
  'Mistake Study': {
    headerBg: '#881337',
    accent: '#FB7185',
    badgeBg: '#FFE4E6',
    badgeText: '#9F1239',
    points: [
      {
        title: '1. Har Galti Ek Goldmine Hai',
        detail:
          'Jo sawal aaj galat hua, agar use aaj samajh liya toh wahi sawal real exam mein +4 dilayega.',
      },
      {
        title: '2. Mistake Notebook Zaroor Banao',
        detail:
          'Sirf sahi answer dekh kar aage mat badho — likho ki calculation, sign, ya concept mein kahan fisle.',
      },
      {
        title: '3. Silly Mistakes Ko Pattern Se Pakdo',
        detail:
          'Units, NOT/INCORRECT words, aur +/- sign check karne ki aadat practice se hi banti hai.',
      },
      {
        title: '4. Same Mistake Repeat Nahi Honi Chahiye',
        detail:
          'Test dene ke 24 ghante ke andar uska poora analysis khatam karna topper rule hai.',
      },
    ],
    actionSteps: [
      'Pichhle test ke 5 sabse aasaan galat sawal dobara bina dekhe solve karo.',
      'Har galat question ke saamne tag lagao: Concept / Formula / Silly Error.',
      'Agle test se pehle apni Mistake Notebook ke aakhri 2 pages zaroor padho.',
    ],
  },
  'Study Focus': {
    headerBg: '#3B0764',
    accent: '#A78BFA',
    badgeBg: '#EDE9FE',
    badgeText: '#5B21B6',
    points: [
      {
        title: '1. Active Recall > Passive Reading',
        detail:
          'Sirf notes dekhne ke bajay copy band karke formulas aur derivation khud likhne ki koshish karo.',
      },
      {
        title: '2. Single-Tasking Hi Deep Work Hai',
        detail:
          'Ek waqt mein ek hi subject aur ek hi topic par 100% dhyan lagao.',
      },
      {
        title: '3. Distraction Door Toh Memory Tej',
        detail:
          'Notifications aur tabs band rakhne se dimaag ki retention power dugni ho jaati hai.',
      },
      {
        title: '4. Samajh Kar Yaad Karo',
        detail:
          'Har formula ke peeche ka reason samjho taaki twisted JEE question mein bhi atakna na pade.',
      },
    ],
    actionSteps: [
      'Topic padhne ke turant baad 5 blank-page points bina dekhe likho.',
      'Har 50 minute ke deep block ke baad sirf 5 minute paani aur walk break lo.',
      'Aaj ke focus score ko 1 se 10 ke beech khud rate karo.',
    ],
  },
};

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

export function getOrCreateDoubleClickVideoSheet(
  video: VideoPdfSource,
  indexZeroBased: number
): DoubleClickLearningSheet {
  const cacheKey = `${video.id}::${indexZeroBased}`;
  const cached = sheetCache.get(cacheKey);
  if (cached) return cached;

  const theme = CATEGORY_THEMES[video.category] || CATEGORY_THEMES.Discipline;
  const pageNumLabel = String(indexZeroBased + 1).padStart(2, '0');

  // PAGE 1: Video Core Concept + 4 Key Learning Points
  const c1 = document.createElement('canvas');
  c1.width = PAGE_W;
  c1.height = PAGE_H;
  const ctx1 = c1.getContext('2d')!;
  ctx1.fillStyle = '#FFFFFF';
  ctx1.fillRect(0, 0, PAGE_W, PAGE_H);

  drawRoundedRect(ctx1, 0, 0, PAGE_W, 152, 0, theme.headerBg);
  ctx1.fillStyle = theme.accent;
  ctx1.font = 'bold 14px sans-serif';
  ctx1.fillText(
    `GURUKUL BHARTEA · VIDEO ${pageNumLabel} · ${video.category.toUpperCase()}`,
    42,
    46
  );

  ctx1.fillStyle = '#FFFFFF';
  ctx1.font = 'bold 26px sans-serif';
  drawWrappedText(ctx1, video.title, 42, 86, PAGE_W - 84, 32, 2);

  // Core Video Message Box
  drawRoundedRect(
    ctx1,
    42,
    176,
    PAGE_W - 84,
    144,
    16,
    theme.badgeBg,
    theme.accent,
    2
  );
  ctx1.fillStyle = theme.badgeText;
  ctx1.font = 'bold 14px sans-serif';
  ctx1.fillText('VIDEO CORE LEARNING SUMMARY', 64, 208);

  ctx1.fillStyle = '#0F172A';
  ctx1.font = 'bold 17px sans-serif';
  drawWrappedText(ctx1, video.lesson, 64, 240, PAGE_W - 128, 25, 3);

  // 4 Visual Learning Point Cards
  ctx1.fillStyle = '#0F172A';
  ctx1.font = 'bold 18px sans-serif';
  ctx1.fillText('KEY LEARNING POINTS', 42, 360);

  let yPos = 382;
  theme.points.forEach((pt, idx) => {
    const isAlt = idx % 2 === 0;
    drawRoundedRect(
      ctx1,
      42,
      yPos,
      PAGE_W - 84,
      154,
      16,
      isAlt ? '#F8FAFC' : '#F1F5F9',
      '#CBD5E1',
      1.5
    );
    drawRoundedRect(ctx1, 62, yPos + 20, 8, 114, 4, theme.accent);

    ctx1.fillStyle = theme.headerBg;
    ctx1.font = 'bold 18px sans-serif';
    ctx1.fillText(pt.title, 86, yPos + 46);

    ctx1.fillStyle = '#334155';
    ctx1.font = '16px sans-serif';
    drawWrappedText(ctx1, pt.detail, 86, yPos + 80, PAGE_W - 148, 24, 3);

    yPos += 170;
  });

  ctx1.fillStyle = '#64748B';
  ctx1.font = 'bold 12px sans-serif';
  ctx1.fillText(
    `Bhartea Learning Notes · Video ${pageNumLabel} · Page 1 of 2`,
    42,
    PAGE_H - 28
  );

  // PAGE 2: Daily Action Plan + Focus Rules
  const c2 = document.createElement('canvas');
  c2.width = PAGE_W;
  c2.height = PAGE_H;
  const ctx2 = c2.getContext('2d')!;
  ctx2.fillStyle = '#FFFFFF';
  ctx2.fillRect(0, 0, PAGE_W, PAGE_H);

  drawRoundedRect(ctx2, 0, 0, PAGE_W, 108, 0, theme.headerBg);
  ctx2.fillStyle = theme.accent;
  ctx2.font = 'bold 13px sans-serif';
  ctx2.fillText(`VIDEO ${pageNumLabel} · EXECUTION SHEET`, 42, 42);
  ctx2.fillStyle = '#FFFFFF';
  ctx2.font = 'bold 24px sans-serif';
  ctx2.fillText(`AAJ KA ACTION PLAN · ${video.title.slice(0, 34)}`, 42, 80);

  let cy2 = 140;
  theme.actionSteps.forEach((step, idx) => {
    drawRoundedRect(
      ctx2,
      42,
      cy2,
      PAGE_W - 84,
      160,
      16,
      '#F8FAFC',
      theme.accent,
      1.5
    );
    drawRoundedRect(ctx2, 62, cy2 + 24, 112, 30, 8, theme.headerBg);
    ctx2.fillStyle = '#FFFFFF';
    ctx2.font = 'bold 13px sans-serif';
    ctx2.fillText(`STEP 0${idx + 1}`, 86, cy2 + 44);

    ctx2.fillStyle = '#0F172A';
    ctx2.font = 'bold 18px sans-serif';
    drawWrappedText(ctx2, step, 62, cy2 + 84, PAGE_W - 124, 26, 3);
    cy2 += 182;
  });

  // Golden Self-Check Footer Card
  drawRoundedRect(
    ctx2,
    42,
    716,
    PAGE_W - 84,
    310,
    20,
    '#0F172A',
    theme.accent,
    2.5
  );
  ctx2.fillStyle = theme.accent;
  ctx2.font = 'bold 15px sans-serif';
  ctx2.fillText('DAILY SELF-CHECK COMMITMENT', 70, 760);

  ctx2.fillStyle = '#F8FAFC';
  ctx2.font = 'bold 20px sans-serif';
  drawWrappedText(
    ctx2,
    `"${video.lesson}"`,
    70,
    804,
    PAGE_W - 140,
    29,
    4
  );

  ctx2.fillStyle = '#94A3B8';
  ctx2.font = '15px sans-serif';
  drawWrappedText(
    ctx2,
    'Har din ek chhota positive kadam aapke poore preparation graph ko upar le jaata hai — aaj ke target par bina ruke focus rakhein.',
    70,
    936,
    PAGE_W - 140,
    23,
    3
  );

  ctx2.fillStyle = '#64748B';
  ctx2.font = 'bold 12px sans-serif';
  ctx2.fillText(
    `Bhartea Learning Notes · Video ${pageNumLabel} · Page 2 of 2`,
    42,
    PAGE_H - 28
  );

  const pageDataUrls = [
    c1.toDataURL('image/jpeg', 0.9),
    c2.toDataURL('image/jpeg', 0.9),
  ];
  const sheet: DoubleClickLearningSheet = { pageDataUrls };
  sheetCache.set(cacheKey, sheet);
  return sheet;
}

export async function prefetchDoubleClickVideoContent(
  video: VideoPdfSource & {
    drawFrame?: (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      elapsedMs: number
    ) => void;
  },
  _indexZeroBased: number
): Promise<void> {
  if (prefetchedVideoIds.has(video.id)) return;
  prefetchedVideoIds.add(video.id);

  // Warm first video frame on tiny offscreen canvas so JIT paths stay snappy without blocking main thread
  if (video.drawFrame && typeof document !== 'undefined') {
    try {
      const warmCanvas = document.createElement('canvas');
      warmCanvas.width = 160;
      warmCanvas.height = 90;
      const warmCtx = warmCanvas.getContext('2d');
      if (warmCtx) {
        video.drawFrame(warmCtx, 160, 90, 0);
      }
    } catch {
      // ignore warmup errors
    }
  }
}
