---
name: nexora-motion
description: Make Arabic-first motion graphics videos in code (vertical ads, offers, price drops, cartoon dialogues, 3D cartoon people, explainers) with animated text, characters, sound effects and music. Use when the user asks for a motion graphics video, promo, reel, animated ad or cartoon dialogue. Also for Arabic requests such as اعمل فيديو موشن جرافيك, اعمل إعلان متحرك, ريلز, حوار كرتون, شخصية 3D. Not for cutting or converting footage the user already has.
---

# Nexora Motion

A film is one file, `film.js`: a list of scenes, each a function that paints a frame. The engine renders it in a browser and adds sound. `ENGINE` below is `<base directory of this skill>/engine/cli.mjs`.

## Before the first film
- Needs Node 20+, ffmpeg, and Chrome or Edge. Check with `node -v` and `ffmpeg -version`; if one is missing, tell the user how to install it.
- Once: `npm install --prefix "<base directory of this skill>"`.

## Workflow
1. **Brief.** You need: what is offered, the real price or facts, the one action the viewer takes, brand name and colours. Ask once, only for what is missing. Never invent a price, discount, number of customers or guarantee.
2. **Script.** Write the spoken or on-screen lines first, in the audience's dialect. One idea per scene, 12-25 seconds in total.
3. **Start.** `node ENGINE new offer <folder>` or `new dialogue <folder>` or `new person3d <folder>`, in the user's project. Rewrite the scenes for the brief; the template is a starting point, not the look of every film.
4. **Voice (optional).** The user gives an audio file, or you use a voice tool they already have. Put it beside `film.js`, set `voice` and `voiceAt`, run `node ENGINE pauses <file>` and move every scene and sound to the real speech times. Without a voice, the text alone must tell the story.
5. **Look.** `node ENGINE sheet <folder>` writes 12 frames to `out/sheet.jpg`; open it and look. Then `stills <folder> 3.2 7.5` for close checks, always including the first frame and the frames just after each scene change. Fix overlaps, cut-off text and anything reported outside the safe area.
6. **Render.** `node ENGINE render <folder>` writes `out/<folder>.mp4` (30 fps, H.264, bt709). Check that it has the right length, look at frames of the finished file, then give the user the path.

## What makes it work
- **First second:** the hook is readable on frame 0, big, and about the viewer's problem. No logo intro.
- **Something changes every 1-2 seconds:** new word, colour world, camera move or character reaction. Change the background colour between scenes.
- **Few words, very big:** 2-4 words a line, 90-200 px on a 1080-wide frame. If it needs 40 px, cut words.
- **Words land with the voice**, and every entrance has a sound at the same time. Leave some silence; not every element needs one.
- **One clear price, one clear action** at the end ("ابعت كلمة ..."), on screen for at least 2.5 seconds.
- **Phone safe area:** apps cover the top and bottom of the screen. Keep text and logos inside; the engine warns you.
- **Pick 3-5 colours** for the film: a dark, a light, a main and a hot one for the offer.
- Do not use other companies' logos, characters or music unless the user has the right to. The user's own logo goes in `images`.

## film.js
```js
export default {
  size: [1080, 1920],            // default; [1080, 1080] and [1920, 1080] work too
  duration: 15,
  music: { bpm: 110, mood: 'bright', from: 0 },   // bright | calm | tense, or false
  voice: 'voice.mp3', voiceAt: .3,                // optional
  images: { logo: 'logo.png' },                   // optional
  font: 'my.ttf',                                 // optional, Cairo by default
  sfx: [[1.2, 'pop'], [3, 'whoosh', .7]],         // [film second, name, volume]
  captions: [[.3, 1.8, 'السطر الأول']],            // optional [from, to, text] in film seconds
  scenes: [{ at: 0, draw(k, u) { /* u = seconds since this scene began */ } },
           { at: 3, in: 'iris', draw(k, u) {} }],
};
```
`in` (how a scene enters, 0.38 s): `up`, `side`, `iris`, `slant`, `zoom`. The previous scene keeps running under it.
Sounds: `pop click whoosh thump ding sparkle riser buzz type step boom shutter`. A riser lasts 1 s and leads into the hit.
`film.js` is also loaded by Node for the sound, so touch no browser objects outside `draw`. Use only `k.t`, `k.u` and `k.hash(i)`, never `Math.random()` or `Date`: frames are drawn in parallel.

### k
| | |
|---|---|
| `pop(at, d)`, `move(at, d)` | 0 to 1 with overshoot / smooth; `at` counts from the scene start |
| `typed(text, at, d)`, `count(from, to, at, d)` | typing text, running number |
| `bg(color, dots)` | background, with moving dots if a second colour is given |
| `text(s, x, y, size, {color, weight, align, max, scale, rot, alpha})` | centred text, direction found from the letters |
| `pill(s, x, y, size, {fill, color, scale})`, `box(x, y, w, h, {r, fill, stroke, shadow})` | x,y is the centre |
| `bubble([lines], x, y, {size, side, fill, color, scale})` | speech bubble |
| `person(x, y, scale, {hair, hairColor, skin, shirt, headphones, mood, mouth, look, wave})` | hair `short` `long` `scarf`; mood `happy` `sad` `wow`; x,y is the chin; the body reaches 460 px below, so hide its edge with `floor(y, color)` |
| `talk(a, b)` | mouth value between two scene seconds; follows the voice file when there is one |
| `phone(x, y, w, (w, h) => {})`, `image(name, x, y, w, {r, scale})` | phone screen, picture |
| `floor(y, color)` | ground from y to the bottom of the frame |
| `burst(x, y, at, colors)`, `strike(x, y, w, at)` | confetti, crossing out an old price |
| `at(x, y, fn, scale, rot, alpha)` | draw a group with its own origin |
| `x` | the plain canvas 2D context, for anything else |

| `stage(S, alpha)` | paints the 3D stage (below) over the frame; draw words after it |

### 3D people and places
Start from `templates/person3d/film.js`. Build everything once in `async load()`, then in each scene: choose a place, pose the person, aim the camera, paint.
```js
let S, me, N;
export default {
  async load() {
    N = await import('nexora-3d');              // only inside load(): Node also reads this file
    S = N.studio(1080, 1920);                   // same size as the film
    S.prepare('giza', 'japan');                 // places used in this film
    me = S.person({ hair: 'curly', topColor: 0x0f9d8a, skinColor: 0xd79b72, hairColor: 0x21120c, shoeColor: 0x5b3418 });
  },
  scenes: [{ at: 0, draw(k, u) {
    S.go('giza', k.t);
    me.pose(N.pose({ ...N.run(u * 2.4), mouth: [k.talk(0, 2), .6, 1, .35] }));
    S.look([.3, 1.1, 4.2], [0, 1.4, 0], 36);    // camera, target, lens angle
    k.stage(S); k.pill('الأهرامات', 540, 380, 110);
  } }],
};
```
- **Person:** `hair` `curly` `long` `none`; `beard: 0` adds a beard; `headphones: 0xff5a12` adds headphones in that colour; `badge` takes a three.js texture for a chest logo. About 1.8 m tall, standing at 0,0,0, facing the camera (+z); `L` is on the right of the frame.
- **Places:** `studio` (flat colour: `S.go('studio', k.t, { floorColor: 0x007a70 })`), `giza`, `paris`, `japan`, `day` (high in the air above fields; `{ alt: 60 }` is the height). `S.screen(x, y, z)` gives the pixel of a 3D point, for labels.
- **Pose:** give `N.pose({...})` only what differs from standing. `handL: [x, y, z, elbowX, elbowY, elbowZ]` and `footL: [x, y, z, pitch, turn]` in metres (hands hang at y .84, shoulders 1.4, above the head 1.75); `hsL` hand shape `relax open fist point grip hold`; `head`, `chest`, `spine` `[nod, turn, tilt]` in radians; `yaw` turns the body, `pos` moves it, `rot: [1.28, 0, 0]` lays it flat to fly; `mouth: [open, width, teeth, smile]`, `brow: [height, angle]`, `look: [x, y]`, `blink`, `wide`; `shades: true`.
- `N.run(cycles, { stride })` is a run cycle (`stride: .2` walks); `N.lerpP(a, b, x)` and `N.track([[0, a], [.4, b]], u)` move between poses. Give a `step` sound to each foot, a `boom` to each landing.
- Keep the head below the words: aim the camera target near 1.6 for a close shot, 1.15 for the full body. `N.THREE` is three.js, for your own objects: `S.scene.add(...)`, animated from `k.t` only.
- 3D frames take longer: check `stills` before `render`.

For a new kind of object, draw it with `k.x` in the film. Keep the engine files unchanged.
