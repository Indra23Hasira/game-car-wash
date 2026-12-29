// Satu material untuk semua kendaraan: warna, kekasaran, logam, cat, dan lampu disimpan per titik.
import { loadData } from './data.js';
import * as T from 'three';
export const vehU = { uNight: { value: 0 } };
export function vehMaterial({ instanced = false, stripe = 0, env = 1.15 } = {}) {
  const m = new T.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: env });
  m.userData = { paint: { value: new T.Color('#e8720c') }, lights: { value: new T.Vector4(0, 0, 0, 0) }, stripe: { value: stripe } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uPaint: m.userData.paint, uLights: m.userData.lights, uStripe: m.userData.stripe });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 col;attribute vec4 mat;varying vec4 vC;varying vec4 vM;varying vec3 vP0;varying vec3 vN0;
${instanced ? 'attribute vec3 iPaint;attribute vec4 iLights;varying vec3 vPaint;varying vec4 vL;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vC=col;vM=mat;vP0=position;vN0=normal;${instanced ? 'vPaint=iPaint;vL=iLights;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vC;varying vec4 vM;varying vec3 vP0;varying vec3 vN0;uniform vec3 uPaint;uniform vec4 uLights;uniform float uStripe;
${instanced ? 'varying vec3 vPaint;varying vec4 vL;' : '#define vPaint uPaint\n#define vL uLights'}`)
      .replace('#include <color_fragment>', `
float isP=step(.5,vM.g);vec3 cc=vC.rgb*vC.rgb;float rgh=vC.a,mtl=vM.r;
if(isP>.5){cc=vPaint;rgh=.34;mtl=.35;
 if(uStripe>.5){float ax=abs(vP0.x);float w=fwidth(vP0.x)+1e-4;float k=smoothstep(.055-w,.055+w,ax)*(1.-smoothstep(.36-w,.36+w,ax));k*=smoothstep(.35,.5,vN0.y+smoothstep(2.2,2.45,abs(vP0.z))*.3);cc=mix(cc,vec3(.012),k);}}
diffuseColor.rgb=cc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rgh;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mtl;')
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=isP;')
      .replace('#include <emissivemap_fragment>', `
{float l=vM.b;vec3 e=vec3(0.);if(l>.9)e=vec3(2.6,.06,.03)*(.10+vL.y);else if(l>.6)e=vec3(3.,1.1,.05)*(vP0.x>0.?vL.z:vL.w);else if(l>.3)e=vec3(3.,2.9,2.6)*(.12+vL.x);totalEmissiveRadiance+=e;}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vM.a;reflectedLight.indirectSpecular*=vM.a;');
  };
  m.customProgramCacheKey = () => 'veh' + instanced;
  return m;
}
export async function loadVehicles(base = 'veh/') {
  const [j, b] = await Promise.all([fetch(base + 'veh.json').then(r => r.json()), loadData(base + 'veh-data.json')]);
  const geo = p => { if (!p || !p.v) return null; const g = new T.BufferGeometry(), f = new Float32Array(p.v * 3), q = new Int16Array(b, p.p, p.v * 3); for (let i = 0; i < f.length; i++) f[i] = q[i] / 6000;
    g.setAttribute('position', new T.BufferAttribute(f, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b, p.n, p.v * 4), 4, true)); g.setAttribute('col', new T.BufferAttribute(new Uint8Array(b, p.c, p.v * 4), 4, true)); g.setAttribute('mat', new T.BufferAttribute(new Uint8Array(b, p.m, p.v * 4), 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, p.i, p.n3), 1)); g.computeBoundingSphere(); return g; };
  const out = {}; for (const [k, v] of Object.entries(j)) { out[k] = { ...v, geo: {} }; for (const [n, p] of Object.entries(v.parts)) out[k].geo[n] = geo(p); }
  // model asal mobil sport disimpan dengan roda depan membelok 30 derajat: luruskan supaya porosnya tepat di sumbu x
  const w = out.super.geo.wheel; w.rotateY(Math.PI / 6);
  // kaliper rem (oranye) dipisah supaya tidak ikut berputar bersama ban
  const c = w.attributes.col, ix = Array.from(w.index.array), tyre = [], cal = []; for (let i = 0; i < ix.length; i += 3) (c.getX(ix[i]) > .6 && c.getZ(ix[i]) < .35 ? cal : tyre).push(ix[i], ix[i + 1], ix[i + 2]);
  const g = w.clone(); g.setIndex(cal); w.setIndex(tyre); out.super.geo.caliper = g; return out;
}
