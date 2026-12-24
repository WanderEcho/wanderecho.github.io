import { sway } from './blossoms';
import { type Paper, random } from './brush';
import { clamp, mix } from './scenes';
import { cabin, lamp, ridge } from './places';

const seed = Array.from({ length: 1460 }, random(945));
const { sin, cos, PI } = Math;
export interface Spark {
  x: number;
  y: number;
  start: number;
  star: boolean;
}

// Low-frequency gusts travel across the scene. Shorter eddies break up the rhythm.
function breeze(t: number, x = 0) {
  return 0.51 * sin(t * 0.83 - x) + 0.32 * sin(t * 1.63 - 1.7 * x) + 0.17 * cos(t * 3.1 - x * 2.5);
}

function rings(a: Paper, x: number, y: number, age: number, size: number, alpha: number) {
  if (age <= 0 || age >= 1) return;
  const radius = size * (1 - (1 - age) ** 1.7);
  a.ctx.beginPath();
  a.ctx.ellipse(x, y, radius, radius * 0.22, 0, 0, PI * 2);
  a.stroke(a.p[11], 0.85, alpha * (1 - age) ** 1.4);
}

// Birds alternate fast wing beats with gliding and bank independently within the flock.
function flock(a: Paper, t: number) {
  const { w, h, portrait, ctx, p } = a;
  const f = (t / 31 + 0.37) % 1;
  const lead = portrait ? -0.32 + f * 1.5 : 0.32 + f * 0.94;
  const base = portrait ? 0.554 : 0.304;
  for (let i = 0; i < 7; i++) {
    const row = Math.ceil(i / 2),
      side = i % 2 ? -1 : 1;
    const lag = t - 0.39 * row;
    const x = w * (lead - row * 0.049 + 0.009 * sin(lag * 0.6 + i)) + side * 7;
    const y = h * (base - 0.019 * sin(lag * 0.43) + 0.014 * cos(1.29 * i + lag * 0.79)) + side * row * 7;
    const visible = clamp((portrait ? x / w + 0.04 : x / w - 0.46) * 9);
    if (visible <= 0 || x > w + 12) continue;
    const span = 5.1 + seed[i + 19] * 4.6;
    const glide = clamp(0.56 + 1.4 * sin(lag * 1.23 + 2 * seed[i + 32]));
    const flap = sin(lag * (6.4 + seed[i] * 1.67) + i * 1.3);
    const lift = 0.18 + glide * (0.18 + 0.54 * flap);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.18 * sin(0.82 * lag + i));
    ctx.scale(span * (1 - Math.abs(lift) * 0.18), span);
    ctx.beginPath();
    ctx.moveTo(-1, -lift);
    ctx.quadraticCurveTo(-0.42, -0.17 - lift * 0.8, 0, -0.09);
    ctx.quadraticCurveTo(0.48, -0.22 - lift * 0.8, 1, -lift * 1.13);
    ctx.quadraticCurveTo(0.37, -0.1 - lift * 0.53, 0.02, 0.13);
    ctx.quadraticCurveTo(-0.4, -0.08 - lift * 0.53, -1, -lift);
    a.fill(p[7], 0.9 * visible);
    ctx.restore();
  }
}

function air(a: Paper, t: number) {
  const { sky, p, ctx, w, h, night, portrait } = a;
  const dense = sky === 'cloud' || sky === 'storm' || sky === 'shower';
  for (let i = 0; i < (dense ? 19 : 9); i++) {
    const z = seed[324 + i],
      span = (45 + 97 * z) * (portrait ? 1 : 1.4);
    const x = ((seed[304 + i] + t * (0.004 + 0.008 * z)) % 1) * (w + 2 * span) - span;
    const y = h * ((portrait ? 0.37 : 0.25) + 0.15 * seed[370 + i] + 0.004 * sin(0.34 * t + i));
    const rise = (4 + 12 * z + 2 * breeze(t * 0.34, i)) * (dense ? 1.82 : 0.75);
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
  if (night < 0.48 && sky !== 'storm' && a.scene !== 'dunes' && a.scene !== 'aurora') {
    flock(a, t);
  }
  if (a.scene === 'river' || sky === 'mist') {
    for (let i = 0; i < 7; i++) {
      const x = (((seed[i + 88] + t * (0.009 + seed[i + 9] * 0.009)) % 1) * 1.56 - 0.28) * w;
      const y = a.sea - h * (0.012 + seed[i + 99] * 0.085) + 4 * sin(0.4 * t + i);
      a.haze(
        x,
        y,
        94 + seed[i + 14] * 132,
        12 + 6 * sin(t * 0.44 + i),
        p[3],
        0.27 + 0.11 * cos(i + 0.43 * t),
      );
    }
  }
}

function glints(a: Paper, t: number) {
  const { x, w, h, sea, p, scene } = a;
  a.ctx.save();
  if (a.water) a.ctx.clip(a.water);
  const light = scene === 'cape' ? Math.min(0.66 * w, x) : x;
  const rough = scene === 'cape' || a.sky === 'storm' ? 1.6 : 1;
  // Interference of two wave trains: the moving crests catch light in short broken strokes.
  for (let i = 0; i < 112; i++) {
    const near = seed[420 + i];
    const phase = t * (1.53 + near * 0.41) * rough;
    const spread = Math.min(37 + 133 * near, w * 0.32);
    const center = i < 70 ? light + (seed[690 + i] - 0.5) * spread : w * (0.2 + seed[690 + i] * 0.55);
    const u = center * 0.037 - phase + near * 52;
    const v = center * 0.079 + phase * 1.37 + near * 91;
    const crest = 0.5 + 0.3 * sin(u) + 0.2 * cos(v);
    const xx = center + 5 * sin(u) + 2 * cos(v);
    const yy = sea + h * (0.015 + 0.122 * near) + rough * (2 * sin(u) + cos(v));
    const span = (0.25 + 0.75 * crest) * (2 + 10 * seed[770 + i]) * (0.72 + near);
    const strength = i < 70 ? 0.94 : 0.46;
    a.line(xx - span, yy + 1.5, 2 * span, 0, p[7], 0.7 + near, (0.17 - 0.12 * crest) * strength);
    a.line(xx - span, yy, 2 * span, 0, p[11], 0.55 + near, strength * crest ** 2);
    if (crest > 0.86 && i < 70) {
      const flare = (crest - 0.86) * 6;
      a.line(xx, yy - 3.2 * flare, 0, 6.4 * flare, p[11], 1, flare);
    }
  }
  a.ctx.restore();
}

function lake(a: Paper, t: number) {
  const { w, h, sea, p, portrait, ctx, night } = a;
  const wind = breeze(t, 1);
  const drift = 0.115 * t;
  const x = w * ((portrait ? 0.477 : 0.596) + (portrait ? 0.103 : 0.079) * sin(drift));
  const y = sea + h * (0.088 + 0.009 * sin(drift * 2)) + 1.18 * sin(t * 1.58) + 0.39 * sin(t * 2.73);
  const roll = 0.039 * sin(t * 1.58 + 0.84) + 0.026 * wind;
  const speed = cos(drift);
  // Widening wake and a fragmented, vertical reflection directly under the sails.
  for (let i = 0; i < 18; i++) {
    const f = i / 18;
    const ripple = 2.4 * sin(i * 1.63 + 2.1 * t) + 1.7 * cos(i * 2.38 - t);
    const width = (1 - f) * (9 + seed[36 + i] * 9);
    a.line(
      x - width + ripple + f * roll * 42,
      y + 6 + f * 26,
      width * 2,
      0,
      i < 3 ? p[10] : p[11],
      1.22,
      (0.54 - 0.37 * f) * (0.76 + 0.24 * sin(i + t * 2)),
    );
    const wake = (f + t * 0.36) % 1;
    a.line(
      x - speed * (17 + wake * 42),
      y + 3 + (i % 2 ? 6 : -4) * wake + ripple * 0.26,
      -8 * speed,
      0,
      p[11],
      0.92,
      Math.abs(speed) * 0.64 * sin(wake * PI),
    );
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(roll);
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
  a.line(-21, 0.25, 41, 0, p[3], 0.9);
  const billow = 3.3 + 1.6 * wind;
  ctx.beginPath();
  ctx.moveTo(-2, -39);
  ctx.quadraticCurveTo(-12 - billow, -20, -20, -3);
  ctx.quadraticCurveTo(-11, -4.8 - wind, -2, -3);
  a.fill(p[11], 0.96);
  ctx.beginPath();
  ctx.moveTo(0, -33);
  ctx.quadraticCurveTo(9 + billow, -17, 16, -3);
  ctx.lineTo(0, -3);
  a.fill(p[3]);
  a.line(-1, 0, 0, -43, p[10], 1.26);
  const flutter = 1.5 * sin(t * 5.8) + wind;
  a.polygon(
    [
      [-1, -43],
      [4, -42 + wind],
      [11, -42 + flutter],
      [5, -39 + wind],
      [-1, -39],
    ],
    '#bd5438',
  );
  if (night > 0) a.haze(8, -4, 12, 12, p[11], 0.78 * night);
  ctx.restore();

  const fx = w * (portrait ? 0.216 : 0.211) + 40,
    fy = h * 0.861;
  const flame = 1 + 0.1 * sin(t * 13) + 0.15 * sin(t * 8.1) + 0.1 * wind;
  a.haze(fx - 16, fy - 4, 45, 21, '#ff9d44', 0.18 * flame);
  a.haze(fx, fy - 3, 22 * flame, 18 * flame, '#ff983d', 0.6);
  for (let i = 0; i < 3; i++) {
    const bx = fx + (i - 1) * 2.1,
      tip = 7 * flame + 3 * sin(t * 5 + i * 2);
    ctx.beginPath();
    ctx.moveTo(bx - 2, fy);
    ctx.quadraticCurveTo(bx - 3, fy - 4, bx + 3 * wind + 1.2 * cos(t * 7 + i), fy - tip);
    ctx.quadraticCurveTo(bx + 3.4, fy - 4, bx + 1.5, fy);
    a.fill(i === 1 ? '#fff7b4' : '#ff9333', 0.93);
  }
  for (let k = 0; k < 12; k++) {
    const f = (seed[k] + t * (0.29 + 0.19 * seed[k + 43])) % 1;
    const dx = f * (5 + 12 * breeze(t - f, k * 0.2) + 4 * sin(t * 2 + k));
    a.dot(fx + dx, fy - 5 - (20 + 17 * seed[k + 9]) * f, 0.56 + seed[k + 4] * 0.57, '#ffd598', 1 - f);
  }
}

function cape(a: Paper, t: number) {
  const { w, h, sea, p, ctx, night } = a;
  const [x, base] = lamp(a),
    y = base - 78;
  const angle = t * 0.89;
  const pulse = (0.5 + 0.5 * cos(angle)) ** 17;
  const reach = Math.sin(angle);
  const strength = Math.abs(reach);
  const fog = a.sky === 'mist' || a.sky === 'storm';
  if (strength > 0.03 && (night > 0 || fog)) {
    // The projected cone shortens as the lantern turns towards the viewer.
    const far = x - reach * w * 0.78;
    const tilt = strength * (10 + 24 * cos(angle));
    const beam = ctx.createLinearGradient(x, y, far, y + tilt);
    beam.addColorStop(0, '#fff1bb');
    beam.addColorStop(1, '#ffe59900');
    a.polygon(
      [
        [x, y - 3],
        [far, y + tilt - 42 * strength],
        [far, y + tilt + 42 * strength],
        [x, y + 3],
      ],
      beam,
      strength * (0.42 * night + (fog ? 0.2 : 0)),
    );
  }
  a.haze(x, y, 16 + 32 * pulse, 11 + 24 * pulse, '#ffcf75', 0.14 + 0.39 * night + 0.42 * pulse);
  a.dot(x, y, 2.5 + 1.6 * pulse, p[11], 0.33 + pulse * 0.67);
  // Foam runs along the foot of the cliff. Spray follows a short ballistic arc.
  for (let i = 0; i < 54; i++) {
    const u = seed[i + 190] * 0.84;
    const px = x - 71 + u * (w - x + 77),
      py = sea + 10 + u * 47;
    const age = (t * 0.29 + 1.1 - u * 0.62 + 0.14 * seed[i + 58]) % 1;
    const crest = sin(PI * age);
    a.oval(px - 4 * crest, py + 8 * age, 2 + 7 * seed[i + 88], 0.56 + crest, p[11], 0.75 * crest);
    if (age < 0.39) {
      const f = age / 0.39;
      a.dot(
        px - (4 + 9 * seed[i + 33]) * f,
        py - 4 * f * (1 - f) * (3 + 14 * seed[i + 180]),
        0.6 + seed[i + 75],
        p[11],
        0.86 * (1 - f),
      );
    }
  }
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
    const bend = (0.27 + 0.35 * breeze(t * 1.42, f * 13) + 0.07 * cos(3 * t + i)) * len;
    ctx.beginPath();
    ctx.moveTo(w * f, root + 2);
    ctx.quadraticCurveTo(w * f, root - len * 0.58, w * f + bend, root - len);
    a.stroke(p[7], 0.94);
    if (i % 3 === 1) a.dot(w * f + bend, root - len, 1.4, p[11], 0.87);
  }
}

function spring(a: Paper, t: number) {
  const { w, h, sea, portrait, night } = a;
  const wind = breeze(t * 0.84);
  const tips = sway(a, t, wind);
  const pink = mix('#ff91b0', a.p[4], night * 0.59);
  const pearl = mix('#fff2ec', a.p[2], night * 0.42);
  for (let i = 0; i < 52; i++) {
    const tip = tips[i % tips.length];
    const age = (seed[83 + i] + t * (0.077 + 0.059 * seed[47 + i])) % 1;
    const f = Math.min(1, age / 0.81);
    const water = sea + h * (0.023 + seed[i + 480] * 0.104);
    const drift = w * (0.16 + seed[210 + i] * 0.47);
    const flutter = 2.5 * t + i * 5;
    const lift = sin(f * PI);
    const u = tip.x + drift * f + lift * (28 * wind + 19 * sin(t * 1.3 + i));
    const x = portrait ? u : w - u;
    const y = tip.y + (water - tip.y) * f + lift * (6 * cos(flutter) - wind * 8);
    const size = 1.5 + seed[166 + i] ** 2 * 3.3;
    const color = i % 3 ? pearl : pink;
    if (f < 1) {
      const tilt = 0.28 + 1.1 * sin(flutter * 0.63);
      const visible = Math.min(1, age * 12);
      a.oval(x, y, size, size * (0.13 + 0.45 * Math.abs(cos(flutter))), color, visible * 0.88, tilt);
      a.oval(
        x - 0.48 * size * cos(tilt),
        y - 0.48 * size * sin(tilt),
        0.52 * size,
        0.24 * size,
        pink,
        visible * 0.64,
        tilt,
      );
    } else if (u > 0.16 * w && u < 0.81 * w) {
      const settled = (age - 0.81) / 0.19;
      rings(a, x, y, settled, 10 + 2 * size, 0.7);
      a.oval(x + settled * 8, y, size, size * 0.32, color, 1 - settled);
    }
  }
}

function river(a: Paper, t: number) {
  const { w, sea, h, ctx, p, night } = a;
  ctx.save();
  const drift = 0.102 * t;
  const stroke = t * 1.91;
  const wind = breeze(t, 2);
  ctx.translate(
    w * ((a.portrait ? 0.46 : 0.56) + 0.104 * sin(drift)) + 0.92 * sin(stroke),
    sea + h * (0.084 + 0.009 * cos(drift * 2)) + sin(1.24 * t) * 0.83,
  );
  ctx.rotate(0.014 * sin(t * 1.24) + 0.009 * sin(stroke + 0.6));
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
  const lx = -25 + 1.53 * sin(t * 2.11) + 0.9 * wind;
  const ly = -16 - (lx + 25) ** 2 / 18;
  a.line(-25, -25, lx + 25, ly + 25, ink, 0.85);
  a.haze(lx, ly, 19 + 4 * wind, 21, '#ffb735', 0.23 + night * 0.74);
  a.oval(lx, ly, 3.5, 4.2, '#ff923d');
  a.line(lx - 2.4, ly - 4, 4.8, 0, ink, 0.95);
  a.dot(lx, ly, 1.77, '#ffe896', 0.73 + wind * 0.2);
  // The paddle pivots at the gunwale. Keep the wake where the blade entered the water.
  const bladeX = 49 + 7 * sin(stroke),
    bladeY = 3.8 + 3.8 * cos(stroke);
  a.line(21, -10, bladeX - 21, bladeY + 10, ink, 1.4);
  a.line(bladeX, bladeY, (21 - bladeX) * 0.22, (-10 - bladeY) * 0.22, ink, 2.7);
  const age = ((stroke + PI * 0.5) % (PI * 2)) / (PI * 2);
  const wake = 42 - age * 27 * cos(drift);
  rings(a, wake, 5, age * 1.18, 24, 0.88);
  rings(a, wake + 2, 5, age * 1.18 - 0.17, 19, 0.65);
  for (let k = 0; k < 15; k++) {
    const shift = 2.4 * sin(k * 1.9 + t * 2) + cos(t * 2.84 + k);
    const len = 39 * seed[k + 16];
    a.line(shift - len, 6 + k * 1.48, len * 2, 0, ink, 1.16, 0.56 - k * 0.034);
    a.line(
      lx + shift - 3,
      8 + k * 1.54,
      3 + seed[k] * 7,
      0,
      '#ffb450',
      1.2,
      (0.21 + 0.67 * night) * (1 - k / 15),
    );
  }
  ctx.restore();
}

// A sharp moving rim fades into taller translucent folds. Reflected
// light follows the same traveling phase as the rays in the sky.
function northernLights(a: Paper, t: number) {
  const { w, h, ctx, night, portrait, sea } = a;
  const intensity = night * (a.sky === 'storm' || a.sky === 'shower' ? 0.34 : 1);
  const steps = 96;
  const lower = new Float32Array(steps + 1);
  const heights = new Float32Array(steps + 1);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [j, color] of ['#b087ff', '#38d5d8', '#80ffbf'].entries()) {
    const phase = t * 0.22 + j * 0.92;
    const light = ctx.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const fold = 7 * f + 0.83 + phase + 0.39 * sin(13 * f - t * 0.37);
      const wave =
        0.056 * sin(fold) +
        0.021 * cos(14 * f + j * 0.81 - t * 0.29) +
        0.011 * sin(26 * f + phase + 0.34 * sin(t * 0.69));
      lower[i] = h * ((portrait ? 0.457 : 0.444) + 0.046 * j - 0.208 * f + wave);
      heights[i] = h * (0.26 + 0.06 * cos(14 * f - phase) + 0.016 * sin(35 * f + t));
      const peak = 0.69 + 0.16 * sin(24 * f - phase) + 0.15 * cos(73 * f + j + t * 0.69);
      const alpha = Math.round(255 * peak * (0.12 + 0.86 * f) * intensity);
      light.addColorStop(f, color + alpha.toString(16).padStart(2, '0'));
    }
    for (let z = 0; z < 20; z++) {
      const u = z / 20;
      ctx.beginPath();
      // Overlap translucent layers at a single luminous edge rather than parallel strokes.
      for (let i = steps; i >= 0; i--) ctx.lineTo((w * i) / steps, lower[i] - u * h * 0.009);
      for (let i = 0; i <= steps; i++) {
        const height = 0.025 + 0.98 * u ** 1.5;
        ctx.lineTo(w * (i / steps + 0.055 * height), lower[i] - heights[i] * height);
      }
      a.fill(light, 0.051 * (1 - u ** 1.2));
    }
    for (let i = 1; i < steps; i++) {
      const length = heights[i] * (0.17 + 0.37 * seed[180 + i]);
      a.line(
        (w * i) / steps,
        lower[i],
        (w * 0.055 * length) / heights[i],
        -length,
        light,
        1.3,
        0.084 * (0.56 + 0.44 * sin(i * 0.67 - 1.22 * t + j)),
      );
    }
    ctx.save();
    if (a.water) ctx.clip(a.water);
    for (let i = 0; i < 26; i++) {
      const f = seed[70 + i] * 0.59 + 0.21;
      const y = sea + h * (0.021 + 0.105 * seed[i + 180]);
      a.oval(w * f + 4 * sin(t + i), y, 4 + 8 * seed[i + 95], 0.89, light, 0.26 + 0.23 * cos(f * 24 - phase));
    }
    ctx.restore();
  }
  ctx.restore();
}

function winter(a: Paper, t: number) {
  const { sea, night } = a;
  if (night > 0.05) northernLights(a, t);
  const x = cabin(a);
  const warmth = 0.5 + 0.5 * breeze(t * 1.41);
  a.haze(x + 9, sea - 17, 26, 24, '#ffbd58', 0.13 + 0.2 * warmth);
  a.haze(x + 10, sea + 4, 29, 5, '#ffc76c', 0.16 + 0.25 * warmth);
  for (let i = 0; i < 13; i++) {
    const f = (seed[i] + t * 0.08) % 1;
    a.haze(
      x + 15 + f * (19 + 12 * breeze(t * 0.82 - f * 2.1) + 5 * sin(10 * f + 0.9 * t)),
      sea - 51 - 44 * f,
      4 + 9 * f,
      6 + 8 * f,
      '#c4dcfb',
      0.27 * (1 - f) * clamp(f * 13),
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
    const step = 3.21 * t + j * 1.9;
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
    a.oval(-2, 0.6, 9.3, 1.1, ink, 0.46);
    a.oval(-0.5, -6.5, 6.5, 2.5, ink);
    a.dot(-1, -9, 3, ink);
    const bob = 0.65 * cos(step - 0.58);
    a.line(-6, -7, -3, -2 * sin(step + 0.3) + 2, ink, 0.9);
    a.line(4, -5, 5, -6 + bob, ink, 2.4);
    a.oval(10.5, -11.5 + bob, 2.5, 1.5, ink);
    for (let i = 0; i < 4; i++) {
      const angle = step + i * PI + (i >= 2 ? PI / 2 : 0),
        sx = i < 2 ? -5 : 4;
      const foot = sx + 2.18 * cos(angle);
      const level = ridge(a, (x + foot) / w, 3) - y;
      const lift = Math.max(0, -sin(angle));
      const knee = 0.5 * (foot + sx) + (i < 2 ? 1 : -1) * (0.35 + lift * 0.92);
      a.line(sx, -6, knee - sx, 3 - 0.9 * lift, ink, 1.25);
      a.line(knee, -3 - 0.9 * lift, foot - knee, level + 3.3 - 0.93 * lift, ink, 0.98);
    }
    ctx.restore();
  }
  // Wind lifts sand off the crest in patches, strongest along the exposed face.
  for (let i = 0; i < 12; i++) {
    const j = 2 + (i % 3);
    const f = (seed[347 + i] + (0.025 + 0.025 * seed[73 + i]) * t) % 1;
    const gust = (0.5 + 0.5 * breeze(t * 0.81, f * 11 + j)) ** 2;
    const y = ridge(a, f, j);
    const slope = ridge(a, f + 0.04, j) - y;
    ctx.save();
    ctx.translate(w * f, y - 2);
    ctx.rotate(Math.atan2(slope, w * 0.04));
    const strength = gust * sin(PI * f);
    a.haze(0, 0, 86, 8 + 10 * gust, p[3], 0.46 * strength);
    a.haze(-16, -3, 60, 3, p[11], 0.44 * strength);
    ctx.restore();
  }
  for (let k = 0; k < 96; k++) {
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
  const fade = clamp(f * 9) * (1 - f);
  const tail = a.ctx.createLinearGradient(xx, yy, xx - dx * v, yy - dy * v);
  tail.addColorStop(0, p[11]);
  tail.addColorStop(1, p[11] + '00');
  a.line(xx, yy, -dx * v, -dy * v, tail, 1.64, fade);
  a.haze(xx, yy, 21, 21, p[11], fade);
  a.dot(xx, yy, 3, p[11], fade);
}
function weather(a: Paper, t: number) {
  const { night, sky, scene, w, h, p, sea } = a;
  if (night > 0.1 || sky === 'stars') {
    for (let k = 0; k < 39; k++) {
      const x = w * seed[k],
        y = h * 0.55 * seed[k + 60];
      const strength = (a.portrait ? y < h * 0.48 : x < w * 0.49) ? 0.23 : 1;
      const pulse = (0.52 + 0.48 * sin(t * (0.71 + seed[k + 301]) + k)) ** 2;
      a.dot(x, y, 0.53 + 0.67 * pulse, p[11], (0.28 + 0.72 * pulse) * strength);
      if (pulse > 0.78 && k % 4 === 0) a.haze(x, y, 6, 6, p[11], (pulse - 0.78) * strength * 1.9);
    }
    const cycle = Math.floor((t + 12) / 19);
    const f = ((t + 12) % 19) / 1.53;
    if (f > 0 && f < 1 && sky !== 'storm')
      meteor(a, w * (0.72 + 0.25 * seed[cycle % 97]), h * (0.07 + 0.15 * seed[99 + (cycle % 97)]), f);
  }
  if (
    (scene === 'lake' || scene === 'spring' || scene === 'river') &&
    !['rain', 'shower', 'snow', 'storm'].includes(sky)
  ) {
    for (let k = 0; k < 25; k++) {
      const x = w * (0.02 + seed[k + 210] * 0.96) + sin(0.52 * t + k) * 9;
      const y = h * (0.78 + 0.115 * seed[k + 230]) + cos(0.44 * t + k) * 8;
      const pulse = (0.63 + 0.37 * night) * (0.5 + 0.49 * sin(k * 1.57 + t * (0.83 + seed[k + 318]))) ** 3;
      if (pulse > 0.07) a.haze(x, y, 8, 8, '#ffdb84', 0.49 * pulse);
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
  if (!snow && scene !== 'dunes') {
    a.ctx.save();
    if (a.water) a.ctx.clip(a.water);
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
    a.ctx.restore();
  }
  if (sky === 'storm' && t % 14 > 12)
    a.haze(0.76 * w, 0.25 * h, h * 0.55, h * 0.55, '#ffffff', 0.27 * sin((((t % 14) - 12) * PI) / 2));
}

const animations = { lake, cape, spring, river, aurora: winter, dunes };

export function animate(a: Paper, t: number, sparks: Spark[], now: number, still = false) {
  const { w, h, p, scene, ctx } = a;
  air(a, t);
  if (scene !== 'dunes') glints(a, t);
  animations[scene](a, t);
  weather(a, t);
  for (const s of sparks) {
    const f = still ? 0.05 : Math.max(0, Math.min(1, (now - s.start) / 1470));
    const x = s.x * w,
      y = s.y * h;
    if (s.star || y < a.sea) {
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
