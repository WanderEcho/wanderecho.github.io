import { Paper } from './brush';
import { paint } from './paint';
import { animate, type Spark } from './motion';
import { scenes, skies, times, minuteOf, type Scene, type Choice } from './scenes';

const storageKey = 'dusk-journal.landscape.v1';
const defaults: Choice = { scene: 'lake', hour: 'native', sky: 'clear' };
const motionKey = 'dusk-journal.motion';

function readChoice(): Choice {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
    return {
      scene: Object.hasOwn(scenes, data.scene) ? data.scene : defaults.scene,
      hour: Object.hasOwn(times, data.hour) ? data.hour : defaults.hour,
      sky: Object.hasOwn(skies, data.sky) ? data.sky : defaults.sky,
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
  // Scene and weather persist. Playback is a tab-local choice, independent of legacy paused flags.
  function readPlayback() {
    try {
      const value = sessionStorage.getItem(motionKey);
      if (value === 'off') return false;
      if (value === 'on') return true;
    } catch { /* Storage is optional. */ }
    return !reduced.matches;
  }
  let playing = readPlayback();
  function setPlayback(value: boolean) {
    playing = value;
    try {
      if (value === !reduced.matches) sessionStorage.removeItem(motionKey);
      else sessionStorage.setItem(motionKey, value ? 'on' : 'off');
    } catch { /* Keep the in-memory toggle. */ }
    sync();
  }
  let choice = readChoice();
  let art: Paper;
  let current = '';
  let sparks: Spark[] = [];
  let reading = !document.querySelector('.camp-hero');
  let tick = 0;
  let timer = 0;
  let last = 0;
  let elapsed = 0;
  let nextFrame = 0;
  const stopped = () => !playing || document.hidden;

  // Only the transparent foreground is cleared on each animation frame.
  function draw(now: number) {
    if (!art) return;
    if (!stopped() && last) elapsed += Math.min(150, Math.max(0, now - last)) / 1000;
    last = now;
    if (sparks.length) sparks = sparks.filter((spark) => now - spark.start < 1470);
    art.ctx.clearRect(0, 0, art.w, art.h);
    animate(art, elapsed, sparks, now, !playing);
  }
  function frame(now: number) {
    if (stopped()) return;
    // Carry fractional frame time across refreshes, including on 90 and 120 Hz screens.
    if (now >= nextFrame - 1) {
      const interval = reading && !sparks.length ? 100 : 1000 / 30;
      draw(now);
      nextFrame = now - nextFrame >= interval ? now + interval : nextFrame + interval;
    }
    tick = requestAnimationFrame(frame);
  }
  function resume() {
    cancelAnimationFrame(tick);
    last = 0;
    if (document.hidden) return;
    draw(performance.now());
    nextFrame = last + 1000 / 30;
    if (!stopped() && art) tick = requestAnimationFrame(frame);
  }

  function render() {
    const { scene, sky, hour } = choice;
    const minute = minuteOf(scene, hour);
    const w = layer.clientWidth,
      h = layer.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3000000 / (w * h)));
    const key = [scene, sky, minute, w, h, dpr].join('/');
    if (current === key) return;
    current = key;
    sparks = [];
    for (const canvas of [stillCanvas, movingCanvas]) {
      const scale = canvas === stillCanvas ? dpr : Math.min(dpr, 1.4);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    art = new Paper(motion!, scene, minute, sky, w, h);
    const base = new Paper(paper!, scene, minute, sky, w, h);
    paint(base);
    art.water = base.water;
    layer.dataset.art = scene;
    document.documentElement.dataset.tone = art.night >= 0.32 ? 'night' : 'day';
    document.querySelectorAll('[data-scene-label]').forEach((el) => (el.textContent = scenes[scene].label));
    resume();
    return true;
  }
  function sync() {
    list.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.scene === choice.scene)));
    hour.value = choice.hour;
    sky.value = choice.sky;
    motionCheck.checked = playing;
    if (pause) {
      pause.hidden = false;
      pause.title = playing ? '暂停动效' : '开启动效';
      pause.setAttribute('aria-label', pause.title);
      pause.classList.toggle('paused', !playing);
    }
    layer.classList.toggle('still', !playing);
    if (!playing) sparks = [];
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
  pause?.addEventListener('click', () => setPlayback(!playing));
  motionCheck.addEventListener('change', () => setPlayback(motionCheck.checked));

  function touch(x: number, y: number, star = false) {
    if (!art) return;
    if (sparks.length >= 14) sparks.shift();
    sparks.push({ x, y, start: performance.now(), star });
    nextFrame = 0;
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
  reduced.addEventListener('change', () => setPlayback(!reduced.matches));
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      choice = readChoice();
      playing = readPlayback();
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
  if (hero) {
    // The #notes anchor leaves a sliver of the hero underneath the fixed navigation.
    const threshold = .25;
    new IntersectionObserver(([entry]) => {
      reading = entry.intersectionRatio < threshold;
    }, { threshold }).observe(hero);
  }
  window.setInterval(() => {
    if (choice.hour === 'local' && !document.hidden) render();
  }, 30000);
  sync();
}

start();

// Only paint missing covers near the viewport. Reuse each landscape across cards.
const covers = new Map<Scene, HTMLCanvasElement>();
const coverObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const canvas = entry.target as HTMLCanvasElement;
    coverObserver.unobserve(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    const scene = canvas.dataset.cover as Scene;
    const cached = covers.get(scene);
    if (cached) ctx.drawImage(cached, 0, 0);
    else {
      const paper = new Paper(ctx, scene, scenes[scene].minute, 'clear', canvas.width, canvas.height);
      paint(paper);
      animate(paper, 1, [], 0);
      covers.set(scene, canvas);
    }
  }
}, { rootMargin: '240px' });
document.querySelectorAll('canvas[data-cover]').forEach(canvas => coverObserver.observe(canvas));
