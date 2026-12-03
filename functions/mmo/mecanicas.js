// ═══════════════════════════════════════════════════════
// DUENDE QUEST ONLINE — enemigos con mecanica propia (MONSTRUOS[k].mec)
//
// Se mezcla en MmoWorld. Sirve igual para el 2D (pensar) y el 3D (ia3d): los
// alcances van en pixeles y en el 3D se dividen entre 17, como las habilidades.
//   escudo    levanta el escudo (−70% de daño 3 s)     · W-101 pega mas ahi
//   cura      cura a los suyos (en el 3D lo hace su arquetipo «curandero»)
//   bomba     al morir explota 1 s despues: hay que alejarse
//   furia     bajo el 35% de vida pega y corre mas
//   invoca    al 60% levanta dos esqueletos que duran 40 s
//   espinas   devuelve parte del golpe cuerpo a cuerpo (nunca mata)
//   parpadeo  aparece a tu espalda cada pocos segundos
// Los clientes solo reciben { t:'mec', k, id, ... } para pintarlo.
// ═══════════════════════════════════════════════════════
import { MONSTRUOS, MAPAS, statsMonstruo, SUELO } from '../../mmo/js/data.js';
import { zonaEn } from '../../mmo/js/mundo3d.js';
import { enAbismo } from '../../mmo/js/abismo3d.js';

const es3 = o => o.z !== undefined;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BOMBA_MS = 1000, BOMBA_PX = 95, BOMBA_PCT = 0.18, ESBIRRO_MS = 40000;

export const Mecanicas = {
  mecAviso(o, k, extra) { this.aMon(o, { t: 'mec', k, id: o.id, ...(extra || {}) }); },
  mecDist(o, x) { return es3(o) ? Math.hypot((x.p || x).x - o.x, (x.p || x).z - o.z) * 17 : Math.abs(x.x - o.x); },

  // En cada tick de un monstruo vivo. true: el monstruo ya no esta (esbirro caducado).
  mecMon(o, ahora) {
    if (o.finEn && ahora >= o.finEn) {
      const w = es3(o) ? this.iniciar3d() : this.mundoK(o.cl);
      w.mons.delete(o.id);
      if (es3(o)) this.aCerca3d(o, { t: 'md3', id: o.id }); else this.aClave(o.cl, { t: 'md', id: o.id, pr: [], fuera: 1 });
      return true;
    }
    const mec = (MONSTRUOS[o.k] || {}).mec;
    if (!mec || o.muere) return false;
    // Curado del todo y sin nadie: vuelve a su estado normal.
    if (!o.obj && o.hp >= o.max) {
      if (o.mecF) { o.atk = o.mecF.atk; o.vel = o.mecF.vel; o.mecF = null; }
      o.mecInv = 0; o.mecEn = 0;
      return false;
    }
    if (!o.obj || o.vuelve || this.auraMon(o, 'aturdido') || this.auraMon(o, 'oveja')) return false;
    const s = this.sesiones.get(o.obj);
    if (!s || !s.c || s.muerto) return false;
    if (!o.mecEn) o.mecEn = ahora + 3000;
    if (mec === 'furia') {
      if (!o.mecF && o.hp < o.max * 0.35) {
        o.mecF = { atk: o.atk, vel: o.vel };
        o.atk = Math.round(o.atk * 1.5); o.vel = o.vel * 1.3;
        this.mecAviso(o, 'furia');
      }
    } else if (mec === 'invoca') {
      if (!o.mecInv && o.hp < o.max * 0.6 && !this.auraMon(o, 'silencio')) { o.mecInv = 1; this.mecInvocar(o, ahora); }
    } else if (ahora >= o.mecEn) {
      if (mec === 'escudo') {
        o.mecEn = ahora + 9000;
        this.ponerAuraMon(o, 'caparazon', 3000, { reduce: 0.7 });
        this.mecAviso(o, 'escudo', { ms: 3000 });
      } else if (mec === 'cura' && !es3(o) && !this.auraMon(o, 'silencio')) {
        o.mecEn = ahora + 7000;
        let al = null;
        for (const x of this.mundoK(o.cl).mons.values()) if (x !== o && !x.muere && !x.jefe && x.hp < x.max * 0.85 && Math.abs(x.x - o.x) < 260 && (!al || x.hp / x.max < al.hp / al.max)) al = x;
        if (!al && o.hp < o.max * 0.5) al = o;
        if (al) { al.hp = Math.min(al.max, al.hp + Math.round(al.max * 0.1)); this.mecAviso(o, 'cura', { a: al.id }); }
      } else if (mec === 'parpadeo' && !this.auraMon(o, 'raiz')) {
        o.mecEn = ahora + 7000;
        const x0 = o.x, z0 = o.z;
        if (es3(o)) {
          const nx = s.p.x - Math.sin(s.ry || 0) * 1.8, nz = s.p.z - Math.cos(s.ry || 0) * 1.8;
          if (o.i3 || s.i3 || enAbismo(o.x) || enAbismo(nx) || zonaEn(nx, nz) === 'pueblo' || Math.hypot(nx - o.hx, nz - o.hz) > 44) return false;
          o.x = nx; o.z = nz; o.ry = Math.atan2(s.p.x - nx, s.p.z - nz);
        } else {
          if (o.cl.includes('#')) return false;
          o.x = clamp(s.x - (s.f || 1) * 46, 30, MAPAS[o.mapa].ancho - 30); o.f = s.x > o.x ? 1 : -1;
          o.ataqueEn = Math.max(o.ataqueEn || 0, ahora + 500);
        }
        o.atkEn = Math.max(o.atkEn || 0, ahora + 700);
        this.mecAviso(o, 'parpadeo', { x: Math.round(x0 * 10) / 10, z: z0 === undefined ? undefined : Math.round(z0 * 10) / 10 });
      }
    }
    return false;
  },

  mecInvocar(o, ahora) {
    const k = 'esqueleto_capa', nv = Math.max(1, (o.nv || MONSTRUOS[o.k].nivel) - 3);
    for (const lado of [-1, 1]) {
      if (es3(o)) {
        const W = this.iniciar3d(), st = statsMonstruo(k, nv), x = o.x + lado * 2.5, z = o.z + 1;
        const e = { id: W.sig++, k, nv, campo: -1, mapa: o.mapa, jefe: false, dispara: false, x, z, hx: o.hx, hz: o.hz, ry: o.ry,
          hp: Math.round(st.hp * 0.8), max: Math.round(st.hp * 0.8), atk: Math.round(st.atk * 0.6), vel: st.vel, y: 0, h: 0, i3: o.i3, premioX: 0.15,
          dano: new Map(), amen: new Map([[o.obj, 1]]), au: {}, cl: o.cl, obj: o.obj, atkEn: ahora + 1200, golpeT: 0, st: 0, paseo: 0, destino: null, finEn: ahora + ESBIRRO_MS, esbirro: 1 };
        W.mons.set(e.id, e);
      } else {
        const e = this.crearMonstruo(o.cl, k, clamp(o.x + lado * 60, 40, MAPAS[o.mapa].ancho - 40), { nv, hpX: 0.4, atkX: 0.6, xpX: 0.15 });
        e.finEn = ahora + ESBIRRO_MS; e.esbirro = 1; e.amen.set(o.obj, 1);
      }
    }
    this.mecAviso(o, 'invoca');
  },

  // Espinas: tras recibir un golpe de cerca. Directo a la vida (no da los instantes de invulnerabilidad de un golpe normal).
  mecEspinas(s, o, real) {
    if ((MONSTRUOS[o.k] || {}).mec !== 'espinas' || !(real > 0) || s.muerto || this.mecDist(o, s) > 110) return;
    const n = Math.min(Math.ceil(real * 0.12), Math.ceil(s.st.maxHp * 0.03), Math.floor(s.hp) - 1);
    if (n <= 0 || (s.dios && s.diosModo && s.diosModo.inv)) return;
    s.hp -= n;
    this.aDe(s, { t: 'ph', p: s.id, d: n, from: o.id });
  },

  // Al morir: la bomba deja su mecha encendida.
  mecMuere(o) {
    if ((MONSTRUOS[o.k] || {}).mec !== 'bomba') return;
    (this.bombas = this.bombas || []).push({ en: Date.now() + BOMBA_MS, cl: o.cl, x: o.x, y: o.y, z: o.z, i3: o.i3, id: o.id, d3: es3(o) });
    this.mecAviso(o, 'bomba', { ms: BOMBA_MS, x: Math.round(o.x * 10) / 10, z: es3(o) ? Math.round(o.z * 10) / 10 : undefined, r: es3(o) ? 5.5 : BOMBA_PX });
  },
  mecTick(ahora) {
    if (!this.bombas || !this.bombas.length) return;
    const ya = this.bombas.filter(b => ahora >= b.en);
    if (!ya.length) return;
    this.bombas = this.bombas.filter(b => ahora < b.en);
    for (const b of ya) for (const s of [...this.sesiones.values()]) {
      if (!s.c || s.muerto || s.cerrado || s.k !== b.cl) continue;
      if (b.d3 ? (s.i3 || 0) !== (b.i3 || 0) || s.h > 4 || zonaEn(s.p.x, s.p.z) === 'pueblo' || Math.hypot(s.p.x - b.x, s.p.z - b.z) > 5.5
        : Math.abs(s.x - b.x) > BOMBA_PX || s.y < SUELO - 130) continue;
      this.herir(s, 1, { zona: true, pct: BOMBA_PCT });
    }
  },
};
