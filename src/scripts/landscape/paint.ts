import { Paper, type Point, random } from './brush';
import { mix, clamp, lerp } from './scenes';
import { cape, spring, river, winter, desert, aurora } from './places';
import { rippledShore, shorePines, starDust } from './details';

// Thin banks of clouds with broken sunlit rims. Draw once on the still layer.
function highClouds(a: Paper, dense: boolean) {
  const { w, h, night, p, portrait } = a;
  const r = random(177);
  const light = mix(p[11], '#fff3cd', .4);
  const shade = mix(p[0], p[4], .36);
  const banks = portrait
    ? [[.04,.48,.36], [.96,.51,.29], [.22,.56,.23], [.93,.15,.22]]
    : [[.92,.18,.31], [.61,.24,.15], [.97,.39,.24], [.07,.13,.25], [.52,.48,.19]];
  for (const [cx, cy, span] of banks) {
    const depth = Math.min(32, span * w * .085) * (dense ? 1.5 : 1);
    const alpha = (1 - night * .83) * (cx < .4 ? .53 : 1);
    for (let k = 0; k < 7; k++) {
      const ox = w * (cx + (r() - .5) * span * .72);
      const oy = cy * h + depth * (r() - .5);
      const length = span * w * (.28 + .59 * r());
      const crest: Point[] = [], rim: Point[] = [];
      for (let i = 0; i <= 100; i++) {
        const t = i / 100, edge = Math.sin(t * Math.PI) ** 2;
        const x = ox + (t - .5) * length * 2;
        const y = oy - (x - ox) * .048 + depth * .08 * Math.sin(t * 8);
        const peaks = .44 + .17 * Math.sin(t * 21 + k) + .09 * Math.cos(t * 47) + .09 * r();
        crest.push([x, y - depth * edge * peaks]);
        rim.push([x, y + depth * edge * (.1 + .07 * r())]);
      }
      a.polygon([...crest, ...rim.reverse()], k % 3 ? light : shade, alpha * .135);
      a.polygon([...rim, ...rim.slice().reverse().map(([x,y],i): Point =>
        [x, y + Math.sin(Math.PI * i / 100) * (1 + r())])], light, alpha * .24);
    }
  }
}

function sky(a: Paper) {
  const { ctx, w, h, p, x, y, sea, radius, night, portrait } = a;
  const r = random(246);
  const warmth = clamp(1 - Math.abs(a.minute - 1068) / 123);
  // Use a slightly lighter wash on the text side of the painting.
  const warm = warmth * (1 - night);
  a.rect(
    0,
    0,
    w,
    h,
    a.gradient(0, sea, [
      [0, mix(p[0], '#ab86a2', warm * 0.66)],
      [0.32, mix(p[1], '#ffbc99', warm * 0.68)],
      [0.7, mix(p[2], '#ff985d', warm * 0.76)],
      [1, p[3]],
    ]),
  );
  a.haze(w * 0.23, h * 0.39, w * 0.57, h * 0.71, '#fff3d3', 0.46 * (1 - night));
  a.haze(x, y, radius * 5.2, radius * 4.75, p[11], 0.48 * (1 - night));
  starDust(a);
  if (a.scene === 'aurora' && night > 0) aurora(a);

  // Stars recede toward the horizon. A few are visible even at sunset.
  const starCount = Math.round((a.sky === 'stars' ? 440 : 62 + 310 * night) * (portrait ? 1 : 1.32));
  for (let i = 0; i < starCount; i++) {
    const sx = r() * w,
      sy = r() * h * 0.6;
    const strength = a.sky === 'stars' ? 1 : 0.49 + 0.51 * night;
    const alpha = (portrait ? sy < 0.49 * h : sx < 0.49 * w) ? 0.25 : 0.88;
    const bright = strength * alpha * (0.46 + 0.54 * r());
    const size = 0.25 + 0.65 * r();
    a.dot(sx, sy, size, '#fffbe3', bright);
    if (i % 16 === 1) {
      a.line(sx - 2.6, sy, 5.2, 0, p[11], 0.55, bright);
      a.line(sx, sy - 2.8, 0, 5.6, p[11], 0.55, bright);
    }
  }
  const dense = ['storm', 'cloud', 'shower'].includes(a.sky);
  const visible = (dense ? 0.54 : 1) * clamp(Math.max(night, 1 - night * 2));
  a.haze(x, y, radius * 2.7, radius * 2.7, p[11], 0.38 * visible);
  a.haze(x, y, radius * 1.4, radius * 1.4, p[11], 0.66 * visible);
  if (night < 0.5) {
    a.dot(
      x,
      y,
      radius,
      a.gradient(y - radius, y + radius, [
        [0, '#fffce0'],
        [1, p[11]],
      ]),
      visible,
    );
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(x - radius, y - radius, 2 * radius, 2 * radius);
    ctx.arc(x + radius * 0.39, y - radius * 0.31, radius * 0.93, 0, 2 * Math.PI, true);
    a.fill(p[11], visible);
    ctx.restore();
  }

  highClouds(a, dense);
  if (warm > .1 && !dense) {
    // Low ribbons of lit vapour crossing the lower rim of the setting sun.
    const r = random(56);
    for (let j = 0; j < 9; j++) {
      const cy = y + radius * (.32 + j * .089);
      const cx = x + (r() - .42) * radius * 4;
      const length = radius * (.71 + 1.65 * r());
      const slant = -.018 - .03 * r();
      a.oval(cx, cy, length, .6 + 1.35 * r(), mix('#ff945a', p[3], .25), warm * .34, slant);
      a.oval(cx - 12, cy + 1, length, .65, '#fffcd2', warm * .54, slant);
    }
    a.haze(x, y + radius, radius * 3.4, radius * .57, '#ffcb69', warm * .38);
  }
  // Fine, horizontal washes of translucent pigment.
  for (let i = 0; i < (dense ? 124 : 45); i++) {
    const left = (r() * 1.42 - 0.22) * w;
    const cy = h * (0.08 + 0.553 * r());
    const l = w * (0.017 + r() ** 2 * 0.188);
    const thick = (1 + r() * 5) * (dense ? 2.1 : 1);
    const pts: Point[] = [];
    for (let j = 0; j <= 30; j++) {
      const q = j / 30;
      pts.push([
        left + l * (2 * q - 1),
        cy - thick * (r() * 0.44 + Math.sin(q * 22) * 0.24 + 0.76) * Math.sin(q * Math.PI) ** 2,
      ]);
    }
    pts.push([left - l * 0.4, cy + 1.2]);
    const attenuate = left < w * 0.5 || cy < h * 0.27 ? 0.45 : 1;
    a.polygon(pts, i % 3 || !dense ? p[11] : p[6], (0.05 + 0.26 * r()) * attenuate * (1 - night * 0.82));
  }
}

function water(a: Paper) {
  const { p, h, w, sea, x, night } = a;
  const r = random(391);
  a.rect(
    0,
    sea,
    w,
    h - sea,
    a.gradient(sea, h, [
      [0, p[8]],
      [0.49, p[9]],
      [1, p[10]],
    ]),
  );
  a.haze(x, sea, w * 0.137, h * 0.27, p[11], 0.79 - night * 0.37);
  for (let k = 0; k < 1500; k++) {
    const yy = sea + r() * (h - sea);
    a.line(
      w * r(),
      yy,
      2 + w * (0.004 + r() ** 2 * 0.056),
      0,
      r() > 0.55 ? p[7] : p[11],
      0.2 + r() * 0.75,
      r() * 0.18,
    );
  }
  for (let i = 0; i < 260; i++) {
    const f = r() ** 1.44;
    const xx = x + (r() - r()) * (19 + 86 * f);
    const width = 0.6 + r() * 11 * (f + 0.54);
    a.line(
      xx - width / 2,
      sea + h * 0.208 * f,
      width,
      0,
      p[11],
      0.25 + 1.1 * r(),
      (0.31 + 0.63 * r()) * (1 - f) * (1 - night * 0.3),
    );
  }
}

// The original clock's layered basin, with additional room over the left bank for the journal.
const ridges = [
  [0.51, 0.56, 0.59, 0.61, 0.606, 0.531, 0.561, 0.622, 0.51, 0.463, 0.377],
  [0.56, 0.594, 0.637, 0.625, 0.616, 0.584, 0.623, 0.659, 0.608, 0.524, 0.461],
  [0.578, 0.624, 0.66, 0.681, 0.649, 0.66, 0.673, 0.694, 0.666, 0.564, 0.53],
  [0.604, 0.672, 0.686, 0.705, 0.702, 0.688, 0.721, 0.732, 0.702, 0.651, 0.571],
];
function lake(a: Paper) {
  const { p, w, h, sea, portrait, roll: r } = a;
  const trees: Point[] = [];
  ridges.forEach((ridge, layer) => {
    const shape: Point[] = [[0, sea]];
    const pigment = mix(p[4 + layer], p[3], 0.22 - 0.073 * layer);
    trees.length = 0;
    const steps = Math.ceil(w * 1.15);
    for (let j = 0; j <= steps; j++) {
      const f = j / steps,
        i = Math.min(9, Math.floor(f * 10));
      const base = lerp(ridge[i], ridge[i + 1], f * 10 - i);
      const roughness =
        0.009 * Math.sin(f * 39 + layer * 5) +
        0.004 * Math.sin(f * 99 + layer) +
        0.0021 * Math.sin(f * 268) +
        0.0015 * Math.cos(f * 496) +
        r() * 0.003;
      const behindTitle = clamp(Math.min(f / 0.13, (0.54 - f) / 0.16));
      const depth = portrait ? 0.79 : 1 - 0.5 * behindTitle;
      const level = sea + (base - 0.728 + roughness) * h * depth;
      const yy = Math.min(level, sea);
      shape.push([f * w, yy]);
      if (layer >= 2 && yy < sea - 1 && r() > 0.22) trees.push([w * f, yy]);
    }
    shape.push([w, sea]);
    a.reflect(shape, pigment, 0.56, 0.34);
    for (const [tx, ty] of trees) {
      const z = clamp((sea - ty) / 20);
      a.fir(tx, ty + 2, (1.6 + 15 * r() ** 3) * (layer === 2 ? 0.48 : 1) * z, pigment);
    }
    a.polygon(
      shape,
      a.gradient(sea - h * 0.19, sea, [
        [0, pigment],
        [1, mix(pigment, p[3], layer === 3 ? 0 : 0.33)],
      ]),
    );
    a.haze(0.72 * w, sea - h * 0.056, 0.178 * w, 0.13 * h, p[3], 0.22 * (3 - layer));
    if (layer < 3) {
      // Strands of valley mist sit between ridges, behind the next row of pines.
      for (const f of [.14, .54, .81]) {
        const y = sea - h * (.106 - .039 * layer + .014 * Math.sin(18 * f));
        a.haze(w * f, y, .24 * w, .022 * h, p[3], .25);
        a.haze(w * (f + .04), y - 4, .16 * w, .006 * h, p[11], .14 * (1 - a.night));
      }
    }
  });
  rippledShore(a, .42);
  for (let k = 0; k < 325; k++) {
    const xx = r() * w;
    a.line(xx, sea + r() * h * 0.099, w * 0.045 * r(), 0, p[8], 0.47, r() * 0.61);
  }
  // A succession of pine silhouettes frames an open glint of water.
  for (let j = 0; j < 2; j++) {
    const col = j === 0 ? mix(p[7], p[10], 0.55) : p[10];
    const pts: Point[] = [[0, h]];
    const steps = Math.round(w * 0.95);
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      const edge = Math.abs(f - 0.57) * (f < 0.57 ? 1.76 : 2.33);
      const y =
        h * (0.91 + j * 0.074 - (0.18 + 0.05 * j) * edge ** 2.55 + 0.008 * Math.sin(f * 17 + j)) + r() * 1.8;
      pts.push([w * f, y]);
      const len = (2 + (j ? 119 : 59) * r() ** 3) * edge ** 4.2;
      if (len > 2) a.fir(w * f, y + 3, len, col);
    }
    pts.push([w, h]);
    a.polygon(pts, col);
  }
  // A small tent stands on a shelf overlooking the water.
  const tx = w * (portrait ? 0.216 : 0.211),
    ty = h * 0.861;
  const tone = mix(p[7], p[10], 0.73);
  a.polygon(
    [
      [0, h * 0.8],
      [tx - 31, ty - 4],
      [tx + 47, ty - 1],
      [tx + w * 0.21, ty + h * 0.085],
      [0, h],
    ],
    tone,
  );
  for (let j = 0; j < 72; j++) {
    const f = r(),
      sx = tx * f - 41;
    a.fir(sx, ty - 1 - (1 - f) * 32, 5 + (1 - f) * r() * 64, tone);
  }
  const ink = p[10];
  shorePines(a);
  a.polygon(
    [
      [tx - 30, ty],
      [tx - 12, ty - 25],
      [tx + 10, ty - 23],
      [tx + 28, ty],
    ],
    '#c86b3a',
  );
  a.polygon(
    [
      [tx - 7, ty],
      [tx + 10, ty - 23],
      [tx + 28, ty],
    ],
    '#ffcb6a',
  );
  a.polygon(
    [
      [tx + 3, ty],
      [tx + 10, ty - 21],
      [tx + 14, ty],
    ],
    ink,
  );
  a.line(tx - 11, ty - 25, -24, 25, ink, 0.75);
  a.line(tx + 10, ty - 23, 25, 24, ink, 0.75);
  a.haze(tx + 6, ty - 9, 38, 22, '#ffad47', 0.28);
  for (let j = 0; j < 220; j++) {
    const sx = r() * w * 0.49;
    const yy = ty + 4 + clamp((sx - tx - 46) / (0.55 * w - tx - 46)) * (0.97 * h - ty - 2);
    a.line(sx, yy, r() * 2 - 1, -r() * 5, ink, 0.88);
  }
  a.polygon(
    [
      [0, ty + 1],
      [tx + 46, ty + 2],
      [0.55 * w, h * 0.97],
      [0.77 * w, h],
      [0, h],
    ],
    ink,
  );
}

function grain(a: Paper) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 160;
  const c = tile.getContext('2d')!;
  const pixels = c.createImageData(160, 160);
  const r = random(189);
  for (let n = 0; n < pixels.data.length; n += 4) {
    pixels.data[n] = pixels.data[n + 1] = pixels.data[n + 2] = r() > 0.5 ? 255 : 0;
    pixels.data[n + 3] = r() * 8;
  }
  c.putImageData(pixels, 0, 0);
  const { ctx } = a;
  ctx.save();
  ctx.resetTransform();
  a.rect(0, 0, ctx.canvas.width, ctx.canvas.height, ctx.createPattern(tile, 'repeat')!);
  ctx.restore();
}

const terrain = { lake, cape, spring, river, aurora: winter, dunes: desert };

export function paint(a: Paper) {
  sky(a);
  if (a.scene !== 'dunes') water(a);
  terrain[a.scene](a);
  if (a.sky === 'mist') {
    for (let i = 0; i < 7; ++i) a.haze((a.w * i) / 6, a.sea - 16, a.w * 0.36, 66, a.p[3], 0.36);
  }
  // Darken only the nearest bank, behind the three small foreground controls.
  a.rect(
    0,
    a.h * 0.815,
    a.w,
    a.h * 0.19,
    a.gradient(a.h * 0.815, a.h, [
      [0, '#17152b00'],
      [1, '#141328bb'],
    ]),
  );
  grain(a);
}
