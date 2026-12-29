// Karakter utama: mesh tunggal dengan 13 tulang, warna dan kekasaran per titik.
import { loadData } from './data.js';
import * as T from 'three';
import { lite, SHADE } from './lite.js';
export async function loadBoy(base = 'boy/') {
  const [m, buf] = await Promise.all([fetch(base + 'boy.json').then(r => r.json()), loadData(base + 'boy-data.json')]);
  const n = m.v, g = new T.BufferGeometry(); let o = 0;
  const take = (C, k) => { const a = new C(buf, o, n * k); o += a.byteLength; return a; };
  g.setAttribute('position', new T.BufferAttribute(take(Float32Array, 3), 3));
  const n4 = take(Int8Array, 4);
  g.setAttribute('normal', new T.BufferAttribute(n4, 4, true));
  g.setAttribute('col', new T.BufferAttribute(take(Uint8Array, 4), 4, true));
  g.setAttribute('skinIndex', new T.BufferAttribute(take(Uint8Array, 4), 4));
  g.setAttribute('skinWeight', new T.BufferAttribute(take(Uint8Array, 4), 4, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(buf, o, m.i), 1));
  const mat = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 col;varying vec4 vCol;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCol=col;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCol;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb=vCol.rgb*vCol.rgb;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vCol.a;')
      // cahaya tembus kulit tipis (telinga, jari) dan kilau kain di tepi
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=diffuseColor.rgb*rim*(vCol.a<.52?.22:.12);');
  };
  const bones = [], B = {};
  m.bones.forEach(([name, p, par]) => { const b = new T.Bone(); b.name = name; const q = par < 0 ? [0, 0, 0] : m.bones[par][1]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (par >= 0) bones[par].add(b); bones.push(b); B[name] = b; });
  const mesh = new T.SkinnedMesh(g, mat); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones)); mesh.receiveShadow = true; SHADE.cast(mesh); mesh.frustumCulled = false; const LG = lite(g, .016, true), sm = new T.SkinnedMesh(lite(g, .035), SHADE.mat); mesh.add(sm); sm.updateMatrixWorld(true); sm.bind(mesh.skeleton, mesh.bindMatrix); sm.frustumCulled = false; SHADE.add(sm, mesh);
  const root = new T.Group(); root.add(mesh); root.scale.setScalar(1.12);
  const hipY = B.hips.position.y; let ph = 0, amt = 0, run = 0, sit = 0, time = 0;
  const act = { reach: 0 };
  // speed: m/detik; sitting: 0..1
  function animate(dt, speed, sitting = 0) {
    time += dt; amt += (Math.min(1, speed / 1.2) - amt) * Math.min(1, dt * 9); run += (T.MathUtils.clamp((speed - 2.2) / 2, 0, 1) - run) * Math.min(1, dt * 7); sit += (sitting - sit) * Math.min(1, dt * 8);
    ph += dt * (speed < .05 ? 0 : 3.2 + speed * 2.05);
    const s = Math.sin(ph), c = Math.cos(ph), A = amt * (1 - sit), sw = (.52 + .35 * run) * A, br = Math.sin(time * 1.9);
    B.hips.position.y = hipY - (.012 + .018 * run) * A + Math.abs(c) * (.018 + .03 * run) * A - sit * .10; B.hips.rotation.set(.05 * A + .16 * run * A, s * .10 * A, c * .035 * A);
    B.spine.rotation.set(.02 * br * (1 - A) * .5 + .06 * run, -s * .20 * A, -c * .03 * A); B.head.rotation.set(-.10 * run * A + .015 * br, s * .08 * A + Math.sin(time * .6) * .16 * (1 - A) * (1 - sit), 0);
    for (const [k, q] of [['L', 1], ['R', -1]]) {
      const sq = s * q, cq = c * q;
      B['thigh' + k].rotation.set(-sq * sw - .12 * run * A - sit * 1.45, 0, sit * q * .12);
      B['shin' + k].rotation.set(Math.max(0, cq * .85 + .12) * (.75 + .75 * run) * A + sit * 1.25, 0, 0);
      B['foot' + k].rotation.set((sq * .22 - Math.max(0, cq) * .25) * A, 0, 0);
      B['arm' + k].rotation.set(sq * (.55 + .35 * run) * A - sit * .95 - (k === 'R' ? act.reach * 1.2 : 0), 0, -q * (.10 * (1 - A) + .02 * br * (1 - A)) + q * run * .12 * A);
      B['fore' + k].rotation.set(-(.20 + 1.15 * run) * A - .12 - sit * .55, 0, 0);
    }
  }
  animate(0, 0);
  return { root, mesh, full: g, B, animate, act, detail(full) { const w = full ? g : this.lod || LG; if (mesh.geometry !== w) mesh.geometry = w; }, update() { mesh.skeleton.update(); } };
}
