(function (root) {
  "use strict";

  let ctx = null;
  let muted = false;
  let synthVolume = 1;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type = "sine", vol = 0.08, delay = 0, endFreq = null) {
    if (synthVolume <= 0) return;
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol * synthVolume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol = 0.06, delay = 0, lowpass = 1200) {
    if (synthVolume <= 0) return;
    const ac = ensureCtx();
    if (!ac) return;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    const t0 = ac.currentTime + delay;
    gain.gain.setValueAtTime(Math.max(0.0001, vol * synthVolume), t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t0);
  }

  const SoundFX = {
    unlockSynth() { ensureCtx(); },
    isMuted() { return muted; },
    setSynthVolume(v) { synthVolume = Math.max(0, Math.min(1, Number(v) || 0)); },
    setMuted(v) { muted = Boolean(v); },
    toggleMute() { muted = !muted; return muted; },

    leverPull() {
      tone(190, 0.12, "triangle", 0.09, 0, 95);
      tone(320, 0.06, "square", 0.04, 0.08, 420);
    },
    reelTick() {
      tone(660 + Math.random() * 140, 0.035, "triangle", 0.04, 0);
    },
    reelLock(idx) {
      const notes = [523.25, 659.25, 783.99];
      tone(notes[idx % 3], 0.14, "triangle", 0.08, 0, notes[idx % 3] * 1.04);
    },
    spinComplete() {
      tone(523.25, 0.12, "triangle", 0.06, 0);
      tone(659.25, 0.12, "triangle", 0.06, 0.07);
      tone(783.99, 0.18, "triangle", 0.07, 0.14);
    },
    slotEmpty() {
      tone(220,.14,"triangle",.05,0,165);
      tone(147,.18,"sine",.045,.12);
    },
    slotWin() {
      [659,831,988,1318].forEach((f,i)=>tone(f,.24,"triangle",.07,i*.09));
      tone(523,.42,"sine",.05,.25);
    },
    slotJackpot() {
      [523,659,784,1046,784,1046,1318,1568].forEach((f,i)=>{
        tone(f,.3,"triangle",.075,i*.12);
        tone(f*.5,.22,"sine",.035,i*.12);
      });
      [523,659,784,1046].forEach(f=>tone(f,.85,"triangle",.035,1.02));
    },
    buildWall() {
      noiseBurst(0.11, 0.08, 0, 620);
      tone(125, 0.11, "triangle", 0.09, 0, 72);
    },
    removeWall() {
      noiseBurst(0.13, 0.06, 0, 900);
      tone(220, 0.09, "sine", 0.06, 0.03, 330);
    },
    gateShift() {
      noiseBurst(0.14, 0.05, 0, 1800);
      tone(280, 0.15, "sawtooth", 0.04, 0, 140);
      tone(420, 0.14, "triangle", 0.06, 0.06, 520);
    },
    unitShift() {
      tone(440, 0.18, "sine", 0.07, 0, 880);
      tone(660, 0.16, "triangle", 0.05, 0.04, 1100);
    },
    hit() {
      noiseBurst(0.06, 0.055, 0, 1100);
      tone(150, 0.07, "square", 0.045, 0, 75);
    },
    shock() {
      tone(920, 0.16, "sawtooth", 0.055, 0, 260);
      tone(740, 0.14, "square", 0.04, 0.04, 190);
    },
    boulder() {
      noiseBurst(0.24, 0.09, 0, 380);
      tone(82, 0.24, "triangle", 0.09, 0, 52);
    },
    fireball() {
      noiseBurst(0.22, 0.08, 0, 750);
      tone(140, 0.2, "sawtooth", 0.06, 0, 55);
    },
    salvage() {
      tone(330, 0.09, "triangle", 0.07, 0, 440);
      tone(554, 0.14, "triangle", 0.08, 0.07, 660);
    },
    alarm() {
      tone(587, 0.11, "square", 0.05, 0);
      tone(440, 0.14, "square", 0.05, 0.11);
    },
    victory() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.08, i * 0.09));
    },
    deploy() {
      tone(294, 0.1, "triangle", 0.07, 0, 440);
    },
    menuHover() {
      tone(620, 0.032, "triangle", 0.035, 0, 740);
    },
    menuClick() {
      tone(460, 0.055, "triangle", 0.05, 0, 580);
    },
    menuConfirm() {
      tone(523.25, 0.08, "triangle", 0.06, 0);
      tone(659.25, 0.12, "triangle", 0.065, 0.05);
    }
  };

  root.SoundFX = SoundFX;
}(typeof self !== "undefined" ? self : this));
