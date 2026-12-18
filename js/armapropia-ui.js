// ═══════════════════════════════════════════════════════
// TALLER DEL HERRERO — tu arma propia (v486), ventana común de CLASSIC y ORIGINS.
// Solo pinta y manda { t: 'ap', a: 'forjar', n, f, h, g, m } / { t: 'ap', a: 'poner'|'quitar' }.
// Todo lo valida y lo cobra el servidor (functions/mmo/armapropia.js).
//
//   const TA = crearTaller({ mandar, yo: () => yo, sfx });   TA.abrir() · TA.refrescar() · TA.forjada(ap)
//   dibujarArmaPropia(ctx, ap, x, y, escala, t)  → dibuja el arma de lado (mango en x,y, la hoja hacia arriba)
// ═══════════════════════════════════════════════════════
import { FORMAS_AP, FORMA_IDS, COLORES_AP, MATERIALES_AP, MATERIAL_AP_IDS, ARMA_PROPIA, costoArmaPropia, materialAbierto, verArmaPropia } from '/mmo/js/armapropia.js?v=501';
import { MATERIALES } from '/mmo/js/data.js?v=501';

const CSS = `
.dqa-fondo{position:fixed;inset:0;z-index:9000;background:rgba(4,8,6,.6);display:flex;align-items:center;justify-content:center;padding:10px}
.dqa{position:relative;width:min(560px,100%);max-height:min(90vh,800px);max-height:min(90dvh,800px);overflow:auto;overscroll-behavior:contain;border-radius:16px;padding:16px 14px 14px;
  background:linear-gradient(180deg,#26211c,#15120f 45%,#100d0b);border:1px solid rgba(251,146,60,.5);box-shadow:0 20px 60px rgba(0,0,0,.7);font:500 13px/1.45 var(--sans,system-ui,sans-serif);color:#eadfce}
.dqa h2{margin:0 34px 2px 0;font:900 20px/1.15 var(--display,Georgia,serif);color:#fdba74}
.dqa .dqa-sub{margin:0 0 10px;color:#bba98f;font-size:12px}
.dqa .dqa-x{position:absolute;top:10px;right:10px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(251,146,60,.5);background:#1d1813;color:#fdba74;font:900 16px sans-serif;cursor:pointer}
.dqa h3{margin:12px 0 6px;font:900 12px var(--sans,system-ui,sans-serif);color:#fdba74;letter-spacing:.5px;text-transform:uppercase}
.dqa-prev{display:flex;align-items:center;gap:12px;padding:10px;border-radius:14px;background:radial-gradient(circle at 30% 50%,#3a2a1a,#120d09 70%);border:1px solid rgba(251,146,60,.3)}
.dqa-prev canvas{flex:none;width:150px;height:150px}
.dqa-prev b{display:block;font:900 18px var(--display,Georgia,serif);color:#fff4e0;word-break:break-word}
.dqa-prev small{display:block;color:#bba98f}
.dqa input{width:100%;box-sizing:border-box;min-height:40px;padding:0 12px;border-radius:10px;border:1px solid rgba(251,146,60,.45);background:#0f0c09;color:#fff4e0;font:700 15px var(--sans,system-ui,sans-serif)}
.dqa-chips{display:flex;flex-wrap:wrap;gap:6px}
.dqa-chips button{appearance:none;cursor:pointer;min-height:36px;padding:0 10px;border-radius:10px;border:1px solid rgba(251,146,60,.3);background:#1d1813;color:#eadfce;font:800 12px var(--sans,system-ui,sans-serif)}
.dqa-chips button.si{border-color:#fdba74;background:#4a2b12;color:#fff4e0;box-shadow:0 0 0 2px rgba(253,186,116,.35)}
.dqa-chips button[disabled]{opacity:.4;cursor:default}
.dqa-sw{display:flex;flex-wrap:wrap;gap:6px}
.dqa-sw button{appearance:none;cursor:pointer;width:32px;height:32px;border-radius:8px;border:2px solid rgba(255,255,255,.15)}
.dqa-sw button.si{border-color:#fff;box-shadow:0 0 0 2px #fdba74}
.dqa-pago{margin-top:12px;padding:10px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(251,146,60,.25)}
.dqa-pago .no{color:#f87171}
.dqa-bot{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.dqa-bot button{appearance:none;cursor:pointer;flex:1;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid #fdba74;background:linear-gradient(180deg,#fdba74,#ea580c);color:#2a1204;font:900 14px var(--sans,system-ui,sans-serif)}
.dqa-bot button.sec{background:#1d1813;color:#fdba74}
.dqa-bot button[disabled]{opacity:.45;cursor:default}
`;
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nomMat = k => (MATERIALES[k] && MATERIALES[k].nombre) || k;

// Mezcla un color hex con blanco (k>0) o negro (k<0).
function tono(hex, k) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
  return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
}
// Dibuja el arma de lado: empuñadura en (x, y), hacia arriba. e: escala (1 ≈ 100 px de alto). ap: [n,f,h,g,m].
export function dibujarArmaPropia(c, ap, x, y, e = 1, t = 0) {
  const A = verArmaPropia(ap); if (!A) return;
  const H = A.hoja, G = A.guarda, claro = tono(H, 0.45), osc = tono(H, -0.35);
  c.save(); c.translate(x, y); c.scale(e, e);
  if (A.brillo > 0.3) { c.shadowColor = A.aura || H; c.shadowBlur = 6 + A.brillo * 14 + Math.sin(t * 3) * 3; }
  const R = (col, a, b, w, h) => { c.fillStyle = col; c.fillRect(a, b, w, h); };
  const poly = (col, pts) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
  const mango = (l = 22) => { R('#3b2a1e', -3, -2, 6, l); for (let i = 0; i < l; i += 5) R(tono(G, -0.3), -3, i, 6, 2); R(G, -5, l - 2, 10, 5); };
  switch (A.f) {
    case 'recta': mango(); R(G, -14, -6, 28, 6); poly(H, [-5, -6, 5, -6, 5, -78, 0, -88, -5, -78]); R(claro, -1, -84, 2, 76); break;
    case 'curva': mango(); R(G, -12, -6, 24, 6); poly(H, [-5, -6, 6, -6, 10, -40, 8, -72, -2, -90, 1, -70, 0, -40]); poly(claro, [3, -8, 5, -8, 8, -40, 6, -70, 0, -84, 4, -68, 4, -40]); break;
    case 'ancha': mango(26); R(G, -20, -8, 40, 8); poly(H, [-9, -8, 9, -8, 9, -82, 0, -96, -9, -82]); R(osc, -9, -82, 4, 74); R(claro, -1, -90, 2, 82); break;
    case 'sierra': { mango(); R(G, -13, -6, 26, 6); const p = [-5, -6]; for (let i = 0; i < 8; i++) p.push(-5, -10 - i * 9, -10, -14 - i * 9); p.push(-5, -84, 0, -92, 5, -84, 5, -6); poly(H, p); R(claro, 1, -86, 2, 78); break; }
    case 'hacha': R('#5a3d22', -3, -82, 6, 104); R(G, -4, 14, 8, 6); poly(H, [3, -78, 26, -90, 32, -66, 26, -44, 3, -54]); poly(claro, [26, -90, 32, -66, 26, -44, 29, -66]); poly(osc, [-3, -74, -14, -70, -14, -58, -3, -56]); break;
    case 'maza': R('#4a3420', -3, -50, 6, 72); R(G, -5, 14, 10, 6); c.fillStyle = H; c.beginPath(); c.arc(0, -62, 16, 0, Math.PI * 2); c.fill(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; poly(osc, [Math.cos(a) * 14, -62 + Math.sin(a) * 14, Math.cos(a + .3) * 24, -62 + Math.sin(a + .3) * 24, Math.cos(a + .5) * 14, -62 + Math.sin(a + .5) * 14]); } c.fillStyle = claro; c.beginPath(); c.arc(-5, -67, 5, 0, Math.PI * 2); c.fill(); break;
    case 'lanza': R('#6b4a2b', -2, -70, 4, 92); R(G, -5, -72, 10, 6); poly(H, [-7, -72, 7, -72, 0, -100]); R(claro, -1, -96, 2, 22); R(G, -3, 14, 6, 8); break;
    case 'baston': R('#5a3d22', -3, -70, 6, 92); R(G, -6, -74, 12, 6); c.fillStyle = H; c.beginPath(); c.arc(0, -84, 10, 0, Math.PI * 2); c.fill(); c.fillStyle = claro; c.beginPath(); c.arc(-3, -87, 4, 0, Math.PI * 2); c.fill(); poly(G, [-10, -80, -14, -92, -6, -86]); poly(G, [10, -80, 14, -92, 6, -86]); break;
    case 'tumi': R('#3b2a1e', -3, -10, 6, 30); c.fillStyle = G; c.beginPath(); c.arc(0, -22, 9, 0, Math.PI * 2); c.fill(); R(G, -8, -40, 16, 18); R(tono(G, -0.3), -5, -36, 3, 3); R(tono(G, -0.3), 2, -36, 3, 3); poly(G, [-10, -40, 10, -40, 6, -48, -6, -48]); R(H, -3, -60, 6, 14); c.fillStyle = H; c.beginPath(); c.arc(0, -64, 22, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(0, -60); c.fill(); c.fillStyle = claro; c.beginPath(); c.arc(0, -64, 22, Math.PI * 1.1, Math.PI * 1.9); c.arc(0, -64, 18, Math.PI * 1.9, Math.PI * 1.1, true); c.fill(); break;
  }
  c.restore();
  if (A.brillo >= 0.8) { c.save(); for (let i = 0; i < 4; i++) { const u = (t * 0.7 + i / 4) % 1; c.globalAlpha = 1 - u; c.fillStyle = A.aura || claro; c.fillRect(x + Math.sin(i * 2.1 + t) * 14 * e - 1.5, y - (20 + u * 80) * e, 3, 3); } c.restore(); }
}

export function crearTaller({ mandar, yo, sfx }) {
  if (!document.getElementById('dqa-css')) { const st = document.createElement('style'); st.id = 'dqa-css'; st.textContent = CSS; document.head.appendChild(st); }
  let fondo = null, sel = null, raf = 0;
  const ruido = () => { try { sfx && sfx(); } catch (e) {} };
  const Y = () => yo() || {};
  function inicial() {
    const ap = Y().ap;
    return ap && FORMAS_AP[ap.f] ? { n: ap.n || '', f: ap.f, h: ap.h | 0, g: ap.g | 0, m: ap.m || 'acero' } : { n: '', f: 'recta', h: 0, g: 3, m: 'acero' };
  }
  function cerrar() { if (fondo) fondo.remove(); fondo = null; cancelAnimationFrame(raf); }
  function abrir() {
    sel = inicial();
    if (!fondo) {
      fondo = document.createElement('div'); fondo.className = 'dqa-fondo';
      fondo.innerHTML = '<div class="dqa" role="dialog" aria-label="Taller del Herrero"><button class="dqa-x" aria-label="Cerrar">✕</button><div class="dqa-in"></div></div>';
      fondo.onclick = e => { if (e.target === fondo) cerrar(); };
      fondo.querySelector('.dqa-x').onclick = cerrar;
      fondo.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') cerrar(); });
      fondo.addEventListener('keyup', e => e.stopPropagation());
      document.body.appendChild(fondo);
    }
    pintar();
    const anima = () => { if (!fondo) return; const cv = fondo.querySelector('.dqa-prev canvas'); if (cv) { const c = cv.getContext('2d'); c.clearRect(0, 0, 300, 300); dibujarArmaPropia(c, [sel.n, sel.f, sel.h, sel.g, sel.m], 150, 278, 2.55, performance.now() / 1000); } raf = requestAnimationFrame(anima); };
    cancelAnimationFrame(raf); raf = requestAnimationFrame(anima);
  }
  function pintar() {
    if (!fondo) return;
    const y = Y(), nv = y.nivel || 1, ley = y.ley | 0, ap = y.ap, mat = y.mat || {};
    const k = costoArmaPropia(sel.m), F = FORMAS_AP[sel.f], M = MATERIALES_AP[sel.m];
    const pago = [`<span class="${(y.oro || 0) >= k.oro ? '' : 'no'}">${k.oro.toLocaleString('es')} oro</span>`].concat(Object.keys(k.mat).map(m => `<span class="${(mat[m] || 0) >= k.mat[m] ? '' : 'no'}">${k.mat[m]} ${esc(nomMat(m))}</span>`)).join(' · ');
    const alcanza = (y.oro || 0) >= k.oro && Object.keys(k.mat).every(m => (mat[m] || 0) >= k.mat[m]);
    const nombreOk = sel.n.trim().length >= 3;
    let h = '<h2>Taller del Herrero</h2><p class="dqa-sub">Diseña tu arma propia: nombre, forma, colores y material. <b>Solo cambia cómo se ve</b> (también para los demás, en 2D y 3D); el daño sigue siendo el de tu arma equipada y su forja.</p>';
    if (nv < ARMA_PROPIA.nv) return void (fondo.querySelector('.dqa-in').innerHTML = h + `<p>El taller se abre en el <b>nivel ${ARMA_PROPIA.nv}</b>. ¡Sigue cazando!</p>`);
    h += `<div class="dqa-prev"><canvas width="300" height="300"></canvas><div><b>${esc(sel.n.trim() || 'Sin nombre')}</b><small>${esc(F.nombre)} de ${esc(M.nombre.toLowerCase())}</small>${ap && FORMAS_AP[ap.f] ? `<small style="margin-top:6px">Tu arma ahora: <b style="display:inline;font:800 12px var(--sans,sans-serif);color:#fdba74">${esc(ap.n)}</b> ${ap.on ? '(la llevas)' : '(guardada)'}</small>` : ''}</div></div>`;
    h += `<h3>Nombre</h3><input class="dqa-n" maxlength="16" placeholder="Ej.: Colmillo de Chancay" value="${esc(sel.n)}" autocomplete="off">`;
    h += '<h3>Forma</h3><div class="dqa-chips">' + FORMA_IDS.map(id => { const f = FORMAS_AP[id], b = nv < f.nv; return `<button data-f="${id}" class="${sel.f === id ? 'si' : ''}" ${b ? 'disabled' : ''}>${esc(f.nombre)}${b ? ' · Nv ' + f.nv : ''}</button>`; }).join('') + '</div>';
    const sw = (q) => '<div class="dqa-sw">' + COLORES_AP.map((col, i) => `<button data-${q}="${i}" class="${sel[q] === i ? 'si' : ''}" style="background:${col}" aria-label="Color ${i + 1}"></button>`).join('') + '</div>';
    h += '<h3>Color de la hoja</h3>' + sw('h') + '<h3>Color de la empuñadura</h3>' + sw('g');
    h += '<h3>Material</h3><div class="dqa-chips">' + MATERIAL_AP_IDS.map(id => { const m = MATERIALES_AP[id], ab = materialAbierto(id, ley); return `<button data-m="${id}" class="${sel.m === id ? 'si' : ''}" ${ab ? '' : 'disabled'} title="${ab ? '' : 'Caza esa leyenda para desbloquearlo'}">${esc(m.nombre)}${m.ley != null && !ab ? ' · leyenda' : ''}</button>`; }).join('') + '</div>';
    h += `<div class="dqa-pago">Forjarla cuesta: ${pago}<br><small style="color:#bba98f">Puedes rediseñarla cuando quieras (se paga de nuevo). Los materiales de leyenda se abren al cazar esa leyenda (Diario, F7).</small></div>`;
    h += `<div class="dqa-bot"><button class="dqa-forjar" ${alcanza && nombreOk ? '' : 'disabled'}>${!nombreOk ? 'Ponle un nombre' : alcanza ? 'Forjar «' + esc(sel.n.trim()) + '»' : 'Te faltan materiales u oro'}</button>${ap && FORMAS_AP[ap.f] ? `<button class="sec dqa-on">${ap.on ? 'Quitármela' : 'Llevarla'}</button>` : ''}</div>`;
    const c = fondo.querySelector('.dqa-in');
    c.innerHTML = h;
    const inp = c.querySelector('.dqa-n');
    inp.oninput = () => { sel.n = inp.value.slice(0, 16); const b = c.querySelector('.dqa-prev b'); if (b) b.textContent = sel.n.trim() || 'Sin nombre'; const fb = c.querySelector('.dqa-forjar'); if (fb) { const ok = sel.n.trim().length >= 3; fb.disabled = !(ok && alcanza); fb.textContent = !ok ? 'Ponle un nombre' : alcanza ? 'Forjar «' + sel.n.trim() + '»' : 'Te faltan materiales u oro'; } };
    c.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { sel.f = b.dataset.f; ruido(); pintar(); });
    c.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { sel.h = +b.dataset.h; ruido(); pintar(); });
    c.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { sel.g = +b.dataset.g; ruido(); pintar(); });
    c.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { sel.m = b.dataset.m; ruido(); pintar(); });
    const fb = c.querySelector('.dqa-forjar');
    fb.onclick = () => { if (fb.disabled) return; ruido(); fb.disabled = true; mandar({ t: 'ap', a: 'forjar', n: sel.n.trim(), f: sel.f, h: sel.h, g: sel.g, m: sel.m }); };
    const on = c.querySelector('.dqa-on');
    if (on) on.onclick = () => { ruido(); mandar({ t: 'ap', a: ap.on ? 'quitar' : 'poner' }); };
  }
  return {
    abrir, cerrar,
    abierto: () => !!fondo,
    refrescar() { if (fondo) { const foco = document.activeElement && document.activeElement.classList.contains('dqa-n'); pintar(); if (foco) { const i = fondo.querySelector('.dqa-n'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } } },
  };
}
