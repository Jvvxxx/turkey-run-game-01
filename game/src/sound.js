// All sound is synthesized with WebAudio oscillators: no audio files, no
// network, nothing to load. Each cue is one short function; the game calls
// them, it never touches the AudioContext itself.

export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx && typeof window !== 'undefined' && window.AudioContext) {
      try {
        ctx = new window.AudioContext();
      } catch (error) {
        // Headless or locked-down browsers have no audio: the game plays
        // on silently instead of throwing inside the game loop.
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function beep(freqFrom, freqTo, seconds, type, volume) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + seconds);
    gain.gain.setValueAtTime(volume || 0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      beep(300, 620, 0.14, 'square', 0.05);
    },
    corn() {
      beep(880, 1320, 0.09, 'sine', 0.07);
    },
    pumpkin() {
      beep(520, 780, 0.16, 'triangle', 0.08);
      setTimeout(() => beep(780, 1040, 0.12, 'triangle', 0.06), 90);
    },
    stumble() {
      beep(220, 90, 0.25, 'sawtooth', 0.08);
    },
    spotted() {
      beep(180, 180, 0.12, 'sawtooth', 0.07);
      setTimeout(() => beep(180, 180, 0.12, 'sawtooth', 0.07), 150);
    },
    caught() {
      beep(392, 392, 0.18, 'square', 0.07);
      setTimeout(() => beep(311, 311, 0.18, 'square', 0.07), 180);
      setTimeout(() => beep(233, 150, 0.4, 'square', 0.07), 360);
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((note, i) => {
        setTimeout(() => beep(note, note, 0.22, 'triangle', 0.08), i * 140);
      });
    },
  };
}
