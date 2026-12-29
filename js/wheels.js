// Pilihan velg dan ban, dibentuk langsung di sini. Poros roda = sumbu x, muka luar = +x.
import * as T from 'three';
const C = h => { const c = new T.Color(h); return [Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b)]; };
class B {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; }
  add(g, col, rough, metal, mat) { if (mat) g.applyMatrix4(mat); const o = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, q = C(col); for (let k = 0; k < P.count; k++) { this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k)); this.c.push(...q, rough); this.m.push(metal, 0, 0, 1); } if (g.index) for (const k of g.index.array) this.i.push(k + o); else for (let k = 0; k < P.count; k++) this.i.push(k + o); }
  // profil [x, jari-jari] diputar mengelilingi sumbu x
  lathe(pts, col, rough, metal, seg = 56) { const g = new T.LatheGeometry(pts.map(([x, r]) => new T.Vector2(r, x)), seg); g.applyMatrix4(new T.Matrix4().makeRotationZ(-Math.PI / 2)); this.add(g, col, rough, metal); }
  build() { const g = new T.BufferGeometry(), u8 = a => new Uint8Array(a.map(v => Math.round(Math.min(1, v) * 255))); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('col', new T.BufferAttribute(u8(this.c), 4, true)); g.setAttribute('mat', new T.BufferAttribute(u8(this.m), 4, true)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const bevel = (sh, d, b = .008) => new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 });
// bentuk di bidang (y,z), tebal ke arah +x
const face = x => new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(0, 1, 0), new T.Vector3(1, 0, 0)).setPosition(x, 0, 0);
export const STYLES = [
  { id: 'krom', rim: '#e8ecef', spoke: '#eef1f3', lip: '#f6f8f9', n: 5, w: .30, rough: .10, metal: 1 },
  { id: 'emas', rim: '#d99a1c', spoke: '#f0b429', lip: '#ffd769', n: 12, w: .10, rough: .18, metal: 1 },
  { id: 'merah', rim: '#1a1c1f', spoke: '#e3201b', lip: '#e3201b', n: 6, w: .22, rough: .3, metal: .3 },
  { id: 'biru', rim: '#0b2f6b', spoke: '#1f8fff', lip: '#eaf4ff', star: true, rough: .25, metal: .4 },
  { id: 'pelangi', rim: '#26282c', spoke: null, lip: '#ffffff', n: 7, w: .24, rough: .32, metal: .1 },
  { id: 'monster', rim: '#17181a', spoke: '#ffc400', lip: '#ffc400', n: 8, w: .26, rough: .35, metal: .2, big: 1.26 }];
const RB = ['#ff3b30', '#ff9500', '#ffd60a', '#34c759', '#00b5e2', '#3a62ff', '#b04cff'];
// ban bawaan tiap jenis mobil (tidak muncul di pilihan)
export const AWAL = { sport: { rim: '#3b4046', spoke: '#c9d0d5', lip: '#dfe5e9', n: 10, w: .13, rough: .22, metal: 1 }, polisi: { rim: '#24272b', spoke: '#2b2f34', lip: '#c9ced2', n: 5, w: .36, rough: .4, metal: .8 }, kota: { rim: '#8d959b', spoke: '#dfe4e7', lip: '#eef1f3', n: 7, w: .22, rough: .25, metal: 1 }, offroad: { rim: '#1b1d20', spoke: '#2a2d31', lip: '#aeb5ba', n: 8, w: .24, rough: .45, metal: .6, tapak: 1 }, baja: { rim: '#8c9399', spoke: '#c4cace', lip: '#d5dade', n: 0, rough: .38, metal: .8 }, krom2: { rim: '#c9d0d5', spoke: '#eef2f4', lip: '#ffffff', n: 0, rough: .12, metal: 1 } };
export const HEMAT = { on: false };
// o.tutup: beri alas di belakang velg (untuk ban pajangan)
export function makeWheel(s, R0, o = {}) {
  const b = new B(), L = HEMAT.on, sg = L ? 30 : 60, R = R0 * (s.big || 1), r = R * (s.big ? .56 : s.tapak ? .62 : .70), W = s.big ? .19 : .135, e = s.big ? .035 : .02, rub = '#141516', hs = R0 / .37 * (s.big ? 1.12 : 1);
  b.lathe([[-W + .02, r - .01], [-W, r + .02], [-W, R - .07], [-W + .025, R - e], [-W + .06, R], [W - .06, R], [W - .025, R - e], [W, R - .07], [W + .004, (R + r) / 2], [W, r + .02], [W - .02, r - .01]], rub, .86, 0, sg);
  for (const x of s.big || L ? [] : [-.055, 0, .055]) b.lathe([[x - .006, R + .0015], [x + .006, R + .0015]], '#050505', 1, 0, 40);
  if (!L) b.lathe([[W + .0045, (R + r) / 2 + .012], [W + .008, (R + r) / 2 + .006], [W + .0045, (R + r) / 2]], '#1f2022', .7, 0, sg);
  const nb = s.big ? 18 : s.tapak ? 26 : L ? 0 : 44; for (let k = 0; k < nb; k++) for (const q of [-1, 1]) { const T1 = s.big || s.tapak, a = (k + (q > 0 ? .5 : 0)) / nb * 6.2832, g = new T.BoxGeometry(T1 ? W * .95 : .05, T1 ? (s.big ? .07 : .034) : .012, s.big ? .075 : s.tapak ? .05 : .018), m = new T.Matrix4().makeRotationX(a).multiply(new T.Matrix4().makeTranslation(q * W * (T1 ? .52 : .72), R - (T1 ? .005 : .004), 0)).multiply(new T.Matrix4().makeRotationY(q * .35)); b.add(g, '#1d1e20', .9, 0, m); }
  b.lathe([[W, r + .014], [W + .010, r + .004], [W + .006, r - .012], [W - .02, r - .02]], s.lip, .14, s.metal, sg); b.lathe([[W - .015, r - .018], [.02, r - .045], [-W + .02, r - .03]], s.rim, .3, s.metal, sg); if (o.tutup) { b.lathe([[-.03, r - .04], [-.03, .02]], '#2a2d30', .5, .7, sg); b.lathe([[-.012, .24 * r / .26], [.006, .23 * r / .26], [.006, .05]], '#8d9296', .28, .9, sg); }
  const xf = W - (s.star ? .018 : .025), col = s.spoke || '#f3f5f7', RF = .148 * hs;
  if (s.star) { const sh = new T.Shape(); for (let k = 0; k <= 10; k++) { const a = k / 10 * 6.2832, q = k % 2 ? r * .46 : r - .015; sh[k ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } b.add(bevel(sh, .03), s.spoke, s.rough, s.metal, face(W - .06)); }
  else if (!s.n) { b.lathe([[W - .055, r - .025], [W - .035, r - .05], [W - .062, r * .74], [W - .045, RF * 1.12], [xf - .001, RF], [xf - .001, RF - .02]], s.spoke, s.rough, s.metal, sg); for (let k = 0; k < 10; k++) b.add(new T.CylinderGeometry(.021 * hs, .021 * hs, .012, 16), '#08090a', .9, 0, new T.Matrix4().makeRotationX(k / 10 * 6.2832).multiply(new T.Matrix4().makeTranslation(W - .054, (r * .74 + RF * 1.12) / 2 + .004, 0)).multiply(new T.Matrix4().makeRotationZ(Math.PI / 2 + .2))); }
  else for (let k = 0; k < s.n; k++) { const a = k / s.n * 6.2832, w = s.w * r, sh = new T.Shape(); sh.moveTo(-w * .36, .03); sh.lineTo(-w * .5, r - .02); sh.lineTo(w * .5, r - .02); sh.lineTo(w * .36, .03); b.add(bevel(sh, .028), s.spoke || RB[k], s.rough, s.metal, new T.Matrix4().makeRotationX(a).multiply(face(W - .065))); }
  // piringan tengah dengan lima dudukan baut dan tutup poros
  b.lathe([[xf - .03, RF + .004], [xf - .004, RF], [xf, RF - .006], [xf, .06 * hs]], col, s.rough, s.metal, L ? 30 : 48); b.lathe([[xf - .002, .066 * hs], [xf + .018, .062 * hs], [xf + .026, .048 * hs], [xf + .028, .0001]], s.lip, .2, s.metal, 28);
  const u = { R, xb: xf, rb: .108 * hs, hs, ph: Math.PI / 5 }; for (let k = 0; k < 5; k++) b.add(new T.CylinderGeometry(.027 * hs, .027 * hs, .002, 18), '#111315', .6, .4, new T.Matrix4().makeRotationX(k / 5 * 6.2832 + u.ph).multiply(new T.Matrix4().makeTranslation(xf + .0006, u.rb, 0)).multiply(new T.Matrix4().makeRotationZ(-Math.PI / 2)));
  const g = b.build(); Object.assign(g.userData, u); return g;
}
// letak baut untuk velg asli (muscle dan sport): dicari dari bentuk velgnya
export function ukurBaut(g, R) { if (g.userData.xb !== undefined) return g.userData; const hs = R / .37, rb = .098 * hs, m = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })), ray = new T.Raycaster(), dep = a => { ray.set(new T.Vector3(1, Math.cos(a) * rb, Math.sin(a) * rb), new T.Vector3(-1, 0, 0)); const h = ray.intersectObject(m)[0]; return h ? h.point.x : -1; }; let best = [-9, 0]; for (let p = 0; p < 12; p++) { const ph = p / 12 * Math.PI * 2 / 5; let lo = 9; for (let k = 0; k < 5; k++) lo = Math.min(lo, dep(ph + k / 5 * 6.2832)); if (lo > best[0]) best = [lo, ph]; } return Object.assign(g.userData, { xb: Math.max(best[0], .02), rb, hs, ph: best[1] }); }
const mur = (b, m) => { b.add(new T.CylinderGeometry(.0235, .0255, .006, 20), '#cfd4d8', .25, 1, m.clone().multiply(new T.Matrix4().makeTranslation(0, .003, 0))); b.add(new T.CylinderGeometry(.0185, .0205, .024, 6), '#f1f4f6', .16, 1, m.clone().multiply(new T.Matrix4().makeTranslation(0, .017, 0))); b.add(new T.CylinderGeometry(.010, .0165, .005, 6), '#f7f9fa', .16, 1, m.clone().multiply(new T.Matrix4().makeTranslation(0, .0315, 0))); };
// satu mur, poros = +x
export function makeNut() { const b = new B(); mur(b, new T.Matrix4().makeRotationZ(-Math.PI / 2)); return b.build(); }
export const titikMur = (u, k, dx = 0, o = new T.Vector3()) => { const a = k / 5 * 6.2832 + u.ph; return o.set(u.xb + dx, Math.cos(a) * u.rb, Math.sin(a) * u.rb); };
export function makeNuts(u) { const b = new B(), p = new T.Vector3(); for (let k = 0; k < 5; k++) { titikMur(u, k, 0, p); mur(b, new T.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new T.Matrix4().makeRotationZ(-Math.PI / 2)).multiply(new T.Matrix4().makeScale(u.hs, 1, u.hs))); } return b.build(); }
// poros di balik ban: cakram rem berlubang, penjepit rem, dan lima baut tanam
export function makeHub(u, R, jepit = true) { const b = new B(), h = u.hs, L = HEMAT.on, sg = L ? 28 : 56, D = Math.min(R * .60, .27), k0 = u.rb; b.lathe([[-.10, D * 1.06], [-.07, D * 1.04], [-.07, .05]], '#1a1c1f', .7, .4, sg); b.lathe([[-.045, D - .004], [-.045, D], [-.018, D], [-.016, D - .004], [-.016, .11 * h]], '#b9bfc4', .24, 1, sg); b.lathe([[-.016, k0 + .034 * h], [.022, k0 + .030 * h], [.027, k0 + .024 * h], [.027, .036 * h]], '#787f85', .42, .9, sg); b.lathe([[.026, .036 * h], [.052, .033 * h], [.058, .024 * h], [.058, .0001]], '#c8ced2', .28, 1, 26);
  const X = (a, r, x) => new T.Matrix4().makeRotationX(a).multiply(new T.Matrix4().makeTranslation(x, r, 0)).multiply(new T.Matrix4().makeRotationZ(-Math.PI / 2)); if (!L) for (let k = 0; k < 24; k++) b.add(new T.CylinderGeometry(.0065, .0065, .002, 8), '#17191b', .8, .2, X(k / 24 * 6.2832, D * (k % 3 === 0 ? .92 : k % 3 === 1 ? .82 : .72), -.0155));
  const end = u.xb + .030; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + u.ph, n = L ? 0 : 7; b.add(new T.CylinderGeometry(.0085 * h, .0085 * h, end - .024, 10), '#dfe4e7', .22, 1, X(a, k0, (end + .024) / 2)); b.add(new T.CylinderGeometry(.005 * h, .0085 * h, .006, 10), '#eef1f3', .22, 1, X(a, k0, end + .003)); for (let q = 0; q < n; q++) b.add(new T.TorusGeometry(.0085 * h, .0014, 4, 12).rotateX(Math.PI / 2), '#8b9197', .3, 1, X(a, k0, end - .004 - q * .007)); }
  if (jepit) { const s = new T.Shape(); s.absarc(0, 0, D + .022, .15, 1.15, false); s.absarc(0, 0, D * .60, 1.15, .15, true); b.add(new T.ExtrudeGeometry(s, { depth: .062, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 10 }), '#d81e12', .28, .2, face(-.062)); for (const a of [.45, .85]) b.add(new T.CylinderGeometry(.017, .017, .01, 14), '#8f0f08', .4, .2, face(0).multiply(new T.Matrix4().makeTranslation(Math.cos(a) * D * .84, Math.sin(a) * D * .84, .008)).multiply(new T.Matrix4().makeRotationX(Math.PI / 2))); }
  return b.build(); }
