import React from 'react';

/**
 * Escenografía de playa para el pie de página en temporada de Verano.
 *
 * Se dibuja por capas:
 * 1. Mar, espuma, dunas y arena (SVG estirable a todo el ancho).
 * 2. Palmera tropical arraigada en la arena (con balanceo muy leve).
 * 3. Silla de playa de lona a rayas.
 * 4. Pelota de vóley y estrella de mar como detalles de arena.
 *
 * Todo es decorativo (`aria-hidden`), no captura clics y se apoya sobre las
 * variables CSS del tema para adaptarse a modo oscuro y modo claro.
 */

const PalmTree: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 220 280" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="veranoPalmTrunk" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" style={{ stopColor: 'var(--verano-palm-trunk-a, #4e2812)' }} />
        <stop offset="55%" style={{ stopColor: 'var(--verano-palm-trunk-b, #8a4b22)' }} />
        <stop offset="100%" style={{ stopColor: 'var(--verano-palm-trunk-c, #c98545)' }} />
      </linearGradient>
      <linearGradient id="veranoPalmSandShadow" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="rgba(12, 6, 2, 0.42)" />
        <stop offset="100%" stopColor="rgba(12, 6, 2, 0)" />
      </linearGradient>
      <g id="veranoPalmFrond">
        <path
          d="M0 0C34 -12 68 -10 106 16"
          stroke="var(--verano-leaf-c, #047857)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M4 -2C18 -22 38 -34 62 -36C46 -24 28 -12 8 0Z" fill="var(--verano-leaf-b, #10b981)" />
        <path d="M22 -7C40 -28 62 -38 88 -36C68 -26 48 -14 30 -6Z" fill="var(--verano-leaf-a, #34d399)" />
        <path d="M44 -8C62 -26 82 -32 106 -28C88 -20 70 -10 54 -4Z" fill="var(--verano-leaf-hi, #6ee7b7)" />
        <path d="M66 -8C82 -18 98 -22 116 -14C102 -8 88 0 76 6Z" fill="var(--verano-leaf-b, #10b981)" />
        <path d="M6 -1C20 16 38 28 60 32C44 22 28 10 12 2Z" fill="var(--verano-leaf-c, #047857)" />
        <path d="M26 -7C42 14 62 30 86 34C68 24 50 10 34 -3Z" fill="var(--verano-leaf-a, #34d399)" />
        <path d="M48 -8C62 12 80 26 102 28C86 18 70 6 56 0Z" fill="var(--verano-leaf-c, #047857)" />
        <path d="M68 -8C80 8 94 20 112 24C98 14 86 4 76 0Z" fill="var(--verano-leaf-b, #10b981)" />
      </g>
    </defs>

    {/* Sombra proyectada sobre la arena */}
    <ellipse cx="98" cy="272" rx="78" ry="7" fill="url(#veranoPalmSandShadow)" />

    {/* Tronco curvo con anillos */}
    <path
      d="M84 276C92 226 104 164 114 112C116 100 120 90 124 82L138 88C132 98 128 110 126 124C118 172 112 228 110 276Z"
      fill="url(#veranoPalmTrunk)"
    />
    <g stroke="rgba(42, 18, 6, 0.38)" strokeWidth="2.6" strokeLinecap="round" fill="none">
      <path d="M87 252Q98 245 110 249" />
      <path d="M90 226Q101 219 112 223" />
      <path d="M94 200Q105 193 116 197" />
      <path d="M98 174Q108 168 119 172" />
      <path d="M103 148Q112 142 122 146" />
      <path d="M109 124Q117 119 126 122" />
      <path d="M117 104Q124 100 132 102" />
    </g>
    <path
      d="M103 270C107 226 114 176 123 124"
      stroke="rgba(255, 220, 170, 0.28)"
      strokeWidth="3"
      strokeLinecap="round"
      fill="none"
    />

    {/* Corona de palmera: hojas traseras, cocos y hojas frontales */}
    <g transform="translate(131 84)">
      <use href="#veranoPalmFrond" transform="rotate(-152) scale(0.92)" />
      <use href="#veranoPalmFrond" transform="rotate(178) scale(0.8)" />
      <use href="#veranoPalmFrond" transform="rotate(140) scale(0.86)" />
      <use href="#veranoPalmFrond" transform="rotate(44) scale(0.88)" />
      <use href="#veranoPalmFrond" transform="rotate(-112) scale(1)" />
      <use href="#veranoPalmFrond" transform="rotate(-74) scale(1.02)" />
      <use href="#veranoPalmFrond" transform="rotate(-34) scale(1)" />
      <use href="#veranoPalmFrond" transform="rotate(8) scale(0.94)" />
      <circle cx="-12" cy="6" r="8" fill="#6b3f1d" />
      <circle cx="-9" cy="3" r="3" fill="rgba(255, 214, 160, 0.4)" />
      <circle cx="2" cy="12" r="8" fill="#7a4a22" />
      <circle cx="5" cy="9" r="3" fill="rgba(255, 214, 160, 0.38)" />
      <circle cx="13" cy="3" r="7" fill="#6b3f1d" />
    </g>
  </svg>
);

const BeachChair: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 190 160" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="veranoChairWood" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" style={{ stopColor: 'var(--verano-wood-a, #f59e0b)' }} />
        <stop offset="55%" style={{ stopColor: 'var(--verano-wood-b, #b45309)' }} />
        <stop offset="100%" style={{ stopColor: 'var(--verano-wood-c, #7c2d12)' }} />
      </linearGradient>
      <linearGradient id="veranoChairShade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="rgba(255, 255, 255, 0.18)" />
        <stop offset="55%" stopColor="rgba(255, 255, 255, 0)" />
        <stop offset="100%" stopColor="rgba(40, 12, 6, 0.22)" />
      </linearGradient>
    </defs>

    {/* Sombra en la arena */}
    <ellipse cx="96" cy="151" rx="78" ry="7.5" fill="rgba(18, 8, 3, 0.32)" />

    {/* Patas de madera */}
    <g stroke="url(#veranoChairWood)" strokeWidth="6.5" strokeLinecap="round">
      <path d="M40 131L27 150" />
      <path d="M58 136L69 152" />
      <path d="M108 113L98 150" />
      <path d="M120 116L136 151" />
      <path d="M33 142L62 143" strokeWidth="4.5" />
    </g>

    {/* Lona del respaldo (rayas coral, crema y aqua) */}
    <g>
      <path d="M100 104L108 87.6L130 99.6L122 116Z" fill="#fb7185" />
      <path d="M108 87.6L116 71.2L138 83.2L130 99.6Z" fill="#fff7ed" />
      <path d="M116 71.2L124 54.8L146 66.8L138 83.2Z" fill="#2dd4bf" />
      <path d="M124 54.8L132 38.4L154 50.4L146 66.8Z" fill="#fff7ed" />
      <path d="M132 38.4L140 22L162 34L154 50.4Z" fill="#fb7185" />
    </g>

    {/* Lona del asiento */}
    <g>
      <path d="M100 104L81.5 109.5L103.5 121.5L122 116Z" fill="#fb7185" />
      <path d="M81.5 109.5L63 115L85 127L103.5 121.5Z" fill="#fff7ed" />
      <path d="M63 115L44.5 120.5L66.5 132.5L85 127Z" fill="#2dd4bf" />
      <path d="M44.5 120.5L26 126L48 138L66.5 132.5Z" fill="#fff7ed" />
    </g>

    {/* Volumen suave de la lona */}
    <path d="M100 104L140 22L162 34L122 116Z" fill="url(#veranoChairShade)" />
    <path d="M100 104L26 126L48 138L122 116Z" fill="url(#veranoChairShade)" />

    {/* Armazón de madera del respaldo y del asiento */}
    <g stroke="url(#veranoChairWood)" strokeLinecap="round" strokeLinejoin="round">
      <path d="M100 104L140 22" strokeWidth="5.5" />
      <path d="M122 116L162 34" strokeWidth="5.5" />
      <path d="M140 22L162 34" strokeWidth="5.5" />
      <path d="M100 104L26 126" strokeWidth="5.5" />
      <path d="M122 116L48 138" strokeWidth="5.5" />
      <path d="M26 126L48 138" strokeWidth="5.5" />
    </g>

    {/* Brillos de la madera */}
    <g stroke="rgba(255, 232, 190, 0.45)" strokeWidth="1.5" strokeLinecap="round">
      <path d="M137 24L121 61" />
      <path d="M157 36L144 65" />
      <path d="M96 104L31 124" />
      <path d="M118 116L54 135" />
    </g>

    {/* Remache del pivote */}
    <circle cx="111" cy="110" r="3.6" fill="#fde68a" stroke="rgba(120, 53, 15, 0.65)" strokeWidth="1.2" />
  </svg>
);

const Volleyball: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 100 100" fill="none" aria-hidden="true">
    <defs>
      <clipPath id="veranoVolleyClip">
        <circle cx="50" cy="46" r="38" />
      </clipPath>
      <radialGradient id="veranoVolleyBase" cx="36%" cy="30%" r="80%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="70%" stopColor="#fff7ed" />
        <stop offset="100%" stopColor="#e2e8f0" />
      </radialGradient>
      <radialGradient id="veranoVolleyShade" cx="35%" cy="28%" r="82%">
        <stop offset="0%" stopColor="rgba(255, 255, 255, 0)" />
        <stop offset="62%" stopColor="rgba(30, 41, 59, 0)" />
        <stop offset="100%" stopColor="rgba(30, 41, 59, 0.32)" />
      </radialGradient>
    </defs>

    <ellipse cx="50" cy="91" rx="30" ry="5.5" fill="rgba(18, 8, 3, 0.32)" />

    <g clipPath="url(#veranoVolleyClip)">
      <circle cx="50" cy="46" r="38" fill="url(#veranoVolleyBase)" />
      {/* Paneles curvos característicos de una pelota de vóley */}
      <path d="M4 52C20 28 54 16 96 26" stroke="rgba(15, 23, 42, 0.2)" strokeWidth="16" fill="none" />
      <path d="M4 52C20 28 54 16 96 26" stroke="#fbbf24" strokeWidth="12.5" fill="none" />
      <path d="M26 88C22 58 40 30 68 10" stroke="rgba(15, 23, 42, 0.2)" strokeWidth="16" fill="none" />
      <path d="M26 88C22 58 40 30 68 10" stroke="#38bdf8" strokeWidth="12.5" fill="none" />
      <path d="M98 56C76 70 44 74 10 62" stroke="rgba(15, 23, 42, 0.2)" strokeWidth="16" fill="none" />
      <path d="M98 56C76 70 44 74 10 62" stroke="#fb7185" strokeWidth="12.5" fill="none" />
      <circle cx="50" cy="46" r="38" fill="url(#veranoVolleyShade)" />
      <ellipse
        cx="35"
        cy="27"
        rx="14"
        ry="7"
        transform="rotate(-28 35 27)"
        fill="rgba(255, 255, 255, 0.5)"
      />
    </g>
    <circle cx="50" cy="46" r="38" stroke="rgba(120, 53, 15, 0.35)" strokeWidth="1.6" />
  </svg>
);

const Starfish: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 44 44" fill="none" aria-hidden="true">
    <path
      d="M22 4l5.4 10.6 11.7 1.6-8.5 8.1 2.1 11.5L22 30.3 11.3 35.8l2.1-11.5-8.5-8.1 11.7-1.6L22 4Z"
      fill="#fb7185"
      stroke="rgba(136, 19, 55, 0.4)"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <g fill="rgba(255, 241, 242, 0.75)">
      <circle cx="22" cy="13" r="1.3" />
      <circle cx="29.5" cy="25" r="1.2" />
      <circle cx="14.5" cy="25" r="1.2" />
      <circle cx="22" cy="23" r="1.5" />
    </g>
  </svg>
);

export const SummerBeachScene: React.FC = () => (
  <div className="verano-footer-beach" aria-hidden="true">
    {/* Mar, espuma, dunas y arena: se estira a todo el ancho del pie */}
    <svg className="verano-footer-beach__shore" viewBox="0 0 1440 160" preserveAspectRatio="none">
      <defs>
        <linearGradient id="veranoFooterSandBack" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--verano-sand-mid)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--verano-sand-back)' }} />
        </linearGradient>
        <linearGradient id="veranoFooterSandFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--verano-sand-light)' }} />
          <stop offset="46%" style={{ stopColor: 'var(--verano-sand-front)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--verano-sand-mid)' }} />
        </linearGradient>
        <pattern id="veranoFooterSandGrain" width="18" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="3" r="0.8" fill="var(--verano-sand-grain)" />
          <circle cx="11" cy="9" r="0.65" fill="var(--verano-sand-grain)" />
          <circle cx="15" cy="2" r="0.55" fill="var(--verano-sand-grain)" />
        </pattern>
        <linearGradient id="veranoFooterWashBack" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--verano-wash-strong)" />
          <stop offset="52%" stopColor="var(--verano-wash-mid)" />
          <stop offset="100%" stopColor="var(--verano-wash-fade)" />
        </linearGradient>
        <linearGradient id="veranoFooterWashFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--verano-wash-front)" />
          <stop offset="100%" stopColor="var(--verano-wash-fade)" />
        </linearGradient>
        <path
          id="veranoFooterDuneBack"
          d="M-20,160 L-20,96 C130,72 300,102 480,90 C660,78 800,54 960,78 C1120,100 1280,74 1460,90 L1460,160 Z"
        />
        <path
          id="veranoFooterDuneFront"
          d="M-20,160 L-20,122 C170,104 330,134 530,118 C730,102 860,92 1040,112 C1200,132 1360,112 1460,118 L1460,160 Z"
        />
      </defs>

      <g className="verano-footer-sea verano-footer-sea--back">
        <path
          d="M-80,64 C110,42 300,80 520,64 C720,48 880,32 1080,54 C1260,74 1400,52 1520,62 L1520,160 L-80,160 Z"
          fill="var(--verano-sea-back)"
        />
      </g>
      <g className="verano-footer-sea verano-footer-sea--front">
        <path
          d="M-80,80 C130,62 340,94 560,78 C780,62 920,50 1120,68 C1300,84 1420,70 1520,78 L1520,160 L-80,160 Z"
          fill="var(--verano-sea-mid)"
        />
      </g>

      {/* Orilla de espuma */}
      <path
        className="verano-footer-foam"
        d="M-80,78 C130,60 340,92 560,76 C780,60 920,48 1120,66 C1300,82 1420,68 1520,76"
        fill="none"
        stroke="var(--verano-foam)"
        strokeWidth="2.2"
        opacity="0.75"
      />

      <use href="#veranoFooterDuneBack" fill="url(#veranoFooterSandBack)" />
      <use href="#veranoFooterDuneBack" fill="url(#veranoFooterSandGrain)" opacity="0.55" />
      <use href="#veranoFooterDuneFront" fill="url(#veranoFooterSandFront)" />
      <use href="#veranoFooterDuneFront" fill="url(#veranoFooterSandGrain)" opacity="0.6" />
      <use
        href="#veranoFooterDuneFront"
        fill="none"
        stroke="var(--verano-sand-light)"
        strokeOpacity="0.5"
        strokeWidth="1.4"
      />

      {/* Olas que avanzan y se retiran sobre la arena */}
      <g className="verano-footer-wash verano-footer-wash--back">
        <path
          d="M-60,92 C110,74 300,100 480,88 C660,76 800,52 960,76 C1120,96 1290,74 1500,90 L1500,122 C1290,106 1120,128 960,108 C800,86 660,110 480,120 C300,132 110,106 -60,124 Z"
          fill="url(#veranoFooterWashBack)"
        />
        <path
          d="M-60,92 C110,74 300,100 480,88 C660,76 800,52 960,76 C1120,96 1290,74 1500,90"
          fill="none"
          stroke="var(--verano-foam)"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.72"
        />
      </g>
      <g className="verano-footer-wash verano-footer-wash--front">
        <path
          d="M-60,102 C120,84 310,112 490,100 C670,88 820,70 980,90 C1130,108 1300,88 1500,100 L1500,132 C1300,120 1130,140 980,122 C820,102 670,120 490,134 C310,146 120,118 -60,136 Z"
          fill="url(#veranoFooterWashFront)"
        />
        <path
          d="M-60,102 C120,84 310,112 490,100 C670,88 820,70 980,90 C1130,108 1300,88 1500,100"
          fill="none"
          stroke="var(--verano-foam)"
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.88"
        />
      </g>

      {/* Conchitas y granos de arena */}
      <g fill="var(--verano-sand-light)" opacity="0.6">
        <ellipse cx="206" cy="148" rx="5" ry="2.4" />
        <ellipse cx="258" cy="153" rx="3" ry="1.6" />
        <ellipse cx="1170" cy="148" rx="4.5" ry="2.2" />
        <ellipse cx="1236" cy="153" rx="2.6" ry="1.4" />
      </g>
    </svg>

    {/* Props con proporción fija, apoyados sobre la arena */}
    <PalmTree className="verano-beach-prop verano-beach-palm" />
    <Starfish className="verano-beach-prop verano-beach-starfish" />
    <BeachChair className="verano-beach-prop verano-beach-chair" />
    <Volleyball className="verano-beach-prop verano-beach-volley" />
  </div>
);
