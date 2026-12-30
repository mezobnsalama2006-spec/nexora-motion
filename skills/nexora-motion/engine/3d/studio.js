// 3D side of the kit: one stage, one or more cartoon people, ready places and lights. Drawn into the 2D film with k.stage(S).
import * as THREE from 'three';
import { makeStage } from './world.js';
import * as C from './character.js';
import * as SET from './set.js';
import * as SEA from './sea.js';
import * as PLACES from './places.js';
export { THREE, SET, SEA, PLACES };
export { P as pose, run, track, lerpP, base, V } from './character.js';

const V = C.V;
/** light and sky: a,b,c = sky from top to horizon; s,si = sun colour and strength; d = sun direction; h = fill light; f = fog [colour, near, far] */
export const LOOKS = {
  day: { a: 0x1f74c8, b: 0x4aa6e4, c: 0x9ad6f4, s: 0xfff2dc, si: 3.2, d: [.5, .9, .75], h: 1.1, env: [0x3f8fd8, 0xc6e2f2, 0x7a8a60], ei: .65, f: [0x9ad6f4, 330, 1330], cloud: .2 },
  japan: { a: 0x3f94dc, b: 0x9accf0, c: 0xffe6ea, s: 0xfff0dc, si: 3, d: [.6, .75, .7], h: .85, env: [0x6fb0ea, 0xffe0ea, 0x6a7a4a], ei: .62, f: [0xdfe9f2, 45, 420], cloud: .3 },
  paris: { a: 0x141d52, b: 0x4a4a92, c: 0xf09a78, s: 0xffc8a0, si: 1.25, d: [.5, .7, .9], h: .5, env: [0x1a2a6a, 0xe08a70, 0x2a2430], ei: 1, f: [0x8a6a8a, 40, 330], cloud: .35 },
  giza: { a: 0x2f86cc, b: 0x8cc4e4, c: 0xffe8c0, s: 0xffe0b0, si: 3.5, d: [.75, .7, .55], h: .7, env: [0x5aa0dc, 0xffe2b0, 0xb08850], ei: .6, f: [0xf0dcb8, 50, 420], cloud: .12 },
  studio: { flat: 0x17152b, s: 0xfff1e0, si: 3, d: [.55, .8, .8], h: .55, env: [0x5a55b8, 0x8f86d8, 0x2a2550], ei: .75, f: null },
};
export function studio(W, H) {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const S = makeStage(canvas, W, H), { scene, cam, sun, hemi, rim } = S; cam.near = .05; cam.far = 2600;
  const sky = SET.sky(0x1488bd, 0x4fb9da, 0xbfe8f0); sky.scale.setScalar(4); scene.add(sky);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x17152b, roughness: .8 })); floor.receiveShadow = true; scene.add(floor);
  const envs = {}, places = {}, ticks = {};
  const place = name => places[name] ??= (() => {
    let o = new THREE.Group(); const put = x => { o.add(x.o ?? x.g ?? x); return x; };
    if (name === 'japan') { put(PLACES.japan()); const p = put(PLACES.petals()); ticks[name] = t => p.set(t); }
    if (name === 'paris') { const p = put(PLACES.paris()); ticks[name] = t => p.set(t); }
    if (name === 'giza') { put(PLACES.giza()); for (const [x, z, r] of [[-2.6, -5.5, 0], [3.4, -9, 2]]) { const p = put(SEA.palm()); p.position.set(x, 0, z); p.rotation.y = r; p.scale.setScalar(1.55); } }
    if (name === 'day') { const l = put(PLACES.land()), c = put(PLACES.clouds()); ticks[name] = (t, alt = 70) => { l.position.set(6, -alt, -4); c.g.position.set(0, -26, 0); c.set(t * .62, 90, 30); }; }
    scene.add(o); return o;
  })();
  let color = null;
  return Object.assign(S, {
    canvas, floor, sky,
    /** build places before the first frame */
    prepare(...names) { names.forEach(n => { if (n !== 'studio') place(n); }); },
    person(o) { const c = C.makeCharacter(o); scene.add(c.root); return c; },
    /** choose where we are; color only for 'studio' */
    go(name, t = 0, { alt, floorColor } = {}) {
      const L = LOOKS[name]; for (const n in places) places[n].visible = n === name; floor.visible = name === 'studio'; sky.visible = !L.flat; if (name !== 'studio') place(name);
      ticks[name]?.(t, alt); color = floorColor ?? L.flat; scene.background = L.flat ? new THREE.Color(color) : null; if (L.flat) floor.material.color.set(color);
      scene.fog = L.f ? new THREE.Fog(...L.f) : new THREE.Fog(color, 9, 26); scene.environment = envs[name] ??= S.env(...L.env); scene.environmentIntensity = L.ei;
      sun.color.set(L.s); sun.intensity = L.si; hemi.intensity = L.h; rim.intensity = L.flat ? 2.2 : 1.1; const u = sky.material.uniforms; if (!L.flat) { u.a.value.set(L.a); u.b.value.set(L.b); u.c.value.set(L.c); u.cl.value = L.cloud; u.T.value = t; }
      S.dir = V(...L.d);
    },
    /** camera from `at` looking to `to`, metres; people are about 1.8 high */
    look(at, to, fov = 34, roll = 0, { shadow = 4, centre = [0, .8, 0] } = {}) { cam.up.set(0, 1, 0); cam.position.set(...at); cam.lookAt(...to); cam.rotateZ(roll); cam.fov = fov; cam.updateProjectionMatrix(); S.aim(V(...centre), S.dir, shadow); },
    /** screen pixel of a world point, for 2D labels */
    screen(x, y, z) { cam.updateMatrixWorld(); const p = V(x, y, z).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; },
  });
}
