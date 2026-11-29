/**
 * Seed-ийн барааны зураг: төхөөрөмж бүрийн загварчилсан SVG дүрслэлийг variant-ын өнгөөр үүсгэнэ.
 * Брэндийн лого, бусдын дизайныг хуулбарлахгүй — зөвхөн ерөнхий хэлбэр.
 * Admin panel-аас (5-р үе шат) жинхэнэ фото зургаар сольж болно.
 */

export type DeviceKind =
  | "phone"
  | "foldable"
  | "flip"
  | "laptop"
  | "tablet"
  | "earbuds"
  | "headphones"
  | "watch"
  | "console"
  | "handheld"
  | "controller"
  | "vr"
  | "charger"
  | "powerbank"
  | "mouse"
  | "keyboard"
  | "smartcharger"
  | "magpowerbank"
  | "magstand"
  | "hub"
  | "videobar"
  | "speakerphone"
  | "ptzcam"
  | "confkit"
  | "router"
  | "dongle"
  | "chargingbase"
  | "cablepowerbank"
  | "slimmag";

export type View = "front" | "back";

// ── Өнгөний туслахууд ──
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
/** amount > 0 цайруулна, < 0 бараантуулна */
export function shade(hex: string, amount: number) {
  const [r, g, b] = hexToRgb(hex);
  const t = amount > 0 ? 255 : 0;
  const p = Math.abs(amount);
  return toHex(r + (t - r) * p, g + (t - g) * p, b + (t - b) * p);
}
const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};

let uid = 0;
function defs(color: string) {
  const id = `g${++uid}`;
  return {
    id,
    svg: `<defs>
  <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${shade(color, 0.18)}"/><stop offset="0.55" stop-color="${color}"/><stop offset="1" stop-color="${shade(color, -0.22)}"/>
  </linearGradient>
  <linearGradient id="${id}s" x1="0" y1="0" x2="0.4" y2="1">
    <stop offset="0" stop-color="${shade(color, -0.55)}"/><stop offset="0.6" stop-color="${shade(color, -0.78)}"/><stop offset="1" stop-color="#0b0c10"/>
  </linearGradient>
  <radialGradient id="${id}l" cx="0.35" cy="0.35" r="0.7">
    <stop offset="0" stop-color="#3a4150"/><stop offset="0.6" stop-color="#11141a"/><stop offset="1" stop-color="#05060a"/>
  </radialGradient>
  <filter id="${id}f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
</defs>`,
  };
}

const shadow = (id: string, cx: number, cy: number, rx: number, ry = 18) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity="0.18" filter="url(#${id}f)"/>`;

const lens = (id: string, cx: number, cy: number, r: number, ring: string) =>
  `<circle cx="${cx}" cy="${cy}" r="${r + 7}" fill="${ring}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}l)"/><circle cx="${cx - r * 0.3}" cy="${cy - r * 0.3}" r="${r * 0.18}" fill="#fff" opacity="0.35"/>`;

/** Дэлгэцийн "wallpaper" — төхөөрөмжийн өнгөнөөс гаргасан хийсвэр хэлбэр */
const screen = (id: string, x: number, y: number, w: number, h: number, r: number, color: string) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${id}s)"/>
  <clipPath id="${id}c${x}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>
  <g clip-path="url(#${id}c${x})" opacity="0.9">
    <circle cx="${x + w * 0.25}" cy="${y + h * 0.78}" r="${Math.max(w, h) * 0.42}" fill="${shade(color, 0.05)}" opacity="0.55"/>
    <circle cx="${x + w * 0.85}" cy="${y + h * 0.3}" r="${Math.max(w, h) * 0.3}" fill="${shade(color, 0.45)}" opacity="0.35"/>
  </g>`;

function phone(color: string, view: View, variant: "pro" | "base" | "air" = "pro") {
  const d = defs(color);
  const frame = shade(color, -0.1);
  if (view === "front") {
    return `${d.svg}${shadow(d.id, 400, 730, 150)}
  <rect x="250" y="70" width="300" height="640" rx="56" fill="url(#${d.id}b)"/>
  <rect x="258" y="78" width="284" height="624" rx="49" fill="#050608"/>
  ${screen(d.id, 266, 86, 268, 608, 43, color)}
  <rect x="362" y="104" width="76" height="22" rx="11" fill="#050608"/>
  <rect x="246" y="190" width="6" height="40" rx="3" fill="${frame}"/><rect x="246" y="250" width="6" height="64" rx="3" fill="${frame}"/>
  <rect x="548" y="230" width="6" height="90" rx="3" fill="${frame}"/>`;
  }
  const ring = shade(color, -0.25);
  const module =
    variant === "air"
      ? `<rect x="268" y="96" width="264" height="96" rx="40" fill="${shade(color, -0.08)}"/>${lens(d.id, 318, 144, 26, ring)}<circle cx="380" cy="144" r="9" fill="#11141a"/>`
      : variant === "pro"
        ? `<rect x="272" y="94" width="176" height="176" rx="46" fill="${shade(color, -0.08)}" stroke="${shade(color, 0.15)}" stroke-width="2"/>
         ${lens(d.id, 320, 140, 26, ring)}${lens(d.id, 320, 224, 26, ring)}${lens(d.id, 400, 182, 26, ring)}
         <circle cx="404" cy="122" r="8" fill="#f4f0e6" opacity="0.9"/><circle cx="404" cy="246" r="6" fill="#11141a"/>`
        : `<rect x="276" y="98" width="110" height="170" rx="42" fill="${shade(color, -0.06)}"/>${lens(d.id, 331, 145, 26, ring)}${lens(d.id, 331, 222, 26, ring)}`;
  return `${d.svg}${shadow(d.id, 400, 730, 150)}
  <rect x="250" y="70" width="300" height="640" rx="56" fill="url(#${d.id}b)"/>
  <rect x="256" y="76" width="288" height="628" rx="51" fill="none" stroke="${shade(color, 0.3)}" stroke-width="2" opacity="0.6"/>
  ${module}`;
}

function foldable(color: string, view: View) {
  const d = defs(color);
  if (view === "front") {
    // Дэлгэгдсэн байдал — дунд нь нугалах шугамтай том дэлгэц
    return `${d.svg}${shadow(d.id, 400, 700, 250)}
  <rect x="130" y="120" width="540" height="560" rx="34" fill="url(#${d.id}b)"/>
  <rect x="140" y="130" width="520" height="540" rx="26" fill="#050608"/>
  ${screen(d.id, 146, 136, 508, 528, 22, color)}
  <line x1="400" y1="136" x2="400" y2="664" stroke="#fff" stroke-opacity="0.08" stroke-width="3"/>
  <circle cx="520" cy="160" r="7" fill="#050608"/>`;
  }
  // Эвхсэн байдал — ар тал, камерын хэсэгтэй
  const ring = shade(color, -0.25);
  return `${d.svg}${shadow(d.id, 400, 730, 130)}
  <rect x="270" y="70" width="260" height="640" rx="36" fill="url(#${d.id}b)"/>
  <rect x="290" y="96" width="92" height="250" rx="46" fill="${shade(color, -0.1)}"/>
  ${lens(d.id, 336, 146, 24, ring)}${lens(d.id, 336, 221, 24, ring)}${lens(d.id, 336, 296, 24, ring)}`;
}

function flip(color: string, view: View) {
  const d = defs(color);
  const ring = shade(color, -0.25);
  if (view === "front") {
    return `${d.svg}${shadow(d.id, 400, 730, 140)}
  <rect x="260" y="70" width="280" height="640" rx="44" fill="url(#${d.id}b)"/>
  <rect x="268" y="78" width="264" height="624" rx="37" fill="#050608"/>${screen(d.id, 274, 84, 252, 612, 32, color)}
  <line x1="274" y1="390" x2="526" y2="390" stroke="#fff" stroke-opacity="0.08" stroke-width="3"/>
  <circle cx="400" cy="106" r="8" fill="#050608"/>`;
  }
  return `${d.svg}${shadow(d.id, 400, 730, 140)}
  <rect x="260" y="70" width="280" height="640" rx="44" fill="url(#${d.id}b)"/>
  <rect x="260" y="383" width="280" height="14" fill="${shade(color, -0.3)}"/>
  <rect x="276" y="86" width="248" height="280" rx="30" fill="#050608"/>${screen(d.id, 282, 92, 236, 268, 26, color)}
  ${lens(d.id, 318, 128, 22, ring)}${lens(d.id, 318, 192, 22, ring)}`;
}

function tablet(color: string, view: View) {
  const d = defs(color);
  if (view === "front") {
    return `${d.svg}${shadow(d.id, 400, 712, 230)}
  <rect x="160" y="100" width="480" height="600" rx="40" fill="url(#${d.id}b)"/>
  <rect x="168" y="108" width="464" height="584" rx="33" fill="#050608"/>${screen(d.id, 184, 124, 432, 552, 20, color)}
  <circle cx="400" cy="116" r="4" fill="#1b1e25"/>`;
  }
  const ring = shade(color, -0.25);
  return `${d.svg}${shadow(d.id, 400, 712, 230)}
  <rect x="160" y="100" width="480" height="600" rx="40" fill="url(#${d.id}b)"/>
  <rect x="190" y="130" width="96" height="96" rx="30" fill="${shade(color, -0.08)}"/>${lens(d.id, 238, 178, 22, ring)}`;
}

function laptop(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 640, 330, 22)}
  <rect x="130" y="150" width="540" height="370" rx="22" fill="url(#${d.id}b)"/>
  <rect x="140" y="160" width="520" height="350" rx="14" fill="#050608"/>${screen(d.id, 152, 172, 496, 326, 6, color)}
  <rect x="372" y="160" width="56" height="14" rx="7" fill="#050608"/>
  <path d="M70 528 H730 L712 568 Q708 578 690 578 H110 Q92 578 88 568 Z" fill="url(#${d.id}b)"/>
  <rect x="70" y="524" width="660" height="10" rx="5" fill="${shade(color, 0.25)}"/>
  <rect x="345" y="534" width="110" height="10" rx="5" fill="${shade(color, -0.2)}"/>`;
}

function earbuds(color: string) {
  const d = defs(color);
  const bud = (x: number, flipX: boolean) =>
    `<g transform="translate(${x} 250) ${flipX ? "scale(-1 1)" : ""}"><ellipse cx="0" cy="0" rx="60" ry="66" fill="url(#${d.id}b)"/>
     <rect x="-22" y="30" width="44" height="170" rx="22" fill="url(#${d.id}b)"/><ellipse cx="-18" cy="-6" rx="26" ry="30" fill="${shade(color, -0.35)}" opacity="0.6"/></g>`;
  return `${d.svg}${shadow(d.id, 400, 690, 220)}
  <rect x="215" y="380" width="370" height="290" rx="120" fill="url(#${d.id}b)"/>
  <line x1="225" y1="470" x2="575" y2="470" stroke="${shade(color, -0.25)}" stroke-width="3"/>
  <circle cx="400" cy="540" r="7" fill="${shade(color, -0.4)}"/>
  ${bud(300, false)}${bud(500, true)}`;
}

function headphones(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 700, 230)}
  <path d="M190 470 C170 180 630 180 610 470" fill="none" stroke="${shade(color, -0.15)}" stroke-width="44" stroke-linecap="round"/>
  <path d="M215 455 C205 230 595 230 585 455" fill="none" stroke="${shade(color, 0.25)}" stroke-width="10" stroke-linecap="round" opacity="0.6"/>
  <rect x="140" y="400" width="150" height="250" rx="70" fill="url(#${d.id}b)"/>
  <rect x="510" y="400" width="150" height="250" rx="70" fill="url(#${d.id}b)"/>
  <rect x="264" y="440" width="34" height="170" rx="17" fill="${shade(color, -0.45)}"/>
  <rect x="502" y="440" width="34" height="170" rx="17" fill="${shade(color, -0.45)}"/>`;
}

function watch(color: string, view: View) {
  const d = defs(color);
  const band = shade(color, -0.12);
  return `${d.svg}${shadow(d.id, 400, 740, 120)}
  <rect x="300" y="40" width="200" height="220" rx="40" fill="${band}"/>
  <rect x="300" y="540" width="200" height="220" rx="40" fill="${band}"/>
  <rect x="250" y="210" width="300" height="380" rx="86" fill="url(#${d.id}b)"/>
  <rect x="546" y="320" width="22" height="64" rx="11" fill="${shade(color, -0.2)}"/>
  ${
    view === "front"
      ? `<rect x="266" y="226" width="268" height="348" rx="72" fill="#050608"/>${screen(d.id, 278, 238, 244, 324, 62, color)}
         <text x="400" y="420" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="74" font-weight="600" fill="#fff">10:09</text>`
      : `<circle cx="400" cy="400" r="96" fill="${shade(color, -0.25)}"/><circle cx="400" cy="400" r="60" fill="url(#${d.id}l)"/>`
  }`;
}

function consoleDevice(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 730, 200)}
  <rect x="280" y="70" width="240" height="650" rx="40" fill="url(#${d.id}b)"/>
  <rect x="384" y="70" width="32" height="650" fill="${shade(color, -0.35)}"/>
  <rect x="300" y="620" width="70" height="14" rx="7" fill="${shade(color, -0.4)}"/>
  <circle cx="460" cy="627" r="9" fill="${shade(color, -0.4)}"/>`;
}

function handheld(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 600, 330)}
  <rect x="80" y="250" width="640" height="320" rx="70" fill="${shade(color, -0.55)}"/>
  <rect x="80" y="250" width="130" height="320" rx="64" fill="url(#${d.id}b)"/>
  <rect x="590" y="250" width="130" height="320" rx="64" fill="url(#${d.id}b)"/>
  <rect x="220" y="268" width="360" height="284" rx="16" fill="#050608"/>${screen(d.id, 232, 280, 336, 260, 8, "#5b6cff")}
  <circle cx="145" cy="340" r="30" fill="${shade(color, -0.4)}"/><circle cx="655" cy="470" r="30" fill="${shade(color, -0.4)}"/>
  <g fill="${shade(color, -0.4)}"><circle cx="655" cy="320" r="14"/><circle cx="625" cy="350" r="14"/><circle cx="685" cy="350" r="14"/><circle cx="655" cy="380" r="14"/></g>
  <rect x="117" y="450" width="56" height="18" rx="5" fill="${shade(color, -0.4)}"/><rect x="136" y="431" width="18" height="56" rx="5" fill="${shade(color, -0.4)}"/>`;
}

function controller(color: string) {
  const d = defs(color);
  const dark = luminance(color) > 0.6 ? "#20232b" : shade(color, -0.45);
  return `${d.svg}${shadow(d.id, 400, 640, 290)}
  <path d="M230 260 H570 C660 260 700 330 720 430 C745 560 690 640 630 620 C585 605 560 530 520 500 H280 C240 530 215 605 170 620 C110 640 55 560 80 430 C100 330 140 260 230 260 Z" fill="url(#${d.id}b)"/>
  <path d="M300 280 H500 V420 Q400 450 300 420 Z" fill="${dark}" opacity="0.92"/>
  <circle cx="320" cy="490" r="40" fill="${dark}"/><circle cx="480" cy="490" r="40" fill="${dark}"/>
  <rect x="172" y="350" width="70" height="22" rx="6" fill="${dark}"/><rect x="196" y="326" width="22" height="70" rx="6" fill="${dark}"/>
  <g fill="${dark}"><circle cx="600" cy="320" r="17"/><circle cx="565" cy="358" r="17"/><circle cx="635" cy="358" r="17"/><circle cx="600" cy="396" r="17"/></g>`;
}

function vr(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 640, 300)}
  <path d="M120 400 C120 250 680 250 680 400" fill="none" stroke="${shade(color, -0.35)}" stroke-width="30"/>
  <rect x="140" y="300" width="520" height="280" rx="120" fill="url(#${d.id}b)"/>
  <rect x="180" y="360" width="440" height="160" rx="70" fill="${shade(color, -0.12)}"/>
  <g fill="#11141a"><rect x="250" y="410" width="44" height="60" rx="18"/><rect x="506" y="410" width="44" height="60" rx="18"/><rect x="378" y="420" width="44" height="44" rx="14"/></g>`;
}

function charger(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 650, 160)}
  <rect x="300" y="160" width="28" height="120" rx="8" fill="#c9ccd2"/><rect x="472" y="160" width="28" height="120" rx="8" fill="#c9ccd2"/>
  <rect x="240" y="260" width="320" height="360" rx="70" fill="url(#${d.id}b)"/>
  <rect x="368" y="430" width="64" height="26" rx="13" fill="${shade(color, -0.6)}"/>`;
}

function powerbank(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 700, 190)}
  <rect x="240" y="90" width="320" height="600" rx="60" fill="url(#${d.id}b)"/>
  <rect x="286" y="150" width="228" height="120" rx="20" fill="#050608"/>
  <text x="400" y="230" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="64" font-weight="600" fill="#7ee0a6">100%</text>
  <rect x="362" y="640" width="76" height="22" rx="11" fill="${shade(color, -0.6)}"/>`;
}

function mouse(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 700, 160)}
  <path d="M400 110 C540 110 590 260 590 420 C590 590 510 690 400 690 C290 690 210 590 210 420 C210 260 260 110 400 110 Z" fill="url(#${d.id}b)"/>
  <line x1="400" y1="112" x2="400" y2="330" stroke="${shade(color, -0.35)}" stroke-width="4"/>
  <rect x="384" y="170" width="32" height="76" rx="16" fill="${shade(color, -0.45)}"/>
  <path d="M215 430 C260 470 300 470 330 440" fill="none" stroke="${shade(color, -0.3)}" stroke-width="10" stroke-linecap="round"/>`;
}

function keyboard(color: string) {
  const d = defs(color);
  const key = shade(color, luminance(color) > 0.5 ? -0.15 : 0.12);
  let keys = "";
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 14; col++) {
      keys += `<rect x="${106 + col * 42}" y="${300 + row * 42}" width="34" height="34" rx="9" fill="${key}"/>`;
    }
  }
  return `${d.svg}${shadow(d.id, 400, 560, 340, 20)}
  <rect x="80" y="270" width="640" height="260" rx="30" fill="url(#${d.id}b)"/>${keys}`;
}


/** Дэлгэцтэй жижиг экран (цэнэглэгч, hub-ийн дэлгэц) */
const miniScreen = (x: number, y: number, w: number, h: number, r: number, accent = "#4fd1ff") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#07090d"/>
   <circle cx="${x + w / 2}" cy="${y + h / 2}" r="${Math.min(w, h) * 0.28}" fill="none" stroke="${accent}" stroke-width="${Math.max(3, Math.min(w, h) * 0.05)}" opacity="0.9"/>`;

function smartCharger(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 680, 170)}
  <rect x="200" y="300" width="26" height="90" rx="8" fill="#c9ccd2"/><rect x="200" y="420" width="26" height="90" rx="8" fill="#c9ccd2"/>
  <rect x="230" y="190" width="340" height="440" rx="70" fill="url(#${d.id}b)"/>
  ${miniScreen(430, 230, 110, 360, 42)}
  <rect x="300" y="560" width="70" height="22" rx="11" fill="${shade(color, -0.55)}"/>`;
}

function magPowerbank(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 700, 220)}
  <path d="M520 640 L610 690 L640 670 L560 610 Z" fill="${shade(color, -0.25)}"/>
  <rect x="200" y="150" width="400" height="500" rx="56" fill="url(#${d.id}b)"/>
  <circle cx="400" cy="400" r="120" fill="none" stroke="${shade(color, 0.18)}" stroke-width="6" opacity="0.6"/>
  ${miniScreen(560, 260, 34, 220, 14)}
  <rect x="250" y="612" width="300" height="12" rx="6" fill="${shade(color, -0.35)}" opacity="0.7"/>`;
}

function magStand(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 690, 230)}
  <rect x="250" y="250" width="150" height="400" rx="60" fill="url(#${d.id}b)"/>
  <circle cx="325" cy="210" r="110" fill="url(#${d.id}b)"/><circle cx="325" cy="210" r="80" fill="${shade(color, -0.12)}"/>
  ${miniScreen(285, 470, 80, 110, 20)}
  <circle cx="540" cy="380" r="62" fill="url(#${d.id}b)"/><circle cx="540" cy="380" r="34" fill="#4f7cff" opacity="0.85"/>
  <path d="M400 620 C520 640 600 600 640 520" fill="none" stroke="${shade(color, -0.3)}" stroke-width="16" stroke-linecap="round"/>`;
}

function hub(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 600, 320)}
  <rect x="90" y="280" width="620" height="270" rx="70" fill="url(#${d.id}b)"/>
  <rect x="130" y="320" width="420" height="190" rx="40" fill="#07090d"/>
  <rect x="290" y="365" width="120" height="100" rx="18" fill="none" stroke="#4fd1ff" stroke-width="5"/>
  <text x="350" y="428" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="30" font-weight="700" fill="#4fd1ff">240Hz</text>
  <rect x="590" y="370" width="70" height="26" rx="8" fill="${shade(color, -0.45)}"/><rect x="590" y="420" width="70" height="26" rx="8" fill="${shade(color, -0.45)}"/>`;
}

function videobar(color: string) {
  const d = defs(color);
  let grille = "";
  for (let x = 90; x < 700; x += 14) {
    if (x > 340 && x < 460) continue;
    grille += `<circle cx="${x}" cy="400" r="3" fill="${shade(color, 0.2)}" opacity="0.45"/>`;
  }
  return `${d.svg}${shadow(d.id, 400, 480, 340, 16)}
  <rect x="60" y="340" width="680" height="120" rx="60" fill="url(#${d.id}b)"/>${grille}
  ${lens(d.id, 400, 400, 34, shade(color, -0.3))}
  <circle cx="460" cy="400" r="6" fill="#3cc48f"/>`;
}

function speakerphone(color: string) {
  const d = defs(color);
  let dots = "";
  for (let r = 60; r <= 180; r += 30) {
    for (let a = 0; a < 360; a += 360 / Math.round(r / 6)) {
      const rad = (a * Math.PI) / 180;
      dots += `<circle cx="${400 + r * Math.cos(rad)}" cy="${410 + r * Math.sin(rad) * 0.8}" r="3" fill="${shade(color, 0.25)}" opacity="0.5"/>`;
    }
  }
  return `${d.svg}${shadow(d.id, 400, 600, 260)}
  <ellipse cx="400" cy="420" rx="260" ry="210" fill="url(#${d.id}b)"/>${dots}
  <ellipse cx="400" cy="410" rx="44" ry="36" fill="${shade(color, -0.35)}"/>
  <path d="M220 560 Q400 640 580 560" fill="none" stroke="#3cc48f" stroke-width="8" stroke-linecap="round" opacity="0.8"/>`;
}

function ptzCam(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 690, 220)}
  <rect x="220" y="560" width="360" height="110" rx="30" fill="url(#${d.id}b)"/>
  <rect x="270" y="250" width="50" height="320" rx="20" fill="${shade(color, -0.15)}"/><rect x="480" y="250" width="50" height="320" rx="20" fill="${shade(color, -0.15)}"/>
  <rect x="290" y="190" width="220" height="260" rx="80" fill="url(#${d.id}b)"/>
  ${lens(d.id, 400, 320, 62, shade(color, -0.35))}
  <circle cx="400" cy="610" r="8" fill="#3cc48f"/>`;
}

function confKit(color: string) {
  const d = defs(color);
  const cam = ptzCam(color).replace(/^<defs>[\s\S]*?<\/defs>/, "");
  const spk = speakerphone(color).replace(/^<defs>[\s\S]*?<\/defs>/, "");
  return `${d.svg}<g transform="translate(60 40) scale(0.62)">${cam.replaceAll(/url\(#g\d+/g, `url(#${d.id}`)}</g>
  <g transform="translate(330 300) scale(0.55)">${spk.replaceAll(/url\(#g\d+/g, `url(#${d.id}`)}</g>`;
}

function router(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 640, 300)}
  <rect x="210" y="90" width="22" height="300" rx="11" fill="${shade(color, -0.2)}"/><rect x="568" y="90" width="22" height="300" rx="11" fill="${shade(color, -0.2)}"/>
  <rect x="110" y="380" width="580" height="230" rx="34" fill="url(#${d.id}b)"/>
  <g fill="#3cc48f"><circle cx="170" cy="560" r="7"/><circle cx="200" cy="560" r="7" opacity="0.6"/><circle cx="230" cy="560" r="7" opacity="0.3"/></g>
  <rect x="520" y="550" width="120" height="20" rx="6" fill="${shade(color, -0.5)}"/>`;
}

function dongle(color: string) {
  const d = defs(color);
  const one = (x: number) => `
    <rect x="${x}" y="170" width="150" height="250" rx="60" fill="url(#${d.id}b)"/>
    <circle cx="${x + 75}" cy="290" r="42" fill="${shade(color, -0.35)}"/><circle cx="${x + 75}" cy="290" r="18" fill="#4f7cff"/>
    <rect x="${x + 55}" y="420" width="40" height="60" rx="8" fill="${shade(color, -0.25)}"/>
    <path d="M${x + 75} 480 C${x + 75} 600 ${x + 140} 620 ${x + 180} 690" fill="none" stroke="${shade(color, -0.45)}" stroke-width="10" stroke-linecap="round"/>`;
  return `${d.svg}${shadow(d.id, 400, 700, 240)}${one(210)}${one(440)}`;
}

function chargingBase(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 600, 300)}
  <path d="M120 420 L400 300 L680 420 L400 560 Z" fill="url(#${d.id}b)"/>
  <path d="M120 420 L400 560 L400 600 L120 460 Z" fill="${shade(color, -0.3)}"/>
  <path d="M680 420 L400 560 L400 600 L680 460 Z" fill="${shade(color, -0.45)}"/>
  <path d="M300 400 L400 357 L500 400 L400 447 Z" fill="${shade(color, -0.2)}"/>
  <circle cx="400" cy="402" r="10" fill="#3cc48f"/>`;
}

function cablePowerbank(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 710, 170)}
  <path d="M520 160 C640 160 640 420 560 520" fill="none" stroke="${shade(color, -0.35)}" stroke-width="22" stroke-linecap="round"/>
  <rect x="250" y="110" width="300" height="580" rx="56" fill="url(#${d.id}b)"/>
  <rect x="290" y="170" width="220" height="110" rx="18" fill="#050608"/>
  <text x="400" y="242" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="56" font-weight="600" fill="#7ee0a6">100%</text>
  <rect x="372" y="640" width="56" height="18" rx="9" fill="${shade(color, -0.6)}"/>`;
}

function slimMag(color: string) {
  const d = defs(color);
  return `${d.svg}${shadow(d.id, 400, 690, 190)}
  <rect x="230" y="140" width="340" height="520" rx="60" fill="url(#${d.id}b)"/>
  <circle cx="400" cy="380" r="118" fill="none" stroke="${shade(color, 0.2)}" stroke-width="6" opacity="0.55"/>
  <g fill="#3cc48f"><circle cx="370" cy="610" r="7"/><circle cx="392" cy="610" r="7"/><circle cx="414" cy="610" r="7" opacity="0.4"/><circle cx="436" cy="610" r="7" opacity="0.4"/></g>`;
}

/** Багц бараанд: хэд хэдэн төхөөрөмжийг нэг зурагт байрлуулна */
export function compositeSvg(items: { kind: DeviceKind; color: string; x: number; y: number; scale: number }[]) {
  const inner = items
    .map((it) => {
      const body = deviceSvg(it.kind, it.color).replace(/^<svg[^>]*>|<\/svg>$/g, "");
      return `<g transform="translate(${it.x} ${it.y}) scale(${it.scale})">${body}</g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">${inner}</svg>`;
}

export function deviceSvg(kind: DeviceKind, color: string, view: View = "front", phoneVariant: "pro" | "base" | "air" = "pro") {
  let body: string;
  switch (kind) {
    case "phone":
      body = phone(color, view, phoneVariant);
      break;
    case "foldable":
      body = foldable(color, view);
      break;
    case "flip":
      body = flip(color, view);
      break;
    case "tablet":
      body = tablet(color, view);
      break;
    case "laptop":
      body = laptop(color);
      break;
    case "earbuds":
      body = earbuds(color);
      break;
    case "headphones":
      body = headphones(color);
      break;
    case "watch":
      body = watch(color, view);
      break;
    case "console":
      body = consoleDevice(color);
      break;
    case "handheld":
      body = handheld(color);
      break;
    case "controller":
      body = controller(color);
      break;
    case "vr":
      body = vr(color);
      break;
    case "charger":
      body = charger(color);
      break;
    case "powerbank":
      body = powerbank(color);
      break;
    case "mouse":
      body = mouse(color);
      break;
    case "keyboard":
      body = keyboard(color);
      break;
    case "smartcharger":
      body = smartCharger(color);
      break;
    case "magpowerbank":
      body = magPowerbank(color);
      break;
    case "magstand":
      body = magStand(color);
      break;
    case "hub":
      body = hub(color);
      break;
    case "videobar":
      body = videobar(color);
      break;
    case "speakerphone":
      body = speakerphone(color);
      break;
    case "ptzcam":
      body = ptzCam(color);
      break;
    case "confkit":
      body = confKit(color);
      break;
    case "router":
      body = router(color);
      break;
    case "dongle":
      body = dongle(color);
      break;
    case "chargingbase":
      body = chargingBase(color);
      break;
    case "cablepowerbank":
      body = cablePowerbank(color);
      break;
    case "slimmag":
      body = slimMag(color);
      break;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">${body}</svg>`;
}

/** Ямар төрлийн төхөөрөмж хоёр талаас (урд/ар) зурагтай вэ */
export const HAS_BACK_VIEW: Partial<Record<DeviceKind, true>> = {
  phone: true,
  foldable: true,
  flip: true,
  tablet: true,
  watch: true,
};

/** Banner: өнгөт дэвсгэр дээр төхөөрөмжийг баруун талд байрлуулна (текстийг frontend давхарлана) */
export function bannerSvg(opts: { bg: string; devices: { kind: DeviceKind; color: string; view?: View; x: number; y: number; scale: number }[] }) {
  const items = opts.devices
    .map((dv) => {
      const inner = deviceSvg(dv.kind, dv.color, dv.view ?? "front").replace(/^<svg[^>]*>|<\/svg>$/g, "");
      return `<g transform="translate(${dv.x} ${dv.y}) scale(${dv.scale})">${inner}</g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 640" width="1600" height="640">
  <rect width="1600" height="640" fill="${opts.bg}"/>
  <circle cx="1180" cy="320" r="300" fill="${shade(opts.bg, luminance(opts.bg) > 0.5 ? -0.05 : 0.07)}"/>
  ${items}</svg>`;
}

/**
 * Hero "тайз"-ны зураг: дэвсгэргүй (тунгалаг) бараанууд нэг эгнээнд.
 * Гэрэл, тусгал, дэвсгэрийг frontend CSS-ээр зурна — админ өөрийн PNG-г ч ингэж ашиглаж болно.
 */
export function stageSvg(devices: { kind: DeviceKind; color: string; view?: View; x: number; y: number; scale: number }[]) {
  const items = devices
    .map((dv) => {
      const inner = deviceSvg(dv.kind, dv.color, dv.view ?? "front").replace(/^<svg[^>]*>|<\/svg>$/g, "");
      return `<g transform="translate(${dv.x} ${dv.y}) scale(${dv.scale})">${inner}</g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 640" width="1600" height="640">${items}</svg>`;
}
