// Synthesized sound effects (WebAudio). Every sound is generated in code, so there are no audio
// files to license. Browser-only: never imported by src/simulation or src/puzzles.
const MUTE_KEY = "ripple.muted";

export class Sfx {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private isMuted = readFlag(MUTE_KEY);
  /**
   * Browsers only let audio start inside a user gesture. The context is created in the first
   * click or key press (Escape doesn't count in Chrome); until then sounds are skipped silently,
   * instead of creating a context from the animation loop that the browser would block.
   */
  private unlocked = false;

  constructor() {
    if (typeof window === "undefined") return;
    const unlock = (e: Event): void => {
      if (e instanceof KeyboardEvent && (e.key === "Escape" || e.repeat)) return;
      this.unlocked = true;
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
      this.audio();
    };
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("keydown", unlock, true);
  }

  get muted(): boolean {
    return this.isMuted;
  }

  /** Called from a click or key press, so unmuting can also start audio. */
  setMuted(muted: boolean): void {
    this.isMuted = muted;
    writeFlag(MUTE_KEY, muted);
    if (!muted) this.audio();
  }

  tick(): void {
    this.tone(1760, 0, 0.025, "square", 0.025);
  }
  select(): void {
    this.tone(660, 0, 0.05, "square", 0.07);
    this.tone(990, 0.05, 0.08, "square", 0.07);
  }
  deselect(): void {
    this.tone(990, 0, 0.05, "square", 0.06);
    this.tone(660, 0.05, 0.08, "square", 0.06);
  }
  rewind(): void {
    this.tone(1200, 0, 0.22, "sawtooth", 0.04, 180);
  }
  brake(): void {
    this.tone(700, 0, 0.2, "sawtooth", 0.035, 420);
  }
  detour(): void {
    this.tone(440, 0, 0.07, "triangle", 0.1);
    this.tone(554, 0.08, 0.1, "triangle", 0.1);
  }
  crash(): void {
    this.noise(0, 0.55, 0.55, 900);
    this.tone(150, 0, 0.4, "sawtooth", 0.14, 45);
  }
  bump(): void {
    this.noise(0, 0.25, 0.35, 600);
    this.tone(220, 0, 0.15, "square", 0.06, 120);
  }
  arrive(): void {
    [784, 988, 1175].forEach((f, i) => this.tone(f, i * 0.07, 0.12, "square", 0.06));
  }
  win(): void {
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.15 + i * 0.09, i === 4 ? 0.45 : 0.11, "square", 0.06));
  }
  lose(): void {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.25 + i * 0.17, i === 3 ? 0.5 : 0.2, "triangle", 0.12));
  }
  /** A rising chime per star earned (a new best). */
  starFanfare(stars: number): void {
    for (let i = 0; i < stars; i++) this.tone(880 * 2 ** (i / 4), i * 0.18, 0.18, "square", 0.06);
  }

  private audio(): { ctx: AudioContext; out: GainNode } | null {
    if (this.isMuted || !this.unlocked || typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.6;
      this.out.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return { ctx: this.ctx, out: this.out! };
  }

  private tone(freq: number, start: number, dur: number, type: OscillatorType, gain: number, slideTo?: number): void {
    const a = this.audio();
    if (!a) return;
    const t0 = a.ctx.currentTime + start;
    const osc = a.ctx.createOscillator();
    const g = a.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(a.out);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(start: number, dur: number, gain: number, lowpass: number): void {
    const a = this.audio();
    if (!a) return;
    const length = Math.floor(a.ctx.sampleRate * dur);
    const buffer = a.ctx.createBuffer(1, length, a.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
    const src = a.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = a.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = lowpass;
    const g = a.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(a.out);
    src.start(a.ctx.currentTime + start);
  }
}

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeFlag(key: string, value: boolean): void {
  try {
    window.localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // Storage unavailable (private mode): the setting just isn't remembered.
  }
}
