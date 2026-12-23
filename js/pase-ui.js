// ═══════════════════════════════════════════════════════
// PASE DE TEMPORADA — ventana común de CLASSIC (2D) y ORIGINS (3D)
//
// Solo pinta y manda intenciones; todo lo decide el servidor (functions/mmo/pase.js):
//   { t: 'pase', n, d }   cobrar el nivel n (d = 1: pista Dorada)
//   { t: 'pase', todo: 1 } cobrar todo lo que se pueda
// El Duende Cazador tiene su propia versión dibujada en el lienzo (cazador/juego.js).
//
//   const PA = crearPase({ mandar, sfx, vib });
//   PA.pintar(contenedor, yo)   (yo.pase, yo.nivel)
//   PA.listos(yo)               premios por cobrar (para el globito del botón)
// Sin emojis como marca: CLASSIC los quita de sus ventanas (limpiarEmojis).
// ═══════════════════════════════════════════════════════
import { PASE, TEMPORADA, paseMes, premioPase, premioPaseD, paseDorado, paseWspUrl, retosAbiertos, TINTES, SKINS, skinVisible } from '/mmo/js/data.js?v=528';

const V = '?v=528';
const CSS = `
.dqp{font:500 13px/1.45 var(--sans,system-ui,sans-serif);color:var(--text-2,#a9bdb3)}
.dqp-cab{position:relative;border-radius:14px;overflow:hidden;min-height:112px;padding:14px 16px;margin:0 0 12px;background:#2a1a08 center/cover no-repeat;border:1px solid rgba(245,184,46,.45);box-shadow:inset 0 -60px 60px -20px rgba(0,0,0,.75)}
.dqp-cab h3{margin:0;font:900 20px/1.1 var(--display,var(--sans,system-ui,sans-serif));color:#ffe08a;text-shadow:0 2px 0 #000,0 0 14px rgba(245,184,46,.5);letter-spacing:.3px}
.dqp-cab p{margin:3px 0 0;color:#f3e7c8;font-size:12px;text-shadow:0 1px 2px #000;max-width:520px}
.dqp-cab .dqp-dias{position:absolute;top:10px;right:12px;padding:3px 9px;border-radius:99px;background:rgba(0,0,0,.6);color:#fca5a5;font:800 11px var(--sans,system-ui,sans-serif)}
.dqp-nv{display:flex;align-items:center;gap:10px;margin:0 0 6px}
.dqp-nv .dqp-num{flex:none;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#ffe9a8,#f5b82e 55%,#9a6512);color:#2a1702;font:900 20px var(--sans,system-ui,sans-serif);box-shadow:0 0 0 3px rgba(0,0,0,.4),0 0 18px rgba(245,184,46,.45)}
.dqp-barra{flex:1;height:12px;border-radius:99px;background:rgba(0,0,0,.45);overflow:hidden;border:1px solid rgba(255,255,255,.08)}
.dqp-barra i{display:block;height:100%;background:linear-gradient(90deg,#f59e0b,#ffe08a);border-radius:99px;transition:width .4s}
.dqp-mini{font-size:11px;color:var(--text-3,#7f958a)}
.dqp-todo{appearance:none;cursor:pointer;width:100%;min-height:44px;margin:8px 0 10px;border-radius:12px;border:1px solid #f5c84c;background:linear-gradient(180deg,#ffe08a,#f5b82e);color:#1b1305;font:900 14px var(--sans,system-ui,sans-serif);box-shadow:0 6px 18px -8px #f5b82e}
.dqp-todo[disabled]{opacity:.4;cursor:default;box-shadow:none}
.dqp-pista{overflow-x:auto;overscroll-behavior-x:contain;padding:2px 0 8px;margin:0 0 10px;scrollbar-width:thin}
.dqp-fila{display:grid;grid-auto-flow:column;grid-auto-columns:92px;gap:6px;margin:0 0 6px}
.dqp-et{position:sticky;left:0;z-index:2;display:inline-block;margin:0 0 4px;padding:2px 9px;border-radius:99px;font:900 11px var(--sans,system-ui,sans-serif);letter-spacing:.5px}
.dqp-et.g{background:#1f3b31;color:#9ff0c9}.dqp-et.d{background:#4a3208;color:#ffd77a}
.dqp-c{position:relative;height:118px;border-radius:12px;padding:6px 5px 5px;text-align:center;background:var(--surface-2,#13201c);border:1px solid var(--border,#213832);display:flex;flex-direction:column;align-items:center;gap:3px}
.dqp-c.d{background:linear-gradient(180deg,#2b1f0a,#1a1408);border-color:rgba(245,184,46,.3)}
.dqp-c b{font:900 11px var(--sans,system-ui,sans-serif);color:var(--text,#ecf7f1)}
.dqp-c img{width:44px;height:44px;object-fit:contain;image-rendering:auto;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}
.dqp-c .dqp-tn{width:36px;height:36px;margin:4px;border-radius:50%;border:3px solid rgba(255,255,255,.7)}
.dqp-c span{font:700 10.5px/1.2 var(--sans,system-ui,sans-serif);color:var(--text-2,#a9bdb3);overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.dqp-c.ya{opacity:.42}.dqp-c.ya::after{content:'\\2713';position:absolute;top:4px;right:7px;color:#6ee7b7;font:900 15px sans-serif}
.dqp-c.cerr img,.dqp-c.cerr .dqp-tn{filter:grayscale(1) brightness(.55)}
.dqp-c.listo{cursor:pointer;border-color:#f5c84c;box-shadow:0 0 0 1px #f5c84c,0 0 16px -2px rgba(245,200,76,.65);animation:dqp-late 1.6s ease-in-out infinite}
.dqp-c.listo::before{content:'COBRAR';position:absolute;bottom:-1px;left:-1px;right:-1px;padding:2px 0;border-radius:0 0 12px 12px;background:#f5c84c;color:#1b1305;font:900 9.5px var(--sans,system-ui,sans-serif);letter-spacing:.6px}
.dqp-c.hito{border-width:2px}
.dqp-c.aqui{outline:2px dashed rgba(255,224,138,.65);outline-offset:2px}
.dqp-cand{margin:-2px 0 8px;padding:8px 10px;border-radius:10px;background:rgba(245,184,46,.1);border:1px dashed rgba(245,184,46,.45);font:700 12px var(--sans,system-ui,sans-serif);color:#ffd77a}.dqp-comprar{display:block;margin-top:8px;padding:9px 12px;border-radius:9px;background:linear-gradient(180deg,#ffd76a,#e0a400);color:#2a1a00;font-weight:800;text-align:center;text-decoration:none;font-size:14px}.dqp-comprar:hover{filter:brightness(1.08)}
/* v479: vitrina de skins de pago (precio real a un toque; nada de cuentas atras ni «ultimas unidades») */
.dqp-vit{display:grid;grid-auto-flow:column;grid-auto-columns:128px;gap:8px;overflow-x:auto;padding:2px 0 8px;margin:0 0 6px;scrollbar-width:thin}
.dqp-sk{position:relative;border-radius:12px;padding:8px 6px 6px;text-align:center;background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--c) 28%,transparent),transparent 70%),var(--surface-2,#13201c);border:1px solid color-mix(in srgb,var(--c) 55%,transparent);display:flex;flex-direction:column;align-items:center;gap:4px}
.dqp-sk.dest{grid-column:span 2;border-width:2px;box-shadow:0 0 18px -4px var(--c)}
.dqp-sk img{height:84px;max-width:100%;object-fit:contain;filter:drop-shadow(0 3px 4px rgba(0,0,0,.6));animation:dqp-flota 2.6s ease-in-out infinite}
.dqp-sk.dest img{height:110px}
.dqp-sk b{font:900 12px var(--sans,system-ui,sans-serif);color:var(--c)}
.dqp-sk small{font:700 10.5px var(--sans,system-ui,sans-serif);color:var(--text-2,#a9bdb3)}
.dqp-sk .dqp-et2{position:absolute;top:5px;left:6px;padding:1px 7px;border-radius:99px;background:var(--c);color:#111;font:900 9px var(--sans,system-ui,sans-serif);letter-spacing:.4px}
.dqp-sk .dqp-bts{display:flex;gap:4px;width:100%}
.dqp-sk button{appearance:none;cursor:pointer;flex:1;min-height:32px;border-radius:9px;border:1px solid color-mix(in srgb,var(--c) 70%,#fff 0%);background:color-mix(in srgb,var(--c) 22%,#0b0f0d);color:#fff;font:800 11px var(--sans,system-ui,sans-serif)}
.dqp-sk button.pr{background:var(--c);color:#111}
@keyframes dqp-flota{50%{transform:translateY(-4px)}}
@keyframes dqp-late{50%{box-shadow:0 0 0 1px #f5c84c,0 0 24px 2px rgba(245,200,76,.8)}}
.dqp h4{margin:12px 0 6px;font:900 14px var(--sans,system-ui,sans-serif);color:var(--text,#ecf7f1)}
.dqp-retos{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
.dqp-r{padding:9px 10px;border-radius:12px;background:var(--surface-2,#13201c);border:1px solid var(--border,#213832)}
.dqp-r.ok{border-color:rgba(110,231,183,.5);background:rgba(16,80,56,.25)}
.dqp-r .dqp-rt{display:flex;justify-content:space-between;gap:6px;align-items:baseline}
.dqp-r strong{font:800 13px var(--sans,system-ui,sans-serif);color:var(--text,#ecf7f1)}
.dqp-r em{flex:none;font:900 9.5px var(--sans,system-ui,sans-serif);font-style:normal;padding:2px 7px;border-radius:99px;letter-spacing:.4px}
.dqp-r em.m{background:#16352b;color:#8ff0c4}.dqp-r em.z{background:#3b2a06;color:#ffd77a}
.dqp-r p{margin:2px 0 6px;font-size:12px}
.dqp-r .dqp-barra{height:7px}
.dqp-r a{color:#ffd77a;font-weight:800}
.dqp details{margin-top:10px;font-size:12px}
.dqp summary{cursor:pointer;min-height:32px;line-height:32px;font-weight:800;color:var(--text-2,#a9bdb3)}
`;
let cssPuesto = false;
const ponerCss = () => { if (cssPuesto) return; cssPuesto = true; const st = document.createElement('style'); st.id = 'dq-pase-css'; st.textContent = CSS; document.head.appendChild(st); };
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => n.toLocaleString('es', { useGrouping: 'always' });
const HUECO = { botas: 'Ojotas', pantalon: 'Calzas', camisa: 'Unku', casco: 'Chullo', escudo: 'Rodela', arma: 'Red', skin: 'Armadura' };

// Dibujo y texto corto de un premio.
export function verPremio(pr) {
  if (pr.czitem) { const [set, h] = pr.czitem.split(':'); return { img: `/assets/cazador/skins/${h === 'skin' ? set : set + '_' + h}.webp${V}`, txt: (HUECO[h] || h) + ' del Sol (Cazador)' }; }
  if (pr.tinte) { const t = TINTES[pr.tinte]; return { color: t ? t.color : '#f5b82e', txt: 'Color ' + (t ? t.nombre : '') }; }
  if (pr.mascota) return { img: '/assets/pase/mascota.webp' + V, txt: 'Mascota Duendecillo Dorado' };
  if (pr.titulo) return { img: '/assets/pase/titulo.webp' + V, txt: pr.titulo === 'paseD15' ? 'Título Hijo del Sol + épico' : 'Título' };
  if (pr.item) return { img: `/assets/cofres/${pr.item >= 3 ? 'cofrelegendario' : pr.item === 2 ? 'cofre_epico' : 'cofre_comun'}.png`, txt: 'Objeto ' + (pr.item >= 3 ? 'legendario' : pr.item === 2 ? 'épico' : 'raro') + (pr.oro ? ' + oro' : '') };
  if (pr.czmon) return { img: '/assets/pase/monedas_caza.webp' + V, txt: fmt(pr.czmon) + ' monedas de caza' };
  if (pr.pw) return { img: '/assets/pase/pociones.webp' + V, txt: Object.entries(pr.pw).map(([k, n]) => n + ' ' + ({ pocion: 'pociones', escudo: 'escudos', rayo: 'rayos', fuego: 'fuegos' }[k] || k)).join(', ') };
  return { img: '/assets/items/equipo/I_GoldCoin.png', txt: fmt(pr.oro || 0) + ' de oro' };
}
const nivelDe = pa => Math.min(PASE.niveles, Math.floor((pa.p || 0) / PASE.porNivel));

// v479: skins de pago (con $DUENDE o SOL) que el jugador aun no tiene; la destacada cambia cada mes.
function vitrina(yo, probar) {
  const mias = (yo && yo.skins) || [];
  const L = Object.keys(SKINS).filter(id => SKINS[id].usd && typeof SKINS[id].precio !== 'number' && skinVisible(id, mias) && !mias.includes(id) && SKINS[id].img);
  if (!L.length) return '';
  const m = +paseMes().slice(5, 7), dest = L[m % L.length];
  L.sort((a, b) => (b === dest) - (a === dest));
  let h = `<h4>Skins de la temporada</h4><p class="dqp-mini" style="margin:-2px 0 8px">Cada skin cambia tu duende en CLASSIC y ORIGINS y trae sus propios poderes. Se compran con $DUENDE o SOL en la tienda premium.${probar ? ' Pruébatela gratis antes de decidir.' : ''}</p><div class="dqp-vit">`;
  for (const id of L) {
    const sk = SKINS[id], d = id === dest;
    h += `<div class="dqp-sk${d ? ' dest' : ''}" style="--c:${esc(sk.color || '#f5b82e')}">${d ? '<span class="dqp-et2">DESTACADA</span>' : ''}
      <img src="/assets/skins/${esc(sk.img)}.png" alt="" loading="lazy" decoding="async"><b>${esc(sk.nombre)}</b><small>US$ ${esc(sk.usd)} · $DUENDE o SOL</small>
      <div class="dqp-bts">${probar ? `<button data-probar="${esc(id)}">Probar</button>` : ''}<button class="pr" data-versk="${esc(id)}">Ver</button></div></div>`;
  }
  return h + '</div>';
}

export function crearPase({ mandar, sfx, vib, verSkin, probarSkin }) {
  ponerCss();
  const vacio = { p: 0, cob: [], cobD: [], r: {}, ro: [] };
  const paseDe = yo => (yo && yo.pase && yo.pase.mes === paseMes() ? { ...vacio, ...yo.pase } : vacio);
  function listos(yo) {
    const pa = paseDe(yo), nv = nivelDe(pa), dor = paseDorado(pa);
    let k = 0;
    for (let i = 1; i <= nv; i++) { if (!pa.cob.includes(i)) k++; if (dor && !(pa.cobD || []).includes(i)) k++; }
    return k;
  }
  function celda(n, pr, d, pa, nv, dor) {
    const cob = (d ? pa.cobD : pa.cob).includes(n), abierto = !d || dor, listo = abierto && n <= nv && !cob;
    const v = verPremio(pr);
    const cls = ['dqp-c', d ? 'd' : '', cob ? 'ya' : listo ? 'listo' : '', !abierto || n > nv ? 'cerr' : '', n % 5 === 0 || pr.czitem || pr.mascota || pr.tinte ? 'hito' : '', n === nv + 1 ? 'aqui' : ''].join(' ');
    const dib = v.color ? `<i class="dqp-tn" style="background:${esc(v.color)}"></i>` : `<img src="${esc(v.img)}" alt="" loading="lazy" decoding="async">`;
    return `<div class="${cls}" title="${esc('Nivel ' + n + (d ? ' (Dorada)' : '') + ': ' + pr.txt)}" ${listo ? `data-pase="${n}" data-d="${d ? 1 : 0}" role="button" tabindex="0"` : ''}><b>${n}</b>${dib}<span>${esc(v.txt)}</span></div>`;
  }
  function pintar(cont, yo) {
    if (!cont || !yo) return;
    const pa = paseDe(yo), nv = nivelDe(pa), dor = paseDorado(pa), resto = pa.p % PASE.porNivel;
    const pm = paseMes(), fin = Date.UTC(+pm.slice(0, 4), +pm.slice(5, 7), 1, 5);   // 1 del mes siguiente, 00:00 de Lima
    const dias = Math.max(0, Math.ceil((fin - Date.now()) / 86400000));
    const k = listos(yo);
    const scroll = cont.querySelector('.dqp-pista') ? cont.querySelector('.dqp-pista').scrollLeft : null;
    let h = `<div class="dqp"><div class="dqp-cab" style="background-image:linear-gradient(90deg,rgba(0,0,0,.72),rgba(0,0,0,.15)),url('/assets/pase/banner.webp${V}')">
      <span class="dqp-dias">Quedan ${dias} día${dias === 1 ? '' : 's'}</span>
      <h3>${esc(TEMPORADA.nombre)}</h3><p>${esc(TEMPORADA.lema)}</p></div>
      <div class="dqp-nv"><div class="dqp-num">${nv}</div><div style="flex:1"><div class="dqp-barra"><i style="width:${nv >= PASE.niveles ? 100 : Math.round(resto / PASE.porNivel * 100)}%"></i></div>
      <div class="dqp-mini">${nv >= PASE.niveles ? '¡Pase completo!' : `${resto} / ${PASE.porNivel} puntos para el nivel ${nv + 1} de ${PASE.niveles}`} · ${(pa.ro || []).length} reto${(pa.ro || []).length === 1 ? '' : 's'} cumplido${(pa.ro || []).length === 1 ? '' : 's'}</div></div></div>
      <button class="dqp-todo" data-todo ${k ? '' : 'disabled'}>${k ? `Cobrar todo (${k})` : 'Nada por cobrar ahora'}</button>`;
    if (!dor) h += `<div class="dqp-cand">Pista Dorada cerrada: es de pago. Trae la armadura ${esc(TEMPORADA.skin.nombre)} del Cazador, el color Oro de Inti y títulos. Pídela por WhatsApp: El Duende te dice el precio y la activa en tu duende.<a class="dqp-comprar" href="${esc(paseWspUrl(yo.nombre))}" target="_blank" rel="noopener">Comprar Pase Dorado</a></div>`;
    let g = '', d = '';
    for (let n = 1; n <= PASE.niveles; n++) { g += celda(n, premioPase(n, yo.nivel || 1), false, pa, nv, dor); d += celda(n, premioPaseD(n, yo.nivel || 1), true, pa, nv, dor); }
    h += `<div class="dqp-pista"><span class="dqp-et g">GRATIS</span><div class="dqp-fila">${g}</div><span class="dqp-et d">DORADA${dor ? '' : ' (cerrada)'}</span><div class="dqp-fila">${d}</div></div>`;
    if (verSkin) h += vitrina(yo, !!probarSkin);
    // Retos de temporada abiertos (de esta semana y las anteriores del mes).
    const rs = retosAbiertos();
    const sem = rs.length ? Math.max(...rs.map(r => r.sem)) : 1;
    h += `<h4>Retos de temporada · semana ${sem}</h4><p class="dqp-mini" style="margin:-2px 0 8px">Cada reto da +${PASE.puntos.reto} puntos. Cada semana se abren 6 más; los de semanas pasadas siguen abiertos hasta fin de mes.</p><div class="dqp-retos">`;
    for (const r of rs.slice().sort((a, b) => ((pa.ro || []).includes(a.id) - (pa.ro || []).includes(b.id)) || b.sem - a.sem)) {
      const ok = (pa.ro || []).includes(r.id), v = ok ? r.n : Math.min(r.n, (pa.r || {})[r.id] || 0);
      const num = n => r.tipo === 'czpts' ? fmt(n) : n;
      h += `<div class="dqp-r ${ok ? 'ok' : ''}"><div class="dqp-rt"><strong>${esc(r.titulo)}</strong><em class="${r.modo === 'cazador' ? 'z' : 'm'}">${r.modo === 'cazador' ? 'CAZADOR' : 'MMO'}</em></div>
        <p>${esc(r.desc)}${r.modo === 'cazador' && !ok ? ' <a href="/cazador/" target="_blank" rel="noopener">Jugar</a>' : ''}</p>
        <div class="dqp-barra"><i style="width:${Math.round(v / r.n * 100)}%"></i></div><div class="dqp-mini">${ok ? 'Cumplido' : `${num(v)} / ${num(r.n)}${r.max ? ' (en una partida)' : ''}`}</div></div>`;
    }
    h += `</div><details><summary>¿Cómo gano puntos?</summary>Misión diaria +${PASE.puntos.diaria}, misión semanal +${PASE.puntos.semanal}, bono de misiones +${PASE.puntos.bono}, entrar cada día +${PASE.puntos.login}, jefe mundial +${PASE.puntos.mundial}, mazmorra +${PASE.puntos.mazmorra}, cada reto +${PASE.puntos.reto}, y cada partida del Duende Cazador de 2 a 20 (hasta ${PASE.czDia} al día). Si vas por detrás del ritmo del mes, lo normal cuenta doble. La pista gratis es para todos; la Dorada se compra. Lo que dejes sin cobrar al acabar el mes se cobra solo al volver.</details></div>`;
    cont.innerHTML = h;
    const pista = cont.querySelector('.dqp-pista');
    if (pista) pista.scrollLeft = scroll != null ? scroll : Math.max(0, (nv - 1) * 98 - 40);
    cont.querySelectorAll('[data-pase]').forEach(b => {
      const ir = () => { if (b.dataset.cob) return; b.dataset.cob = 1; b.classList.remove('listo'); mandar({ t: 'pase', n: +b.dataset.pase, d: +b.dataset.d }); if (sfx) sfx(); if (vib) vib(); };
      b.onclick = ir; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ir(); } };
    });
    cont.querySelectorAll('[data-versk]').forEach(b => { b.onclick = () => { if (sfx) sfx(); verSkin(b.dataset.versk); }; });
    cont.querySelectorAll('[data-probar]').forEach(b => { b.onclick = () => { if (sfx) sfx(); probarSkin(b.dataset.probar); }; });
    const bt = cont.querySelector('[data-todo]');
    if (bt) bt.onclick = () => { bt.disabled = true; mandar({ t: 'pase', todo: 1 }); if (sfx) sfx(); if (vib) vib(); };
  }
  return { pintar, listos };
}
