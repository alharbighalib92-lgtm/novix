/* The studio's sound: music and effects written in code, rendered once per clip, played beside it. */

const RATE = 44100;
const BEAT = 0.4;
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
const CHORDS = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 64, 67], [55, 59, 62, 67]];

function noise(c: BaseAudioContext) {
  const b = c.createBuffer(1, RATE, RATE);
  const d = b.getChannelData(0);
  let seed = 7;
  for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 2147483647) * 2 - 1; }
  return b;
}

function env(c: BaseAudioContext, at: number, peak: number, rise: number, fall: number, out: AudioNode) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + rise);
  g.gain.exponentialRampToValueAtTime(0.0001, at + rise + fall);
  g.connect(out);
  return g;
}

function tone(c: BaseAudioContext, type: OscillatorType, f: number, at: number, len: number, to: AudioNode, slide?: number) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + len * 0.6);
  o.connect(to);
  o.start(at);
  o.stop(at + len);
}

function hiss(c: BaseAudioContext, buf: AudioBuffer, type: BiquadFilterType, at: number, len: number, from: number, to: number, g: AudioNode) {
  const s = c.createBufferSource(), f = c.createBiquadFilter();
  s.buffer = buf;
  f.type = type;
  f.Q.value = type === "bandpass" ? 1.1 : 0.6;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(to, at + len);
  s.connect(f).connect(g);
  s.start(at, (at * 0.37) % 0.4, len);
}

const render = async (length: number, write: (c: OfflineAudioContext, out: AudioNode) => void) => {
  const c = new OfflineAudioContext(2, Math.ceil(length * RATE), RATE);
  const press = c.createDynamicsCompressor();
  press.threshold.value = -14;
  press.connect(c.destination);
  write(c, press);
  return c.startRendering();
};

/** `rich` adds the pad and the arpeggio's upper octave of the Professional clip. */
const music = (length: number, rich: boolean) => render(length, (c, out) => {
  const n = noise(c);
  const soft = c.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = rich ? 1100 : 1500;
  soft.connect(out);
  const beats = Math.round(length / BEAT);
  for (let b = 0; b < beats; b++) {
    const at = b * BEAT;
    const chord = CHORDS[Math.floor(b / 4) % 4];
    const quiet = b >= beats - 3;
    if (b % 4 === 0) {
      const root = env(c, at, 0.34, 0.02, BEAT * 4, out);
      tone(c, "sine", hz(chord[0] - 12), at, BEAT * 4.2, root);
      if (rich) for (const [k, note] of chord.entries()) {
        const pad = env(c, at, 0.05, 0.35, BEAT * 4, soft);
        tone(c, "sawtooth", hz(note) * (k % 2 ? 1.004 : 0.996), at, BEAT * 4.6, pad);
      }
    }
    if (quiet) continue;
    if (b % 2 === 0) tone(c, "sine", 150, at, 0.3, env(c, at, 0.6, 0.003, 0.26, out), 42);
    if (b % 4 === 2) hiss(c, n, "bandpass", at, 0.16, 1900, 1500, env(c, at, 0.34, 0.002, 0.15, out));
    hiss(c, n, "highpass", at + BEAT / 2, 0.05, 8000, 9000, env(c, at + BEAT / 2, 0.09, 0.002, 0.045, out));
    for (const h of [0, 1]) {
      const note = chord[(b * 2 + h * 3) % 4] + (rich && h ? 24 : 12);
      tone(c, "triangle", hz(note), at + (h * BEAT) / 2, 0.36, env(c, at + (h * BEAT) / 2, 0.13, 0.004, 0.32, soft));
    }
  }
});

const effects = (length: number, cuts: number[], press: number) => render(length, (c, out) => {
  const n = noise(c);
  for (const cut of cuts.slice(0, -1)) {
    const from = Math.max(0, cut - 0.12);
    hiss(c, n, "bandpass", from, 0.55, 380, 4200, env(c, from, 0.5, 0.24, 0.3, out));
    tone(c, "sine", 110, cut + 0.12, 0.5, env(c, cut + 0.12, 0.5, 0.004, 0.44, out), 38);
    for (let k = 0; k < 3; k++) tone(c, "sine", 620 + k * 160, cut + 0.42 + k * 0.09, 0.09, env(c, cut + 0.42 + k * 0.09, 0.1, 0.003, 0.08, out), 900 + k * 160);
  }
  hiss(c, n, "bandpass", press, 0.04, 3200, 2400, env(c, press, 0.8, 0.001, 0.035, out));
  [76, 81, 88].forEach((note, k) => tone(c, "sine", hz(note), press + 0.1 + k * 0.07, 1, env(c, press + 0.1 + k * 0.07, 0.14, 0.004, 0.8, out)));
});

/** One clip's sound. Browsers only allow it to start after a press. */
export class Soundtrack {
  private c = new AudioContext();
  private bufs: Promise<[AudioBuffer, AudioBuffer]>;
  private on: AudioBufferSourceNode[] = [];
  private music = this.c.createGain();
  private turn = 0;

  constructor(private length: number, cuts: number[], press: number, rich: boolean) {
    this.bufs = Promise.all([music(length, rich), effects(length, cuts, press)]);
    this.music.connect(this.c.destination);
  }

  /** Plays from wherever the clip is once the sound is ready. */
  async play(where: () => number) {
    const turn = ++this.turn;
    const [bufs] = await Promise.all([this.bufs, this.c.resume()]);
    if (turn !== this.turn) return;
    this.cut();
    const at = Math.min(this.length - 0.01, Math.max(0, where()));
    this.on = bufs.map((buffer, i) => {
      const s = this.c.createBufferSource();
      s.buffer = buffer;
      s.connect(i ? this.c.destination : this.music);
      s.start(0, at);
      return s;
    });
  }

  withMusic(on: boolean) { this.music.gain.setTargetAtTime(on ? 0.7 : 0, this.c.currentTime, 0.05); }
  pause() { this.turn++; this.cut(); }
  close() { this.pause(); void this.c.close(); }
  private cut() { this.on.forEach((s) => s.stop()); this.on = []; }
}
