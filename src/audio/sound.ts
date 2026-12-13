/* Ses: Web Audio ile prosedürel müzik ve efektler. Hiç ses dosyası yok; her şey kodla üretilir.
   Tarayıcılar sesi ilk kullanıcı dokunuşuna kadar başlatmaz; ensure() o anda çağrılır. */
import { DUCK_LEVELS, type Level } from "../config/sections";
import { S } from "../core/store";

// CSRUN müziği Engrun'unkinden bilerek farklı: davul yok, minimal elektronik.
// İki "tokmak" sesi (FM sentez, cam/marimba tınısı) farklı uzunlukta kalıpları üst üste çalar; kalıplar her turda
// birbirine göre kayar (Steve Reich'in faz kaydırması gibi). Altta sabit bir dron, dörtlü aralıklı yumuşak akorlar
// ve işlemci saati gibi hafif tıklar var.
const PENTA = [0, 2, 4, 7, 9], LYDIAN = [0, 2, 4, 6, 7, 9, 11], DORIAN = [0, 2, 3, 5, 7, 9, 10], MINPENTA = [0, 3, 5, 7, 10], WHOLE = [0, 2, 4, 6, 8, 10];
type Pat = (number | null)[];      // dizi derecesi ya da sus; uzunluğu kalıbın döngü boyu
const _ = null;

interface Track {
  bpm: number; root: number; scale: number[];
  a: Pat; b: Pat;                    // a: orta ses, b: bir oktav yukarıda; farklı uzunluklar faz kaydırır
  pads: number[];                    // 2 ölçüde bir değişen akorun kök derecesi
  tick: 0 | 1 | 2;                   // 0 yok, 1 sekizlik, 2 onaltılık saat tıkı
  ratio: number;                     // FM oranı: 2 yumuşak marimba, 3,5 cam/çan
  bright: number;                    // FM derinliği (parlaklık)
}
export type TrackName = "lobby" | Level;

// 101 aydınlık ve seyrek; seviye arttıkça kalıplar sıklaşır ve dizi kararır; 402 tam ton dizisiyle gergin.
const TRACKS: Record<TrackName, Track> = {
  lobby: { bpm: 76,  root: 57, scale: PENTA,    a: [0, _, _, 2, _, _, 4, _, _, 3, _, _],              b: [],                                                 pads: [0, 3],       tick: 0, ratio: 2,   bright: 1.2 },
  101:   { bpm: 92,  root: 60, scale: PENTA,    a: [0, _, 2, _, 4, _, 2, _],                          b: [_, _, _, 4, _, _, _, _, 5, _, _, 7],              pads: [0, 3, 1, 3], tick: 1, ratio: 2,   bright: 1.5 },
  201:   { bpm: 104, root: 62, scale: LYDIAN,   a: [0, 2, _, 4, _, 6, 4, _, 2, _, 7, _],              b: [7, _, _, 9, _, _, 11, _, _, 9, _, _, 8, _, _, _],  pads: [0, 4, 1, 3], tick: 1, ratio: 3.5, bright: 1.8 },
  301:   { bpm: 112, root: 57, scale: DORIAN,   a: [0, _, 2, 4, _, 2, 6, _, 4, 2, _, 5],              b: [7, 9, _, 8, _, 11, 9, _, 7, _],                    pads: [0, 3, 6, 4], tick: 2, ratio: 3.5, bright: 2.2 },
  401:   { bpm: 84,  root: 55, scale: MINPENTA, a: [0, _, _, 1, _, _, 2, _, _, _, 3, _, 2, _, _, _],  b: [_, _, 5, _, _, _, 7, _, _, _, 6, _],              pads: [0, 2, 3, 1], tick: 1, ratio: 2.8, bright: 1.6 },
  402:   { bpm: 70,  root: 52, scale: WHOLE,    a: [0, _, 3, _, _, 1, _, 4, _],                       b: [_, _, _, _, 6, _, _, _, 8, _, _, _, _, _, 7, _],   pads: [0, 2],       tick: 0, ratio: 3.5, bright: 2.6 }
};

const mtof = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

// Ses grafiği: müzik → alçak geçiren filtre → kısma (duck) → ana ses; efektler doğrudan ana sese.
interface Graph { ctx: AudioContext; master: GainNode; music: GainNode; duck: GainNode; sfx: GainNode; noise: AudioBuffer }

class SoundEngine {
  private g: Graph | null = null;
  private track: TrackName = "lobby";
  private playing = false;
  private timer: ReturnType<typeof setInterval> | undefined;
  private next = 0;
  private step = 0;
  examMute = false;                        // deneme modu tamamen sessiz

  get ready(): boolean { return !!this.g; }

  ensure(): boolean {
    if (!this.g) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      const ctx = new AC();
      const master = ctx.createGain(); master.gain.value = S().volume ?? .6; master.connect(ctx.destination);
      const music = ctx.createGain(); music.gain.value = .55;
      const duck = ctx.createGain(); duck.gain.value = 1;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000; lp.Q.value = .4;   // tokmak parlaklığı ve saat tıkları geçsin
      music.connect(lp); lp.connect(duck); duck.connect(master);
      const sfx = ctx.createGain(); sfx.gain.value = .9; sfx.connect(master);
      const len = ctx.sampleRate; const noise = ctx.createBuffer(1, len, ctx.sampleRate); const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.g = { ctx, master, music, duck, sfx, noise };
    }
    if (this.g.ctx.state === "suspended") void this.g.ctx.resume();
    return true;
  }

  suspend(): void { void this.g?.ctx.suspend(); }
  resume(): void { void this.g?.ctx.resume(); }
  setVolume(v: number): void { const g = this.g; if (g) g.master.gain.setTargetAtTime(v, g.ctx.currentTime, .05); }

  setTrack(name: TrackName): void {
    this.track = TRACKS[name] ? name : "lobby";
    const g = this.g; if (g) g.duck.gain.setTargetAtTime((name !== "lobby" && DUCK_LEVELS.has(name)) ? .3 : 1, g.ctx.currentTime, .4);
  }

  /** Ayarlara ve moda göre müziği aç/kapa. */
  sync(): void {
    const want = S().music && !this.examMute;
    if (want && this.g && !this.playing) this.start();
    else if (!want && this.playing) this.stop();
  }

  private start(): void {
    if (!this.ensure() || this.playing || !this.g) return;
    const { ctx, music } = this.g;
    this.playing = true; this.next = ctx.currentTime + .1; this.step = 0;
    music.gain.cancelScheduledValues(ctx.currentTime);
    music.gain.setValueAtTime(0, ctx.currentTime); music.gain.linearRampToValueAtTime(.55, ctx.currentTime + 1.2);
    this.timer = setInterval(() => this.schedule(), 25);
  }

  private stop(): void {
    if (!this.playing) return;
    this.playing = false; clearInterval(this.timer);
    const g = this.g; if (g) { g.music.gain.cancelScheduledValues(g.ctx.currentTime); g.music.gain.setTargetAtTime(0, g.ctx.currentTime, .15); }
  }

  // 25 ms'de bir uyanıp önümüzdeki 120 ms'nin notalarını önceden planlar (zamanlama kaymasın diye).
  private schedule(): void {
    const g = this.g; if (!g) return;
    while (this.next < g.ctx.currentTime + .12) { this.playStep(g, this.step, this.next); this.advance(); }
  }

  private advance(): void {
    this.next += 60 / TRACKS[this.track].bpm / 4;
    this.step++;                        // sınırsız sayaç: farklı uzunluktaki kalıplar bu sayede kayar
  }

  private note(t: Track, deg: number): number { const n = t.scale.length; return t.root + t.scale[((deg % n) + n) % n]! + 12 * Math.floor(deg / n); }

  private playStep(g: Graph, st: number, time: number): void {
    const t = TRACKS[this.track]; const s16 = 60 / t.bpm / 4; const bar = Math.floor(st / 16), pos = st % 16;
    if (pos === 0) {
      if (bar % 2 === 0) this.pad(g, this.note(t, t.pads[(bar / 2) % t.pads.length]!), time, s16 * 32);
      if (bar % 4 === 0) this.drone(g, t.root - 24, time, s16 * 64);
    }
    if (t.tick && pos % (t.tick === 1 ? 2 : 1) === 0) this.noiseHit(g, time, .012, pos % 4 === 0 ? .03 : .016, "highpass", 6000, g.music);
    const a = t.a[st % t.a.length]; if (a != null) this.mallet(g, mtof(this.note(t, a)), time, s16 * 6, .07, t);
    const b = t.b.length ? t.b[st % t.b.length] : null; if (b != null) this.mallet(g, mtof(this.note(t, b) + 12), time, s16 * 4, .04, t);
  }

  /** FM tokmak: taşıyıcı + hızla sönen modülatör; cam/marimba arası bir tını. */
  private mallet(g: Graph, f: number, t0: number, dur: number, gain: number, t: Track): void {
    const c = g.ctx.createOscillator(), m = g.ctx.createOscillator(), mg = g.ctx.createGain(), v = g.ctx.createGain();
    c.frequency.value = f; m.frequency.value = f * t.ratio;
    mg.gain.setValueAtTime(f * t.bright, t0); mg.gain.exponentialRampToValueAtTime(f * .05, t0 + .12);
    v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(gain, t0 + .004); v.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    m.connect(mg); mg.connect(c.frequency); c.connect(v); v.connect(g.music);
    m.start(t0); c.start(t0); m.stop(t0 + dur + .05); c.stop(t0 + dur + .05);
  }

  /** Dörtlü aralıklı yumuşak akor (kök, +5, +10): üçlüsüz, "modern" ve yönsüz bir renk. */
  private pad(g: Graph, root: number, t0: number, dur: number): void {
    const f = g.ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1400; const v = g.ctx.createGain();
    v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(.035, t0 + dur * .35); v.gain.linearRampToValueAtTime(0, t0 + dur * 1.05);
    f.connect(v); v.connect(g.music);
    for (const iv of [0, 5, 10]) for (const det of [-4, 4]) {
      const o = g.ctx.createOscillator(); o.type = "triangle"; o.frequency.value = mtof(root + iv); o.detune.value = det;
      o.connect(f); o.start(t0); o.stop(t0 + dur * 1.05 + .1);
    }
  }

  /** Dron: kök ve beşli, yavaşça açılıp kapanan filtreyle nefes alır. */
  private drone(g: Graph, m: number, t0: number, dur: number): void {
    const f = g.ctx.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 2;
    f.frequency.setValueAtTime(180, t0); f.frequency.linearRampToValueAtTime(520, t0 + dur * .5); f.frequency.linearRampToValueAtTime(180, t0 + dur);
    const v = g.ctx.createGain(); v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(.12, t0 + dur * .2); v.gain.linearRampToValueAtTime(0, t0 + dur * 1.02);
    f.connect(v); v.connect(g.music);
    for (const iv of [0, 7, 12]) { const o = g.ctx.createOscillator(); o.type = iv === 12 ? "triangle" : "sine"; o.frequency.value = mtof(m + iv); o.connect(f); o.start(t0); o.stop(t0 + dur * 1.02 + .1); }
  }

  private osc(g: Graph, type: OscillatorType, f: number, t0: number, dur: number, gain: number, dest: AudioNode, attack = .005): OscillatorNode {
    const o = g.ctx.createOscillator(); const v = g.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(gain, t0 + attack); v.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(v); v.connect(dest); o.start(t0); o.stop(t0 + dur + .05);
    return o;
  }

  private noiseHit(g: Graph, t0: number, dur: number, gain: number, ft: BiquadFilterType, ff: number, dest: AudioNode): void {
    const s = g.ctx.createBufferSource(); s.buffer = g.noise;
    const f = g.ctx.createBiquadFilter(); f.type = ft; f.frequency.value = ff; const v = g.ctx.createGain();
    v.gain.setValueAtTime(gain, t0); v.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(f); f.connect(v); v.connect(dest); s.start(t0, Math.random() * .5); s.stop(t0 + dur + .02);
  }

  /* ---- efektler ---- */
  private fx(fn: (g: Graph, t: number) => void): void {
    if (!S().sfx || !this.ensure() || !this.g) return;
    try { fn(this.g, this.g.ctx.currentTime + .01); } catch { /* ses kritik değil */ }
  }
  correct(combo = 0): void { this.fx((g, t) => { const base = 72 + Math.min(combo, 12); this.osc(g, "triangle", mtof(base), t, .18, .22, g.sfx); this.osc(g, "triangle", mtof(base + 7), t + .08, .3, .2, g.sfx); this.osc(g, "sine", mtof(base + 19), t + .08, .25, .06, g.sfx); }); }
  wrong(): void { this.fx((g, t) => { const o = this.osc(g, "sawtooth", 150, t, .28, .16, g.sfx); o.frequency.linearRampToValueAtTime(85, t + .25); this.osc(g, "square", 75, t, .22, .06, g.sfx); }); }
  heart(): void { this.fx((g, t) => { this.noiseHit(g, t, .25, .25, "bandpass", 900, g.sfx); const o = this.osc(g, "sine", 520, t + .05, .45, .2, g.sfx); o.frequency.exponentialRampToValueAtTime(110, t + .45); }); }
  fanfare(): void { this.fx((g, t) => { [0, 4, 7, 12].forEach((n, i) => this.osc(g, "square", mtof(67 + n), t + i * .11, .22, .09, g.sfx)); [0, 4, 7].forEach(n => this.osc(g, "triangle", mtof(79 + n), t + .48, .9, .1, g.sfx)); }); }
  tick(i = 0): void { this.fx((g, t) => this.osc(g, "square", 1400 + i * 60, t, .03, .05, g.sfx)); }
  flip(): void { this.fx((g, t) => this.noiseHit(g, t, .18, .12, "highpass", 2500, g.sfx)); }
  click(): void { this.fx((g, t) => { this.osc(g, "triangle", 1250, t, .045, .07, g.sfx); this.noiseHit(g, t, .015, .03, "highpass", 5000, g.sfx); }); }
  unlock(): void { this.fx((g, t) => { [0, 5, 9, 12, 17].forEach((n, i) => this.osc(g, "triangle", mtof(72 + n), t + i * .07, .25, .12, g.sfx)); }); }
}

export const Sound = new SoundEngine();
