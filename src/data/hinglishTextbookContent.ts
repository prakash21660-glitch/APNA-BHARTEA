import { ChapterItem, SubjectSection } from '../types';

export type TextbookBlock =
  | {
      type: 'heading';
      number: string;
      title: string;
      englishSubtitle?: string;
    }
  | {
      type: 'paragraph';
      /** Supports **English Technical Term** inline bold highlighting */
      text: string;
    }
  | {
      type: 'definition';
      term: string;
      body: string;
    }
  | {
      type: 'formula';
      label: string;
      expression: string;
      notes: string[];
    }
  | {
      type: 'terms-table';
      title: string;
      rows: { englishTerm: string; hindiMeaning: string; symbol?: string }[];
    }
  | {
      type: 'steps';
      title: string;
      items: { title: string; detail: string }[];
    }
  | {
      type: 'note';
      tone: 'important' | 'trap' | 'tip';
      title: string;
      body: string;
    }
  | {
      type: 'example';
      number: string;
      problem: string;
      given: string;
      formulaUsed: string;
      steps: string[];
      answer: string;
    }
  | {
      type: 'check-question';
      id: string;
      number: string;
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }
  | {
      type: 'diagram';
      title: string;
      caption: string;
      nodes: { label: string; sub: string }[];
    }
  | {
      type: 'bullet-list';
      title: string;
      items: string[];
    };

export interface TextbookPage {
  pageNumber: number;
  runningLabel: string;
  blocks: TextbookBlock[];
}

export type TextbookExampleItem = Extract<TextbookBlock, { type: 'example' }>;

export interface TopicAskRevisionItem {
  id: string;
  topic: string;
  question: string;
  hint: string;
  writtenAnswer: string;
}

export interface TextbookDocument {
  id: string;
  subjectName: string;
  domain: SubjectSection['domain'];
  chapterId: string;
  chapterName: string;
  partNumber: string;
  partTitle: string;
  editionNote: string;
  quickFormula: string;
  pages: [TextbookPage, TextbookPage, TextbookPage];
  extraSolvedExamples: TextbookExampleItem[];
  topicAskRevision: TopicAskRevisionItem[];
}

function getCustomChapterPages(
  chapter: ChapterItem,
  partNumber: string,
  partTitle: string
): [TextbookPage, TextbookPage, TextbookPage] | null {
  if (chapter.id === 'phy11-01') {
    return [
      {
        pageNumber: 1,
        runningLabel: 'Concept Introduction & Fundamental Units',
        blocks: [
          {
            type: 'heading',
            number: `${partNumber}.1`,
            title: 'मौलिक परिचय (Basic Introduction)',
            englishSubtitle: 'Physical Quantities & Measurement',
          },
          {
            type: 'paragraph',
            text: 'भौतिक विज्ञान में किसी भी नियम को सही रूप से समझने के लिए **Physical Quantity** को मापना आवश्यक होता है। जिस गुण को किसी यंत्र या मानक की सहायता से मापा जा सके और संख्या में व्यक्त किया जा सके, उसे **Physical Quantity** कहते हैं। उदाहरण के लिए **Length**, **Mass**, **Time**, **Force** और **Energy** सभी मापे जा सकने वाले गुण हैं।',
          },
          {
            type: 'definition',
            term: 'Measurement & Unit',
            body: 'किसी अज्ञात **Physical Quantity** की तुलना एक निश्चित मानक (**Standard Unit**) से करने की प्रक्रिया को **Measurement** कहा जाता है। किसी भी मान को लिखते समय हमेशा दो भाग होते हैं: **Q = n × u**, जहाँ **n** एक **Numerical Value** है और **u** उसकी **Unit** है। यदि **Unit** छोटी होगी, तो **Numerical Value** उतनी ही बड़ी हो जाएगी (**n ∝ 1/u**)।',
          },
          {
            type: 'formula',
            label: 'Fundamental Relation of Measurement',
            expression: 'Q = n₁ u₁ = n₂ u₂   ⇒   n ∝ 1 / u',
            notes: [
              'Q = Physical Quantity (भौतिक राशि का वास्तविक परिमाण)',
              'n₁, n₂ = Numerical Values (अलग-अलग पद्धतियों में संख्यात्मक मान)',
              'u₁, u₂ = Units (जैसे metre और centimetre)',
            ],
          },
          {
            type: 'heading',
            number: `${partNumber}.2`,
            title: 'मूल और व्युत्पन्न राशियाँ',
            englishSubtitle: 'Fundamental & Derived Quantities',
          },
          {
            type: 'paragraph',
            text: '**SI System** में कुल सात **Fundamental Quantities** मानी गई हैं जो एक-दूसरे पर निर्भर नहीं करतीं। बाकी सभी राशियाँ जैसे **Velocity**, **Acceleration**, **Force** और **Pressure** इन्हीं मूल राशियों से मिलकर बनती हैं, इसलिए उन्हें **Derived Quantities** कहते हैं।',
          },
          {
            type: 'terms-table',
            title: 'मुख्य English Technical Terms और उनका सरल अर्थ',
            rows: [
              { englishTerm: 'Dimension', hindiMeaning: 'मूल राशियों पर लगाई गई घातें (Powers)', symbol: '[Mᵃ Lᵇ Tᶜ]' },
              { englishTerm: 'SI Unit', hindiMeaning: 'अंतर्राष्ट्रीय मानक मात्रक प्रणाली', symbol: 'm, kg, s' },
              { englishTerm: 'Homogeneity Principle', hindiMeaning: 'समीकरण के दोनों पक्षों की Dimension समान होना', symbol: '[LHS] = [RHS]' },
              { englishTerm: 'Significant Figures', hindiMeaning: 'मापन के सभी विश्वसनीय और अंतिम अनुमानित अंक', symbol: 'S.F.' },
              { englishTerm: 'Least Count', hindiMeaning: 'किसी मापक यंत्र द्वारा मापा जा सकने वाला सबसे छोटा मान', symbol: 'L.C.' },
            ],
          },
          {
            type: 'bullet-list',
            title: `${partTitle} में आप क्या सीखेंगे?`,
            items: [
              'किसी भी **Physical Formula** का **Dimensional Formula** आसानी से निकालना।',
              '**Principle of Homogeneity** से किसी समीकरण की सही-गलत जाँच करना।',
              '**Percentage Error** और **Error Propagation** के प्रश्न कम समय में हल करना।',
              '**IIT JEE** परीक्षा में बार-बार आने वाली इकाई और त्रुटि संबंधी सावधानियाँ।',
            ],
          },
        ],
      },
      {
        pageNumber: 2,
        runningLabel: 'Dimensional Analysis & Error Propagation',
        blocks: [
          {
            type: 'heading',
            number: `${partNumber}.3`,
            title: 'विमीय विश्लेषण के नियम',
            englishSubtitle: 'Principle of Homogeneity & Applications',
          },
          {
            type: 'paragraph',
            text: 'भौतिकी के किसी भी वैध समीकरण में केवल वही राशियाँ आपस में जोड़ी या घटाई जा सकती हैं जिनकी **Dimensions** बिल्कुल समान हों। यही नियम **Principle of Homogeneity** कहलाता है। इसके कारण हम बिना लंबी गणना किए कई **JEE** विकल्प तुरंत हटा सकते हैं।',
          },
          {
            type: 'diagram',
            title: 'Dimensional Analysis का 4-Step Flow',
            caption: 'किसी भी जटिल सूत्र की जाँच या निर्माण इसी क्रम में करें।',
            nodes: [
              { label: 'Step 1: Identify', sub: 'सभी Physical Terms पहचानें' },
              { label: 'Step 2: Write [M L T]', sub: 'Fundamental Powers लिखें' },
              { label: 'Step 3: Equate', sub: 'LHS व RHS की घात बराबर करें' },
              { label: 'Step 4: Solve', sub: 'Unknown Exponent निकालें' },
            ],
          },
          {
            type: 'formula',
            label: 'Error Propagation (त्रुटि संचरण सूत्र)',
            expression: 'If  Z = Aᵖ · Bᵠ / Cʳ   ⇒   (ΔZ / Z)ₘₐₓ = |p|(ΔA/A) + |q|(ΔB/B) + |r|(ΔC/C)',
            notes: [
              'Division (भाग) होने पर भी Maximum Error हमेशा जुड़ता है, घटता कभी नहीं।',
              'Percentage Error निकालने के लिए दोनों पक्षों में 100% से गुणा करें।',
              'किसी Constant (जैसे 4/3 या π) की Percentage Error हमेशा शून्य होती है।',
            ],
          },
          {
            type: 'heading',
            number: `${partNumber}.4`,
            title: 'अक्सर होने वाली परीक्षा गलतियाँ',
            englishSubtitle: 'Common Mistakes & Limitations',
          },
          {
            type: 'note',
            tone: 'trap',
            title: 'सावधानी (Exam Trap)',
            body: '**Dimensional Consistency** सही होने का मतलब यह नहीं है कि सूत्र पूरी तरह सही है। उदाहरण के लिए **Kinetic Energy** के सूत्र **(1/2)mv²** और **mv²** दोनों की **Dimension [M L² T⁻²]** होती है, लेकिन बिना **Dimensionless Constant** की जानकारी के सही गुणांक नहीं पता चलता।',
          },
          {
            type: 'steps',
            title: 'अन्य आवश्यक नियम जो हमेशा याद रखें',
            items: [
              {
                title: 'Trigonometric & Exponential Functions',
                detail: '**sin(θ)**, **cos(θ)**, **log(x)** और **eˣ** के अंदर लिखी पूरी राशि और उसका परिणाम हमेशा **Dimensionless [M⁰ L⁰ T⁰]** होता है।',
              },
              {
                title: 'Same Dimension ≠ Same Quantity',
                detail: '**Work** और **Torque** दोनों की **Dimension [M L² T⁻²]** है, पर **Work** एक **Scalar Quantity** है और **Torque** एक **Vector Quantity** है।',
              },
              {
                title: 'Addition/Subtraction Error Rule',
                detail: 'यदि **Z = A + B** या **Z = A − B** हो, तो **Absolute Error** हमेशा जुड़ती है: **ΔZ = ΔA + ΔB**।',
              },
            ],
          },
          {
            type: 'note',
            tone: 'tip',
            title: 'Quick Trick for JEE',
            body: 'जब किसी प्रश्न में **Percentage Error** **5%** से कम दी हो, तो सीधे **Power Rule (ΔZ/Z = p·ΔA/A)** लगाएँ। लेकिन यदि त्रुटि बहुत बड़ी (जैसे **20% या 50%**) हो, तो **Power Rule** न लगाकर सीधे **Final − Initial / Initial × 100** से सटीक मान निकालें।',
          },
        ],
      },
      {
        pageNumber: 3,
        runningLabel: 'Solved Examples, Concept Check & Summary',
        blocks: [
          {
            type: 'heading',
            number: `${partNumber}.5`,
            title: 'हल सहित उदाहरण (Solved Examples)',
            englishSubtitle: 'Step-by-Step Classroom Practice',
          },
          {
            type: 'example',
            number: '01',
            problem: '**Planck’s Constant (h)** का **Dimensional Formula** ज्ञात कीजिए।',
            given: 'Energy और Frequency के बीच संबंध: E = hν',
            formulaUsed: '[h] = [E] / [ν]',
            steps: [
              '**Energy (E)** का विमीय सूत्र लिखें: [E] = [M L² T⁻²]',
              '**Frequency (ν = 1/T)** का विमीय सूत्र लिखें: [ν] = [T⁻¹]',
              'दोनों का अनुपात निकालें: [h] = [M L² T⁻²] / [T⁻¹]',
              'घातों को सरल करने पर हमें **M¹, L², T⁻¹** प्राप्त होता है।',
            ],
            answer: '[M L² T⁻¹]',
          },
          {
            type: 'example',
            number: '02',
            problem: 'यदि किसी गोले की **Radius (R)** मापने में **Percentage Error** **1.5%** है, तो उसके **Volume (V)** में अधिकतम **Percentage Error** क्या होगी?',
            given: 'ΔR / R × 100% = 1.5%',
            formulaUsed: 'V = (4/3)πR³  ⇒  ΔV/V = 3 × (ΔR/R)',
            steps: [
              'नियतांक **(4/3)π** का कोई **Error** योगदान नहीं होता।',
              '**Radius (R)** की घात **3** है, इसलिए प्रतिशत त्रुटि 3 से गुणा होगी।',
              'ΔV / V × 100% = 3 × 1.5% = 4.5%।',
            ],
            answer: '4.5%',
          },
          {
            type: 'heading',
            number: `${partNumber}.6`,
            title: 'स्वयं जांचें (Quick Concept Check)',
            englishSubtitle: 'Test Your Understanding',
          },
          {
            type: 'check-question',
            id: 'phy11-01-chk1',
            number: 'Q1',
            question: 'समीकरण v = u + at में **Dimension** के अनुसार कौन-सा कथन सही है?',
            options: [
              '[v], [u] और [at] तीनों समान हैं',
              'केवल [v] और [u] समान हैं',
              '[a] और [t] की Dimension समान है',
              'यह नियम केवल SI Unit में नहीं लगता',
            ],
            correctIndex: 0,
            explanation: '**Principle of Homogeneity** के अनुसार समीकरण के सभी जोड़े गए पदों (**v**, **u** और **at**) की **Dimension [L T⁻¹]** समान होनी चाहिए।',
          },
          {
            type: 'note',
            tone: 'important',
            title: 'इस भाग का मुख्य निष्कर्ष (Key Takeaways)',
            body: '1) **Q = n·u** से इकाई परिवर्तन तुरंत करें। 2) किसी भी सूत्र में जुड़ने/घटने वाले पदों की **Dimension** समान होती है। 3) **Maximum Error** निकालते समय हर पद की **Fractional Error** धनात्मक रूप में जुड़ती है। अगले स्तर पर जाने के लिए ऊपर के मेनू से **TEXT BOOK SUMMARY** या **QUESTION PRACTICE** खोलें।',
          },
        ],
      },
    ];
  }

  return null;
}

function buildGenericHinglishPages(
  subject: SubjectSection,
  chapter: ChapterItem,
  partNumber: string,
  partTitle: string
): [TextbookPage, TextbookPage, TextbookPage] {
  const topicA = chapter.keyTopics[0] || partTitle;
  const topicB = chapter.keyTopics[1] || `${chapter.name} Applications`;
  const topicC = chapter.keyTopics[2] || 'Numerical Problem Solving';
  const topicD = chapter.keyTopics[3] || 'Special Cases & Boundary Rules';

  const domainHindi =
    subject.domain === 'physics'
      ? 'भौतिक विज्ञान'
      : subject.domain === 'chemistry'
        ? 'रसायन विज्ञान'
        : 'गणित';

  const domainPrinciple =
    subject.domain === 'physics'
      ? 'Physical Laws, Vector Direction और Dimensional Consistency'
      : subject.domain === 'chemistry'
        ? 'Molecular Structure, Thermodynamic Feasibility और Reaction Mechanism'
        : 'Algebraic Identities, Domain Constraints और Boundary Conditions';

  const domainTrap =
    subject.domain === 'physics'
      ? 'प्रश्न हल करते समय **Sign Convention**, **SI Units** और **Reference Frame** की जाँच किए बिना सूत्र न लगाएँ। अधिकतर **Negative Marking** इसी छोटी गलती के कारण होती है।'
      : subject.domain === 'chemistry'
        ? 'किसी भी **Reaction** या **Equilibrium** में **Standard Conditions**, **Exceptions** और **Limiting Reagent** को अनदेखा न करें। हमेशा **Stoichiometric Coefficients** पहले जाँचें।'
        : 'हल निकालने के बाद हर **Solution** को मूल समीकरण के **Domain** और **Boundary Conditions** में रखकर दोबारा जाँचें ताकि **Extraneous Roots** बाहर निकल सकें।';

  const sampleQ = chapter.questions[0];

  const page1: TextbookPage = {
    pageNumber: 1,
    runningLabel: `${partTitle} · Foundation & Core Terms`,
    blocks: [
      {
        type: 'heading',
        number: `${partNumber}.1`,
        title: `${partTitle} — आधारभूत समझ`,
        englishSubtitle: `${subject.name} · ${chapter.name}`,
      },
      {
        type: 'paragraph',
        text: `${domainHindi} के अध्याय **${chapter.name}** में **${partTitle}** एक महत्वपूर्ण आधारशिला है। इस पुस्तक-भाग की खास बात यह है कि सभी **Technical Terms** को **English** में स्पष्ट रखा गया है, जबकि उन्हें समझाने वाले सहायक शब्द सरल हिंदी में हैं ताकि पढ़ते समय हर अवधारणा तुरंत मन में बैठ जाए।`,
      },
      {
        type: 'definition',
        term: `Core Principle of ${topicA}`,
        body: `**${chapter.name}** को पूरी पकड़ के साथ सीखने के लिए **${topicA}** और **${topicB}** के आपसी संबंध को समझना ज़रूरी है। किसी भी मानक प्रश्न में पहले **${domainPrinciple}** को पहचानें और फिर सही **Mathematical Relation** का उपयोग करें।`,
      },
      {
        type: 'formula',
        label: `Key Chapter Relation · ${chapter.name}`,
        expression: chapter.quickFormula,
        notes: [
          `यह मुख्य संबंध **${partTitle}** के मानक और **IIT JEE** प्रश्नों में सीधे प्रयुक्त होता है।`,
          `गणना शुरू करने से पहले प्रत्येक **Variable** की **Unit**, चिह्न और मानक सीमा स्पष्ट लिख लें।`,
          `यदि प्रश्न में विशेष शर्त (**Special Case**) दी हो, तो समीकरण को सरल रूप में बदलकर हल करें।`,
        ],
      },
      {
        type: 'heading',
        number: `${partNumber}.2`,
        title: 'आवश्यक तकनीकी शब्दावली',
        englishSubtitle: 'Key English Terms & Simple Hindi Meaning',
      },
      {
        type: 'terms-table',
        title: 'इस भाग के प्रमुख शब्द (Concept Glossary)',
        rows: [
          { englishTerm: topicA, hindiMeaning: 'इस अध्याय का प्राथमिक आधारभूत सिद्धांत', symbol: 'Core' },
          { englishTerm: topicB, hindiMeaning: 'मुख्य सिद्धांत का व्यावहारिक विस्तार', symbol: 'App' },
          { englishTerm: topicC, hindiMeaning: 'संख्यात्मक व विश्लेषणात्मक प्रश्न हल करने की विधि', symbol: 'Num' },
          { englishTerm: 'Boundary Condition', hindiMeaning: 'वह सीमा जहाँ सूत्र या नियम वैध रहता है', symbol: 'Limit' },
        ],
      },
      {
        type: 'bullet-list',
        title: 'अध्ययन लक्ष्य (Learning Objectives)',
        items: [
          `**${topicA}** की सटीक परिभाषा और उसका व्यावहारिक अर्थ समझना।`,
          `**${chapter.quickFormula}** को अलग-अलग परिस्थितियों में सही तरीके से लागू करना।`,
          `**${topicB}** से जुड़े **JEE Main** व **Advanced** स्तर के प्रश्नों का विश्लेषण करना।`,
          `समान्य परीक्षा गलतियों से बचकर अपनी **Accuracy** और गति बढ़ाना।`,
        ],
      },
    ],
  };

  const page2: TextbookPage = {
    pageNumber: 2,
    runningLabel: `${partTitle} · Deep Concept & Problem Strategy`,
    blocks: [
      {
        type: 'heading',
        number: `${partNumber}.3`,
        title: 'गहन विश्लेषण एवं कार्यप्रणाली',
        englishSubtitle: 'Step-by-Step Analytical Method',
      },
      {
        type: 'paragraph',
        text: `जब किसी अध्याय में **${topicA}** से आगे बढ़कर **${topicB}** और **${topicC}** के प्रश्न आते हैं, तो केवल सूत्र रट लेना काफी नहीं होता। हमें यह समझना चाहिए कि किस **Physical / Logical Assumption** पर वह सूत्र आधारित है और किस स्थिति में उसमें परिवर्तन करना पड़ता है।`,
      },
      {
        type: 'diagram',
        title: `${chapter.name} — मानक प्रश्न हल करने का क्रम`,
        caption: 'कठिन प्रश्नों को भी इसी 4-चरण रणनीति से आसान बनाएँ।',
        nodes: [
          { label: '1. Read Data', sub: 'Given Values और शर्तें लिखें' },
          { label: '2. Select Law', sub: `${topicA} पहचानें` },
          { label: '3. Apply Relation', sub: 'सही सूत्र और Sign लगाएँ' },
          { label: '4. Verify Result', sub: 'Unit और Limit जांचें' },
        ],
      },
      {
        type: 'steps',
        title: 'महत्वपूर्ण उप-विषयों की व्याख्या',
        items: [
          {
            title: `Stage A · ${topicA}`,
            detail: `यह **${partTitle}** की नींव है। प्रश्न पढ़ते ही सबसे पहले पहचानें कि दी गई जानकारी **${topicA}** की किस परिभाषा से सीधे जुड़ती है।`,
          },
          {
            title: `Stage B · ${topicB}`,
            detail: `मूल समीकरण बन जाने के बाद **${topicB}** की सहायता से अज्ञात राशि (**Unknown Variable**) को सरल रूप में अलग करें।`,
          },
          {
            title: `Stage C · ${topicD}`,
            detail: `**Extreme Values** (जैसे शून्य, अनंत या अधिकतम/न्यूनतम स्थिति) रखकर यह जाँचें कि उत्तर तार्किक रूप से सही है या नहीं।`,
          },
        ],
      },
      {
        type: 'note',
        tone: 'trap',
        title: 'सावधानी (Common Exam Trap)',
        body: domainTrap,
      },
      {
        type: 'note',
        tone: 'tip',
        title: 'स्मार्ट रिवीज़न टिप (Smart Study Tip)',
        body: `इस पृष्ठ को पढ़ने के बाद **${chapter.quickFormula}** को अपनी कॉपी में बिना देखे लिखकर जाँचें और उसके साथ दो सबसे महत्वपूर्ण **Conditions** अवश्य नोट करें।`,
      },
    ],
  };

  const page3: TextbookPage = {
    pageNumber: 3,
    runningLabel: `${partTitle} · Worked Example & Self Check`,
    blocks: [
      {
        type: 'heading',
        number: `${partNumber}.4`,
        title: 'हल सहित उदाहरण (Worked Example)',
        englishSubtitle: 'Guided Application of Concepts',
      },
      {
        type: 'example',
        number: '01',
        problem: sampleQ
          ? sampleQ.prompt
          : `**${chapter.name}** में **${topicA}** और **${topicB}** के बीच मुख्य संबंध स्थापित करते हुए मानक समीकरण का चयन कीजिए।`,
        given: sampleQ
          ? `अध्याय: ${chapter.name} · विषय: ${subject.name} · Hint: ${sampleQ.formulaHint}`
          : `अध्याय: ${chapter.name} · मुख्य सूत्र: ${chapter.quickFormula}`,
        formulaUsed: sampleQ ? sampleQ.formulaHint : chapter.quickFormula,
        steps: sampleQ
          ? [
              'प्रश्न में पूछी गई मुख्य **Technical Quantity** और दी गई शर्त को ध्यान से पढ़ें।',
              `दिए गए संबंध **${sampleQ.formulaHint}** को मानक रूप में लिखें।`,
              sampleQ.explanation,
              'अंत में चारों विकल्पों की **Units**, चिह्न और तार्किक संगति से मिलान करें।',
            ]
          : [
              `पहले **${topicA}** की मूल परिभाषा और नियम लिखें।`,
              `मुख्य संबंध **${chapter.quickFormula}** में दिए गए मान सावधानी से रखें।`,
              'बीजगणितीय सरलीकरण के बाद **Final Answer** की जाँच **Boundary Conditions** पर करें।',
            ],
        answer: sampleQ
          ? sampleQ.options[sampleQ.correctIndex]
          : `${chapter.quickFormula} (सही मानक संबंध)`,
      },
      {
        type: 'heading',
        number: `${partNumber}.5`,
        title: 'स्वयं जांचें (Quick Concept Check)',
        englishSubtitle: 'Check Your Recall Before Moving Ahead',
      },
      ...(sampleQ
        ? [
            {
              type: 'check-question' as const,
              id: `${chapter.id}-part-${partNumber}-chk1`,
              number: 'Q1',
              question: sampleQ.prompt,
              options: [...sampleQ.options],
              correctIndex: sampleQ.correctIndex,
              explanation: `${sampleQ.explanation} (यह **${chapter.name}** के मुख्य सिद्धांत पर आधारित है।)`,
            },
          ]
        : []),
      {
        type: 'heading',
        number: `${partNumber}.6`,
        title: 'सारांश और अगला कदम',
        englishSubtitle: 'Summary & Next Study Action',
      },
      {
        type: 'bullet-list',
        title: `${partTitle} के मुख्य निष्कर्ष`,
        items: [
          `**मुख्य सिद्धांत:** ${topicA} इस पूरे भाग का केंद्रबिंदु है।`,
          `**मुख्य सूत्र:** ${chapter.quickFormula}`,
          `**व्यावहारिक उपयोग:** ${topicB} एवं ${topicC} के प्रश्नों में क्रमिक दृष्टिकोण अपनाएँ।`,
          `**ऑफ़लाइन अध्ययन:** ऊपर दिए **Offline** आइकन से यह पुस्तक केवल ऐप के अंदर सेव रहेगी ताकि बिना इंटरनेट भी पढ़ सकें।`,
        ],
      },
      {
        type: 'note',
        tone: 'important',
        title: 'अगला कदम (Continue Learning)',
        body: 'ऊपर **Top Navigation Bar** में दिए श्रेणी आइकन (**Category Menu**) पर टैप करके आप सीधे **TEXT BOOK SUMMARY**, **ASK REVISION** या **QUESTION PRACTICE** में जा सकते हैं।',
      },
    ],
  };

  return [page1, page2, page3];
}

function buildExtraSolvedExamples(
  subject: SubjectSection,
  chapter: ChapterItem,
  partTitle: string
): TextbookExampleItem[] {
  if (chapter.id === 'phy11-01') {
    return [
      {
        type: 'example',
        number: 'E1',
        problem:
          'यदि **Energy (E)**, **Velocity (v)** और **Time (T)** को **Fundamental Quantities** मान लिया जाए, तो **Surface Tension (S)** का **Dimensional Formula** ज्ञात कीजिए।',
        given: 'S = Force / Length = Energy / Area  ⇒  [S] = [Eᵃ vᵇ Tᶜ]',
        formulaUsed: '[S] = [M L⁰ T⁻²],  [E] = [M L² T⁻²],  [v] = [L T⁻¹],  [T] = [T]',
        steps: [
          'दोनों पक्षों के **Dimensions** लिखें: [M L⁰ T⁻²] = [M L² T⁻²]ᵃ · [L T⁻¹]ᵇ · [T]ᶜ',
          '**M** की घात बराबर करें: a = 1',
          '**L** की घात बराबर करें: 2a + b = 0  ⇒  b = −2',
          '**T** की घात बराबर करें: −2a − b + c = −2  ⇒  −2 + 2 + c = −2  ⇒  c = −2',
        ],
        answer: '[E¹ v⁻² T⁻²]',
      },
      {
        type: 'example',
        number: 'E2',
        problem:
          'समीकरण **P = (a − t²) / (bx)** में **P** दाब (**Pressure**), **x** दूरी (**Distance**) और **t** समय (**Time**) है। **a/b** का **Dimensional Formula** ज्ञात कीजिए।',
        given: 'Principle of Homogeneity से [a] = [t²]',
        formulaUsed: '[P] = [t²] / ([b][x])  ⇒  [b] = [t²] / ([P][x])',
        steps: [
          'चूँकि **a − t²** घटाया गया है, इसलिए **[a] = [T²]**।',
          '**[P] = [M L⁻¹ T⁻²]** और **[x] = [L]** रखने पर **[b] = [T²] / ([M L⁻¹ T⁻²][L]) = [M⁻¹ L⁰ T⁴]**।',
          'अब अनुपात निकालें: **[a / b] = [T²] / [M⁻¹ T⁴] = [M¹ L⁰ T⁻²]**।',
        ],
        answer: '[M L⁰ T⁻²]',
      },
      {
        type: 'example',
        number: 'E3',
        problem:
          'किसी **Physical Quantity** **Z = A² B^(1/2) / (C D³)** में **A, B, C, D** की **Percentage Errors** क्रमशः **1%, 2%, 3%** और **4%** हैं। **Z** में अधिकतम **Percentage Error** निकालें।',
        given: '%ΔA = 1%, %ΔB = 2%, %ΔC = 3%, %ΔD = 4%',
        formulaUsed: '%ΔZ = 2(%ΔA) + (1/2)(%ΔB) + 1(%ΔC) + 3(%ΔD)',
        steps: [
          'सभी घातांकों को धनात्मक (**Positive Magnitude**) रूप में जोड़ें।',
          '%ΔZ = 2(1) + 0.5(2) + 1(3) + 3(4)',
          '%ΔZ = 2 + 1 + 3 + 12 = 18%।',
        ],
        answer: '18%',
      },
    ];
  }

  const topicA = chapter.keyTopics[0] || partTitle;
  const topicB = chapter.keyTopics[1] || `${chapter.name} Relations`;
  const extraQuestions = chapter.questions.slice(0, 3);

  const mapped: TextbookExampleItem[] = extraQuestions.map((q, i) => ({
    type: 'example',
    number: `E${i + 1}`,
    problem: q.prompt,
    given: `अध्याय: ${chapter.name} (${subject.name}) · Hint: ${q.formulaHint}`,
    formulaUsed: q.formulaHint || chapter.quickFormula,
    steps: [
      `सबसे पहले प्रश्न में दिए गए **${topicA}** संबंधित मान और शर्तें स्पष्ट लिखें।`,
      `मानक सूत्र **${q.formulaHint || chapter.quickFormula}** को लागू करें।`,
      q.explanation,
      'प्राप्त मान की **Unit**, चिह्न और विकल्प से अंतिम तुलना करें।',
    ],
    answer: q.options[q.correctIndex],
  }));

  while (mapped.length < 3) {
    const idx = mapped.length + 1;
    mapped.push({
      type: 'example',
      number: `E${idx}`,
      problem:
        idx === 2
          ? `**${chapter.name}** में **${topicB}** का उपयोग करते हुए यदि किसी मुख्य राशि को दोगुना कर दिया जाए, तो **${chapter.quickFormula}** के अनुसार परिणाम पर क्या प्रभाव पड़ता है?`
          : `**${partTitle}** से संबंधित किसी **JEE Main** प्रश्न में **${chapter.quickFormula}** को किस क्रम में लागू करना सबसे सुरक्षित होता है?`,
      given: `मुख्य नियम: ${chapter.quickFormula} · अध्याय: ${chapter.name}`,
      formulaUsed: chapter.quickFormula,
      steps: [
        `Step 1: **${topicA}** की मूल परिभाषा के आधार पर सभी **Known Variables** सूचीबद्ध करें।`,
        `Step 2: मानक संबंध **${chapter.quickFormula}** को **Proportional Form** या सीधे समीकरण के रूप में लिखें।`,
        `Step 3: नई शर्त (**Condition**) रखकर पुराने और नए मान का अनुपात निकालें।`,
        `Step 4: **Boundary Case** और मात्रक की जाँच कर अंतिम उत्तर सुनिश्चित करें।`,
      ],
      answer:
        idx === 2
          ? `${chapter.quickFormula} के अनुसार घात (**Power**) के अनुपात में परिवर्तन होगा।`
          : 'Given → Standard Law → Substitution → Unit & Sign Verification',
    });
  }

  return mapped;
}

function buildTopicAskRevisionItems(
  subject: SubjectSection,
  chapter: ChapterItem,
  partNumber: string,
  partTitle: string
): TopicAskRevisionItem[] {
  if (chapter.id === 'phy11-01') {
    return [
      {
        id: 'phy11-01-rev-1',
        topic: 'Physical Quantity & Measurement',
        question:
          '**Measurement** का मूल समीकरण **Q = n × u** क्या बताता है? अगर **Unit (u)** छोटी हो जाए तो **Numerical Value (n)** पर क्या असर पड़ेगा?',
        hint: 'n और u के बीच व्युत्क्रमानुपाती (Inverse) संबंध सोचिए।',
        writtenAnswer:
          'किसी **Physical Quantity** का वास्तविक मान (**Q**) हमेशा स्थिर रहता है। इसलिए **n₁u₁ = n₂u₂** या **n ∝ 1/u** होता है। उदाहरण: **1 m = 100 cm** — यहाँ मात्रक (**cm**) छोटा होने पर संख्यात्मक मान (**100**) बड़ा हो जाता है।',
      },
      {
        id: 'phy11-01-rev-2',
        topic: 'Fundamental & Derived Quantities',
        question:
          '**Fundamental Quantity** और **Derived Quantity** में क्या अंतर है? **SI System** में कितनी मूल राशियाँ होती हैं?',
        hint: 'जो राशियाँ स्वतंत्र हैं बनाम जो दूसरों से बनती हैं।',
        writtenAnswer:
          '**SI System** में कुल **7 Fundamental Quantities** हैं (Length, Mass, Time, Electric Current, Temperature, Luminous Intensity, Amount of Substance) जो एक-दूसरे पर निर्भर नहीं करतीं। इनसे मिलकर बनने वाली राशियाँ जैसे **Velocity**, **Force**, **Pressure** **Derived Quantities** कहलाती हैं।',
      },
      {
        id: 'phy11-01-rev-3',
        topic: 'Principle of Homogeneity',
        question:
          '**Principle of Homogeneity** क्या कहता है? क्या **sin(θ)** या **eˣ** के अंदर **Dimension** वाली राशि लिखी जा सकती है?',
        hint: 'समीकरण में जुड़ने वाले पदों की तुलना कीजिए।',
        writtenAnswer:
          'इस नियम के अनुसार किसी भी सही भौतिक समीकरण में जुड़ने या घटने वाले सभी पदों और **LHS/RHS** की **Dimensions** बिल्कुल समान होनी चाहिए। **sin(θ)**, **cos(θ)**, **log(x)** और **eˣ** हमेशा **Dimensionless [M⁰ L⁰ T⁰]** होते हैं और उनके अंदर की राशि भी विमाहीन होती है।',
      },
      {
        id: 'phy11-01-rev-4',
        topic: 'Limitations of Dimensional Analysis',
        question:
          'अगर किसी सूत्र की **Dimension** सही है, तो क्या यह गारंटी है कि वह सूत्र 100% सही है? एक उदाहरण दें।',
        hint: 'Dimensionless Constant जैसे 1/2 या π के बारे में सोचें।',
        writtenAnswer:
          'नहीं। **Dimensional Analysis** से **Dimensionless Constant** (जैसे 1/2, 2, π) की जानकारी नहीं मिलती। जैसे **Kinetic Energy** के लिए **(1/2)mv²** और **mv²** दोनों की **Dimension [M L² T⁻²]** समान है, फिर भी सही सूत्र **(1/2)mv²** ही है।',
      },
      {
        id: 'phy11-01-rev-5',
        topic: 'Error Propagation',
        question:
          'यदि **Z = Aᵖ / Bᵠ** हो, तो **B** हर (Denominator) में होने के बाद भी **Maximum Percentage Error** निकालते समय उसकी त्रुटि जुड़ती है या घटती है?',
        hint: 'हमेशा Worst Case (सबसे बड़ी संभव त्रुटि) लिया जाता है।',
        writtenAnswer:
          'हमेशा **जुड़ती है**। अधिकतम त्रुटि के लिए सभी घातांक धनात्मक लिए जाते हैं: **(ΔZ/Z)ₘₐₓ = |p|(ΔA/A) + |q|(ΔB/B)**। भाग (Division) होने पर भी त्रुटियाँ कभी नहीं घटतीं।',
      },
    ];
  }

  const topics =
    chapter.keyTopics.length > 0
      ? chapter.keyTopics
      : [partTitle, `${chapter.name} Core Rule`, 'Applications & Special Cases'];

  const items: TopicAskRevisionItem[] = topics.map((topic, idx) => ({
    id: `${chapter.id}-p${partNumber}-rev-${idx + 1}`,
    topic,
    question: `**${chapter.name}** में **${topic}** का मुख्य सिद्धांत क्या है और इसे प्रश्न हल करते समय कब उपयोग किया जाता है?`,
    hint: `संकेत सूत्र: ${chapter.quickFormula}`,
    writtenAnswer: `**${topic}** इस अध्याय (**${subject.name} · ${chapter.name}**) का महत्वपूर्ण आधार है। जब भी प्रश्न में इससे जुड़ी शर्त (**Condition**) आए, तो सबसे पहले मूल नियम लिखें, फिर **${chapter.quickFormula}** से जोड़कर मानक मात्रक और चिह्न (**Sign Convention**) सहित गणना करें।`,
  }));

  // Append chapter question-answer format items if present
  chapter.questions.forEach((q, qIdx) => {
    items.push({
      id: `${chapter.id}-p${partNumber}-revq-${qIdx + 1}`,
      topic: `Exam Recall Q${qIdx + 1}`,
      question: q.prompt,
      hint: `Formula Hint: ${q.formulaHint}`,
      writtenAnswer: `**सही उत्तर:** ${q.options[q.correctIndex]} — ${q.explanation}`,
    });
  });

  return items;
}

export function buildHinglishTextbookDocument(
  subject: SubjectSection,
  chapter: ChapterItem,
  partId: string,
  partNumber: string,
  partTitle: string
): TextbookDocument {
  const customPages = getCustomChapterPages(chapter, partNumber, partTitle);
  const pages =
    customPages ||
    buildGenericHinglishPages(subject, chapter, partNumber, partTitle);

  return {
    id: `${subject.id}::${chapter.id}::${partId}::v2`,
    subjectName: subject.name,
    domain: subject.domain,
    chapterId: chapter.id,
    chapterName: chapter.name,
    partNumber,
    partTitle,
    editionNote: 'BHARTEA Hinglish Edition · English Technical Terms',
    quickFormula: chapter.quickFormula,
    pages,
    extraSolvedExamples: buildExtraSolvedExamples(subject, chapter, partTitle),
    topicAskRevision: buildTopicAskRevisionItems(
      subject,
      chapter,
      partNumber,
      partTitle
    ),
  };
}
