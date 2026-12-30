#!/usr/bin/env node
// new <template> <folder> | stills <folder> [t ...] | sheet <folder> | render <folder> | pauses <voice file>
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync, cpSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { mix, levels } from './audio.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), FPS = 30, [cmd, arg, ...rest] = process.argv.slice(2);
const die = m => { console.error(m); process.exit(1); };
const ff = a => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...a], { encoding: 'utf8' }); if (r.error) die('ffmpeg is not installed or not on PATH.'); if (r.status) die(r.stderr); };

if (cmd === 'new') {
  const list = readdirSync(path.join(ROOT, 'templates')); if (!list.includes(arg) || !rest[0]) die(`Usage: new <${list.join('|')}> <folder>`);
  if (existsSync(path.join(rest[0], 'film.js'))) die(rest[0] + ' already has a film.js; pick another folder.');
  cpSync(path.join(ROOT, 'templates', arg), rest[0], { recursive: true }); console.log('Created ' + path.resolve(rest[0], 'film.js')); process.exit();
}
if (cmd === 'pauses') { // where the voice stops and starts: the cue times of the film
  const r = spawnSync('ffmpeg', ['-i', arg ?? '', '-af', 'silencedetect=noise=-34dB:d=0.18', '-f', 'null', '-'], { encoding: 'utf8' }); if (r.status) die(r.error ? 'ffmpeg is not installed.' : 'Cannot read ' + arg);
  const s = [...r.stderr.matchAll(/silence_(start|end): (-?[\d.]+)/g)].map(m => [m[1], +m[2]]); let from = 0;
  for (const [k, t] of s) { if (k === 'start') { if (t - from > .05) console.log(`speech ${from.toFixed(2)} - ${t.toFixed(2)}`); } else from = t; if (k === 'start') from = Infinity; }
  if (from !== Infinity) console.log(`speech ${from.toFixed(2)} - end`); process.exit();
}
if (!['stills', 'sheet', 'render'].includes(cmd) || !arg) die('Commands: new, stills, sheet, render, pauses (see README)');

const DIR = path.resolve(arg); if (!existsSync(path.join(DIR, 'film.js'))) die('No film.js in ' + DIR);
const film = (await import(pathToFileURL(path.join(DIR, 'film.js')))).default, [W, H] = film.size ??= [1080, 1920];
const voice = film.voice && path.join(DIR, film.voice); if (voice && !existsSync(voice)) die('Voice file not found: ' + voice);
const LV = voice ? levels(voice, film.voiceAt ?? 0, film.duration) : null, OUT = path.join(DIR, 'out'); mkdirSync(OUT, { recursive: true });
let pw; try { pw = await import('playwright-core'); } catch { die(`Run once: npm install --prefix "${ROOT}"`); }

const HTML = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>@font-face{font-family:Film;src:url(/@font);font-weight:200 1000}body{margin:0}</style><canvas id="c" width="${W}" height="${H}"></canvas><script type="importmap">{"imports":{"three":"/@three/build/three.module.js","three/addons/":"/@three/examples/jsm/","nexora-3d":"/@engine/3d/studio.js"}}</script><script type="module">
import {Kit,draw,unsafe} from '/@kit';import film from '/film.js';film.size??=[1080,1920];
const im={};for(const [n,f] of Object.entries(film.images??{})){const i=new Image();i.src='/'+f;await i.decode();im[n]=i}
if(film.load)await film.load(im);
for(const w of [400,700,800,900])await document.fonts.load(w+' 40px Film','نص A');
const k=new Kit(document.getElementById('c').getContext('2d'),film,${JSON.stringify(LV)},im);
window.frame=(t,q)=>{draw(k,t);return[k.x.canvas.toDataURL('image/jpeg',q),k.moving?[]:unsafe(k)]};window.READY=1</script>`;
const THREE = path.join(ROOT, 'node_modules/three');
const TYPES = { '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ttf': 'font/ttf' };
const server = createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') return r.setHeader('content-type', 'text/html'), r.end(HTML);
  const f = u.startsWith('/@three/') ? path.join(THREE, u.slice(8)) : u.startsWith('/@engine/') ? path.join(ROOT, 'engine', u.slice(9)) : u === '/@kit' ? path.join(ROOT, 'engine/kit.js') : u === '/@font' ? (film.font ? path.join(DIR, film.font) : path.join(ROOT, 'fonts/Cairo.ttf')) : path.join(DIR, u);
  if ((!f.startsWith(THREE + path.sep) && !f.startsWith(DIR + path.sep) && !f.startsWith(ROOT + path.sep)) || !existsSync(f)) return r.statusCode = 404, r.end();
  r.setHeader('content-type', TYPES[path.extname(f).toLowerCase()] ?? 'application/octet-stream'); r.end(readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
let browser; for (const channel of ['chrome', 'msedge', undefined]) try { browser = await pw.chromium.launch({ channel, args: film.load ? ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : [] }); break; } catch { }
if (!browser) die('No browser found. Install Chrome or Edge, or run: npx playwright-core install chromium');
const open = async () => { const p = await browser.newPage(); p.on('pageerror', e => die('Error in film.js: ' + e.message)); p.on('console', m => m.type() === 'error' && console.error(m.text())); await p.goto(`http://127.0.0.1:${server.address().port}/`); await p.waitForFunction(() => window.READY, null, { timeout: 120000 }); return p; };
const shot = async (p, t, q = .95) => { const [d, bad] = await p.evaluate(([t, q]) => window.frame(t, q), [t, q]); return [Buffer.from(d.slice(23), 'base64'), bad]; };
const warn = new Map(), note = (t, bad) => bad.forEach(b => { const k = b.split('" ')[0]; if (!warn.has(k)) warn.set(k, `${t.toFixed(2)}s ${b}`); });

if (cmd !== 'render') {
  const p = await open(), T = cmd === 'stills' && rest.length ? rest.map(Number) : Array.from({ length: 12 }, (_, i) => +(film.duration * (i + .5) / 12).toFixed(2)), files = [];
  for (const t of T) { const [b, bad] = await shot(p, t); note(t, bad); const f = path.join(OUT, `still-${t}.jpg`); writeFileSync(f, b); files.push(f); }
  if (cmd === 'sheet') { const c = Math.ceil(T.length / 2), w = H > W ? 300 : 480; ff([...files.flatMap(f => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}]scale=${w}:-2[s${i}]`).join(';') + ';' + files.map((_, i) => `[s${i}]`).join('') + `xstack=inputs=${T.length}:layout=` + T.map((_, i) => [Array(i % c).fill('w0').join('+') || '0', i < c ? '0' : 'h0'].join('_')).join('|'), '-frames:v', '1', path.join(OUT, 'sheet.jpg')]); files.forEach(f => rmSync(f)); console.log('Frames at ' + T.join(', ') + ' s\n' + path.join(OUT, 'sheet.jpg')); }
  else console.log(files.join('\n'));
} else {
  const n = Math.round(film.duration * FPS), wav = path.join(OUT, 'mix.wav'), mp4 = path.join(OUT, path.basename(DIR) + '.mp4'); mix(film, voice, wav);
  const enc = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-i', wav, '-vf', 'scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '192k', '-t', String(film.duration), '-movflags', '+faststart', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  enc.on('error', () => die('ffmpeg is not installed or not on PATH.')); const done = new Promise(r => enc.on('close', r));
  const PAGES = +process.env.PAGES || (film.load ? 3 : 4), pages = await Promise.all(Array.from({ length: PAGES }, open)), start = Date.now();
  for (let i = 0; i < n; i += PAGES) { const got = await Promise.all(pages.map((p, j) => i + j < n ? shot(p, (i + j) / FPS) : null)); for (const [j, g] of got.entries()) if (g) { note((i + j) / FPS, g[1]); if (!enc.stdin.write(g[0])) await new Promise(r => enc.stdin.once('drain', r)); } if (i % 120 < PAGES) console.log(`${i}/${n} frames`); }
  enc.stdin.end(); if (await done) die('ffmpeg failed'); rmSync(wav); console.log(`${mp4}\n${film.duration} s, ${W}x${H}, made in ${Math.round((Date.now() - start) / 1000)} s`);
}
console.log(warn.size ? 'OUTSIDE THE PHONE SAFE AREA:\n' + [...warn.values()].join('\n') : 'Safe area: all texts inside.');
await browser.close(); server.close();
