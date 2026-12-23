// ═══════════════════════════════════════════════════════
// DIARIO DEL EXPLORADOR — ventana común de CLASSIC (2D) y ORIGINS (3D) (v484)
//
// Solo pinta y manda intenciones; todo lo decide el servidor (functions/mmo/leyendas.js):
//   { t: 'diario' }            pedir el estado (respuesta { t: 'diario', ... })
//   { t: 'diario', a: 'meta' } abrir el cofre de la comunidad
// También las celebraciones: leyOk (leyenda vencida), capFin (capítulo), baile4 (huayno).
//
//   const EX = crearExplorador({ mandar, sfx });
//   EX.abrir() · EX.alternar() · EX.recibir(m) · EX.leyenda(m) · EX.capitulo(m) · EX.baile(m)
// ═══════════════════════════════════════════════════════
import { SECRETOS, RUNA_ZONAS, MAPAS } from '/mmo/js/data.js?v=530';
import { LEYENDAS, LEYENDA_IDS, CUANDO_TXT, CAPITULOS, META, CHARLAS_HUAYNO } from '/mmo/js/leyendas.js?v=530';

const CSS = `
.dqx-fondo{position:fixed;inset:0;z-index:9000;background:rgba(4,8,6,.62);display:flex;align-items:center;justify-content:center;padding:10px;backdrop-filter:blur(2px)}
.dqx{position:relative;width:min(470px,100%);max-height:min(88vh,760px);max-height:min(88dvh,760px);overflow:auto;overscroll-behavior:contain;border-radius:16px;padding:16px 14px 14px;
  background:linear-gradient(180deg,#2a2011,#17120a 40%,#120e08);border:1px solid rgba(226,180,90,.5);box-shadow:0 20px 60px rgba(0,0,0,.7),inset 0 0 40px rgba(0,0,0,.5);
  font:500 13px/1.45 var(--sans,system-ui,sans-serif);color:#e9dcc0}
.dqx h2{margin:0 34px 2px 0;font:900 20px/1.15 var(--display,Georgia,serif);color:#ffd77a;letter-spacing:.3px;text-shadow:0 2px 0 #000}
.dqx .dqx-sub{margin:0 0 10px;color:#b9a47c;font-size:12px}
.dqx .dqx-x{position:absolute;top:10px;right:10px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(226,180,90,.5);background:#1d160c;color:#ffd77a;font:900 16px sans-serif;cursor:pointer}
.dqx-tabs{display:flex;gap:4px;margin:0 0 10px;flex-wrap:wrap}
.dqx-tabs button{flex:1 1 auto;min-height:34px;padding:0 8px;border-radius:99px;border:1px solid rgba(226,180,90,.35);background:#1d160c;color:#d8c39a;font:800 12px var(--sans,system-ui,sans-serif);cursor:pointer;position:relative}
.dqx-tabs button.on{background:linear-gradient(180deg,#ffe08a,#e2a93a);color:#2a1a04;border-color:#ffe08a}
.dqx-tabs button[data-n]:not([data-n=""])::after{content:attr(data-n);position:absolute;top:-5px;right:-3px;min-width:15px;height:15px;padding:0 3px;border-radius:99px;background:#ef4444;color:#fff;font:900 9.5px/15px sans-serif}
.dqx-c{display:flex;flex-direction:column;gap:8px}
.dqx-t{display:flex;gap:10px;padding:10px;border-radius:12px;background:rgba(255,240,200,.05);border:1px solid rgba(226,180,90,.22)}
.dqx-t.ya{background:linear-gradient(90deg,color-mix(in srgb,var(--c,#ffd77a) 16%,transparent),rgba(255,240,200,.04));border-color:color-mix(in srgb,var(--c,#ffd77a) 55%,transparent)}
.dqx-t .dqx-i{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font:900 19px/1 var(--display,Georgia,serif);background:#0d0a05;border:2px solid rgba(226,180,90,.35);color:#6b5a3a}
.dqx-t.ya .dqx-i{border-color:var(--c,#ffd77a);color:var(--c,#ffd77a);box-shadow:0 0 14px -2px var(--c,#ffd77a)}
.dqx-t b{display:block;font:900 14px/1.2 var(--sans,system-ui,sans-serif);color:#fff3d6}
.dqx-t.no b{color:#8f7d5c}
.dqx-t p{margin:3px 0 0;font-size:12px;color:#cdb98f}
.dqx-t .dqx-v{white-space:pre-line;font-style:italic;color:#e6c98a}
.dqx-t small{display:block;margin-top:4px;font:700 11px var(--sans,system-ui,sans-serif);color:#9c8a66}
.dqx-viva{display:inline-block;margin-top:5px;padding:2px 8px;border-radius:99px;background:rgba(74,222,128,.15);border:1px solid rgba(74,222,128,.5);color:#86efac;font:800 10.5px var(--sans,system-ui,sans-serif);animation:dqx-late 1.4s ease-in-out infinite}
.dqx-runas{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
.dqx-runas span{padding:6px 2px;border-radius:8px;text-align:center;font:800 10px/1.2 var(--sans,system-ui,sans-serif);background:#0d0a05;border:1px solid rgba(226,180,90,.2);color:#6b5a3a}
.dqx-runas span.ya{border-color:#c084fc;color:#e9d5ff;background:rgba(192,132,252,.12)}
.dqx-barra{height:12px;border-radius:99px;background:rgba(0,0,0,.5);overflow:hidden;border:1px solid rgba(226,180,90,.25);margin:6px 0 4px}
.dqx-barra i{display:block;height:100%;background:linear-gradient(90deg,#e2a93a,#ffe08a);border-radius:99px}
.dqx-paso{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(0,0,0,.25);border:1px solid rgba(226,180,90,.18);font-weight:700}
.dqx-paso.ya{color:#86efac;border-color:rgba(74,222,128,.35)}.dqx-paso.ahora{border-color:#ffd77a;box-shadow:0 0 12px -4px #ffd77a;color:#fff3d6}.dqx-paso.luego{opacity:.5}
.dqx-paso em{margin-left:auto;font-style:normal;font-weight:900;color:#ffd77a}
.dqx-btn{appearance:none;cursor:pointer;width:100%;min-height:44px;border-radius:12px;border:1px solid #ffe08a;background:linear-gradient(180deg,#ffe08a,#e2a93a);color:#2a1a04;font:900 14px var(--sans,system-ui,sans-serif);margin-top:6px}
.dqx-btn[disabled]{opacity:.4;cursor:default}
.dqx-cel{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:9100;width:min(440px,92vw);padding:16px 16px 14px;border-radius:16px;text-align:center;pointer-events:none;
  background:radial-gradient(circle at 50% 0%,color-mix(in srgb,var(--c,#ffd77a) 35%,transparent),transparent 70%),linear-gradient(180deg,#241a0c,#120d06);border:2px solid var(--c,#ffd77a);
  box-shadow:0 0 40px -6px var(--c,#ffd77a),0 20px 50px rgba(0,0,0,.7);color:#f3e7c8;font:600 13px/1.45 var(--sans,system-ui,sans-serif);animation:dqx-entra .5s cubic-bezier(.2,1.4,.4,1)}
.dqx-cel small{display:block;font:900 11px var(--sans,system-ui,sans-serif);letter-spacing:2px;color:var(--c,#ffd77a)}
.dqx-cel b{display:block;margin:2px 0 6px;font:900 24px/1.1 var(--display,Georgia,serif);color:#fff;text-shadow:0 0 18px var(--c,#ffd77a)}
.dqx-cel p{margin:4px 0 0}.dqx-cel .dqx-pr{color:#ffd77a;font-weight:800}
.dqx-cel.sale{animation:dqx-sale .5s ease-in forwards}
@keyframes dqx-entra{from{opacity:0;transform:translateX(-50%) scale(.6)}}
@keyframes dqx-sale{to{opacity:0;transform:translateX(-50%) translateY(-20px)}}
@keyframes dqx-late{50%{opacity:.55}}
`;

const nomZona = id => (MAPAS[id] && MAPAS[id].nombre) || id;
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tiempo = ms => { const h = Math.floor(ms / 3600000); return h >= 24 ? Math.floor(h / 24) + ' d ' + (h % 24) + ' h' : h + ' h ' + Math.floor(ms / 60000) % 60 + ' min'; };

// Huayno corto (pentatónica andina, ritmo de corchea con puntillo), con Web Audio. Respeta el sonido apagado.
let actx = null;
export function tocarHuayno() {
  try { if (localStorage.getItem('dq_mmo_sonido') === '0') return; } catch (e) {}
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const t0 = actx.currentTime + 0.05, sal = actx.createGain();
    sal.gain.value = 0.16; sal.connect(actx.destination);
    // La menor pentatónica: La Do Re Mi Sol (Hz). Melodía (nota, duración en negras).
    const N = { A3: 220, C4: 261.6, D4: 293.7, E4: 329.6, G4: 392, A4: 440, C5: 523.3, D5: 587.3, E5: 659.3 };
    const mel = [['E5', .75], ['D5', .25], ['C5', .5], ['A4', .5], ['C5', .75], ['D5', .25], ['E5', 1], ['G4', .75], ['A4', .25], ['C5', .5], ['A4', .5], ['G4', .75], ['E4', .25], ['A4', 1.5],
      ['E5', .75], ['D5', .25], ['C5', .5], ['D5', .5], ['E5', .75], ['C5', .25], ['A4', 1], ['G4', .5], ['A4', .5], ['C5', .5], ['E4', .5], ['A4', 2]];
    const negra = 0.3;
    let t = t0;
    for (const [n, d] of mel) {   // quena: seno con vibrato y soplo
      const o = actx.createOscillator(), g = actx.createGain(), vib = actx.createOscillator(), vg = actx.createGain();
      o.type = 'triangle'; o.frequency.value = N[n];
      vib.frequency.value = 5.5; vg.gain.value = N[n] * 0.012; vib.connect(vg); vg.connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.04); g.gain.setValueAtTime(0.75, t + d * negra * 0.7); g.gain.linearRampToValueAtTime(0, t + d * negra * 0.98);
      o.connect(g); g.connect(sal); o.start(t); vib.start(t); o.stop(t + d * negra); vib.stop(t + d * negra);
      t += d * negra;
    }
    // Bombo y charango (rasgueo) en cada tiempo.
    for (let k = 0; t0 + k * negra < t; k++) {
      const tt = t0 + k * negra;
      if (k % 2 === 0) { const b = actx.createOscillator(), bg = actx.createGain(); b.frequency.setValueAtTime(110, tt); b.frequency.exponentialRampToValueAtTime(45, tt + 0.15); bg.gain.setValueAtTime(0.9, tt); bg.gain.exponentialRampToValueAtTime(0.001, tt + 0.2); b.connect(bg); bg.connect(sal); b.start(tt); b.stop(tt + 0.22); }
      const acorde = (Math.floor(k / 4) % 2) ? [N.C4, N.E4, N.G4] : [N.A3, N.C4, N.E4];
      acorde.forEach((f, j) => { const c = actx.createOscillator(), cg = actx.createGain(), ts = tt + negra * 0.5 + j * 0.012; c.type = 'sawtooth'; c.frequency.value = f * 2; cg.gain.setValueAtTime(0.13, ts); cg.gain.exponentialRampToValueAtTime(0.001, ts + 0.14); c.connect(cg); cg.connect(sal); c.start(ts); c.stop(ts + 0.15); });
    }
  } catch (e) {}
}

export function crearExplorador({ mandar, sfx, irCasa, irTaller }) {
  if (!document.getElementById('dqx-css')) { const st = document.createElement('style'); st.id = 'dqx-css'; st.textContent = CSS; document.head.appendChild(st); }
  let fondo = null, datos = null, pesta = 'ley', pedidoT = 0;
  const ruido = () => { try { sfx && sfx(); } catch (e) {} };

  function abierto() { return !!(fondo && fondo.isConnected); }
  function cerrar() { if (fondo) fondo.remove(); fondo = null; }
  function abrir() {
    if (!abierto()) {
      fondo = document.createElement('div');
      fondo.className = 'dqx-fondo';
      fondo.innerHTML = '<div class="dqx" role="dialog" aria-label="Diario del explorador"><button class="dqx-x" aria-label="Cerrar">✕</button><h2>Diario del explorador</h2><p class="dqx-sub">Leyendas, secretos y la historia del Cántaro. F7 abre y cierra.</p><div class="dqx-tabs"></div><div class="dqx-c">Abriendo el diario…</div>' + (irCasa ? '<button class="dqx-btn dqx-casa" style="margin-top:12px;background:#2a1d0e;color:#ffd77a">Ir a mi casa (construir y decorar)</button>' : '') + (irTaller ? '<button class="dqx-btn dqx-taller" style="margin-top:8px;background:#2a1a0e;color:#fdba74">Taller del Herrero: tu arma propia</button>' : '') + '</div>';
      fondo.onclick = e => { if (e.target === fondo) cerrar(); };
      fondo.querySelector('.dqx-x').onclick = cerrar;
      const bc = fondo.querySelector('.dqx-casa'); if (bc) bc.onclick = () => { cerrar(); irCasa(); };
      const bt = fondo.querySelector('.dqx-taller'); if (bt) bt.onclick = () => { cerrar(); irTaller(); };
      fondo.addEventListener('keydown', e => e.stopPropagation());
      document.body.appendChild(fondo);
      ruido();
    }
    if (datos) pintar();
    const ahora = performance.now();
    if (ahora - pedidoT > 800) { pedidoT = ahora; mandar({ t: 'diario' }); }
  }
  function alternar() { if (abierto()) cerrar(); else abrir(); }

  function pintar() {
    if (!abierto() || !datos) return;
    const d = datos, sec = new Set(d.sec || []), nLey = LEYENDA_IDS.filter((k, i) => d.ley & (1 << i)).length;
    const cap = CAPITULOS[d.cap.i] || CAPITULOS[0], metaLista = d.meta.hecha && d.meta.mio >= META.aporte && !d.meta.cob;
    const tabs = [['ley', 'Leyendas ' + nLey + '/' + LEYENDA_IDS.length, (d.ahora || []).some(id => !(d.ley & (1 << LEYENDA_IDS.indexOf(id)))) ? '!' : ''],
      ['sec', 'Secretos', ''], ['cap', 'Cántaro', d.cap.fin ? '' : '1'], ['meta', 'Comunidad', metaLista ? '!' : '']];
    const tb = fondo.querySelector('.dqx-tabs');
    tb.innerHTML = tabs.map(([id, txt, n]) => `<button data-p="${id}" data-n="${n}" class="${pesta === id ? 'on' : ''}">${esc(txt)}</button>`).join('');
    tb.querySelectorAll('button').forEach(b => b.onclick = () => { pesta = b.dataset.p; ruido(); pintar(); });
    const c = fondo.querySelector('.dqx-c');
    let h = '';
    if (pesta === 'ley') {
      h += '<p class="dqx-sub" style="margin:0">Cinco leyendas del Perú despiertan pocas veces, cada una en su zona y con su cielo. El verso es la pista. La primera vez que vences a una, se une a tus criaturas.</p>';
      for (const id of LEYENDA_IDS) {
        const L = LEYENDAS[id], ya = !!(d.ley & (1 << LEYENDA_IDS.indexOf(id))), viva = (d.ahora || []).includes(id);
        h += `<div class="dqx-t ${ya ? 'ya' : 'no'}" style="--c:${L.ti}"><div class="dqx-i">${ya ? esc(L.apodo[0]) : '?'}</div><div>`
          + (ya ? `<b>${esc(L.nombre)}</b><p>${esc(L.cuento)}</p><small>${esc(nomZona(L.zona))} · ${esc(CUANDO_TXT[L.cuando])}</small>`
            : `<b>Leyenda sin descubrir</b><p class="dqx-v">${esc(L.verso)}</p>`)
          + (viva ? `<span class="dqx-viva">Ahora es su momento: puede despertar</span>` : '') + '</div></div>';
      }
    } else if (pesta === 'sec') {
      for (const id in SECRETOS) {
        const S = SECRETOS[id], ya = sec.has(id);
        let extra = '';
        if (id === 'huayno' && !ya && sec.has('chancay')) extra = `<small>Charlas con el Duende de Chancay: ${Math.min(d.ch, CHARLAS_HUAYNO)}/${CHARLAS_HUAYNO}</small>`;
        h += `<div class="dqx-t ${ya ? 'ya' : 'no'}"><div class="dqx-i">${ya ? '✓' : '?'}</div><div><b>${ya ? esc(S.nombre) : 'Secreto sin descubrir'}</b><p>${esc(S.pista)}</p>${S.solo ? `<small>Solo en ${S.solo === '2d' ? 'CLASSIC (2D)' : 'ORIGINS (3D)'}</small>` : ''}${extra}</div></div>`;
      }
      const nR = RUNA_ZONAS.filter((z, i) => d.r & (1 << i)).length;
      h += `<div class="dqx-t ${nR === RUNA_ZONAS.length ? 'ya' : ''}" style="--c:#c084fc"><div class="dqx-i">${nR}</div><div><b>Runas: ${nR} de ${RUNA_ZONAS.length}</b><p>Hay una runa escondida en cada zona, en lo alto. Valen las del 2D y las del 3D.</p><div class="dqx-runas" style="margin-top:6px">${RUNA_ZONAS.map((z, i) => `<span class="${d.r & (1 << i) ? 'ya' : ''}">${esc(nomZona(z))}</span>`).join('')}</div></div></div>`;
    } else if (pesta === 'cap') {
      h += `<div class="dqx-t ya"><div class="dqx-i">${d.cap.i + 1}</div><div><b>${esc(cap.titulo)}</b><p>${esc(cap.intro)}</p><small>Capítulo de esta semana · cambia en ${esc(tiempo(d.cap.acaba))} · llevas ${d.cap.hechos} terminado${d.cap.hechos === 1 ? '' : 's'}</small></div></div>`;
      cap.pasos.forEach((p, i) => {
        const est = d.cap.fin || i < d.cap.p ? 'ya' : i === d.cap.p ? 'ahora' : 'luego';
        h += `<div class="dqx-paso ${est}">${est === 'ya' ? '✓' : i + 1 + '.'} ${esc(p.txt)}${est === 'ahora' ? `<em>${d.cap.n}/${p.n}</em>` : ''}</div>`;
      });
      h += d.cap.fin ? `<div class="dqx-t ya"><div class="dqx-i">★</div><div><b>¡Capítulo terminado!</b><p>${esc(cap.fin)}</p><small>El próximo lunes llega un capítulo nuevo.</small></div></div>`
        : '<p class="dqx-sub" style="margin:0">Los pasos van en orden y valen en CLASSIC y en ORIGINS. Al terminar: XP, oro y un objeto.</p>';
    } else {
      const pct = Math.min(100, d.meta.n / META.n * 100);
      h += `<div class="dqx-t ${d.meta.hecha ? 'ya' : ''}"><div class="dqx-i">${d.meta.hecha ? '★' : Math.floor(pct) + '%'}</div><div><b>Meta de la semana: ${META.n.toLocaleString('es')} monstruos</b><p>Todos los jugadores, en el 2D y el 3D, cazan juntos. Al llegar despierta un jefe mundial en ORIGINS y cada uno que aportó ${META.aporte} cacerías abre su cofre.</p>`
        + `<div class="dqx-barra"><i style="width:${pct.toFixed(1)}%"></i></div><small>${d.meta.n.toLocaleString('es')} de ${META.n.toLocaleString('es')} · tu aporte: ${d.meta.mio} (${d.meta.mio >= META.aporte ? 'ya cuentas' : 'faltan ' + (META.aporte - d.meta.mio)})</small></div></div>`;
      h += `<button class="dqx-btn" data-meta ${metaLista ? '' : 'disabled'}>${d.meta.cob ? 'Cofre abierto esta semana' : metaLista ? 'Abrir el cofre de la comunidad' : d.meta.hecha ? 'Caza ' + META.aporte + ' para abrir el cofre' : 'El cofre se abre al cumplir la meta'}</button>`;
    }
    c.innerHTML = h;
    const bm = c.querySelector('[data-meta]');
    if (bm) bm.onclick = () => { bm.disabled = true; mandar({ t: 'diario', a: 'meta' }); };
  }

  function celebrar(color, cab, titulo, cuerpo, ms = 5200) {
    const el = document.createElement('div');
    el.className = 'dqx-cel';
    el.style.setProperty('--c', color);
    el.innerHTML = `<small>${esc(cab)}</small><b>${esc(titulo)}</b>${cuerpo}`;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('sale'), ms);
    setTimeout(() => el.remove(), ms + 600);
  }
  return {
    abrir, cerrar, alternar, abierto,
    recibir(m) { datos = m; pintar(); },
    leyenda(m) {
      const L = LEYENDAS[m.id];
      if (!L) return;
      celebrar(L.ti, m.nueva ? '¡LEYENDA DESCUBIERTA! ' + m.n + '/' + m.tot : 'LEYENDA VENCIDA', L.nombre,
        `<p>${esc(L.cuento)}</p>${m.cri ? `<p class="dqx-pr">«${esc(L.apodo)}» se une a tus criaturas</p>` : ''}${m.item ? `<p class="dqx-pr">${esc(m.item)}</p>` : ''}`, m.nueva ? 6500 : 4200);
      if (abierto()) mandar({ t: 'diario' });
    },
    capitulo(m) {
      celebrar('#ffd77a', '¡CAPÍTULO TERMINADO!', m.titulo, `<p>${esc(m.fin)}</p><p class="dqx-pr">+${m.xp} XP · +${m.oro} oro${m.item ? ' · ' + esc(m.item) : ''}</p>`, 6500);
      if (abierto()) mandar({ t: 'diario' });
    },
    baile(m) {
      tocarHuayno();
      celebrar('#f472b6', '¡FIESTA DE ' + m.n + '!', 'Suena el huayno secreto', `<p>${esc((m.quien || []).join(', '))}</p>`, 6000);
    },
  };
}
