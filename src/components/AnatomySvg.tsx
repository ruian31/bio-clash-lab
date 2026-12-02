import type { AnatomyDiagram } from '../types/bio';

interface AnatomySvgProps {
  diagramId: AnatomyDiagram['id'];
  highlightId?: string | null;
  wrongId?: string | null;
  showNumbers?: boolean;
  onPick: (hotspotId: string) => void;
}

/**
 * Handcrafted high-clarity interactive fluorescent SVG anatomical diagrams:
 * - Plant Cell (7 clickable organelles)
 * - Animal Cell (7 clickable organelles)
 * - Human Heart & Great Vessels (7 anatomically accurate clickable chambers/vessels)
 */
export function AnatomySvg({
  diagramId,
  highlightId,
  wrongId,
  showNumbers = false,
  onPick,
}: AnatomySvgProps) {
  const glowStyle = (id: string, color: string) => {
    const isHit = highlightId === id;
    const isErr = wrongId === id;
    return {
      cursor: 'pointer',
      filter: isHit
        ? `drop-shadow(0 0 14px ${color}) brightness(1.45)`
        : isErr
        ? 'drop-shadow(0 0 14px #ff3d68) brightness(1.25)'
        : `drop-shadow(0 0 6px ${color}88)`,
      transition: 'filter 0.15s ease',
    } as React.CSSProperties;
  };

  const handleTap = (id: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onPick(id);
  };

  if (diagramId === 'plant-cell') {
    return (
      <svg viewBox="0 0 400 380" style={{ width: '100%', height: '100%', maxWidth: 460 }}>
        <defs>
          <radialGradient id="plantCyto" cx="50%" cy="48%" r="54%">
            <stop offset="0%" stopColor="#12314a" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#071828" stopOpacity="0.96" />
          </radialGradient>
          <radialGradient id="nucGrad" cx="42%" cy="38%" r="55%">
            <stop offset="0%" stopColor="#e9d5ff" />
            <stop offset="45%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#581c87" />
          </radialGradient>
        </defs>

        {/* 1. Cell Wall (outer hexagonal rigid frame) */}
        <g style={glowStyle('cell-wall', '#00f5a0')} onPointerDown={handleTap('cell-wall')}>
          <polygon
            points="92,24 308,24 374,118 374,262 308,356 92,356 26,262 26,118"
            fill="rgba(0, 245, 160, 0.12)"
            stroke="#00f5a0"
            strokeWidth="12"
            strokeLinejoin="round"
          />
          {showNumbers && <text x="200" y="31" fill="#04151e" fontSize="13" fontWeight="900" textAnchor="middle">1</text>}
        </g>

        {/* 2. Cell Membrane (inner luminous cyan boundary) */}
        <g style={glowStyle('cell-membrane', '#00d9ff')} onPointerDown={handleTap('cell-membrane')}>
          <polygon
            points="100,40 300,40 356,124 356,256 300,340 100,340 44,256 44,124"
            fill="url(#plantCyto)"
            stroke="#00d9ff"
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          {showNumbers && <text x="58" y="194" fill="#00d9ff" fontSize="13" fontWeight="900">2</text>}
        </g>

        {/* 6. Large Central Vacuole (translucent sky-blue sac) */}
        <g style={glowStyle('vacuole', '#38bdf8')} onPointerDown={handleTap('vacuole')}>
          <path
            d="M70,192 C66,158 122,174 146,216 C168,256 176,306 132,318 C86,328 66,274 70,192 Z"
            fill="rgba(56, 189, 248, 0.28)"
            stroke="#38bdf8"
            strokeWidth="3.5"
          />
          <ellipse cx="102" cy="242" rx="18" ry="34" fill="rgba(186, 230, 253, 0.18)" />
          {showNumbers && <text x="112" y="264" fill="#e0f7ff" fontSize="14" fontWeight="900" textAnchor="middle">6</text>}
        </g>

        {/* 4. Chloroplasts (2 green oval organelles with grana stacks) */}
        <g style={glowStyle('chloroplast', '#22c55e')} onPointerDown={handleTap('chloroplast')}>
          <g transform="translate(122, 102) rotate(-26)">
            <ellipse cx="0" cy="0" rx="44" ry="22" fill="rgba(34, 197, 94, 0.34)" stroke="#4ade80" strokeWidth="3.5" />
            <rect x="-24" y="-10" width="12" height="20" rx="3" fill="#86efac" opacity="0.7" />
            <rect x="-5" y="-11" width="12" height="22" rx="3" fill="#86efac" opacity="0.8" />
            <rect x="14" y="-9" width="12" height="18" rx="3" fill="#86efac" opacity="0.7" />
          </g>
          <g transform="translate(226, 86) rotate(12)">
            <ellipse cx="0" cy="0" rx="36" ry="18" fill="rgba(34, 197, 94, 0.3)" stroke="#4ade80" strokeWidth="3" />
            <rect x="-18" y="-8" width="9" height="16" rx="2" fill="#86efac" opacity="0.7" />
            <rect x="-2" y="-9" width="9" height="18" rx="2" fill="#86efac" opacity="0.8" />
            <rect x="12" y="-7" width="9" height="14" rx="2" fill="#86efac" opacity="0.7" />
          </g>
          {showNumbers && <text x="122" y="108" fill="#062111" fontSize="14" fontWeight="900" textAnchor="middle">4</text>}
        </g>

        {/* 3. Nucleus (central violet sphere + nucleolus) */}
        <g style={glowStyle('nucleus', '#c084fc')} onPointerDown={handleTap('nucleus')}>
          <circle cx="195" cy="182" r="48" fill="url(#nucGrad)" stroke="#d8b4fe" strokeWidth="3.5" />
          <circle cx="195" cy="182" r="18" fill="#f3e8ff" opacity="0.88" />
          <circle cx="195" cy="182" r="40" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" strokeDasharray="6 5" />
          {showNumbers && <text x="195" y="187" fill="#3b0764" fontSize="14" fontWeight="900" textAnchor="middle">3</text>}
        </g>

        {/* 5. Mitochondria (orange-gold bean with cristae zig-zag) */}
        <g style={glowStyle('mitochondria', '#ff9f1c')} onPointerDown={handleTap('mitochondria')}>
          <g transform="translate(298, 136) rotate(36)">
            <ellipse cx="0" cy="0" rx="42" ry="22" fill="rgba(255, 159, 28, 0.34)" stroke="#ffb703" strokeWidth="3.5" />
            <path
              d="M-30,0 Q-22,-13 -14,0 T2,0 T18,0 T30,0"
              fill="none"
              stroke="#fde68a"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
          <g transform="translate(310, 232) rotate(-42)">
            <ellipse cx="0" cy="0" rx="34" ry="18" fill="rgba(255, 159, 28, 0.28)" stroke="#ffb703" strokeWidth="3" />
            <path
              d="M-24,0 Q-16,-10 -8,0 T8,0 T24,0"
              fill="none"
              stroke="#fde68a"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
          {showNumbers && <text x="298" y="142" fill="#2e1800" fontSize="14" fontWeight="900" textAnchor="middle">5</text>}
        </g>

        {/* 7. Golgi Apparatus (stacked curved teal cisternae) */}
        <g style={glowStyle('golgi', '#2dd4bf')} onPointerDown={handleTap('golgi')}>
          <g transform="translate(254, 274)">
            <path d="M-46,-16 Q0,-32 46,-14" fill="none" stroke="#2dd4bf" strokeWidth="8" strokeLinecap="round" />
            <path d="M-40,0 Q0,-14 40,2" fill="none" stroke="#5eead4" strokeWidth="8" strokeLinecap="round" />
            <path d="M-32,16 Q0,4 32,16" fill="none" stroke="#2dd4bf" strokeWidth="7" strokeLinecap="round" />
            <circle cx="-54" cy="-6" r="6" fill="#99f6e4" />
            <circle cx="52" cy="6" r="6" fill="#99f6e4" />
          </g>
          {showNumbers && <text x="254" y="280" fill="#042f2e" fontSize="13" fontWeight="900" textAnchor="middle">7</text>}
        </g>
      </svg>
    );
  }

  if (diagramId === 'animal-cell') {
    return (
      <svg viewBox="0 0 400 380" style={{ width: '100%', height: '100%', maxWidth: 460 }}>
        <defs>
          <radialGradient id="aniCyto" cx="50%" cy="48%" r="54%">
            <stop offset="0%" stopColor="#142d4a" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#071525" stopOpacity="0.96" />
          </radialGradient>
          <radialGradient id="aniNuc" cx="42%" cy="38%" r="55%">
            <stop offset="0%" stopColor="#f3e8ff" />
            <stop offset="48%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#581c87" />
          </radialGradient>
        </defs>

        {/* 1. Cell Membrane (smooth glowing oval boundary) */}
        <g style={glowStyle('cell-membrane', '#00d9ff')} onPointerDown={handleTap('cell-membrane')}>
          <ellipse cx="200" cy="190" rx="174" ry="158" fill="url(#aniCyto)" stroke="#00d9ff" strokeWidth="8" />
          <ellipse cx="200" cy="190" rx="164" ry="148" fill="none" stroke="rgba(0, 217, 255, 0.3)" strokeWidth="2" />
          {showNumbers && <text x="200" y="42" fill="#00d9ff" fontSize="13" fontWeight="900" textAnchor="middle">1</text>}
        </g>

        {/* 4. Endoplasmic Reticulum (folded ribbon wrapping left of nucleus) */}
        <g style={glowStyle('er', '#60a5fa')} onPointerDown={handleTap('er')}>
          <path
            d="M150,126 C100,118 82,158 106,178 C126,194 86,216 112,238 C134,256 164,244 176,232"
            fill="none"
            stroke="#60a5fa"
            strokeWidth="13"
            strokeLinecap="round"
            opacity="0.78"
          />
          <path
            d="M148,142 C112,138 102,164 122,180 C138,192 108,212 126,226"
            fill="none"
            stroke="#bfdbfe"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="4 6"
          />
          {showNumbers && <text x="108" y="184" fill="#081a33" fontSize="13" fontWeight="900" textAnchor="middle">4</text>}
        </g>

        {/* 2. Nucleus */}
        <g style={glowStyle('nucleus', '#c084fc')} onPointerDown={handleTap('nucleus')}>
          <circle cx="198" cy="182" r="52" fill="url(#aniNuc)" stroke="#e9d5ff" strokeWidth="3.5" />
          <circle cx="198" cy="182" r="19" fill="#faf5ff" opacity="0.9" />
          {showNumbers && <text x="198" y="187" fill="#3b0764" fontSize="14" fontWeight="900" textAnchor="middle">2</text>}
        </g>

        {/* 7. Centrosome (pair of perpendicular golden barrels) */}
        <g style={glowStyle('centrosome', '#ffd166')} onPointerDown={handleTap('centrosome')}>
          <g transform="translate(248, 88)">
            <circle cx="0" cy="0" r="28" fill="rgba(255, 209, 102, 0.14)" stroke="#ffd166" strokeWidth="1.5" strokeDasharray="3 4" />
            <rect x="-18" y="-7" width="24" height="11" rx="4" fill="#ffd166" stroke="#fff3c4" strokeWidth="1.5" />
            <rect x="2" y="-18" width="11" height="24" rx="4" fill="#ffb703" stroke="#fff3c4" strokeWidth="1.5" />
          </g>
          {showNumbers && <text x="248" y="128" fill="#ffd166" fontSize="13" fontWeight="900" textAnchor="middle">7</text>}
        </g>

        {/* 3. Mitochondria */}
        <g style={glowStyle('mitochondria', '#ff9f1c')} onPointerDown={handleTap('mitochondria')}>
          <g transform="translate(306, 152) rotate(48)">
            <ellipse cx="0" cy="0" rx="42" ry="22" fill="rgba(255, 159, 28, 0.35)" stroke="#ffb703" strokeWidth="3.5" />
            <path d="M-28,0 Q-20,-13 -12,0 T4,0 T20,0 T30,0" fill="none" stroke="#fde68a" strokeWidth="3" strokeLinecap="round" />
          </g>
          <g transform="translate(152, 84) rotate(-18)">
            <ellipse cx="0" cy="0" rx="34" ry="18" fill="rgba(255, 159, 28, 0.28)" stroke="#ffb703" strokeWidth="3" />
            <path d="M-22,0 Q-14,-10 -6,0 T10,0 T24,0" fill="none" stroke="#fde68a" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          {showNumbers && <text x="306" y="158" fill="#2e1800" fontSize="14" fontWeight="900" textAnchor="middle">3</text>}
        </g>

        {/* 5. Golgi Apparatus */}
        <g style={glowStyle('golgi', '#2dd4bf')} onPointerDown={handleTap('golgi')}>
          <g transform="translate(262, 272)">
            <path d="M-48,-16 Q0,-32 48,-14" fill="none" stroke="#2dd4bf" strokeWidth="9" strokeLinecap="round" />
            <path d="M-40,0 Q0,-14 40,2" fill="none" stroke="#5eead4" strokeWidth="9" strokeLinecap="round" />
            <path d="M-32,16 Q0,4 32,16" fill="none" stroke="#2dd4bf" strokeWidth="8" strokeLinecap="round" />
            <circle cx="-54" cy="-4" r="6" fill="#99f6e4" />
            <circle cx="52" cy="8" r="6" fill="#99f6e4" />
          </g>
          {showNumbers && <text x="262" y="278" fill="#042f2e" fontSize="13" fontWeight="900" textAnchor="middle">5</text>}
        </g>

        {/* 6. Lysosomes (coral-crimson enzyme spheres) */}
        <g style={glowStyle('lysosome', '#f43f5e')} onPointerDown={handleTap('lysosome')}>
          <circle cx="106" cy="264" r="24" fill="rgba(244, 63, 94, 0.36)" stroke="#fb7185" strokeWidth="3.5" />
          <circle cx="99" cy="258" r="4" fill="#ffe4e6" />
          <circle cx="113" cy="266" r="5" fill="#fecdd3" />
          <circle cx="104" cy="274" r="3.5" fill="#ffe4e6" />
          <circle cx="154" cy="296" r="18" fill="rgba(244, 63, 94, 0.32)" stroke="#fb7185" strokeWidth="3" />
          {showNumbers && <text x="106" y="269" fill="#fff" fontSize="13" fontWeight="900" textAnchor="middle">6</text>}
        </g>
      </svg>
    );
  }

  // Human Heart & Great Vessels (Anatomically accurate viewer mirror: Left=Right Heart blue, Right=Left Heart red)
  return (
    <svg viewBox="0 0 400 380" style={{ width: '100%', height: '100%', maxWidth: 460 }}>
      {/* Outer Cardiac Silhouette Glow */}
      <path
        d="M110,130 C76,162 80,256 146,312 C192,350 250,352 292,306 C334,260 330,164 288,128 C252,98 148,98 110,130 Z"
        fill="rgba(14, 28, 46, 0.9)"
        stroke="rgba(255, 255, 255, 0.2)"
        strokeWidth="3"
      />

      {/* 7. Superior Vena Cava (blue vessel top-left into Right Atrium) */}
      <g style={glowStyle('vena-cava', '#0ea5e9')} onPointerDown={handleTap('vena-cava')}>
        <path
          d="M108,32 L144,32 L144,126 L108,126 Z"
          fill="rgba(14, 165, 233, 0.38)"
          stroke="#38bdf8"
          strokeWidth="3.5"
        />
        <path d="M126,56 L126,104 M118,92 L126,106 L134,92" fill="none" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
        {showNumbers && <text x="126" y="82" fill="#fff" fontSize="13" fontWeight="900" textAnchor="middle">7</text>}
      </g>

      {/* 5. Aorta (sweeping crimson arch top-center from Left Ventricle) */}
      <g style={glowStyle('aorta', '#ff2e63')} onPointerDown={handleTap('aorta')}>
        <path
          d="M196,154 C196,86 168,38 228,34 C282,30 290,74 282,118 L250,118 C254,84 248,66 226,68 C206,70 222,102 224,154 Z"
          fill="rgba(255, 46, 99, 0.42)"
          stroke="#ff4d6d"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* 3 upper arch branches */}
        <path d="M210,36 L206,16 M232,34 L232,14 M254,38 L260,18" stroke="#ff4d6d" strokeWidth="6" strokeLinecap="round" />
        {showNumbers && <text x="234" y="56" fill="#fff" fontSize="13" fontWeight="900" textAnchor="middle">5</text>}
      </g>

      {/* 6. Pulmonary Artery (blue T-branch crossing over from Right Ventricle) */}
      <g style={glowStyle('pulmonary-artery', '#60a5fa')} onPointerDown={handleTap('pulmonary-artery')}>
        <path
          d="M166,184 L176,102 L114,96 L114,122 L176,126 L266,118 L266,94 L204,100 L198,184 Z"
          fill="rgba(96, 165, 250, 0.42)"
          stroke="#60a5fa"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {showNumbers && <text x="192" y="114" fill="#fff" fontSize="13" fontWeight="900" textAnchor="middle">6</text>}
      </g>

      {/* 4. Right Atrium (viewer's top-left blue chamber) */}
      <g style={glowStyle('right-atrium', '#00d9ff')} onPointerDown={handleTap('right-atrium')}>
        <path
          d="M104,132 C84,156 88,200 116,208 L184,208 L184,132 Z"
          fill="rgba(0, 217, 255, 0.28)"
          stroke="#00d9ff"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {showNumbers && <text x="138" y="175" fill="#e0faff" fontSize="14" fontWeight="900" textAnchor="middle">4</text>}
      </g>

      {/* 3. Right Ventricle (viewer's bottom-left blue chamber) */}
      <g style={glowStyle('right-ventricle', '#38bdf8')} onPointerDown={handleTap('right-ventricle')}>
        <path
          d="M104,218 C102,268 144,322 198,334 L198,218 Z"
          fill="rgba(56, 189, 248, 0.34)"
          stroke="#38bdf8"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {showNumbers && <text x="154" y="272" fill="#e0faff" fontSize="14" fontWeight="900" textAnchor="middle">3</text>}
      </g>

      {/* 2. Left Atrium (viewer's top-right coral chamber) */}
      <g style={glowStyle('left-atrium', '#fb7185')} onPointerDown={handleTap('left-atrium')}>
        <path
          d="M214,132 L286,132 C314,154 316,198 292,208 L214,208 Z"
          fill="rgba(251, 113, 133, 0.3)"
          stroke="#fb7185"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {showNumbers && <text x="262" y="175" fill="#fff0f3" fontSize="14" fontWeight="900" textAnchor="middle">2</text>}
      </g>

      {/* 1. Left Ventricle (viewer's bottom-right crimson chamber with THICKEST wall!) */}
      <g style={glowStyle('left-ventricle', '#ff4d6d')} onPointerDown={handleTap('left-ventricle')}>
        <path
          d="M210,218 L298,218 C302,272 262,326 210,336 Z"
          fill="rgba(255, 77, 109, 0.38)"
          stroke="#ff4d6d"
          strokeWidth="9.5"
          strokeLinejoin="round"
        />
        {showNumbers && <text x="252" y="274" fill="#fff0f3" fontSize="14" fontWeight="900" textAnchor="middle">1</text>}
      </g>

      {/* Central Ventricular Septum label hint */}
      <line x1="204" y1="134" x2="204" y2="334" stroke="rgba(255,255,255,0.45)" strokeWidth="4" strokeLinecap="round" />
      <text x="108" y="362" fill="#7dd3fc" fontSize="12" fontWeight="700">← 静脉血区（图左=右心）</text>
      <text x="296" y="362" fill="#fda4af" fontSize="12" fontWeight="700" textAnchor="end">动脉血区（图右=左心） →</text>
    </svg>
  );
}
