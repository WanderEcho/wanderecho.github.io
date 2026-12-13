import { type Paper, random } from './brush';
import { mix } from './scenes';
import { cabin, lamp, ridge } from './places';

const seed = Array.from({ length: 1460 }, random(945));
const { sin, cos, PI } = Math;
export interface Spark {
  x: number;
  y: number;
  start: number;
  star: boolean;
}

function air(a: Paper, t: number) {
  const { sky, p, ctx, w, h, night, portrait } = a;
  const dense = sky === 'cloud' || sky === 'storm' || sky === 'shower';
  for (let i = 0; i < (dense ? 19 : 9); i++) {
    const z = seed[324 + i],
      span = (45 + 97 * z) * (portrait ? 1 : 1.4);
    const x = ((seed[304 + i] + t * (0.003 + 0.006 * z)) % 1) * (w + 2 * span) - span;
    const y = h * ((portrait ? 0.37 : 0.25) + 0.15 * seed[370 + i] + 0.004 * sin(0.34 * t + i));
    const rise = (3 + 9 * z) * (dense ? 1.82 : 0.75);
    ctx.beginPath();
    ctx.moveTo(x - span, y);
    ctx.quadraticCurveTo(x - span * 0.42, y - rise * 0.16, x - span * 0.37, y - rise * 0.43);
    ctx.quadraticCurveTo(x - span * 0.3, y - rise * 0.8, x - span * 0.21, y - rise * 0.53);
    ctx.bezierCurveTo(
      x - span * 0.04,
      y - rise * 1.54,
      x + span * 0.08,
      y - rise * 1.19,
      x + span * 0.24,
      y - rise * 0.46,
    );
    ctx.quadraticCurveTo(x + span * 0.39, y - rise * 0.73, x + span * 0.49, y - rise * 0.2);
    ctx.lineTo(x + span, y);
    ctx.quadraticCurveTo(x, y + rise * 0.35, x - span, y);
    a.fill(dense ? p[5] : p[11], (dense ? 0.14 : 0.1) * (1 - 0.64 * night));
  }
  if (!a.photograph && night < 0.48 && sky !== 'storm' && a.scene !== 'dunes' && a.scene !== 'aurora') {
    // Allow the flock to cross the open sky without passing through the heading.
    const origin = portrait ? 0.147 : w / h < 1.6 ? 0.606 : 0.55;
    const excursion = portrait ? 0.085 : w / h < 1.6 ? 0.042 : 0.075;
    for (let k = 0; k < 6; k++) {
      const x = w * (origin + k * 0.031 + excursion * sin(t * 0.098));
      const y = h * ((portrait ? 0.564 : 0.327) + 0.022 * cos(k * 1.53) + 0.012 * sin(t * 0.65 - k));
      const size = k === 1 ? 10 : k === 4 ? 8.4 : 4.8 + 2 * seed[k];
      const wing = size * (0.36 + 0.29 * sin(3.6 * t + k));
      ctx.beginPath();
      ctx.moveTo(x - size, y - wing * 0.64);
      ctx.quadraticCurveTo(x - size * 0.45, y - wing * 0.85, x, y);
      ctx.quadraticCurveTo(x + size * 0.22, y - wing, x + size * 0.94, y - wing * 1.21);
      a.stroke(p[7], 0.92, 0.93);
    }
  }
  if (a.scene === 'river' || sky === 'mist') {
    for (let i = 0; i < 7; i++) {
      const x = (((seed[i + 88] + t * (0.009 + seed[i + 9] * 0.009)) % 1) * 1.56 - 0.28) * w;
      const y = a.sea - h * (0.012 + seed[i + 99] * 0.085) + 4 * sin(0.4 * t + i);
      a.haze(x, y, 76 + seed[i + 14] * 156, 19, p[3], 0.32);
    }
  }
}

function glints(a: Paper, t: number) {
  const { x, w, h, sea, p, scene } = a;
  const light = scene === 'cape' ? 0.55 * w : x;
  for (let i = 0; i < 72; i++) {
    const z = seed[420 + i];
    const f = (seed[540 + i] + t * (0.11 + 0.21 * z)) % 1;
    const pulse = sin(f * PI);
    const xx = light + (seed[690 + i] - 0.5) * (27 + 98 * z) + 4 * sin(1.14 * t + i);
    const yy = sea + h * (0.012 + 0.125 * z) + 7 * f;
    const half = pulse * (1 + 9 * seed[770 + i]);
    a.line(xx - half, yy, half * 2, 0, p[11], 0.57 + z, pulse * (0.78 - 0.35 * z));
  }
  for (let i = 0; i < 22; i++) {
    const f = (t * 0.143 + seed[i]) % 1;
    const xx = w * (0.26 + seed[i + 82] * 0.48) + 6 * cos(0.85 * t + i);
    const yy = sea + h * (0.047 + seed[i + 41] * 0.067) + f * 5;
    const len = 12 * sin(f * PI);
    a.line(xx - len, yy, len * 2, 0, p[11], 0.67, 0.32 * sin(f * PI));
  }
}

function lake(a: Paper, t: number) {
  const { w, h, sea, p, portrait, ctx, night } = a;
  const x = w * (portrait ? 0.477 : 0.616) + 24 * sin(0.135 * t);
  const y = sea + h * 0.088 + 1.27 * sin(t * 1.43);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.035 * sin(t * 1.5));
  a.oval(0, 5, 24, 1.33, p[10], 0.4);
  a.polygon(
    [
      [-24, 0],
      [24, 0],
      [16, 4],
      [-17, 4],
    ],
    p[10],
  );
  a.polygon(
    [
      [-2, -39],
      [-20, -3],
      [-2, -3],
    ],
    p[11],
    0.96,
  );
  a.polygon(
    [
      [0, -33],
      [16, -3],
      [0, -3],
    ],
    p[3],
  );
  a.line(-1, 0, 0, -41, p[10], 1.26);
  if (night > 0) a.haze(8, -4, 12, 12, p[11], 0.78 * night);
  for (let j = 0; j < 10; j++) {
    const shift = 4 * cos(2 * t + j * 1.7);
    a.line(-17 + shift, 9 + j * 1.9, 9 + 24 * seed[j], 0, p[11], 0.96, 0.23 + 0.14 * sin(j + 2 * t));
  }
  ctx.restore();

  const fx = w * (portrait ? 0.216 : 0.211) + 40,
    fy = h * 0.861;
  const flame = 1 + 0.11 * sin(t * 13) + 0.17 * sin(t * 8.1);
  a.haze(fx, fy - 3, 20 * flame, 17 * flame, '#ff983d', 0.58);
  a.oval(fx, fy - 3, 2.5, 4.4 * flame, '#ff8031');
  a.oval(fx, fy - 2, 1.7, 2.83 * flame, '#fff2a9');
  for (let k = 0; k < 8; k++) {
    const f = (seed[k] + t * (0.38 + 0.13 * seed[k + 43])) % 1;
    a.dot(fx + f * (3 + 7 * sin(t * 2 + k)), fy - 5 - 21 * f, 0.82, '#ffd598', 1 - f);
  }
}

function cape(a: Paper, t: number) {
  const { w, h, sea, p, ctx, night } = a;
  const [x, base] = lamp(a),
    y = base - 78;
  const pulse = (0.5 + 0.5 * cos(t * 1.66)) ** 6;
  if (night > 0) {
    const far = x - w * (0.43 + 0.36 * pulse);
    const beam = ctx.createLinearGradient(x, y, far, y);
    beam.addColorStop(0, '#ffe599');
    beam.addColorStop(1, '#ffe59900');
    a.polygon(
      [
        [x, y],
        [far, y - 36],
        [far, y + 12],
      ],
      beam,
      night * (0.14 + 0.38 * pulse),
    );
  }
  a.haze(x, y, 16 + 27 * pulse, 10 + 25 * pulse, '#ffcd66', 0.18 + night * 0.74);
  a.dot(x, y, 2.5, p[11], 0.33 + pulse * 0.67);
  for (let k = 0; k < 6; k++) {
    const f = (t * 0.152 + seed[210 + k]) % 1,
      swell = sin(f * PI);
    const x = w * (seed[320 + k] * 0.45 + 0.03 * f),
      y = sea + h * (0.012 + 0.137 * f);
    ctx.beginPath();
    for (let i = 0; i <= 52; i++) {
      const q = i / 52,
        xx = x + w * 0.247 * q;
      const yy = y + sin(q * 8 + t + k) * 2.93 + cos(q * 31 - t * 1.2) * 1.13;
      if (!i) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    a.stroke(p[11], 0.52 + swell * 0.78, swell * 0.7);
  }
  for (let i = 0; i < 31; i++) {
    const f = seed[55 + i] * 0.202;
    const root = h * (0.918 - 0.24 * (Math.abs(f - 0.57) * 1.75) ** 2.5) + sin(f * 18) * 5;
    const len = (12 + seed[i + 78] * 25) * (1 - f) ** 2;
    const bend = (0.28 + 0.21 * sin(t * 1.91 - f * 12) + 0.095 * cos(3 * t + i)) * len;
    ctx.beginPath();
    ctx.moveTo(w * f, root + 2);
    ctx.quadraticCurveTo(w * f, root - len * 0.58, w * f + bend, root - len);
    a.stroke(p[7], 0.94);
    if (i % 3 === 1) a.dot(w * f + bend, root - len, 1.4, p[11], 0.87);
  }
}

function spring(a: Paper, t: number) {
  for (let j = 0; j < 39; j++) {
    const f = (seed[j] + t * (0.028 + 0.016 * seed[j + 45])) % 1;
    const x = a.w * (seed[j + 83] * 0.73 + f * 0.38 - 0.074) + sin(j + t * 0.68) * 30;
    const y = a.h * (0.401 + 0.51 * f);
    const len = 2 + seed[j + 134] * 3.45;
    a.oval(
      a.portrait ? x : a.w - x,
      y,
      len,
      len * (0.19 + 0.34 * Math.abs(cos(j + t * 0.84))),
      j % 3 === 0 ? '#f893a7' : '#ffdfda',
      sin(PI * f) * 0.88,
      sin(t * 0.81 + j) * 1.48,
    );
  }
}

function river(a: Paper, t: number) {
  const { w, sea, h, ctx, p, night } = a;
  ctx.save();
  ctx.translate(
    w * (a.portrait ? 0.46 : 0.58) + sin(t * 0.12) * w * 0.089,
    sea + h * 0.085 + sin(0.96 * t) * 1.07,
  );
  const ink = p[10];
  ctx.beginPath();
  ctx.moveTo(-41, -4);
  ctx.quadraticCurveTo(-9, 2, 42, -5);
  ctx.lineTo(30, 3);
  ctx.lineTo(-30, 4);
  a.fill(ink);
  ctx.beginPath();
  ctx.moveTo(-17, -2);
  ctx.quadraticCurveTo(-16, -19, -8, -19);
  ctx.lineTo(10, -19);
  ctx.quadraticCurveTo(20, -19, 20, -2);
  a.fill(mix('#d3a159', p[6], night * 0.53));
  for (let j = 0; j < 4; j++) {
    const x = -16 + j * 6;
    ctx.beginPath();
    ctx.moveTo(x, -2);
    ctx.quadraticCurveTo(x + 1, -18, x + 8, -19);
    a.stroke(ink, 1.13, 0.72);
  }
  a.oval(12, -9, 8, 8.6, ink);
  a.line(-34, -4, 0, -22, ink, 1);
  a.line(-35, -26, 12, 1, ink, 1);
  a.line(-25, -25, 0, 6, ink, 0.85);
  a.dot(-25, -16, 3.62, '#ff923d');
  a.haze(-25, -16, 24, 24, '#ffb735', night);
  a.line(24, -9, 29, 15, ink, 1);
  for (let k = 0; k < 13; k++)
    a.line(-34 * seed[k], 6 + k * 1.48, 32 * (seed[k + 16] + seed[k]), 0, ink, 0.89, 0.52 - k * 0.034);
  ctx.restore();
}

function winter(a: Paper, t: number) {
  const { w, h, sea, night, ctx } = a;
  if (night > 0.05) {
    for (let j = 0; j < 2; j++)
      for (let z = 0; z < 9; z++) {
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const f = i / 96,
            wave = 0.032 * sin(f * 7 + j + t * 0.38) + 0.025 * cos(f * 12 - j + t * 0.25);
          const offset = z * 0.009 * (1 + 0.22 * cos(f * 18 + t * 0.56));
          const y = h * ((a.portrait ? 0.46 : 0.506) + 0.046 * j - 0.184 * f + wave - offset);
          if (i === 0) ctx.moveTo(0, y);
          else ctx.lineTo(w * f, y);
        }
        a.stroke(
          j ? '#7efbdf' : '#54eac8',
          h * (0.008 + 0.002 * z),
          night * (0.77 + 0.2 * sin(t * 0.74 + j)) * (0.096 - 0.01 * z),
        );
      }
  }
  const x = cabin(a);
  for (let i = 0; i < 13; i++) {
    const f = (seed[i] + t * 0.08) % 1;
    a.haze(
      x + 15 + f * (10 + 5 * sin(4 * f + 0.4 * t)),
      sea - 51 - 44 * f,
      4 + 9 * f,
      6 + 8 * f,
      '#c4dcfb',
      0.21 * (1 - f),
    );
  }
  for (let i = 0; i < 28; i++) {
    const xx = x + 9 + (seed[i] - 0.5) * 18 + 2 * sin(t + i);
    a.line(xx - 3, sea + 10 + i * 1.27, 7, 0, '#ffcc68', 1, (0.88 - i * 0.03) * (0.8 + 0.19 * cos(i + t)));
  }
}

function dunes(a: Paper, t: number) {
  const { w, p, ctx } = a;
  const ink = mix(p[7], p[10], 0.69);
  let last = 0;
  for (let j = 0; j < 4; j++) {
    const x = ((w * (a.portrait ? 0.36 : 0.441) + 86 + t * 5) % (w + 112)) - 86 + j * 22;
    const step = 3.71 * t + j * 1.9;
    const y = ridge(a, x / w, 3) + 0.46 * sin(2 * step);
    const depth = Math.max(0, y - ridge(a, x / w, 4) + 1);
    if (depth > 13) {
      last = 0;
      continue;
    }
    if (last) a.line(x - 14, last - 7, 7, y - last + 2, ink, 0.55, 0.86);
    last = y;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(-12, -18, 28, 22 - depth);
    ctx.clip();
    a.oval(-0.5, -6.5, 6.5, 2.5, ink);
    a.dot(-1, -9, 3, ink);
    const bob = 0.66 * cos(step);
    a.line(4, -5, 5, -6 + bob, ink, 2.4);
    a.oval(10.5, -11.5 + bob, 2.5, 1.5, ink);
    for (let i = 0; i < 4; i++) {
      const angle = step + i * PI + (i >= 2 ? PI / 2 : 0),
        sx = i < 2 ? -5 : 4;
      const foot = sx + 1.94 * sin(angle);
      const level = ridge(a, (x + foot) / w, 3) - y;
      a.line(sx, -6, foot - sx, level + 7.26 - 1.81 * Math.max(0, cos(angle)), ink, 1);
    }
    ctx.restore();
  }
  for (let k = 0; k < 80; k++) {
    const f = (seed[k] + t * (0.013 + 0.026 * seed[k + 79])) % 1;
    const yy = ridge(a, f, k % 3 === 0 ? 4 : 3) - seed[k + 160] * 19 + sin(t + k) * 2;
    a.line(f * w, yy, seed[k + 210] * 7, -0.58, p[11], 0.78, (0.27 + 0.23 * sin(k + t)) * sin(f * PI));
  }
}

function meteor(a: Paper, x: number, y: number, f: number) {
  const { p, w, h } = a;
  const dx = (x > w / 2 ? -1 : 1) * Math.min(0.244 * w, 192),
    dy = h * 0.134;
  const xx = x + f * dx,
    yy = y + f * dy;
  const v = Math.min(f, 0.53);
  const tail = a.ctx.createLinearGradient(xx, yy, xx - dx * v, yy - dy * v);
  tail.addColorStop(0, p[11]);
  tail.addColorStop(1, p[11] + '00');
  a.line(xx, yy, -dx * v, -dy * v, tail, 1.64, 1 - f);
  a.haze(xx, yy, 21, 21, p[11], 1 - f);
  a.dot(xx, yy, 3, p[11], 1 - f);
}
function weather(a: Paper, t: number) {
  const { night, sky, scene, w, h, p, sea } = a;
  if (night > 0.1 || sky === 'stars') {
    for (let k = 0; k < 39; k++) {
      const x = w * seed[k],
        y = h * 0.55 * seed[k + 60];
      const strength = (a.portrait ? y < h * 0.48 : x < w * 0.49) ? 0.23 : 1;
      a.dot(x, y, 0.83, p[11], (0.48 + 0.46 * sin(t * 1.43 + k)) * strength);
    }
    const f = (t % 19) / 1.53;
    if (f > 0 && f < 1 && sky !== 'storm') meteor(a, w * 0.957, h * 0.126, f);
  }
  if (scene === 'lake' || scene === 'spring' || scene === 'river' || a.photograph) {
    for (let k = 0; k < 25; k++) {
      const x = w * (0.02 + seed[k + 210] * 0.96) + sin(0.52 * t + k) * 9;
      const y = h * (0.78 + 0.115 * seed[k + 230]) + cos(0.44 * t + k) * 8;
      const pulse = (0.63 + 0.37 * night) * (0.5 + 0.47 * sin(k * 1.57 + t * 1.33)) ** 2;
      a.dot(x, y, 4.2, '#ffdb84', 0.24 * pulse);
      a.dot(x, y, 1.26, '#ffea9d', pulse);
    }
  }
  const snow = sky === 'snow';
  if (!snow && sky !== 'rain' && sky !== 'storm' && sky !== 'shower') return;
  const count = snow || sky === 'rain' ? 158 : 432;
  for (let i = 0; i < count; i++) {
    const z = seed[900 + i];
    const f = (seed[450 + i] + t * (0.54 + z) * (snow ? 0.06 : 0.59)) % 1;
    const x = ((seed[i] + 1 - 0.083 * f + (snow ? 0.03 * sin(t + i) : 0)) % 1) * w;
    if (snow) a.dot(x, h * f, 0.82 + z * 1.72, '#ffffff', 0.37 + z * 0.41);
    else a.line(x, h * f, -2.3, 9 + 14 * z, '#ffffff', 0.73, 0.21 + z * 0.24);
  }
  if (!snow && scene !== 'dunes' && !a.photograph) {
    for (let i = 0; i < 31; i++) {
      const f = (t * (0.68 + seed[i + 50] * 0.68) + seed[i + 31]) % 1;
      const radius = f * (4 + 6 * seed[i + 630]);
      a.ctx.beginPath();
      a.ctx.ellipse(
        w * (0.24 + seed[i + 180] * 0.51),
        sea + h * (0.035 + 0.075 * seed[i + 152]),
        radius,
        radius * 0.23,
        0,
        0,
        2 * PI,
      );
      a.stroke(p[11], 0.71, 0.63 * (1 - f));
    }
  }
  if (sky === 'storm' && t % 14 > 12)
    a.haze(0.76 * w, 0.25 * h, h * 0.55, h * 0.55, '#ffffff', 0.27 * sin((((t % 14) - 12) * PI) / 2));
}

const animations = { lake, cape, spring, river, aurora: winter, dunes };

export function animate(a: Paper, t: number, sparks: Spark[], now: number, still = false) {
  const { w, h, p, scene, ctx } = a;
  if (!a.photograph || a.sky === 'mist' || a.sky === 'cloud') air(a, t);
  if (scene !== 'camp' && scene !== 'forest') {
    if (scene !== 'dunes') glints(a, t);
    animations[scene](a, t);
  }
  weather(a, t);
  for (const s of sparks) {
    const f = still ? 0.05 : Math.max(0, Math.min(1, (now - s.start) / 1470));
    const x = s.x * w,
      y = s.y * h;
    if (s.star || y < a.sea || a.photograph) {
      if (!still) meteor(a, x, y, f);
      const l = (1 - f) * (8 + 7 * sin(f * PI));
      a.haze(x, y, 23, 23, p[11], 1 - f);
      a.polygon(
        [
          [x - l * 0.68, y],
          [x - 1.6, y - 1.6],
          [x, y - l],
          [x + 1.6, y - 1.6],
          [x + l * 0.68, y],
          [x + 1.6, y + 1.6],
          [x, y + l],
          [x - 1.6, y + 1.6],
        ],
        '#fffbe0',
        1 - f,
      );
    } else if (scene === 'dunes') {
      for (let k = 0; k < 28; k++)
        a.dot(
          x + (seed[k] - 0.41) * 155 * f,
          y - 68 * seed[k + 90] * sin(PI * f),
          1 + seed[k + 50],
          p[11],
          0.9 * (1 - f),
        );
    } else {
      for (let k = 0; k < 3; k++) {
        const radius = still ? 16 + k * 7 : 108 * (f - 0.14 * k);
        if (radius <= 0) continue;
        ctx.beginPath();
        ctx.ellipse(x, y, radius, radius * 0.23, 0, 0, 2 * PI);
        a.stroke(p[11], 1.46, (1 - f) * 0.87);
      }
    }
  }
}
