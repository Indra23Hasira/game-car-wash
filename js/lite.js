// Versi ringan sebuah model: titik-titik yang berdekatan digabung. Datanya tetap dipakai bersama, hanya daftar segitiganya yang baru.
import * as T from 'three';
import { loadData } from './data.js';
export function lite(g, cell, look = false) {
  const p = g.attributes.position, n = g.attributes.normal, c = look && g.attributes.col, m = look && g.attributes.mat, ix = g.index.array, N = p.count, map = new Uint32Array(N), seen = new Map();
  for (let i = 0; i < N; i++) { let k = Math.round(p.getX(i) / cell) + ',' + Math.round(p.getY(i) / cell) + ',' + Math.round(p.getZ(i) / cell); if (look) k += '|' + Math.round(n.getX(i) * 1.4) + Math.round(n.getY(i) * 1.4) + Math.round(n.getZ(i) * 1.4) + (c ? '|' + Math.round(c.getX(i) * 5) + Math.round(c.getY(i) * 5) + Math.round(c.getZ(i) * 5) : '') + (m ? '|' + Math.round(m.getY(i)) + Math.round(m.getZ(i) * 4) : ''); const s = seen.get(k); if (s === undefined) { seen.set(k, i); map[i] = i; } else map[i] = s; }
  const out = [], dup = new Set(); for (let i = 0; i < ix.length; i += 3) { const a = map[ix[i]], b = map[ix[i + 1]], d = map[ix[i + 2]]; if (a === b || b === d || a === d) continue; if (!look) { const k = [a, b, d].sort((x, y) => x - y).join(); if (dup.has(k)) continue; dup.add(k); } out.push(a, b, d); }
  return share(g, out);
}
// model ringan mobil dan karakter yang dibuat sebelumnya oleh alat/lod.mjs
export async function loadLod(V, boy) { try { const [j, b] = await Promise.all([fetch('veh/lod.json').then(r => r.json()), loadData('veh/lod-data.json')]); for (const k in j) { const [a, n] = k.split('.'), g = a === 'boy' ? boy.full : V[a].geo[n], ix = new Uint16Array(b, j[k][0] * 2, j[k][1]), o = share(g, ix); if (a === 'boy') boy.lod = o; else if (n !== 'interior') (V[a].mid ||= {})[n] = o; } } catch (e) { console.warn('lod', e.message); } }
// bayangan gedung: tanpa trotoar, kabel, dan bagian yang sangat tipis
export function solid(g, far = false) { const p = g.attributes.position.array, ix = g.index.array, out = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3();
  for (let i = 0; i < ix.length; i += 3) { a.fromArray(p, ix[i] * 3); b.fromArray(p, ix[i + 1] * 3); c.fromArray(p, ix[i + 2] * 3); const low = Math.max(a.y, b.y, c.y) < .3; if (low && !far) continue; const l = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), s = u.subVectors(b, a).cross(v.subVectors(c, a)).length(); if (!low && (s / l < (far ? .16 : .06) || (far && l < .9))) continue; out.push(ix[i], ix[i + 1], ix[i + 2]); }
  return share(g, out); }
export function share(g, ix) { const o = new T.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(g.attributes.position.count > 65535 ? new T.Uint32BufferAttribute(ix, 1) : new T.Uint16BufferAttribute(ix, 1)); o.boundingSphere = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); return o; }

// Bayangan mode Ringan: model asli tidak membuat bayangan, digantikan model sederhana yang hanya tampil saat peta bayangan dibuat.
export const SHADE = { on: false, list: [], full: [], mat: new T.MeshBasicMaterial(), sync: [],
  cast(m) { m.castShadow = !this.on; this.full.push(m); return m; },
  add(m, parent) { m.castShadow = true; m.receiveShadow = false; m.visible = false; this.list.push(m); parent.add(m); return m; },
  mode(on) { this.on = on; for (const m of this.full) m.castShadow = !on; },
  show(v) { if (!this.on) return; if (v) for (const f of this.sync) f(); for (const m of this.list) m.visible = v && !m.userData.off; } };
