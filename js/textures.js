// Memuat foto tekstur (warna, normal+kekasaran, AO+kaca) ke dalam texture array di GPU.
import * as T from 'three';
export const LAYERS = ['asphalt', 'asphalt2', 'grass', 'plaster', 'brick', 'concrete', 'rooftile', 'roofgrey', 'cobble', 'f_glass', 'f_teal', 'f_white', 'f_brick', 'f_stone', 'f_brown', 'f_cream', 'f_mid', 'bark', 'paver', 'tactile', 'w_ruko', 'w_modern', 'w_brick', 'w_house', 'w_door', 's_mart', 's_cafe', 's_roll'];
export const L = Object.fromEntries(LAYERS.map((n, i) => [n, i]));
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), cam = new T.Camera();
export async function loadArrays(renderer, size, onStep, an = 8) {
  const mk = s => { const r = new T.WebGLArrayRenderTarget(s, s, LAYERS.length, { type: T.UnsignedByteType, format: T.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: Math.min(an, renderer.capabilities.getMaxAnisotropy()) }); renderer.initRenderTarget(r); r.texture.generateMipmaps = false; return r; };
  const rt = { c: mk(size), n: mk(size), a: mk(Math.min(512, size)) };
  const mat = new T.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}', depthTest: false, depthWrite: false });
  quad.material = mat; const tl = new T.TextureLoader(); const jobs = [];
  LAYERS.forEach((n, i) => { for (const k of 'cna') jobs.push([n, i, k]); });
  let last = null; const done = { c: 0, n: 0, a: 0 };
  const work = async () => { while (jobs.length) { const [n, i, k] = jobs.shift(); let t; for (let q = 0; q < 3 && !t; q++) t = await tl.loadAsync(`tex/${n}_${k}.webp`).catch(() => null); if (!t) throw new Error('tekstur ' + n);
    t.colorSpace = T.NoColorSpace; t.generateMipmaps = size < 1024; t.minFilter = size < 1024 ? T.LinearMipmapLinearFilter : T.LinearFilter; mat.uniforms.t.value = t;
    done[k]++; rt[k].texture.generateMipmaps = done[k] === LAYERS.length; renderer.setRenderTarget(rt[k], i); renderer.render(quad, cam); renderer.setRenderTarget(null); t.dispose(); onStep(); } };
  await Promise.all(Array.from({ length: 6 }, work));
  return { c: rt.c.texture, n: rt.n.texture, a: rt.a.texture };
}
export function signAtlas() {
  const names = [['Toko Roti Manis', '#7a2d12', '#ffe9c4'], ['Warung Nusantara', '#0e5a3a', '#fff3cf'], ['Apotek Sehat', '#ffffff', '#0b8a4a'], ['Toko Mainan Ceria', '#e0322c', '#ffe04a'], ['Bengkel Jaya', '#1b2430', '#ffb21f'], ['Toko Buku Pintar', '#19488f', '#ffffff'], ['Es Krim Pelangi', '#f26a9c', '#ffffff'], ['Bakso Mantap', '#c41f1f', '#ffffff'],
  ['Toko Sepatu Lari', '#141414', '#ffffff'], ['Kue Bunda', '#fff0e0', '#a3345a'], ['Optik Terang', '#0d6f9c', '#ffffff'], ['Salon Cantik', '#5c2a74', '#ffd9f2'], ['Toko Elektronik', '#f2c21a', '#17233c'], ['Sate Madura', '#8c1c13', '#ffdf8a'], ['Kopi Pagi', '#2d1b12', '#e9c79a'], ['Buah Segar', '#2f8f3a', '#fff6b8'],
  ['Laundry Bersih', '#e8f5ff', '#1563b0'], ['Nasi Padang Raya', '#a31515', '#ffd23e'], ['Toko Sepeda', '#0b3d4f', '#8fe3c8'], ['Klinik Gigi', '#ffffff', '#1a7fc2'], ['Toko Ikan Hias', '#07407a', '#9fe6ff'], ['Martabak Manis', '#ffcf33', '#8a2b0c'], ['Toko Bunga', '#f7e4ee', '#b2225f'], ['Barbershop Keren', '#20242b', '#f4efe6'],
  ['Minimarket Kita', '#1a55b8', '#ffffff'], ['Toko Hewan', '#ef7b1a', '#ffffff'], ['Fotokopi Cepat', '#ffffff', '#c22020'], ['Ayam Geprek', '#d6330f', '#fff2c2'], ['Rumah Kain', '#6d1f3d', '#f6dcb4'], ['Bank Kota', '#0a2f5c', '#f2c94c'], ['Mie Ayam Enak', '#f6d21c', '#b01818'], ['Toko Bola', '#137a3c', '#ffffff']];
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d');
  names.forEach(([t, bg, fg], i) => { const x = i % 4 * 512, y = (i >> 2) * 128; g.fillStyle = bg; g.fillRect(x, y, 512, 128); const gr = g.createLinearGradient(0, y, 0, y + 128); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = gr; g.fillRect(x, y, 512, 128);
    g.strokeStyle = fg; g.globalAlpha = .7; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, 494, 110); g.globalAlpha = 1; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 76; do { g.font = `700 ${s}px "Baloo 2",system-ui,sans-serif`; s -= 3; } while (g.measureText(t).width > 450); g.fillText(t, x + 256, y + 70); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
