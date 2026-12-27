import { BookPracticeQuestion, BookStorySection } from '../types';
import { IIT_JEE_WHAT_IF_BOOKS_A } from './iitJeeWhatIfBooksA';
import { IIT_JEE_WHAT_IF_BOOKS_B } from './iitJeeWhatIfBooksB';
import { IIT_JEE_WHAT_IF_BOOKS_C } from './iitJeeWhatIfBooksC';
import { buildWhatIfConceptSvg, WhatIfBookSeed } from './whatIfBookBuilder';
import { buildExpanded15Sections } from './whatIfBookEnricher';

function encodeSvg(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// ---------------------------------------------------------------------------
// Contextual Inline Scene / Concept SVG Illustrations (Match Story Content)
// ---------------------------------------------------------------------------

function makeRollingContactDiagram(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300">
    <rect width="640" height="300" rx="16" fill="#0F172A"/>
    <line x1="60" y1="230" x2="580" y2="230" stroke="#64748B" stroke-width="4"/>
    <polygon points="90,230 510,230 510,95" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/>
    <circle cx="320" cy="128" r="38" fill="#1D4ED8" fill-opacity="0.4" stroke="#93C5FD" stroke-width="3"/>
    <circle cx="320" cy="128" r="4" fill="#FBBF24"/>
    <line x1="320" y1="128" x2="255" y2="152" stroke="#34D399" stroke-width="3" stroke-linecap="round"/>
    <text x="230" y="140" fill="#34D399" font-family="sans-serif" font-size="14" font-weight="700">v = wR</text>
    <line x1="320" y1="128" x2="320" y2="205" stroke="#F87171" stroke-width="3"/>
    <text x="330" y="198" fill="#F87171" font-family="sans-serif" font-size="14" font-weight="700">mg</text>
    <line x1="342" y1="160" x2="388" y2="144" stroke="#FBBF24" stroke-width="3"/>
    <text x="392" y="142" fill="#FBBF24" font-family="sans-serif" font-size="14" font-weight="700">f (friction)</text>
    <text x="48" y="42" fill="#E2E8F0" font-family="sans-serif" font-size="16" font-weight="800">PURE ROLLING CONTACT CONDITION: a_cm = alpha * R</text>
  </svg>`);
}

function makeInertiaComparisonDiagram(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280">
    <rect width="640" height="280" rx="16" fill="#0B132B"/>
    <text x="36" y="40" fill="#93C5FD" font-family="sans-serif" font-size="15" font-weight="800">MOMENT OF INERTIA &amp; ROLLING RACE ON INCLINE</text>
    <g transform="translate(95,145)">
      <circle r="44" fill="none" stroke="#FBBF24" stroke-width="7"/>
      <text x="0" y="72" text-anchor="middle" fill="#F8FAFC" font-family="sans-serif" font-size="13" font-weight="700">Ring: MR^2</text>
    </g>
    <g transform="translate(245,145)">
      <circle r="44" fill="#1D4ED8" fill-opacity="0.55" stroke="#60A5FA" stroke-width="3"/>
      <text x="0" y="72" text-anchor="middle" fill="#F8FAFC" font-family="sans-serif" font-size="13" font-weight="700">Disc: 1/2 MR^2</text>
    </g>
    <g transform="translate(395,145)">
      <circle r="44" fill="#059669" fill-opacity="0.55" stroke="#34D399" stroke-width="3"/>
      <ellipse rx="44" ry="14" fill="none" stroke="#6EE7B7" stroke-width="1.8" stroke-dasharray="4 4"/>
      <text x="0" y="72" text-anchor="middle" fill="#F8FAFC" font-family="sans-serif" font-size="13" font-weight="700">Sphere: 2/5 MR^2</text>
    </g>
    <g transform="translate(545,145)">
      <rect x="-5" y="-44" width="10" height="88" rx="4" fill="#F43F5E"/>
      <text x="0" y="72" text-anchor="middle" fill="#F8FAFC" font-family="sans-serif" font-size="13" font-weight="700">Rod: 1/12 ML^2</text>
    </g>
  </svg>`);
}

function makeHostelNightScene(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 290">
    <defs>
      <radialGradient id="lampGlow" cx="50%" cy="35%" r="60%">
        <stop offset="0%" stop-color="#FBBF24" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="#0F172A" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="640" height="290" rx="16" fill="#0D111E"/>
    <rect x="44" y="34" width="120" height="110" rx="8" fill="#111C33" stroke="#334155" stroke-width="3"/>
    <circle cx="84" cy="68" r="14" fill="#FDE68A" fill-opacity="0.85"/>
    <circle cx="420" cy="140" r="170" fill="url(#lampGlow)"/>
    <rect x="190" y="195" width="380" height="16" rx="6" fill="#78350F"/>
    <rect x="260" y="152" width="130" height="43" rx="6" fill="#FAF8F2" stroke="#CBD5E1" stroke-width="2"/>
    <text x="325" y="172" text-anchor="middle" fill="#B91C1C" font-family="sans-serif" font-size="12" font-weight="800">MOCK TEST #1</text>
    <text x="325" y="188" text-anchor="middle" fill="#0F172A" font-family="sans-serif" font-size="13" font-weight="800">72 / 300</text>
    <rect x="420" y="144" width="110" height="51" rx="6" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
    <text x="475" y="167" text-anchor="middle" fill="#92400E" font-family="sans-serif" font-size="11" font-weight="800">MISTAKE COPY</text>
    <text x="475" y="183" text-anchor="middle" fill="#78350F" font-family="sans-serif" font-size="10" font-weight="700">Day 1 Begins</text>
    <path d="M510 86 L555 86 L545 112 L520 112 Z" fill="#F59E0B"/>
    <line x1="533" y1="112" x2="533" y2="195" stroke="#94A3B8" stroke-width="5"/>
  </svg>`);
}

function makeScoreGrowthChartScene(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280">
    <rect width="640" height="280" rx="16" fill="#130D07"/>
    <text x="40" y="42" fill="#FCD34D" font-family="sans-serif" font-size="15" font-weight="800">90 DAYS MISTAKE COPY PROGRESS: 72 -&gt; 245 MARKS</text>
    <line x1="65" y1="225" x2="585" y2="225" stroke="#475569" stroke-width="2.5"/>
    <line x1="65" y1="65" x2="65" y2="225" stroke="#475569" stroke-width="2.5"/>
    <polyline points="85,205 215,172 345,134 475,104 560,76" fill="none" stroke="#22C55E" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="85" cy="205" r="7" fill="#EF4444"/><text x="85" y="248" text-anchor="middle" fill="#FCA5A5" font-family="sans-serif" font-size="12" font-weight="700">72</text>
    <circle cx="215" cy="172" r="7" fill="#F59E0B"/><text x="215" y="248" text-anchor="middle" fill="#FDE68A" font-family="sans-serif" font-size="12" font-weight="700">138</text>
    <circle cx="345" cy="134" r="7" fill="#38BDF8"/><text x="345" y="248" text-anchor="middle" fill="#BAE6FD" font-family="sans-serif" font-size="12" font-weight="700">186</text>
    <circle cx="475" cy="104" r="7" fill="#34D399"/><text x="475" y="248" text-anchor="middle" fill="#A7F3D0" font-family="sans-serif" font-size="12" font-weight="700">218</text>
    <circle cx="560" cy="76" r="8" fill="#10B981" stroke="#FFFFFF" stroke-width="2"/><text x="560" y="248" text-anchor="middle" fill="#6EE7B7" font-family="sans-serif" font-size="12" font-weight="800">245!</text>
  </svg>`);
}

function makeOrganicMechanismDiagram(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280">
    <rect width="640" height="280" rx="16" fill="#04241B"/>
    <text x="36" y="42" fill="#6EE7B7" font-family="sans-serif" font-size="15" font-weight="800">CARBOCATION 1,2-HYDRIDE SHIFT MECHANISM</text>
    <rect x="44" y="88" width="168" height="106" rx="14" fill="#064E3B" stroke="#34D399" stroke-width="2"/>
    <text x="128" y="132" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="18" font-weight="800">R-CH-CH2(+)</text>
    <text x="128" y="164" text-anchor="middle" fill="#A7F3D0" font-family="sans-serif" font-size="12" font-weight="700">1 deg Less Stable</text>
    <path d="M228 140 L300 140" stroke="#FBBF24" stroke-width="4" stroke-linecap="round"/>
    <polygon points="300,132 316,140 300,148" fill="#FBBF24"/>
    <text x="270" y="124" text-anchor="middle" fill="#FDE68A" font-family="sans-serif" font-size="12" font-weight="700">1,2-H(-) Shift</text>
    <rect x="334" y="88" width="260" height="106" rx="14" fill="#065F46" stroke="#10B981" stroke-width="3"/>
    <text x="464" y="132" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="18" font-weight="800">R-C(+)(CH3)2</text>
    <text x="464" y="164" text-anchor="middle" fill="#6EE7B7" font-family="sans-serif" font-size="12.5" font-weight="800">3 deg Hyperconjugation Stable</text>
  </svg>`);
}

function makeSn1Sn2FlowDiagram(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 270">
    <rect width="640" height="270" rx="16" fill="#071915"/>
    <text x="36" y="40" fill="#6EE7B7" font-family="sans-serif" font-size="15" font-weight="800">SN1 vs SN2 DECISION COMPASS</text>
    <rect x="44" y="74" width="256" height="156" rx="14" fill="#0F2922" stroke="#34D399" stroke-width="2"/>
    <text x="172" y="106" text-anchor="middle" fill="#34D399" font-family="sans-serif" font-size="16" font-weight="800">SN2 PATHWAY</text>
    <text x="64" y="138" fill="#E2E8F0" font-family="sans-serif" font-size="13">1. Backside Attack (Inversion)</text>
    <text x="64" y="164" fill="#E2E8F0" font-family="sans-serif" font-size="13">2. Strong Nu(-) + DMSO/Acetone</text>
    <text x="64" y="190" fill="#E2E8F0" font-family="sans-serif" font-size="13">3. Reactivity: CH3 &gt; 1 deg &gt; 2 deg</text>
    <rect x="336" y="74" width="260" height="156" rx="14" fill="#0F2922" stroke="#FBBF24" stroke-width="2"/>
    <text x="466" y="106" text-anchor="middle" fill="#FBBF24" font-family="sans-serif" font-size="16" font-weight="800">SN1 PATHWAY</text>
    <text x="356" y="138" fill="#E2E8F0" font-family="sans-serif" font-size="13">1. Planar C(+) -&gt; Racemization</text>
    <text x="356" y="164" fill="#E2E8F0" font-family="sans-serif" font-size="13">2. Weak Nu + Polar Protic H2O</text>
    <text x="356" y="190" fill="#E2E8F0" font-family="sans-serif" font-size="13">3. Reactivity: 3 deg &gt; 2 deg &gt; 1 deg</text>
  </svg>`);
}

function makeMidnightClockScene(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280">
    <rect width="640" height="280" rx="16" fill="#1C060F"/>
    <circle cx="170" cy="140" r="82" fill="#2A0A16" stroke="#FDA4AF" stroke-width="4"/>
    <line x1="170" y1="140" x2="210" y2="112" stroke="#FBBF24" stroke-width="5" stroke-linecap="round"/>
    <line x1="170" y1="140" x2="170" y2="76" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
    <circle cx="170" cy="140" r="6" fill="#F43F5E"/>
    <text x="170" y="252" text-anchor="middle" fill="#FDA4AF" font-family="sans-serif" font-size="15" font-weight="800">2:00 AM SILENT GRIND</text>
    <rect x="295" y="72" width="295" height="138" rx="14" fill="#2E0B18" stroke="#F43F5E" stroke-width="2"/>
    <text x="320" y="114" fill="#FFFFFF" font-family="sans-serif" font-size="17" font-weight="800">"Jab Duniya So Rahi Hoti Hai,</text>
    <text x="320" y="142" fill="#FDE68A" font-family="sans-serif" font-size="17" font-weight="800">Tab Topper Apne Sapne</text>
    <text x="320" y="170" fill="#FDA4AF" font-family="sans-serif" font-size="17" font-weight="800">Likh Raha Hota Hai."</text>
  </svg>`);
}

function makeCalculusGraphDiagram(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280">
    <rect width="640" height="280" rx="16" fill="#1D0B04"/>
    <text x="36" y="40" fill="#FDBA74" font-family="sans-serif" font-size="15" font-weight="800">KING PROPERTY OF DEFINITE INTEGRAL: f(x) + f(a+b-x)</text>
    <line x1="65" y1="225" x2="580" y2="225" stroke="#94A3B8" stroke-width="2.5"/>
    <line x1="95" y1="60" x2="95" y2="245" stroke="#94A3B8" stroke-width="2.5"/>
    <path d="M140 225 L140 165 Q260 72 370 118 T510 92 L510 225 Z" fill="#EA580C" fill-opacity="0.32" stroke="#FB923C" stroke-width="3.5"/>
    <text x="140" y="246" text-anchor="middle" fill="#FED7AA" font-family="sans-serif" font-size="13" font-weight="700">x = a</text>
    <text x="510" y="246" text-anchor="middle" fill="#FED7AA" font-family="sans-serif" font-size="13" font-weight="700">x = b</text>
    <text x="325" y="170" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="16" font-weight="800">2 I = Integral(a..b) [f(x) + f(a+b-x)] dx</text>
  </svg>`);
}

function makeStudyBlockDiagram(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280">
    <rect width="640" height="280" rx="16" fill="#180833"/>
    <text x="36" y="40" fill="#DDD6FE" font-family="sans-serif" font-size="15" font-weight="800">AIR &lt; 100 PROTOCOL: 50/10 DEEP FOCUS + 3-ROUND EXAM</text>
    <rect x="44" y="76" width="166" height="148" rx="14" fill="#3B0764" stroke="#A78BFA" stroke-width="2.5"/>
    <text x="127" y="114" text-anchor="middle" fill="#C4B5FD" font-family="sans-serif" font-size="14" font-weight="800">ROUND 1</text>
    <text x="127" y="144" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="22" font-weight="800">40 Min</text>
    <text x="127" y="176" text-anchor="middle" fill="#E9D5FF" font-family="sans-serif" font-size="12">Easy &amp; Direct</text>
    <rect x="236" y="76" width="166" height="148" rx="14" fill="#4C1D95" stroke="#C4B5FD" stroke-width="2.5"/>
    <text x="319" y="114" text-anchor="middle" fill="#FDE68A" font-family="sans-serif" font-size="14" font-weight="800">ROUND 2</text>
    <text x="319" y="144" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="22" font-weight="800">90 Min</text>
    <text x="319" y="176" text-anchor="middle" fill="#E9D5FF" font-family="sans-serif" font-size="12">Medium Multi-Step</text>
    <rect x="428" y="76" width="168" height="148" rx="14" fill="#5B21B6" stroke="#34D399" stroke-width="2.5"/>
    <text x="512" y="114" text-anchor="middle" fill="#6EE7B7" font-family="sans-serif" font-size="14" font-weight="800">ROUND 3</text>
    <text x="512" y="144" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="22" font-weight="800">50 Min</text>
    <text x="512" y="176" text-anchor="middle" fill="#E9D5FF" font-family="sans-serif" font-size="12">Rank-Booster Tough</text>
  </svg>`);
}

function makeLanternDeskScene(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280">
    <rect width="640" height="280" rx="16" fill="#170E06"/>
    <circle cx="195" cy="130" r="120" fill="#F59E0B" fill-opacity="0.18"/>
    <rect x="155" y="92" width="80" height="96" rx="18" fill="#78350F" stroke="#FCD34D" stroke-width="3"/>
    <circle cx="195" cy="140" r="24" fill="#FDE68A"/>
    <rect x="290" y="76" width="295" height="132" rx="14" fill="#27160A" stroke="#F59E0B" stroke-width="2"/>
    <text x="315" y="118" fill="#FDE68A" font-family="Noto Sans Devanagari, sans-serif" font-size="18" font-weight="800">टूटी पेंसिल से लिखी</text>
    <text x="315" y="148" fill="#FFFFFF" font-family="Noto Sans Devanagari, sans-serif" font-size="18" font-weight="800">बड़े सपनों की शुरुआत</text>
    <text x="315" y="182" fill="#FBBF24" font-family="Noto Sans Devanagari, sans-serif" font-size="13" font-weight="700">कहानी अध्याय १ · धैर्य और लगन</text>
  </svg>`);
}

function makeDailyStepLadderScene(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280">
    <rect width="640" height="280" rx="16" fill="#042422"/>
    <rect x="65" y="195" width="90" height="36" rx="8" fill="#0D9488"/>
    <rect x="175" y="158" width="90" height="73" rx="8" fill="#14B8A6"/>
    <rect x="285" y="120" width="90" height="111" rx="8" fill="#2DD4BF"/>
    <rect x="395" y="82" width="160" height="149" rx="12" fill="#064E3B" stroke="#5EEAD4" stroke-width="2.5"/>
    <text x="475" y="132" text-anchor="middle" fill="#5EEAD4" font-family="Noto Sans Devanagari, sans-serif" font-size="16" font-weight="800">एक कदम रोज़</text>
    <text x="475" y="164" text-anchor="middle" fill="#FFFFFF" font-family="Noto Sans Devanagari, sans-serif" font-size="14" font-weight="700">२५ मिनट ध्यान</text>
    <text x="475" y="192" text-anchor="middle" fill="#A7F3D0" font-family="Noto Sans Devanagari, sans-serif" font-size="13" font-weight="700">छोटी आदत = बड़ी जीत</text>
  </svg>`);
}

function makeStoneWaterDropScene(): string {
  return encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280">
    <rect width="640" height="280" rx="16" fill="#210710"/>
    <ellipse cx="195" cy="205" rx="115" ry="38" fill="#4C1D2E" stroke="#FDA4AF" stroke-width="2.5"/>
    <path d="M195 72 C215 108 222 128 195 142 C168 128 175 108 195 72 Z" fill="#38BDF8"/>
    <rect x="330" y="72" width="258" height="142" rx="14" fill="#3B0B1B" stroke="#F43F5E" stroke-width="2"/>
    <text x="355" y="116" fill="#FDA4AF" font-family="Noto Sans Devanagari, sans-serif" font-size="17" font-weight="800">निरंतर अभ्यास की शक्ति</text>
    <text x="355" y="148" fill="#FFFFFF" font-family="Noto Sans Devanagari, sans-serif" font-size="14" font-weight="700">बार-बार गिरने वाली कोमल बूँद</text>
    <text x="355" y="176" fill="#FDE68A" font-family="Noto Sans Devanagari, sans-serif" font-size="14" font-weight="700">पत्थर पर भी निशान बना देती है</text>
  </svg>`);
}

export interface BookReaderContentBundle {
  sections: BookStorySection[];
  practiceQuestions: BookPracticeQuestion[];
}

const BOOK_CONTENT_MAP: Record<string, BookReaderContentBundle> = {
  'story-hi-1': {
    sections: [
      {
        id: 'sh1-p1',
        pageNumber: 1,
        heading: 'अध्याय 1: गाँव की लालटेन और टूटी पेंसिल',
        paragraphs: [
          'सूरजपुर नाम के एक छोटे से गाँव में रोहन अपने दादाजी के साथ रहता था। घर में बिजली दिन में बस कुछ ही घंटे आती थी, इसलिए रात को वह पीली लालटेन की रोशनी में अपनी पुरानी कॉपी खोलकर पढ़ता था।',
          'रोहन के पास न तो महँगी गाइड किताबें थीं और न ही नई स्टेशनरी। उसकी पेंसिल भी आधी टूट चुकी थी, लेकिन उसने पेंसिल के छोटे से टुकड़े पर कागज़ लपेटकर उसे लिखने लायक बना लिया था। जब उसके दोस्त कहते कि इतने कम साधनों में बड़ा इम्तिहान पास नहीं हो सकता, तो वह बस मुस्कुराकर अगले सवाल पर लग जाता।',
        ],
        illustrationUrl: makeLanternDeskScene(),
        illustrationCaption: 'चित्र 1.1 — लालटेन की धीमी रोशनी में अपने बड़े सपने की तैयारी करता रोहन।',
      },
      {
        id: 'sh1-p2',
        pageNumber: 2,
        heading: 'अध्याय 2: पहली असफलता और दादाजी की सीख',
        paragraphs: [
          'ज़िले की छात्रवृत्ति परीक्षा में जब रोहन पहली बार बैठा, तो वह केवल 4 अंकों से चूक गया। घर लौटकर उसकी आँखों में आँसू थे और उसने टूटी पेंसिल मेज़ पर रख दी।',
          'दादाजी ने वह पेंसिल उठाई और कहा — "बेटा, पेंसिल छोटी हो जाए तब भी वह लिखना बंद नहीं करती, बस उसे थोड़ा और सँभालकर पकड़ना पड़ता है। असफलता तुम्हें रोकने नहीं, बल्कि अपनी कमज़ोरियाँ सुधारने के लिए आई है।" उस दिन रोहन ने हर गलत सवाल के लिए एक अलग सुधार-पन्ना बनाना शुरू किया।',
        ],
      },
      {
        id: 'sh1-p3',
        pageNumber: 3,
        heading: 'अध्याय 3: मेहनत का उजाला और नई शुरुआत',
        paragraphs: [
          'अगले छह महीनों तक रोहन ने हर दिन पिछले दिन से बस दस मिनट ज़्यादा अभ्यास किया। कठिन गणित और विज्ञान के प्रश्नों को वह सुबह चार बजे उठकर हल करता था जब पूरा गाँव शांत रहता था।',
          'जब अगली बड़ी परीक्षा का परिणाम आया, तो पूरे जिले की सूची में रोहन का नाम पहले स्थान पर था। सीख बिल्कुल साफ़ है: परिस्थितियाँ कितनी भी कठिन हों, यदि आपका इरादा मजबूत है तो हर कमी आपके हौसले के आगे छोटी पड़ जाती है।',
        ],
      },
    ],
    practiceQuestions: [
      {
        id: 'sh1-q1',
        prompt: 'कहानी में पहली परीक्षा में 4 अंकों से चूकने के बाद रोहन ने क्या नया बदलाव किया?',
        options: [
          'पढ़ाई पूरी तरह छोड़ दी',
          'हर गलत सवाल के लिए सुधार-पन्ना बनाकर अपनी कमज़ोरियाँ ठीक कीं',
          'नई महँगी किताबों का इंतज़ार किया',
          'सिर्फ़ आसान विषय ही पढ़े',
        ],
        correctIndex: 1,
        explanation: 'दादाजी की सीख के बाद रोहन ने अपनी हर गलती को सुधारने की आदत बनाई, जिससे उसका प्रदर्शन लगातार बेहतर हुआ।',
      },
      {
        id: 'sh1-q2',
        prompt: 'दादाजी ने टूटी पेंसिल के उदाहरण से रोहन को क्या समझाया?',
        options: [
          'साधन कम हों तब भी धैर्य और सही पकड़ से काम जारी रखा जा सकता है',
          'पुरानी चीज़ों को तुरंत फेंक देना चाहिए',
          'केवल अमीर छात्र ही सफल होते हैं',
          'रात में कभी नहीं पढ़ना चाहिए',
        ],
        correctIndex: 0,
        explanation: 'जैसे छोटी पेंसिल भी सँभालकर पकड़ने पर पूरा काम करती है, वैसे ही कम साधनों में भी लगन से सफलता मिलती है।',
      },
    ],
  },
  'story-hi-2': {
    sections: [
      {
        id: 'sh2-p1',
        pageNumber: 1,
        heading: 'भाग 1: बड़े पाठ्यक्रम का डर और अनन्या की उलझन',
        paragraphs: [
          'अनन्या के सामने मेज़ पर मोटी-मोटी किताबों का ढेर लगा था। पिछले महीने बीमार पड़ जाने के कारण उसके पंद्रह अध्यायों का काम छूट गया था। जब भी वह किताब खोलती, पूरा बचा हुआ सिलेबस देखकर घबरा जाती और बिना कुछ पढ़े किताब बंद कर देती।',
          'उसकी बड़ी दीदी ने जब यह देखा, तो उन्होंने सारी किताबें अलमारी में रख दीं और मेज़ पर केवल एक पन्ना और एक अध्याय की किताब रखी। उन्होंने कहा — "पहाड़ पर चढ़ने वाला व्यक्ति ऊपर की चोटी देखकर नहीं, अपने सामने वाले एक पत्थर पर पैर रखकर आगे बढ़ता है।"',
        ],
        illustrationUrl: makeDailyStepLadderScene(),
        illustrationCaption: 'चित्र 2.1 — बड़े लक्ष्य को छोटे दैनिक कदमों में बाँटने की कला।',
      },
      {
        id: 'sh2-p2',
        pageNumber: 2,
        heading: 'भाग 2: पच्चीस मिनट का नियम और साप्ताहिक जाँच',
        paragraphs: [
          'दीदी के कहने पर अनन्या ने एक आसान नियम बनाया: वह एक बार में सिर्फ़ 25 मिनट का टाइमर लगाएगी और उस दौरान केवल एक ही छोटा टॉपिक समझेगी। कोई फ़ोन नहीं, कोई घबराहट नहीं।',
          'पहले दिन उसने ऐसे सिर्फ़ तीन सत्र पूरे किए। एक हफ्ते बाद उसके चार पूरे अध्याय तैयार हो चुके थे। जो काम उसे एक महीने पहले असंभव पहाड़ लग रहा था, वही अब छोटे-छोटे आसान कदमों की सीढ़ी बन गया था।',
        ],
      },
      {
        id: 'sh2-p3',
        pageNumber: 3,
        heading: 'भाग 3: परीक्षा कक्ष में शांत मन की जीत',
        paragraphs: [
          'वार्षिक परीक्षा के दिन अनन्या बिल्कुल शांत थी, क्योंकि उसने हर दिन थोड़ा-थोड़ा करके अपना पूरा पिछला काम समय से पहले पूरा कर लिया था। उसने हर प्रश्न को ध्यान से पढ़ा और पूरे आत्मविश्वास के साथ उत्तर लिखे।',
          'सफलता का सबसे बड़ा रहस्य यही है: बहुत बड़ा प्लान बनाकर टालने से अच्छा है कि आज केवल पच्चीस मिनट पूरी एकाग्रता से शुरू कर दिया जाए। एक कदम रोज़ चलकर सबसे लंबी दूरी भी तय हो जाती है।',
        ],
      },
    ],
    practiceQuestions: [
      {
        id: 'sh2-q1',
        prompt: 'बचे हुए काम के डर को दूर करने के लिए अनन्या ने कौन-सा नियम अपनाया?',
        options: [
          'सारी किताबें एक साथ रात भर में पढ़ना',
          'एक बार में 25 मिनट का टाइमर लगाकर केवल एक छोटे टॉपिक पर ध्यान देना',
          'छूटे हुए अध्यायों को हमेशा के लिए छोड़ देना',
          'हर घंटे सिलेबस की गिनती करते रहना',
        ],
        correctIndex: 1,
        explanation: '25 मिनट के छोटे ध्यान-सत्र (फोकस ब्लॉक) बनाने से डर खत्म हुआ और अनन्या ने धीरे-धीरे पूरा सिलेबस पूरा किया।',
      },
      {
        id: 'sh2-q2',
        prompt: 'कहानी के अनुसार बड़ी दीदी ने पहाड़ चढ़ने का उदाहरण क्यों दिया?',
        options: [
          'पहाड़ों पर घूमने जाने के लिए',
          'कठिन लक्ष्य को छोटे-छोटे रोज़ाना के कदमों में बाँटकर पूरा करने के लिए',
          'किताबें अलमारी में बंद रखने के लिए',
          'परीक्षा से भागने के लिए',
        ],
        correctIndex: 1,
        explanation: 'बड़े काम को एक साथ देखकर घबराने के बजाय हर दिन एक छोटा कदम उठाना सबसे कारगर तरीका है।',
      },
    ],
  },
  'story-hi-3': {
    sections: [
      {
        id: 'sh3-p1',
        pageNumber: 1,
        heading: 'अध्याय 1: थका हुआ विद्यार्थी और कुम्हार का आँगन',
        paragraphs: [
          'लगातार दो बार कठिन प्रश्न-पत्र में कम अंक आने के बाद कबीर पूरी तरह टूट चुका था। उसे लगने लगा था कि कठिन विषय उसके बस की बात नहीं हैं। एक शाम वह टहलते हुए गाँव के बाहर एक पुराने कुएँ और कुम्हार के आँगन के पास जाकर बैठ गया।',
          'वहाँ उसने देखा कि कुएँ की कठोर पत्थर की मुँडेर पर गहरी लकीरें बनी हुई थीं। कबीर ने पास बैठे बुज़ुर्ग कुम्हार से पूछा — "काका, इस मजबूत पत्थर को किस औज़ार से काटा गया है?"',
        ],
        illustrationUrl: makeStoneWaterDropScene(),
        illustrationCaption: 'चित्र 3.1 — कोमल बूँद और रस्सी भी निरंतर अभ्यास से पत्थर पर निशान बना देती है।',
      },
      {
        id: 'sh3-p2',
        pageNumber: 2,
        heading: 'अध्याय 2: रस्सी के निशान और बूंदों का सबक',
        paragraphs: [
          'कुम्हार मुस्कुराकर बोले — "बेटा, यहाँ कोई छेनी-हथौड़ा नहीं चला। यह तो पानी खींचने वाली मुलायम जूट की रस्सी का कमाल है। दिन में सैकड़ों बार पत्थर से रगड़ खाते-खाते कोमल रस्सी ने भी इस कठोर चट्टान पर रास्ता बना दिया।"',
          'उन्होंने आगे कहा — "बारिश की छोटी-सी बूँद भी अगर एक ही जगह पर बार-बार गिरे, तो पत्थर में छेद कर देती है। तुम्हारा दिमाग तो किसी भी पत्थर से ज़्यादा तेज़ है, बस तुमने दो असफलताओं के बाद अभ्यास बीच में रोक दिया है।"',
        ],
      },
      {
        id: 'sh3-p3',
        pageNumber: 3,
        heading: 'अध्याय 3: नई ऊर्जा के साथ मैदान में वापसी',
        paragraphs: [
          'कुम्हार की बात कबीर के मन में उतर गई। वह उसी शाम घर लौटा और अपने सबसे कठिन अध्याय को दोबारा शुरू से पढ़ने बैठा। जहाँ पहले वह एक सवाल न बनने पर किताब बंद कर देता था, अब वह उसी प्रकार के पाँच और प्रश्न हल करता था।',
          'तीन महीने बाद जब अगली जाँच परीक्षा हुई, तो कबीर ने न सिर्फ़ कठिन प्रश्नों को आसानी से हल किया बल्कि दूसरों की मदद भी की। सच ही कहा गया है: प्रतिभा से अधिक शक्ति निरंतर अभ्यास में होती है।',
        ],
      },
    ],
    practiceQuestions: [
      {
        id: 'sh3-q1',
        prompt: 'कुएँ के पत्थर पर गहरे निशान किस चीज़ से बने थे?',
        options: [
          'लोहे की छड़ी और हथौड़े से',
          'बार-बार आने-जाने वाली पानी की मुलायम रस्सी से',
          'तेज़ धूप से',
          'बच्चों के खेलने से',
        ],
        correctIndex: 1,
        explanation: 'लगातार रगड़ और निरंतरता के कारण मुलायम रस्सी ने भी कठोर पत्थर पर गहरे निशान बना दिए थे।',
      },
      {
        id: 'sh3-q2',
        prompt: 'इस कहानी से विद्यार्थी को मुख्य सीख क्या मिलती है?',
        options: [
          'कठिन विषय को दो बार में ही छोड़ देना चाहिए',
          'निरंतर अभ्यास से कठिन से कठिन विषय भी सरल बन जाता है',
          'केवल आसान प्रश्न ही करने चाहिए',
          'अभ्यास की कोई ज़रूरत नहीं होती',
        ],
        correctIndex: 1,
        explanation: 'लगातार अभ्यास और धैर्य रखने से किसी भी कठिन विषय पर मजबूत पकड़ बनाई जा सकती है।',
      },
    ],
  },
  'book-1': {
    sections: [
      {
        id: 'b1-p1',
        pageNumber: 1,
        heading: 'Chapter 1: Free Body Diagrams & Pure Rolling Contact',
        paragraphs: [
          'Every rotational dynamics problem in JEE Advanced begins at one exact spot: the point of contact between the rigid body and the surface. Before writing any equation, resolve contact acceleration along the tangent first.',
          'When a cylinder, disc, or solid sphere rolls without slipping on a stationary incline of angle theta, the contact point has zero instantaneous velocity relative to the incline. This gives v_cm = omega * R and a_cm = alpha * R.',
          'Never blindly guess friction direction! Assume static friction f acts uphill, write F_net = M * a_cm and tau_cm = I_cm * alpha, then verify f <= mu_s * N.',
        ],
        illustrationUrl: makeRollingContactDiagram(),
        illustrationCaption:
          'Figure 1.1 — Forces, torque about center of mass, and no-slip rolling contact condition.',
      },
      {
        id: 'b1-p2',
        pageNumber: 2,
        heading: 'Chapter 2: Instantaneous Axis & Work-Energy Theorem',
        paragraphs: [
          'In pure rolling, the total kinetic energy equals (1/2) M v_cm^2 [1 + k^2 / R^2], where k is the radius of gyration. Static friction performs zero net work on a stationary surface because the contact point is momentarily at rest.',
          'Notice how a rolling race down an incline is decided purely by I / (M R^2): Solid Sphere (2/5 = 0.40) always beats a Solid Disc (1/2 = 0.50), which in turn beats a Hollow Ring (1.00) regardless of their mass or radius!',
        ],
        illustrationUrl: makeInertiaComparisonDiagram(),
        illustrationCaption:
          'Figure 1.2 — Moment of inertia comparison deciding acceleration on an inclined plane.',
      },
      {
        id: 'b1-p3',
        pageNumber: 3,
        heading: 'Chapter 3: Angular Momentum Conservation During Collisions',
        paragraphs: [
          'Whenever an external impulsive hinge reaction acts at a pivot point O, linear momentum is NOT conserved — instead, apply conservation of angular momentum about pivot O directly because torque of hinge impulse about O is zero.',
          'Quick Exam Checklist: (1) Identify pivot or impact point, (2) Check if impulse torque about that point is zero, (3) Equate L_initial = L_final before applying angular velocity relation.',
        ],
      },
    ],
    practiceQuestions: [
      {
        id: 'b1-q1',
        prompt:
          'A solid sphere, a solid disc, and a ring of equal mass are released from rest together at the top of an incline (pure rolling). Which reaches the bottom first?',
        options: ['Ring', 'Solid Disc', 'Solid Sphere', 'All reach simultaneously'],
        correctIndex: 2,
        explanation:
          'Acceleration a = g sin(theta) / (1 + I/MR^2). Solid sphere has the smallest I/MR^2 = 2/5, so it has maximum acceleration.',
      },
      {
        id: 'b1-q2',
        prompt:
          'In pure rolling on a horizontal stationary surface, what is the net work done by static friction over one full rotation?',
        options: ['Positive', 'Negative', 'Zero', 'Depends on mass'],
        correctIndex: 2,
        explanation:
          'The point of contact is momentarily at rest in pure rolling on a stationary floor, so displacement of the point of application is zero and net work done is zero.',
      },
      {
        id: 'b1-q3',
        prompt:
          'A uniform rod of mass M and length L is pivoted at one end. What is its moment of inertia about the pivot perpendicular to the rod?',
        options: ['ML^2 / 12', 'ML^2 / 3', 'ML^2 / 6', 'ML^2 / 2'],
        correctIndex: 1,
        explanation:
          'By Parallel Axis Theorem: I = ML^2/12 + M(L/2)^2 = ML^2/3.',
      },
    ],
  },
  'book-2': {
    sections: [
      {
        id: 'b2-p1',
        pageNumber: 1,
        heading: 'Adhyay 1: Hostel Ki Pahli Raat Aur 72/300 Ka Jhatka',
        paragraphs: [
          'Aarav jab Kota ke railway station se hostel kamre mein pahuncha, toh uske haath mein bas ek purani bag aur aankhon mein IIT ka sapna tha. Pahle Sunday ko pehla Minor Mock Test hua aur Wednesday ko result board par naam aaya: 72 out of 300.',
          'Uss raat kamre ki table par baithkar usne rone ke bajaye ek nayi laal diary kholi aur upar likha — "MISTAKE COPY". Usne decide kiya ki aaj ke baad ek bhi galti dobara repeat nahi hogi.',
        ],
        illustrationUrl: makeHostelNightScene(),
        illustrationCaption:
          'Drishya 1 — 72/300 ke score sheet ke bagal mein khuli pehli Mistake Copy.',
      },
      {
        id: 'b2-p2',
        pageNumber: 2,
        heading: 'Adhyay 2: Mistake Copy Ka 90-Day Niyam',
        paragraphs: [
          'Har mock test ke baad Aarav teen columns banata tha: (1) Silly Calculation Mistake, (2) Bhoola Hua Formula, (3) Concept Gap. Roj raat sone se pehle 20 minute sirf apni Mistake Copy revise karta tha.',
          'Pehle 30 din mein marks 72 se 138 pahunche. Agle 30 din mein 186 par gaye. Aur 90ve din jab Full Syllabus Grand Test hua, toh board par 245/300 likha tha!',
        ],
        illustrationUrl: makeScoreGrowthChartScene(),
        illustrationCaption:
          'Drishya 2 — 90 din ki lagatar Mistake Analysis se marks 72 se 245 tak pahunche.',
      },
      {
        id: 'b2-p3',
        pageNumber: 3,
        heading: 'Adhyay 3: JEE Result Day Aur AIR Top 500',
        paragraphs: [
          'Exam ke din jab screen par tough Rotational aur Organic ke sawal aaye, toh Aarav ko wohi sawal apni Mistake Copy ke pages par dikhe hue yaad aa gaye. Bina panic kiye usne 3 rounds mein paper khatam kiya.',
          'Subah result aaya: All India Rank 462! Seekh saaf hai — topper woh nahi jo kabhi girta nahi, topper woh hai jo apni har galti ko likhkar apni taqat bana leta hai.',
        ],
      },
    ],
    practiceQuestions: [
      {
        id: 'b2-q1',
        prompt:
          'Kahani mein Aarav ne apna score 72 se 245 tak pahunchane ke liye kaunsa sabse bada habit apnaya?',
        options: [
          'Roz 18 ghante nayi reference books padhna',
          'Har test ke baad Mistake Copy banakar 3 columns mein analysis aur revision karna',
          'Mock tests dena band kar dena',
          'Sirf Physics padhna aur Maths chhod dena',
        ],
        correctIndex: 1,
        explanation:
          'Mistake Copy mein Silly, Formula aur Concept galtiyan likhkar roz 20 minute revise karne se repeat errors khatam ho gayi.',
      },
      {
        id: 'b2-q2',
        prompt:
          'Aarav ki Mistake Copy ke teen columns kaun-kaun se the?',
        options: [
          'Physics, Chemistry, Maths',
          'Easy, Hard, Skip',
          'Silly Mistake, Formula Slip, Concept Gap',
          'Morning, Afternoon, Night',
        ],
        correctIndex: 2,
        explanation:
          'Har galti ko Silly Mistake, Formula Slip aur Concept Gap mein baantne se turant pata chalta hai kahan kaam karna hai.',
      },
    ],
  },
  'book-3': {
    sections: [
      {
        id: 'b3-p1',
        pageNumber: 1,
        heading: 'Section 1: Carbocation Stability & Arrow-Pushing Shifts',
        paragraphs: [
          'Whenever an intermediate carbocation forms in an acidic medium or SN1 reaction, NEVER form the final product before checking whether a 1,2-hydride shift, 1,2-methyl shift, or ring expansion can jump to a more stable cation.',
          'Order of stability to memorize blindly: Aromatic / Cyclopropenyl cation > Resonance-stabilized Benzylic/Allylic > 3 degree alkyl > 2 degree > 1 degree. Remember: Aromaticity beats hyperconjugation every single time!',
        ],
        illustrationUrl: makeOrganicMechanismDiagram(),
        illustrationCaption:
          'Figure 3.1 — Rapid 1,2-Hydride shift converting an unstable 1 deg carbocation into a 3 deg carbocation.',
      },
      {
        id: 'b3-p2',
        pageNumber: 2,
        heading: 'Section 2: SN1 vs SN2 & E1 vs E2 Mastery Compass',
        paragraphs: [
          'Look at two things in one second: (1) Substrate steric hindrance (Methyl/1 deg vs 3 deg), and (2) Solvent nature (Polar Aprotic DMSO/Acetone favors SN2; Polar Protic H2O/ROH stabilizes ions for SN1/E1).',
          'With bulky strong bases like tert-BuO(-), even a secondary or primary halide shifts toward E2 Hofmann elimination giving the less-substituted alkene!',
        ],
        illustrationUrl: makeSn1Sn2FlowDiagram(),
        illustrationCaption:
          'Figure 3.2 — Instant solvent, nucleophile, and substrate comparison between SN2 and SN1.',
      },
      {
        id: 'b3-p3',
        pageNumber: 3,
        heading: 'Section 3: High-Frequency Named Reactions Shortcut',
        paragraphs: [
          'Aldol Condensation requires at least one alpha-Hydrogen and gives alpha,beta-unsaturated carbonyl on heating. If zero alpha-H is present (like HCHO or Ph-CHO) with concentrated NaOH, immediately apply Cannizzaro disproportionation!',
        ],
      },
    ],
    practiceQuestions: [
      {
        id: 'b3-q1',
        prompt:
          'Which factor gives the strongest stabilization to a carbocation intermediate?',
        options: [
          'Inductive +I effect of methyl groups',
          'Hyperconjugation of 6 alpha-H',
          'Aromaticity / full pi-conjugation',
          'Steric crowding',
        ],
        correctIndex: 2,
        explanation:
          'Aromatic resonance stabilization (e.g., tropylium or cyclopropenyl cation) dominates over hyperconjugation and inductive effects.',
      },
      {
        id: 'b3-q2',
        prompt:
          'Which solvent strongly accelerates an SN2 nucleophilic substitution reaction?',
        options: [
          'Polar Aprotic (DMSO / Acetone)',
          'Liquid Water (H2O)',
          'Acetic Acid (CH3COOH)',
          'Ethanol at boiling point',
        ],
        correctIndex: 0,
        explanation:
          'Polar aprotic solvents solvate cations without hydrogen-bonding the nucleophile, keeping Nu(-) super reactive for backside attack.',
      },
    ],
  },
  'book-4': {
    sections: [
      {
        id: 'b4-p1',
        pageNumber: 1,
        heading: 'Bhaag 1: Raat Ke 2 Baje Jab Poora Hostel Shant Tha',
        paragraphs: [
          'Ghadi mein 2:00 AM baj rahe the. Bahar corridor ki lights band thi aur neend aankhon par bhari pad rahi thi. Man mein ek awaz aayi — "Bas aaj so ja, kal subah jaldi uthkar kar lena."',
          'Lekin tabhi table ke samne chipka paper dikha jis par likha tha: "Jis raat tumne haar maankar kitaab band ki, usi raat koi aur tumhari seat le gaya." Us ek line ne poori thakan gayab kar di.',
        ],
        illustrationUrl: makeMidnightClockScene(),
        illustrationCaption:
          'Chitra 4.1 — Raat 2 baje ki khamosh mehnat jo bheed se alag banati hai.',
      },
      {
        id: 'b4-p2',
        pageNumber: 2,
        heading: 'Bhaag 2: Dar Aur Neend Ko Haraane Ka Formula',
        paragraphs: [
          'Jab bhi neend aaye, 20 seconds khade hokar thanda paani piyo aur sirf 1 numerical solve karne ka target rakho. Pehla sawal solve hote hi dimaag active mode mein aa jata hai.',
          'Yaad rakho: Motivation sirf shuruat karwati hai, lekin Zidd aur Discipline tumhe final rank dilwati hai.',
        ],
      },
    ],
    practiceQuestions: [
      {
        id: 'b4-q1',
        prompt:
          'Late-night padhai mein neend aur alas aane par sabse effective 20-second action kya bataya gaya hai?',
        options: [
          'Phone par reels dekhna shuru karna',
          'Bistar par letkar padhna',
          'Khade hokar paani peena aur sirf 1 numerical solve karne se restart karna',
          'Agle Monday ka wait karna',
        ],
        correctIndex: 2,
        explanation:
          'Chhota 1-problem rule momentum banata hai aur inertia tod deta hai.',
      },
    ],
  },
  'book-5': {
    sections: [
      {
        id: 'b5-p1',
        pageNumber: 1,
        heading: 'Module 1: King & Queen Properties of Definite Integration',
        paragraphs: [
          'Before expanding any complicated definite integral from a to b, test the King Property: replace x with (a + b - x). Add the original integral I and transformed integral I to simplify 2I.',
          'When integrating from 0 to 2a, apply the Queen Property: check whether f(2a - x) equals f(x) (gives 2 * Integral from 0 to a) or -f(x) (gives zero immediately!).',
        ],
        illustrationUrl: makeCalculusGraphDiagram(),
        illustrationCaption:
          'Figure 5.1 — Symmetric area pairing under King Property I = Integral [f(x) + f(a+b-x)] / 2.',
      },
      {
        id: 'b5-p2',
        pageNumber: 2,
        heading: 'Module 2: Rapid Curve Sketching & Functional Equations',
        paragraphs: [
          'Never solve a JEE Advanced functional equation or number-of-roots question algebraically alone. Mark vertical asymptotes (denominator -> 0), end-behavior at +/- infinity, and critical points where f\'(x) = 0.',
          'Standard Taylor expansions up to x^3 save 3+ minutes on indeterminate 0/0 Limits: sin(x) = x - x^3/6, tan(x) = x + x^3/3, e^x = 1 + x + x^2/2 + x^3/6.',
        ],
      },
    ],
    practiceQuestions: [
      {
        id: 'b5-q1',
        prompt:
          'What is the value of the definite integral from 0 to pi/2 of sin^5(x) / [sin^5(x) + cos^5(x)] dx?',
        options: ['0', 'pi / 2', 'pi / 4', '1'],
        correctIndex: 2,
        explanation:
          'Applying King Property x -> pi/2 - x swaps sin and cos, giving 2I = Integral(0..pi/2) 1 dx = pi/2, so I = pi/4.',
      },
      {
        id: 'b5-q2',
        prompt: 'In the Taylor series expansion around x = 0, what is tan(x) up to x^3?',
        options: ['x - x^3/3', 'x + x^3/3', 'x - x^3/6', '1 + x^2/2'],
        correctIndex: 1,
        explanation: 'tan(x) = x + (x^3)/3 + (2x^5)/15 + ...',
      },
    ],
  },
  'book-6': {
    sections: [
      {
        id: 'b6-p1',
        pageNumber: 1,
        heading: 'Lesson 1: The 50/10 Deep Work Cycle Without Phone',
        paragraphs: [
          'Top 100 rankers do not just count 14 hours sitting with a book open — they stack high-intensity 50-minute focus blocks with phone kept completely in another room.',
          'After 50 minutes of uninterrupted solving, close the book for 10 minutes and recall every key formula aloud on a blank rough sheet. Active recall doubles memory retention overnight.',
        ],
        illustrationUrl: makeStudyBlockDiagram(),
        illustrationCaption:
          'Figure 6.1 — The 3-Round JEE Exam Paper Strategy used by AIR < 100 rankers.',
      },
      {
        id: 'b6-p2',
        pageNumber: 2,
        heading: 'Lesson 2: Three-Round Paper Attempting Psychology',
        paragraphs: [
          'Round 1 (First 40 Min): Sweep all direct formula & 1-minute sure-shot questions across Chemistry, Physics, and Maths. This builds an unshakable confidence floor.',
          'Round 2 (Next 90 Min): Attack medium multi-concept questions you tagged during Round 1. Round 3 (Last 50 Min): Calmly crack high-weightage rank-decider problems without ego traps.',
        ],
      },
    ],
    practiceQuestions: [
      {
        id: 'b6-q1',
        prompt:
          'In the 3-Round exam strategy for AIR < 100, what should you target during Round 1 (first 40 minutes)?',
        options: [
          'The hardest calculus proof in the paper',
          'Direct formula & high-confidence sure-shot questions to build a safe score base',
          'Spending 15 minutes on one trapped question for ego',
          'Leaving Chemistry until the final 10 minutes',
        ],
        correctIndex: 1,
        explanation:
          'Clearing easy & direct questions first guarantees high accuracy and removes exam panic early.',
      },
    ],
  },
};

const WHAT_IF_SEED_MAP: Record<string, WhatIfBookSeed> = (() => {
  const map: Record<string, WhatIfBookSeed> = {};
  for (const seed of [
    ...IIT_JEE_WHAT_IF_BOOKS_A,
    ...IIT_JEE_WHAT_IF_BOOKS_B,
    ...IIT_JEE_WHAT_IF_BOOKS_C,
  ]) {
    map[seed.id] = seed;
  }
  return map;
})();

const WHAT_IF_BOOK_CONTENT_CACHE = new Map<string, BookReaderContentBundle>();

export function getBookReaderContent(params: {
  bookId?: string;
  title: string;
  author: string;
  category: string;
  summary: string;
  contentPreview: string;
  coverImages?: string[];
  storySections?: BookStorySection[];
  practiceQuestions?: BookPracticeQuestion[];
}): BookReaderContentBundle {
  if (params.storySections && params.storySections.length > 0) {
    return {
      sections: params.storySections,
      practiceQuestions: params.practiceQuestions ?? [],
    };
  }

  if (params.bookId && WHAT_IF_SEED_MAP[params.bookId]) {
    const cached = WHAT_IF_BOOK_CONTENT_CACHE.get(params.bookId);
    if (cached) return cached;

    const seed = WHAT_IF_SEED_MAP[params.bookId];
    const diagramUrl = buildWhatIfConceptSvg(seed);
    const bundle: BookReaderContentBundle = {
      sections: buildExpanded15Sections(seed, diagramUrl),
      practiceQuestions: seed.practiceQuestions,
    };
    WHAT_IF_BOOK_CONTENT_CACHE.set(params.bookId, bundle);
    return bundle;
  }

  if (params.bookId && BOOK_CONTENT_MAP[params.bookId]) {
    return BOOK_CONTENT_MAP[params.bookId];
  }

  // Automatic rich converter for remaining default books (7-10) & user-added books
  const extraSlide1 = params.coverImages?.[1] || params.coverImages?.[0];
  const extraSlide2 = params.coverImages?.[2] || params.coverImages?.[0];

  const autoSections: BookStorySection[] = [
    {
      id: 'auto-p1',
      pageNumber: 1,
      heading: `Part 1: ${params.title}`,
      paragraphs: [
        params.summary,
        params.contentPreview,
      ],
      illustrationUrl: extraSlide1,
      illustrationCaption: `Visual Reference — ${params.title} (${params.category})`,
    },
    {
      id: 'auto-p2',
      pageNumber: 2,
      heading: 'Part 2: Deep Study & Revision Takeaways',
      paragraphs: [
        `Author / Desk: ${params.author}. Read each concept slowly, underline critical traps, and apply the active recall cycle right after finishing this chapter.`,
        'Use the Audio + Background Play controls above to listen anytime, download the PDF copy for offline revision, and test yourself in Practice Mode.',
      ],
      illustrationUrl: extraSlide2,
      illustrationCaption: `Key Study Summary — ${params.author}`,
    },
  ];

  const autoQuestions: BookPracticeQuestion[] = [
    {
      id: 'auto-q1',
      prompt: `What is the primary focus of "${params.title}"?`,
      options: [
        params.category === 'IIT JEE'
          ? 'High-yield IIT JEE concept mastery and problem solving'
          : 'Mindset, consistency, and real topper inspiration',
        'Random trivia unrelated to exams',
        'Skipping revision and mock analysis',
        'Memorizing without understanding',
      ],
      correctIndex: 0,
      explanation: `${params.title} is crafted specifically for ${params.category} growth.`,
    },
    {
      id: 'auto-q2',
      prompt: 'Which study habit maximizes retention right after reading this book?',
      options: [
        'Active recall + solving practice questions immediately',
        'Closing the book without revising',
        'Checking social media between paragraphs',
        'Skipping all mistakes',
      ],
      correctIndex: 0,
      explanation: 'Active recall right after reading locks concepts into long-term memory.',
    },
  ];

  return {
    sections: autoSections,
    practiceQuestions: params.practiceQuestions?.length
      ? params.practiceQuestions
      : autoQuestions,
  };
}
