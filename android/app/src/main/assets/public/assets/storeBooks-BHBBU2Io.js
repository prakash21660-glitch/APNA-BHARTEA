import{t as e}from"./books-catalog-a-CXPk_2V6.js";import{t}from"./books-catalog-b-D131p9ax.js";import{t as n}from"./books-catalog-c-DyTdBAC-.js";var r=`Noto Sans Devanagari, Kohinoor Devanagari, Nirmala UI, Mangal, sans-serif`;function i(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&apos;`)}function a(e,t,n){let r=e.trim().split(/\s+/),i=[],a=``;for(let e of r){let r=a?`${a} ${e}`:e;if(r.length<=t)a=r;else if(a&&i.push(a),a=e,i.length>=n)break}return a&&i.length<n&&i.push(a),i}function o(e){let{diagram:t,primaryColor:n,secondaryColor:o,accentColor:s}=e,c=a(t.leftPoints[0],26,2),l=a(t.leftPoints[1],26,2),u=a(t.rightPoints[0],26,2),d=a(t.rightPoints[1],26,2),f=a(`जीवन में उपयोग: ${t.lifeTakeaway}`,66,2),p=`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310" viewBox="0 0 640 310">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${o}"/>
        <stop offset="100%" stop-color="#090D16"/>
      </linearGradient>
    </defs>
    <rect width="640" height="310" rx="16" fill="url(#bg)"/>
    <rect x="18" y="14" width="604" height="282" rx="14" fill="#0B1120" fill-opacity="0.74" stroke="${s}" stroke-opacity="0.45" stroke-width="1.5"/>
    <rect x="34" y="26" width="236" height="22" rx="11" fill="${n}" fill-opacity="0.35" stroke="${s}" stroke-opacity="0.65"/>
    <text x="152" y="41" text-anchor="middle" fill="${s}" font-family="${r}" font-size="10.5" font-weight="800">${i(t.badge)}</text>
    <text x="34" y="70" fill="#FFFFFF" font-family="${r}" font-size="14" font-weight="800">${i(t.headline.slice(0,66))}</text>
    <rect x="34" y="86" width="248" height="134" rx="12" fill="${n}" fill-opacity="0.22" stroke="${s}" stroke-opacity="0.45"/>
    <text x="48" y="110" fill="${s}" font-family="${r}" font-size="12" font-weight="800">${i(t.leftTitle.slice(0,30))}</text>
    <text x="48" y="135" fill="#E2E8F0" font-family="${r}" font-size="11" font-weight="600">• ${i(c[0]||``)}</text>
    ${c[1]?`<text x="58" y="151" fill="#E2E8F0" font-family="${r}" font-size="11" font-weight="600">${i(c[1])}</text>`:``}
    <text x="48" y="176" fill="#CBD5E1" font-family="${r}" font-size="11" font-weight="600">• ${i(l[0]||``)}</text>
    ${l[1]?`<text x="58" y="192" fill="#CBD5E1" font-family="${r}" font-size="11" font-weight="600">${i(l[1])}</text>`:``}
    <path d="M292 152 L344 152" stroke="${s}" stroke-width="3.5" stroke-linecap="round"/>
    <polygon points="342,145 356,152 342,159" fill="${s}"/>
    <text x="322" y="138" text-anchor="middle" fill="#FDE68A" font-family="${r}" font-size="9.5" font-weight="800">${i(t.bridgeText.slice(0,14))}</text>
    <rect x="362" y="86" width="244" height="134" rx="12" fill="#064E3B" fill-opacity="0.32" stroke="#34D399" stroke-opacity="0.55"/>
    <text x="376" y="110" fill="#6EE7B7" font-family="${r}" font-size="12" font-weight="800">${i(t.rightTitle.slice(0,30))}</text>
    <text x="376" y="135" fill="#F8FAFC" font-family="${r}" font-size="11" font-weight="600">• ${i(u[0]||``)}</text>
    ${u[1]?`<text x="386" y="151" fill="#F8FAFC" font-family="${r}" font-size="11" font-weight="600">${i(u[1])}</text>`:``}
    <text x="376" y="176" fill="#D1FAE5" font-family="${r}" font-size="11" font-weight="600">• ${i(d[0]||``)}</text>
    ${d[1]?`<text x="386" y="192" fill="#D1FAE5" font-family="${r}" font-size="11" font-weight="600">${i(d[1])}</text>`:``}
    <rect x="34" y="232" width="572" height="48" rx="10" fill="#1E293B" fill-opacity="0.72" stroke="#FFFFFF" stroke-opacity="0.12"/>
    <text x="48" y="252" fill="#FDE68A" font-family="${r}" font-size="11.5" font-weight="700">${i(f[0]||``)}</text>
    ${f[1]?`<text x="48" y="269" fill="#FDE68A" font-family="${r}" font-size="11.5" font-weight="700">${i(f[1])}</text>`:``}
  </svg>`;return`data:image/svg+xml;utf8,${encodeURIComponent(p)}`}function s(e){let t=e.sections.map(e=>e.heading);return e.sections.length+1>15?t:[...t,`Topic 6: ऐसा क्यों होता है? — जड़ से वैज्ञानिक और मानसिक विश्लेषण`,`Topic 7: Exam Hall Application — 3 घंटे में Rank और Accuracy कैसे बढ़ाएं?`,`Topic 8: जीवन में महत्व (Real-Life Value) — परीक्षा से बड़ा आपका चरित्र है`,`Topic 9: 24-Hour Routine Integration — सुबह से रात तक का Action System`,`Topic 10: Topper Mindset बनाम Average Trap — असली फर्क कहाँ पैदा होता है?`,`Topic 11: 4 Fatal Traps जो सपने तोड़ती हैं — और उनसे बचने के पक्के उपाय`,`Topic 12: 7-Day Dedication Challenge — आज से शुरू होने वाला ठोस अभ्यास`,`Topic 13: कम नंबर, थकान और Self-Doubt आने पर खुद को कैसे संभालें?`,`Topic 14: जीवन को हर क्षेत्र में बेहतर बनाने की 5 Golden Habits`,`Topic 15: अंतिम संकल्प और Exam Obsession Pledge — अब पीछे मुड़कर नहीं देखना`]}function c(e){return{id:e.id,title:e.title,author:e.author,category:e.category,priceRupees:e.priceRupees,coverGradient:e.coverGradient,badgeColor:e.badgeColor,summary:e.summary,contentPreview:e.contentPreview,coverColors:{primary:e.primaryColor,secondary:e.secondaryColor,accent:e.accentColor},pageCount:15,topicHeadings:s(e)}}function l(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&apos;`)}function u(e,t,n){let r=e.trim().split(/\s+/),i=[],a=``;for(let e of r)if((a+` `+e).trim().length<=t)a=(a+` `+e).trim();else if(a&&i.push(a),a=e,i.length>=n)break;return a&&i.length<n&&i.push(a),i}var d=`Noto Sans Devanagari, Kohinoor Devanagari, Nirmala UI, Mangal, sans-serif`;function f(e,t,n){let r=e.toLowerCase();return r.includes(`physics`)?`
      <g opacity="0.9">
        <circle cx="486" cy="118" r="56" fill="${n}" fill-opacity="0.1"/>
        <ellipse cx="486" cy="118" rx="52" ry="20" transform="rotate(-28 486 118)" fill="none" stroke="${n}" stroke-width="2" stroke-opacity="0.72"/>
        <ellipse cx="486" cy="118" rx="52" ry="20" transform="rotate(32 486 118)" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-opacity="0.5"/>
        <ellipse cx="486" cy="118" rx="52" ry="20" transform="rotate(90 486 118)" fill="none" stroke="${n}" stroke-width="1.6" stroke-opacity="0.45"/>
        <circle cx="486" cy="118" r="8" fill="${n}"/>
        <circle cx="445" cy="96" r="3.5" fill="#FDE68A"/>
        <circle cx="526" cy="138" r="3.5" fill="#FFFFFF"/>
      </g>
    `:r.includes(`chemistry`)?`
      <g opacity="0.9">
        <circle cx="488" cy="118" r="54" fill="${n}" fill-opacity="0.1"/>
        <polygon points="488,76 522,96 522,136 488,156 454,136 454,96" fill="none" stroke="${n}" stroke-width="2.4" stroke-opacity="0.82"/>
        <polygon points="488,88 511,102 511,130 488,144 465,130 465,102" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-opacity="0.45" stroke-dasharray="6 4"/>
        <circle cx="488" cy="76" r="5" fill="#FDE68A"/>
        <circle cx="522" cy="96" r="5" fill="${n}"/>
        <circle cx="454" cy="136" r="5" fill="#FFFFFF"/>
        <line x1="522" y1="96" x2="544" y2="82" stroke="${n}" stroke-width="2" stroke-opacity="0.75"/>
        <circle cx="544" cy="82" r="4" fill="#6EE7B7"/>
      </g>
    `:r.includes(`math`)?`
      <g opacity="0.92">
        <rect x="436" y="70" width="102" height="96" rx="12" fill="#000000" fill-opacity="0.24" stroke="${n}" stroke-opacity="0.35"/>
        <line x1="448" y1="146" x2="528" y2="146" stroke="#94A3B8" stroke-width="1.5"/>
        <line x1="454" y1="80" x2="454" y2="154" stroke="#94A3B8" stroke-width="1.5"/>
        <path d="M456 142 Q482 138 498 114 T524 84" fill="none" stroke="${n}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="498" cy="114" r="4.5" fill="#FDE68A"/>
        <circle cx="524" cy="84" r="4.5" fill="#FFFFFF"/>
      </g>
    `:t===`Motivational Story`?`
      <g opacity="0.92">
        <circle cx="488" cy="108" r="46" fill="#FBBF24" fill-opacity="0.16"/>
        <circle cx="488" cy="96" r="18" fill="${n}" fill-opacity="0.88"/>
        <polygon points="434,158 474,104 504,136 520,116 544,158" fill="#FFFFFF" fill-opacity="0.2" stroke="${n}" stroke-width="2" stroke-linejoin="round"/>
        <line x1="488" y1="62" x2="488" y2="72" stroke="#FDE68A" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="518" y1="74" x2="511" y2="81" stroke="#FDE68A" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="458" y1="74" x2="465" y2="81" stroke="#FDE68A" stroke-width="2.5" stroke-linecap="round"/>
      </g>
    `:`
    <g opacity="0.9">
      <circle cx="488" cy="116" r="46" fill="${n}" fill-opacity="0.14" stroke="${n}" stroke-opacity="0.45" stroke-width="1.5"/>
      <polygon points="488,80 520,116 488,152 456,116" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-opacity="0.65"/>
      <circle cx="488" cy="116" r="8" fill="${n}"/>
    </g>
  `}function p(e){let{title:t,author:n,category:r,summary:i,contentPreview:a,primaryColor:o,secondaryColor:s,accentColor:c}=e,p=u(t,18,3),m=u(i,28,4),h=u(a,30,3),g=`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${o}"/>
        <stop offset="55%" stop-color="${s}"/>
        <stop offset="100%" stop-color="#060912"/>
      </linearGradient>
      <radialGradient id="glow1" cx="76%" cy="34%" r="48%">
        <stop offset="0%" stop-color="${c}" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="${c}" stop-opacity="0"/>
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
    <rect x="82" y="16" width="476" height="328" rx="14" fill="#070B14" fill-opacity="0.32" stroke="${c}" stroke-opacity="0.48" stroke-width="1.5"/>
    <rect x="82" y="16" width="12" height="328" rx="4" fill="#000000" fill-opacity="0.45"/>
    <line x1="96" y1="18" x2="96" y2="342" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="1"/>
    <!-- Decorative Right Artwork -->
    ${f(n,r,c)}
    <!-- Top Unboxed Editorial Kicker -->
    <text x="112" y="50" fill="${c}" font-family="${d}" font-size="11.5" font-weight="800">${l(r.toUpperCase())}  ·  15+ PAGES  ·  8 IMAGES</text>
    <line x1="112" y1="62" x2="360" y2="62" stroke="${c}" stroke-opacity="0.45" stroke-width="1.5"/>
    <!-- Bold Hindi + English Book Title -->
    <text x="112" y="106" fill="#FFFFFF" font-family="${d}" font-size="22.5" font-weight="800">${l(p[0]||t)}</text>
    ${p[1]?`<text x="112" y="140" fill="#FFFFFF" font-family="${d}" font-size="22.5" font-weight="800">${l(p[1])}</text>`:``}
    ${p[2]?`<text x="112" y="174" fill="#F8FAFC" font-family="${d}" font-size="22" font-weight="800">${l(p[2])}</text>`:``}
    <!-- Subtitle / Author -->
    <line x1="112" y1="204" x2="210" y2="204" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
    <text x="112" y="238" fill="#E2E8F0" font-family="${d}" font-size="14.5" font-weight="700">${l(n)}</text>
    <!-- Bottom Highlight Strip -->
    <rect x="112" y="276" width="426" height="44" rx="10" fill="#000000" fill-opacity="0.45" stroke="${c}" stroke-opacity="0.38"/>
    <text x="128" y="302" fill="#FDE68A" font-family="${d}" font-size="12.5" font-weight="800">अगर ऐसा होता तो · Visual Images + Detailed PDF</text>
  </svg>`,_=`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0B1120"/>
        <stop offset="100%" stop-color="${s}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#g2)"/>
    <rect x="86" y="20" width="468" height="320" rx="16" fill="#080C17" fill-opacity="0.86" stroke="${c}" stroke-opacity="0.5"/>
    <text x="108" y="52" fill="${c}" font-family="${d}" font-size="12.5" font-weight="800">किताब के अंदर क्या मिलेगा? (INSIDE PREVIEW)</text>

    <!-- 3 Feature Metric Boxes -->
    <rect x="108" y="68" width="134" height="54" rx="10" fill="${o}" fill-opacity="0.28" stroke="${c}" stroke-opacity="0.45"/>
    <text x="175" y="92" text-anchor="middle" fill="#FFFFFF" font-family="${d}" font-size="15" font-weight="800">15 Pages</text>
    <text x="175" y="110" text-anchor="middle" fill="#CBD5E1" font-family="${d}" font-size="10.5" font-weight="600">गहन अध्ययन</text>

    <rect x="253" y="68" width="134" height="54" rx="10" fill="#064E3B" fill-opacity="0.4" stroke="#34D399" stroke-opacity="0.5"/>
    <text x="320" y="92" text-anchor="middle" fill="#6EE7B7" font-family="${d}" font-size="15" font-weight="800">8 Images</text>
    <text x="320" y="110" text-anchor="middle" fill="#D1FAE5" font-family="${d}" font-size="10.5" font-weight="600">चित्रों से समझें</text>

    <rect x="398" y="68" width="134" height="54" rx="10" fill="#78350F" fill-opacity="0.4" stroke="#FBBF24" stroke-opacity="0.5"/>
    <text x="465" y="92" text-anchor="middle" fill="#FDE68A" font-family="${d}" font-size="15" font-weight="800">PDF + Quiz</text>
    <text x="465" y="110" text-anchor="middle" fill="#FEF3C7" font-family="${d}" font-size="10.5" font-weight="600">डाउनलोड तैयार</text>

    <line x1="108" y1="138" x2="532" y2="138" stroke="#FFFFFF" stroke-opacity="0.14"/>
    ${h.map((e,t)=>`<text x="108" y="${172+t*36}" fill="#F1F5F9" font-family="${d}" font-size="15.5" font-weight="600">${l(e)}</text>`).join(``)}
    <text x="108" y="314" fill="#94A3B8" font-family="${d}" font-size="12" font-weight="700">${l(t.slice(0,40))}</text>
  </svg>`,v=`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g3" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stop-color="${s}"/>
        <stop offset="60%" stop-color="${o}"/>
        <stop offset="100%" stop-color="#090D16"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#g3)"/>
    <rect x="86" y="22" width="468" height="316" rx="18" fill="#050811" fill-opacity="0.65" stroke="#FBBF24" stroke-opacity="0.42"/>
    <text x="108" y="60" fill="#FDE68A" font-family="${d}" font-size="13" font-weight="800">EXAM DEDICATION + जीवन में उपयोग (LIFE APPLY)</text>
    <line x1="108" y1="74" x2="532" y2="74" stroke="#FBBF24" stroke-opacity="0.3"/>
    ${m.map((e,t)=>`<text x="108" y="${112+t*36}" fill="#FFFFFF" font-family="${d}" font-size="16" font-weight="600">${l(e)}</text>`).join(``)}
    <rect x="108" y="268" width="424" height="44" rx="10" fill="#064E3B" fill-opacity="0.45" stroke="#34D399" stroke-opacity="0.5"/>
    <text x="320" y="295" text-anchor="middle" fill="#6EE7B7" font-family="${d}" font-size="13" font-weight="800">पढ़ें · महत्व समझें · जीवन व Exam में जीत हासिल करें</text>
  </svg>`;return[`data:image/svg+xml;utf8,${encodeURIComponent(g)}`,`data:image/svg+xml;utf8,${encodeURIComponent(_)}`,`data:image/svg+xml;utf8,${encodeURIComponent(v)}`]}var m=[{id:`story-hi-1`,title:`टूटी पेंसिल और बड़ा सपना`,author:`गुरुकुल कहानी मंच`,category:`Motivational Story`,priceRupees:5,coverGradient:`from-[#B45309] via-[#78350F] to-[#271104]`,badgeColor:`bg-amber-500/25 text-amber-200 border-amber-400/50`,summary:`एक छोटे गाँव के छात्र रोहन की प्रेरक हिंदी कहानी, जिसने संसाधनों की कमी के बावजूद मेहनत और धैर्य से अपना मुकाम हासिल किया।`,contentPreview:`बड़े सपने महँगी किताबों से नहीं, बल्कि हर दिन की ईमानदार मेहनत और कभी हार न मानने के हौसले से पूरे होते हैं।`,coverColors:{primary:`#B45309`,secondary:`#271104`,accent:`#FCD34D`},pageCount:3},{id:`story-hi-2`,title:`सफलता की कुंजी: एक कदम रोज़`,author:`भारती प्रेरणा डेस्क`,category:`Motivational Story`,priceRupees:5,coverGradient:`from-[#0F766E] via-[#115E59] to-[#042422]`,badgeColor:`bg-teal-500/25 text-teal-200 border-teal-400/50`,summary:`अनन्या की हिंदी कहानी जो दिखाती है कि बड़े लक्ष्य एक दिन में नहीं, बल्कि रोज़ के छोटे-छोटे अनुशासन से पूरे होते हैं।`,contentPreview:`जब पहाड़ बहुत ऊँचा लगे, तो चोटी देखकर डरने के बजाय बस अगले एक कदम पर ध्यान देना शुरू कर दो।`,coverColors:{primary:`#0F766E`,secondary:`#042422`,accent:`#5EEAD4`},pageCount:3},{id:`story-hi-3`,title:`पत्थर पर पड़ी बूँद`,author:`गुरुकुल कथा संग्रह`,category:`Motivational Story`,priceRupees:5,coverGradient:`from-[#BE123C] via-[#881337] to-[#2C0512]`,badgeColor:`bg-rose-500/25 text-rose-200 border-rose-400/50`,summary:`हार मान चुके एक विद्यार्थी और एक कुम्हार की मुलाक़ात की सुंदर हिंदी कहानी, जो लगातार अभ्यास की शक्ति सिखाती है।`,contentPreview:`जैसे रस्सी के बार-बार आने-जाने से कठोर पत्थर पर भी निशान पड़ जाता है, वैसे ही लगातार अभ्यास से कठिन विषय भी आसान हो जाता है।`,coverColors:{primary:`#BE123C`,secondary:`#2C0512`,accent:`#FDA4AF`},pageCount:3}],h=[...e,...t,...n].map(c),g=new Map;function _(e){if(e.coverImages&&e.coverImages.length>0)return e.coverImages;if(e.coverImageUrl)return[e.coverImageUrl];let t=g.get(e.id);if(t)return t;let n=p({title:e.title,author:e.author,category:e.category,summary:e.summary,contentPreview:e.contentPreview,primaryColor:e.coverColors?.primary||(e.category===`IIT JEE`?`#1D4ED8`:`#B45309`),secondaryColor:e.coverColors?.secondary||(e.category===`IIT JEE`?`#0B173D`:`#271104`),accentColor:e.coverColors?.accent||(e.category===`IIT JEE`?`#93C5FD`:`#FCD34D`)});return g.set(e.id,n),n}export{o as a,_ as i,m as n,p as r,h as t};