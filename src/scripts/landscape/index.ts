import { Paper } from './brush';
import { paint } from './paint';
import { animate, type Spark } from './motion';
import { scenes, skies, times, minuteOf, type Scene, type Choice } from './scenes';

const storageKey = 'dusk-journal.landscape.v1';
const defaults: Choice = { scene: 'lake', hour: 'native', sky: 'clear', paused: false };

function readChoice(): Choice {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
    return {
      scene: Object.hasOwn(scenes, data.scene) ? data.scene : defaults.scene,
      hour: Object.hasOwn(times, data.hour) ? data.hour : defaults.hour,
      sky: Object.hasOwn(skies, data.sky) ? data.sky : defaults.sky,
      paused: data.paused === true,
    };
  } catch {
    return { ...defaults };
  }
}

function start() {
  const layer = document.querySelector<HTMLElement>('.landscape')!;
  const stillCanvas = layer.querySelector<HTMLCanvasElement>('#scenery')!;
  const movingCanvas = layer.querySelector<HTMLCanvasElement>('#movement')!;
  const paper = stillCanvas.getContext('2d');
  const motion = movingCanvas.getContext('2d');
  if (!paper || !motion) return;
  const dialog = document.querySelector<HTMLDialogElement>('#landscape-dialog')!;
  const list = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-scene]'));
  const hour = dialog.querySelector<HTMLSelectElement>('#scene-hour')!;
  const sky = dialog.querySelector<HTMLSelectElement>('#scene-weather')!;
  const motionCheck = dialog.querySelector<HTMLInputElement>('#scene-motion')!;
  const pause = document.querySelector<HTMLButtonElement>('#motion');
  const light = document.querySelector<HTMLButtonElement>('#light');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let choice = readChoice();
  let art: Paper;
  let current = '';
  let sparks: Spark[] = [];
  let reading = !document.querySelector('.camp-hero');
  let tick = 0;
  let timer = 0;
  let last = 0;
  let elapsed = 0;
  const running = () => !choice.paused && !reduced.matches;
  const stopped = () => !running() || document.hidden;

  // Only the transparent foreground is cleared on each animation frame.
  function draw(now: number) {
    if (!art) return;
    if (!stopped() && last) elapsed += Math.min(100, now - last) / 1000;
    last = now;
    if (sparks.length) sparks = sparks.filter((spark) => now - spark.start < 1470);
    art.ctx.clearRect(0, 0, art.w, art.h);
    animate(art, elapsed, sparks, now, !running());
  }
  function frame(now: number) {
    if (stopped()) return;
    const interval = reading && !sparks.length ? 100 : art.portrait ? 50 : 1000 / 25;
    if (now - last >= interval - 1) draw(now);
    tick = requestAnimationFrame(frame);
  }
  function resume() {
    cancelAnimationFrame(tick);
    last = 0;
    if (document.hidden) return;
    draw(performance.now());
    if (!stopped() && art) tick = requestAnimationFrame(frame);
  }

  // Wait for the original drawing before replacing the previous frame. The same
  // images serve as chooser previews, so only the chosen illustration needs loading.
  const drawings = dialog.querySelectorAll<HTMLImageElement>('[data-scene] img');
  drawings.forEach((image) => image.addEventListener('load', () => render()));

  function render() {
    const { scene, sky, hour } = choice;
    const minute = minuteOf(scene, hour);
    const w = layer.clientWidth,
      h = layer.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3000000 / (w * h)));
    const key = [scene, sky, minute, w, h, dpr].join('/');
    if (current === key) return;
    const original = dialog.querySelector<HTMLImageElement>(`[data-scene="${scene}"] img`);
    if (original && (!original.complete || !original.naturalWidth)) {
      original.loading = 'eager';
      return;
    }
    current = key;
    sparks = [];
    for (const canvas of [stillCanvas, movingCanvas]) {
      const scale = canvas === stillCanvas ? dpr : Math.min(dpr, 1.4);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    art = new Paper(motion!, scene, minute, sky, w, h);
    const base = new Paper(paper!, scene, minute, sky, w, h);
    if (original) {
      const scale = Math.max(base.w / original.naturalWidth, base.h / original.naturalHeight);
      const width = original.naturalWidth * scale,
        height = original.naturalHeight * scale;
      base.ctx.drawImage(original, (base.w - width) * 0.56, (base.h - height) * 0.56, width, height);
      // A transparent tint leaves the two original illustrations intact.
      if (hour !== 'native') base.rect(0, 0, base.w, base.h, base.p[1], 0.18 + 0.32 * base.night);
      if (sky !== 'clear' && sky !== 'stars') base.rect(0, 0, base.w, base.h, base.p[4], 0.26);
    } else paint(base);
    layer.dataset.art = scene;
    document.documentElement.dataset.tone = art.night >= 0.32 ? 'night' : 'day';
    layer.classList.toggle('is-camp', !!original);
    document.querySelectorAll('[data-scene-label]').forEach((el) => (el.textContent = scenes[scene].label));
    resume();
    return true;
  }
  function sync() {
    list.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.scene === choice.scene)));
    hour.value = choice.hour;
    sky.value = choice.sky;
    motionCheck.checked = running();
    motionCheck.disabled = reduced.matches;
    if (pause) {
      pause.hidden = reduced.matches;
      pause.title = running() ? '暂停动效' : '开启动效';
      pause.setAttribute('aria-label', pause.title);
      pause.classList.toggle('paused', !running());
    }
    layer.classList.toggle('still', !running());
    if (!running()) sparks = [];
    if (!render()) resume();
  }
  function update(patch: Partial<Choice>) {
    choice = { ...choice, ...patch };
    try {
      localStorage.setItem(storageKey, JSON.stringify(choice));
    } catch {
      /* Session-only in private mode. */
    }
    sync();
  }

  // The full landscapes contain many small brush strokes. Budget only one
  // thumbnail per frame, and keep each rendered thumbnail for future visits.
  const pending = list.filter((button) => button.querySelector('canvas'));
  let previewFrame = 0;
  function paintNext() {
    if (!dialog.open || !pending.length) return;
    const button = pending.shift()!;
    const canvas = button.querySelector('canvas')!;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const name = button.dataset.scene as Scene;
      const thumbnail = new Paper(ctx, name, scenes[name].minute, 'clear', canvas.width, canvas.height);
      paint(thumbnail);
      animate(thumbnail, 1, [], 0);
    }
    if (pending.length) previewFrame = requestAnimationFrame(paintNext);
  }
  function showPicker() {
    dialog.showModal();
    cancelAnimationFrame(previewFrame);
    previewFrame = requestAnimationFrame(paintNext);
  }
  document.querySelectorAll<HTMLButtonElement>('[data-open-landscape]').forEach((button) => {
    button.hidden = false;
    button.addEventListener('click', showPicker);
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  list.forEach((button) =>
    button.addEventListener('click', () => update({ scene: button.dataset.scene as Scene })),
  );
  hour.addEventListener('change', () => update({ hour: hour.value as Choice['hour'] }));
  sky.addEventListener('change', () => update({ sky: sky.value as Choice['sky'] }));
  pause?.addEventListener('click', () => update({ paused: !choice.paused }));
  motionCheck.addEventListener('change', () => update({ paused: !motionCheck.checked }));

  function touch(x: number, y: number, star = false) {
    if (!art) return;
    if (sparks.length >= 14) sparks.shift();
    sparks.push({ x, y, start: performance.now(), star });
    if (stopped()) {
      draw(performance.now());
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        sparks = [];
        draw(performance.now());
      }, 1230);
    }
  }
  if (light) {
    light.hidden = false;
    light.addEventListener('click', () => {
      touch(0.64, 0.23, true);
      touch(0.8, 0.31, true);
      touch(0.89, 0.15, true);
    });
  }
  document.addEventListener('click', (e) => {
    if (
      e.defaultPrevented ||
      !e.detail ||
      !(e.target instanceof Element) ||
      e.target.closest(
        'a,button,input,select,header,footer,dialog,.hero-copy,.scene-tools,.journal-head,.post-card,.inner-page>*,.article-page>*',
      )
    )
      return;
    if (window.getSelection()?.toString()) return;
    touch(e.clientX / layer.clientWidth, e.clientY / layer.clientHeight);
  });

  let resizeFrame = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(render);
  }).observe(layer);
  reduced.addEventListener('change', sync);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      choice = readChoice();
      sync();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !render()) resume();
  });
  window.addEventListener('storage', (e) => {
    if (e.key === storageKey) {
      choice = readChoice();
      sync();
    }
  });
  // Lower the frame rate behind the reading panels. Scrolling never redraws the landscape.
  const hero = document.querySelector('.camp-hero');
  if (hero)
    new IntersectionObserver(([entry]) => {
      reading = !entry.isIntersecting;
    }).observe(hero);
  window.setInterval(() => {
    if (choice.hour === 'local' && !document.hidden) render();
  }, 30000);
  sync();
}

start();
