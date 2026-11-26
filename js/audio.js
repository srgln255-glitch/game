// Procedural Web Audio API Sound Synthesizer + UB FM Pentatonic Chill Radio
window.UBGame = window.UBGame || {};

window.UBGame.Audio = class UBAudio {
  constructor() {
    this.enabled = true;
    this.radioOn = false;
    this.ctx = null;
    this.engineOsc = null;
    this.engineSub = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.screechGain = null;
    this.screechFilter = null;
    this.engineStarted = false;
    this.radioStep = 0;
    this.radioTimer = 0;
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.engineStarted && this.ctx) {
      this._initEngineNodes();
    }
    return this.ctx;
  }

  _initEngineNodes() {
    const ctx = this.ctx;
    if (!ctx || this.engineStarted) return;
    this.engineStarted = true;

    this.engineOsc = ctx.createOscillator();
    this.engineSub = ctx.createOscillator();
    this.engineFilter = ctx.createBiquadFilter();
    this.engineGain = ctx.createGain();

    this.engineOsc.type = 'sawtooth';
    this.engineSub.type = 'triangle';
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 260;
    this.engineGain.gain.value = 0.0;

    this.engineOsc.connect(this.engineFilter);
    this.engineSub.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(ctx.destination);

    this.engineOsc.start();
    this.engineSub.start();

    const bufferSize = ctx.sampleRate * 1.5;
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    this.screechFilter = ctx.createBiquadFilter();
    this.screechFilter.type = 'bandpass';
    this.screechFilter.frequency.value = 1350;
    this.screechFilter.Q.value = 6.5;

    this.screechGain = ctx.createGain();
    this.screechGain.gain.value = 0;

    noiseSrc.connect(this.screechFilter);
    this.screechFilter.connect(this.screechGain);
    this.screechGain.connect(ctx.destination);
    noiseSrc.start();
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled && this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      if (this.screechGain) this.screechGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    return this.enabled;
  }

  toggleRadio() {
    this.ensureContext();
    this.radioOn = !this.radioOn;
    return this.radioOn;
  }

  updateRadio(dt) {
    if (!this.enabled || !this.radioOn || !this.ctx) return;
    this.radioTimer += dt;
    if (this.radioTimer < 0.24) return;
    this.radioTimer = 0;

    const now = this.ctx.currentTime;
    // Mongolian-inspired pentatonic synthwave groove (D minor pentatonic: D, F, G, A, C)
    const bassNotes = [73.42, 73.42, 87.31, 87.31, 98.0, 98.0, 110.0, 65.41];
    const melodyNotes = [293.66, 349.23, 392.0, 440.0, 523.25, 440.0, 392.0, 349.23];
    const step = this.radioStep++;

    // Warm Kick / Bass on even beats
    if (step % 2 === 0) {
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'triangle';
      bOsc.frequency.setValueAtTime(bassNotes[Math.floor(step / 2) % bassNotes.length], now);
      bGain.gain.setValueAtTime(0.045, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      bOsc.connect(bGain);
      bGain.connect(this.ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + 0.23);
    }

    // Pentatonic Lead Arpeggio
    if (step % 3 !== 2) {
      const mOsc = this.ctx.createOscillator();
      const mGain = this.ctx.createGain();
      mOsc.type = 'sine';
      const note = melodyNotes[(step * 3) % melodyNotes.length];
      mOsc.frequency.setValueAtTime(note, now);
      mGain.gain.setValueAtTime(0.028, now);
      mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      mOsc.connect(mGain);
      mGain.connect(this.ctx.destination);
      mOsc.start(now);
      mOsc.stop(now + 0.21);
    }
  }

  updateEngine(active, speedRatio, engineType, isBoosting, driftAmount) {
    if (!this.ctx || !this.engineStarted) return;
    const now = this.ctx.currentTime;

    if (!this.enabled || !active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.screechGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    let baseHz = 46;
    let maxHz = 165;
    let cutoff = 300;
    let vol = 0.055;

    if (engineType === 'hybrid') {
      this.engineOsc.type = 'triangle';
      this.engineSub.type = 'sine';
      baseHz = 62;
      maxHz = 210;
      cutoff = 420 + speedRatio * 550;
      vol = 0.04 + speedRatio * 0.04;
    } else if (engineType === 'v8') {
      this.engineOsc.type = 'sawtooth';
      this.engineSub.type = 'triangle';
      baseHz = 36;
      maxHz = 132;
      cutoff = 210 + speedRatio * 420;
      vol = 0.06 + speedRatio * 0.055;
    } else if (engineType === 'diesel') {
      this.engineOsc.type = 'square';
      this.engineSub.type = 'sawtooth';
      baseHz = 42;
      maxHz = 140;
      cutoff = 240 + speedRatio * 340;
      vol = 0.045 + speedRatio * 0.04;
    } else {
      this.engineOsc.type = 'sawtooth';
      this.engineSub.type = 'triangle';
      baseHz = 50;
      maxHz = 195;
      cutoff = 300 + speedRatio * 620;
      vol = 0.05 + speedRatio * 0.05;
    }

    const boostMult = isBoosting ? 1.26 : 1.0;
    const freq = (baseHz + (maxHz - baseHz) * Math.min(1.15, speedRatio)) * boostMult;
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.05);
    this.engineSub.frequency.setTargetAtTime(freq * 0.5, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(cutoff * boostMult, now, 0.06);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.08);

    const screechVol = Math.min(0.11, Math.max(0, (driftAmount - 0.25) * 0.14));
    this.screechGain.gain.setTargetAtTime(screechVol, now, 0.04);
  }

  playHorn(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = heavy ? [240, 300] : [390, 490];
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }

  playChime(pitch = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25 * pitch, 659.25 * pitch, 783.99 * pitch];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      gain.gain.setValueAtTime(0.09, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.3);
    });
  }

  playCrash(intensity = 0.6) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.18);
    gain.gain.setValueAtTime(Math.min(0.22, 0.08 + intensity * 0.14), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }
};
