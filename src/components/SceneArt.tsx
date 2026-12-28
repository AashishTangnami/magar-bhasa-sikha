import React from 'react';
import { ATTIRE_POSTER, VILLAGE_POSTER } from '../constants/scenePosters';

/**
 * Scene 1 art: dawn in a Magar hill courtyard. Original flat, hand-cut illustration (viewBox 400×300).
 * Object centres match the hotspot % positions in data/scenes.ts:
 * sun (304,60) · ridge (136,78) · house (88,174) · hearth (196,246) · mother (296,186) · spout (364,222).
 * Colours are illustration paint, identical in both themes; flame and smoke move only without reduced motion.
 */
type ArtProps = { className?: string; titleId: string };

const MorningArt: React.FC<ArtProps> = ({ className = '', titleId }) => (
  <svg viewBox="0 0 400 300" role="img" aria-labelledby={titleId} className={`block w-full h-full ${className}`}>
    <title id={titleId}>
      Dawn in a Magar hill village: snow peaks and green terraces behind a red-ochre house, an elder by the hearth fire,
      a mother in a crimson Ghalek, and a stone water spout.
    </title>
    <defs>
      <linearGradient id="scene-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F2C094" />
        <stop offset="0.55" stopColor="#F8DCBC" />
        <stop offset="1" stopColor="#FBEBD7" />
      </linearGradient>
    </defs>

    {/* Sky, sun and birds */}
    <rect width="400" height="300" fill="url(#scene-sky)" />
    <circle cx="304" cy="60" r="40" fill="#F6BE7E" opacity="0.45" />
    <circle cx="304" cy="60" r="24" fill="#EE9A47" />
    <path d="M206 44 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="#7C2D12" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
    <path d="M238 30 q4 -4 8 0 q4 -4 8 0" fill="none" stroke="#7C2D12" strokeWidth="1.3" strokeLinecap="round" opacity="0.6" />

    {/* Far Himalaya with snow */}
    <path
      d="M0 152 L40 118 L70 128 L110 82 L136 62 L162 86 L192 104 L222 88 L252 112 L290 96 L330 122 L370 104 L400 116 L400 170 L0 170 Z"
      fill="#B8BCD4"
    />
    <path d="M122 76 L136 62 L152 78 L144 80 L136 72 L128 80 Z" fill="#F8F4EC" />
    <path d="M100 92 L110 82 L118 92 L110 90 Z" fill="#F8F4EC" />
    <path d="M212 96 L222 88 L234 98 L224 96 Z" fill="#F8F4EC" />
    <path d="M280 104 L290 96 L302 106 L292 103 Z" fill="#F8F4EC" />

    {/* Terraced hills */}
    <path d="M0 172 C 60 142 120 150 180 160 C 240 170 300 140 400 150 L400 240 L0 240 Z" fill="#A3C0A3" />
    <g fill="none" stroke="#87A98C" strokeWidth="2" strokeLinecap="round">
      <path d="M0 186 C 80 166 160 176 240 182 C 300 187 350 170 400 172" />
      <path d="M0 200 C 90 182 170 192 250 197 C 310 201 360 186 400 188" />
      <path d="M0 214 C 100 198 180 207 260 212 C 320 215 370 202 400 204" />
    </g>
    <path d="M190 214 C 260 186 330 188 400 194 L400 300 L190 300 Z" fill="#83A68A" />

    {/* Lali Gurans (rhododendron) tree */}
    <path d="M247 212 C 248 196 246 184 249 170" stroke="#6B4A2E" strokeWidth="4" strokeLinecap="round" fill="none" />
    <path d="M249 186 L238 176 M249 180 L260 170" stroke="#6B4A2E" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="249" cy="164" r="16" fill="#4E7A5B" />
    <circle cx="236" cy="174" r="10" fill="#4E7A5B" />
    <circle cx="262" cy="172" r="11" fill="#4E7A5B" />
    <g fill="#C8372D">
      <circle cx="243" cy="158" r="3" />
      <circle cx="255" cy="160" r="3.2" />
      <circle cx="249" cy="168" r="3" />
      <circle cx="233" cy="172" r="2.6" />
      <circle cx="264" cy="170" r="2.8" />
      <circle cx="258" cy="151" r="2.4" />
    </g>

    {/* Courtyard */}
    <path d="M0 232 C 120 216 260 222 400 230 L400 300 L0 300 Z" fill="#D9B285" />
    <path d="M0 232 C 120 216 260 222 400 230" fill="none" stroke="#C69A68" strokeWidth="2" />
    <g stroke="#C9A174" strokeWidth="1.2" fill="none" opacity="0.8">
      <path d="M30 262 h40 M90 276 h50 M150 290 h40 M250 272 h40 M300 288 h50 M330 258 h30" />
    </g>

    {/* House: lime-washed upper storey, red-ochre lower wall, thatched roof */}
    <rect x="30" y="132" width="120" height="46" fill="#F4ECDF" />
    <rect x="30" y="178" width="120" height="56" fill="#B4532E" />
    <rect x="30" y="176" width="120" height="4" fill="#7C2D12" />
    <path d="M16 136 L90 96 L164 136 Z" fill="#9B7A46" />
    <g stroke="#7E6236" strokeWidth="1.4" strokeLinecap="round">
      <path d="M40 126 L52 120 M64 116 L76 110 M98 110 L110 116 M124 120 L136 126 M84 104 L96 104 M30 132 L44 128 M136 128 L150 132" />
    </g>
    <rect x="56" y="142" width="24" height="22" rx="1.5" fill="#5B3A22" />
    <rect x="100" y="142" width="24" height="22" rx="1.5" fill="#5B3A22" />
    <g stroke="#9A7A52" strokeWidth="1.3">
      <path d="M68 142 v22 M56 153 h24 M112 142 v22 M100 153 h24" />
    </g>
    <rect x="76" y="190" width="28" height="44" rx="2" fill="#4A2E1B" />
    <rect x="80" y="196" width="20" height="38" fill="#E8913E" opacity="0.35" />
    <rect x="22" y="232" width="136" height="8" rx="2" fill="#C8A47A" />
    <g fill="#E9A23B">
      <circle cx="40" cy="228" r="3.2" />
      <circle cx="48" cy="229" r="2.8" />
      <circle cx="136" cy="228" r="3.2" />
      <circle cx="144" cy="229" r="2.6" />
    </g>

    {/* Hearth (chulo) with fire and smoke */}
    <path className="scene-smoke" d="M198 222 C 188 206 206 196 196 182 C 188 170 204 160 196 146" fill="none" stroke="#EFE4D6" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
    <rect x="174" y="246" width="44" height="18" rx="7" fill="#9C5B36" />
    <rect x="182" y="252" width="28" height="8" rx="3" fill="#5E321C" />
    <g className="scene-flame">
      <path d="M196 220 C 185 233 183 244 196 249 C 209 244 207 233 196 220 Z" fill="#EE8636" />
      <path d="M196 231 C 190 238 190 245 196 248 C 202 245 202 238 196 231 Z" fill="#F7C04A" />
    </g>

    {/* Aba Chandra, seated by the fire in a Dhaka topi */}
    <ellipse cx="234" cy="254" rx="17" ry="6" fill="#3C3A4A" />
    <path d="M222 252 C 222 236 226 226 234 224 C 242 226 246 236 246 252 Z" fill="#EDE3D2" />
    <path d="M226 228 L244 248" stroke="#8A6A3C" strokeWidth="3" strokeLinecap="round" />
    <circle cx="234" cy="214" r="8" fill="#A86B45" />
    <path d="M226 209 L227 202 L241 202 L242 209 Z" fill="#7C2D12" />
    <path d="M228 205 l2 -3 l2 3 z M233 205 l2 -3 l2 3 z M238 205 l2 -3 l1.5 3 z" fill="#E2B23C" />
    <rect x="216" y="240" width="7" height="6" rx="1.5" fill="#C8952F" />

    {/* Mai, standing in her crimson Ghalek with Mundri earrings */}
    <path d="M284 196 L308 196 L314 236 L278 236 Z" fill="#2E3A5C" />
    <g stroke="#475681" strokeWidth="1">
      <path d="M287 200 L284 234 M293 200 L292 234 M299 200 L300 234 M305 200 L308 234" />
    </g>
    <rect x="283" y="192" width="26" height="6" rx="2" fill="#E9C46A" />
    <path d="M285 170 C 285 166 307 166 307 170 L309 194 L283 194 Z" fill="#7C2D12" />
    <path d="M285 168 L309 168 L307 194 L297 194 Z" fill="#A3192B" />
    <path d="M285 168 L297 194" stroke="#E2B23C" strokeWidth="2" />
    <path d="M309 168 L307 194" stroke="#E2B23C" strokeWidth="1.5" />
    <circle cx="296" cy="158" r="9" fill="#A86B45" />
    <circle cx="303" cy="152" r="5" fill="#2B1D14" />
    <path d="M287 156 C 288 148 304 147 305 156" fill="#2B1D14" />
    <circle cx="287.5" cy="162" r="2" fill="#E2B23C" />
    <circle cx="304.5" cy="162" r="2" fill="#E2B23C" />
    <rect x="284" y="236" width="8" height="4" rx="1.5" fill="#5B3A22" />
    <rect x="301" y="236" width="8" height="4" rx="1.5" fill="#5B3A22" />

    {/* Stone water spout (dhara) with a brass gagri */}
    <path d="M338 236 L338 202 L352 196 L396 196 L396 236 Z" fill="#A79F92" />
    <g stroke="#8E8678" strokeWidth="1.2" fill="none">
      <path d="M338 214 h58 M352 196 v18 M372 214 v22 M384 196 v18 M356 225 h0" />
    </g>
    <rect x="352" y="208" width="14" height="4" rx="1.5" fill="#5F5E63" />
    <path d="M365 212 C 367 222 365 230 366 240" stroke="#8CC0DC" strokeWidth="3" strokeLinecap="round" fill="none" />
    <circle cx="366" cy="250" r="10" fill="#C8952F" />
    <rect x="361" y="238" width="10" height="5" rx="1.5" fill="#B07F22" />
    <path d="M360 246 C 362 243 365 242 368 243" stroke="#F1D27A" strokeWidth="1.6" strokeLinecap="round" fill="none" />
  </svg>
);

/**
 * Scene 2 art: dusk on the 1st of Magh, the Maghe Sankranti feast. Object centres match data/scenes.ts:
 * moon (80,54) · confluence (248,162) · feast (200,252) · Nani (320,186) · Bhaai (136,216) · Boi (56,192).
 */
const MagheArt: React.FC<ArtProps> = ({ className = '', titleId }) => (
  <svg viewBox="0 0 400 300" role="img" aria-labelledby={titleId} className={`block w-full h-full ${className}`}>
    <title id={titleId}>
      Dusk on Maghe Sankranti: a rising moon over the hills and a river confluence, a family feast of Batuk and Tarul on a
      straw mat, a father giving his blessing, a younger brother, and an elder sister in a crimson Ghalek carrying a woven gift.
    </title>
    <defs>
      <linearGradient id="maghe-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2E3A5C" />
        <stop offset="0.5" stopColor="#6B5A86" />
        <stop offset="0.85" stopColor="#D98C6A" />
      </linearGradient>
      <radialGradient id="maghe-glow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#F7C04A" stopOpacity="0.55" />
        <stop offset="1" stopColor="#F7C04A" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* Dusk sky, stars, moon */}
    <rect width="400" height="300" fill="url(#maghe-sky)" />
    <g fill="#F8F4EC">
      <circle cx="150" cy="30" r="1.2" />
      <circle cx="196" cy="18" r="1" />
      <circle cx="238" cy="40" r="1.3" />
      <circle cx="292" cy="22" r="1" />
      <circle cx="350" cy="36" r="1.2" />
      <circle cx="30" cy="20" r="1" />
      <circle cx="122" cy="58" r="0.9" />
    </g>
    <circle cx="80" cy="54" r="34" fill="#F6E7C1" opacity="0.18" />
    <circle cx="80" cy="54" r="20" fill="#F6E7C1" />
    <circle cx="74" cy="50" r="4" fill="#E8D6A8" />
    <circle cx="87" cy="60" r="3" fill="#E8D6A8" />

    {/* Ridges */}
    <path d="M0 132 L50 104 L96 118 L150 92 L200 112 L250 96 L300 110 L350 90 L400 104 L400 160 L0 160 Z" fill="#56608A" />
    <path d="M0 150 C 70 128 130 136 190 144 C 260 152 320 126 400 134 L400 190 L0 190 Z" fill="#3E5A55" />

    {/* River confluence in the valley: two streams wind down and meet */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M150 140 C 190 146 196 156 222 156 C 236 156 240 160 248 162" stroke="#2F4A45" strokeWidth="8" />
      <path d="M368 140 C 330 146 318 158 290 156 C 270 155 258 158 248 162" stroke="#2F4A45" strokeWidth="8" />
      <path d="M248 162 C 244 170 252 178 240 188" stroke="#2F4A45" strokeWidth="12" />
      <path d="M150 140 C 190 146 196 156 222 156 C 236 156 240 160 248 162" stroke="#A9C4D6" strokeWidth="4" />
      <path d="M368 140 C 330 146 318 158 290 156 C 270 155 258 158 248 162" stroke="#A9C4D6" strokeWidth="4" />
      <path d="M248 162 C 244 170 252 178 240 188" stroke="#C6DBE8" strokeWidth="7" />
    </g>

    {/* Terraced hills with lit village windows */}
    <path d="M0 176 C 80 156 160 166 230 176 C 300 186 350 162 400 166 L400 230 L0 230 Z" fill="#5E7F6A" />
    <g fill="none" stroke="#6E9078" strokeWidth="2" strokeLinecap="round">
      <path d="M0 192 C 90 174 170 184 250 190 C 310 194 360 180 400 182" />
      <path d="M0 207 C 100 191 180 200 260 205 C 320 208 370 196 400 198" />
    </g>
    <g>
      <rect x="320" y="148" width="14" height="10" fill="#E9DCC6" />
      <path d="M318 149 L327 142 L336 149 Z" fill="#7C5A3A" />
      <rect x="325" y="151" width="4" height="4" fill="#F2B661" />
      <rect x="344" y="152" width="12" height="9" fill="#E9DCC6" />
      <path d="M342 153 L350 147 L358 153 Z" fill="#7C5A3A" />
      <rect x="348" y="155" width="4" height="3" fill="#F2B661" />
      <rect x="110" y="150" width="13" height="9" fill="#E9DCC6" />
      <path d="M108 151 L116.5 144 L125 151 Z" fill="#7C5A3A" />
      <rect x="114" y="153" width="4" height="3" fill="#F2B661" />
    </g>

    {/* Courtyard and straw mat (pira) */}
    <path d="M0 214 C 120 202 260 206 400 212 L400 300 L0 300 Z" fill="#B98C63" />
    <rect x="20" y="226" width="270" height="44" rx="8" fill="#D8B15E" />
    <g stroke="#BF9748" strokeWidth="1.6">
      <path d="M20 236 h270 M20 248 h270 M20 260 h270" />
    </g>
    <circle cx="200" cy="250" r="46" fill="url(#maghe-glow)" />

    {/* Feast: leaf plates with Batuk rings and Tarul, a brass lamp */}
    <ellipse cx="190" cy="252" rx="22" ry="8" fill="#6E8F4E" />
    <ellipse cx="216" cy="258" rx="18" ry="6.5" fill="#6E8F4E" />
    <g fill="none" stroke="#5A3A22" strokeWidth="3.2">
      <circle cx="182" cy="250" r="4.2" />
      <circle cx="193" cy="252" r="4.2" />
    </g>
    <ellipse cx="203" cy="249" rx="4.5" ry="2.6" fill="#9B6B8E" />
    <ellipse cx="214" cy="257" rx="5" ry="2.8" fill="#9B6B8E" />
    <ellipse cx="222" cy="256" rx="4" ry="2.4" fill="#C9A06A" />
    <rect x="236" y="246" width="12" height="5" rx="2" fill="#C8952F" />
    <g className="scene-lamp">
      <path d="M242 236 C 238 241 238 245 242 247 C 246 245 246 241 242 236 Z" fill="#F7C04A" />
    </g>

    {/* Boi, seated, hand raised in blessing */}
    <ellipse cx="58" cy="252" rx="18" ry="6" fill="#3C3A4A" />
    <path d="M44 250 C 44 232 49 222 58 220 C 67 222 72 232 72 250 Z" fill="#EDE3D2" />
    <path d="M48 224 L68 246" stroke="#8A6A3C" strokeWidth="3" strokeLinecap="round" />
    <path d="M68 230 C 80 226 88 222 94 214" stroke="#EDE3D2" strokeWidth="5" strokeLinecap="round" fill="none" />
    <circle cx="95" cy="213" r="3" fill="#A86B45" />
    <circle cx="58" cy="210" r="8" fill="#A86B45" />
    <path d="M50 205 L51 198 L65 198 L66 205 Z" fill="#7C2D12" />
    <path d="M52 201 l2 -3 l2 3 z M57 201 l2 -3 l2 3 z M62 201 l2 -3 l1.5 3 z" fill="#E2B23C" />

    {/* Bhaai, seated by the plate */}
    <ellipse cx="136" cy="254" rx="13" ry="5" fill="#3C3A4A" />
    <path d="M126 252 C 126 238 130 232 136 230 C 142 232 146 238 146 252 Z" fill="#A0442A" />
    <circle cx="136" cy="222" r="7" fill="#A86B45" />
    <path d="M129 219 C 130 213 142 213 143 219" fill="#2B1D14" />
    <circle cx="136" cy="215" r="1.6" fill="#C8372D" />

    {/* Nani, standing in her Ghalek with a woven basket */}
    <path d="M308 196 L332 196 L338 238 L302 238 Z" fill="#2E3A5C" />
    <g stroke="#475681" strokeWidth="1">
      <path d="M311 200 L308 236 M317 200 L316 236 M323 200 L324 236 M329 200 L332 236" />
    </g>
    <rect x="307" y="192" width="26" height="6" rx="2" fill="#E9C46A" />
    <path d="M309 170 C 309 166 331 166 331 170 L333 194 L307 194 Z" fill="#7C2D12" />
    <path d="M309 168 L333 168 L331 194 L321 194 Z" fill="#A3192B" />
    <path d="M309 168 L321 194" stroke="#E2B23C" strokeWidth="2" />
    <circle cx="320" cy="158" r="9" fill="#A86B45" />
    <circle cx="327" cy="152" r="5" fill="#2B1D14" />
    <path d="M311 156 C 312 148 328 147 329 156" fill="#2B1D14" />
    <circle cx="311.5" cy="162" r="2" fill="#E2B23C" />
    <circle cx="328.5" cy="162" r="2" fill="#E2B23C" />
    <path d="M336 200 L362 200 L357 226 L341 226 Z" fill="#B88A4A" />
    <g stroke="#8E6532" strokeWidth="1.1">
      <path d="M338 207 h22 M339 214 h20 M340 220 h18 M343 200 l4 26 M350 200 v26 M357 200 l-4 26" />
    </g>
    <path d="M333 196 C 338 192 342 194 342 200" stroke="#7C2D12" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <rect x="308" y="238" width="8" height="4" rx="1.5" fill="#5B3A22" />
    <rect x="325" y="238" width="8" height="4" rx="1.5" fill="#5B3A22" />
  </svg>
);

/**
 * Scene 3 art: a Sorathi night in a firelit courtyard. Object centres match data/scenes.ts:
 * night sky (328,48) · Sirbandi (200,81) · dancer (200,192) · Madal hands (72,228) · grandmother's Mundri (328,177) ·
 * watching villagers (120,123).
 */
const SorathiArt: React.FC<ArtProps> = ({ className = '', titleId }) => (
  <svg viewBox="0 0 400 300" role="img" aria-labelledby={titleId} className={`block w-full h-full ${className}`}>
    <title id={titleId}>
      A Sorathi night: under the stars, a lead dancer in a crimson choli, emerald skirt and gold Sirbandi dances in a firelit
      courtyard while a man plays the Madal, a grandmother wearing gold Mundri watches, and villagers sit in a row behind.
    </title>
    <defs>
      <linearGradient id="sorathi-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1E2440" />
        <stop offset="1" stopColor="#3A2F4A" />
      </linearGradient>
      <radialGradient id="sorathi-glow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#F08A3C" stopOpacity="0.55" />
        <stop offset="1" stopColor="#F08A3C" stopOpacity="0" />
      </radialGradient>
    </defs>

    <rect width="400" height="300" fill="url(#sorathi-sky)" />
    <g fill="#F8F4EC">
      <circle cx="328" cy="48" r="1.8" />
      <circle cx="312" cy="30" r="1.1" />
      <circle cx="346" cy="62" r="1.2" />
      <circle cx="360" cy="34" r="1.4" />
      <circle cx="292" cy="56" r="1" />
      <circle cx="250" cy="24" r="1.2" />
      <circle cx="170" cy="38" r="1" />
      <circle cx="60" cy="28" r="1.3" />
      <circle cx="110" cy="54" r="1" />
      <circle cx="30" cy="66" r="0.9" />
    </g>
    <path d="M300 22 C 320 40 336 52 372 70" stroke="#F8F4EC" strokeWidth="10" opacity="0.06" strokeLinecap="round" />

    {/* Dark ridges and houses with lit windows */}
    <path d="M0 120 L60 96 L120 112 L180 90 L240 108 L300 92 L360 110 L400 100 L400 160 L0 160 Z" fill="#2A2F45" />
    <rect x="20" y="118" width="40" height="26" fill="#3B3346" />
    <path d="M16 120 L40 104 L64 120 Z" fill="#2B2230" />
    <rect x="34" y="126" width="8" height="8" fill="#F2B661" />
    <rect x="352" y="120" width="36" height="24" fill="#3B3346" />
    <path d="M348 122 L370 108 L392 122 Z" fill="#2B2230" />
    <rect x="364" y="128" width="8" height="7" fill="#F2B661" />

    {/* Courtyard lit by the fire */}
    <path d="M0 150 C 120 140 280 142 400 150 L400 300 L0 300 Z" fill="#6E4A33" />
    <circle cx="290" cy="236" r="110" fill="url(#sorathi-glow)" />

    {/* Watching villagers, seated in a row */}
    <g>
      {[60, 92, 120, 150, 180].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 13} 160 C ${x - 13} 140 ${x - 8} 134 ${x} 132 C ${x + 8} 134 ${x + 13} 140 ${x + 13} 160 Z`} fill={i % 2 ? '#463A55' : '#3A3550'} />
          <circle cx={x} cy={124} r="8" fill="#8A5A40" />
          <circle cx={x - 2.5} cy={123} r="1.2" fill="#F8F4EC" />
          <circle cx={x + 2.5} cy={123} r="1.2" fill="#F8F4EC" />
        </g>
      ))}
    </g>

    {/* Bonfire */}
    <ellipse cx="290" cy="252" rx="26" ry="7" fill="#4A2E1B" />
    <path d="M272 250 L308 244 M276 244 L306 252" stroke="#5E3A22" strokeWidth="5" strokeLinecap="round" />
    <g className="scene-bonfire">
      <path d="M290 206 C 274 226 272 242 290 250 C 308 242 306 226 290 206 Z" fill="#EE8636" />
      <path d="M290 222 C 282 232 282 244 290 248 C 298 244 298 232 290 222 Z" fill="#F7C04A" />
    </g>

    {/* Lead dancer: gold Sirbandi, crimson choli, emerald skirt with crimson hem, arms raised */}
    <path d="M178 160 L222 160 L238 232 L162 232 Z" fill="#2F6B4F" />
    <path d="M162 232 L238 232 L236 224 L164 224 Z" fill="#A3192B" />
    <g stroke="#3E8462" strokeWidth="1.2">
      <path d="M184 164 L174 230 M193 164 L190 230 M207 164 L210 230 M216 164 L226 230" />
    </g>
    <rect x="180" y="152" width="40" height="9" rx="3" fill="#E9C46A" />
    <path d="M184 118 C 184 112 216 112 216 118 L220 154 L180 154 Z" fill="#A3192B" />
    <path d="M186 122 C 196 136 204 136 214 122" stroke="#E2B23C" strokeWidth="2.5" fill="none" />
    <g fill="#E2B23C">
      <circle cx="192" cy="128" r="2" />
      <circle cx="200" cy="132" r="2.2" />
      <circle cx="208" cy="128" r="2" />
    </g>
    <path d="M184 122 C 168 112 160 96 166 80" stroke="#A86B45" strokeWidth="6" strokeLinecap="round" fill="none" />
    <path d="M216 122 C 234 116 244 104 244 90" stroke="#A86B45" strokeWidth="6" strokeLinecap="round" fill="none" />
    <circle cx="200" cy="96" r="15" fill="#A86B45" />
    <path d="M185 92 C 186 78 214 78 215 92 C 210 86 190 86 185 92 Z" fill="#2B1D14" />
    <circle cx="210" cy="78" r="6" fill="#2B1D14" />
    <path d="M186 86 C 192 80 208 80 214 86" stroke="#E2B23C" strokeWidth="2" fill="none" />
    <path d="M190 84 L190 90 M200 81 L200 89 M210 84 L210 90" stroke="#E2B23C" strokeWidth="1.6" />
    <circle cx="200" cy="80" r="3" fill="#E9C46A" />
    <circle cx="185.5" cy="100" r="2.6" fill="#E2B23C" />

    {/* Madal player, seated, drum across his lap */}
    <ellipse cx="74" cy="250" rx="24" ry="7" fill="#3C3A4A" />
    <path d="M56 248 C 56 226 62 214 74 212 C 86 214 92 226 92 248 Z" fill="#EDE3D2" />
    <circle cx="74" cy="200" r="10" fill="#A86B45" />
    <path d="M64 195 L65 187 L83 187 L84 195 Z" fill="#7C2D12" />
    <path d="M67 191 l2 -3 l2 3 z M73 191 l2 -3 l2 3 z M79 191 l2 -3 l1.5 3 z" fill="#E2B23C" />
    <rect x="44" y="222" width="62" height="20" rx="10" fill="#8A5A2E" />
    <ellipse cx="44" cy="232" rx="5" ry="10" fill="#E9DCC6" />
    <ellipse cx="106" cy="232" rx="6.5" ry="11" fill="#E9DCC6" />
    <circle cx="106" cy="232" r="3" fill="#2B2230" />
    <g stroke="#E9DCC6" strokeWidth="1" opacity="0.8">
      <path d="M50 223 L58 241 M62 223 L70 241 M74 223 L82 241 M86 223 L94 241 M98 223 L102 241" />
    </g>
    <circle cx="48" cy="220" r="5" fill="#A86B45" />
    <circle cx="100" cy="218" r="5" fill="#A86B45" />

    {/* Grandmother, seated, gold Mundri */}
    <path d="M318 214 C 318 196 324 186 336 184 C 348 186 354 196 354 214 Z" fill="#4A2E3A" />
    <ellipse cx="336" cy="216" rx="22" ry="6" fill="#3B2630" />
    <circle cx="340" cy="172" r="11" fill="#9C6440" />
    <path d="M328 168 C 330 158 350 158 352 168 C 350 162 330 162 328 168 Z" fill="#E9E1D6" />
    <circle cx="329" cy="176" r="5" fill="none" stroke="#E2B23C" strokeWidth="2.4" />
  </svg>
);

/**
 * Scene 4 art: the haat bazaar by day. Object centres match data/scenes.ts:
 * Dhan Maya (224,150) · honey (160,222) · red cloth (288,222) · goat (56,216) · coins (224,258) · dog (352,258).
 */
const BazaarArt: React.FC<ArtProps> = ({ className = '', titleId }) => (
  <svg viewBox="0 0 400 300" role="img" aria-labelledby={titleId} className={`block w-full h-full ${className}`}>
    <title id={titleId}>
      Market day at a hill bazaar: striped stall awnings, Dhan Maya behind her mat of honey jars and red handspun cloth with
      coins in front, a tethered goat on the left and a dog resting on the right.
    </title>
    <defs>
      <linearGradient id="bazaar-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#CFE3EC" />
        <stop offset="1" stopColor="#F4EAD8" />
      </linearGradient>
    </defs>

    <rect width="400" height="300" fill="url(#bazaar-sky)" />
    <path d="M0 110 L60 84 L130 100 L190 78 L260 96 L330 80 L400 96 L400 150 L0 150 Z" fill="#9FB8C9" />
    <path d="M0 130 C 90 112 170 120 250 126 C 320 131 360 116 400 118 L400 170 L0 170 Z" fill="#A3C0A3" />

    {/* Distant stalls with striped awnings */}
    {[[20, 128], [300, 120], [350, 132]].map(([x, y]) => (
      <g key={x}>
        <rect x={x + 4} y={y + 12} width="40" height="22" fill="#E9DCC6" />
        <path d={`M${x} ${y + 12} L${x + 48} ${y + 12} L${x + 44} ${y} L${x + 4} ${y} Z`} fill="#A0442A" />
        <path d={`M${x + 12} ${y} L${x + 10} ${y + 12} M${x + 24} ${y} L${x + 24} ${y + 12} M${x + 36} ${y} L${x + 38} ${y + 12}`} stroke="#E9C46A" strokeWidth="4" />
      </g>
    ))}

    {/* Market ground */}
    <path d="M0 168 C 120 158 280 160 400 166 L400 300 L0 300 Z" fill="#D9B285" />
    <g stroke="#C9A174" strokeWidth="1.2"><path d="M20 290 h50 M300 292 h60 M120 296 h40" /></g>

    {/* Main stall awning */}
    <rect x="128" y="96" width="4" height="96" fill="#6B4A2E" />
    <rect x="316" y="96" width="4" height="96" fill="#6B4A2E" />
    <path d="M116 100 L332 100 L322 80 L126 80 Z" fill="#A0442A" />
    <g stroke="#E9C46A" strokeWidth="7">
      <path d="M150 80 L146 100 M180 80 L178 100 M210 80 L210 100 M240 80 L242 100 M270 80 L274 100 M300 80 L306 100" />
    </g>

    {/* Dhan Maya behind the mat */}
    <path d="M206 168 L242 168 L246 206 L202 206 Z" fill="#2E3A5C" />
    <rect x="206" y="162" width="36" height="7" rx="2" fill="#E9C46A" />
    <path d="M208 134 C 208 128 240 128 240 134 L242 164 L206 164 Z" fill="#7C2D12" />
    <circle cx="224" cy="120" r="11" fill="#A86B45" />
    <path d="M212 118 C 212 104 236 104 236 118 C 232 110 216 110 212 118 Z" fill="#C8952F" />
    <circle cx="213" cy="124" r="2" fill="#E2B23C" />
    <circle cx="235" cy="124" r="2" fill="#E2B23C" />
    <path d="M240 140 C 252 150 254 160 246 170" stroke="#A86B45" strokeWidth="5" strokeLinecap="round" fill="none" />

    {/* The mat of goods */}
    <path d="M110 206 L340 206 L360 272 L92 272 Z" fill="#E9DCC6" />
    <path d="M92 272 L360 272 L357 264 L95 264 Z" fill="#A0442A" />
    <g fill="#2E3A5C"><path d="M100 272 l6 -8 l6 8 z M124 272 l6 -8 l6 8 z M148 272 l6 -8 l6 8 z M296 272 l6 -8 l6 8 z M320 272 l6 -8 l6 8 z M344 272 l6 -8 l6 8 z" /></g>

    {/* Honey jars */}
    {[[146, 214], [162, 220], [178, 214]].map(([x, y]) => (
      <g key={x}>
        <rect x={x - 9} y={y} width="18" height="22" rx="5" fill="#D9922E" />
        <rect x={x - 7} y={y - 5} width="14" height="6" rx="2" fill="#8A5A2E" />
        <rect x={x - 5} y={y + 5} width="4" height="10" rx="2" fill="#F3C46A" opacity="0.7" />
      </g>
    ))}

    {/* Folded red handspun cloth */}
    <rect x="266" y="226" width="46" height="9" rx="2" fill="#A3192B" />
    <rect x="268" y="217" width="42" height="9" rx="2" fill="#B8323F" />
    <rect x="270" y="208" width="38" height="9" rx="2" fill="#A3192B" />
    <g stroke="#E9C46A" strokeWidth="1.3"><path d="M266 230 h46 M268 221 h42 M270 212 h38" /></g>

    {/* Coins */}
    <g fill="#E2B23C" stroke="#B07F22" strokeWidth="1">
      <circle cx="214" cy="256" r="5" />
      <circle cx="226" cy="259" r="5" />
      <circle cx="236" cy="254" r="5" />
    </g>

    {/* Goat, tethered */}
    <path d="M14 230 L14 196" stroke="#6B4A2E" strokeWidth="3" />
    <path d="M14 204 C 24 206 30 208 36 212" stroke="#8A6A44" strokeWidth="1.4" fill="none" />
    <ellipse cx="58" cy="222" rx="24" ry="13" fill="#F1E9DC" />
    <path d="M38 226 L36 246 M46 230 L46 248 M68 230 L68 248 M76 226 L78 246" stroke="#5B3A22" strokeWidth="3" strokeLinecap="round" />
    <path d="M78 214 C 86 206 90 200 92 196 L98 208 C 94 214 88 218 80 222 Z" fill="#F1E9DC" />
    <path d="M92 196 C 90 188 86 186 82 186 M95 197 C 96 189 99 186 102 186" stroke="#7C5A3A" strokeWidth="2" fill="none" strokeLinecap="round" />
    <circle cx="94" cy="203" r="1.4" fill="#2B1D14" />
    <path d="M44 214 C 52 210 62 212 70 216" stroke="#C9A98A" strokeWidth="2" fill="none" />

    {/* Dog, resting */}
    <ellipse cx="352" cy="262" rx="22" ry="9" fill="#9C6A3E" />
    <circle cx="374" cy="254" r="9" fill="#9C6A3E" />
    <path d="M370 246 L366 238 L376 244 Z" fill="#7C522E" />
    <circle cx="378" cy="252" r="1.3" fill="#2B1D14" />
    <path d="M330 262 C 322 258 320 252 324 248" stroke="#9C6A3E" strokeWidth="4" strokeLinecap="round" fill="none" />
  </svg>
);

/** The illustration for a scene, by id (Scene 1 when unknown). */
export const SceneArt: React.FC<{ sceneId?: string; className?: string; titleId?: string }> = ({
  sceneId = 'scene-morning',
  className,
  titleId,
}) => {
  const id = titleId ?? `${sceneId}-title`;
  if (sceneId === 'village') return <img id={id} src={VILLAGE_POSTER} alt="A Magar hill village with a round house, a feast, a dancer and a bazaar" className={`block w-full h-full object-cover ${className ?? ''}`} />;
  if (sceneId === 'attire') return <img id={id} src={ATTIRE_POSTER} alt="A woman and a man in Magar dress, standing in a courtyard in front of a round house" className={`block w-full h-full object-cover ${className ?? ''}`} />;
  if (sceneId === 'scene-maghe') return <MagheArt className={className} titleId={id} />;
  if (sceneId === 'scene-sorathi') return <SorathiArt className={className} titleId={id} />;
  if (sceneId === 'scene-bazaar') return <BazaarArt className={className} titleId={id} />;
  return <MorningArt className={className} titleId={titleId ?? 'scene-art-title'} />;
};
