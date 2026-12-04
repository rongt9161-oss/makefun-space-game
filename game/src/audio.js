// Sound. One job: small WebAudio blips for scan, discovery and damage — no audio files.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch { return null; }
    return ctx;
  }
  function tone(freq, dur, type, gain) {
    const ac = ensure();
    if (!ac || muted || ac.state === 'suspended') return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch { /* audio is decoration: never break the game */ }
  }
  return {
    unlock() { const ac = ensure(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); },
    toggleMute() { muted = !muted; return muted; },
    scanTick() { tone(880, 0.08, 'sine', 0.05); },
    discovered() { tone(523, 0.16, 'sine', 0.09); setTimeout(() => tone(784, 0.22, 'sine', 0.09), 90); },
    hit() { tone(140, 0.25, 'sawtooth', 0.12); },
    rift() { tone(220, 0.4, 'triangle', 0.08); setTimeout(() => tone(440, 0.4, 'triangle', 0.07), 120); },
    refuel() { tone(660, 0.1, 'sine', 0.05); },
  };
}
