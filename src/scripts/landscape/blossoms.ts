import { Paper, random } from './brush';
import { mix } from './scenes';

const { sin, cos, PI } = Math;

export function blossomCluster(a: Paper, x: number, y: number, radius: number) {
  const { p, night, roll: r } = a;
  const rose = mix('#dc678d', p[6], 0.09 + 0.69 * night);
  const blush = mix('#ffc5ce', p[4], 0.08 + 0.71 * night);
  const pearl = mix('#fff3db', p[3], 0.09 + 0.67 * night);
  for (let i = 0; i < 30; i++) {
    const angle = r() * PI * 2,
      d = radius * Math.sqrt(r());
    const sx = x + d * cos(angle),
      sy = y + d * 0.67 * sin(angle);
    const size = 1.6 + r() * 3.4;
    const tone = sy < y ? mix(blush, pearl, r()) : mix(rose, blush, r());
    a.dot(sx, sy, size, tone);
    if (i % 3 === 1) {
      for (let j = 0; j < 5; j++)
        a.dot(sx + size * cos(j * 1.257), sy + size * sin(j * 1.257), size * 0.63, tone);
      a.dot(sx, sy, size * 0.34, rose);
    }
  }
}

// Cache only the flower clusters. The connected branches bend from their joints each frame.
function grow(a: Paper) {
  const atlas = document.createElement('canvas');
  const unit = a.ctx.canvas.width < 320 ? 60 : 120;
  atlas.width = atlas.height = unit * 4;
  const ctx = atlas.getContext('2d')!;
  const brush = new Paper(ctx, a.scene, a.minute, a.sky, 540, 540);
  ctx.setTransform(unit / 64, 0, 0, unit / 64, 0, 0);
  for (let i = 0; i < 16; i++) blossomCluster(brush, 32 + (i % 4) * 64, 32 + Math.floor(i / 4) * 64, 23);

  const r = random(423);
  const limbs: {
    parent: number;
    angle: number;
    len: number;
    width: number;
    depth: number;
    x: number;
    y: number;
    bend: number;
    tile: number;
    size: number;
  }[] = [];
  function branch(parent: number, angle: number, len: number, width: number, depth: number) {
    const id = limbs.length;
    limbs.push({
      parent,
      angle,
      len,
      width,
      depth,
      x: 0,
      y: 0,
      bend: 0,
      tile: Math.floor(16 * r()),
      size: 40 + 31 * r(),
    });
    if (depth > 0) {
      branch(id, angle + 0.11 + r() * 0.52, len * 0.74, width * 0.59, depth - 1);
      branch(id, angle - 0.14 - r() * 0.8, len * 0.65, width * 0.61, depth - 1);
    }
  }
  branch(-1, -0.48, 77, 10, 5);
  branch(-2, -1.04, 68, 9, 4);
  const tips = limbs.filter((b) => b.depth === 0 && cos(b.angle) > 0);
  return { atlas, unit, limbs, tips, bark: mix(a.p[7], a.p[10], 0.55) };
}

const trees = new WeakMap<Paper, ReturnType<typeof grow>>();
export function sway(a: Paper, t: number, wind: number) {
  let tree = trees.get(a);
  if (!tree) {
    tree = grow(a);
    trees.set(a, tree);
  }
  const { ctx, w, sea, portrait } = a;
  const { atlas, unit, limbs, bark } = tree;
  ctx.save();
  if (!portrait) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  for (const b of limbs) {
    const parent = limbs[b.parent];
    const x = parent?.x ?? (b.parent === -1 ? -21 : -26);
    const y = parent?.y ?? sea - (b.parent === -1 ? 56 : 12);
    const flexibility = 0.16 / (b.depth + 1) ** 2;
    b.bend = (parent?.bend ?? 0) + flexibility * (wind + 0.42 * sin(t * 2.15 - x * 0.043 + b.angle));
    const angle = b.angle + b.bend;
    const dx = sin(angle) * b.width,
      dy = cos(angle) * b.width;
    b.x = x + cos(angle) * b.len;
    b.y = y + sin(angle) * b.len;
    a.polygon(
      [
        [x - dx, y + dy],
        [x + dx, y - dy],
        [b.x + dx * 0.67, b.y - dy * 0.67],
        [b.x - dx * 0.67, b.y + dy * 0.67],
      ],
      bark,
    );
    if (b.depth <= 2)
      ctx.drawImage(
        atlas,
        (b.tile % 4) * unit,
        Math.floor(b.tile / 4) * unit,
        unit,
        unit,
        b.x - b.size / 2,
        b.y - b.size / 2,
        b.size,
        b.size,
      );
  }
  ctx.restore();
  return tree.tips;
}
