// Tiny WebAudio lantern chimes; created lazily on first user gesture,
// fully guarded so headless renders stay silent and error-free.
let ctx = null;

export function chime(freq = 660, dur = 0.12, type = 'sine', gain = 0.05) {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch { /* audio is decoration only */ }
}

export const sounds = {
  select: () => chime(880, 0.07),
  play: () => { chime(523, 0.12); setTimeout(() => chime(784, 0.14), 70); },
  strike: () => chime(196, 0.16, 'triangle', 0.07),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => chime(f, 0.22), i * 110)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => chime(f, 0.24, 'triangle'), i * 130)),
};
