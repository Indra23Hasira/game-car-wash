// Daftar sepuluh mobil dan bentuknya.
import * as T from 'three';
import { BUAT, gabung, lampuPolisi } from './buat.js';
// hub = velg bawaan (lihat AWAL di wheels.js), hias = stiker bawaan [gambar, sisi k/a/d, y, z, ukuran]
export const KINDS = [
  { id: 'muscle', nama: 'Mobil balap hijau', warna: '#169b2c', garis: 1 },
  { id: 'super', nama: 'Mobil sport oranye', warna: '#f06c05', garis: 0 },
  { id: 'jip', nama: 'Mobil jip', warna: '#c8a96a', garis: 0, laju: [14, 5.4] },
  { id: 'polisi', nama: 'Mobil polisi', warna: '#f3f6f9', garis: 0, dari: 'sedan', hub: 'polisi', laju: [16, 6.4], pita: ['#1450d2', .40, .60], hias: [['polisi', 'k', .78, -.05, .95], ['lencana', 'a', 0, 1.55, .62]] },
  { id: 'pemadam', nama: 'Mobil pemadam kebakaran', warna: '#d5140c', garis: 0, laju: [13.5, 5.2], hias: [['satutiga', 'k', 1.0, 1.78, .5]] },
  { id: 'bus', nama: 'Bus sekolah', warna: '#ffb000', garis: 0, laju: [12.5, 4.8], hias: [['sekolah', 'k', 1.14, -.55, 1.15]] },
  { id: 'sport', nama: 'Mobil sport ungu', warna: '#6d28d9', garis: 0, hub: 'sport', laju: [17, 6.8] },
  { id: 'truk', nama: 'Truk pasir', warna: '#ff7d00', garis: 0, laju: [12.5, 4.8] },
  { id: 'angkot', nama: 'Angkot', warna: '#1f78c8', garis: 0, laju: [13.5, 5.4] },
  { id: 'hatch', nama: 'Mobil kota', warna: '#12a89d', garis: 0, hub: 'kota', laju: [14, 5.8] }];
export const jenis = k => KINDS.find(x => x.id === k);
const jadi = {};
// bentuk dibuat saat mobilnya pertama kali dipilih
export function bentuk(k, V) { if (jadi[k]) return jadi[k]; const J = jenis(k); let v;
  if (BUAT[k]) { const { geo, ...o } = BUAT[k](); v = { ...o, geo: { body: geo } }; } else { const a = V[J.dari || k]; v = J.hub ? { ...a, geo: { body: a.geo.body }, hub: J.hub } : a; }
  if (k === 'polisi') { const p = v.geo.body.attributes.position; let y = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) + .25) < .2 && Math.abs(p.getX(i)) < .3) y = Math.max(y, p.getY(i)); y += .015; v.geo.body = gabung(v.geo.body, lampuPolisi(y, -.25)); v.sirene = [[-.27, y + .075, -.25, .2, '#ff2a1c'], [.27, y + .075, -.25, .2, '#2a6bff']]; }
  v.geo.body.computeBoundingBox(); v.tinggi = v.geo.body.boundingBox.max.y; return jadi[k] = v; }
export function lampuSirene([x, y, z, w, c]) { const s = new T.Shape(), a = w, b = .055, r = .04; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }).translate(0, 0, -.08), new T.MeshPhysicalMaterial({ color: c, roughness: .12, clearcoat: 1, emissive: c, emissiveIntensity: .25 })); m.position.set(x, y, z); return m; }
