// ═══════════════════════════════════════════════════════
// DUENDE CAZADOR — cuenta, Telegram y compartir (solo la version web)
//
// El paquete de YouTube Playables NO lleva este archivo (tools/cazador_zip.py
// quita el bloque <!--WEB-->): alli no se permiten cuentas ni llamadas fuera.
// juego.js mira window.__cazNube cuando lo necesita; si no esta (YouTube, o
// el servidor no responde) el juego sigue igual, guardando en este aparato.
//
// Identidad: la misma que Duende Quest en este navegador (Telegram dentro de
// la Mini App, la sesion de correo o el invitado dq_mmo_tok), como Chicha Wars.
// ═══════════════════════════════════════════════════════
const URL_JUEGO = 'https://duendequest.com/cazador/';
let sb = null;

async function tokenWeb() {
  try {
    if (!window.supabase || !window.SUPABASE_URL) return null;
    sb = sb || window.__dqSb || (window.__dqSb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY));
    const { data } = await sb.auth.getSession();
    return data && data.session ? data.session.access_token : null;
  } catch (e) { return null; }
}
function tokInvitado() {
  let t = null;
  try { t = localStorage.getItem('dq_mmo_tok'); } catch (e) {}
  if (!/^[a-f0-9]{32}$/.test(t || '')) {
    const b = new Uint8Array(16); crypto.getRandomValues(b);
    t = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem('dq_mmo_tok', t); } catch (e) {}
  }
  return t;
}
const tg = () => { const w = window.Telegram && window.Telegram.WebApp; return w && w.initData ? w : null; };
async function auth() {
  if (window.__tgListo) await window.__tgListo;
  const w = tg();
  if (w) return { k: 'tg', d: w.initData };
  const tok = await tokenWeb();
  if (tok) return { k: 'web', tok };
  return { k: 'inv', tok: tokInvitado() };
}
// El SDK de Supabase se carga con defer: lo esperamos como mucho 4 s.
const sdkListo = new Promise(r => { let n = 0; const f = () => (window.supabase && window.SUPABASE_URL) || n++ > 40 ? r() : setTimeout(f, 100); f(); });

let ultimaAuth = 'inv';
async function pedir(a, datos = {}) {
  await sdkListo;
  try {
    const au = await auth(); ultimaAuth = au.k;
    // Con cuenta: las monedas ganadas como invitado en este aparato pasan a la cuenta (solo este navegador tiene el token).
    if (a === 'cargar' && au.k !== 'inv') { let t = null; try { t = localStorage.getItem('dq_mmo_tok'); } catch (e) {} if (/^[a-f0-9]{32}$/.test(t || '')) datos = { ...datos, inv: t }; }
    const r = await fetch('/mmo/caz', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ auth: au, a, ...datos }) });
    return await r.json().catch(() => ({ ok: false }));
  } catch (e) { return { ok: false, red: true }; }
}

function vibrar(tipo) {
  const w = tg();
  try {
    if (w && w.HapticFeedback) {
      if (tipo === 'exito') w.HapticFeedback.notificationOccurred('success');
      else if (tipo === 'error') w.HapticFeedback.notificationOccurred('error');
      else w.HapticFeedback.impactOccurred(tipo === 'fuerte' ? 'heavy' : 'light');
      return true;
    }
  } catch (e) {}
  return false;
}

async function abrirCuenta(alListo) {
  await sdkListo;
  try {
    const m = await import('/js/cuenta.js?v=470');
    m.abrirCuenta({ modo: 'crear', sb: () => sb || window.__dqSb, nota: 'Guarda tu colección, tus insignias y tu puesto en el ranking. Es la misma cuenta de Duende Quest.', alListo });
  } catch (e) { location.href = '/mmo/#cuenta'; }
}

// Comparte la tarjeta del récord: Telegram → su ventana de compartir; celular → menú del sistema con la imagen;
// PC → descarga la imagen. Devuelve lo que paso, para el aviso del juego.
async function compartir(blob, texto) {
  const url = URL_JUEGO + '?utm_source=compartir';
  const w = tg();
  if (w) { try { w.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(texto)); return 'tg'; } catch (e) {} }
  try {
    const f = blob && new File([blob], 'duende-cazador.png', { type: 'image/png' });
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: texto + ' ' + url }); return 'ok'; }
    if (navigator.share) { await navigator.share({ text: texto, url }); return 'ok'; }
  } catch (e) { if (e && e.name === 'AbortError') return 'cancelado'; }
  if (blob) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'duende-cazador.png';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return 'descarga';
  }
  return 'no';
}

window.__cazNube = {
  pedir,
  vibrar,
  abrirCuenta,
  compartir,
  get invitado() { return ultimaAuth === 'inv'; },
  get enTelegram() { return !!tg(); },
  idioma() { const w = tg(); return (w && w.initDataUnsafe && w.initDataUnsafe.user && w.initDataUnsafe.user.language_code) || ''; },
};
window.dispatchEvent(new Event('caz-nube'));
