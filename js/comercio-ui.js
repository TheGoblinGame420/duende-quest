// ═══════════════════════════════════════════════════════
// SUERTE, FACCIÓN, TRATOS E INFUSIÓN — pantallas comunes de CLASSIC y ORIGINS
//
// Solo pinta y manda intenciones. Todo lo decide el servidor:
//   tratos      functions/mmo/tratos.js   { t: 'trato', a: 'pedir'|'resp'|'of'|'ok'|'conf'|'no' }
//   bloques     functions/mmo/suerte.js   { t: 'suerte' } / { t: 'suerte', a: 'abrir', b }
//   facción     functions/mmo/mundo3d.js  { t: 'faccion', f }
//   infusión    functions/mmo/armas.js    { t: 'infusion' }
//
//   const COM = crearComercio({ cuerpo, yo, mandar, abrir, cerrar, abierta, cuenta, invitado, sfx, tecla });
//   COM.mensaje(m)   en el despacho de mensajes (true si era suyo)
//   COM.ver('suerte' | 'faccion')
// Sin emojis como marca: CLASSIC los quita de sus ventanas (limpiarEmojis).
// ═══════════════════════════════════════════════════════
import { BLOQUES, BLOQUES_DIA, FRAG, TRATO, FACCION_NV, ARMAS, RAREZAS, PASIVAS, nombreItem, iconoItem, textoBonos } from '/mmo/js/data.js?v=418';
import { FACCIONES } from '/mmo/js/abismo3d.js?v=418';

const CSS = `
.dqc-tabs{display:flex;gap:8px;margin:0 0 12px}
.dqc-tabs button{flex:1;min-height:42px;border-radius:10px;border:1px solid var(--border,#213832);background:var(--surface-2,#13201c);color:var(--text-2,#a9bdb3);font:800 13px var(--sans,system-ui,sans-serif);cursor:pointer}
.dqc-tabs button.on{background:var(--primary-strong,#0a8457);color:#fff;border-color:rgba(109,245,189,.55)}
.dqc p{font:500 13px/1.45 var(--sans,system-ui,sans-serif);color:var(--text-2,#a9bdb3);margin:0 0 10px}
.dqc p.ch{font-size:12px;color:var(--text-3,#7f958a)}
.dqc-saldo{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}
.dqc-saldo span{flex:1;min-width:120px;padding:8px 12px;border-radius:10px;background:rgba(0,0,0,.3);border:1px solid var(--border,#213832);font:600 12px var(--sans,system-ui,sans-serif);color:var(--text-2,#a9bdb3)}
.dqc-saldo b{display:block;font-size:17px;color:var(--accent,#f5c84c)}
.dqc-bl{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
.dqc-b{padding:12px;border-radius:14px;background:var(--surface-2,#13201c);border:1px solid color-mix(in srgb,var(--c) 55%,transparent);text-align:center}
.dqc-b h3{margin:6px 0 2px;font:800 15px var(--sans,system-ui,sans-serif);color:var(--c)}
.dqc-cubo{width:54px;height:54px;margin:4px auto;border-radius:12px;background:linear-gradient(145deg,color-mix(in srgb,var(--c) 75%,#fff),var(--c) 45%,color-mix(in srgb,var(--c) 55%,#000));display:grid;place-items:center;font:900 28px var(--sans,system-ui,sans-serif);color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.45);box-shadow:inset 0 -5px 0 rgba(0,0,0,.25),0 6px 16px -6px var(--c)}
.dqc-b.abre .dqc-cubo{animation:dqc-tiembla .5s linear 2}
.dqc-b table{width:100%;font:500 11px/1.5 var(--sans,system-ui,sans-serif);color:var(--text-2,#a9bdb3);text-align:left;margin-top:6px}
.dqc-b td:last-child{text-align:right;white-space:nowrap;color:var(--text,#ecf7f1)}
.dqc-b summary{cursor:pointer;min-height:32px;line-height:32px;font:700 12px/32px var(--sans,system-ui,sans-serif);color:var(--text-2,#a9bdb3)}
.dqc-btn{appearance:none;cursor:pointer;min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid rgba(109,245,189,.55);background:var(--primary-strong,#0a8457);color:#fff;font:800 13px var(--sans,system-ui,sans-serif);width:100%}
.dqc-btn.sec{background:transparent;color:var(--text,#ecf7f1);border-color:var(--border,#213832)}
.dqc-btn.oro{background:linear-gradient(180deg,#ffe08a,#f5c84c);color:#1b1305;border-color:#f5c84c}
.dqc-btn[disabled]{opacity:.45;cursor:default}
.dqc-premio{padding:12px;margin:0 0 12px;border-radius:12px;text-align:center;background:rgba(245,200,76,.12);border:1px solid var(--border-gold,rgba(245,200,76,.38));font:800 15px var(--sans,system-ui,sans-serif);color:var(--accent,#f5c84c)}
.dqc-fac{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 12px}
.dqc-fac button{min-height:84px;border-radius:14px;border:2px solid var(--c);background:color-mix(in srgb,var(--c) 14%,#0c1512);color:var(--c);font:800 15px/1.3 var(--sans,system-ui,sans-serif);cursor:pointer}
.dqc-fac button[disabled]{opacity:.45;cursor:default}
.dqc-tr{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 10px}
.dqc-lado{padding:10px;border-radius:12px;background:rgba(0,0,0,.28);border:2px solid var(--border,#213832);min-width:0}
.dqc-lado.ok{border-color:#4ade80}
.dqc-lado h3{margin:0 0 6px;font:800 13px var(--sans,system-ui,sans-serif);color:var(--text,#ecf7f1);overflow-wrap:anywhere}
.dqc-lado .or{font:800 15px var(--sans,system-ui,sans-serif);color:var(--accent,#f5c84c);margin:0 0 6px}
.dqc-lado input{width:100%;box-sizing:border-box;min-height:40px;padding:6px 10px;border-radius:9px;border:1px solid var(--border,#213832);background:rgba(0,0,0,.4);color:#fde68a;font:800 15px var(--sans,system-ui,sans-serif)}
.dqc-it{display:flex;gap:7px;align-items:center;padding:5px;margin:4px 0;border-radius:9px;background:rgba(255,255,255,.05);border:1px solid color-mix(in srgb,var(--c) 50%,transparent);font:600 12px/1.3 var(--sans,system-ui,sans-serif);color:var(--text,#ecf7f1);text-align:left;width:100%;cursor:pointer}
.dqc-it img{width:30px;height:30px;object-fit:contain;flex:none}
.dqc-it small{display:block;font-weight:500;font-size:11px;color:var(--text-3,#7f958a)}
.dqc-it.si{background:rgba(34,227,154,.18);border-color:#4ade80}
.dqc-bolsa{max-height:30vh;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px;margin:0 0 10px}
#dqc-pide{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 92px);transform:translateX(-50%);z-index:9000;width:min(330px,calc(100vw - 24px));padding:12px;border-radius:14px;background:rgba(12,21,18,.96);border:1px solid var(--border-gold,rgba(245,200,76,.5));box-shadow:0 14px 40px rgba(0,0,0,.6);display:none}
#dqc-pide p{margin:0 0 10px;font:700 14px/1.4 var(--sans,system-ui,sans-serif);color:var(--text,#ecf7f1);text-align:center}
#dqc-pide div{display:flex;gap:8px}
#dqc-inf{position:fixed;z-index:60;width:52px;height:52px;border-radius:50%;border:2px solid #34d399;background:rgba(6,40,30,.85);display:none;place-items:center;cursor:pointer;touch-action:manipulation;padding:0}
#dqc-inf img{width:36px;height:36px;object-fit:contain;pointer-events:none}
#dqc-inf b{position:absolute;right:-5px;top:-5px;min-width:20px;height:20px;border-radius:10px;background:#34d399;color:#04130d;font:900 12px/20px var(--sans,system-ui,sans-serif);text-align:center}
#dqc-inf.vac{filter:grayscale(.8);opacity:.7}
@keyframes dqc-tiembla{0%,100%{transform:rotate(0)}25%{transform:rotate(-9deg)}75%{transform:rotate(9deg)}}
@media (prefers-reduced-motion:reduce){.dqc-b.abre .dqc-cubo{animation:none}}
`;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.floor(Number(n) || 0).toLocaleString('es', { useGrouping: 'always' });
const pct = n => (n / 100).toLocaleString('es', { maximumFractionDigits: 2 }) + '%';

export function crearComercio(H) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const C = H.cuerpo; C.classList.add('dqc');
  let tab = 'suerte', sue = { frag: 0, n: 0 }, premio = '', abriendo = '';
  let T = null, tReloj = 0, finEspera = 0, oroEsc = null;

  // ── Petición de trato (cartel propio: se ve aunque no haya ventana) ──
  const pide = document.createElement('div'); pide.id = 'dqc-pide'; document.body.appendChild(pide);
  let pideT = 0;
  const cerrarPide = () => { pide.style.display = 'none'; clearTimeout(pideT); };
  function mostrarPide(m) {
    pide.innerHTML = `<p><b style="color:#fde68a">${esc(m.de)}</b> (Nv ${m.nv | 0}) quiere hacer un trato contigo.</p><div><button class="dqc-btn" data-r="1">Aceptar</button><button class="dqc-btn sec" data-r="0">Rechazar</button></div>`;
    pide.style.display = 'block';
    pide.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { H.mandar({ t: 'trato', a: 'resp', si: b.dataset.r === '1' }); cerrarPide(); });
    clearTimeout(pideT); pideT = setTimeout(cerrarPide, m.ms || 30000);
    H.sfx('boton', .3);
  }

  // ── Infusión (Frasco de Hierbas) ──
  const inf = document.createElement('button'); inf.id = 'dqc-inf'; inf.type = 'button'; inf.title = 'Infusión (' + (H.teclaInf || '') + ')'; inf.setAttribute('aria-label', 'Infusión');
  inf.innerHTML = `<img src="${ARMAS.w404.img}" alt=""><b>0</b>`;
  Object.assign(inf.style, H.lugarInf || { left: '12px', bottom: '42%' });
  document.body.appendChild(inf);
  let cargas = 0, sigue = 0;
  const infusion = () => { const y = H.yo(); if (y && y.arma === 'w404' && y.clase === 'sacerdote') { H.mandar({ t: 'infusion' }); return true; } return false; };
  inf.addEventListener('click', e => { e.stopPropagation(); infusion(); });
  setInterval(() => {
    const y = H.yo(), ve = !!(y && y.arma === 'w404' && y.clase === 'sacerdote' && !document.querySelector('.modal.on'));
    if ((inf.style.display === 'grid') !== ve) inf.style.display = ve ? 'grid' : 'none';
    if (!ve) return;
    if (sigue && performance.now() > sigue) { cargas = Math.min(PASIVAS.infusion.cargas, cargas + 1); sigue = cargas < PASIVAS.infusion.cargas ? sigue + PASIVAS.infusion.recarga : 0; }
    const b = inf.lastElementChild; if (b.textContent !== String(cargas)) b.textContent = cargas;
    inf.classList.toggle('vac', !cargas);
  }, 250);
  const ponInf = v => { cargas = v.n | 0; sigue = v.en ? performance.now() + v.en : 0; };

  // ── Ventana ──
  function ver(k) { const y = H.yo(); if (!y) return; if (k) tab = k; premio = ''; H.abrir(); if (tab === 'suerte') H.mandar({ t: 'suerte' }); pintar(); }
  const tabs = () => `<div class="dqc-tabs"><button data-tab-c="suerte" class="${tab === 'suerte' ? 'on' : ''}">Bloques de la Suerte</button><button data-tab-c="faccion" class="${tab === 'faccion' ? 'on' : ''}">Facción y PvP</button></div>`;
  function pintar() {
    const y = H.yo(); if (!y) return;
    if (T) return pintarTrato(y);
    C.innerHTML = tabs() + (tab === 'faccion' ? htmlFaccion(y) : htmlSuerte(y));
  }
  function htmlSuerte(y) {
    const ab = C.querySelector('details[open]'), abierto = ab ? ab.dataset.b : '';
    let h = (premio ? `<div class="dqc-premio" role="status">${esc(premio)}</div>` : '')
      + `<div class="dqc-saldo"><span>Fragmentos de la Suerte<b>${fmt(sue.frag)}</b></span><span>Tu oro<b>${fmt(y.oro)}</b></span><span>Abiertos hoy<b>${sue.n} / ${BLOQUES_DIA}</b></span></div><div class="dqc-bl">`;
    for (const id in BLOQUES) {
      const B = BLOQUES[id];
      const no = y.nivel < B.nv ? 'Desde nivel ' + B.nv : sue.n >= BLOQUES_DIA ? 'Vuelve mañana' : sue.frag < B.frag ? `Faltan ${fmt(B.frag - sue.frag)} fragmentos` : y.oro < B.oro ? `Faltan ${fmt(B.oro - y.oro)} de oro` : '';
      h += `<div class="dqc-b${abriendo === id ? ' abre' : ''}" style="--c:${B.color}"><div class="dqc-cubo">?</div><h3>${esc(B.nombre)}</h3><p>${B.frag} fragmentos + ${fmt(B.oro)} de oro</p>`
        + `<button class="dqc-btn${no ? ' sec' : ' oro'}" data-bloque="${id}"${no || abriendo ? ' disabled' : ''}>${no || 'Abrir'}</button>`
        + `<details data-b="${id}"${abierto === id ? ' open' : ''}><summary>Ver probabilidades</summary><table>${B.tabla.map(f => `<tr><td>${esc(f[2])}</td><td>${pct(f[0])}</td></tr>`).join('')}</table></details></div>`;
    }
    return h + `</div><p class="ch" style="margin-top:12px">Los fragmentos salen al cazar monstruos de tu nivel (${Math.round(FRAG.prob * 100)}% cada uno, ${FRAG.jefe} por jefe). Lo normal es que el premio valga menos que lo que pagas: es para probar suerte, no para ganar oro. No se compran con dinero real y el oro que cuestan desaparece del juego.</p>`;
  }
  function htmlFaccion(y) {
    const F = y.faccion && FACCIONES[y.faccion];
    return (F ? `<div class="dqc-premio" style="color:${F.color}">Perteneces a los ${esc(F.titulo)}<br><small style="font-weight:600">Bajas en PvP: ${fmt(y.bajasPvP)}</small></div>`
      : `<p>Elige tu facción desde nivel <b>${FACCION_NV}</b>. Es <b>para siempre</b> y abre el PvP: si no eliges ninguna, nadie puede atacarte fuera de un duelo.</p><div class="dqc-fac">${Object.keys(FACCIONES).map(k => `<button data-fac="${k}" style="--c:${FACCIONES[k].color}"${y.nivel < FACCION_NV ? ' disabled' : ''}>${esc(FACCIONES[k].nombre)}<br><small>${esc(FACCIONES[k].titulo)}</small></button>`).join('')}</div>`)
      + `<p><b>Aldea, mazmorras y Torre:</b> seguras. Nadie puede atacarte.</p><p><b>Zonas abiertas:</b> combate libre entre Luz y Sombra. Su nombre sale en rojo.</p><p><b>Misma facción:</b> solo con un duelo aceptado por los dos.</p><p class="ch">Al llegar a una zona o revivir tienes 10 segundos de protección (se pierde si atacas). Morir en PvP no quita experiencia y un golpe de jugador nunca quita más del 30% de tu vida.</p>`;
  }

  // ── Trato ──
  const oferta = () => T ? { oro: T.yo.oro, it: T.yo.it.map(x => x.id), ar: T.yo.ar.slice() } : null;
  const mandarOf = o => H.mandar({ t: 'trato', a: 'of', ...o });
  const filaIt = (x, si, dat) => { const r = RAREZAS[x.r] || {}; return `<button class="dqc-it${si ? ' si' : ''}" style="--c:${r.color || '#fff'}" ${dat}><img src="/assets/items/equipo/${esc(iconoItem(x))}.png" alt=""><span>${esc(nombreItem(x))}<small>Nv ${x.nv | 0}${textoBonos ? ' · ' + esc(textoBonos(x.b || {})) : ''}</small></span></button>`; };
  const filaAr = (id, si, dat) => { const a = ARMAS[id]; return a ? `<button class="dqc-it${si ? ' si' : ''}" style="--c:${a.color}" ${dat}><img src="${a.img || '/assets/armas/' + a.icono + '_item.png'}" alt=""><span>${esc(a.nombre)}<small>Arma (la forja no viaja)</small></span></button>` : ''; };
  function pintarTrato(y) {
    const mio = T.yo, el = T.el, dos = mio.ok && el.ok, espera = Math.ceil((finEspera - performance.now()) / 1000);
    const foco = document.activeElement && document.activeElement.id === 'dqc-oro', bl = C.querySelector('.dqc-bolsa'), sc = bl ? bl.scrollTop : 0;
    if (foco) oroEsc = document.activeElement.value;
    const lado = (v, yoo) => `<div class="dqc-lado${v.conf || v.ok ? ' ok' : ''}"><h3>${yoo ? 'Tú das' : esc(v.n) + ' (Nv ' + (v.nv | 0) + ') da'}</h3>`
      + (yoo ? `<input id="dqc-oro" inputmode="numeric" maxlength="9" autocomplete="off" aria-label="Oro que das" placeholder="Oro" value="${esc(foco && oroEsc !== null ? oroEsc : v.oro || '')}">` : `<div class="or">${fmt(v.oro)} de oro</div>`)
      + v.it.map(x => filaIt(x, false, yoo ? `data-it="${esc(x.id)}"` : 'disabled')).join('') + v.ar.map(id => filaAr(id, false, yoo ? `data-ar="${id}"` : 'disabled')).join('')
      + `<p class="ch" style="margin:6px 0 0">${v.conf ? 'Confirmado' : v.ok ? 'Oferta bloqueada' : 'Eligiendo…'}</p></div>`;
    const enIt = mio.it.map(x => x.id);
    const bolsa = (y.bolsa || []).filter(x => x && !enIt.includes(x.id)).map(x => filaIt(x, false, `data-it="${esc(x.id)}"`)).join('')
      + (y.armas || []).filter(id => id !== 'katana' && id !== y.arma && !mio.ar.includes(id)).map(id => filaAr(id, false, `data-ar="${id}"`)).join('');
    C.innerHTML = `<div class="dqc-tr">${lado(mio, true)}${lado(el, false)}</div>`
      + `<div style="display:flex;gap:8px;margin:0 0 10px">` + (dos
        ? `<button class="dqc-btn oro" data-tr="conf"${mio.conf || espera > 0 ? ' disabled' : ''}>${mio.conf ? 'Esperando al otro…' : 'Confirmar el trato'}</button>`
        : `<button class="dqc-btn" data-tr="ok"${mio.ok || espera > 0 ? ' disabled' : ''}>${mio.ok ? 'Esperando al otro…' : espera > 0 ? `Revisa la oferta (${espera})` : 'Bloquear mi oferta'}</button>`)
      + `<button class="dqc-btn sec" data-tr="no">Cancelar</button></div>`
      + `<p class="ch">Primero los dos bloquean y luego los dos confirman. Si alguien cambia algo, se empieza de nuevo. Un trato hecho no se puede deshacer.</p>`
      + `<p style="margin:0 0 6px"><b>Tu bolsa</b> (hasta ${TRATO.items} objetos y ${TRATO.armas} armas; toca para añadir o quitar)</p><div class="dqc-bolsa">${bolsa || '<p class="ch">No tienes más objetos para dar.</p>'}</div>`;
    const b2 = C.querySelector('.dqc-bolsa'); if (b2) b2.scrollTop = sc;
    const inp = C.querySelector('#dqc-oro');
    if (inp) {
      const manda = () => { oroEsc = null; const o = oferta(); if (!o) return; const n = Math.min(TRATO.oroMax, parseInt(inp.value.replace(/\D/g, ''), 10) || 0); if (n !== o.oro) { o.oro = n; mandarOf(o); } };
      inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); });
      inp.addEventListener('change', manda);
      if (foco) { inp.focus(); const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (e) {} }
    }
    clearTimeout(tReloj); if (espera > 0) tReloj = setTimeout(() => T && H.abierta() && pintar(), 1000);
  }
  C.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset, y = H.yo(); if (!y) return;
    H.sfx('boton', .3);
    if (d.tabC) { tab = d.tabC; premio = ''; if (tab === 'suerte') H.mandar({ t: 'suerte' }); return pintar(); }
    if (d.bloque) { abriendo = d.bloque; premio = ''; pintar(); H.mandar({ t: 'suerte', a: 'abrir', b: d.bloque }); setTimeout(() => { if (abriendo) { abriendo = ''; if (H.abierta()) pintar(); } }, 2500); return; }
    if (d.fac) { const F = FACCIONES[d.fac]; if (confirm(`¿Unirte a los ${F.titulo}? Es para siempre y, en las zonas abiertas, la otra facción podrá atacarte.`)) H.mandar({ t: 'faccion', f: d.fac }); return; }
    if (!T) return;
    if (d.tr === 'no') return H.mandar({ t: 'trato', a: 'no' });
    if (d.tr) return H.mandar({ t: 'trato', a: d.tr, v: T.v });
    const o = oferta(), gira = (l, x) => l.includes(x) ? l.filter(z => z !== x) : [...l, x];
    if (d.it) { o.it = gira(o.it, d.it); mandarOf(o); } else if (d.ar) { o.ar = gira(o.ar, d.ar); mandarOf(o); }
  });
  // Cerrar la ventana cancela el trato.
  setInterval(() => { if (T && !H.abierta()) { H.mandar({ t: 'trato', a: 'no' }); T = null; } }, 500);

  function mensaje(m) {
    if (m.t === 'trato') {
      if (m.e === 'pide') mostrarPide(m);
      else if (m.e === 'est') { const nuevo = !T; T = m; finEspera = performance.now() + (m.espera || 0); if (nuevo) { cerrarPide(); H.abrir(); } pintar(); }
      else if (m.e === 'fin') { const habia = !!T; T = null; clearTimeout(tReloj); if (habia && H.abierta()) H.cerrar(); H.aviso(m.m, m.ok); }
      return true;
    }
    if (m.t === 'suerte') {
      sue = { frag: m.frag | 0, n: m.n | 0 };
      if (m.abre) { const esp = 700; setTimeout(() => { abriendo = ''; premio = m.premio; H.sfx('captura', .5); if (H.abierta() && !T) pintar(); H.aviso('🎁 ' + m.premio, true); }, esp); return true; }
      if (H.abierta() && !T) pintar();
      return true;
    }
    if (m.t === 'frag') { sue.frag = m.frag | 0; H.aviso(`✨ +${m.n | 0} Fragmento${m.n > 1 ? 's' : ''} de la Suerte (${fmt(m.frag)})`, true, 1800); return true; }
    if (m.t === 'infusion') { ponInf(m); H.sfx('pocion', .5); return true; }
    return false;
  }
  return { ver, mensaje, infusion, yo: y => { if (y && typeof y.inf === 'number') { cargas = y.inf; if (cargas >= PASIVAS.infusion.cargas) sigue = 0; else if (!sigue) sigue = performance.now() + PASIVAS.infusion.recarga; } if (y && typeof y.frag === 'number') sue.frag = y.frag; if (H.abierta() && !abriendo && !(document.activeElement && document.activeElement.id === 'dqc-oro')) pintar(); } };
}
