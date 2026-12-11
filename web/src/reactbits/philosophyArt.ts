/**
 * Generates bespoke, copyright-free SVG poster illustrations for TarkaStage philosophy cards.
 * Every poster shares the archival shadow-theatre palette (#190e09, #a63a2b, #f2c26b, #f6ebd5).
 */

export interface PosterInput {
  id: string;
  slug: string;
  title: string;
  tradition: string;
  category: string;
}

const escapeXml = (text: string): string =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const MOTIFS: Record<string, string> = {
  "platos-cave": `
    <circle cx="365" cy="195" r="145" fill="#f2c26b" fill-opacity="0.22"/>
    <circle cx="365" cy="195" r="78" fill="#fff2d0" fill-opacity="0.72"/>
    <polygon points="365,195 70,520 320,520" fill="#f2c26b" fill-opacity="0.18"/>
    <path d="M55 520 V170 Q55 95 160 95 L250 118 L285 265 L260 520 Z" fill="#180d08" fill-opacity="0.95"/>
    <circle cx="170" cy="395" r="24" fill="#a63a2b" fill-opacity="0.9"/>
    <rect x="158" y="418" width="24" height="62" rx="8" fill="#120905"/>
    <circle cx="385" cy="382" r="14" fill="#180d08"/>
    <path d="M372 398 L398 398 L406 472 L364 472 Z" fill="#180d08"/>
  `,
  "golden-mean": `
    <circle cx="260" cy="215" r="150" fill="none" stroke="#f2c26b" stroke-opacity="0.32" stroke-width="2"/>
    <circle cx="260" cy="215" r="96" fill="#f2c26b" fill-opacity="0.2"/>
    <rect x="255" y="135" width="10" height="310" rx="5" fill="#f2c26b"/>
    <polygon points="210,445 310,445 288,425 232,425" fill="#d98a3c"/>
    <line x1="120" y1="205" x2="400" y2="205" stroke="#f6ebd5" stroke-width="7" stroke-linecap="round"/>
    <line x1="120" y1="205" x2="90" y2="295" stroke="#c9b79a" stroke-width="2"/>
    <line x1="120" y1="205" x2="150" y2="295" stroke="#c9b79a" stroke-width="2"/>
    <path d="M84 295 Q120 330 156 295 Z" fill="#a63a2b"/>
    <line x1="400" y1="205" x2="370" y2="295" stroke="#c9b79a" stroke-width="2"/>
    <line x1="400" y1="205" x2="430" y2="295" stroke="#c9b79a" stroke-width="2"/>
    <path d="M364 295 Q400 330 436 295 Z" fill="#f2c26b"/>
    <circle cx="260" cy="205" r="13" fill="#f6ebd5"/>
  `,
  "ship-of-theseus": `
    <circle cx="260" cy="180" r="128" fill="#f2c26b" fill-opacity="0.24"/>
    <circle cx="260" cy="180" r="68" fill="#f6ebd5" fill-opacity="0.78"/>
    <path d="M0 390 Q130 362 260 390 T520 390 L520 520 L0 520 Z" fill="#7c3a20" fill-opacity="0.65"/>
    <g transform="translate(260 355)">
      <path d="M-125 0 L132 0 L92 52 L-86 52 Z" fill="#180d08" stroke="#f2c26b" stroke-width="3"/>
      <rect x="-5" y="-175" width="10" height="178" fill="#f6ebd5"/>
      <path d="M12 -162 L118 -16 L12 -16 Z" fill="#a63a2b"/>
      <path d="M-12 -136 L-98 -16 L-12 -16 Z" fill="#f2c26b" fill-opacity="0.9"/>
    </g>
    <path d="M0 432 Q130 408 260 432 T520 432 L520 520 L0 520 Z" fill="#180d08" fill-opacity="0.9"/>
  `,
  "the-ship": `
    <circle cx="260" cy="180" r="128" fill="#f2c26b" fill-opacity="0.24"/>
    <circle cx="260" cy="180" r="68" fill="#f6ebd5" fill-opacity="0.78"/>
    <g transform="translate(260 355)">
      <path d="M-125 0 L132 0 L92 52 L-86 52 Z" fill="#180d08" stroke="#f2c26b" stroke-width="3"/>
      <rect x="-5" y="-175" width="10" height="178" fill="#f6ebd5"/>
      <path d="M12 -162 L118 -16 L12 -16 Z" fill="#a63a2b"/>
      <path d="M-12 -136 L-98 -16 L-12 -16 Z" fill="#f2c26b" fill-opacity="0.9"/>
    </g>
  `,
  "karma-and-duty": `
    <circle cx="260" cy="235" r="136" fill="none" stroke="#f2c26b" stroke-width="10"/>
    <circle cx="260" cy="235" r="102" fill="none" stroke="#a63a2b" stroke-width="3"/>
    <circle cx="260" cy="235" r="24" fill="#f6ebd5"/>
    <g stroke="#f2c26b" stroke-width="5" stroke-linecap="round">
      <line x1="260" y1="99" x2="260" y2="371"/>
      <line x1="124" y1="235" x2="396" y2="235"/>
      <line x1="164" y1="139" x2="356" y2="331"/>
      <line x1="356" y1="139" x2="164" y2="331"/>
    </g>
    <path d="M165 442 Q260 375 355 442 Q260 468 165 442 Z" fill="#a63a2b" fill-opacity="0.88"/>
  `,
  "stoic-control": `
    <path d="M40 165 Q160 120 260 155 T480 140" fill="none" stroke="#a63a2b" stroke-opacity="0.55" stroke-width="4" stroke-dasharray="16 12"/>
    <path d="M30 330 Q150 295 260 325 T490 305" fill="none" stroke="#a63a2b" stroke-opacity="0.5" stroke-width="4" stroke-dasharray="14 14"/>
    <circle cx="260" cy="245" r="158" fill="none" stroke="#c9b79a" stroke-opacity="0.32" stroke-width="2" stroke-dasharray="8 10"/>
    <circle cx="260" cy="245" r="104" fill="#f2c26b" fill-opacity="0.22" stroke="#f2c26b" stroke-width="4"/>
    <circle cx="260" cy="245" r="56" fill="#f6ebd5" fill-opacity="0.9"/>
    <circle cx="260" cy="245" r="18" fill="#180d08"/>
  `,
  "middle-way": `
    <circle cx="260" cy="240" r="148" fill="#f2c26b" fill-opacity="0.16"/>
    <line x1="65" y1="145" x2="455" y2="145" stroke="#c9b79a" stroke-opacity="0.45" stroke-width="3"/>
    <path d="M65 200 Q260 220 455 200" fill="none" stroke="#d98a3c" stroke-width="4"/>
    <line x1="65" y1="255" x2="455" y2="255" stroke="#f6ebd5" stroke-width="6" stroke-linecap="round"/>
    <circle cx="260" cy="255" r="16" fill="#f2c26b"/>
    <path d="M65 315 Q260 390 455 315" fill="none" stroke="#a63a2b" stroke-width="4"/>
    <circle cx="115" cy="255" r="46" fill="none" stroke="#f2c26b" stroke-opacity="0.45" stroke-width="2"/>
    <circle cx="405" cy="255" r="46" fill="none" stroke="#f2c26b" stroke-opacity="0.45" stroke-width="2"/>
  `,
  "rope-and-snake": `
    <polygon points="155,145 450,435 120,455" fill="#f2c26b" fill-opacity="0.22"/>
    <circle cx="155" cy="145" r="52" fill="#f2c26b" fill-opacity="0.45"/>
    <circle cx="155" cy="145" r="24" fill="#fff4d6"/>
    <path d="M128 168 L182 168 L170 198 L140 198 Z" fill="#a63a2b"/>
    <path d="M165 395 C205 320 265 435 310 350 C345 282 405 390 435 340" fill="none" stroke="#f6ebd5" stroke-width="14" stroke-linecap="round"/>
    <path d="M165 395 C205 320 265 435 310 350 C345 282 405 390 435 340" fill="none" stroke="#a63a2b" stroke-width="4" stroke-dasharray="10 10" stroke-linecap="round"/>
  `,
  "wu-wei": `
    <circle cx="355" cy="165" r="88" fill="#f6ebd5" fill-opacity="0.72"/>
    <path d="M0 325 C120 275 210 385 330 330 C420 288 475 340 520 320 L520 490 L0 490 Z" fill="#f2c26b" fill-opacity="0.22"/>
    <path d="M0 365 C140 315 225 425 355 365 C430 330 480 370 520 355" fill="none" stroke="#f2c26b" stroke-width="5"/>
    <path d="M0 405 C140 355 225 465 355 405 C430 370 480 410 520 395" fill="none" stroke="#a63a2b" stroke-width="4"/>
    <path d="M148 470 Q158 295 198 115" fill="none" stroke="#180d08" stroke-width="14" stroke-linecap="round"/>
    <path d="M210 470 Q218 320 250 155" fill="none" stroke="#180d08" stroke-width="9" stroke-linecap="round"/>
    <ellipse cx="212" cy="145" rx="22" ry="7" transform="rotate(-24 212 145)" fill="#f2c26b"/>
    <ellipse cx="176" cy="215" rx="24" ry="7" transform="rotate(20 176 215)" fill="#d98a3c"/>
  `,
  "ubuntu-bond": `
    <circle cx="260" cy="245" r="154" fill="none" stroke="#f2c26b" stroke-opacity="0.38" stroke-width="3"/>
    <circle cx="260" cy="245" r="98" fill="#a63a2b" fill-opacity="0.4"/>
    <path d="M260 158 C295 208 298 258 260 282 C222 258 225 208 260 158 Z" fill="#f2c26b"/>
    <path d="M260 185 C280 218 280 248 260 264 C240 248 240 218 260 185 Z" fill="#fff3d2"/>
    <g fill="#180d08" stroke="#f2c26b" stroke-width="2">
      <circle cx="148" cy="255" r="24"/>
      <circle cx="372" cy="255" r="24"/>
      <circle cx="204" cy="365" r="24"/>
      <circle cx="316" cy="365" r="24"/>
      <circle cx="260" cy="112" r="22"/>
    </g>
  `,
  "universal-rule": `
    <circle cx="260" cy="150" r="88" fill="#f2c26b" fill-opacity="0.32"/>
    <polygon points="260,82 276,136 330,150 276,164 260,218 244,164 190,150 244,136" fill="#f6ebd5"/>
    <path d="M55 445 V295 Q157 205 260 295 Q363 205 465 295 V445 H415 V325 Q363 270 285 325 V445 H235 V325 Q157 270 105 325 V445 Z" fill="#180d08" stroke="#f2c26b" stroke-width="3"/>
    <line x1="35" y1="295" x2="485" y2="295" stroke="#a63a2b" stroke-width="6"/>
  `,
  "greatest-good": `
    <circle cx="150" cy="170" r="64" fill="#f2c26b" fill-opacity="0.3"/>
    <circle cx="370" cy="170" r="96" fill="#f2c26b" fill-opacity="0.45"/>
    <path d="M240 480 L252 300 L125 145" fill="none" stroke="#a63a2b" stroke-width="18" stroke-linecap="round"/>
    <path d="M275 480 L264 300 L385 150" fill="none" stroke="#f2c26b" stroke-width="24" stroke-linecap="round"/>
    <circle cx="385" cy="150" r="32" fill="#f6ebd5"/>
    <circle cx="125" cy="145" r="18" fill="#a63a2b"/>
  `,
  "existential-choice": `
    <circle cx="260" cy="170" r="120" fill="#a63a2b" fill-opacity="0.32"/>
    <polygon points="40,460 260,295 480,460" fill="#180d08"/>
    <circle cx="260" cy="250" r="62" fill="#d98a3c" stroke="#f2c26b" stroke-width="4"/>
    <path d="M235 286 L252 212 L274 286" fill="#180d08"/>
    <g fill="#f6ebd5">
      <circle cx="120" cy="110" r="4"/>
      <circle cx="395" cy="95" r="5"/>
      <circle cx="195" cy="72" r="3"/>
      <circle cx="320" cy="135" r="3.5"/>
    </g>
  `,
  "socrates-question": `
    <circle cx="260" cy="240" r="144" fill="#f2c26b" fill-opacity="0.16"/>
    <circle cx="260" cy="240" r="108" fill="none" stroke="#c9b79a" stroke-opacity="0.4" stroke-width="2" stroke-dasharray="10 10"/>
    <circle cx="260" cy="240" r="70" fill="none" stroke="#f2c26b" stroke-opacity="0.6" stroke-width="3"/>
    <rect x="248" y="290" width="24" height="150" rx="6" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <path d="M260 154 C290 202 292 254 260 282 C228 254 230 202 260 154 Z" fill="#f2c26b"/>
    <path d="M260 184 C276 214 276 244 260 262 C244 244 244 214 260 184 Z" fill="#fff4d6"/>
  `,
  "confucius-ritual": `
    <rect x="92" y="132" width="336" height="16" rx="4" fill="#f6ebd5"/>
    <rect x="112" y="148" width="16" height="292" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <rect x="392" y="148" width="16" height="292" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <rect x="166" y="182" width="32" height="140" rx="6" fill="#a63a2b"/>
    <rect x="218" y="182" width="32" height="118" rx="6" fill="#d98a3c"/>
    <rect x="270" y="182" width="32" height="118" rx="6" fill="#f2c26b"/>
    <rect x="322" y="182" width="32" height="140" rx="6" fill="#f6ebd5"/>
  `,
  "buddha-impermanence": `
    <circle cx="348" cy="176" r="76" fill="#f2c26b" fill-opacity="0.26"/>
    <circle cx="348" cy="176" r="44" fill="#f6ebd5" fill-opacity="0.82"/>
    <path d="M0 360 Q130 330 260 360 T520 360" fill="none" stroke="#f2c26b" stroke-width="4"/>
    <path d="M0 405 Q130 375 260 405 T520 405" fill="none" stroke="#a63a2b" stroke-width="4"/>
    <ellipse cx="165" cy="348" rx="34" ry="12" transform="rotate(-14 165 348)" fill="#f2c26b"/>
    <ellipse cx="290" cy="392" rx="32" ry="11" transform="rotate(12 290 392)" fill="#f6ebd5"/>
    <ellipse cx="400" cy="355" rx="28" ry="10" transform="rotate(-10 400 355)" fill="#d98a3c"/>
  `,
  "shankara-nonduality": `
    <circle cx="260" cy="168" r="96" fill="#f2c26b" fill-opacity="0.28"/>
    <circle cx="260" cy="168" r="54" fill="#fff2d0" fill-opacity="0.82"/>
    <path d="M20 340 Q95 270 170 340 T320 340 T470 340 L520 340 L520 490 L0 490 Z" fill="#180d08" stroke="#f2c26b" stroke-width="3"/>
    <path d="M0 405 Q130 372 260 405 T520 405" fill="none" stroke="#a63a2b" stroke-width="6"/>
  `,
  "descartes-doubt": `
    <circle cx="260" cy="245" r="128" fill="#f2c26b" fill-opacity="0.24"/>
    <rect x="110" y="150" width="66" height="190" rx="8" transform="rotate(-18 143 245)" fill="#180d08" fill-opacity="0.72" stroke="#c9b79a" stroke-opacity="0.45"/>
    <rect x="344" y="150" width="66" height="190" rx="8" transform="rotate(18 377 245)" fill="#180d08" fill-opacity="0.72" stroke="#c9b79a" stroke-opacity="0.45"/>
    <rect x="246" y="295" width="28" height="145" rx="6" fill="#180d08"/>
    <path d="M260 158 C292 208 294 260 260 288 C226 260 228 208 260 158 Z" fill="#f6ebd5"/>
    <circle cx="260" cy="238" r="14" fill="#f2c26b"/>
  `,
  "simone-de-beauvoir": `
    <polygon points="150,70 85,430 215,430" fill="#f2c26b" fill-opacity="0.18"/>
    <polygon points="260,55 190,430 330,430" fill="#a63a2b" fill-opacity="0.22"/>
    <polygon points="370,70 305,430 435,430" fill="#f2c26b" fill-opacity="0.18"/>
    <rect x="70" y="425" width="380" height="24" rx="8" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <circle cx="150" cy="295" r="20" fill="#f6ebd5"/>
    <circle cx="260" cy="285" r="22" fill="#f2c26b"/>
    <circle cx="370" cy="295" r="20" fill="#f6ebd5"/>
  `,
  "atheism-naturalism": `
    <circle cx="348" cy="176" r="18" fill="#f2c26b"/>
    <circle cx="288" cy="138" r="7" fill="#f6ebd5"/>
    <circle cx="395" cy="235" r="9" fill="#f6ebd5"/>
    <circle cx="316" cy="252" r="6" fill="#d98a3c"/>
    <rect x="130" y="290" width="160" height="32" rx="12" transform="rotate(-24 210 306)" fill="#180d08" stroke="#f2c26b" stroke-width="2.5"/>
    <circle cx="272" cy="272" r="20" fill="#f2c26b"/>
    <path d="M90 438 L185 330 L248 438" fill="none" stroke="#c9b79a" stroke-width="4" stroke-linecap="round"/>
  `,
  "theism-sacred-order": `
    <circle cx="260" cy="138" r="56" fill="#f2c26b" fill-opacity="0.28"/>
    <circle cx="260" cy="138" r="28" fill="#fff2d0"/>
    <path d="M260 166 L156 300 M260 166 L260 310 M260 166 L364 300" stroke="#f2c26b" stroke-opacity="0.55" stroke-width="2.5"/>
    <circle cx="156" cy="316" r="22" fill="#a63a2b" stroke="#f2c26b" stroke-width="2"/>
    <circle cx="260" cy="326" r="24" fill="#f6ebd5"/>
    <circle cx="364" cy="316" r="22" fill="#d98a3c" stroke="#f2c26b" stroke-width="2"/>
  `,
  "nietzsche-overcoming": `
    <circle cx="330" cy="158" r="64" fill="#f2c26b" fill-opacity="0.34"/>
    <circle cx="330" cy="158" r="34" fill="#f2c26b"/>
    <path d="M40 445 L185 280 L280 218 L390 345 L480 445 Z" fill="#180d08" stroke="#a63a2b" stroke-width="3"/>
    <path d="M245 148 Q285 118 320 144" fill="none" stroke="#f6ebd5" stroke-width="4" stroke-linecap="round"/>
  `,
  "locke-social-contract": `
    <rect x="112" y="176" width="296" height="22" rx="6" fill="#f6ebd5"/>
    <rect x="136" y="198" width="28" height="190" rx="5" fill="#a63a2b"/>
    <rect x="208" y="198" width="28" height="190" rx="5" fill="#d98a3c"/>
    <rect x="284" y="198" width="28" height="190" rx="5" fill="#f2c26b"/>
    <rect x="356" y="198" width="28" height="190" rx="5" fill="#f6ebd5"/>
    <rect x="92" y="388" width="336" height="26" rx="8" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
  `,
  "hume-cause-and-habit": `
    <rect x="76" y="366" width="368" height="26" rx="6" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <circle cx="195" cy="332" r="34" fill="#f6ebd5"/>
    <circle cx="322" cy="332" r="34" fill="#a63a2b" stroke="#f2c26b" stroke-width="2"/>
    <path d="M195 256 Q260 198 325 256" fill="none" stroke="#f2c26b" stroke-width="4" stroke-dasharray="10 8"/>
  `,
  "diogenes-cynicism": `
    <circle cx="290" cy="170" r="68" fill="#f2c26b" fill-opacity="0.3"/>
    <circle cx="290" cy="170" r="30" fill="#fff2d0"/>
    <rect x="282" y="200" width="16" height="225" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <rect x="148" y="328" width="106" height="96" rx="14" fill="#a63a2b" stroke="#f2c26b" stroke-width="2"/>
  `,
  "epicurus-garden": `
    <ellipse cx="190" cy="164" rx="52" ry="18" transform="rotate(-20 190 164)" fill="#f2c26b" fill-opacity="0.72"/>
    <ellipse cx="326" cy="158" rx="52" ry="18" transform="rotate(20 326 158)" fill="#f6ebd5" fill-opacity="0.72"/>
    <rect x="136" y="348" width="248" height="22" rx="6" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <circle cx="260" cy="322" r="24" fill="#d98a3c"/>
    <circle cx="152" cy="272" r="20" fill="#f6ebd5"/>
    <circle cx="368" cy="272" r="20" fill="#f6ebd5"/>
  `,
  "skepticism-epoche": `
    <circle cx="260" cy="148" r="56" fill="#f2c26b" fill-opacity="0.24"/>
    <circle cx="260" cy="148" r="28" fill="#f6ebd5"/>
    <rect x="248" y="210" width="24" height="215" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <rect x="116" y="220" width="288" height="16" rx="6" fill="#f6ebd5"/>
    <circle cx="144" cy="294" r="34" fill="#a63a2b"/>
    <circle cx="376" cy="294" r="34" fill="#d98a3c"/>
  `,
  "agnosticism-humility": `
    <circle cx="200" cy="220" r="82" fill="none" stroke="#f2c26b" stroke-width="4"/>
    <circle cx="200" cy="220" r="50" fill="none" stroke="#c9b79a" stroke-dasharray="8 8" stroke-width="2"/>
    <line x1="140" y1="265" x2="265" y2="170" stroke="#f6ebd5" stroke-width="5" stroke-linecap="round"/>
    <path d="M250 280 Q335 220 420 268 Q455 310 385 330 L270 330 Z" fill="#f6ebd5" fill-opacity="0.28"/>
    <rect x="75" y="405" width="370" height="18" rx="6" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
  `,
  "secular-humanism": `
    <path d="M90 365 Q260 220 430 365" fill="none" stroke="#f2c26b" stroke-width="8" stroke-linecap="round"/>
    <circle cx="170" cy="272" r="24" fill="#f6ebd5"/>
    <rect x="154" y="300" width="32" height="72" rx="8" fill="#a63a2b"/>
    <circle cx="350" cy="272" r="24" fill="#f6ebd5"/>
    <rect x="334" y="300" width="32" height="72" rx="8" fill="#d98a3c"/>
    <circle cx="260" cy="232" r="20" fill="#fff2d0"/>
  `,
  "pantheism-nature": `
    <circle cx="260" cy="215" r="118" fill="none" stroke="#f2c26b" stroke-opacity="0.45" stroke-width="3"/>
    <rect x="246" y="210" width="28" height="210" rx="8" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <circle cx="260" cy="185" r="56" fill="#f2c26b" fill-opacity="0.4"/>
    <circle cx="185" cy="235" r="36" fill="#a63a2b" fill-opacity="0.72"/>
    <circle cx="335" cy="235" r="36" fill="#d98a3c" fill-opacity="0.72"/>
    <path d="M135 422 Q260 390 385 422" fill="none" stroke="#f6ebd5" stroke-width="4"/>
  `,
  "charvaka-empiricism": `
    <rect x="92" y="368" width="336" height="26" rx="6" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <path d="M130 368 L225 368 L210 328 L145 328 Z" fill="#a63a2b"/>
    <ellipse cx="178" cy="282" rx="18" ry="34" fill="#f2c26b"/>
    <circle cx="305" cy="316" r="50" fill="#d98a3c" stroke="#f6ebd5" stroke-width="2"/>
    <rect x="282" y="256" width="46" height="16" rx="4" fill="#f6ebd5"/>
  `,
  "deism-clockwork": `
    <circle cx="260" cy="242" r="126" fill="none" stroke="#f2c26b" stroke-width="5"/>
    <circle cx="260" cy="242" r="78" fill="none" stroke="#c9b79a" stroke-dasharray="10 8" stroke-width="3"/>
    <circle cx="260" cy="242" r="28" fill="#fff2d0"/>
    <circle cx="368" cy="180" r="18" fill="#a63a2b" stroke="#f2c26b" stroke-width="2"/>
    <circle cx="152" cy="304" r="14" fill="#f6ebd5"/>
  `,
  "pragmatism-action": `
    <rect x="84" y="318" width="352" height="24" rx="6" fill="#f6ebd5"/>
    <rect x="112" y="342" width="44" height="96" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <rect x="364" y="342" width="44" height="96" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <circle cx="260" cy="272" r="44" fill="#a63a2b" stroke="#f2c26b" stroke-width="3"/>
    <rect x="220" y="308" width="80" height="10" fill="#f2c26b"/>
  `,
  "rationalism-geometry": `
    <circle cx="260" cy="250" r="124" fill="none" stroke="#c9b79a" stroke-width="3"/>
    <polygon points="260,126 368,314 152,314" fill="#f2c26b" fill-opacity="0.22" stroke="#f6ebd5" stroke-width="5"/>
    <circle cx="260" cy="248" r="16" fill="#a63a2b"/>
  `,
  "phenomenology-lived": `
    <rect x="110" y="366" width="300" height="22" rx="6" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <path d="M202 268 H318 L302 366 H218 Z" fill="#a63a2b" stroke="#f6ebd5" stroke-width="2"/>
    <path d="M240 232 Q256 205 242 182 M276 232 Q292 202 276 176" fill="none" stroke="#f2c26b" stroke-width="4" stroke-linecap="round"/>
  `,
  "nagarjuna-emptiness": `
    <line x1="260" y1="150" x2="145" y2="275" stroke="#c9b79a" stroke-width="2.5"/>
    <line x1="260" y1="150" x2="375" y2="275" stroke="#c9b79a" stroke-width="2.5"/>
    <line x1="145" y1="275" x2="375" y2="275" stroke="#c9b79a" stroke-width="2.5"/>
    <line x1="145" y1="275" x2="260" y2="395" stroke="#c9b79a" stroke-width="2.5"/>
    <line x1="375" y1="275" x2="260" y2="395" stroke="#c9b79a" stroke-width="2.5"/>
    <circle cx="260" cy="150" r="24" fill="#fff2d0"/>
    <circle cx="145" cy="275" r="22" fill="#f2c26b"/>
    <circle cx="375" cy="275" r="22" fill="#a63a2b"/>
    <circle cx="260" cy="395" r="22" fill="#d98a3c"/>
  `,
  "mahavira-anekantavada": `
    <polygon points="260,126 356,210 326,348 194,348 164,210" fill="#f2c26b" fill-opacity="0.24" stroke="#f6ebd5" stroke-width="4"/>
    <circle cx="260" cy="246" r="32" fill="#fff2d0"/>
    <line x1="260" y1="126" x2="260" y2="348" stroke="#a63a2b" stroke-width="3"/>
    <line x1="164" y1="210" x2="356" y2="210" stroke="#d98a3c" stroke-width="3"/>
  `,
  "ibn-sina-floating": `
    <circle cx="260" cy="185" r="30" fill="#f6ebd5"/>
    <polygon points="260,218 326,356 194,356" fill="#180d08" stroke="#f2c26b" stroke-width="3"/>
    <ellipse cx="260" cy="285" rx="18" ry="32" fill="#fff2d0"/>
    <circle cx="260" cy="285" r="118" fill="none" stroke="#f2c26b" stroke-opacity="0.35" stroke-dasharray="10 10" stroke-width="2"/>
  `,
  "zhuangzi-butterfly": `
    <ellipse cx="212" cy="235" rx="68" ry="38" transform="rotate(-24 212 235)" fill="#f2c26b" fill-opacity="0.82"/>
    <ellipse cx="308" cy="235" rx="68" ry="38" transform="rotate(24 308 235)" fill="#d98a3c" fill-opacity="0.82"/>
    <rect x="254" y="195" width="12" height="92" rx="6" fill="#180d08" stroke="#f6ebd5" stroke-width="2"/>
    <rect x="135" y="388" width="250" height="22" rx="8" fill="#a63a2b"/>
  `,
  "rawls-veil": `
    <rect x="118" y="138" width="284" height="104" rx="10" fill="#a63a2b" stroke="#f2c26b" stroke-width="2"/>
    <rect x="150" y="268" width="76" height="156" fill="#f6ebd5"/>
    <rect x="294" y="330" width="76" height="94" fill="#f2c26b"/>
    <circle cx="260" cy="296" r="24" fill="#fff2d0"/>
  `,
  "zera-yacob-reason": `
    <rect x="128" y="368" width="264" height="24" rx="6" fill="#180d08" stroke="#f2c26b" stroke-width="2"/>
    <polygon points="228,368 292,368 280,328 240,328" fill="#a63a2b"/>
    <ellipse cx="260" cy="268" rx="22" ry="44" fill="#fff2d0"/>
    <circle cx="260" cy="268" r="88" fill="#f2c26b" fill-opacity="0.18"/>
  `,
};

const TRADITION_FALLBACK: Record<string, string> = {
  Indian: MOTIFS["karma-and-duty"],
  Greek: MOTIFS["platos-cave"],
  Chinese: MOTIFS["wu-wei"],
  African: MOTIFS["ubuntu-bond"],
  Modern: MOTIFS["universal-rule"],
  Global: MOTIFS["theism-sacred-order"],
  Existential: MOTIFS["existential-choice"],
};

export function buildPhilosophyPoster(lesson: PosterInput): string {
  const key = lesson.id || lesson.slug;
  const motif =
    MOTIFS[key] ?? MOTIFS[lesson.slug] ?? TRADITION_FALLBACK[lesson.tradition] ?? MOTIFS["ship-of-theseus"];
  const eyebrow = escapeXml(`${lesson.tradition} · ${lesson.category}`.toUpperCase());
  const title = escapeXml(lesson.title);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="640" viewBox="0 0 520 640">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#361f14"/>
      <stop offset="52%" stop-color="#24160f"/>
      <stop offset="100%" stop-color="#140b07"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.34" r="0.62">
      <stop offset="0%" stop-color="#f2c26b" stop-opacity="0.34"/>
      <stop offset="55%" stop-color="#a63a2b" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#140b07" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="scrim" x1="0" y1="0.62" x2="0" y2="1">
      <stop offset="0%" stop-color="#140b07" stop-opacity="0"/>
      <stop offset="55%" stop-color="#140b07" stop-opacity="0.82"/>
      <stop offset="100%" stop-color="#140b07" stop-opacity="0.98"/>
    </linearGradient>
  </defs>
  <rect width="520" height="640" fill="url(#bg)"/>
  <rect width="520" height="640" fill="url(#halo)"/>
  <rect x="14" y="14" width="492" height="612" rx="18" fill="none" stroke="#f2c26b" stroke-opacity="0.28" stroke-width="1.5"/>
  <g>${motif}</g>
  <rect width="520" height="640" fill="url(#scrim)"/>
  <text x="34" y="534" fill="#f2c26b" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600" letter-spacing="2.2">${eyebrow}</text>
  <text x="34" y="582" fill="#f6ebd5" font-family="Georgia, 'Times New Roman', serif" font-size="34" font-weight="400">${title}</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
