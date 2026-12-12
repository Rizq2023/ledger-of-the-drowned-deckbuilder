// Tiny WebAudio synth: ink scratches, paper snaps, coin clinks. No files.
let ctx = null;
function ac() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); return ctx; }
function tone(freq, dur, type = "sine", gain = 0.08, slide = 0) {
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), a.currentTime + dur);
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}
export const sfx = {
  card:  () => tone(880, 0.09, "triangle", 0.06, -300),
  hit:   () => tone(160, 0.16, "sawtooth", 0.09, -90),
  block: () => tone(320, 0.12, "square", 0.05, 120),
  coin:  () => { tone(1320, 0.08, "sine", 0.06); setTimeout(() => tone(1760, 0.12, "sine", 0.06), 60); },
  hurt:  () => tone(110, 0.25, "sawtooth", 0.1, -50),
  debt:  () => tone(220, 0.3, "triangle", 0.08, -140),
  win:   () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, "triangle", 0.07), i * 110)),
};
