// v563: aviso de talentos sin repartir (CLASSIC y ORIGINS). El juego solo lo decía una vez, al Nv 10, y se llegaba a los
// jefes con 20 o 30 puntos sin usar. Sale con 3 puntos o más, nunca en pelea ni con ventanas, cada 10 min y 3 veces por visita.
// op: { yo(), libres(yo), ocupado(), repartir(), ver() }
export function avisoTalentos(op) {
  if (!document.getElementById('dqt-css')) {
    const s = document.createElement('style'); s.id = 'dqt-css';
    s.textContent = `#dqt{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + var(--tg-top,0px) + 118px);transform:translate(-50%,-12px);opacity:0;transition:opacity .25s,transform .25s;z-index:60;width:min(340px,calc(100% - 24px));box-sizing:border-box;padding:12px 14px;border-radius:14px;background:#0c1b17;border:1px solid #e3b25b;color:#eef7f2;font:14px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.5)}
#dqt.on{opacity:1;transform:translate(-50%,0)}#dqt b{color:#ffd84a}#dqt .dqt-b{display:flex;gap:8px;margin-top:10px}
#dqt button{flex:1;min-height:44px;border-radius:10px;font:700 14px system-ui,sans-serif;cursor:pointer;border:1px solid #0a8457;background:#13201c;color:#d5e5dd}
#dqt .dqt-si{border:0;background:#0a8457;color:#fff}#dqt .dqt-x{position:absolute;right:2px;top:2px;flex:none;width:40px;min-height:40px;border:0;background:none;color:#a9bdb3;font-size:18px}
@media (orientation:landscape) and (max-height:500px){#dqt{top:calc(env(safe-area-inset-top,0px) + 84px)}}`;
    document.head.appendChild(s);
  }
  let veces = 0, proxima = Date.now() + 40000, oculto = 0;
  const quitar = () => { clearTimeout(oculto); const d = document.getElementById('dqt'); if (d) { d.classList.remove('on'); setTimeout(() => d.remove(), 260); } };
  const vuelta = () => {
    const y = op.yo();
    if (document.getElementById('dqt')) { if (op.ocupado()) quitar(); return; }   // empieza una pelea: se quita sola
    if (!y || !y.clase || veces >= 3 || Date.now() < proxima || document.hidden) return;
    const n = op.libres(y);
    if (n < 3 || op.ocupado() || document.getElementById('dqr') || document.getElementById('dqc-fondo')) return;
    veces++; proxima = Date.now() + 10 * 60000;
    const d = document.createElement('div'); d.id = 'dqt'; d.setAttribute('role', 'status');
    d.innerHTML = `<button type="button" class="dqt-x" aria-label="Cerrar">✕</button><b>Tienes ${n} puntos de talento sin usar.</b><br>Te dan más ataque, vida y defensa para siempre.<div class="dqt-b"><button type="button" class="dqt-si">Repartir por mí</button><button type="button" class="dqt-ver">Elegir yo</button></div>`;
    ['keydown', 'touchstart', 'pointerdown', 'mousedown'].forEach(t => d.addEventListener(t, e => e.stopPropagation(), { passive: true }));
    d.querySelector('.dqt-si').onclick = () => { quitar(); op.repartir(); };
    d.querySelector('.dqt-ver').onclick = () => { quitar(); op.ver(); };
    d.querySelector('.dqt-x').onclick = quitar;
    document.body.appendChild(d);
    requestAnimationFrame(() => d.classList.add('on'));
    oculto = setTimeout(quitar, 20000);
  };
  setInterval(vuelta, 2000);
  return { ya() { proxima = 0; vuelta(); } };   // ya(): solo para las pruebas
}
