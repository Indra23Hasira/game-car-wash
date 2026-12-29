// Catatan: manifest sengaja memakai display standalone tanpa orientation. Di Xiaomi (HyperOS/MIUI) aplikasi terpasang
// tidak mau terbuka bila manifest meminta fullscreen atau arah layar tetap. Layar penuh dan mode mendatar diminta di sini saat layar disentuh.
// Layar penuh, pasang ke layar utama, layar tetap menyala, dan simpanan untuk main tanpa internet.
const $ = i => document.getElementById(i), root = document.documentElement;
const installed = matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iPad = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ios = navigator.standalone === true, touch = matchMedia('(pointer: coarse)').matches, inFull = () => document.fullscreenElement || document.webkitFullscreenElement;
const can = document.fullscreenEnabled || document.webkitFullscreenEnabled;
async function full() {
  try { await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen?.()); } catch { return; }
  try { await screen.orientation?.lock?.('landscape'); } catch { /* perangkat ini tidak bisa mengunci arah layar */ }
}
let playing = false, lock = null;
async function awake() { try { if (playing && document.visibilityState === 'visible' && (!lock || lock.released)) lock = await navigator.wakeLock?.request('screen'); } catch { /* tidak didukung */ } }
document.addEventListener('visibilitychange', awake);
$('go').addEventListener('click', () => { playing = true; awake(); if (touch && can && !ios && !inFull()) full(); });
// aplikasi terpasang: minta layar penuh lagi pada sentuhan berikutnya setelah kembali dari aplikasi lain
let again = false; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') again = true; });
document.addEventListener('pointerup', () => { if (again && playing && installed && touch && can && !ios && !inFull()) full(); again = false; }, true);
// tombol layar penuh hanya muncul bila perangkat mendukung
if (can && !ios) {
  const b = $('full'); b.classList.remove('hide');
  b.addEventListener('click', () => { if (inFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else full(); });
}
// pasang ke layar utama
let ask = null; const btn = $('pasang'), tip = $('carapasang');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (!installed) btn.classList.remove('hide'); });
btn.addEventListener('click', async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; btn.classList.add('hide'); });
addEventListener('appinstalled', () => btn.classList.add('hide'));
if (iPad && !installed) tip.classList.remove('hide');
// cegah cubit-perbesar dan menu tekan lama
for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());
// simpan berkas game setelah bengkel dan kota selesai dimuat, supaya tidak berebut jaringan
if ('serviceWorker' in navigator && isSecureContext) {
  const had = !!navigator.serviceWorker.controller; let once = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !once && !playing) { once = true; location.reload(); } });
  const reg = () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(r => {
    const go = w => { if (w && had && !playing) w.postMessage('pakai'); };
    go(r.waiting); r.update().catch(() => {}); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') go(w); }); });
  }).catch(() => {});
  const wait = () => window.READY && window.KOTA ? reg() : setTimeout(wait, 500); wait();
}
