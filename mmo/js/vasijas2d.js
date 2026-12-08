// ═══════════════════════════════════════════════════════
// VASIJAS ROMPIBLES DEL MUNDO 2D (CLASSIC) — v438 (7-dic-2026)
//
// Cántaros de barro en el suelo de cada zona abierta, de dos en dos. Se rompen
// a golpes (el mismo ataque de siempre: el servidor mira si caen dentro de la
// caja del golpe) y sueltan un poco de oro y, a veces, una poción. Vuelven a
// estar enteras a los VASIJA.vuelveMs, para todos (las rompe el primero que llega).
//
// Datos compartidos por el cliente (dibujo) y el servidor
// (functions/mmo/vasijas.js, que decide qué se rompe y qué suelta).
// Las posiciones salen solas del mapa: lejos de portales, vecinos, nodos,
// el pesquero y el cofre del suelo, para no tapar nada.
// ═══════════════════════════════════════════════════════
// Sin imports a propósito: el cliente carga data.js con ?v= y el servidor sin él;
// importarlo aquí cargaría una segunda copia. Cada lado pasa lo suyo en D:
// { MAPAS, SUELO, nodosDe, pesqueroDe, vecinosDe }.

export const VASIJA = {
  vuelveMs: 90000,     // vuelven a estar enteras
  oro: 0.8,            // oro = nivel (tope el de la zona) × esto × azar 0,7-1,3
  pocion: 0.03,        // probabilidad de una poción
  dia: 60,             // vasijas con premio por día de Lima (después se rompen igual, sin oro)
  w: 12, h: 26,        // media anchura y alto (caja que golpea el servidor)
  porGolpe: 3,         // como mucho, vasijas rotas por golpe
};

const _cache = {};
export function vasijasDe(mapaId, D) {
  const { MAPAS, SUELO, nodosDe, pesqueroDe, vecinosDe } = D;
  if (_cache[mapaId]) return _cache[mapaId];
  const m = MAPAS[mapaId], l = [];
  if (m && m.zona && !m.instancia && !m.coliseo && m.monstruos && m.monstruos.length) {
    const ocupado = [];
    for (const p of m.portales || []) ocupado.push(p.x);
    for (const v of vecinosDe(mapaId)) ocupado.push(v.x);
    for (const n of nodosDe(mapaId)) ocupado.push(n.x);
    const pq = pesqueroDe(mapaId); if (pq) ocupado.push(pq.x);
    ocupado.push(m.ancho - 170);   // el cofre común del suelo (eventos.js cofresDe)
    // x > 340: la Piedra de viaje (PIEDRA_X = 230) y el portal de vuelta quedan libres.
    const libre = x => x > 340 && x < m.ancho - 220 && ocupado.every(o => Math.abs(o - x) > 80);
    for (const f of [0.1, 0.3, 0.47, 0.72, 0.9]) {
      const x0 = Math.round(m.ancho * f);
      let x = null;
      for (let d = 0; d <= 240 && x === null; d += 20) {
        if (libre(x0 + d)) x = x0 + d; else if (libre(x0 - d)) x = x0 - d;
      }
      if (x === null) continue;
      ocupado.push(x);
      l.push({ i: l.length, x: x - 14, y: SUELO }, { i: l.length + 1, x: x + 14, y: SUELO });
    }
  }
  return (_cache[mapaId] = l);
}
