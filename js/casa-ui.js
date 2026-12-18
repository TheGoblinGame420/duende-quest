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
import { CASA_NIVELES, CASA_NV_MAX, MUEBLES, MUEBLE_IDS, confortCasa, bendicionDe, ESTRUCTURAS, ESTRUCTURA_IDS, PATIO, costoEstructura, OBRA_MAT, OBRA_IDS, PARTES, PARTE_IDS, BONO_CASA, ASALTO, PUAS, SUPERV, HERR, HERR_IDS, HERR_NV, PIEZAS, PIEZA_IDS, PIEZAS_MAX, BOLSA, COFRE_MATS, BANCO } from '/mmo/js/casa.js?v=519';
import { MATERIALES, RANURAS, RAREZAS, nombreItem, iconoItem, textoBonos, DUR, durMax, durDe } from '/mmo/js/data.js?v=519';
// v516: ficha corta de una pieza de equipo (icono con el brillo de su rareza, nombre, nivel, bonos y durabilidad).
const fichaItem = it => { const rz = RAREZAS[it.r] || RAREZAS[0], m = durMax(it), d = durDe(it);
  return `<img src="/assets/items/equipo/${iconoItem(it)}.png" alt="" style="flex:none;width:40px;height:40px;image-rendering:pixelated;filter:drop-shadow(0 0 4px ${rz.color})"><div style="min-width:0;flex:1"><b style="color:${rz.color}">${esc(nombreItem(it))}</b><small>Nv ${it.nv} · ${esc(rz.nombre)} · ${esc(textoBonos(it.b || {}))}${m ? ' · ' + (d <= 0 ? '<span style="color:#f87171">ROTA</span>' : Math.round(d / m * 100) + ' %') : ''}</small></div>`; };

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
.dqk details.dqk-mas{margin:6px 0 4px}.dqk details.dqk-mas summary{cursor:pointer;padding:8px 10px;border-radius:10px;background:rgba(226,180,90,.12);color:#ffd77a;font-weight:800}
.dqk-ico{width:52px;height:52px;flex:0 0 52px;border-radius:10px;object-fit:contain;background:rgba(0,0,0,.35);border:1px solid rgba(226,180,90,.35);margin-right:4px}
.dqk-mat{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px}
.dqk-mat span{padding:2px 8px;border-radius:99px;background:rgba(0,0,0,.35);border:1px solid rgba(226,180,90,.2);font:700 11px var(--sans,system-ui,sans-serif);color:#cdb98f}
`;
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nomMat = k => (MATERIALES[k] && MATERIALES[k].nombre) || k;

// v498: retrato del mueble con su arte pintado (assets/casa/m/<id>.webp), para la ventana del 3D.
const ARTE_M = {};
function retratoMueble(cv, id) {
  const x = cv.getContext('2d'), pintar = im => { x.clearRect(0, 0, cv.width, cv.height); const k = Math.min(cv.width / im.width, cv.height / im.height) * .92; x.drawImage(im, (cv.width - im.width * k) / 2, (cv.height - im.height * k) / 2, im.width * k, im.height * k); };
  let im = ARTE_M[id];
  if (!im) { im = ARTE_M[id] = new Image(); im.src = '/assets/casa/m/' + id + '.webp'; }
  if (im.complete && im.naturalWidth) pintar(im); else im.addEventListener('load', () => pintar(im), { once: true });
}
export function crearCasaUI({ mandar, yo, sfx, dibujo, mover, mudar, dibujoMueble, pieza }) {   // dibujoMueble (v498): retrato del mueble en la ventana del 3D   // v495: mover(id) y mudar() solo en ORIGINS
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
      const lk = pat.lk != null ? ' · ❤ ' + pat.lk : '';
      barra.innerHTML = `<b>${pat.mia ? (mover ? 'Tu base' : 'Tu patio') : (mover ? 'Base de ' : 'Patio de ') + esc(pat.n)}</b><span>${n}/${ESTRUCTURA_IDS.length} estructuras${lk}</span>`
        + (pat.mia ? '<button data-c="abrir">Mi base</button>' : mover ? '<button data-c="like" class="sec">❤ Corazón</button>' : '');
      const bp = barra.querySelector('button'); if (bp) bp.onclick = () => { ruido(); if (bp.dataset.c === 'like') mandar({ t: 'patio', a: 'like' }); else abrir(); };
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
      fondo.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('[data-ir]')) return; const hT = fondo.querySelector('#dqk-taller'); if (hT) { ruido(); hT.scrollIntoView({ block: 'start' }); } });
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
    if (mover) h += `<p class="dqk-sub" style="margin-top:-4px">Con <b>Colocar</b> pones cada construcción donde quieras dentro de tu terreno, y la giras.</p><div class="dqk-f"><div><b>Tu casa (por fuera)</b><small>Muévela y gírala a tu gusto. En el Taller haces tablas, adobes, tejas y vidrio para su puerta, techo, cama, altar y cocina.</small></div><button data-ir="1">Taller</button><button class="sec" data-mv="casa">Colocar</button></div>`;
    if (mover) h += pintarDefensa();   // v500: arriba, que se vea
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
    if (mover) c.insertAdjacentHTML('beforeend', pintarObra());
    c.querySelectorAll('button[data-mv]').forEach(b => b.onclick = () => { ruido(); cerrar(); mover(b.dataset.mv); });
    c.querySelectorAll('button[data-pzc]').forEach(b => b.onclick = () => { ruido(); cerrar(); pieza && pieza(b.dataset.pzc); });   // v509
    c.querySelectorAll('button[data-ar]').forEach(b => b.onclick = () => { ruido(); b.disabled = true; mandar({ t: 'patio', a: 'armero', b: b.dataset.ar, id: b.dataset.id }); });   // v516
    c.querySelectorAll('button[data-bf]').forEach(b => b.onclick = () => { ruido(); c.querySelectorAll('button[data-bf]').forEach(x => x.disabled = true); mandar({ t: 'patio', a: 'banco', s: b.dataset.bf }); });
    c.querySelectorAll('button[data-cf]').forEach(b => b.onclick = () => { ruido(); b.disabled = true; mandar({ t: 'patio', a: 'cofre', b: b.dataset.cf }); });   // v511
    c.querySelectorAll('button[data-pzb]').forEach(b => b.onclick = () => { ruido(); b.disabled = true; mandar({ t: 'patio', a: 'pieza', b: b.dataset.pzb, i: +b.dataset.i }); });
    c.querySelectorAll('button[data-mu]').forEach(b => b.onclick = () => { ruido(); b.disabled = true; mandar({ t: 'patio', a: 'mueble', b: b.dataset.mu, id: b.dataset.id, i: b.dataset.i ? +b.dataset.i : undefined }); });
    c.querySelectorAll('canvas[data-dib]').forEach(cv => { try { (dibujoMueble || retratoMueble)(cv, cv.dataset.dib); } catch (e) {} });
    c.querySelectorAll('button[data-o]').forEach(b => b.onclick = () => { ruido(); b.disabled = true; const o = b.dataset; if (o.o === 'visitas') return mandar({ t: 'patio', a: 'visitas' }); mandar({ t: 'patio', a: o.o, id: o.id, n: o.n ? +o.n : undefined }); });
    c.querySelectorAll('button[data-p]').forEach(b => b.onclick = () => { ruido(); b.disabled = true; mandar({ t: 'patio', a: b.dataset.p, id: b.dataset.id }); });
    c.querySelectorAll('canvas[data-est]').forEach(cv => { try { dibujo && dibujo(cv, cv.dataset.est, true, pat.e[cv.dataset.est] ? pat.e[cv.dataset.est].nv : 1); } catch (e) {} });
  }
  // v503: retratos de los materiales de obra (assets/casa/obra/<id>.webp); si no cargan, se ocultan.
  const iconoObra = id => `<img class="dqk-ico" src="/assets/casa/obra/${id}.webp?v=519" alt="" onerror="this.remove()">`;
  // v500: defensa de la base (asaltos). El muro protege tu casa: mientras aguante, dentro estás a salvo.
  function pintarDefensa() {
    const Y = yo() || {}, mt = pat.mt || {}, pt = new Set(pat.pt || []);
    let h = '';
    if (pat.mx) {
      const R = ASALTO.reparar, pc = Math.round(100 * (pat.mu || 0) / pat.mx), col = pc > 50 ? '#4ade80' : pc > 20 ? '#facc15' : '#ef4444';
      h += `<h3 id="dqk-defensa">Defensa de tu base</h3><p class="dqk-sub" style="margin:0 0 6px">Desde el Nv ${ASALTO.nv} llegan asaltos de monstruos que golpean tu casa. Si rompen el muro, dentro ya no estás a salvo. Vencer las ${ASALTO.oleadas} oleadas da oro y materiales de obra.</p>`
        + `<div class="dqk-f"><div><b>Muro de tu casa: ${pat.mu | 0}/${pat.mx}${pat.mu <= 0 ? ' · ¡ROTO!' : ''}</b><div style="height:8px;border-radius:4px;background:#0006;margin:4px 0;overflow:hidden"><div style="height:100%;width:${pc}%;background:${col}"></div></div><small class="dqk-c">Reparar (+${Math.round(R.pct * 100)} %): <span class="${(mt.adobe || 0) >= R.adobe ? '' : 'dqk-no'}">${R.adobe} adobe</span> · <span class="${(mt.tabla || 0) >= R.tabla ? '' : 'dqk-no'}">${R.tabla} tabla</span>${pt.has('muro') ? '' : ' · El «Muro de adobe» le da +50 % de vida.'}</small></div>`
        + `<button data-o="reparar" ${pat.mu < pat.mx && (mt.adobe || 0) >= R.adobe && (mt.tabla || 0) >= R.tabla ? '' : 'disabled'}>Reparar</button>`
        + `<button class="sec" data-o="asalto" ${pat.as || (Y.nivel | 0) < ASALTO.nv ? 'disabled' : ''}>${pat.as ? 'En curso' : '¡Que vengan!'}</button></div>`;
      // v503: trampas de púas (se hacen en el Taller).
      const pu = pat.pu || [], puestas = pu.filter(u => u > 0).length, gast = pu.filter(u => u > 0 && u < PUAS.usos).length;
      h += `<div class="dqk-f">${iconoObra('pua')}<div><b>Trampas de púas: ${puestas}/${PUAS.sitios}</b><small>Van por fuera del muro, donde se paran los asaltantes: les quitan un ${Math.round(PUAS.pct * 100)} % de vida por segundo y se gastan con el uso (${PUAS.usos} golpes).${gast ? ' ' + gast + ' ya gastada' + (gast > 1 ? 's' : '') + '.' : ''}</small><small class="dqk-c">Tienes ${mt.pua || 0} · hazlas en el Taller</small></div>`
        + `<button data-o="pua" ${(mt.pua || 0) > 0 && (puestas < PUAS.sitios || gast) ? '' : 'disabled'}>Poner trampa</button></div>`;
    }
    return h;
  }
  // v497 (ORIGINS): taller, partes de la casa, bonos del día y visitas.
  function pintarObra() {
    const Y = yo() || {}, mat = Y.mat || {}, mt = pat.mt || {}, pt = new Set(pat.pt || []), bd = pat.bd || {};
    const tiene = (pide, bolsa) => Object.keys(pide).every(k => (bolsa[k] || 0) >= pide[k]);
    const lista = (pide, bolsa, nom) => Object.keys(pide).map(k => `<span class="${(bolsa[k] || 0) >= pide[k] ? '' : 'dqk-no'}">${pide[k]} ${esc(nom(k))}</span>`).join(' · ');
    const nomObra = k => OBRA_MAT[k].nombre.toLowerCase();
    let h = '';
    h += `<h3 id="dqk-taller">Taller</h3><p class="dqk-sub" style="margin:0 0 6px">Convierte lo que recoges en materiales de obra para las partes de tu casa.</p>`;
    h += '<div class="dqk-mat">' + OBRA_IDS.map(k => `<span>${esc(OBRA_MAT[k].nombre)}: ${mt[k] || 0}</span>`).join('') + '</div>';
    for (const id of OBRA_IDS) {
      const R = OBRA_MAT[id], x5 = {}; for (const k in R.pide) x5[k] = R.pide[k] * 5;
      h += `<div class="dqk-f">${iconoObra(id)}<div><b>${esc(R.nombre)}</b><small>${esc(R.desc)}</small><small class="dqk-c">1 = ${lista(R.pide, mat, nomMat)}</small></div>`
        + `<button data-o="taller" data-id="${id}" data-n="1" ${tiene(R.pide, mat) ? '' : 'disabled'}>Hacer 1</button><button class="sec" data-o="taller" data-id="${id}" data-n="5" ${tiene(x5, mat) ? '' : 'disabled'}>×5</button></div>`;
    }
    // v508: herramientas (hacha, pico y hoz) por niveles.
    // v509: construir pieza por pieza (empalizadas, muros de piedra y torres de flechas).
    if (pieza) {
      const pz = pat.pz || [];
      h += `<h3>Construir pieza por pieza</h3><p class="dqk-sub" style="margin:0 0 6px">Ponlas donde quieras en tu terreno (${pz.length}/${PIEZAS_MAX}). Paran a los monstruos: los asaltantes tienen que tumbarlas para pasar. Junto a una dañada, pulsa E para repararla.</p>`;
      for (const id of PIEZA_IDS) {
        const P = PIEZAS[id], n = pz.filter(p => p[0] === id).length, bloq = P.plano && !(pat.pl || []).includes(id);
        h += `<div class="dqk-f">${iconoObra('pz_' + id)}<div><b>${bloq ? '🔒 ' : P.plano ? '📜 ' : ''}${esc(P.nombre)}${n ? ' · tienes ' + n : ''}</b><small>${esc(P.desc)} Vida ${P.vida}.${bloq ? ' Necesitas su plano: lo sueltan los jefes del mundo (más los de la cueva y el jefe mundial).' : ''}</small><small class="dqk-c">${lista(P.pide, mt, nomObra)}</small></div><button data-pzc="${id}" ${!bloq && tiene(P.pide, mt) && pz.length < PIEZAS_MAX ? '' : 'disabled'}>${bloq ? 'Sin plano' : 'Colocar'}</button></div>`;
      }
      pz.forEach((p, i) => { const P = PIEZAS[p[0]]; if (!P || p[4] >= P.vida) return; h += `<div class="dqk-f"><div><b>${esc(P.nombre)} dañada</b><small>Vida ${p[4]}/${P.vida}</small></div><button data-pzb="reparar" data-i="${i}">Reparar</button><button class="sec" data-pzb="quitar" data-i="${i}">Quitar</button></div>`; });
      if (pz.length) h += `<details class="dqk-mas"><summary>Quitar piezas (te devuelve la mitad)</summary>${pz.map((p, i) => `<div class="dqk-f"><div><b>${esc(PIEZAS[p[0]].nombre)} ${i + 1}</b><small>Vida ${p[4]}/${PIEZAS[p[0]].vida}</small></div><button class="sec" data-pzb="quitar" data-i="${i}">Quitar</button></div>`).join('')}</details>`;
    }
    // v511: COFRE de tu casa. Lo guardado aquí no se pierde al morir (la bolsa solo se lleva lo que cargas encima).
    { const cf = pat.cf || {}, ids = COFRE_MATS.filter(id => (mat[id] || 0) > 0 || (cf[id] || 0) > 0), lleva = COFRE_MATS.reduce((a, id) => a + (mat[id] || 0), 0), dentro = COFRE_MATS.reduce((a, id) => a + (cf[id] || 0), 0);
      h += `<h3>Cofre de tu casa</h3><p class="dqk-sub" style="margin:0 0 6px">Al caer fuera de tu base sueltas el ${Math.round(BOLSA.pct * 100)} % de la madera, el mineral, las hierbas y el pescado que llevas en una bolsa (solo tú la recoges, en 15 min). Lo del cofre nunca se pierde.</p>`;
      h += `<div class="dqk-f">${iconoObra('cofre')}<div><b>Llevas ${lleva} · en el cofre ${dentro}</b><small>${ids.map(id => `${esc(nomMat(id))}: ${mat[id] || 0} / ${cf[id] || 0}`).join(' · ') || 'Nada todavía.'}</small></div><button data-cf="guardar" ${lleva ? '' : 'disabled'}>Guardar todo</button><button class="sec" data-cf="sacar" ${dentro ? '' : 'disabled'}>Sacar todo</button></div>`; }
    // v516: ARMERO y BANCO DE FORJA.
    { const ar = pat.ar || [], bolsa = (Y.bolsa || []).filter(it => it && RANURAS[it.s]);
      h += `<h3>Armero</h3><div class="dqk-f">${iconoObra('armero')}<div><b>${ar.length}/${pat.arM || 0} piezas guardadas</b><small>Guarda aquí las armaduras, cascos, botas y joyas que no usas: en el armero no se gastan ni se pierden.</small></div></div>`;
      for (const it of ar) h += `<div class="dqk-f">${fichaItem(it)}<button class="sec" data-ar="sacar" data-id="${esc(String(it.id))}">Sacar</button></div>`;
      if (bolsa.length) {
        h += `<details class="dqk-mas"${ar.length ? '' : ' open'}><summary>Guardar de tu bolsa (${bolsa.length})</summary>`;
        for (const it of bolsa) h += `<div class="dqk-f">${fichaItem(it)}<button data-ar="guardar" data-id="${esc(String(it.id))}" ${ar.length >= (pat.arM || 0) ? 'disabled' : ''}>Guardar</button></div>`;
        h += '</details>';
      } else if (!ar.length) h += '<p class="dqk-sub">Tu bolsa no tiene equipo para guardar.</p>';
      const nvH = (pat.e && pat.e.herreria && pat.e.herreria.nv) | 0, q = BANCO.costo(Y.nivel || 1), mtl = (pat.mt || {}).lingote | 0, cri = mat.cristal | 0;
      h += `<h3>Banco de forja</h3>`;
      if (!nvH) h += '<p class="dqk-sub">Construye la Herrería en tu base: dentro va el banco para forjar tu propio equipo.</p>';
      else {
        const P = BANCO.pesos[nvH], tot = P.reduce((a, x) => a + x, 0), max = BANCO.dia[nvH], hechas = pat.bf || 0;
        h += `<p class="dqk-sub" style="margin:0 0 6px">Elige qué pieza forjar: sale a tu nivel (${Y.nivel || 1}) y con más suerte que el botín. Herrería nivel ${nvH}: ${RAREZAS.map((r, i) => `<b style="color:${r.color}">${Math.round(P[i] / tot * 100)} % ${esc(r.nombre)}</b>`).join(' · ')}. Hoy: ${hechas}/${max}.</p>`;
        h += `<div class="dqk-f">${iconoObra('banco')}<div><b>Cada pieza cuesta</b><small class="dqk-c">${q.lingote} lingotes (tienes ${mtl}) · ${q.cristal ? q.cristal + ' cristal (tienes ' + cri + ') · ' : ''}${q.oro.toLocaleString('es')} oro</small></div></div>`;
        const puede = hechas < max && mtl >= q.lingote && cri >= q.cristal && (Y.oro || 0) >= q.oro;
        h += `<div class="dqk-f" style="flex-wrap:wrap;gap:6px">${Object.keys(RANURAS).map(sl => `<button data-bf="${sl}" ${puede ? '' : 'disabled'}>Forjar ${esc(RANURAS[sl].nombre.toLowerCase())}</button>`).join('')}</div>`;
      }
    }
    h += `<h3>Herramientas</h3><p class="dqk-sub" style="margin:0 0 6px">Mejor herramienta = más material por golpe, recoges más rápido y encuentras más raros.</p>`;
    for (const id of HERR_IDS) {
      const H = HERR[id], nv = ((pat.hr || {})[id] | 0), act = HERR_NV[nv], sig = HERR_NV[nv + 1];
      h += `<div class="dqk-f">${iconoObra('h_' + id + '_' + Math.max(1, Math.min(3, nv)))}<div><b>${esc(H.nombre)} ${esc(act.nombre)}</b><small>${nv ? '+' + act.extra + ' por golpe · ' + Math.round((1 - act.ritmo) * 100) + ' % más rápido' : 'Sin herramienta: lo básico.'} (${esc(nomMat(H.mat))})</small>${sig ? `<small class="dqk-c">${esc(H.nombre)} ${esc(sig.nombre)}: ${lista(sig.pide, mat, nomMat)}</small>` : '<small class="dqk-c">La mejor que existe.</small>'}</div>`
        + (sig ? `<button data-o="herr" data-id="${id}" ${tiene(sig.pide, mat) ? '' : 'disabled'}>Forjar</button>` : '') + '</div>';
    }
    h += `<h3>Partes de tu casa</h3><p class="dqk-sub" style="margin:0 0 6px">Se ven por fuera y suben el confort (${pat.conf || 0}).</p>`;
    for (const id of PARTE_IDS) {
      const P = PARTES[id], hay = pt.has(id);
      h += `<div class="dqk-f">${iconoObra('p_' + id)}<div><b>${esc(P.nombre)}${hay ? ' ✓' : ''}</b><small>${esc(P.desc)} · confort +${P.conf}</small>${hay ? '' : `<small class="dqk-c">${lista(P.pide, mt, nomObra)}</small>`}</div>`
        + (hay ? '' : `<button data-o="parte" data-id="${id}" ${tiene(P.pide, mt) ? '' : 'disabled'}>Construir</button>`) + '</div>';
    }
    // v498: muebles de la casa por dentro (los mismos de CLASSIC).
    const mb = pat.mb || [], cuenta = {}, N = CASA_NIVELES[pat.cnv || 1], g = pat.g || {};
    for (const [, id] of mb) cuenta[id] = (cuenta[id] || 0) + 1;
    h += `<h3 id="dqk-muebles">Muebles de tu casa</h3><p class="dqk-sub" style="margin:0 0 6px">Entra por la puerta para verlos: se acomodan solos. ${mb.length}/${N.huecos} muebles.</p>`;
    if (pat.cnv < CASA_NV_MAX) { const S2 = CASA_NIVELES[pat.cnv + 1]; h += `<div class="dqk-f"><div><b>Ampliar a ${esc(S2.nombre)}</b><small>Casa más grande por dentro: caben ${S2.huecos} muebles.</small><small class="dqk-c">${costo(S2.oro, S2.mat)}</small></div><button data-mu="ampliar" ${alcanza(S2.oro, S2.mat) ? '' : 'disabled'}>Ampliar</button></div>`; }
    for (const [i, id] of mb) { const M = MUEBLES[id]; if (M) h += fila(id, '', `<button class="sec" data-mu="quitar" data-i="${i}">Guardar</button>`); }
    for (const id of Object.keys(g).filter(x => g[x] > 0)) h += fila(id, `<small class="dqk-c">Guardados: ${g[id]}</small>`, `<button data-mu="poner" data-id="${id}" ${mb.length >= N.huecos ? 'disabled' : ''}>Poner</button><button class="sec" data-mu="vender" data-id="${id}">Vender ${Math.floor(MUEBLES[id].oro * 0.4)}</button>`);
    h += '<details class="dqk-mas"><summary>Construir muebles nuevos</summary>';
    for (const id of MUEBLE_IDS) { const M = MUEBLES[id], bloq = (M.nv || 1) > (pat.cnv || 1); h += fila(id, `<small class="dqk-c">${bloq ? 'Necesita la ' + esc(CASA_NIVELES[M.nv].nombre) : costo(M.oro, M.mat)}${cuenta[id] ? ' · tienes ' + cuenta[id] : ''}</small>`, `<button data-mu="comprar" data-id="${id}" ${bloq || !alcanza(M.oro, M.mat) || mb.length >= N.huecos ? 'disabled' : ''}>Construir</button>`); }
    h += '</details>';
    const S = BONO_CASA.sopa, bonos = [
      ['cama', 'dormir', 'Dormir', bd.dormir ? 'Mañana' : ''],
      ['altar', 'orar', 'Orar', bd.orar ? 'Mañana' : ''],
      ['cocina', 'cocinar', 'Cocinar sopa', (bd.sopa | 0) >= S.dia ? 'Mañana' : !tiene(S.pide, mat) ? '' : ''],
      ['cocina', 'asado', 'Asar', (bd.asado | 0) >= SUPERV.asado.dia ? 'Mañana' : ''],
    ].filter(([p]) => pt.has(p));
    if (bonos.length) {
      h += '<h3>Hoy en tu casa</h3>';
      for (const [p, a, txt, hecho] of bonos) {
        const asa = a === 'asado', sopa = a === 'cocinar' || asa, R = asa ? SUPERV.asado : S, falta = sopa && !tiene(R.pide, mat);
        const desc = asa ? 'Asado del duende (2 pescado + 2 madera): +' + Math.round(SUPERV.asado.x * 100) + ' % de daño durante 30 min.' : a === 'cocinar' ? 'Sopa del duende (2 pescado + 2 hierba): 2 pociones.' : PARTES[p].desc;
        h += `<div class="dqk-f"><div><b>${asa ? 'Asado del duende' : esc(PARTES[p].nombre)}</b><small>${esc(desc)}${sopa ? ' Hoy: ' + (bd[asa ? 'asado' : 'sopa'] | 0) + '/' + R.dia + '.' : ''}</small>${sopa ? `<small class="dqk-c">${lista(R.pide, mat, nomMat)}</small>` : ''}</div><button data-o="${a}" ${hecho || falta ? 'disabled' : ''}>${hecho || esc(txt)}</button></div>`;
      }
    }
    h += `<h3>Visitas</h3><div class="dqk-f"><div><b>Bases de otros duendes</b><small>Visita las bases de quienes están jugando y dales un corazón (uno por base al día). Las tuyas: ❤ ${pat.lk | 0}.</small></div><button class="sec" data-o="visitas">Ver bases</button></div>`;
    return h;
  }
  function pintarVisitas(m) {
    if (!fondo) { abrir(); if (!fondo) return; }
    const c = fondo.querySelector('.dqk-in');
    let h = `<h2>Bases para visitar</h2><p class="dqk-sub">Duendes en línea, de más a menos corazones. Tu base tiene ❤ ${m.lk | 0}.</p>`;
    if (!m.l || !m.l.length) h += '<p class="dqk-sub">Ahora no hay nadie más jugando. Vuelve en un rato.</p>';
    for (const b of m.l || []) h += `<div class="dqk-f"><div><b>${esc(b.n)}</b><small>Nv ${b.nv} · ❤ ${b.lk} · confort ${b.conf} · ${b.e} construcciones</small></div><button data-vis="${esc(b.n)}">Visitar</button></div>`;
    h += '<div class="dqk-f"><div><b>Volver</b></div><button class="sec" data-vol="1">A mi base</button></div>';
    c.innerHTML = h;
    c.querySelectorAll('button[data-vis]').forEach(b => b.onclick = () => { ruido(); cerrar(); mandar({ t: 'patio', a: 'visitar', n: b.dataset.vis }); });
    c.querySelector('[data-vol]').onclick = () => { ruido(); pintar(); };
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
    visitas(m) { pintarVisitas(m); },
    abrir() { if (info || pat) abrir(); },   // v494: botón «Mi casa» / «Mi base»
    refrescar() { if (fondo) pintar(); },
    salir() { info = null; pat = null; pintarBarra(); cerrar(); },
    datos: () => info,
  };
}
