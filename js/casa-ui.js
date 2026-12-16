// ═══════════════════════════════════════════════════════
// LA CASA DEL DUENDE — barra y ventana de construir (CLASSIC) (v485)
//
// Solo pinta y manda intenciones; todo lo decide el servidor (functions/mmo/casa.js):
//   { t: 'casa', a: 'comprar'|'poner', id }  (se coloca donde estás)
//   { t: 'casa', a: 'quitar', i } · { t: 'casa', a: 'vender', id } · { t: 'casa', a: 'ampliar' } · { t: 'casa', a: 'like' }
//
//   const CU = crearCasaUI({ mandar, yo: () => yo, sfx });
//   CU.info(m)   (mensaje 'casa')   ·   CU.salir()   (al dejar la casa)
// ═══════════════════════════════════════════════════════
import { CASA_NIVELES, CASA_NV_MAX, MUEBLES, MUEBLE_IDS, confortCasa, bendicionDe, ESTRUCTURAS, ESTRUCTURA_IDS, PATIO, costoEstructura } from '/mmo/js/casa.js?v=495';
import { MATERIALES } from '/mmo/js/data.js?v=495';

const CSS = `
.dqk-barra{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top));transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:6px;padding:6px 8px 6px 12px;border-radius:99px;
  background:rgba(30,20,10,.88);border:1px solid rgba(226,180,90,.55);box-shadow:0 6px 18px rgba(0,0,0,.5);font:700 12px var(--sans,system-ui,sans-serif);color:#f3e7c8;max-width:calc(100vw - 16px)}
.dqk-barra b{color:#ffd77a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:42vw}
.dqk-barra span{white-space:nowrap;color:#cdb98f}
.dqk-barra button{appearance:none;cursor:pointer;min-height:34px;padding:0 12px;border-radius:99px;border:1px solid #ffe08a;background:linear-gradient(180deg,#ffe08a,#e2a93a);color:#2a1a04;font:900 12px var(--sans,system-ui,sans-serif);white-space:nowrap}
@media (max-width:520px){.dqk-barra{left:auto;right:8px;transform:none}.dqk-barra span{display:none}.dqk-barra b{max-width:30vw}}
.dqk-barra button.sec{background:#2a1d0e;color:#ffd77a}
.dqk-fondo{position:fixed;inset:0;z-index:9000;background:rgba(4,8,6,.55);display:flex;align-items:center;justify-content:center;padding:10px}
.dqk{position:relative;width:min(500px,100%);max-height:min(88vh,760px);max-height:min(88dvh,760px);overflow:auto;overscroll-behavior:contain;border-radius:16px;padding:16px 14px 14px;
  background:linear-gradient(180deg,#2a2011,#17120a 40%,#120e08);border:1px solid rgba(226,180,90,.5);box-shadow:0 20px 60px rgba(0,0,0,.7);font:500 13px/1.45 var(--sans,system-ui,sans-serif);color:#e9dcc0}
.dqk h2{margin:0 34px 2px 0;font:900 20px/1.15 var(--display,Georgia,serif);color:#ffd77a}
.dqk .dqk-sub{margin:0 0 10px;color:#b9a47c;font-size:12px}
.dqk .dqk-x{position:absolute;top:10px;right:10px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(226,180,90,.5);background:#1d160c;color:#ffd77a;font:900 16px sans-serif;cursor:pointer}
.dqk h3{margin:12px 0 6px;font:900 13px var(--sans,system-ui,sans-serif);color:#ffd77a;letter-spacing:.5px;text-transform:uppercase}
.dqk-f{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:rgba(255,240,200,.05);border:1px solid rgba(226,180,90,.22);margin-bottom:6px}
.dqk-f canvas{flex:none;width:56px;height:48px;border-radius:8px;background:#0d0a05}
.dqk-f div{flex:1;min-width:0}
.dqk-f b{display:block;color:#fff3d6;font:900 13px var(--sans,system-ui,sans-serif)}
.dqk-f small{display:block;color:#b9a47c;font-size:11px}
.dqk-f .dqk-c{color:#e6c98a;font-weight:800}
.dqk-f .dqk-no{color:#f87171}
.dqk-f button{appearance:none;cursor:pointer;flex:none;min-height:36px;padding:0 10px;border-radius:10px;border:1px solid #ffe08a;background:linear-gradient(180deg,#ffe08a,#e2a93a);color:#2a1a04;font:900 12px var(--sans,system-ui,sans-serif)}
.dqk-f button.sec{background:#2a1d0e;color:#ffd77a}
.dqk-f button[disabled]{opacity:.4;cursor:default}
.dqk-mat{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px}
.dqk-mat span{padding:2px 8px;border-radius:99px;background:rgba(0,0,0,.35);border:1px solid rgba(226,180,90,.2);font:700 11px var(--sans,system-ui,sans-serif);color:#cdb98f}
`;
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nomMat = k => (MATERIALES[k] && MATERIALES[k].nombre) || k;

export function crearCasaUI({ mandar, yo, sfx, dibujo, mover, mudar }) {   // v495: mover(id) y mudar() solo en ORIGINS
  if (!document.getElementById('dqk-css')) { const st = document.createElement('style'); st.id = 'dqk-css'; st.textContent = CSS; document.head.appendChild(st); }
  let info = null, barra = null, fondo = null, pat = null;   // pat: el patio (v487)
  const ruido = () => { try { sfx && sfx(); } catch (e) {} };
  const costo = (oro, mat) => {
    const Y = yo() || {}, m = Y.mat || {}, partes = [`<span class="${(Y.oro || 0) >= oro ? '' : 'dqk-no'}">${oro.toLocaleString('es')} oro</span>`];
    for (const k in mat) partes.push(`<span class="${(m[k] || 0) >= mat[k] ? '' : 'dqk-no'}">${mat[k]} ${esc(nomMat(k))}</span>`);
    return partes.join(' · ');
  };
  const alcanza = (oro, mat) => { const Y = yo() || {}, m = Y.mat || {}; return (Y.oro || 0) >= oro && Object.keys(mat).every(k => (m[k] || 0) >= mat[k]); };

  function pintarBarra() {
    if (!info && !pat) { if (barra) barra.remove(); barra = null; return; }
    if (!barra) { barra = document.createElement('div'); barra.className = 'dqk-barra'; document.body.appendChild(barra); }
    if (pat) {
      const n = Object.keys(pat.e).length;
      barra.innerHTML = `<b>${pat.mia ? 'Tu patio' : 'Patio de ' + esc(pat.n)}</b><span>${n}/${ESTRUCTURA_IDS.length} estructuras</span>` + (pat.mia ? '<button data-c="abrir">Mi base</button>' : '');
      const bp = barra.querySelector('button'); if (bp) bp.onclick = () => { ruido(); abrir(); };
      return;
    }
    const N = CASA_NIVELES[info.nv];
    barra.innerHTML = `<b>${info.mia ? 'Tu casa' : 'Casa de ' + esc(info.n)}</b><span>${esc(N.nombre)} · confort ${info.conf} · ❤ ${info.lk}</span>`
      + (info.mia ? '<button data-c="abrir">Construir</button>' : '<button data-c="like" class="sec">❤ Me gusta</button>');
    barra.querySelector('button').onclick = e => { ruido(); if (e.target.dataset.c === 'like') mandar({ t: 'casa', a: 'like' }); else abrir(); };
  }
  function cerrar() { if (fondo) fondo.remove(); fondo = null; }
  function abrir() {
    if (pat ? !pat.mia : !info || !info.mia) return;
    if (pat) mandar({ t: 'patio', a: 'ver' });
    if (!fondo) {
      fondo = document.createElement('div'); fondo.className = 'dqk-fondo';
      fondo.innerHTML = '<div class="dqk" role="dialog" aria-label="Construir en tu casa"><button class="dqk-x" aria-label="Cerrar">✕</button><div class="dqk-in"></div></div>';
      fondo.onclick = e => { if (e.target === fondo) cerrar(); };
      fondo.querySelector('.dqk-x').onclick = cerrar;
      fondo.addEventListener('keydown', e => e.stopPropagation());
      document.body.appendChild(fondo);
    }
    pintar();
  }
  function fila(id, extra, botones) {
    const M = MUEBLES[id];
    return `<div class="dqk-f"><canvas data-dib="${id}" width="112" height="96"></canvas><div><b>${esc(M.nombre)}</b><small>${esc(M.desc)} · confort +${M.confort}${M.pared ? ' · va en la pared' : ''}</small>${extra}</div>${botones}</div>`;
  }
  function pintarPatio() {
    const Y = yo() || {}, mat = Y.mat || {};
    let h = `<h2>Tu base</h2><p class="dqk-sub">Construye y mejora tus estructuras (hasta el nivel de tu casa: ${esc(CASA_NIVELES[pat.cnv].nombre)}). Las de producción se llenan solas, hasta ${PATIO.horasTope} horas: vuelve a recoger.</p>`;
    if (mover) h += `<p class="dqk-sub" style="margin-top:-4px">Con <b>Colocar</b> pones cada construcción donde quieras dentro de tu terreno, y la giras.</p><div class="dqk-f"><div><b>Tu casa (por fuera)</b><small>Muévela y gírala a tu gusto.</small></div><button class="sec" data-mv="casa">Colocar</button></div>`;
    h += '<div class="dqk-mat">' + ['madera', 'mineral', 'hierba', 'pescado', 'cristal'].map(k => `<span>${esc(nomMat(k))}: ${mat[k] || 0}</span>`).join('') + `<span>Oro: ${(Y.oro || 0).toLocaleString('es')}</span></div>`;
    for (const id of ESTRUCTURA_IDS) {
      const E = ESTRUCTURAS[id], e = pat.e[id], nv = e ? e.nv : 0, sig = nv + 1, K = sig <= 3 ? costoEstructura(id, sig) : null;
      const que = E.prod ? (nv ? `Da ${E.prod[nv]} de ${esc(nomMat(E.mat))} por hora.` : `Dará ${esc(nomMat(E.mat))}.`) : nv ? `Entrena ${E.entrena[nv]} criatura${E.entrena[nv] > 1 ? 's' : ''} al día.` : 'Entrena a tus criaturas.';
      let bot = '';
      if (nv && E.prod) bot += `<button data-p="cosechar" data-id="${id}" ${e.d > 0 ? '' : 'disabled'}>Recoger ${e.d}</button>`;
      if (nv && E.entrena) bot += `<button data-p="entrenar" data-id="${id}" ${pat.ent ? 'disabled' : ''}>${pat.ent ? 'Mañana' : 'Entrenar'}</button>`;
      if (nv && mover) bot += `<button class="sec" data-mv="${id}">Colocar</button>`;
      if (K) { const bloq = sig > pat.cnv; bot += `<button class="${nv ? 'sec' : ''}" data-p="construir" data-id="${id}" ${bloq || !alcanza(K.oro, K.mat) ? 'disabled' : ''}>${nv ? 'Mejorar' : 'Construir'}</button>`; }
      const pie = K ? (sig > pat.cnv ? 'Nivel ' + sig + ': amplía tu casa primero' : 'Nivel ' + sig + ': ' + costo(K.oro, K.mat)) : 'Nivel máximo';
      h += `<div class="dqk-f"><canvas data-est="${id}" width="112" height="96"></canvas><div><b>${esc(E.nombre)}${nv ? ' · Nv ' + nv : ''}</b><small>${esc(E.desc)} ${que}</small><small class="dqk-c">${pie}</small></div>${bot}</div>`;
    }
    const c = fondo.querySelector('.dqk-in');
    c.innerHTML = h;
    if (mudar) {
      const esp = pat.b3t > 0 ? ` (podrás en ${Math.ceil(pat.b3t / 60000)} min)` : '';
      c.insertAdjacentHTML('beforeend', `<h3>Mudar tu base</h3><div class="dqk-f"><div><b>Llévala a otro sitio</b><small>Camina hasta donde la quieras, siempre fuera de la aldea, y toca «Fundar aquí». Todo lo que construiste se va contigo.${esc(esp)}</small></div><button class="sec" data-mudar="1">Elegir sitio</button></div>`);
      c.querySelector('[data-mudar]').onclick = () => { ruido(); cerrar(); mudar(); };
    }
    c.querySelectorAll('button[data-mv]').forEach(b => b.onclick = () => { ruido(); cerrar(); mover(b.dataset.mv); });
    c.querySelectorAll('button[data-p]').forEach(b => b.onclick = () => { ruido(); b.disabled = true; mandar({ t: 'patio', a: b.dataset.p, id: b.dataset.id }); });
    c.querySelectorAll('canvas[data-est]').forEach(cv => { try { dibujo && dibujo(cv, cv.dataset.est, true, pat.e[cv.dataset.est] ? pat.e[cv.dataset.est].nv : 1); } catch (e) {} });
  }
  function pintar() {
    if (fondo && pat) return pintarPatio();
    if (!fondo || !info) return;
    const Y = yo() || {}, N = CASA_NIVELES[info.nv], usados = info.m.length, g = info.g || {}, mat = Y.mat || {};
    let h = `<h2>${esc(N.nombre)}</h2><p class="dqk-sub">Los muebles se ponen <b>donde está tu duende</b>: camina hasta el sitio y toca Construir o Poner. ${usados}/${N.huecos} muebles · confort ${info.conf} (bendición del día: +${Math.round(bendicionDe(info.conf) * 100)}% XP por 60 min al entrar).</p>`;
    h += '<div class="dqk-mat">' + ['madera', 'mineral', 'hierba', 'pescado', 'cristal'].map(k => `<span>${esc(nomMat(k))}: ${mat[k] || 0}</span>`).join('') + `<span>Oro: ${(Y.oro || 0).toLocaleString('es')}</span></div>`;
    if (info.nv < CASA_NV_MAX) { const S = CASA_NIVELES[info.nv + 1]; h += `<div class="dqk-f"><div><b>Ampliar a ${esc(S.nombre)}</b><small>Caben ${S.huecos} muebles y se desbloquean muebles nuevos.</small><small class="dqk-c">${costo(S.oro, S.mat)}</small></div><button data-a="ampliar" ${alcanza(S.oro, S.mat) ? '' : 'disabled'}>Ampliar</button></div>`; }
    const guard = Object.keys(g).filter(id => g[id] > 0);
    if (guard.length) { h += '<h3>Guardados</h3>'; for (const id of guard) h += fila(id, `<small class="dqk-c">Tienes ${g[id]}</small>`, `<button data-a="poner" data-id="${id}">Poner aquí</button><button class="sec" data-a="vender" data-id="${id}">Vender ${Math.floor(MUEBLES[id].oro * 0.4)}</button>`); }
    if (usados) { h += '<h3>En tu casa</h3>'; for (const p of info.m) h += fila(p.id, '', `<button class="sec" data-a="quitar" data-i="${p.i}">Guardar</button>`); }
    h += '<h3>Construir</h3><p class="dqk-sub" style="margin:0 0 6px">La madera sale talando árboles en ORIGINS; el mineral y la hierba, recogiendo en cualquier zona.</p>';
    for (const id of MUEBLE_IDS) {
      const M = MUEBLES[id], bloq = (M.nv || 1) > info.nv;
      h += fila(id, `<small class="dqk-c">${bloq ? 'Necesita la ' + esc(CASA_NIVELES[M.nv].nombre) : costo(M.oro, M.mat)}</small>`, `<button data-a="comprar" data-id="${id}" ${bloq || !alcanza(M.oro, M.mat) || usados >= N.huecos ? 'disabled' : ''}>Construir</button>`);
    }
    const c = fondo.querySelector('.dqk-in');
    c.innerHTML = h;
    c.querySelectorAll('button[data-a]').forEach(b => b.onclick = () => { ruido(); b.disabled = true; const a = b.dataset.a; mandar(a === 'quitar' ? { t: 'casa', a, i: +b.dataset.i } : { t: 'casa', a, id: b.dataset.id }); if (a === 'comprar' || a === 'poner') cerrar(); });
    c.querySelectorAll('canvas[data-dib]').forEach(cv => { try { dibujo && dibujo(cv, cv.dataset.dib); } catch (e) {} });
  }
  return {
    info(m) { info = m; pat = null; pintarBarra(); if (fondo) pintar(); },
    patio(m) { pat = m; info = null; pintarBarra(); if (fondo) pintar(); },
    patioDatos: () => pat,
    abrir() { if (info || pat) abrir(); },   // v494: botón «Mi casa» / «Mi base»
    refrescar() { if (fondo) pintar(); },
    salir() { info = null; pat = null; pintarBarra(); cerrar(); },
    datos: () => info,
  };
}
