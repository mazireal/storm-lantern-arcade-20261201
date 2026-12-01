// Synthesized sound: short WebAudio blips, no audio files. Starts on first user gesture.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) context = new AudioCtor();
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(frequency, seconds, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + seconds);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    shoot() { tone(880, 0.07, 'square', 0.05, 440); },
    hit() { tone(220, 0.08, 'sawtooth', 0.06, 110); },
    kill(combo) { tone(520 + combo * 60, 0.12, 'triangle', 0.09, 980); },
    hurt() { tone(160, 0.3, 'sawtooth', 0.14, 60); },
    graze() { tone(1240, 0.05, 'sine', 0.04, 1560); },
    pickup() { tone(660, 0.1, 'sine', 0.08, 990); },
    waveClear() { tone(523, 0.14, 'triangle', 0.1); setTimeout(() => tone(784, 0.18, 'triangle', 0.1), 90); },
    gameOver() { tone(392, 0.4, 'triangle', 0.12, 130); },
    bossWarn() { tone(98, 0.5, 'sawtooth', 0.12, 73); },
  };
}
