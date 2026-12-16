const mixer = document.querySelector<HTMLElement>('.mixer')!;
const toggle = mixer.querySelector<HTMLButtonElement>('#mix-play')!;
const statusLine = mixer.querySelector('small')!;
const sliders = Array.from(mixer.querySelectorAll('input'));
const key = 'dusk-journal.mix.v1';
let context: AudioContext | undefined;
let voice: AudioWorkletNode | undefined;

function update() {
  const levels = sliders.map(input => {
    input.nextElementSibling!.textContent = input.value + '%';
    return input.valueAsNumber;
  });
  voice?.port.postMessage(levels.map(v => v / 100));
  statusLine.textContent = levels.some(Boolean) ? '' : '请先调高一种声音的音量';
  toggle.disabled = !levels.some(Boolean) && !context;
  try { localStorage.setItem(key, JSON.stringify(levels)); } catch {}
}

try {
  const saved = JSON.parse(localStorage.getItem(key) || 'null');
  if (Array.isArray(saved) && saved.length === sliders.length && saved.every(Number.isFinite))
    sliders.forEach((input,i) => input.valueAsNumber = saved[i]);
} catch {}
update();
mixer.addEventListener('input', update);

function stop() {
  voice?.disconnect();
  voice = undefined;
  void context?.close();
  context = undefined;
  toggle.textContent = '播放';
  toggle.setAttribute('aria-pressed','false');
  update();
}
window.addEventListener('pagehide', stop);
toggle.addEventListener('click', async () => {
  if (context) return stop();
  toggle.disabled = true;
  try {
    const ctx = context = new AudioContext({sampleRate:24000});
    await Promise.all([ctx.resume(), ctx.audioWorklet.addModule(import.meta.env.BASE_URL + 'nature.js')]);
    if (ctx !== context) return;
    voice = new AudioWorkletNode(ctx, 'nature', {numberOfInputs:0, outputChannelCount:[1]});
    voice.connect(ctx.destination);
    toggle.textContent = '停止';
    toggle.setAttribute('aria-pressed','true');
    update();
  } catch {
    stop();
    statusLine.textContent = '播放失败，请使用支持 Web Audio 的浏览器，并通过 HTTPS 或 localhost 打开。';
  }
});
