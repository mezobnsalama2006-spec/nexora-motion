// node analyze.mjs video.mp4 [out-folder]  ->  frames of the opening, a contact sheet of the whole video and measured numbers. Needs ffmpeg, no packages.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';

const [, , file, dir = 'hook-' + basename(file ?? '').replace(/\.[^.]+$/, '')] = process.argv;
if (!file || !existsSync(file)) { console.error('Usage: node analyze.mjs video.mp4 [out-folder]'); process.exit(1); }
const run = (cmd, a) => { const r = spawnSync(cmd, a, { maxBuffer: 2 ** 30 }); if (r.error) { console.error(cmd + ' is missing. Install ffmpeg first: https://ffmpeg.org/download.html'); process.exit(1); } return r; };
const ff = a => { const r = run('ffmpeg', ['-hide_banner', '-nostdin', ...a]); if (r.status) { console.error(String(r.stderr).split('\n').slice(-4).join('\n')); process.exit(1); } return r; };

const info = JSON.parse(String(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height,r_frame_rate:stream_side_data=rotation', '-of', 'json', file]).stdout) || '{}');
const v = info.streams?.find(s => s.codec_type === 'video'), hasSound = !!info.streams?.some(s => s.codec_type === 'audio'), D = +info.format?.duration;
if (!v || !D) { console.error('Not a readable video: ' + file); process.exit(1); }
mkdirSync(dir, { recursive: true });
const r2 = n => Math.round(n * 100) / 100, sideways = Math.abs(v.side_data_list?.find(s => 'rotation' in s)?.rotation ?? 0) % 180 === 90, [W, H] = sideways ? [v.height, v.width] : [v.width, v.height];

// 1) pictures: every quarter second of the first 3 s, then 12 moments of the whole video
const box = 'scale=300:534:force_original_aspect_ratio=decrease,pad=300:534:(ow-iw)/2:(oh-ih)/2';
ff(['-y', '-v', 'error', '-t', '3', '-i', file, '-vf', `fps=4,${box},tile=6x2:padding=6`, '-frames:v', '1', join(dir, 'opening.jpg')]);
ff(['-y', '-v', 'error', '-i', file, '-vf', `fps=${12 / D},${box},tile=6x2:padding=6`, '-frames:v', '1', join(dir, 'whole.jpg')]);
ff(['-y', '-v', 'error', '-i', file, '-frames:v', '1', join(dir, 'first-frame.jpg')]);

// 2) movement: mean change between grey 64x64 pictures, 10 a second
const px = ff(['-v', 'error', '-i', file, '-vf', 'fps=10,scale=64:64,format=gray', '-f', 'rawvideo', '-']).stdout, n = px.length / 4096 | 0, move = [];
for (let i = 1; i < n; i++) { let s = 0; for (let j = 0; j < 4096; j++) s += Math.abs(px[i * 4096 + j] - px[(i - 1) * 4096 + j]); move.push(s / 4096 / 2.55); }
const per = (a, f) => Array.from({ length: Math.ceil(D) }, (_, i) => a.slice(i * f, i * f + f)).filter(x => x.length).map(x => r2(x.reduce((p, q) => p + q, 0) / x.length));
const cuts = move.map((m, i) => [m, (i + 1) / 10]).filter(([m]) => m > 14).map(([, t]) => t).filter((t, i, a) => !i || t - a[i - 1] > .25);
const firstMove = move.findIndex(m => m > 1.2), still = []; for (let i = 0, a = -1; i <= move.length; i++) { if (i < move.length && move[i] < .5) { if (a < 0) a = i; } else if (a >= 0) { if (i - a >= 15) still.push(`${a / 10}-${i / 10}s`); a = -1; } }

// 3) sound
let sound = { track: false };
if (hasSound) {
  const raw = ff(['-v', 'error', '-i', file, '-ac', '1', '-ar', '16000', '-f', 's16le', '-']).stdout, a = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + (raw.length & ~1))), rms = [];
  for (let i = 0; i + 1600 <= a.length; i += 1600) { let s = 0; for (let j = i; j < i + 1600; j++) s += (a[j] / 32768) ** 2; rms.push(20 * Math.log10(Math.sqrt(s / 1600) + 1e-6)); }
  const at = rms.findIndex(d => d > -38); sound = { track: true, startsAtSecond: at < 0 ? null : at / 10, loudnessPerSecond_dB: per(rms, 10).map(Math.round) };
}
const report = { video: basename(file), seconds: r2(D), size: `${W}x${H}`, shape: H > W * 1.6 ? 'vertical 9:16' : H > W ? 'vertical, not 9:16' : 'not vertical', firstMovementAtSecond: firstMove < 0 ? null : (firstMove + 1) / 10, movementPerSecond: per(move, 10), hardCutsAtSeconds: cuts, secondsPerCut: cuts.length ? r2(D / (cuts.length + 1)) : null, frozenStretches: still, sound };
writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1)); console.log(`\nLook at: ${join(dir, 'first-frame.jpg')}, ${join(dir, 'opening.jpg')}, ${join(dir, 'whole.jpg')}`);
