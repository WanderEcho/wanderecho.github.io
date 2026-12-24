import { type Paper, type Point, random } from './brush';
import { clamp, mix } from './scenes';

// Reflect only the painted shore. The foreground and moving objects are added later.
export function rippledShore(a: Paper, opacity: number) {
  const { w, h, sea, ctx, p } = a;
  const r = random(507);
  const strip = document.createElement('canvas');
  strip.width = Math.min(ctx.canvas.width, 1440);
  strip.height = Math.ceil(strip.width * h / w * .31);
  const copy = strip.getContext('2d');
  if (!copy) return;
  copy.drawImage(ctx.canvas, 0, (sea / h - .31) * ctx.canvas.height,
    ctx.canvas.width, ctx.canvas.height * .31, 0, 0, strip.width, strip.height);
  ctx.save();
  // Align bands to physical pixels so fractional overlaps don't leave scanlines.
  const scale = ctx.canvas.height / h;
  ctx.resetTransform();
  ctx.translate(0, Math.round(sea * scale));
  ctx.scale(1, -1);
  const depth = Math.min(h * .18, 142);
  const pixels = Math.ceil(depth * scale);
  for (let i = 0; i < pixels;) {
    const f = i / pixels;
    const step = Math.max(1, Math.round(scale * (.52 + r() * (1 + f * 2))));
    const dx = (r() - .5) * (2 + f * 24) + Math.sin(i * .43) * 1.8;
    const dy = Math.max(0, 1 - f - step / pixels - r() * f * .07);
    ctx.globalAlpha = opacity * (1 - f ** 1.8) * (.89 + .11 * r());
    ctx.drawImage(strip, 0, dy * strip.height, strip.width, step / pixels * strip.height,
      Math.round(dx * scale), -i - step, ctx.canvas.width, step);
    i += step;
  }
  ctx.restore();
  for (let i = 0; i < 340; i++) {
    const f = r() ** 1.6;
    a.line(w * r(), sea + f * depth, (2 + r() * 24) * (.5 + f), 0,
      i % 3 ? p[3] : p[7], .35 + r() * .7, .08 + .24 * r());
  }
}

// The close trees have irregular sprays of needles instead of the tiny distant silhouettes.
export function shorePines(a: Paper, snow = false) {
  const { w, h, p, portrait } = a;
  const r = random(188);
  const trees = [[.007,.85,.34],[.054,.86,.223],[.093,.88,.15],
    [.908,.91,.186],[.957,.883,.29],[.995,.855,.41]];
  for (const [f, root, size] of trees) {
    const x = w * f, y = h * root;
    const len = Math.min(h * size * (portrait ? .69 : 1), w * .42);
    const tilt = (f - .5) * .068;
    const ink = mix(p[10], '#101126', .38);
    const frost = mix(p[5], '#d8eaff', .47);
    a.line(x, y, tilt * len, -len, ink, len * .013);
    for (let i = 0; i < 34; i++) {
      const u = (i + 1) / 35;
      const xx = x + tilt * len * (1 - u), yy = y - len * (1 - u);
      for (const sign of [-1, 1]) {
        if (r() < .1) continue;
        const span = len * (.024 + u * .164) * (.44 + .62 * r());
        const fall = len * (.046 + .046 * u) * (.5 + r());
        const branch: Point[] = [[xx, yy - .044 * len]];
        for (let j = 1; j <= 11; j++) {
          const t = j / 11;
          const bx = xx + sign * t * span, by = yy + fall * (t - .21 * t ** 4);
          branch.push([bx, by - r() * .025 * len], [bx - sign * span * .12, by]);
        }
        branch.push([xx, yy + fall * .38]);
        a.polygon(branch, ink);
        if (snow && i % 3 === 1) {
          a.polygon([[xx, yy - len * .034], [xx + sign * span * .95, yy + fall * .63],
            [xx + sign * span * .38, yy + fall * .26]], frost, .62);
        }
      }
    }
  }
}

export function starDust(a: Paper) {
  const { w, h, night, sky, portrait } = a;
  const light = sky === 'stars' ? 1 : sky === 'clear' ? night : 0;
  if (light < .15) return;
  const r = random(1132);
  for (let i = 0; i < 970; i++) {
    const f = r();
    const x = w * (.99 - .63 * f + (r() + r() - 1) * .23);
    const y = h * (.035 + f * .49 + .047 * Math.sin(6 * f) + (r() - .5) * .083);
    const alpha = light * (.2 + .7 * r()) * (portrait ? .47 : clamp(x / w * 2 - .52));
    const color = i % 4 ? '#e1edff' : '#ffe9c5';
    if (i % 17 === 0) a.haze(x, y, 39, 31, '#c6b8ff', alpha * .095);
    const radius = .15 + r() ** 4 * .83;
    if (radius > .87) a.haze(x, y, 5, 5, color, alpha * .42);
    a.dot(x, y, radius, color, alpha);
  }
}
