import { clamp, colors, type Scene, type Sky } from './scenes';

export type Ink = string | CanvasGradient | CanvasPattern;
export type Point = [number, number];

// Seeded noise keeps the shoreline, the paper fibres and the trees still between frames.
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export class Paper {
  readonly w: number;
  readonly h: number;
  readonly portrait: boolean;
  readonly sea: number;
  readonly p: string[];
  readonly night: number;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly roll = random(23005);
  water?: Path2D;

  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly scene: Scene,
    readonly minute: number,
    readonly sky: Sky,
    width: number,
    height: number,
  ) {
    // All coordinates use the same unit on both axes. A round sun stays round on rotation.
    const unit = Math.min(width, height) / 540;
    this.w = width / unit;
    this.h = height / unit;
    ctx.setTransform(ctx.canvas.width / this.w, 0, 0, ctx.canvas.height / this.h, 0, 0);
    this.portrait = width <= height;
    this.sea = this.h * (this.portrait ? 0.748 : 0.728);
    const { p, night } = colors(scene, minute, sky);
    this.p = p;
    this.night = night;
    const day = minute >= 372 && minute <= 1092;
    const t = ((minute - 372 + 1440) % 720) / 720;
    const arc = Math.sin(Math.PI * t);
    const sunHeight = this.portrait ? (scene === 'dunes' ? 0.563 : scene === 'lake' ? 0.588 : 0.609) : 0.47;
    const horizon = scene === 'spring' ? (this.portrait ? 0.735 : 0.625) : this.portrait ? 0.656 : 0.741;
    this.x = this.w * horizon + 33 * (t - 0.7);
    this.y =
      this.h *
      (day ? sunHeight - arc * (this.portrait ? 0.016 : 0.235) : sunHeight - (this.portrait ? 0.008 : 0.07));
    this.radius = day ? (this.portrait ? 46 : 54) - arc * 17 : 23;
  }

  fill(ink: Ink, opacity = 1) {
    this.ctx.fillStyle = ink;
    this.ctx.globalAlpha = opacity;
    this.ctx.fill();
    this.ctx.globalAlpha = 1;
  }
  rect(x: number, y: number, w: number, h: number, ink: Ink, opacity = 1) {
    this.ctx.globalAlpha = opacity;
    this.ctx.fillStyle = ink;
    this.ctx.fillRect(x, y, w, h);
    this.ctx.globalAlpha = 1;
  }
  oval(x: number, y: number, rx: number, ry: number, ink: Ink, opacity = 1, angle = 0) {
    this.ctx.beginPath();
    this.ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    this.fill(ink, opacity);
  }
  dot(x: number, y: number, r: number, ink: Ink, opacity = 1) {
    this.oval(x, y, r, r, ink, opacity);
  }
  haze(x: number, y: number, rx: number, ry: number, color: string, opacity: number) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color + '00');
    this.rect(-1, -1, 2, 2, grad, opacity);
    ctx.restore();
  }
  gradient(y1: number, y2: number, stops: [number, string][]) {
    const grad = this.ctx.createLinearGradient(0, y1, 0, y2);
    for (const [k, col] of stops) grad.addColorStop(k, col);
    return grad;
  }
  polygon(pts: Point[], ink: Ink, opacity = 1) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; ++i) ctx.lineTo(...pts[i]);
    ctx.closePath();
    this.fill(ink, opacity);
  }
  // Reuse the painted shoreline as a mask for the transparent animation canvas.
  markShore(points: Point[]) {
    const path = new Path2D();
    path.moveTo(0, this.sea);
    for (const [x, y] of points.slice(1, -1)) {
      const f = x / this.w;
      let edge = y - 2;
      if (this.scene === 'lake' && f < .55) {
        const slope = clamp((f - .21 - 46 / this.w) / (.34 - 46 / this.w));
        edge = Math.min(edge, this.h * (.856 + .106 * slope));
      }
      path.lineTo(x, Math.max(this.sea, edge));
    }
    path.lineTo(this.w, this.sea);
    path.closePath();
    this.water = path;
  }
  stroke(col: Ink, width: number, opacity = 1) {
    const { ctx } = this;
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.globalAlpha = opacity;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  line(x: number, y: number, dx: number, dy: number, col: Ink, width: number, opacity = 1) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    this.stroke(col, width, opacity);
  }
  // Mirror distant silhouettes into a compressed vertical band of water.
  reflect(points: Point[], pigment: string, scale = 0.46, opacity = 0.37) {
    const { ctx, sea } = this;
    ctx.save();
    ctx.translate(0, sea);
    ctx.scale(1, -scale);
    ctx.translate(0, -sea);
    this.polygon(points, pigment, opacity);
    ctx.restore();
  }
  fir(x: number, base: number, size: number, color: string, snow?: string) {
    const { ctx, roll } = this;
    const tilt = (roll() - 0.5) * 0.046;
    const layers = size > 20 ? 13 : 7;
    ctx.beginPath();
    for (let i = 1; i <= layers; i++) {
      const k = i / layers;
      const a = size * (0.02 + 0.141 * k) * (0.61 + roll() * 0.53);
      const b = base - size + (k * 0.96 + 0.04) * size;
      const mid = x + tilt * (base - b);
      const tip = b - size * (0.117 + 0.106 * k);
      ctx.moveTo(mid, tip);
      for (const side of [-1, 1]) {
        ctx.lineTo(mid + side * a * 0.62, b - a * 0.5);
        ctx.lineTo(mid + side * a * 0.46, b - a * 0.55);
        ctx.lineTo(mid + side * a, b + a * roll() * 0.29);
        ctx.lineTo(mid + side * a * 0.56, b - a * 0.17);
        ctx.lineTo(mid + side * a * 0.72, b + a * 0.2);
        ctx.lineTo(mid, b - a * 0.06);
        ctx.closePath();
        ctx.moveTo(mid, tip);
      }
    }
    this.fill(color);
    this.line(x, base + 1, size * tilt, -size, color, size * 0.026);
    if (snow)
      for (let j = 1; j <= 8; j++) {
        const k = j / 8,
          z = size * 0.14 * k,
          y = base - size * (1 - k * 0.97);
        this.polygon(
          [
            [x, y - size * 0.17],
            [x - z, y],
            [x + z * 0.29, y - size * 0.07],
          ],
          snow,
          0.81,
        );
      }
  }
}
