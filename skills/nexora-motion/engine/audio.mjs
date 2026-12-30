// Music and sound effects made from sine waves and noise: no samples, nothing to license.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
export const SR = 44100;
const TAU = Math.PI * 2, hz = n => 440 * 2 ** ((n - 69) / 12);
let seed = 7; const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
const make = (d, f) => Float32Array.from({ length: Math.round(d * SR) }, (_, i) => f(i / SR));
const low = (a, cut) => { const k = Math.exp(-TAU * cut / SR); let y = 0; return a.map(v => (y = (1 - k) * v + k * y)); };
const high = (a, cut) => { const l = low(a, cut); return a.map((v, i) => v - l[i]); };
const sweep = (d, from, to, fall) => { let p = 0; return make(d, t => { p += TAU * (to + (from - to) * Math.exp(-t / fall)) / SR; return Math.sin(p); }); };
const shape = (a, f) => a.map((v, i) => v * f(i / SR, a.length / SR));
const bell = (f, d) => make(d, t => (Math.sin(TAU * f * t) + .4 * Math.sin(TAU * f * 2.01 * t) * Math.exp(-t * 9)) * Math.exp(-t * 4 / d) * Math.min(1, t / .003));

export const SFX = {
  pop: () => shape(sweep(.13, 420, 1150, .05), t => Math.exp(-t * 30) * Math.min(1, t / .002)),
  click: () => shape(high(make(.03, noise), 2000), t => Math.exp(-t * 260)),
  whoosh: () => shape(low(high(make(.45, noise), 350), 2600), (t, d) => Math.sin(Math.PI * t / d) ** 2 * 2.4),
  thump: () => shape(sweep(.7, 170, 48, .04), t => Math.exp(-t * 6)),
  ding: () => { const a = bell(1319, 1), b = bell(1976, 1); return a.map((v, i) => .6 * v + .4 * b[i]); },
  sparkle: () => { const o = new Float32Array(SR); [2637, 3136, 3951, 5274].forEach((f, j) => bell(f, .6).forEach((v, i) => { const q = i + Math.round(j * .07 * SR); if (q < SR) o[q] += v * .3; })); return o; },
  riser: () => { let p = 0; return make(1, t => { p += TAU * (180 + 1500 * t * t) / SR; return (.4 * Math.sin(p) + .5 * noise()) * t ** 2.5; }); },
  buzz: () => low(make(.4, t => (Math.sin(TAU * 140 * t) > 0 ? .6 : -.6) * (Math.floor(t / .11) % 2 ? 0 : 1)), 1700),
  step: () => { const n = low(make(.12, noise), 900); return shape(sweep(.12, 210, 70, .02), t => Math.exp(-t * 38)).map((v, i) => v * .8 + n[i] * Math.exp(-i / SR * 60) * 1.4); },
  boom: () => { const n = low(make(1.3, noise), 260); return shape(sweep(1.3, 120, 34, .09), t => Math.exp(-t * 3.2)).map((v, i) => v + n[i] * Math.exp(-i / SR * 5) * 1.6); },
  shutter: () => { const o = new Float32Array(Math.round(.2 * SR)); [0, .085].forEach(d => high(shape(make(.05, noise), t => Math.exp(-t * 90)), 900).forEach((v, i) => { o[Math.round(d * SR) + i] += v; })); return o; },
  type: () => { const o = new Float32Array(Math.round(.8 * SR)); for (let j = 0; j < 14; j++) { const s = Math.round((j * .055 + .01 * (noise() + 1)) * SR); SFX.click().forEach((v, i) => { if (s + i < o.length) o[s + i] += v * .7; }); } return o; },
};
const CHORDS = { bright: [[48, 60, 64, 67], [45, 60, 64, 69], [41, 57, 60, 65], [43, 59, 62, 67]], calm: [[41, 60, 64, 69], [48, 59, 64, 67], [45, 60, 64, 67], [43, 58, 62, 67]], tense: [[45, 57, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [40, 56, 59, 64]] };

export function decode(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 2 ** 30 });
  if (r.status !== 0) throw new Error('ffmpeg could not read ' + file + '\n' + r.stderr);
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length & ~3)));
}
/** voice loudness per video frame, 0..1, for moving mouths */
export function levels(file, at, duration, fps = 30) {
  const v = decode(file), n = SR / fps, o = Array(Math.ceil(duration * fps) + 1).fill(0); let max = 1e-6;
  o.forEach((_, f) => { let e = 0; const s = Math.round((f / fps - at) * SR); for (let i = s; i < s + n; i++) e += (v[i] ?? 0) ** 2; max = Math.max(max, o[f] = Math.sqrt(e / n)); });
  return o.map(e => +Math.min(1, e / max * 1.5).toFixed(3));
}
export function mix(film, voiceFile, out) {
  const N = Math.round(film.duration * SR), M = new Float32Array(N), F = new Float32Array(N), V = new Float32Array(N);
  const add = (b, a, at, g) => { const s = Math.round(at * SR); for (let i = Math.max(0, -s); i < a.length && s + i < N; i++) b[s + i] += a[i] * g; };
  if (film.music !== false) {
    const { bpm = 108, mood = 'bright', from = 0 } = film.music ?? {}, B = 60 / bpm, C = CHORDS[mood]; if (!C) throw new Error('music.mood must be one of ' + Object.keys(CHORDS));
    for (let q = 0; from + q * B < film.duration; q++) {
      const t = from + q * B, [b, ...c] = C[(q >> 2) % 4];
      if (q % 4 === 0) add(M, low(shape(make(B * 4.1, s => c.reduce((a, n) => a + ((s * hz(n)) % 1) + ((s * hz(n) * 1.004) % 1) - 1, 0) / 3), (s, d) => Math.min(1, s / .3, (d - s) / .3)), 850), t, .2);
      if (q >= 4) { add(M, shape(sweep(.3, 170, 46, .025), s => Math.exp(-s * 9)), t, .55); add(M, shape(high(make(.05, noise), 7000), s => Math.exp(-s * 80)), t + B / 2, .1); }
      if (q % 2 === 0) add(M, low(make(B * .9, s => Math.sin(TAU * hz(b - 12) * s) * Math.exp(-s * 3) * Math.min(1, s / .005)), 500), t, .5);
      for (const j of [0, 1]) add(M, bell(hz(c[(q * 2 + j) % 3] + 12), .4), t + j * B / 2, .08);
    }
  }
  for (const [t, name, g = 1] of film.sfx ?? []) { if (!SFX[name]) throw new Error(`Unknown sound "${name}". Use: ${Object.keys(SFX).join(', ')}`); add(F, SFX[name](), t, g * .45); }
  if (voiceFile) { const v = high(decode(voiceFile), 75); let p = 1e-6; for (const a of v) p = Math.max(p, Math.abs(a)); add(V, v, film.voiceAt ?? 0, .85 / p); }
  let e = 0; const pcm = new Int16Array(N), k = Math.exp(-1 / (.12 * SR));
  for (let i = 0; i < N; i++) { e = Math.max(Math.abs(V[i]), e * k); const d = Math.min(1, e / .12), tail = Math.min(1, (N - i) / (.6 * SR)); pcm[i] = Math.tanh((M[i] * .75 * (1 - .65 * d) + F[i] * (1 - .35 * d) + V[i]) * 1.1) * 32000 * tail; }
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + N * 2, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(N * 2, 40);
  writeFileSync(out, Buffer.concat([h, Buffer.from(pcm.buffer)]));
}
