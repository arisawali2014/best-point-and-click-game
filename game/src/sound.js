// Lightweight offline WebAudio synthesizer for cozy sound effects.

export function createSound() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function unlock() {
    ensureContext();
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    if (!muted) ensureContext();
    return muted;
  }

  function tone(freq, duration, type = 'sine', gainPeak = 0.12, delay = 0, endFreq = null) {
    const c = ensureContext();
    if (!c) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio failures when blocked by browser policy.
    }
  }

  function noiseBurst(duration, filterFreq, q, gainPeak, delay = 0, type = 'bandpass') {
    const c = ensureContext();
    if (!c) return;
    try {
      const sampleCount = Math.max(1, Math.floor(c.sampleRate * duration));
      const buffer = c.createBuffer(1, sampleCount, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = c.createBufferSource();
      src.buffer = buffer;

      const filter = c.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = filterFreq;
      filter.Q.value = q;

      const gain = c.createGain();
      const now = c.currentTime + delay;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors.
    }
  }

  const effects = {
    click() {
      tone(340, 0.06, 'triangle', 0.07, 0, 220);
    },
    pickup() {
      tone(523.25, 0.14, 'triangle', 0.09, 0);
      tone(659.25, 0.14, 'triangle', 0.09, 0.07);
      tone(783.99, 0.22, 'sine', 0.1, 0.14);
    },
    combine() {
      tone(440, 0.25, 'triangle', 0.08, 0);
      tone(554.37, 0.25, 'triangle', 0.08, 0.05);
      tone(659.25, 0.3, 'sine', 0.09, 0.1);
    },
    iceCrack() {
      noiseBurst(0.18, 2200, 1.4, 0.16, 0, 'highpass');
      tone(190, 0.09, 'sawtooth', 0.08, 0, 70);
      noiseBurst(0.14, 3400, 2.0, 0.12, 0.09, 'bandpass');
    },
    pour() {
      noiseBurst(0.45, 950, 2.2, 0.09, 0, 'bandpass');
      tone(320, 0.09, 'sine', 0.05, 0.06, 460);
      tone(390, 0.09, 'sine', 0.05, 0.18, 520);
      tone(450, 0.1, 'sine', 0.05, 0.3, 600);
    },
    whistle() {
      tone(880, 0.45, 'sine', 0.07, 0, 1320);
      noiseBurst(0.42, 2600, 1.8, 0.05, 0.05, 'highpass');
    },
    purr() {
      const c = ensureContext();
      if (!c) return;
      try {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const lfo = c.createOscillator();
        const lfoGain = c.createGain();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(92, now);
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(24, now);
        lfoGain.gain.setValueAtTime(16, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.07, now + 0.06);
        gain.gain.linearRampToValueAtTime(0.05, now + 0.28);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.46);
        lfo.stop(now + 0.46);
      } catch {
        // Ignore audio errors.
      }
    },
    unlockDoor() {
      tone(293.66, 0.12, 'triangle', 0.08, 0);
      tone(440, 0.14, 'triangle', 0.08, 0.08);
      tone(587.33, 0.28, 'sine', 0.1, 0.16);
    },
    success() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => tone(n, idx === 3 ? 0.45 : 0.18, 'triangle', 0.1, idx * 0.1));
    },
    nope() {
      tone(210, 0.09, 'triangle', 0.07, 0, 175);
      tone(175, 0.11, 'triangle', 0.06, 0.08, 145);
    },
  };

  function play(name) {
    if (muted || !name) return;
    const fn = effects[name];
    if (fn) fn();
  }

  return { unlock, isMuted, toggleMute, play };
}
