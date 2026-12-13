// Draws the game's logos and emblem as SVG into public/brand/: the Pairlands lockup over "The Road to Dusk", and a square emblem. The capitals are hand-built faceted shapes, so
// the files need no font. Colour comes from the three product ramps; the Omnipair symbol stays cream.
//   node tools/game-logo.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const symbol = readFileSync(new URL('../src/coast/brand/symbol.svg', import.meta.url), 'utf8').match(/<path d="([^"]+)"/)[1];

// Capitals on a 100-unit cap height, top-left and bottom-right corners cut like a gem facet.
const LETTERS = {
  P: { w: 74, d: 'M12 0H58L74 16V44L58 60H24V100H0V12ZM24 20H48L52 24V36L48 40H24Z' },
  A: { w: 86, d: 'M30 0H56L86 100H61L55 80H31L25 100H0ZM36 60H50L43 32Z' },
  I: { w: 24, d: 'M8 0H24V92L16 100H0V8Z' },
  R: { w: 78, d: 'M12 0H58L74 16V40L63 51L78 100H53L41 60H24V100H0V12ZM24 20H48L52 24V36L48 40H24Z' },
  L: { w: 62, d: 'M12 0H24V78H62V88L50 100H0V12Z' },
  N: { w: 82, d: 'M12 0H24L58 56V0H82V88L70 100H58L24 44V100H0V12Z' },
  D: { w: 80, d: 'M12 0H52L80 28V72L52 100H0V12ZM24 22H44L56 34V66L44 78H24Z' },
  S: { w: 72, d: 'M14 0H72V22H26V38H58L72 52V86L58 100H0V78H46V62H14L0 48V14Z' },
  U: { w: 78, d: 'M12 0H24V78H54V0H78V88L66 100H0V12Z' },
  K: { w: 80, d: 'M12 0H24V40L54 0H80L46 48L80 100H54L30 62L24 68V100H0V12Z' },
  B: { w: 76, d: 'M12 0H56L72 16V36L64 44L76 56V84L60 100H0V12ZM24 20H46L50 24V34L46 38H24ZM24 58H50L54 62V76L50 80H24Z' },
  O: { w: 84, d: 'M12 0H72L84 12V88L72 100H12L0 88V12ZM24 22H60V78H24Z' },
};
const GAP = 9;

function word(text) {
  let x = 0;
  const parts = [];
  for (const ch of text) {
    const g = LETTERS[ch];
    parts.push(`<path transform="translate(${x} 0)" d="${g.d}"/>`);
    x += g.w + GAP;
  }
  return { markup: parts.join(''), width: x - GAP };
}

const RAMP = {
  trade: ['#6A1306', '#9C2301', '#EF8332', '#FFEF7A'],
  leverage: ['#062D8F', '#083DB5', '#37A9FB', '#9BD4FE'],
  lending: ['#047269', '#079E92', '#30E7D7', '#D6FAF7'],
};
const CREAM = '#FBF9F7', INK = '#0C0C0C';

/** The emblem: a striped sun going down behind two crystals that lean on each other, the mark above them as a
 *  guiding star. Drawn round the middle of the horizon, then placed at (cx, horizon) and scaled by k. */
function emblem(cx, horizon, id, k = 1) {
  const r = 86;
  const stripes = [0, 1, 2, 3].map((i) => `<rect x="${-r}" y="${-50 + i * 13}" width="${2 * r}" height="${2 + i * 1.6}" fill="black"/>`).join('');
  const p = (pts) => pts.map((q) => q.join(',')).join(' ');
  const crystal = (s, ramp) => {
    // a tall six-sided shard leaning toward the middle; one face lit, one in shade, a bright facet on top
    const top = [s * 9, -124], tip = [s * 42, 4];
    const outA = [s * 50, -90], outB = [s * 62, -40];
    const inA = [s * 1, -84], inB = [s * 20, -22];
    const ridge = [s * 36, -58];
    const shape = p([top, outA, outB, tip, inB, inA]);
    return `
      <polygon points="${shape}" fill="${ramp[1]}"/>
      <polygon points="${p([top, outA, outB, tip, ridge])}" fill="${ramp[2]}"/>
      <polygon points="${p([top, outA, ridge])}" fill="${ramp[3]}"/>
      <polygon points="${shape}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  };
  const markScale = 0.3, markW = 136.589 * markScale;
  return `
    <defs>
      <linearGradient id="${id}-sun" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${RAMP.trade[3]}"/><stop offset="0.55" stop-color="${RAMP.trade[2]}"/><stop offset="1" stop-color="${RAMP.trade[1]}"/>
      </linearGradient>
      <clipPath id="${id}-sky"><rect x="${-r - 10}" y="${-r - 10}" width="${2 * r + 20}" height="${r + 10}"/></clipPath>
      <mask id="${id}-stripes"><rect x="${-r - 10}" y="${-r - 10}" width="${2 * r + 20}" height="${r + 20}" fill="white"/>${stripes}</mask>
    </defs>
    <g transform="translate(${cx} ${horizon}) scale(${k})">
      <g clip-path="url(#${id}-sky)">
        <circle r="${r + 5}" fill="${INK}"/>
        <circle r="${r}" fill="url(#${id}-sun)" mask="url(#${id}-stripes)"/>
      </g>
      <rect x="-128" y="-3" width="256" height="7" rx="3.5" fill="${INK}"/>
      <rect x="-124" y="-1.5" width="248" height="4" rx="2" fill="${CREAM}"/>
      <path d="M-96 16h46M50 16h46" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M-96 16h46M50 16h46" stroke="${RAMP.lending[2]}" stroke-width="5" stroke-linecap="round"/>
      <path d="M-64 29h30M34 29h30" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M-64 29h30M34 29h30" stroke="${RAMP.leverage[2]}" stroke-width="5" stroke-linecap="round"/>
      ${crystal(-1, RAMP.leverage)}
      ${crystal(1, RAMP.lending)}
      <g transform="translate(${-markW / 2} -174) scale(${markScale})">
        <path d="${symbol}" fill="${INK}" stroke="${INK}" stroke-width="20" stroke-linejoin="round"/>
        <path d="${symbol}" fill="${CREAM}"/>
      </g>
    </g>`;
}

function logo(name) {
  const W = 880, H = 500, cx = W / 2, horizon = 238;
  const { markup, width } = word(name.toUpperCase());
  const x0 = (W - width) / 2, y0 = 292;
  const sub = 'THE ROAD TO DUSK';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${name}: The Road to Dusk">
  <title>${name}: The Road to Dusk</title>
  <defs>
    <linearGradient id="face" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${CREAM}"/><stop offset="0.62" stop-color="#FFF6D6"/><stop offset="1" stop-color="#FFDB66"/>
    </linearGradient>
  </defs>
  ${emblem(cx, horizon, 'logo', 1.25)}
  <g transform="translate(${x0} ${y0 + 9})" fill="${RAMP.leverage[0]}" stroke="${INK}" stroke-width="10" stroke-linejoin="round">${markup}</g>
  <g transform="translate(${x0} ${y0})" fill="url(#face)" stroke="${INK}" stroke-width="10" stroke-linejoin="round" paint-order="stroke">${markup}</g>
  <g font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, 'Helvetica Neue', Arial, sans-serif" font-weight="700" font-size="25" letter-spacing="11" text-anchor="middle">
    <text x="${cx + 5}" y="${y0 + 152}" fill="${INK}" stroke="${INK}" stroke-width="7" stroke-linejoin="round">${sub}</text>
    <text x="${cx + 5}" y="${y0 + 152}" fill="${CREAM}">${sub}</text>
  </g>
  <path d="M${cx - 330} ${y0 + 143}h96M${cx + 234} ${y0 + 143}h96" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
  <path d="M${cx - 330} ${y0 + 143}h96M${cx + 234} ${y0 + 143}h96" stroke="${RAMP.trade[2]}" stroke-width="3" stroke-linecap="round"/>
</svg>
`;
}

function badge() {
  const W = 256, cx = 128, horizon = 192;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" role="img" aria-label="Pairlands">
  <title>Pairlands</title>
  <rect width="${W}" height="${W}" rx="56" fill="#14110F"/>
  ${emblem(cx, horizon, 'badge', 0.92)}
</svg>
`;
}

mkdirSync(new URL('../public/brand/', import.meta.url), { recursive: true });
writeFileSync(new URL('../public/brand/pairlands-logo.svg', import.meta.url), logo('Pairlands'));
writeFileSync(new URL('../public/brand/game-emblem.svg', import.meta.url), badge());
console.log('wrote public/brand/pairlands-logo.svg and game-emblem.svg');
