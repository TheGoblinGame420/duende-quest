// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — ataques especiales y furia de los monstruos de CLASSIC (v491)
//
// Dueño (16-dic-2026): «ponle también la furia y los ataques especiales al 2D».
// Mismo reparto que el 3D (ARQUETIPOS de mmo/js/combate3d.js), pasado a un mundo de lado:
//   emb   Embestida: avisa (línea roja delante) y corre ~280 px; arrolla a quien siga en su camino.
//         Se esquiva saltando por encima o apartándose.
//   barr  Tajo en abanico: avisa (media luna roja delante) y barre ~140 px; ponte a su espalda,
//         aléjate o salta alto.
//   cura  Cántico de Savia: avisa (anillo verde) y cura a los suyos cercanos; aturdir, silenciar
//         o interrumpir lo corta.
// Solo comunes del mundo abierto de Nv 8+ (ni jefes, ni mazmorras, ni especiales).
// Furia: un común de Nv 8+ con menos del 30 % de vida pega un 25 % más seguido (mensaje mfur).
// Mensajes al cliente: { t:'esp2', id, k, ms, f, px } al avisar y { t:'esp2f', id, k, no } al acabar.
// ═══════════════════════════════════════════════════════
import { MONSTRUOS, FIS } from '../../mmo/js/data.js';
import { ARQUETIPOS, ARQ_NIVEL_MIN, FURIA_MON } from '../../mmo/js/combate3d.js';

export const ESP2D = {
  emb:  { ms: 900,  px: 280, dura: 420, dano: 1.6, cada: [12000, 16000], min: 60, max: 300 },
  barr: { ms: 950,  px: 140, dano: 1.6, cada: [11000, 15000], max: 120 },
  cura: { ms: 2200, px: 320, cura: 0.12, bajo: 0.7, cada: [15000, 20000] },
};
const TIPO = { embestidor: 'emb', barredor: 'barr', curandero: 'cura' };
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const Especiales2D = {
  // Qué especial tiene este monstruo en el 2D (o null).
  arq2d(o) {
    if (o.jefe || o.mazmorra || o.grupo || o.ex || o.finEn || String(o.cl).includes('#')) return null;
    const def = MONSTRUOS[o.k];
    if (!def || def.mundial || (o.nv || def.nivel || 0) < ARQ_NIVEL_MIN) return null;
    return TIPO[ARQUETIPOS[o.k]] || null;
  },
  furia2d(o) {
    const def = MONSTRUOS[o.k] || {};
    return !o.jefe && !def.mundial && !(o.ex && o.ex.cuy) && (o.nv || def.nivel || 0) >= FURIA_MON.nivel && o.hp < o.max * FURIA_MON.bajo;
  },
  // Antes del golpe normal. true: este tick lo lleva el especial (ni persigue ni pega normal).
  especial2d(o, obj, jugadores, ahora, mapa) {
    const k = this.arq2d(o);
    if (!k) return false;
    const E = ESP2D[k];
    const e = o.e2;
    if (e) {
      // Control: aturdir, convertir en llamita o (al curandero) silenciar corta el especial.
      if (this.auraMon(o, 'aturdido') || this.auraMon(o, 'oveja') || (k === 'cura' && this.auraMon(o, 'silencio'))) {
        o.e2 = null; o.e2En = ahora + 6000;
        this.aClave(o.cl, { t: 'esp2f', id: o.id, k, no: 1 });
        return false;
      }
      if (ahora < e.en) { o.f = e.f; return true; }   // quieto, avisando
      if (k === 'emb') {
        if (!e.ini) { e.ini = ahora; e.x0 = o.x; e.pegados = new Set(); }
        const q = Math.min(1, (ahora - e.ini) / E.dura);
        o.x = clamp(e.x0 + e.f * E.px * q, 30, mapa.ancho - 30);
        for (const s of jugadores) {
          if (s.muerto || e.pegados.has(s.id)) continue;
          const toca = Math.abs(s.x - o.x) < (o.w / 2 + FIS.jugW / 2) && s.y > o.y - o.h && s.y - FIS.jugH < o.y;
          if (toca) { e.pegados.add(s.id); this.herir(s, o.atk * E.dano, { id: o.id }); }
        }
        if (q < 1) return true;
      } else if (k === 'barr') {
        for (const s of jugadores) {
          if (s.muerto) continue;
          const dx = (s.x - o.x) * e.f;   // > 0: delante
          if (dx > -12 && dx <= E.px + FIS.jugW / 2 && s.y > o.y - o.h - 20 && s.y - FIS.jugH < o.y) this.herir(s, o.atk * E.dano, { id: o.id });
        }
      } else if (k === 'cura') {
        const w = this.mundoK(o.cl);
        for (const x of w.mons.values()) {
          if (x.muere || x.hp >= x.max || Math.abs(x.x - o.x) > E.px) continue;
          x.hp = Math.min(x.max, x.hp + Math.round(x.max * E.cura));
          this.mecAviso(o, 'cura', { a: x.id });
        }
      }
      o.e2 = null;
      o.e2En = ahora + rnd(E.cada[0], E.cada[1]);
      o.ataqueEn = Math.max(o.ataqueEn || 0, ahora + 600);
      this.aClave(o.cl, { t: 'esp2f', id: o.id, k });
      return true;
    }
    if (!obj || obj.muerto) return false;
    if (!o.e2En) { o.e2En = ahora + rnd(3000, 7000); return false; }
    if (ahora < o.e2En) return false;
    const dx = obj.x - o.x, ad = Math.abs(dx), mismaAltura = Math.abs(obj.y - o.y) < 90;
    let ok = false;
    if (k === 'emb') ok = mismaAltura && ad >= E.min && ad <= E.max;
    else if (k === 'barr') ok = mismaAltura && ad <= E.max;
    else ok = [...this.mundoK(o.cl).mons.values()].some(x => !x.muere && x.hp < x.max * E.bajo && Math.abs(x.x - o.x) <= E.px);
    if (!ok) return false;
    const f = dx >= 0 ? 1 : -1;
    o.e2 = { k, en: ahora + E.ms, f };
    o.f = f;
    this.aClave(o.cl, { t: 'esp2', id: o.id, k, ms: E.ms, f, px: k === 'cura' ? E.px : E.px });
    return true;
  },
};
