// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — SECRETOS Y RUNAS (v412, 3-dic-2026)
//
// Dueño: «easter eggs que motiven a los jugadores a explorar todo el mapa».
// Se mezcla en MmoWorld (Object.assign). Todo lo decide el servidor:
//  - { t: 'secreto', id: 'runa'|'chancay'|'mirador'|'huaca', z } solo dice «estoy aquí»:
//    se mira la posición que el servidor ya tiene (s.x/s.y en 2D, s.p en 3D).
//  - El Cuy Dorado (2D y 3D) aparece solo; quien le pega y lo tumba se lleva el secreto.
// Guardado en c.secr = { cuy, chancay, huaca, mirador, r: bits de RUNA_ZONAS } (c.sec ya es el progreso de las misiones), c.nSec y c.nRunas.
// Premio: títulos (LOGROS sec_*) y un destello. Nada de oro: no toca la economía.
// ═══════════════════════════════════════════════════════
import { MAPAS, MONSTRUOS, SECRETOS, RUNA_ZONAS, RUNAS2D, CHANCAY2D, SECRETO_DIST, CUY, contarRunas } from '../../mmo/js/data.js';
import { secretos3d, esNoche, zonaEn } from '../../mmo/js/mundo3d.js';

const azar = l => l[Math.floor(Math.random() * l.length)];
const cerca3 = (p, q) => !!(p && q) && Math.hypot(p.x - q.x, p.z - q.z) < SECRETO_DIST.m3;
const cerca2 = (s, q) => !!q && Math.abs(s.x - q.x) < SECRETO_DIST.x && Math.abs(s.y - q.y) < SECRETO_DIST.y;
const ZONA_CUY = id => { const m = MAPAS[id]; return !!(m && m.zona && !m.instancia && !m.coliseo && !m.torre && m.monstruos && m.monstruos.length); };

const FRASES_CHANCAY = [
  '¡Habla, causa! Pensé que nadie subía hasta acá. Desde aquí se ve el puerto de Chancay.',
  'Mi abuela decía: «el que madruga, encuentra la chicha más fría». Yo prefiero dormir.',
  'Dicen que en las Cavernas hay una piedra que brilla. Yo no dije nada, ¿ya?',
  'Ya kche ya… ¿tú también buscas las runas? Hay una en cada zona, búscalas en los bordes.',
  'Si ves un cuy dorado, ¡corre! Bueno, corre detrás de él, no al revés.',
];

export const Secretos = {
  secretosDe(c) {
    if (!c.secr || typeof c.secr !== 'object') c.secr = {};
    return c.secr;
  },
  infoSecretos(c) {
    const sec = this.secretosDe(c);
    return { t: 'secr', s: Object.keys(SECRETOS).filter(k => sec[k]), r: sec.r | 0 };
  },

  // ── «Estoy aquí» ── (como mucho uno por segundo)
  secretoAvisar(s, m) {
    const c = s.c, ahora = Date.now();
    if (!c || s.muerto || ahora - (s.secT || 0) < 1000) return;
    s.secT = ahora;
    const id = String(m.id || ''), en3 = !!s.m3;
    if (id === 'runa') {
      const z = String(m.z || ''), i = RUNA_ZONAS.indexOf(z);
      if (i < 0 || ((this.secretosDe(c).r | 0) & (1 << i))) return;
      const ok = en3 ? (!s.i3 && zonaEn(s.p.x, s.p.z) === z && cerca3(s.p, secretos3d().runas[z])) : (c.mapa === z && cerca2(s, RUNAS2D[z]));
      if (ok) this.darRuna(s, i);
      return;
    }
    if (id === 'chancay' && this.secretosDe(c).chancay) {   // v484: ya amigo → charla (chistes y, a la 10.ª, el gesto secreto)
      const ok = en3 ? (!s.i3 && cerca3(s.p, secretos3d().chancay)) : (c.mapa === CHANCAY2D.mapa && cerca2(s, CHANCAY2D));
      if (ok && this.charlaChancay) this.charlaChancay(s);
      return;
    }
    if (!Object.hasOwn(SECRETOS, id) || id === 'cuy' || this.secretosDe(c)[id]) return;
    let ok = false;
    if (id === 'chancay') ok = en3 ? (!s.i3 && cerca3(s.p, secretos3d().chancay)) : (c.mapa === CHANCAY2D.mapa && cerca2(s, CHANCAY2D));
    else if (id === 'mirador') ok = en3 && !s.i3 && esNoche(ahora) && cerca3(s.p, secretos3d().mirador);
    else if (id === 'huaca') ok = !en3 && c.mapa === 'huaca';
    if (!ok) return;
    if (id === 'chancay') this.enviar(s, { t: 'chancay', m: azar(FRASES_CHANCAY) });
    this.darSecreto(s, id);
  },

  darSecreto(s, id) {
    const c = s.c, sec = this.secretosDe(c);
    if (sec[id]) return;
    sec[id] = 1;
    c.nSec = Object.keys(SECRETOS).filter(k => sec[k]).length;   // v484: también huayno y baile (sec_todos mira solo los 4 de siempre)
    try { if (this.grupoSecreto) this.grupoSecreto(c, id, SECRETOS[id].nombre); } catch (e) {}
    this.alDescubrir(s, { t: 'secOk', id, n: c.nSec, tot: Object.keys(SECRETOS).length, nom: SECRETOS[id].nombre });
  },
  darRuna(s, i) {
    const c = s.c, sec = this.secretosDe(c);
    sec.r = (sec.r | 0) | (1 << i);
    c.nRunas = contarRunas(sec.r);
    if (c.nRunas === RUNA_ZONAS.length) try { if (this.grupoSecreto) this.grupoSecreto(c, 'runas'); } catch (e) {}
    this.alDescubrir(s, { t: 'secOk', id: 'runa', z: RUNA_ZONAS[i], n: c.nRunas, tot: RUNA_ZONAS.length, nom: 'Runa de ' + ((MAPAS[RUNA_ZONAS[i]] || {}).nombre || RUNA_ZONAS[i]) });
  },
  alDescubrir(s, msg) {
    s.sucio = true;
    this.enviar(s, msg);
    this.enviar(s, this.infoSecretos(s.c));
    this.revisarLogros(s, true);
    this.guardar(s).catch(() => {});
  },

  // ── CUY DORADO, 2D ── una tirada por zona abierta y minuto con gente (eventos.js: junto a tickRaro).
  tickCuy2d(clave, ahora) {
    if (!ZONA_CUY(clave)) return;
    const w = this.mundoK(clave);
    if (w.cuyId) { const o = w.mons.get(w.cuyId); if (o && !o.muere) { if (ahora > o.ex.hasta) { w.mons.delete(o.id); this.aClave(clave, { t: 'md', id: o.id, fuera: 1 }); this.aClave(clave, { t: 'emote', m: '💨 El Cuy Dorado se escapó…' }); w.cuyId = 0; } return; } w.cuyId = 0; }
    if (ahora < (w.cuyTir || 0)) return;
    w.cuyTir = ahora + 60000;
    if (ahora < (w.cuyEnfria || 0) || Math.random() >= CUY.prob) return;
    w.cuyEnfria = ahora + CUY.enfriaMs;
    const mp = MAPAS[w.mapa];
    const o = this.crearMonstruo(clave, CUY.k, Math.round(300 + Math.random() * (mp.ancho - 600)), { nv: mp.nv[0], hpX: 0.8, atkX: 0, ex: { cuy: 1, nom: CUY.nombre, ti: CUY.tinte, hasta: ahora + CUY.vidaMs } });
    o.atk = 0;
    w.cuyId = o.id;
    this.aClave(clave, { t: 'emote', m: '✨ ¡Un Cuy Dorado corretea por ' + mp.nombre + '! Atrápalo antes de que se escape (60 s).' });
  },
  // Huye del más cercano (a menos de 380 px); tropieza 0,4 s tras cada golpe. No pega.
  huirCuy2d(o, jugadores, ahora, dt, mapa) {
    o.obj = 0;
    if (ahora < (o.tropiezo || 0) || this.auraMon(o, 'aturdido') || this.auraMon(o, 'raiz')) return;
    let cerca = null, md = 380;
    for (const s of jugadores) { if (s.muerto) continue; const d = Math.abs(s.x - o.x); if (d < md && Math.abs(s.y - o.y) < 220) { md = d; cerca = s; } }
    if (!cerca) return;
    o.f = cerca.x > o.x ? -1 : 1;
    if ((o.f < 0 && o.x <= 40) || (o.f > 0 && o.x >= mapa.ancho - 40)) o.f = -o.f;   // acorralado: da la vuelta
    o.x = Math.max(30, Math.min(mapa.ancho - 30, o.x + o.f * o.vel * 1.15 * 60 * dt));
  },
  // Quien le hizo daño (2D: o.dano) se lleva el secreto. Llamado desde alMorirEspecial.
  premioCuy(o, en3) {
    const w = en3 ? null : this.mundoK(o.cl);
    if (w && w.cuyId === o.id) w.cuyId = 0;
    for (const sid of (o.dano ? o.dano.keys() : [])) {
      const s = this.sesiones.get(sid);
      if (s && s.c && !s.cerrado) this.darSecreto(s, 'cuy');
    }
  },

  // ── CUY DORADO, 3D ── reutiliza el Duende Ladrón (huirLadron3d) sin su oro.
  tickCuy3d(W, ahora, porZona) {
    this.cuy3 = this.cuy3 || {};
    for (const z in porZona) {
      if (!ZONA_CUY(z) || (MAPAS[z] && MAPAS[z].pueblo)) continue;
      const e = this.cuy3[z] || (this.cuy3[z] = { tir: ahora + 60000, enfria: 0 });
      if (ahora < e.tir) continue;
      e.tir = ahora + 60000;
      if (ahora < e.enfria || Math.random() >= CUY.prob) continue;
      const s = azar(porZona[z]), p = s && this.puntoCerca3d(s, z);
      if (!p) continue;
      e.enfria = ahora + CUY.enfriaMs;
      const mp = MAPAS[z];
      const o = this.crearEspecial3d(CUY.k, p.x, p.z, { zona: z, nv: mp.nv[0], hpX: 1, atkX: 0, ex: { ladron: 1, cuy: 1, nom: CUY.nombre, ti: CUY.tinte, pagos: {} }, expira: ahora + CUY.vidaMs });
      o.dormido = true; o.dispara = false; o.atk = 0;
      this.avisoZona3d(z, { t: 'aviso', m: '✨ ¡Un Cuy Dorado corretea por ' + mp.nombre + '! Atrápalo antes de que se escape (60 s).', x: Math.round(p.x), z: Math.round(p.z) });
    }
  },
};
