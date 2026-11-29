// Tiny synthesized sound effects with the Web Audio API — no audio files,
// no network. A short oscillator blip per event: thud, snap, chime, pop.
export function createSound() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function blip(freq, dur, type, vol, slideTo) {
    const ac = ensure(); if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  }
  return {
    thud(hard) { blip(hard ? 70 : 110, 0.16, 'sine', hard ? 0.25 : 0.12, 45); },
    snap() { blip(900, 0.09, 'square', 0.1, 180); },
    pop() { blip(520, 0.08, 'triangle', 0.12, 760); },
    chime() { blip(660, 0.35, 'sine', 0.16, 990); blip(880, 0.4, 'sine', 0.1, 1320); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.15), i * 110)); },
  };
}
