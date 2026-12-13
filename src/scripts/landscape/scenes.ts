// Keep the clock's twelve pigments in order: sky, mountains, water, foreground, light.
export const scenes = {
  lake: { label: '松林湖畔', minute: 1068 },
  cape: { label: '风岬灯塔', minute: 700 },
  spring: { label: '樱吹雪山', minute: 431 },
  river: { label: '漓江烟雨', minute: 520 },
  aurora: { label: '极光雪谷', minute: 1350 },
  dunes: { label: '流金沙海', minute: 1040 },
  camp: { label: '溪畔营地', minute: 1068 },
  forest: { label: '林间营地', minute: 700 },
};
export type Scene = keyof typeof scenes;
export const times = {
  native: '主题时刻',
  local: '跟随本地时间',
  dawn: '清晨',
  noon: '晴昼',
  dusk: '落日',
  blue: '蓝调',
  night: '星夜',
};
export const skies = {
  clear: '晴空',
  cloud: '多云',
  rain: '细雨',
  shower: '大雨',
  snow: '落雪',
  mist: '薄雾',
  storm: '雷雨',
  stars: '繁星',
};
export type Sky = keyof typeof skies;
export type Hour = keyof typeof times;
export interface Choice {
  scene: Scene;
  hour: Hour;
  sky: Sky;
  paused: boolean;
}

export function minuteOf(scene: Scene, hour: Hour) {
  if (hour === 'native') return scenes[scene].minute;
  if (hour === 'local') {
    const date = new Date();
    return date.getHours() * 60 + date.getMinutes();
  }
  return { dawn: 399, noon: 740, dusk: 1068, blue: 1146, night: 1320 }[hour];
}

const swatches = (hex: string) => hex.split(' ').map((c) => parseInt(c, 16));
const daylight: [number, number[]][] = [
  [0, swatches('111f3b 24355e 475a85 9783a7 525581 363d68 242f53 162641 51688b 1b3252 0c192c fcf3d0')],
  [290, swatches('212747 695681 c794aa ffb895 916884 6d5171 493e60 242c4b c395a7 38415d 111c32 fff5d5')],
  [360, swatches('978fa5 fac3b8 ffc89e ffeca5 c47c7d a06e79 675973 3c4358 f9b594 836d83 1c2e40 ffffdb')],
  [425, swatches('86b6c1 ffddbb ffe3b1 fff3d7 c39a7a a88170 6b7370 3b5959 e6c6a1 638483 162f33 fffde7')],
  [570, swatches('75bcdc b8deeb fdf2ca ffe7ba 9fbbad 739a94 447977 284f50 a6d5d3 458c95 142f36 fffff4')],
  [820, swatches('68b2d9 b2ddf2 e3f4ef ffeccc 98b2b4 769798 497c80 2b555c 9cd0db 428599 12313c fffbe0')],
  [965, swatches('97bfcb f2c6ae ffe0a9 fff1ca c79580 b87c69 786573 454459 ffc18c 8d6875 1c2d3c ffffcb')],
  [1068, swatches('c89a9c fbb18e ff995d ffd780 e77c58 bd5652 864053 493046 fca16a 925364 191f32 fff5bd')],
  [1092, swatches('a48198 e59b98 fd8867 ffbd72 d46252 a84250 633757 362c49 ed8a66 734565 131d31 fff5bd')],
  [1130, swatches('454e80 7977a6 e79495 ffc290 a66886 774e72 47395f 242a4a eb9284 564d7a 16182e fff4c8')],
  [1200, swatches('152646 384779 746ba3 eb9384 715885 463f70 30315a 19284a 7c79a7 344a73 0e182c fff5c7')],
  [1320, swatches('112240 253d69 4e5e91 a088a7 515782 393f67 222e51 172742 5a7295 273a61 0c182b faf2d7')],
  [1440, swatches('111f3b 24355e 475a85 9783a7 525581 363d68 242f53 162641 51688b 1b3252 0c192c fcf3d0')],
];
const pigments: Partial<Record<Scene, number[][]>> = {
  cape: [
    swatches('73badd a6e1ee dcf1ed fff4ca 89baba 65949d 3b777e 254656 65d0cc 25759a 10273c fffacd'),
    swatches('0c1839 183965 34638f 92bacb 406385 315378 1c405b 132641 346a85 163e5e 0b172c fff5da'),
  ],
  spring: [
    swatches('a3b9ed ffd5d5 ffd0ae fff2ce 9a8cba 7777a6 655889 48325b e5b4c8 776a9c 291e39 fff5cc'),
    swatches('171937 353466 71528f d08fa6 686086 574371 393159 262040 735886 36385f 120f27 fff1ce'),
  ],
  river: [
    swatches('9acac7 cae1d8 eee7ce fff1cb a2bbb0 6e9991 497774 204e50 adcebc 396e71 102e35 fffad6'),
    swatches('0e2130 1b414e 456976 9fb3ac 597879 375c66 1f424f 13323e 5a8888 1e404f 091b24 fff5cb'),
  ],
  aurora: [
    swatches('78b6da bddfeb e4edf4 fff0e1 84a2be 577c9f 325978 1a3952 a6c9d8 496b94 12233c fffbe2'),
    swatches('071331 132d58 135070 59a6a4 426494 284778 1c365e 0e203d 286081 192f5c 08162e defff9'),
  ],
  dunes: [
    swatches('abacdb ffca94 ff9b52 ffd98d e89e62 c8704e a24b44 673545 ec8752 763149 2c1d38 fff7bb'),
    swatches('111531 302953 604777 d77b78 784a6b 51395e 332951 231d40 67456b 462449 110e28 ffefd0'),
  ],
};

export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function blend(a: number, b: number, t: number) {
  return [16, 8, 0].reduce(
    (out, shift) => out | (Math.round(lerp((a >> shift) & 255, (b >> shift) & 255, t)) << shift),
    0,
  );
}
export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
export const mix = (a: string, b: string, t: number) =>
  hex(blend(parseInt(a.slice(1), 16), parseInt(b.slice(1), 16), clamp(t)));

export function colors(scene: Scene, minute: number, sky: Sky) {
  const i = daylight.findIndex(([m]) => m > minute);
  const [from, start] = daylight[i - 1],
    [to, end] = daylight[i];
  const tint = pigments[scene];
  const shade = clamp(Math.max(399 - minute, minute - 1064) / 123);
  const dusk = 1 - Math.abs(shade * 2 - 1);
  const night = clamp(Math.max(372 - minute, minute - 1092) / 88);
  const grey = sky === 'storm' || sky === 'shower' ? 0.42 : sky === 'clear' || sky === 'stars' ? 0 : 0.23;
  const p = start.map((base, k) => {
    let c = blend(base, end[k], (minute - from) / (to - from));
    if (tint && k < 11) {
      const pigment = blend(tint[0][k], tint[1][k], shade);
      c = blend(c, pigment, k < 4 ? 0.75 - 0.34 * dusk : 0.78 - 0.19 * dusk);
    }
    return hex(blend(c, night > 0.36 ? 0x323952 : 0x97abb9, grey));
  });
  return { p, night };
}
