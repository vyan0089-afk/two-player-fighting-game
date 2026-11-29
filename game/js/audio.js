// Synthesised sound: effects and a looping fight soundtrack, made with the
// Web Audio API at run time: no audio files, no network, nothing to load.
// Everything is created lazily on the first key press or click, so a silent
// first paint never fails for want of audio, and browsers' autoplay rules
// are respected (music starts on the player's first gesture).
// The soundtrack is taiko drums plus a tense minor-key riff at 140 BPM,
// scheduled a few steps ahead on a timer so it loops without gaps.
// M mutes, - and = turn the volume down and up, and the speaker icon at the
// bottom-right of the canvas is clickable too.
const BPM = 140;
const BEAT = 60 / BPM;
const STEP = BEAT / 4; // one sixteenth note
const STEPS_PER_LOOP = 128; // eight bars of four beats

// Exported for the offline audio-proof harness: it renders exactly one loop
// with OfflineAudioContext and analyses the result.
export const MUSIC_BPM = BPM;
export const MUSIC_STEP = STEP;
export const MUSIC_STEPS_PER_LOOP = STEPS_PER_LOOP;

// Taiko pattern per bar (16 sixteenth steps): don = low drum, ka = rim click.
const DRUMS = [
  { at: 0, kind: 'don' }, { at: 4, kind: 'ka' }, { at: 6, kind: 'don' },
  { at: 8, kind: 'don' }, { at: 10, kind: 'don' }, { at: 12, kind: 'ka' },
  { at: 14, kind: 'don' },
];
// Bass roots per bar (MIDI): Am Am F G | Am Am F E.
const BASS_ROOTS = [45, 45, 41, 43, 45, 45, 41, 40];
// Lead riff per bar: [sixteenth step, MIDI note, length in steps].
const MELODY = [
  [[0, 69, 2], [2, 72, 2], [4, 74, 2], [6, 76, 2], [8, 74, 2], [10, 72, 2], [12, 69, 4]],
  [[0, 69, 2], [2, 72, 2], [4, 74, 2], [6, 76, 2], [8, 74, 2], [10, 72, 2], [12, 67, 2], [14, 69, 2]],
  [[0, 65, 2], [4, 69, 2], [8, 72, 2], [12, 69, 4]],
  [[0, 67, 2], [4, 71, 2], [8, 74, 2], [12, 71, 4]],
  [[0, 69, 2], [2, 72, 2], [4, 74, 2], [6, 76, 2], [8, 79, 2], [10, 76, 2], [12, 74, 4]],
  [[0, 76, 2], [2, 74, 2], [4, 72, 2], [6, 74, 2], [8, 72, 2], [10, 69, 2], [12, 67, 4]],
  [[0, 65, 2], [4, 69, 2], [8, 72, 2], [12, 74, 4]],
  [[0, 64, 2], [4, 71, 2], [8, 76, 4], [12, 74, 2], [14, 72, 2]],
];

function midiFreq(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** The game's sound board: hit, block, jump, bell and KO, plus the music. */
export class SoundBoard {
  constructor() {
    this.ctx = null;
    this.master = null; // one gain for everything, so mute is one switch
    this.sfxBus = null;
    this.musicBus = null;
    this.volume = 0.8;
    this.muted = false;
    this.musicTimer = null;
    this.nextStep = 0;
    this.nextStepTime = 0;
  }

  /** Create (or resume) the audio context from a user gesture. */
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;
        this.master.connect(this.ctx.destination);
        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = 1;
        this.sfxBus.connect(this.master);
        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = 0.55;
        this.musicBus.connect(this.master);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.startMusic();
    } catch {
      this.ctx = null; // audio is decoration; a game without it still plays
    }
  }

  /** Mute or unmute everything (music and effects together). */
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
    return this.muted;
  }

  /** Nudge the volume up or down by 0.1, clamped to 0..1. */
  adjustVolume(delta) {
    this.volume = Math.max(0, Math.min(1, this.volume + delta));
    if (this.muted) this.muted = false;
    if (this.master) this.master.gain.value = this.volume;
    return this.volume;
  }

  /** Start the looping fight soundtrack (once; called from unlock). */
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.nextStep = 0;
    this.nextStepTime = this.ctx.currentTime + 0.08;
    this.musicTimer = setInterval(() => this.scheduleAhead(), 30);
  }

  /** Schedule every step that falls inside the next 0.18 seconds. */
  scheduleAhead() {
    if (!this.ctx) return;
    // If the tab was hidden and the timer stalled, skip ahead, never burst.
    if (this.nextStepTime < this.ctx.currentTime - 0.25) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
    }
    while (this.nextStepTime < this.ctx.currentTime + 0.18) {
      this.scheduleStep(this.nextStep, this.nextStepTime);
      this.nextStep = (this.nextStep + 1) % STEPS_PER_LOOP;
      this.nextStepTime += STEP;
    }
  }

  /** One sixteenth step of the loop: drums, bass and lead at `when`. */
  scheduleStep(step, when) {
    const bar = Math.floor(step / 16) % 8;
    const s16 = step % 16;
    for (const d of DRUMS) {
      if (d.at === s16) {
        // Bar 3 and 7 drop the extra don on step 10 for a fill.
        if (d.at === 10 && (bar === 2 || bar === 6)) continue;
        if (d.kind === 'don') this.drumHit(when, 0.5);
        else this.rimClick(when, 0.12);
      }
    }
    // Bass: root on every eighth, the octave up on the last eighth.
    if (s16 % 2 === 0) {
      const root = BASS_ROOTS[bar];
      const note = s16 === 14 ? root + 12 : root;
      this.bassNote(when, midiFreq(note), STEP * 2);
    }
    // Lead riff.
    for (const [at, midi, len] of MELODY[bar]) {
      if (at === s16) this.leadNote(when, midiFreq(midi), STEP * len);
    }
  }

  /** A taiko don: a low sine drop with a skin thump. */
  drumHit(when, gain) {
    try {
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, when);
      osc.frequency.exponentialRampToValueAtTime(48, when + 0.16);
      amp.gain.setValueAtTime(gain, when);
      amp.gain.exponentialRampToValueAtTime(0.001, when + 0.2);
      osc.connect(amp);
      amp.connect(this.musicBus);
      osc.start(when);
      osc.stop(when + 0.22);
      this.musicNoise(when, 0.07, 0.22, 420);
    } catch { /* ignore */ }
  }

  /** A taiko ka: a sharp rim click. */
  rimClick(when, gain) {
    try {
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 880;
      amp.gain.setValueAtTime(gain, when);
      amp.gain.exponentialRampToValueAtTime(0.001, when + 0.04);
      osc.connect(amp);
      amp.connect(this.musicBus);
      osc.start(when);
      osc.stop(when + 0.05);
      this.musicNoise(when, 0.04, gain * 0.8, 3200, 'bandpass');
    } catch { /* ignore */ }
  }

  /** A short filtered noise burst on the music bus, at a scheduled time. */
  musicNoise(when, dur, gain, freq, type = 'lowpass') {
    try {
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      const amp = this.ctx.createGain();
      amp.gain.setValueAtTime(gain, when);
      amp.gain.exponentialRampToValueAtTime(0.001, when + dur);
      src.connect(filter);
      filter.connect(amp);
      amp.connect(this.musicBus);
      src.start(when);
    } catch { /* ignore */ }
  }

  /** A bass note: sawtooth through a lowpass, so it growls under the drums. */
  bassNote(when, freq, dur) {
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const amp = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      amp.gain.setValueAtTime(0.16, when);
      amp.gain.exponentialRampToValueAtTime(0.001, when + dur);
      osc.connect(filter);
      filter.connect(amp);
      amp.connect(this.musicBus);
      osc.start(when);
      osc.stop(when + dur + 0.02);
    } catch { /* ignore */ }
  }

  /** A lead note: a bright triangle, doubled slightly detuned for bite. */
  leadNote(when, freq, dur) {
    try {
      for (const detune of [0, 6]) {
        const osc = this.ctx.createOscillator();
        const amp = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = detune;
        amp.gain.setValueAtTime(detune === 0 ? 0.11 : 0.05, when);
        amp.gain.exponentialRampToValueAtTime(0.001, when + dur);
        osc.connect(amp);
        amp.connect(this.musicBus);
        osc.start(when);
        osc.stop(when + dur + 0.02);
      }
    } catch { /* ignore */ }
  }

  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      amp.gain.setValueAtTime(gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(amp);
      amp.connect(this.sfxBus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* ignore */ }
  }

  noise(dur, gain, lowFreq) {
    if (!this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowFreq;
      const amp = this.ctx.createGain();
      amp.gain.setValueAtTime(gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(amp);
      amp.connect(this.sfxBus);
      src.start(t0);
    } catch { /* ignore */ }
  }

  hit(heavy) {
    this.noise(0.09, heavy ? 0.5 : 0.32, heavy ? 900 : 1600);
    this.tone(heavy ? 90 : 140, 0.12, 'sine', 0.4, 55);
    if (heavy) this.tone(70, 0.2, 'sine', 0.35, 38);
  }

  block() {
    this.tone(740, 0.08, 'square', 0.12, 620);
    this.noise(0.05, 0.12, 3200);
  }

  jump() { this.tone(280, 0.12, 'sine', 0.12, 520); }
  bell() { this.tone(880, 0.5, 'sine', 0.22); this.tone(1320, 0.4, 'sine', 0.1); }
  ko() {
    this.noise(0.5, 0.5, 500);
    this.tone(70, 0.5, 'sine', 0.5, 38);
  }
  special() { this.tone(520, 0.18, 'sawtooth', 0.14, 980); }
}
