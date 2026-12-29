// Data biner (model, animasi) disimpan sebagai JSON berisi teks base64.
export async function loadData(url) { const s = atob(await fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.json(); })), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
