// Kota tanpa batas: petak-petak blok yang dipakai ulang di sekitar pemain.
import { loadData } from './data.js';
import * as T from 'three';
import { L } from './textures.js';
import { lite, solid, SHADE } from './lite.js';
export const P = 84, RW = 7.5, LOT = 30.5, CYC = 50;
export const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const mod = (a, n) => ((a % n) + n) % n;
export const sigOff = (i, j) => mod(i * 3 + j * 5, 8) * CYC / 8;
// 2 hijau, 1 kuning, 0 merah. Satu arah jalan bergantian, lalu fase penyeberang.
export function signal(i, j, d, t) { const u = mod(t + sigOff(i, j), CYC); if (u >= 36) return 0; const s = Math.floor(u / 9); if (s !== d) return 0; const l = u - 9 * s; return l < 6.3 ? 2 : l < 8 ? 1 : 0; }
export function walkPhase(i, j, t) { const u = mod(t + sigOff(i, j), CYC); return u >= 36.5 && u < 48 ? u - 36.5 : -1; }

export const WET = `
float h21(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float wetMask(vec2 w){float P=${P}.;vec2 c=abs(w-P*floor(w/P+.5));float road=1.-step(7.5,min(c.x,c.y));float n=vn(w*.085+7.)*.62+vn(w*.31)*.28+vn(w*1.3)*.10;float edge=smoothstep(3.,7.4,min(c.x,c.y));return road*smoothstep(.60-.06*edge,.655-.06*edge,n);}`;

export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.l = []; this.c = []; this.i = []; }
  quad(a, b, c, d, layer, tint, uv) { // a kiri-bawah, b kanan-bawah, c kanan-atas, d kiri-atas
    const o = this.p.length / 3, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const k = Math.hypot(nx, ny, nz) || 1; nx /= k; ny /= k; nz /= k;
    this.p.push(...a, ...b, ...c, ...d); for (let q = 0; q < 4; q++) { this.n.push(nx, ny, nz); this.l.push(layer); this.c.push(tint[0], tint[1], tint[2]); }
    this.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // dinding menghadap f: 0 +z, 1 +x, 2 -z, 3 -x
  wall(f, x0, x1, z0, z1, y0, y1, layer, tint, tw = 4, th = 4, fit = false) {
    const c = [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]][f], w = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]); let u = w / tw, v = (y1 - y0) / th; if (fit) { u = Math.max(1, Math.round(u)); v = Math.max(1, Math.round(v)); }
    this.quad([c[0][0], y0, c[0][1]], [c[1][0], y0, c[1][1]], [c[1][0], y1, c[1][1]], [c[0][0], y1, c[0][1]], layer, tint, [0, 0, u, v]);
  }
  top(x0, x1, z0, z1, y, layer, tint, s = 4) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], layer, tint, [x0 / s, -z1 / s, x1 / s, -z0 / s]); }
  box(x0, x1, z0, z1, y0, y1, layer, tint, tw = 4, th = 4, topL = null, topT = null) { for (let f = 0; f < 4; f++)this.wall(f, x0, x1, z0, z1, y0, y1, layer, tint, tw, th); this.top(x0, x1, z0, z1, y1, topL ?? layer, topT || tint); }
  under(x0, x1, z0, z1, y, tint) { this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], -1, tint, [0, 0, 1, 1]); }
  cyl(x, z, y0, y1, r0, r1, n, layer, tint, dx = 0, dz = 0) { const o = this.p.length / 3; for (let k = 0; k <= n; k++) { const a = k / n * 6.2832, c = Math.cos(a), s = Math.sin(a); for (const [y, r, ox, oz] of [[y0, r0, 0, 0], [y1, r1, dx, dz]]) { this.p.push(x + ox + c * r, y, z + oz + s * r); this.n.push(c, 0, s); this.l.push(layer); this.c.push(...tint); this.u.push(k / n, y); } if (k < n) { const q = o + k * 2; this.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
  bar(a, b, r, tint, layer = -2) { // batang bersisi 4 antara dua titik
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new T.Vector3().crossVectors(Math.abs(d.y) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0), d).normalize(), v = new T.Vector3().crossVectors(d, u); const o = this.p.length / 3; const N = 6;
    for (let k = 0; k <= N; k++) { const t = k / N * 6.2832, c = Math.cos(t), s = Math.sin(t), n = [u.x * c + v.x * s, u.y * c + v.y * s, u.z * c + v.z * s]; for (const e of [a, b]) { this.p.push(e[0] + n[0] * r, e[1] + n[1] * r, e[2] + n[2] * r); this.n.push(...n); this.l.push(layer); this.c.push(...tint); this.u.push(0, 0); } if (k < N) { const q = o + k * 2; this.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } } }
  disc(x, y, z, r, n, layer, tint) { const o = this.p.length / 3; const add = (a, b) => { this.p.push(a, y, b); this.n.push(0, 1, 0); this.l.push(layer); this.c.push(...tint); this.u.push(a / 4, -b / 4); }; add(x, z); for (let k = 0; k <= n; k++) { const a = k / n * 6.2832; add(x + Math.cos(a) * r, z + Math.sin(a) * r); if (k < n) this.i.push(o, o + k + 2, o + k + 1); } }
  ball(x, y, z, r, tint, layer = -1, sy = 1, half = false) { const o = this.p.length / 3, H = 10, W = 18, e = half ? Math.PI / 2 : Math.PI; for (let i = 0; i <= H; i++)for (let j = 0; j <= W; j++) { const a = i / H * e, b = j / W * 6.2832, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; this.p.push(x + n[0] * r, y + n[1] * r * sy, z + n[2] * r); this.n.push(...n); this.l.push(layer); this.c.push(...tint); this.u.push(j / W * 4, i / H * 2); if (i < H && j < W) { const q = o + i * (W + 1) + j; this.i.push(q, q + 1, q + W + 1, q + 1, q + W + 2, q + W + 1); } } }
  gable(x0, x1, z0, z1, y, h, over, layer, wallL, wallT, along) { // atap pelana
    const s = 2.6, W = [1, 1, 1]; if (along === 'x') { const zm = (z0 + z1) / 2, a = z1 + over, b = z0 - over, X0 = x0 - over, X1 = x1 + over, yo = y - over * h / ((z1 - z0) / 2), sl = Math.hypot(a - zm, y + h - yo);
      this.quad([X0, yo, a], [X1, yo, a], [X1, y + h, zm], [X0, y + h, zm], layer, W, [0, 0, (X1 - X0) / s, sl / s]); this.quad([X1, yo, b], [X0, yo, b], [X0, y + h, zm], [X1, y + h, zm], layer, W, [0, 0, (X1 - X0) / s, sl / s]);
      this.quad([X1, yo - .08, a], [X0, yo - .08, a], [X0, y + h - .08, zm], [X1, y + h - .08, zm], -1, [.5, .45, .4], [0, 0, 1, 1]); this.quad([X0, yo - .08, b], [X1, yo - .08, b], [X1, y + h - .08, zm], [X0, y + h - .08, zm], -1, [.5, .45, .4], [0, 0, 1, 1]);
      this.quad([x1, y, z1], [x1, y, z0], [x1, y + h, zm], [x1, y + h, zm], wallL, wallT, [0, 0, 1, 1]); this.quad([x0, y, z0], [x0, y, z1], [x0, y + h, zm], [x0, y + h, zm], wallL, wallT, [0, 0, 1, 1]);
    } else { const g = new Geo(); g.gable(z0, z1, -x1, -x0, y, h, over, layer, wallL, wallT, 'x'); this.append(g, (x, z) => [-z, x]); } }
  append(g, f = (x, z) => [x, z], dx = 0, dz = 0) { const o = this.p.length / 3, z = f(0, 0); for (let i = 0; i < g.p.length; i += 3) { const a = f(g.p[i], g.p[i + 2]), b = f(g.n[i], g.n[i + 2]); this.p.push(a[0] + dx, g.p[i + 1], a[1] + dz); this.n.push(b[0] - z[0], g.n[i + 1], b[1] - z[1]); } this.u.push(...g.u); this.l.push(...g.l); this.c.push(...g.c); for (const k of g.i) this.i.push(k + o); }
  build() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('layer', new T.Float32BufferAttribute(this.l, 1)); g.setAttribute('tint', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 1; return g; }
}
const rgb = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const PLASTER = ['#f4ecd8', '#f0d9a8', '#cfe3d2', '#e9b9a0', '#bcd6e6', '#f7f5ef', '#e4d2bf', '#d98f6a', '#a9c7a0', '#f2c86b', '#c9c4dc'].map(rgb), W1 = [1, 1, 1], STEEL = rgb('#7d8286'), DARK = rgb('#26292c'), WHITE = rgb('#e9e7e1');
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (r, a) => a[Math.floor(r() * a.length)];

// memutar petak ke salah satu dari 4 sisi blok. Koordinat lokal: x sepanjang jalan, z dari muka toko (0) ke dalam (negatif)
const sideF = f => (x, z) => f === 0 ? [x, z + LOT] : f === 1 ? [z + LOT, -x] : f === 2 ? [-x, -z - LOT] : [-z - LOT, x];
class Block {
  constructor(type, seed) { this.g = new Geo(); this.r = rng(seed * 7919 + 13); this.rects = []; this.circles = []; this.trees = []; this.type = type; this.lamps = []; this.ground(); this[type](); this.street(); this.geo = this.g.build(); }
  rect(x0, x1, z0, z1, h = 3) { this.rects.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), h]); }
  tree(k, x, z, s = 1, y = .15) { this.trees.push([k, x, z, s * (.85 + this.r() * .3), this.r() * 6.28, y]); if (k !== 'bush') this.circles.push([x, z, .35]); }
  ground() { const g = this.g, H = P / 2 - RW, y = .15, c = 1.6; const kc = i => i % 2 ? rgb('#d9d6cf') : rgb('#2c2c2c');
    // trotoar dan kanstin hitam putih
    const e = H - c; g.top(-e, e, LOT, H, y, L.paver, W1, 3.2); g.top(-e, e, -H, -LOT, y, L.paver, W1, 3.2); g.top(LOT, H, -e, e, y, L.paver, W1, 3.2); g.top(-H, -LOT, -e, e, y, L.paver, W1, 3.2);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = sx * e, z = sz * e; const a = LOT, b = e; g.top(Math.min(sx * a, x), Math.max(sx * a, x), Math.min(sz * a, z), Math.max(sz * a, z), y - .001, L.paver, W1, 3.2);
      const o = [x, z], n = 7; let prev; for (let k = 0; k <= n; k++) { const t = k / n * Math.PI / 2, q = [o[0] + sx * Math.cos(t) * c, o[1] + sz * Math.sin(t) * c]; if (prev) { const A = sx * sz > 0 ? prev : q, B = sx * sz > 0 ? q : prev; g.quad([o[0], y, o[1]], [B[0], y, B[1]], [A[0], y, A[1]], [o[0], y, o[1]], L.paver, W1, [0, 0, .3, .3]); g.quad([B[0], 0, B[1]], [A[0], 0, A[1]], [A[0], y, A[1]], [B[0], y, B[1]], -1, kc(k), [0, 0, 1, 1]); } prev = q; } }
    for (let f = 0; f < 4; f++) { const s = new Geo(); const n = Math.round(e * 2 / 1.0); for (let k = 0; k < n; k++) { const a = -e + k / n * 2 * e, b = -e + (k + 1) / n * 2 * e; s.quad([a, 0, H], [b, 0, H], [b, y, H], [a, y, H], -1, kc(k), [0, 0, 1, 1]); } s.top(-e, e, H - .16, H, y + .004, -1, rgb('#c9c6bf')); s.top(-e, e, 32.6, 33.0, y + .006, L.tactile, W1, 1.6); this.g.append(s, f === 0 ? undefined : f === 1 ? (x, z) => [z, -x] : f === 2 ? (x, z) => [-x, -z] : (x, z) => [-z, x]); }
    g.top(-LOT, LOT, -LOT, LOT, y - .002, this.type === 'park' || this.type === 'field' ? L.grass : this.type === 'houses' ? L.grass : L.concrete, this.type === 'houses' ? W1 : [.92, .9, .86], 5); }
  street() { const g = this.g, r = this.r, H = P / 2 - RW;
    for (let f = 0; f < 4; f++) { const F = sideF(f), s = new Geo(), k = 3.55; // z=k: dekat kanstin
      for (const x of [-20, 6]) { s.cyl(x, k, .15, 7.4, .085, .055, 7, -2, rgb('#4c5458')); s.cyl(x, k, .15, .55, .16, .14, 8, -2, rgb('#3a4145')); s.bar([x, 7.35, k], [x, 7.75, k + 2.3], .04, rgb('#4c5458')); s.box(x - .14, x + .14, k + 1.9, k + 2.7, 7.68, 7.78, -2, rgb('#5b6367')); s.under(x - .11, x + .11, k + 1.95, k + 2.65, 7.67, rgb('#fff6dd')); this.circles.push([...F(x, k), .18]); }
      // tiang listrik dan kabel
      if (f % 2 === 0) { for (const x of [-31, 0, 31]) { s.cyl(x + 1.6, k - .1, .15, 9.2, .15, .10, 8, L.concrete, [.95, .93, .9]); for (const y of [8.2, 8.9]) s.bar([x + 1.6 - .0, y, k - .9], [x + 1.6, y, k + .7], .045, DARK); this.circles.push([...F(x + 1.6, k - .1), .2]); } for (const [y, dz] of [[8.95, -.85], [8.95, 0], [8.95, .65], [8.25, -.6], [8.2, .4]]) for (const x of [-31, 0]) { let p; for (let q = 0; q <= 6; q++) { const t = q / 6, c = [x + 1.6 + t * 31, y - Math.sin(t * Math.PI) * .55, k - .1 + dz]; if (p) s.bar(p, c, .014, [.02, .02, .02], -1); p = c; } } }
      const apron = this.type === 'station' && f === 0; if (!apron) for (const x of [-12, 16]) { s.box(x - .28, x + .28, k - .62, k - .1, .15, 1.0, -1, pick(r, ['#2d8f4e', '#e3a21a', '#2b6cb0'].map(rgb)), 1, 1, -1, DARK); }
      if (this.type !== 'houses' && !apron) for (const x of [-26, 12]) { s.box(x - .8, x + .8, k - 1.55, k - 1.15, .55, .62, -1, rgb('#8a5a34')); s.box(x - .7, x - .6, k - 1.5, k - 1.2, .15, .55, -2, DARK); s.box(x + .6, x + .7, k - 1.5, k - 1.2, .15, .55, -2, DARK); }
      g.append(s, F);
      const kinds = this.type === 'park' ? ['ash', 'oak'] : ['ash', 'palm', 'oak']; const kind = kinds[(f + Math.floor(r() * 3)) % kinds.length]; for (const x of apron ? [11, 19, 25.5] : [-15.5, -8, 11, 19, 25.5]) { if (r() < .2) continue; const [a, b] = F(x, k - .35); this.tree(kind, a, b, kind === 'palm' ? .85 : .74); const q = new Geo(); q.top(x - .55, x + .55, k - .9, k + .2, .165, -1, rgb('#3b2a1c')); g.append(q, F); }
    }
    // lampu lalu lintas: tiang di sudut seberang-kiri tiap arah
    for (const [sx, sz, d] of [[-1, 1, 0], [-1, -1, 1], [1, -1, 2], [1, 1, 3]]) { const [fx, fz] = D[d], lx = fz, lz = -fx, x = sx * (H - 1.1), z = sz * (H - 1.1), at = (a, b, y) => [x + fx * a + lx * b, y, z + fz * a + lz * b];
      g.cyl(x, z, .15, 6.3, .11, .08, 8, -2, rgb('#3f474b')); this.circles.push([x, z, .2]); g.bar(at(0, 0, 6.1), at(0, -6.4, 6.4), .06, rgb('#3f474b'));
      const head = (b, y) => { const w = .24, h = .62; const q = (a, b0, b1, y0, y1, layer, tint) => { g.quad(at(a, b0, y0), at(a, b1, y0), at(a, b1, y1), at(a, b0, y1), layer, tint, [0, 0, 1, 1]); }; const f0 = -.2, f1 = .1; q(f0, b + w, b - w, y - h, y + h, -1, rgb('#17191b')); q(f1, b - w, b + w, y - h, y + h, -1, rgb('#17191b')); g.quad(at(f0, b - w, y - h), at(f1, b - w, y - h), at(f1, b - w, y + h), at(f0, b - w, y + h), -1, rgb('#17191b'), [0, 0, 1, 1]); g.quad(at(f1, b + w, y - h), at(f0, b + w, y - h), at(f0, b + w, y + h), at(f1, b + w, y + h), -1, rgb('#17191b'), [0, 0, 1, 1]);
        for (let c = 0; c < 3; c++) { const yy = y + .39 - c * .39; g.quad(at(f0 - .012, b + .165, yy - .165), at(f0 - .012, b - .165, yy - .165), at(f0 - .012, b - .165, yy + .165), at(f0 - .012, b + .165, yy + .165), -20 - d * 3 - c, W1, [0, 0, 1, 1]); } };
      head(-5.6, 6.0); head(-2.4, 5.85); head(0, 3.2);
    } }
  sign(s, x0, x1, y0, y1, z, id) { const a = id % 4 / 4, b = 1 - ((id >> 2) + 1) / 8; s.box(x0, x1, z - .12, z - .01, y0, y1, -1, DARK); s.quad([x0 + .04, y0 + .04, z], [x1 - .04, y0 + .04, z], [x1 - .04, y1 - .04, z], [x0 + .04, y1 - .04, z], -10, W1, [a + .002, b + .002, a + .248, b + .123]); }
  ruko(f, x0, x1, depth, floors, opt = {}) { const r = this.r, s = new Geo(), w = x1 - x0, tint = opt.tint || pick(r, PLASTER), fh = 3.7, y0 = .15, H = y0 + 4 + (floors - 1) * fh, up = opt.up ?? pick(r, [L.w_ruko, L.w_modern, L.w_ruko, L.w_brick]), bays = Math.max(1, Math.round(w / 4.2));
    for (let b = 0; b < bays; b++) { const a = x0 + b / bays * w, c = x0 + (b + 1) / bays * w; const sh = opt.shop ?? pick(r, [L.s_mart, L.s_cafe, L.s_roll, L.s_mart]); s.wall(0, a, c, -depth, 0, y0, y0 + 4, sh, sh === L.s_roll ? pick(r, ['#c8ccd0', '#5c8fb5', '#b5573c', '#7f9a6b'].map(rgb)) : tint, c - a, 4); if (floors > 1) s.wall(0, a, c, -depth, 0, y0 + 4, H, up, tint, c - a, fh);
      if (r() < .55 && floors > 1) { const fy = y0 + 4 + fh * Math.floor(r() * (floors - 1)) + .25, ax = a + .5; s.box(ax, ax + .8, .02, .36, fy, fy + .56, -1, rgb('#d8d9d6')); s.quad([ax + .08, fy + .05, .365], [ax + .55, fy + .05, .365], [ax + .55, fy + .5, .365], [ax + .08, fy + .5, .365], -1, rgb('#3a3d3f'), [0, 0, 1, 1]); } }
    for (const q of [1, 2, 3]) s.wall(q, x0, x1, -depth, 0, y0, H, up === L.w_brick ? L.brick : L.plaster, up === L.w_brick ? W1 : tint, 5, 5);
    s.top(x0, x1, -depth, 0, H, L.concrete, [.9, .88, .85], 5); for (const [a, b, c, d] of [[x0, x1, -.2, .06], [x0, x1, -depth, -depth + .2], [x0, x0 + .2, -depth, 0], [x1 - .2, x1, -depth, 0]]) s.box(a, b, c, d, H, H + .8, L.plaster, tint, 5, 5);
    if (r() < .75) { const tx = x0 + w * (.25 + r() * .5); s.cyl(tx, -depth * .6, H, H + .9, .06, .06, 4, -2, STEEL); s.cyl(tx, -depth * .6, H + .9, H + 2.3, .62, .62, 12, -1, pick(r, ['#e07a1f', '#2f6fae', '#d9d9d6'].map(rgb))); s.disc(tx, H + 2.3, -depth * .6, .62, 12, -1, rgb('#d08a40')); }
    const id = opt.id ?? Math.floor(r() * 32); this.sign(s, x0 + .35, x1 - .35, y0 + 3.75, y0 + 3.75 + Math.min(1.35, (w - .7) / 4), .16, id);
    if (r() < .7) { const ac = pick(r, ['#c7362b', '#2b7a4b', '#1f5f9e', '#e0a020', '#e9e4d8'].map(rgb)), n = Math.round(w / .55); for (let k = 0; k < n; k++) { const a = x0 + k / n * w, b = x0 + (k + 1) / n * w, c = k % 2 ? ac : WHITE; s.quad([a, y0 + 2.75, 1.45], [b, y0 + 2.75, 1.45], [b, y0 + 3.6, .05], [a, y0 + 3.6, .05], -3, c, [0, 0, 1, 1]); s.quad([b, y0 + 2.74, 1.45], [a, y0 + 2.74, 1.45], [a, y0 + 3.59, .05], [b, y0 + 3.59, .05], -3, c, [0, 0, 1, 1]); s.quad([a, y0 + 2.5, 1.45], [b, y0 + 2.5, 1.45], [b, y0 + 2.75, 1.45], [a, y0 + 2.75, 1.45], -3, c, [0, 0, 1, 1]); } }
    const F = sideF(f); this.g.append(s, F); const A = F(x0, -depth), B = F(x1, 0); this.rect(A[0], B[0], A[1], B[1], H); return H; }
  row(f, x0, x1, depth, lo = 2, hi = 4, step = 4.6) { const r = this.r; let x = x0; while (x < x1 - 2) { let w = step * (r() < .35 ? 2 : 1); if (x + w > x1 - 3) w = x1 - x; this.ruko(f, x, x + w, depth, lo + Math.floor(r() * (hi - lo + 1))); x += w; } }
  tower(x0, x1, z0, z1, h, layer, tw, th, tint = W1) { const g = this.g, y = .15; g.box(x0, x1, z0, z1, y, h, layer, tint, tw, th, L.concrete, [.85, .84, .82]); this.rect(x0, x1, z0, z1, h); const c = 1.1; for (const [a, b, p, q] of [[x0 - .1, x1 + .1, z1 - .25, z1 + .1], [x0 - .1, x1 + .1, z0 - .1, z0 + .25], [x0 - .1, x0 + .25, z0, z1], [x1 - .25, x1 + .1, z0, z1]]) g.box(a, b, p, q, h - .4, h + c, L.plaster, [.75, .75, .74], 5, 5); const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; g.box(mx - 3, mx + 3, mz - 2, mz + 2, h, h + 3, L.concrete, [.8, .8, .8]); g.box(mx - 7, mx - 4.5, mz - 1, mz + 1.4, h, h + 1.5, -2, STEEL); g.cyl(mx + 1, mz, h + 3, h + 11, .09, .03, 5, -2, rgb('#c94a3a')); }
  towers() { const r = this.r, F = [[L.f_glass, 24, 36], [L.f_teal, 28, 42], [L.f_white, 21, 28], [L.f_cream, 30, 42]]; const q = Math.floor(r() * 4); const a = F[q], b = F[(q + 1) % 4], c = F[(q + 2) % 4];
    const pod = (x0, x1, z0, z1, h) => { for (let f = 0; f < 4; f++) { const w = f % 2 ? z1 - z0 : x1 - x0, n = Math.round(w / 4.2); this.g.wall(f, x0, x1, z0, z1, .15, h, pick(r, [L.s_mart, L.s_cafe]), [.9, .9, .9], w / n, h - .15); } this.g.top(x0, x1, z0, z1, h, L.concrete, W1); this.g.box(x0 - .5, x1 + .5, z0 - .5, z1 + .5, h, h + .5, L.plaster, [.95, .95, .95], 5, 5); this.rect(x0, x1, z0, z1, h); };
    pod(-28, -2, -28, 2, 5.2); this.tower(-26, -4, -26, 0, 62 + r() * 34, ...a); pod(4, 28, 4, 28, 5.2); this.tower(6, 26, 6, 26, 44 + r() * 26, ...b); this.tower(8, 27, -27, -9, 30 + r() * 20, ...c);
    this.g.top(-28, 2, 6, 28, .16, L.cobble, W1, 4); this.fountain(-13, 17, 4); for (const [x, z] of [[-24, 10], [-24, 24], [-2, 10], [-2, 24]]) this.tree('palm', x, z, .95); for (let k = 0; k < 6; k++)this.tree('bush', -21 + k * 3.2, 7.4, 1); }
  fountain(x, z, R) { const g = this.g; g.cyl(x, z, .15, .75, R, R, 28, L.concrete, [1.1, 1.08, 1.02]); g.cyl(x, z, .75, .15, R - .35, R - .35, 28, L.concrete, W1); g.disc(x, .55, z, R - .3, 28, -4, rgb('#2f6f7d')); g.cyl(x, z, .2, 1.9, .28, .2, 12, L.concrete, W1); g.cyl(x, z, 1.7, 2.0, .3, 1.3, 18, L.concrete, W1); g.disc(x, 1.97, z, 1.25, 18, -4, rgb('#2f6f7d')); this.circles.push([x, z, R + .1]); this.fount = [x, z]; }
  shops() { const d = 11; this.row(0, -LOT, LOT - d, d); this.row(1, -LOT, LOT - d, d); this.row(2, -LOT, LOT - d, d); this.row(3, -LOT, LOT - d, d); this.tower(-12, 12, -9, 9, 24 + this.r() * 8, L.f_brick, 24, 21); }
  apart() { const r = this.r, k = [L.f_brick, L.f_stone, L.f_brown, L.f_mid]; const q = Math.floor(r() * 4); const A = (x0, x1, z0, z1, h, l) => { const n = l === L.f_mid; for (let f = 0; f < 4; f++) { const w = f % 2 ? z1 - z0 : x1 - x0, m = Math.max(1, Math.round(w / 4.4)); this.g.wall(f, x0 - .15, x1 + .15, z0 - .15, z1 + .15, .15, 4.4, pick(r, [L.s_mart, L.s_cafe, L.s_cafe]), pick(r, PLASTER), w / m, 4.25); } this.g.box(x0 - .7, x1 + .7, z0 - .7, z1 + .7, 4.3, 4.75, L.concrete, [1.2, 1.18, 1.1], 5, 5); this.g.box(x0, x1, z0, z1, 4.7, h, l, W1, n ? 30 : 24, n ? 42 : 21, L.concrete, [.8, .8, .8]); this.rect(x0, x1, z0, z1, h); this.g.box(x0 - .25, x1 + .25, z0 - .25, z1 + .25, h, h + 1, L.concrete, [1.1, 1.08, 1.02], 5, 5); this.g.box(x0 + 3, x0 + 7, z0 + 3, z0 + 6, h + 1, h + 3.4, L.plaster, [.8, .8, .78]); };
    A(-29.5, -9, -29.5, -7, 21 + 3.5 * Math.floor(r() * 5), k[q]); A(9, 29.5, -29.5, -11, 18 + 3.5 * Math.floor(r() * 6), k[(q + 1) % 4]); A(-29.5, -13, 9, 29.5, 18 + 3.5 * Math.floor(r() * 5), k[(q + 2) % 4]); A(5, 29.5, 9, 29.5, 25 + 3.5 * Math.floor(r() * 6), k[(q + 3) % 4]);
    this.g.top(-8, 8, -29, 8, .16, L.grass, W1, 5); this.g.top(-12, 29, -6, 5, .17, L.cobble, W1, 4); for (const [x, z] of [[-4, -22], [4, -14], [-5, -10], [18, -8], [-6, 20], [0, 26]]) this.tree(pick(r, ['ash', 'oak']), x, z, .8); for (let i = 0; i < 9; i++)this.tree('bush', -6 + (i % 3) * 5, -26 + i * 1.7, 1.1); }
  house(f, x0, x1) { const r = this.r, s = new Geo(), y = .15, w = x1 - x0, t = pick(r, PLASTER), two = r() < .45, h = two ? 6.9 : 3.5, a = x0 + 1.2, b = x1 - (r() < .5 ? 4.2 : 1.2), z1 = -5.2, z0 = -14.5; const n = Math.max(2, Math.round((b - a) / 3.6)), dr = Math.floor(r() * n), roof = r() < .75 ? L.rooftile : L.roofgrey;
    for (let k = 0; k < n; k++) { const p = a + k / n * (b - a), q = a + (k + 1) / n * (b - a); s.wall(0, p, q, z0, z1, y, y + 3.4, k === dr ? L.w_door : L.w_house, t, q - p, 3.4); if (two) s.wall(0, p, q, z0, z1, y + 3.4, y + 6.8, L.w_house, t, q - p, 3.4); }
    for (const k of [1, 3]) { const m = 2; for (let j = 0; j < m; j++) { const za = z0 + j / m * (z1 - z0), zb = z0 + (j + 1) / m * (z1 - z0); s.wall(k, a, b, za, zb, y, y + (two ? 6.8 : 3.4), L.w_house, t, (z1 - z0) / m, 3.4); } } s.wall(2, a, b, z0, z1, y, y + (two ? 6.8 : 3.4), L.plaster, t);
    s.gable(a, b, z0, z1, y + (two ? 6.8 : 3.4), 2.5, .7, roof, L.plaster, t, r() < .6 ? 'x' : 'z');
    const pd = a + (dr + .5) / n * (b - a); s.gable(pd - 1.7, pd + 1.7, z1, z1 + 1.9, y + 2.75, .8, .2, roof, L.plaster, t, 'x'); for (const q of [-1.55, 1.55]) s.cyl(pd + q, z1 + 1.75, y, y + 2.7, .09, .09, 8, L.plaster, WHITE); s.box(pd - 1.7, pd + 1.7, z1, z1 + 2, y, y + .14, L.concrete, [1.1, 1.05, 1]);
    s.top(pd - .7, pd + .7, z1 + 2, 0, y + .012, L.cobble, W1, 3); if (b < x1 - 3) { s.top(b + .5, x1 - .6, z0 + 3, 0, y + .012, L.concrete, [1, .98, .94], 5); }
    const fc = pick(r, ['#e9e5da', '#3c4a3f', '#7d5a3a', '#dfe6ea'].map(rgb)); for (const [p, q] of [[x0 + .1, pd - .9], [pd + .9, b < x1 - 3 ? b + .4 : x1 - .1]]) { if (q - p < .6) continue; s.box(p, q, -.35, -.15, y, y + .55, L.brick, W1, 2, 2); const m = Math.round((q - p) / .38); for (let k = 0; k <= m; k++) { const x = p + .05 + k / m * (q - p - .1); s.box(x - .03, x + .03, -.28, -.22, y + .55, y + 1.25, -2, fc); } s.box(p, q, -.29, -.21, y + 1.08, y + 1.14, -2, fc); s.box(p, q, -.29, -.21, y + .68, y + .73, -2, fc); const F = sideF(f), A = F(p, -.4), B = F(q, -.1); this.rect(A[0], B[0], A[1], B[1], 1.3); }
    s.box(x0 - .06, x0 + .06, -15, 0, y, y + 1.5, L.plaster, [.85, .83, .8], 4, 4);
    const F = sideF(f); this.g.append(s, F); const A = F(a, z0), B = F(b, z1); this.rect(A[0], B[0], A[1], B[1], h); if (r() < .7) this.tree(pick(r, ['oak', 'palm', 'ash']), ...F(x0 + 2.2 + r() * 1.5, -2.6), .62); for (let k = 0; k < 4; k++)this.tree('bush', ...F(x0 + 1 + r() * (w - 2), -.9 - r() * .4), .75); }
  houses() { for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) { const a = -LOT + k * 11.5; this.house(f, a, a + 11.4); } this.tower(-13, 13, -9, 9, 9, L.f_white, 21, 28); }
  park() { const g = this.g; g.top(-LOT, LOT, -2, 2, .165, L.cobble, W1, 4); g.top(-2, 2, -LOT, LOT, .164, L.cobble, W1, 4); g.disc(0, .167, 0, 9, 36, L.cobble, W1); this.fountain(0, 0, 4.4); const r = this.r;
    for (let k = 0; k < 26; k++) { const x = (r() * 2 - 1) * 28, z = (r() * 2 - 1) * 28; if (Math.abs(x) < 4 || Math.abs(z) < 4 || Math.hypot(x, z) < 12 || (x > 8 && z > 8 && x < 25 && z < 25)) continue; this.tree(pick(r, ['ash', 'oak', 'oak', 'palm']), x, z, .95); }
    for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, R = 10.4; if (Math.abs(Math.cos(a) * R) < 2.6 || Math.abs(Math.sin(a) * R) < 2.6) continue; this.tree('bush', Math.cos(a) * R, Math.sin(a) * R, .8); }
    // taman bermain
    g.top(9, 24, 9, 24, .17, -1, rgb('#c9743a')); const R = rgb('#e23a2e'), Y = rgb('#f5c22b'), B = rgb('#2673c9'); for (const x of [11, 15]) { g.bar([x, .15, 12.2], [x, 2.7, 13], .05, B); g.bar([x, .15, 13.8], [x, 2.7, 13], .05, B); } g.bar([11, 2.7, 13], [15, 2.7, 13], .05, B); for (const x of [12.2, 13.8]) { for (const d of [-.22, .22]) g.bar([x + d, 2.7, 13], [x + d, .75, 13], .012, STEEL); g.box(x - .28, x + .28, 12.88, 13.12, .7, .76, -1, R); }
    for (const [x, z] of [[18, 17], [20, 17], [18, 19], [20, 19]]) { g.bar([x, .15, z], [x, 3.4, z], .06, Y); } g.box(18, 20, 17, 19, 1.7, 1.8, -1, B); g.gable(17.9, 20.1, 17, 19, 3.3, .8, .15, -1, -1, R, 'x'); g.quad([18.1, .3, 23], [18.9, .3, 23], [18.9, 1.8, 19], [18.1, 1.8, 19], -1, Y, [0, 0, 1, 1]); g.quad([18.9, .29, 23], [18.1, .29, 23], [18.1, 1.79, 19], [18.9, 1.79, 19], -1, Y, [0, 0, 1, 1]); for (const x of [18.08, 18.92]) g.bar([x, .45, 23], [x, 1.95, 19], .05, R); this.circles.push([19, 18.5, 2]);
    for (const [x, z] of [[-12, 3], [-20, -3], [12, -3], [20, 3]]) { g.box(x - 1, x + 1, z - .22, z + .22, .55, .62, -1, rgb('#8a5a34')); g.box(x - .9, x - .8, z - .2, z + .2, .15, .55, -2, DARK); g.box(x + .8, x + .9, z - .2, z + .2, .15, .55, -2, DARK); } }
  field() { const g = this.g, y = .165, w = rgb('#f3f3ee'); const X = 25, Z = 16; for (let k = 0; k < 10; k++) if (k % 2) g.top(-X + k * 5, -X + k * 5 + 5, -Z, Z, .158, L.grass, W1, 5); const ln = (a, b, c, d) => g.top(a, b, c, d, y, -1, w); ln(-X, X, -Z - .06, -Z + .06); ln(-X, X, Z - .06, Z + .06); ln(-X - .06, -X + .06, -Z, Z); ln(X - .06, X + .06, -Z, Z); ln(-.06, .06, -Z, Z); for (const s of [-1, 1]) { ln(Math.min(s * X, s * (X - 7)), Math.max(s * X, s * (X - 7)), -8.06, -7.94); ln(Math.min(s * X, s * (X - 7)), Math.max(s * X, s * (X - 7)), 7.94, 8.06); ln(s * (X - 7) - .06, s * (X - 7) + .06, -8, 8); for (const z of [-3, 3]) { g.bar([s * X, .15, z], [s * X, 2.4, z], .06, w, -1); g.bar([s * X, 2.4, z], [s * (X + 1.3), .15, z], .03, w, -1); } g.bar([s * X, 2.4, -3], [s * X, 2.4, 3], .06, w, -1); for (let k = 0; k < 9; k++) { const z = -3 + k * .75; g.bar([s * X, 2.4, z], [s * (X + 1.3), .15, z], .008, w, -1); } } for (let k = 0; k < 32; k++) { const a = k / 32 * 6.283, b = (k + 1) / 32 * 6.283, R = 4.2; g.quad([Math.cos(b) * R, y, Math.sin(b) * R], [Math.cos(b) * (R + .12), y, Math.sin(b) * (R + .12)], [Math.cos(a) * (R + .12), y, Math.sin(a) * (R + .12)], [Math.cos(a) * R, y, Math.sin(a) * R], -1, w, [0, 0, 1, 1]); }
    g.ball(3, .15 + .22, 2, .22, w); for (let k = 0; k < 4; k++) g.box(-14, 14, -27 + k * 1.1, -25.9 + k * 1.1, .15, 2.35 - k * .55, L.concrete, [1.15, 1.13, 1.08], 5, 5, -1, k % 2 ? rgb('#2b6cb0') : rgb('#d8432f')); this.rect(-14, 14, -27, -22.6, 2); const s = new Geo(); s.gable(-15, 15, -28, -22, 5.6, 1.1, .4, L.roofgrey, -1, STEEL, 'x'); g.append(s); for (const x of [-14, -5, 5, 14]) for (const z of [-28, -22]) g.bar([x, .15, z], [x, 5.7, z], .08, STEEL);
    for (const [x, z] of [[-28, -20], [28, -20], [-28, 20], [28, 20]]) { g.cyl(x, z, .15, 13, .16, .1, 8, -2, STEEL); g.box(x - 1, x + 1, z - .15, z + .15, 12.4, 13.6, -2, rgb('#dfe3e6')); this.circles.push([x, z, .3]); } for (let k = 0; k < 9; k++)this.tree(this.r() < .5 ? 'ash' : 'oak', -26 + k * 6.5, 26, .85); }
  mosque() { const g = this.g, w = rgb('#f5f1e6'), G = rgb('#1f8a5b'), y = .15; g.top(-LOT, LOT, -LOT, LOT, .155, L.paver, [1.3, 1.27, 1.2], 3.2); g.box(-12, 12, -14, 10, y, 8, L.plaster, w, 5, 5); this.rect(-12, 12, -14, 10, 8); for (let f = 0; f < 4; f++) { const n = 5; const s = new Geo(); for (let k = 0; k < n; k++) { const x = -10 + k * 5; s.box(x - 1.25, x + 1.25, .0, .22, 1, 5, L.plaster, w); s.quad([x - .95, 1.2, .24], [x + .95, 1.2, .24], [x + .95, 4.2, .24], [x - .95, 4.2, .24], -5, rgb('#2d5f58'), [0, 0, 1, 1]); s.quad([x - .95, 4.2, .24], [x + .95, 4.2, .24], [x + .01, 5.0, .24], [x - .01, 5.0, .24], -5, rgb('#2d5f58'), [0, 0, 1, 1]); } s.box(-12.3, 12.3, 0, .35, 7.4, 8.3, -1, G); g.append(s, f === 0 ? (x, z) => [x, z + 10] : f === 1 ? (x, z) => [z + 12, -x * .97 - 2] : f === 2 ? (x, z) => [-x, -z - 14] : (x, z) => [-z - 12, x * .97 - 2]); }
    g.cyl(0, -2, 8, 10.4, 6.6, 6.6, 32, L.plaster, w); g.cyl(0, -2, 9.9, 10.5, 6.9, 6.9, 32, -1, G); g.ball(0, 10.4, -2, 6.6, rgb('#d9a92e'), -6, 1.05, true); g.cyl(0, -2, 17, 19, .12, .03, 6, -6, rgb('#d9a92e')); g.ball(0, 18, -2, .3, rgb('#d9a92e'), -6); for (const [x, z] of [[-20, 16], [20, 16]]) { g.cyl(x, z, y, 20, 1.5, 1.2, 14, L.plaster, w); g.cyl(x, z, 15, 15.8, 2, 2, 14, -1, G); g.disc(x, 15.8, z, 2, 14, -1, w); g.ball(x, 20, z, 1.45, G, -6, 1.3, true); g.cyl(x, z, 21.5, 23, .08, .02, 5, -6, rgb('#d9a92e')); this.circles.push([x, z, 1.6]); }
    g.box(-5, 5, 10, 14, y, .5, L.concrete, [1.2, 1.18, 1.1]); for (const x of [-4.5, -1.6, 1.6, 4.5]) g.cyl(x, 13.6, .5, 5, .22, .2, 12, L.plaster, w); g.box(-5.2, 5.2, 10, 14.2, 5, 5.6, L.plaster, w); g.box(-5.3, 5.3, 9.9, 14.3, 5.6, 5.9, -1, G); for (const [x, z] of [[-26, 26], [-14, 26], [14, 26], [26, 26], [-26, -26], [26, -26], [-26, 0], [26, 0], [0, -26]]) this.tree('palm', x, z, .95); for (let k = 0; k < 14; k++) if (Math.abs(k - 6.5) > 1.6) this.tree('bush', -26 + k * 4, 22, 1); }
  station() { const g = this.g, y = .15, R = rgb('#d6281f'), W = rgb('#f4f4f1'), B = rgb('#1d4fa0'); g.top(-LOT, 12, -4, LOT, .158, L.asphalt2, [1, 1, 1], 6); g.box(-24, 4, 6, 20, 5.2, 6.2, -1, W); g.under(-24, 4, 6, 20, 5.19, rgb('#eceae4')); for (let f = 0; f < 4; f++) { g.wall(f, -24.05, 4.05, 5.95, 20.05, 5.2, 5.55, -1, R); g.wall(f, -24.05, 4.05, 5.95, 20.05, 5.55, 5.75, -1, B); } for (const x of [-18, -10, -2]) { g.cyl(x, 13, y, 5.2, .25, .25, 12, -1, W); g.box(x - 2.4, x + 2.4, 12.3, 13.7, y, .33, L.concrete, [1.2, 1.2, 1.15]); for (const q of [-1.3, 1.3]) { g.box(x + q - .42, x + q + .42, 12.7, 13.3, .33, 2.1, -1, R, 1, 1, -1, W); g.box(x + q - .34, x + q + .34, 12.68, 13.32, 1.25, 1.85, -1, DARK); } this.rect(x - 2.4, x + 2.4, 12.3, 13.7, 2); }
    this.g.box(-28, 6, -14, -5, y, 4.6, L.plaster, W, 5, 5, L.concrete); for (let k = 0; k < 8; k++) g.quad([-28 + k * 4.25, y, -4.98], [-28 + (k + 1) * 4.25, y, -4.98], [-28 + (k + 1) * 4.25, 4.1, -4.98], [-28 + k * 4.25, 4.1, -4.98], L.s_mart, W, [0, 0, 1, 1]); const s = new Geo(); this.sign(s, -16, -8, 4.0, 5.6, 0, 24); g.append(s, (x, z) => [x, z - 4.85]); this.rect(-28, 6, -14, -5, 4.6); this.row(1, -LOT, LOT, 11, 2, 4); this.row(2, -19, LOT, 11, 2, 4); g.box(-29.4, -28.9, 26.5, 29, y, 7.5, -1, R); g.box(-29.45, -28.85, 26.6, 28.9, 3, 6, -1, W); for (const x of [-26, 8, 10]) this.tree('bush', x, 27.5, 1.2); }
}
const MAP = ['towers', 'shops', 'apart', 'park', 'houses', 'shops', 'apart', 'station', 'houses', 'towers', 'shops', 'mosque', 'towers', 'apart', 'field', 'shops', 'houses', 'towers', 'apart', 'park', 'shops', 'houses', 'towers', 'shops', 'apart'];
export const blockId = (i, j) => { const a = mod(i, 5), b = mod(j, 5); return mod(a + b * 5 + (Math.floor(j / 5) & 1) * 7, 25); };
export const blockKind = (i, j) => MAP[blockId(i, j)];

export function cityMaterial(tex, signs, uTime) {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1 }); const u = { tC: { value: tex.c }, tN: { value: tex.n }, tA: { value: tex.a }, tS: { value: signs }, uT: uTime };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float layer;attribute vec3 tint;varying vec2 vU;varying float vL;varying vec3 vT;varying vec3 vW;varying vec3 vWN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vU=uv;vL=layer;vT=tint;mat4 mw=modelMatrix;
#ifdef USE_INSTANCING
mw=modelMatrix*instanceMatrix;
#endif
vW=(mw*vec4(position,1.)).xyz;vWN=mat3(mw)*normal;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray;uniform sampler2DArray tC,tN,tA;uniform sampler2D tS;uniform float uT;varying vec2 vU;varying float vL;varying vec3 vT;varying vec3 vW;varying vec3 vWN;`)
      .replace('#include <map_fragment>', `
int Ly=int(floor(vL+.5));vec3 wn=normalize(vWN);float gR=.75,gM=0.,gA=1.,gG=0.;vec3 gE=vec3(0.);vec3 alb=vT;
if(Ly>=0){vec3 q=vec3(vU,vL);vec3 c=texture(tC,q).rgb,n=texture(tN,q).rgb,a=texture(tA,q).rgb;c=pow(c,vec3(2.2));
 alb=mix(c,c*vT,max(a.b,float(Ly<=${L.cobble}||Ly==${L.paver})));gR=n.b;gA=a.r;gG=a.g;
 vec3 Tn=abs(wn.y)>.98?vec3(1,0,0):normalize(cross(vec3(0,1,0),wn));vec3 Bn=cross(wn,Tn);vec2 t=(n.rg*2.-1.)*1.25;wn=normalize(Tn*t.x+Bn*t.y+wn*sqrt(max(.05,1.-dot(t,t)*.6)));
 if(gG>.02){gR=mix(gR,.07,gG);gM=.30*gG;alb=mix(alb,alb*1.25+.02,gG);if(Ly==${L.s_mart}||Ly==${L.s_cafe}){gE=alb*.75*gG;gM=0.;}}
 // noda hujan dan debu besar supaya tekstur tidak terlihat berulang
 float dn=sin(vW.x*.31+vW.y*.17)*sin(vW.z*.27-vW.y*.11)*sin((vW.x+vW.z)*.093);alb*=1.+dn*.13;
}else if(Ly==-1){gR=.62;}else if(Ly==-2){gR=.42;gM=.55;}else if(Ly==-3){gR=.85;float b=max(0.,dot(normalize(cameraPosition-vW),vec3(0.,-1.,0.)));gE=vT*(.10+.22*b);}
else if(Ly==-4){gR=.04;vec2 w=vW.xz*3.;wn=normalize(vec3(sin(w.x+uT*2.)*.06+sin(w.y*1.7-uT*2.6)*.05,1.,cos(w.y-uT*2.2)*.06));}
else if(Ly==-5){gR=.08;gM=.3;}else if(Ly==-6){gR=.22;gM=.8;}
else if(Ly==-10){vec3 c=texture2D(tS,vU).rgb;alb=c;gR=.45;gE=c*.12;}
else if(Ly<=-20){int k=-20-Ly;int d=k/3,c=k-d*3;vec2 ij=floor(vW.xz/${P}.+.5);float u=mod(uT+mod(ij.x*3.+ij.y*5.,8.)*${CYC / 8},${CYC}.);float sl=floor(u/9.),l=u-9.*sl;int st=(u<36.&&int(sl)==d)?(l<6.3?2:(l<8.?1:0)):0;
 vec3 lc=c==0?vec3(1.,.05,.03):(c==1?vec3(1.,.55,.02):vec3(.05,1.,.35));float r=length(vU-.5)*2.;if(r>1.)discard;bool on=(st==2&&c==2)||(st==1&&c==1)||(st==0&&c==0);alb=lc*.06;gE=on?lc*(5.-2.5*r):vec3(0.);gR=.2;}
if(abs(vWN.y)<.3)gA*=mix(.62,1.,smoothstep(0.,2.,vW.y-.1));diffuseColor.rgb=alb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(wn,0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gA;reflectedLight.indirectSpecular*=mix(gA,1.,gG*.7);'); };
  return m;
}
export function roadMaterial(tex) {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { tC: { value: tex.c }, tN: { value: tex.n } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray;uniform sampler2DArray tC,tN;varying vec3 vW;${WET}
float bx(float x,float a,float b){float w=fwidth(x)+.004;return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}`)
      .replace('#include <map_fragment>', `
const float P=${P}.;vec2 w=vW.xz;vec2 c=w-P*floor(w/P+.5);bool vert=abs(c.x)<=abs(c.y);float a=vert?c.x:c.y,b=vert?c.y:c.x;float aa=abs(a),bb=abs(b);
vec2 uv=w/5.;vec3 t1=texture(tC,vec3(uv,${L.asphalt}.)).rgb,t2=texture(tC,vec3(w/11.+.37,${L.asphalt2}.)).rgb;vec3 n1=texture(tN,vec3(uv,${L.asphalt}.)).rgb,n2=texture(tN,vec3(w/11.+.37,${L.asphalt2}.)).rgb;
float age=smoothstep(.42,.62,vn(w*.04+3.));vec3 alb=pow(mix(t1*1.06,t2*1.15,.22+.5*age),vec3(2.2));float R=mix(n1.b,n2.b,.5)*.92+.05;vec2 nm=(n1.rg*2.-1.)*.9+(n2.rg*2.-1.)*.7;
float junction=step(aa,7.5)*step(bb,7.5);
// jejak ban di tengah lajur, tambalan aspal
float tr=0.;for(int k=0;k<2;k++){float lc=k==0?1.9:5.5;tr+=exp(-pow((abs(aa-lc)-.78)/.24,2.));}alb*=1.-.20*tr*(1.-junction);alb*=.86+.30*vn(w*.7);alb*=1.-.22*exp(-pow((aa-1.9)/.5,2.))*(1.-smoothstep(12.,30.,bb));
float app=vert?-sign(a*b):sign(a*b);float white=0.,yel=0.,red=0.;
if(bb>7.5){float in1=step(12.8,bb);
 white=max(white,in1*max(bx(aa,.09,.21),0.));
 white=max(white,in1*bx(aa,3.64,3.76)*(1.-step(3.,mod(bb-13.,7.5))*step(20.,bb)));
 white=max(white,in1*bx(aa,7.02,7.14));
 white=max(white,bx(bb,8.4,11.2)*step(aa,7.1)*bx(mod(aa+.32,1.1),.28,.82));
 if(app>0.)white=max(white,bx(bb,12.35,12.75)*step(aa,7.1)*step(.1,aa));
 if(app>0.)red=bx(bb,13.05,16.8)*bx(aa,.35,6.9);
 white=max(white,step(0.,app)*bx(bb,16.8,16.95)*bx(aa,.3,7.));
}else{float e=max(aa,bb);vec2 ij=floor(w/P+.5);if(mod(ij.x+ij.y,3.)<.5&&e<6.3){float g1=mod(c.x+c.y+100.,2.4),g2=mod(c.x-c.y+100.,2.4);yel=max(max(bx(g1,.1,.3),bx(g2,.1,.3)),bx(e,6.05,6.25));}}
float wear=smoothstep(.18,.62,vn(w*3.1)*.6+vn(w*11.)*.4+.10-.12*tr);
alb=mix(alb,alb*.45+vec3(.30,.035,.025),red*.75*wear);alb=mix(alb,vec3(.72,.71,.67),white*wear*.93);alb=mix(alb,vec3(.78,.50,.04),yel*wear*.9);R=mix(R,.62,max(white,yel)*wear);
float ad=smoothstep(6.4,7.5,aa)*step(7.5,bb);alb*=1.-.28*ad;
float wet=wetMask(w);float damp=smoothstep(.0,.9,wet);float dw=vn(w*.085+7.);alb*=1.-.55*wet;R=mix(R,.045,wet);nm*=1.-.97*wet;R*=1.-.12*smoothstep(.45,.6,dw);
vec3 wn=normalize(vec3(nm.x,1.35,-nm.y));diffuseColor.rgb=alb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=R;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(wn,0.)).xyz);'); };
  return m;
}
export function leafMaterial(map, uTime, sun) {
  const m = new T.MeshStandardMaterial({ map, alphaTest: .42, side: T.DoubleSide, roughness: .62 }); const u = { uT: uTime, uSun: { value: sun } };
  const sway = 'vec3 ip=vec3(instanceMatrix[3]);float sw=max(0.,position.y-1.)*.012;transformed.x+=sin(uT*1.3+ip.x+position.z*.8)*sw;transformed.z+=cos(uT*1.1+ip.z+position.x*.9)*sw;';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;varying float vH;varying float vRnd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=length(normal.xz)*.5+normal.y*.5;' + sway + 'vRnd=fract(ip.x*.37+ip.z*.61);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSun;varying float vH;varying float vRnd;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vec3(.80,.86,.72),vec3(1.12,1.05,.86),vRnd)*mix(.62,1.05,smoothstep(-.5,.8,vH));')
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      // cahaya matahari menembus daun (translucency)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{vec3 sv=normalize((viewMatrix*vec4(uSun,0.)).xyz);float back=max(0.,dot(-normal,sv));float vw=pow(max(0.,dot(normalize(vViewPosition),-sv)),3.);
#if NUM_DIR_LIGHTS > 0
float sh=1.;
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
sh=.55;
#endif
reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.12,.35)*directionalLights[0].color*sh*(.16*back+.45*vw);
#endif
}`); };
  const dm = new T.MeshDepthMaterial({ map, alphaTest: .42, side: T.DoubleSide }); dm.onBeforeCompile = s => { s.uniforms.uT = uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + sway); };
  return [m, dm];
}
export async function loadTrees(base = 'tree/') {
  const [j, b] = await Promise.all([fetch(base + 'tree.json').then(r => r.json()), loadData(base + 'tree-data.json')]); const o = {};
  const mk = (p, trunk) => { if (!p) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(b, p.pos, p.v * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(b, p.nor, p.v * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(b, p.uv, p.v * 2), 2)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, p.idx, p.n), 1)); if (trunk) { g.setAttribute('layer', new T.BufferAttribute(new Float32Array(p.v).fill(L.bark), 1)); g.setAttribute('tint', new T.BufferAttribute(new Float32Array(p.v * 3).fill(1), 3)); } return g; };
  for (const k in j) o[k] = { trunk: mk(j[k].trunk, true), near: mk(j[k].near), far: mk(j[k].far) }; return o;
}
export class City {
  constructor(scene, mat, road, leaf, trees, R, treeDist) { this.scene = scene; this.R = R; this.td = treeDist; this.lib = MAP.map((t, i) => null); this.slots = []; this.key = null; this.mat = mat;
    this.ground = new T.Mesh(new T.PlaneGeometry(1500, 1500, 24, 24).rotateX(-Math.PI / 2), road); this.ground.receiveShadow = true; scene.add(this.ground);
    for (let k = 0; k < (2 * R + 1) ** 2; k++) { const m = new T.Mesh(new T.BufferGeometry(), mat); m.receiveShadow = true; SHADE.cast(m); m.matrixAutoUpdate = false; scene.add(m); this.slots.push(m); const a = k % (2 * R + 1) - R, b = Math.floor(k / (2 * R + 1)) - R; if (Math.abs(a) < 3 && Math.abs(b) < 3) { const s = SHADE.add(new T.Mesh(m.geometry, SHADE.mat), scene); s.matrixAutoUpdate = false; m.userData.s = s; } }
    this.tm = {}; const N = { ash: 260, oak: 260, palm: 200, bush: 500 }; for (const k in trees) { const f = (g, mt, n, dm) => { if (!g) return null; const q = new T.InstancedMesh(g, mt, n); q.frustumCulled = false; if (k !== 'bush') SHADE.cast(q); q.receiveShadow = true; q.count = 0; if (dm) q.customDepthMaterial = dm; scene.add(q); return q; }; const sh = (g, dm) => { if (!g || k === 'bush') return null; const q = SHADE.add(new T.InstancedMesh(g, SHADE.mat, 140), scene); q.frustumCulled = false; q.count = 0; if (dm) q.customDepthMaterial = dm; return q; }; this.tm[k] = { trunk: f(trees[k].trunk, mat, N[k]), near: f(trees[k].near, leaf[0], N[k], leaf[1]), far: f(trees[k].far, leaf[0], N[k], leaf[1]), st: sh(trees[k].trunk && lite(trees[k].trunk, .16)), sl: sh(trees[k].far, leaf[1]) }; if (this.tm[k].sl) this.tm[k].sl.instanceMatrix = this.tm[k].st ? this.tm[k].st.instanceMatrix : this.tm[k].sl.instanceMatrix; }
    this.treeAt = new T.Vector3(1e9, 0, 0); this.fr = new T.Frustum(); }
  block(i, j) { const id = blockId(i, j); return this.lib[id] || (this.lib[id] = new Block(MAP[id], id + 1)); }
  prebuild(n) { for (let i = 0; i < 25; i++) if (!this.lib[i]) { this.lib[i] = new Block(MAP[i], i + 1); if (--n <= 0) return i + 1; } return 25; }
  update(x, z, cam) { const i = Math.floor(x / P), j = Math.floor(z / P), key = i + ',' + j; this.ground.position.set(Math.round(x / 40) * 40, 0, Math.round(z / 40) * 40);
    if (key !== this.key) { this.key = key; let k = 0; for (let b = -this.R; b <= this.R; b++)for (let a = -this.R; a <= this.R; a++) { const m = this.slots[k++]; const K = this.block(i + a, j + b); m.geometry = this.hemat && Math.max(Math.abs(a), Math.abs(b)) > 1 ? K.far ||= solid(K.geo, true) : K.geo; m.position.set((i + a + .5) * P, 0, (j + b + .5) * P); m.updateMatrix(); m.matrixWorldNeedsUpdate = true; const s = m.userData.s; if (s) { const B = this.block(i + a, j + b); s.geometry = B.solid ||= solid(B.geo); s.userData.off = this.hemat && Math.max(Math.abs(a), Math.abs(b)) > 1; s.matrix.copy(m.matrix); s.matrixWorldNeedsUpdate = true; } } }
    // pohon: hanya yang dekat dan terlihat
    const M = new T.Matrix4(), q = new T.Quaternion(), S = new T.Vector3(), V = new T.Vector3(), up = new T.Vector3(0, 1, 0), sp = new T.Sphere(); this.fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const c = {}; for (const k in this.tm) c[k] = [0, 0, 0, 0]; const SR = this.sr || 90; const Rb = Math.min(this.R, 3), D1 = this.td, D2 = D1 * 4.2;
    for (let b = -Rb; b <= Rb; b++)for (let a = -Rb; a <= Rb; a++) { const B = this.block(i + a, j + b), ox = (i + a + .5) * P, oz = (j + b + .5) * P; for (const [k, tx, tz, s, r, y] of B.trees) { V.set(ox + tx, y, oz + tz); const d = Math.hypot(V.x - cam.position.x, V.z - cam.position.z); if (d > (k === 'bush' ? D2 * .45 : D2)) continue; sp.center.set(V.x, 4, V.z); sp.radius = 9; const see = this.fr.intersectsSphere(sp), t = this.tm[k], cc = c[k], cast = this.hemat && t.sl && d < SR && cc[3] < 140; if (!see && !cast && (this.hemat || d > 45)) continue; M.compose(V, q.setFromAxisAngle(up, r), S.setScalar(s)); if (cast) (t.st || t.sl).setMatrixAt(cc[3]++, M); if (!see && this.hemat) continue; if (t.trunk && cc[0] < t.trunk.instanceMatrix.count) t.trunk.setMatrixAt(cc[0]++, M); const near = d < (k === 'bush' ? D1 * .8 : D1), h = near ? 1 : 2, mm = near ? t.near : t.far; if (cc[h] < mm.instanceMatrix.count) mm.setMatrixAt(cc[h]++, M); } }
    for (const k in this.tm) { const t = this.tm[k];[t.trunk, t.near, t.far].forEach((m, h) => { if (m) { m.count = c[k][h]; m.instanceMatrix.needsUpdate = true; } }); if (t.sl) { t.sl.count = c[k][3]; if (t.st) t.st.count = c[k][3]; (t.st || t.sl).instanceMatrix.needsUpdate = true; } } }
  // dorong lingkaran keluar dari bangunan. Mengembalikan normal tabrakan atau null
  collide(p, r, y = 0) { let hit = null; const i0 = Math.floor((p.x - r) / P), i1 = Math.floor((p.x + r) / P), j0 = Math.floor((p.z - r) / P), j1 = Math.floor((p.z + r) / P);
    for (let i = i0; i <= i1; i++)for (let j = j0; j <= j1; j++) { const B = this.block(i, j), ox = (i + .5) * P, oz = (j + .5) * P; for (const [a, b, c, d, h] of B.rects) { const x = p.x - ox, z = p.z - oz, cx = Math.max(a, Math.min(b, x)), cz = Math.max(c, Math.min(d, z)); let dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz); if (l >= r) continue; if (l < 1e-5) { const e = [[x - a, -1, 0], [b - x, 1, 0], [z - c, 0, -1], [d - z, 0, 1]].sort((q, w) => q[0] - w[0])[0]; p.x += e[1] * (e[0] + r); p.z += e[2] * (e[0] + r); hit = [e[1], e[2]]; } else { dx /= l; dz /= l; p.x += dx * (r - l); p.z += dz * (r - l); hit = [dx, dz]; } }
      for (const [cx, cz, cr] of B.circles) { let dx = p.x - ox - cx, dz = p.z - oz - cz; const l = Math.hypot(dx, dz), R = r + cr; if (l < R && l > 1e-5) { dx /= l; dz /= l; p.x += dx * (R - l); p.z += dz * (R - l); hit = [dx, dz]; } } } return hit; }
  // jarak kamera bebas dari dinding
  clear(ax, az, bx, bz, y) { let t = 1; const steps = 14; for (let s = 1; s <= steps; s++) { const u = s / steps, x = ax + (bx - ax) * u, z = az + (bz - az) * u, i = Math.floor(x / P), j = Math.floor(z / P), B = this.block(i, j), lx = x - (i + .5) * P, lz = z - (j + .5) * P; for (const [a, b, c, d, h] of B.rects) if (h > y && lx > a - .35 && lx < b + .35 && lz > c - .35 && lz < d + .35) return Math.max(.12, (s - 1) / steps); } return t; }
}
