(function (root) {
  "use strict";
  // Public source distribution omits recorded audio assets.
  // Set to true only after supplying audio you have permission to redistribute.
  const AUDIO_ASSETS_INCLUDED = false;
  const FX = root.SoundFX;
  if (!FX) return;

  // Extracted from the user-downloaded CC0 packs. See assets/audio/source-manifest.json.
  // Volumes below are per-event trim; the two user-facing sliders are separate.
  const SAMPLES = {
    leverPull:   { files: ["mech-lever.wav"], volume: .48, gap: 170 },
    reelTick:    { files: ["ui-tick.ogg"], volume: .22, gap: 105 },
    reelLock:    { files: ["mech-lock.wav", "latch.ogg"], volume: .56, gap: 130 },
    spinComplete:{ files: ["ui-confirm.ogg"], volume: .66, gap: 350 },
    slotWin:     { files: ["slot-win.mp3"], volume: .70, gap: 0 },
    slotJackpot: { files: ["slot-jackpot.mp3"], volume: .85, gap: 0 },
    buildWall:   { files: ["rock-hit.ogg", "stone-drop.ogg"], volume: .48, gap: 110 },
    removeWall:  { files: ["stone.ogg"], volume: .47, gap: 120 },
    gateShift:   { files: ["mech-shift.wav", "chain.ogg"], volume: .50, gap: 250 },
    unitShift:   { files: ["chain.ogg"], volume: .42, gap: 200 },
    hit:         { files: ["metal-hit.ogg", "punch.ogg", "metal-hit-alt.ogg"], volume: .38, gap: 105 },
    shock:       { files: ["lightning-hit-1.wav", "lightning-hit-2.wav"], volume: .46, gap: 330 },
    boulder:     { files: ["stone.ogg", "metal-heavy.ogg"], volume: .58, gap: 300 },
    fireball:    { files: ["fire.ogg"], volume: .49, gap: 220 },
    salvage:     { files: ["metal.ogg", "mech-click.wav"], volume: .43, gap: 170 },
    alarm:       { files: ["ui-bong.ogg"], volume: .48, gap: 1100 },
    victory:     { files: ["ui-confirm.ogg"], volume: .62, gap: 1500 },
    deploy:      { files: ["ui-drop.ogg", "metal.ogg"], volume: .35, gap: 110 },
    coin:        { files: ["coin.ogg", "coin-alt.ogg"], volume: .48, gap: 120 },
    chest:       { files: ["wood-hit.ogg"], volume: .53, gap: 230 },
    select:      { files: ["ui-select.ogg"], volume: .27, gap: 100 },
    menuHover:   { files: ["ui-tick.ogg"], volume: .20, gap: 65 },
    menuClick:   { files: ["ui-select.ogg"], volume: .34, gap: 70 },
    menuConfirm: { files: ["ui-confirm.ogg"], volume: .52, gap: 150 },
    error:       { files: ["ui-error.ogg"], volume: .30, gap: 280 },
    defeat:      { files: ["ui-error.ogg"], volume: .55, gap: 1100 },
    partBreak:   { files: ["metal-heavy.ogg", "metal-alt.ogg"], volume: .56, gap: 220 },
    monsterDown: { files: ["death.ogg"], volume: .52, gap: 300 },
    heroDown:    { files: ["hurt.ogg", "creature-hurt.wav"], volume: .48, gap: 320 },
    swordSwing:  { files: ["sword-swing-1.wav", "sword-swing-2.wav"], volume: .34, gap: 115 },
    heavySwing:  { files: ["heavy-swing.wav"], volume: .37, gap: 140 },
    bowShot:     { files: ["bow-shot-1.wav", "bow-shot-2.wav"], volume: .35, gap: 125 },
    arrowHit:    { files: ["arrow-hit.wav"], volume: .42, gap: 135 },
    fleshHit:    { files: ["flesh-hit-1.wav", "flesh-hit-2.wav"], volume: .43, gap: 125 },
    stoneHit:    { files: ["stone-hit-1.wav", "stone-hit-2.wav"], volume: .43, gap: 130 },
    metalHit:    { files: ["metal-hit.ogg", "metal-hit-alt.ogg"], volume: .42, gap: 115 },
    shieldBlock: { files: ["shield-block.wav"], volume: .40, gap: 180 },
    lightning:   { files: ["lightning-hit-1.wav", "lightning-hit-2.wav"], volume: .46, gap: 330 },
    magicCast:   { files: ["magic-cast.wav"], volume: .37, gap: 220 },
    petrify:     { files: ["petrify.wav"], volume: .46, gap: 350 },
    poison:      { files: ["poison-spray.wav"], volume: .39, gap: 330 },
    heal:        { files: ["heal-cast.wav"], volume: .43, gap: 300 },
    potion:      { files: ["potion-use.wav"], volume: .38, gap: 280 },
    dragonBreath:{ files: ["dragon-flame.wav"], volume: .54, gap: 850 },
    roar:        { files: ["monster-roar.wav"], volume: .49, gap: 650 },
    explosion:   { files: ["blast.wav"], volume: .59, gap: 350 },
    mechanicalDown:{ files: ["mechanical-down.wav", "metal-heavy.ogg"], volume: .53, gap: 300 },
    piston:      { files: ["piston-stroke.wav"], volume: .44, gap: 230 },
    chop:        { files: ["wood-chop-1.wav", "wood-chop-2.wav"], volume: .42, gap: 200 },
    mine:        { files: ["mine-1.wav", "mine-2.wav"], volume: .42, gap: 200 },
    gemStrike:   { files: ["gem-strike.wav"], volume: .40, gap: 200 },
    gateBreak:   { files: ["gate-break.wav"], volume: .53, gap: 350 },
    chainShot:   { files: ["chain-shot.wav"], volume: .40, gap: 200 }
  };
  // Same original sounds, balanced offline; special slot cues are left intact.
  const BALANCED = {"chain.ogg":"balanced-chain.wav","coin-alt.ogg":"balanced-coin-alt.wav","coin.ogg":"balanced-coin.wav","death.ogg":"balanced-death.wav","fire.ogg":"balanced-fire.wav","hurt.ogg":"balanced-hurt.wav","latch.ogg":"balanced-latch.wav","magic.ogg":"balanced-magic.wav","mech-click.wav":"balanced-mech-click.wav","mech-lever.wav":"balanced-mech-lever.wav","mech-lock.wav":"balanced-mech-lock.wav","mech-shift.wav":"balanced-mech-shift.wav","metal-alt.ogg":"balanced-metal-alt.wav","metal-heavy.ogg":"balanced-metal-heavy.wav","metal-hit-alt.ogg":"balanced-metal-hit-alt.wav","metal-hit.ogg":"balanced-metal-hit.wav","metal.ogg":"balanced-metal.wav","punch.ogg":"balanced-punch.wav","rock-hit.ogg":"balanced-rock-hit.wav","stone-drop.ogg":"balanced-stone-drop.wav","stone.ogg":"balanced-stone.wav","ui-bong.ogg":"balanced-ui-bong.wav","ui-confirm.ogg":"balanced-ui-confirm.wav","ui-drop.ogg":"balanced-ui-drop.wav","ui-error.ogg":"balanced-ui-error.wav","ui-select.ogg":"balanced-ui-select.wav","ui-tick.ogg":"balanced-ui-tick.wav","wood-hit.ogg":"balanced-wood-hit.wav"};
  const SETTINGS_KEY = "dungeon-audio-levels-v1";
  let sfxLevel = .72, musicLevel = .28, muted = false, unlocked = false;
  try {
    const saved = JSON.parse(root.localStorage.getItem(SETTINGS_KEY) || "null");
    if (saved) {
      if (Number.isFinite(saved.sfx)) sfxLevel = clamp(saved.sfx);
      if (Number.isFinite(saved.music)) musicLevel = clamp(saved.music);
      muted = saved.muted === true;
    }
  } catch (_) { /* file:// and private browsing can disallow storage */ }

  function clamp(n) { return Math.max(0, Math.min(1, Number(n) || 0)); }
  function save() {
    try { root.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ sfx:sfxLevel, music:musicLevel, muted })); }
    catch (_) { /* audio remains usable without persistent settings */ }
  }
  const pools = new Map(), broken = new Set(), lastEvent = new Map();
  const voiceMeta = new WeakMap(), variantByEvent = new Map();
  const activeVoices = () => [...pools.values()].flat().filter(a => !a.paused && !a.ended);
  function refreshVoices(incoming=null) {
    const voices=activeVoices();
    if(incoming&&!voices.includes(incoming))voices.push(incoming);
    // A normalized one-shot peaks at <= .631. Reserve headroom when many
    // simultaneous attacks would otherwise sum to a clipped transient.
    const total=voices.reduce((v,a)=>{const m=voiceMeta.get(a);return v+(m?m.volume*m.peak*sfxLevel:0);},0);
    const gain=Math.min(1,.88/Math.max(.01,total));
    for(const a of voices){const m=voiceMeta.get(a);if(m)a.volume=muted?0:clamp(sfxLevel*m.volume*gain);}
  }
  function playSample(name, index, scope="game") {
    if (!AUDIO_ASSETS_INCLUDED) return false;
    const spec = SAMPLES[name];
    if (!spec || !root.Audio) return false;
    if (muted || sfxLevel <= 0) return true;
    const now = root.performance ? root.performance.now() : Date.now();
    // Related thunder cues share the same cooldown. Scope prevents a replay from
    // suppressing normal combat, and limits simultaneous voices across categories.
    const eventKey=scope+":"+ (name==="shock"?"lightning":name);
    if (now - (lastEvent.get(eventKey) ?? -Infinity) < spec.gap) return true;
    const important=["dragonBreath","explosion","monsterDown","mechanicalDown","heroDown","gateBreak","slotWin","slotJackpot"].includes(name);
    const active=activeVoices();
    if(active.length>=10){
      if(!important)return true;
      const spare=active.find(a=>!voiceMeta.get(a)?.important);
      if(!spare)return true;
      spare.pause();spare.currentTime=0;
    }
    lastEvent.set(eventKey, now);
    const files = spec.files.map(file => !broken.has(BALANCED[file]) ? (BALANCED[file] || file) : file).filter(file => !broken.has(file));
    if (!files.length) return false;
    const variant=(variantByEvent.get(eventKey)||0); variantByEvent.set(eventKey,variant+1);
    const chosen = typeof index === "number" ? files[Math.abs(index) % files.length] : files[variant % files.length];
    const src = "./assets/audio/sfx/" + chosen;
    const poolKey=scope==="game"?src:scope+":"+src;
    let voices = pools.get(poolKey);
    if (!voices) { voices = []; pools.set(poolKey, voices); }
    let a = voices.find(x => x.paused || x.ended);
    if (!a) {
      if (voices.length >= 3) return true; // cap polyphony per sample
      a = new root.Audio(src);
      a.preload = "auto";
      a.addEventListener("error", () => { broken.add(chosen);refreshVoices(); });
      a.addEventListener("ended", () => refreshVoices());
      voices.push(a);
    }
    voiceMeta.set(a,{scope,volume:spec.volume,important,peak:chosen.startsWith("slot-")?1:.631});
    refreshVoices(a);
    try {
      a.currentTime = 0;
      const promise = a.play();
      if (promise && promise.catch) promise.catch(e => {
        if (e && e.name === "NotSupportedError") broken.add(chosen);
      });
      return true;
    } catch (_) { return false; }
  }

  // Keep the existing WebAudio synths as a fallback, including offline/failed assets.
  for (const name of Object.keys(SAMPLES)) {
    const old = typeof FX[name] === "function" ? FX[name].bind(FX) : null;
    FX[name] = function (...args) {
      if (!playSample(name, args[0]) && old && !muted && sfxLevel > 0) old(...args);
    };
  }
  if (typeof FX.setSynthVolume === "function") FX.setSynthVolume(muted ? 0 : sfxLevel);

  FX.playDispatch = name => playSample(name,undefined,"dispatch");
  FX.stopDispatch = () => {
    for(const a of activeVoices()) if(voiceMeta.get(a)?.scope==="dispatch"){a.pause();a.currentTime=0;}
    for(const k of lastEvent.keys()) if(k.startsWith("dispatch:"))lastEvent.delete(k);
    refreshVoices();
  };

  // One continuous voice for the lever and all three reels; stop before the result.
  let rollingVoice = null, rollingActive = false;
  function updateRollingVolume() {
    if (rollingVoice) rollingVoice.volume = muted ? 0 : clamp(sfxLevel * .65);
  }
  FX.setSlotRolling = function(active) {
    if (!AUDIO_ASSETS_INCLUDED) return;
    active = !!active;
    if (active === rollingActive) return;
    rollingActive = active;
    if (!active) {
      if (rollingVoice) { rollingVoice.pause(); rollingVoice.currentTime = 0; }
      return;
    }
    if (!root.Audio) return;
    // Do not let the previous batch's fanfare overlap a new pull.
    for (const file of ["slot-win.mp3", "slot-jackpot.mp3"]) {
      for (const voice of pools.get("./assets/audio/sfx/" + file) || []) {
        voice.pause(); voice.currentTime = 0;
      }
    }
    if (!rollingVoice) {
      rollingVoice = new root.Audio("./assets/audio/sfx/slot-rolling.wav");
      rollingVoice.preload = "auto";
      rollingVoice.loop = true;
    }
    updateRollingVolume();
    rollingVoice.currentTime = 0;
    safePlay(rollingVoice);
  };

  const TRACKS = {
    title: { url:"./assets/audio/bgm/title.mp3", players:[], current:null, looping:false },
    prep:   { url:"./assets/audio/bgm/prep.mp3", players:[], current:null, looping:false },
    battle: { url:"./assets/audio/bgm/battle.mp3", players:[], current:null, looping:false },
    goodEnding: { url:"./assets/audio/bgm/good-ending.mp3", players:[], current:null, looping:false },
    evilEnding: { url:"./assets/audio/bgm/evil-ending.mp3", players:[], current:null, looping:false }
  };
  let desired = null, running = null, tacticalPause = false, playBlocked = false;
  const gains = new WeakMap(), fadeTokens = new WeakMap();
  const ALL_PLAYERS = [];
  function actualVolume(a) {
    const volume = (gains.get(a) || 0) * musicLevel * (muted ? 0 : 1);
    a.volume = clamp(volume * (running === "battle" && tacticalPause ? .52 : 1));
  }
  function setGain(a, n) { gains.set(a, clamp(n)); actualVolume(a); }
  function fade(a, target, duration, finish) {
    const token = (fadeTokens.get(a) || 0) + 1;
    fadeTokens.set(a, token);
    const from = gains.get(a) || 0;
    const start = root.performance ? root.performance.now() : Date.now();
    function frame(ts) {
      if (fadeTokens.get(a) !== token) return;
      const step = Math.min(1, Math.max(0, (ts - start) / duration));
      setGain(a, from + (target - from) * step);
      if (step >= 1) { if (finish) finish(); return; }
      root.requestAnimationFrame(frame);
    }
    if (!root.requestAnimationFrame || duration <= 0) {
      setGain(a, target);
      if (finish) finish();
    } else root.requestAnimationFrame(frame);
  }
  function safePlay(a) {
    try {
      const promise = a.play();
      if (promise && promise.then) {
        promise.then(() => { playBlocked = false; }).catch(err => {
          if (!err || err.name === "NotAllowedError") playBlocked = true;
        });
      }
    } catch (_) { playBlocked = true; /* blocked autoplay or incompatible source */ }
  }
  function createTrackPlayer(key, preloadMode = "metadata") {
    if (!AUDIO_ASSETS_INCLUDED) return null;
    const track = TRACKS[key];
    if (!track || !root.Audio) return null;
    const a = new root.Audio(track.url);
    a.preload = preloadMode;
    a.loop = false;
    a.addEventListener("timeupdate", () => {
      if (running !== key || track.current !== a || track.looping) return;
      if (!Number.isFinite(a.duration) || a.duration < 12 || a.currentTime < a.duration - 2) return;
      if (track.players.length < 2) createTrackPlayer(key, "auto");
      const other = track.players.find(p => p !== a);
      if (!other) return;
      track.looping = true;
      other.currentTime = 0;
      setGain(other, 0);
      safePlay(other);
      fade(a, 0, 1900, () => { a.pause(); a.currentTime = 0; });
      fade(other, 1, 1900, () => {
        track.current = other;
        track.looping = false;
      });
    });
    a.addEventListener("ended", () => {
      // Fallback for throttled tabs where timeupdate skipped the crossfade.
      if (running === key && track.current === a && !track.looping) {
        a.currentTime = 0;
        safePlay(a);
      }
    });
    a.addEventListener("error", () => {
      // Do not break game startup if an MP3 was removed or the browser rejects it.
    });
    track.players.push(a);
    ALL_PLAYERS.push(a);
    setGain(a, 0);
    return a;
  }
  function initTrack(key, preloadMode = "metadata") {
    const track = TRACKS[key];
    if (!track || track.players.length || !root.Audio) return;
    createTrackPlayer(key, preloadMode);
  }
  function switchTrack(next) {
    if (running === next) return;
    const previous = running;
    running = next;
    if (previous) {
      const old = TRACKS[previous];
      old.looping = false;
      for (const a of old.players) {
        fade(a, 0, 900, () => {
          if (running !== previous) { a.pause(); a.currentTime = 0; }
        });
      }
    }
    if (!next) return;
    initTrack(next);
    const track = TRACKS[next];
    if (!track.players.length) return;
    const a = track.players[0];
    track.current = a;
    track.looping = false;
    a.currentTime = 0;
    setGain(a, 0);
    safePlay(a);
    fade(a, 1, 1200);
  }
  FX.preloadTrack = function (key) {
    initTrack(key, "auto");
    const a = TRACKS[key]?.players?.[0];
    if (!a) return Promise.resolve(false);
    a.preload = "auto";
    if (a.readyState >= 3) return Promise.resolve(true);
    return new Promise(resolve => {
      let settled = false;
      const cleanup = () => {
        if (typeof a.removeEventListener === "function") {
          a.removeEventListener("canplay", onReady);
          a.removeEventListener("canplaythrough", onReady);
          a.removeEventListener("loadeddata", onReady);
          a.removeEventListener("error", onError);
        }
      };
      const done = ok => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(ok);
      };
      const onReady = () => done(true);
      const onError = () => done(false);
      a.addEventListener("canplay", onReady);
      a.addEventListener("canplaythrough", onReady);
      a.addEventListener("loadeddata", onReady);
      a.addEventListener("error", onError);
      if (a.readyState < 2 && typeof a.load === "function") {
        try { a.load(); } catch (_) {}
      }
    });
  };
  FX.syncMusic = function (phase, isPaused, endingKind) {
    // Dedicated ending music follows the visible ending screen; unrelated outcomes stay quiet.
    desired = phase === "title" ? "title"
      : phase === "battle" ? "battle"
      : (phase === "prep" || phase === "intermission") ? "prep"
      : (phase === "victory" && endingKind === "goodwill_epiphany") ? "goodEnding"
      : (phase === "victory" && endingKind === "evil_campaign_victory") ? "evilEnding" : null;
    tacticalPause = (phase === "battle" || phase === "prep") && !!isPaused;
    if (unlocked) switchTrack(desired);
    for (const a of ALL_PLAYERS) actualVolume(a);
  };
  FX.unlock = function () {
    if (typeof FX.unlockSynth === "function") FX.unlockSynth();
    if (!unlocked) {
      unlocked = true;
      switchTrack(desired);
    } else if (running) {
      const cur = TRACKS[running]?.current;
      if (cur && cur.paused && !muted) safePlay(cur);
    }
  };
  FX.isMuted = () => muted;
  FX.setMuted = v => {
    muted = !!v;
    updateRollingVolume();
    refreshVoices();
    if (typeof FX.setSynthVolume === "function") FX.setSynthVolume(muted ? 0 : sfxLevel);
    for (const a of ALL_PLAYERS) actualVolume(a);
    save();
  };
  FX.toggleMute = () => { FX.setMuted(!muted); return muted; };
  FX.getSfxVolume = () => sfxLevel;
  FX.getMusicVolume = () => musicLevel;
  FX.setSfxVolume = v => {
    sfxLevel = clamp(v);
    updateRollingVolume();
    refreshVoices();
    if (typeof FX.setSynthVolume === "function") FX.setSynthVolume(muted ? 0 : sfxLevel);
    save();
  };
  FX.setMusicVolume = v => { musicLevel = clamp(v); for (const a of ALL_PLAYERS) actualVolume(a); save(); };
  function onUserGesture() {
    if (unlocked && !playBlocked && (!running || !TRACKS[running]?.current?.paused)) return;
    FX.unlock();
  }
  if (root.document) {
    root.document.addEventListener("pointerdown", onUserGesture, { passive:true });
    root.document.addEventListener("keydown", onUserGesture);
    root.document.addEventListener("visibilitychange", () => {
      if (root.document.hidden) {
        for (const a of ALL_PLAYERS) a.pause();
      } else if (unlocked && running) {
        for (const a of TRACKS[running].players) {
          if ((gains.get(a) || 0) > 0) safePlay(a);
        }
      }
    });
  }
}(typeof window !== "undefined" ? window : globalThis));
