import { type Paper, type Point, random } from './brush';
import { clamp, mix } from './scenes';
import { rippledShore, shorePines } from './details';

export function lamp(a: Paper): Point {
  return [a.w * (a.portrait ? 0.795 : 0.829), a.sea - (a.portrait ? 76 : 56)];
}

export function cape(a: Paper) {
  const { sea, w, h, p, ctx, roll: r, night } = a;
  const grass = mix('#a8ae63', p[6], 0.27 + 0.65 * night);
  const chalk = mix('#ffda89', p[6], 0.22 + 0.75 * night);
  for (let j = 0; j < 3; j++) {
    const end = w * (0.54 - j * 0.15);
    const shape: Point[] = [[0, sea]];
    for (let k = 0; k <= 230; k++) {
      const f = k / 230;
      const z = Math.sqrt(1 - f) * (51 + 19 * j + 8 * Math.sin(f * 14 + j) + 4 * Math.sin(f * 32) + 2 * r());
      shape.push([f * end, sea - z]);
    }
    a.reflect(shape, p[4 + j], 0.29);
    a.polygon(shape, p[4 + j]);
  }
  const [x, y] = lamp(a);
  const edge = x - 60;
  // Broken surf where the cliff meets the swell.
  const foam = random(555);
  for (let i = 0; i < 310; i++) {
    const t = foam(), px = edge - 18 + t * (w - edge + 18);
    const py = sea + 8 + t * 47 + 3 * Math.sin(18 * t) + 14 * foam() ** 3;
    a.oval(px, py, 1 + foam() * 12, .4 + foam() * 1.2, p[11], .16 + foam() * .55);
  }
  a.polygon(
    [
      [edge, y + 7],
      [x - 29, y - 3],
      [x + 24, y - 7],
      [w, y - 26],
      [w, sea + 51],
      [x + 27, sea + 32],
      [edge + 5, sea + 12],
      [edge - 11, sea + 4],
      [edge + 3, sea - 8],
    ],
    a.gradient(y, sea + 46, [
      [0, p[6]],
      [1, p[10]],
    ]),
  );
  ctx.save();
  ctx.clip();
  for (let i = 0; i < 92; i++) {
    const sx = edge - 12 + r() * (w - edge + 15);
    const sy = y - 29 + r() * 54;
    const d = 34 + r() * 102;
    a.polygon(
      [
        [sx, sy],
        [sx + 6 + r() * 12, sy + 2],
        [sx + 3, sy + d * 0.68],
        [sx - 7, sy + d],
        [sx - 5, sy + d * 0.74],
      ],
      mix(p[7], chalk, r() ** 3 * 0.78),
    );
  }
  for (let i = 0; i < 105; i++) {
    const sx = edge + foam() * (w - edge);
    const sy = y + foam() * (sea - y + 32);
    a.line(sx, sy, -foam() * 5, 6 + foam() * 26, i % 3 ? p[10] : chalk, .3 + foam(), .37);
  }
  ctx.restore();
  a.polygon(
    [
      [edge - 2, y + 9],
      [x - 32, y - 4],
      [x + 32, y - 7],
      [w, y - 36],
      [w, y - 10],
      [x + 60, y - 3],
      [x + 20, y + 7],
    ],
    grass,
  );
  for (let i = 0; i < 230; i++) {
    const sx = edge + r() * (w - edge);
    a.line(sx, y + 9 - (sx - edge) * 0.15 - r() * 9, -1, -3 * r(), chalk, 0.96, 0.57);
  }
  const white = mix('#fff5d2', p[5], 0.04 + 0.63 * night);
  const red = mix('#cd4234', p[7], night * 0.69);
  const ink = p[10];
  ctx.save();
  ctx.translate(x, y);
  a.polygon(
    [
      [-15, 1],
      [-8, -68],
      [8, -68],
      [15, 1],
    ],
    white,
  );
  a.polygon(
    [
      [-10, -48],
      [10, -48],
      [11, -34],
      [-11, -34],
    ],
    red,
  );
  a.polygon(
    [
      [-13, -12],
      [13, -12],
      [15, 1],
      [-15, 1],
    ],
    red,
  );
  a.polygon(
    [
      [3, -67],
      [8, -68],
      [15, 1],
      [5, 1],
    ],
    p[7],
    0.29,
  );
  for (let i = 0; i < 3; i++) a.rect(-4, -61 + 19 * i, 3, 6, ink);
  a.rect(-4, -9, 6, 10, ink);
  a.polygon(
    [
      [-12, -72],
      [12, -72],
      [8, -66],
      [-8, -66],
    ],
    ink,
  );
  a.rect(-6, -85, 12, 13, ink);
  a.rect(-4.5, -83, 9, 9, '#ffd782');
  for (let j = -2; j <= 2; j++) a.line(6 * j, -77, 0, 6, ink, 0.85);
  a.line(-12, -77, 24, 0, ink, 0.95);
  a.polygon(
    [
      [-10, -84],
      [0, -94],
      [10, -84],
    ],
    red,
  );
  a.line(0, -99, 0, 6, ink, 1);
  a.dot(0, -99, 1.4, ink);
  a.rect(13, -13, 31, 13, white);
  a.polygon(
    [
      [9, -13],
      [20, -24],
      [38, -24],
      [48, -13],
    ],
    red,
  );
  for (let j = 0; j < 3; j++) a.rect(19 + j * 8, -10, 3, 5, ink);
  ctx.restore();
  for (let k = 0; k < 17; k++) {
    const xx = r() * w,
      yy = sea + h * (0.042 + r() * 0.18),
      l = 6 + r() ** 2 * 23,
      z = l * (0.23 + r() * 0.58);
    a.polygon(
      [
        [xx - l, yy],
        [xx - l * 0.31, yy - z],
        [xx + l * 0.56, yy - z * 0.66],
        [xx + l, yy],
      ],
      p[7],
    );
    a.polygon(
      [
        [xx - l, yy],
        [xx - l * 0.31, yy - z],
        [xx + l * 0.25, yy - z * 0.75],
        [xx - l * 0.55, yy],
      ],
      p[6],
    );
    a.oval(xx, yy + 2, l * 1.4, 2, p[7], .48);
    for (let i = 0; i < 12; i++)
      a.oval(xx + (foam() - .5) * l * 2.5, yy + foam() * 4, 1 + foam() * 7, .68, p[11], .73);
  }
  bank(a, 0.24, true);
}

function bank(a: Paper, depth: number, flowers = false) {
  const { p, h, w, roll: r } = a;
  for (let j = 0; j < 2; j++) {
    const points: Point[] = [[0, h]];
    const col = j ? p[10] : p[7];
    for (let k = 0; k <= 620; k++) {
      const f = k / 620,
        x = w * f;
      const edge = Math.abs(f - 0.57) * 1.75;
      const yy = h * (0.918 + 0.046 * j - depth * edge ** 2.5) + Math.sin(f * 18) * 5 + r() * 1.5;
      points.push([x, yy]);
      const len = r() ** 3 * 78 * edge ** 2.8;
      const dx = (r() - 0.32) * len * 0.72;
      a.line(x, yy + 1, dx, -len, col, 0.9);
      if (flowers && len > 4 && r() < .29) {
        const bloom = .75 + 1.7 * r();
        for (let i = 0; i < 5; i++) {
          const angle = i * Math.PI * .4;
          a.oval(x + dx + Math.cos(angle) * bloom, yy - len + Math.sin(angle) * bloom,
            bloom, bloom * .55, p[11], .86, angle);
        }
        a.dot(x + dx, yy - len, bloom * .74, '#ffc267', .92);
      }
      else if (k % 7 === 0) a.line(x + dx, yy - len, dx * 0.18, -len * 0.26, col, 1.9);
    }
    points.push([w, h]);
    a.polygon(points, col);
  }
}

export function spring(a: Paper) {
  const { p, h, w, sea, portrait, night, ctx, roll: r } = a;
  const x = w * (portrait ? 0.527 : 0.698),
    base = portrait ? w * 0.69 : w * 0.4;
  const z = portrait ? h * 0.159 : 133;
  const y = sea - z;
  const snow = mix('#fff3dc', p[4], 0.05 + 0.76 * night);
  const cool = mix(p[5], p[2], 0.43);
  const slope = (f: number) => y + Math.max(0, Math.abs(f) - 0.053) ** 0.694 * z;
  const mountain: Point[] = [[x - base, sea]];
  for (let i = 0; i <= 500; i++) {
    const f = i / 250 - 1;
    mountain.push([x + base * f, slope(f) + Math.sin(15 * f) * 1.3 + r() * 1.4]);
  }
  mountain.push([x + base, sea]);
  a.reflect(mountain, p[4], 0.53);
  a.polygon(
    mountain,
    a.gradient(y, sea, [
      [0, p[5]],
      [1, p[4]],
    ]),
  );
  ctx.save();
  ctx.clip();
  for (let k = 0; k < 94; k++) {
    const f = r() * 2 - 1,
      xx = x + base * f,
      yy = slope(f);
    a.polygon(
      [
        [x + f * 13, y + 1],
        [xx, yy + 4 + r() * 50],
        [xx + base * 0.092, yy + 64],
      ],
      mix(p[5], f < 0 ? p[3] : p[7], r() * 0.44),
    );
  }
  const cap: Point[] = [[x - base, y - 12]];
  for (let k = 0; k <= 108; k++) {
    const f = k / 54 - 1;
    cap.push([
      x + base * f * 0.42,
      y + z * (0.175 + 0.133 * Math.abs(Math.sin(f * 19)) + 0.04 * Math.sin(f * 36) + 0.09 * r()),
    ]);
  }
  cap.push([x + base, y - 12]);
  a.polygon(cap, snow);
  for (let k = 0; k < 42; k++) {
    const f = r() * 2 - 1,
      xx = x + f * base * 0.27;
    a.polygon(
      [
        [x + f * 10, y + 5],
        [xx, y + z * (0.22 + 0.25 * r())],
        [xx - 7, y + 0.213 * z],
      ],
      f < 0 ? mix(snow, p[4], r() * 0.38) : cool,
    );
  }
  ctx.restore();
  a.haze(x, sea - 27, w * 0.62, 65, p[2], 0.61);
  for (let j = 0; j <= 2; j++) {
    const shape: Point[] = [[0, sea]];
    for (let k = 0; k <= 600; k++) {
      const f = k / 600;
      const yy =
        sea - (21 - 7 * j + 7 * Math.sin(f * 11 + j) + 6 * Math.cos(f * 22) + Math.abs(f - 0.54) * 44 + 5 * r());
      shape.push([f * w, Math.min(sea, yy)]);
    }
    shape.push([w, sea]);
    a.reflect(shape, p[4 + j]);
    a.polygon(shape, p[5 + j]);
  }

  rippledShore(a, .54);
  const bark = mix(p[7], p[10], 0.55);
  const rose = mix('#dc678d', p[6], 0.09 + 0.69 * night),
    blush = mix('#ffc5ce', p[4], 0.08 + 0.71 * night);
  const pearl = mix('#fff3db', p[3], 0.09 + 0.67 * night);
  function cluster(xx: number, yy: number, radius: number) {
    for (let i = 0; i < 30; i++) {
      const angle = r() * Math.PI * 2,
        d = radius * Math.sqrt(r());
      const sx = xx + d * Math.cos(angle),
        sy = yy + d * 0.67 * Math.sin(angle);
      const size = 1.6 + r() * 3.4;
      const tone = sy < yy ? mix(blush, pearl, r()) : mix(rose, blush, r());
      a.dot(sx, sy, size, tone);
      if (i % 3 === 1) {
        for (let j = 0; j < 5; j++)
          a.dot(sx + size * Math.cos(j * 1.257), sy + size * Math.sin(j * 1.257), size * 0.63, tone);
        a.dot(sx, sy, size * 0.34, rose);
      }
    }
  }
  function limb(x: number, y: number, angle: number, len: number, thick: number, depth: number) {
    const dx = Math.sin(angle) * thick,
      dy = Math.cos(angle) * thick;
    const xx = x + Math.cos(angle) * len,
      yy = y + Math.sin(angle) * len;
    a.polygon(
      [
        [x - dx, y + dy],
        [x + dx, y - dy],
        [xx + dx * 0.67, yy - dy * 0.67],
        [xx - dx * 0.67, yy + dy * 0.67],
      ],
      bark,
    );
    if (depth <= 2) cluster(xx, yy, 13 + r() * 14);
    if (depth > 0) {
      limb(xx, yy, angle + 0.11 + r() * 0.52, len * 0.74, thick * 0.59, depth - 1);
      limb(xx, yy, angle - 0.14 - r() * 0.8, len * 0.65, thick * 0.61, depth - 1);
    }
  }
  // Keep the blooming tree opposite the text in landscape orientation.
  ctx.save();
  if (!portrait) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  limb(-21, sea - 56, -0.48, 77, 10, 5);
  limb(-26, sea - 12, -1.04, 68, 9, 4);
  ctx.restore();
  const petals = random(131);
  for (let i = 0; i < 160; i++) {
    const t = petals(), f = .08 + .8 * t;
    const px = w * (portrait ? f : 1 - f);
    const py = sea + h * (.093 + .023 * Math.sin(t * 8) + (petals() - .5) * .094);
    a.oval(px, py, 1 + 2.6 * petals(), .49 + petals(), i % 4 ? blush : pearl, .36 + .6 * petals(), petals() * .39);
  }
  bank(a, 0.13);
  for (let i = 0; i < 25; i++) {
    const f = r() * 0.136,
      yy = h * (0.917 - 0.13 * ((0.57 - f) * 1.75) ** 2.5) + Math.sin(f * 18) * 5;
    cluster(w * f, yy, 11 + r() * 11);
  }
}

export function river(a: Paper) {
  const { p, w, ctx, roll: r, portrait, sea } = a;
  for (let layer = 0; layer < 4; layer++) {
    const low = p[4 + layer],
      haze = mix(low, p[3], 0.48);
    const count = portrait ? 10 : 17;
    for (let j = -1; j <= count; j++) {
      const f = (j + r() * 0.68) / count;
      const distance = Math.abs(f - 0.6);
      if (distance < layer * 0.127) continue;
      const x = w * f;
      const depth = portrait ? 1.04 : f < 0.49 ? 0.194 + clamp((0.14 - f) * 7) * 0.34 : 0.69;
      const tall = (59 + distance * 221 + r() * 73 - layer * 8) * depth;
      const breadth = (31 + r() * 34 + 10 * layer) * (portrait ? 1 : 1.27),
        slope = r() - 0.5;
      const pts: Point[] = [[x - breadth, sea]];
      for (let k = 0; k <= 192; k++) {
        const t = k / 96 - 1,
          dz = (1 - t * t) ** 3.6,
          z = dz * tall;
        const xx = x + t * breadth + slope * z * 0.28;
        const yy = sea - z + dz * (Math.sin(t * 33) * 2.8 + Math.sin(t * 72) + r() * 3.5);
        pts.push([xx, yy]);
      }
      pts.push([x + breadth, sea]);
      a.reflect(pts, low, 0.49, .14);
      a.polygon(
        pts,
        a.gradient(sea - tall, sea, [
          [0, low],
          [1, layer === 3 ? low : haze],
        ]),
      );
      ctx.save();
      ctx.clip();
      for (let k = 0; k < 84; k++)
        a.line(
          x + (r() - 0.5) * breadth * 0.89,
          sea - tall + r() * tall,
          -4,
          6 + r() * 58,
          r() > 0.51 ? p[3] : p[10],
          0.3 + r() * 2.3,
          r() * 0.16,
        );
      ctx.restore();
    }
    for (let j = 0; j < 5; j++)
      a.haze(
        (w * j) / 4,
        sea - (7 + 13 * (3 - layer) + r() * 34),
        w * 0.34,
        39 - 6 * layer,
        p[3],
        0.4 - layer * 0.068,
      );
  }
  // Limewashed houses and upturned tile roofs on a narrow bank.
  const village = random(89);
  const center = w * (portrait ? .75 : .82);
  const shore = mix(p[6],p[7],.31);
  a.polygon([[center - 86,sea], [center - 60,sea - 4], [center,sea - 8],
    [w,sea - 16], [w,sea + 1]], shore, .72);
  for (let i = 0; i < 100; i++) {
    const f = village(), x = center - 68 + (w - center + 68) * f;
    const height = 2 + village() * 6 + f ** 3 * 13;
    const y = sea - height - 6 * f;
    a.oval(x, y, 2 + village() * 4, height, shore, .68);
    a.dot(x - 2, y - height * .59, 2.5, p[5], .48);
  }
  for (let j = 0; j < 11; j++) {
    const left = center + j * 10 - 56, wide = 8 + village() * 7;
    const floor = sea - 1 - village() * 4, roof = floor - 6 - village() * 9;
    a.rect(left, roof, wide, floor - roof, mix(p[3], p[6], .18 + village() * .42));
    a.polygon([[left - 2,roof], [left + 2,roof - 4], [left + wide - 3,roof - 4],
      [left + wide + 2,roof - 1],[left + wide,roof + 1],[left,roof + 1]],p[7]);
    for (let k = 0; k < 2; k++) {
      const px = left + 2 + k * 4;
      const lit = a.night > .2 && village() > .26;
      a.rect(px, roof + 2, 2, 2.8, lit ? '#ffd384' : p[7]);
      if (lit) a.haze(px, roof + 3, 6, 6, '#ffc774', .46);
    }
  }
  a.haze(center, sea, 116, 11, p[3], .38);
  rippledShore(a, .57);
  for (let j = 0; j < 8; j++) {
    const yy = sea - (68 + j * 14) * (portrait ? 1 : 0.57),
      len = 29 + r() * (portrait ? 90 : 57);
    a.line(0, yy, len, 26, p[10], 1.8);
    for (let k = 0; k < 9; k++) {
      const f = r(),
        x = len * f,
        y = yy + 26 * f;
      const dx = 5 + r() * 29,
        dy = k % 2 === 0 ? -15 * r() : 10 + 31 * r();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + dx * 0.78, y + dy * 0.32 - 6, x + dx, y + dy);
      ctx.quadraticCurveTo(x + dx * 0.48, y + dy * 0.31 + 4, x, y);
      a.fill(j % 3 === 0 ? p[7] : p[10]);
    }
  }
  bank(a, 0.14);
}

export function aurora(a: Paper) {
  const { w, h, night, portrait } = a;
  const r = random(221);
  ['#b087ff', '#38d5d8', '#80ffbf'].forEach((color, j) => {
    const n = Math.ceil(w);
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        x = w * f,
        wave = 0.059 * Math.sin(f * 7 + 1 + j * 0.86) + 0.026 * Math.cos(f * 14 + j * 0.71)
          + .013 * Math.sin(f * 29 + j);
      const yy = h * ((portrait ? 0.478 : 0.48) + j * 0.047 - 0.22 * f + wave),
        len = h * (0.27 + Math.sin(12 * f) * 0.065 + r() * 0.055);
      const grad = a.gradient(yy - len, yy, [
        [0, color + '00'],
        [0.55, color + '18'],
        [0.9, color + '68'],
        [0.977, color],
        [1, color + '00'],
      ]);
      const flicker = .72 + .18 * Math.sin(f * 74 + j) + .1 * Math.cos(f * 173);
      a.line(x, yy, 0.051 * w, -len, grad, 1.86, night * (.12 + .88 * f) * (.25 + .38 * r()) * flicker);
    }
  });
}

export function cabin(a: Paper) {
  return a.w * (a.portrait ? 0.382 : 0.636);
}
export function winter(a: Paper) {
  const { w, h, sea, p, ctx, roll: r, night, portrait } = a;
  const snow = mix('#fff9ee', '#89b1d6', night),
    frost = mix(p[5], snow, 0.36);
  for (let k = 0; k < 10; k++) {
    const x = w * (k === 0 ? 0.28 : k === 1 ? 0.845 : (k - 2) / 7 - 0.04);
    const tall = (k < 2 ? 175 : 51 + 90 * r()) * (portrait ? 1.1 : x < w * 0.5 ? 0.28 : 0.81);
    const y = sea - tall,
      b = (93 + r() * 64) * (portrait ? 1.1 : 1.31);
    const face = mix(p[4], p[6], k * 0.086);
    const mountain: Point[] = [[x - b, sea]];
    for (let i = 0; i <= 180; i++) {
      const f = i / 90 - 1;
      const v = Math.sin(18 * f + k) * 5 + Math.sin(42 * f + k) * 2.2 + r() * 2;
      mountain.push([x + f * b, Math.min(sea, y + tall * Math.abs(f) ** 0.87 + v)]);
    }
    mountain.push([x + b, sea]);
    a.reflect(mountain, face, 0.46);
    a.polygon(
      mountain,
      a.gradient(y, sea, [
        [0, face],
        [1, p[6]],
      ]),
    );
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 45; i++) {
      const dx = (r() - 0.5) * b * 2;
      const col = dx < 0 ? mix(frost, snow, r()) : mix(face, frost, r() * 0.79);
      const bottom = y + tall * (dx > 0 ? 0.15 + r() * 0.59 : 0.44 + 0.6 * r());
      a.polygon(
        [
          [x - 3 + r() * 8, y - 8],
          [x + dx, bottom],
          [x + dx * 0.33 - 9, y + 0.32 * tall],
        ],
        col,
      );
    }
    ctx.restore();
  }
  a.haze(w * 0.46, sea - 12, w * 0.51, 42, p[3], 0.38);
  rippledShore(a, .35);
  const glow = random(341);
  for (let j = 0; j < 4; j++) {
    const cx = w * (.24 + .19 * j);
    const color = j % 2 ? '#49efc9' : '#a489ff';
    a.haze(cx, sea + h * .056, w * .14, h * .128, color, .18 * night);
    for (let i = 0; i < 72; i++) {
      const f = glow();
      a.line(cx + (glow() - glow()) * 48, sea + 6 + f * h * .14, 2 + glow() * 16, 0, color, .94, .26 * (1 - f) * night);
    }
  }
  for (let j = 0; j <= 1; j++)
    for (let i = 0; i <= 216; i++) {
      const x = r() * w;
      a.fir(x, sea - 9 + j * 9, 8 + r() * (19 + Math.cos(x * 0.033) * 9), p[6 + j]);
    }
  const x = cabin(a);
  for (let k = 0; k < 15; k++) a.fir(x - 35 - k * (8 + r() * 7), sea, 35 + 74 * r(), p[7], frost);
  a.oval(x - 30, sea + 1, 112, 8, snow);
  ctx.save();
  ctx.translate(x, sea);
  a.rect(12, -51, 6, 22, p[10]);
  a.polygon(
    [
      [-32, 1],
      [-32, -22],
      [-14, -48],
      [8, -48],
      [32, -20],
      [32, 1],
    ],
    p[7],
  );
  a.polygon(
    [
      [-12, 0],
      [8, -45],
      [32, 0],
    ],
    p[10],
  );
  a.polygon(
    [
      [-40, -14],
      [-16, -49],
      [8, -49],
      [-11, -14],
    ],
    frost,
  );
  a.polygon(
    [
      [-17, -47],
      [7, -53],
      [12, -46],
      [-12, -20],
      [-40, -14],
    ],
    snow,
  );
  a.line(8, -50, 27, 40, snow, 4.5);
  a.line(8, -50, -22, 41, snow, 4.5);
  a.rect(2, -25, 14, 19, '#ffb34e');
  a.line(9, -25, 0, 19, p[10], 1.6);
  a.line(2, -16, 14, 0, p[10], 1.4);
  a.rect(-29, -13, 9, 8, '#ffd180');
  a.haze(9, -15, 35, 35, '#ffb644', 0.4 + 0.43 * night);
  ctx.restore();
  for (let k = 0; k < 8; k++) a.fir(x + 47 + 5 * k, sea, 26 + r() * 37, p[7], frost);
  for (let k = 0; k < 2; k++) {
    const pts: Point[] = [[0, h]];
    for (let j = 0; j <= 280; j++) {
      const f = j / 280;
      const yy = h * (0.883 + 0.072 * k - 0.16 * (2 * f - 1) ** 2) + Math.sin(f * 13) * 5;
      pts.push([w * f, yy]);
      if (j % 4 === 0 && Math.abs(f - 0.5) > 0.31)
        a.fir(
          f * w,
          yy + 4,
          (33 + r() * 155) * Math.abs(2 * f - 1) ** 4,
          p[k === 0 ? 7 : 10],
          k === 0 ? frost : undefined,
        );
    }
    pts.push([w, h]);
    a.polygon(
      pts,
      a.gradient(h * 0.78, h * 0.93, [
        [0, k === 0 ? frost : p[7]],
        [1, p[10]],
      ]),
    );
  }
  shorePines(a, true);
}

export function ridge(a: Paper, f: number, j: number) {
  const { sin, cos } = Math;
  let y: number;
  switch (j) {
    case 0:
      y = 0.574 + 0.031 * sin(f * 7 + 1) + 0.012 * sin(f * 15);
      break;
    case 1:
      y = 0.618 + 0.036 * sin(f * 9 - 1) + 0.014 * sin(f * 17 + 2);
      break;
    case 2:
      y = 0.673 + 0.047 * sin(f * 5 + 1) + 0.013 * cos(f * 11 + 1);
      break;
    case 3:
      y = 0.726 - 0.063 * cos(5 * f - 1);
      break;
    case 4:
      y = 0.796 + 0.096 * cos(5 * f - 1);
      break;
    default:
      y = 0.907 - 0.091 * cos(6 * f - 1.2);
  }
  // Compress the left ridges away from the hero type.
  return a.h * (y + (a.portrait ? 0.035 : 0.085 * clamp((0.62 - f) * 4)) * (1 - j / 5));
}

export function desert(a: Paper) {
  const { w, h, p, ctx, roll: r } = a;
  for (let k = 0; k < 15; k++) {
    const x = w * r();
    if (x > 0.38 * w && x < 0.845 * w) continue;
    const height = (0.061 + 0.042 * r()) * h,
      base = h * (a.portrait ? 0.647 : 0.669),
      l = 5 + r() * 19;
    a.polygon(
      [
        [x - l * 2.8, base],
        [x - l * 1.22, base - height * 0.47],
        [x - l, base - height * 0.86],
        [x - l * 0.61, base - height * 0.92],
        [x - l * 0.46, base - height],
        [x + l * 0.7, base - height * 0.98],
        [x + l * 0.86, base - height * 0.56],
        [x + l * 2.61, base],
      ],
      a.gradient(base - height, base, [
        [0, p[4]],
        [1, p[3]],
      ]),
      0.68,
    );
  }
  const cols = [p[4], p[5], p[6], p[7], mix(p[7], p[10], 0.25), p[10]];
  for (let j = 0; j < 6; j++) {
    const col = cols[j];
    const lit = j === 5 ? mix(p[7], p[10], 0.42) : mix(p[4], p[3], 0.55 - j * 0.08);
    const dx = [0.51, 0.26, 0.75, 0.23, 0.78, 0.18][j],
      y = ridge(a, dx, j),
      s = j % 2 === 0 ? -1 : 1;
    const pts: Point[] = [[0, h]];
    for (let k = 0; k <= 360; k++) pts.push([(k * w) / 360, ridge(a, k / 360, j)]);
    pts.push([w, h]);
    a.polygon(
      pts,
      a.gradient(y, y + 0.19 * h, [
        [0, col],
        [1, mix(col, p[10], 0.48)],
      ]),
    );
    ctx.save();
    ctx.clip();
    const face: Point[] = [[dx * w, y]];
    for (let k = 0; k <= 140; k++) {
      const f = k / 140;
      const u = dx + s * (0.215 * Math.sin(6.45 * f) + 0.29 * f);
      face.push([u * w, Math.max(ridge(a, u, j), y + h * 0.263 * f)]);
    }
    const far = s > 0 ? w : 0;
    face.push([far, h], [far, y - h * 0.3], [dx * w, y - h * 0.3]);
    a.polygon(
      face,
      a.gradient(y - 0.028 * h, y + 0.176 * h, [
        [0, lit],
        [1, col],
      ]),
    );
    a.stroke(p[11], 0.85, j === 5 ? 0.14 : 0.42);
    // Sharply lit ridgelines fade into wind ripples on the near faces.
    for (let i = 0; i < 280; i++) {
      const f = r(), z = ridge(a, f, j);
      const length = .006 + r() * .02;
      const dy = ridge(a, f + length, j) - z;
      a.line(w * f, z + r() ** 3 * 4, length * w, dy, p[11], .33 + r(), .06 + .3 * r());
    }
    if (j >= 2) {
      for (let i = 0; i < 54; i++) {
        const d = i / 54;
        const start = r() * .34 - .15;
        ctx.beginPath();
        for (let k = 0; k <= 85; k++) {
          const f = start + k / 82;
          const ripple = 2 * Math.sin(f * 31 + d * 13) + Math.sin(f * 83 + d * 11);
          const yy = ridge(a, f + d * .24, j) + h * (.008 + .27 * d ** 1.4) + ripple;
          if (!k) ctx.moveTo(f * w, yy);
          else ctx.lineTo(f * w, yy);
        }
        a.stroke(i % 3 ? p[4] : p[10], .44 + d, (.08 + .12 * r()) * (1 - d));
      }
    }
    ctx.restore();
    if (j < 3) a.haze(a.x, ridge(a, a.x / w, j), w * .34, h * .074, p[3], .33);
  }
}
