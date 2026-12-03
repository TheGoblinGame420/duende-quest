// ═══════════════════════════════════════════════════════
// Decoración de las fiestas del Perú en ORIGINS (3D).
//
// Qué fiesta hay lo manda el servidor ({ t: 'fiesta' }); aquí solo se construye
// el grupo de la plaza según A = ambienteDe(ids) (mmo/js/calendario.js). Todo es
// estático: mundo.js lo aplana en instancias (aplanarInstancias) y lo libera al
// cambiar de fiesta. Los trajes de los vecinos salen de lookFiesta.
// ═══════════════════════════════════════════════════════
import * as THREE from 'three';

const LUCES = ['#ff4d4d', '#ffd84a', '#4ade80', '#60a5fa', '#f472b6'];
const ARCO = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#29b6f6', '#1e3a8a', '#8e24aa'];
const RADIO = 13, POSTES = 10, ALTO = 4.6;

// suelo(x, z) -> altura. baja: menos piezas (celulares flojos).
export function crearFiesta3(A, suelo, baja) {
  const a = A.amb, G = new THREE.Group();
  const lam = c => new THREE.MeshLambertMaterial({ color: c }), bas = c => new THREE.MeshBasicMaterial({ color: c });
  const pon = (geo, mat, x, y, z, s, r) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (s) m.scale.set(...s); if (r) m.rotation.set(...r); G.add(m); return m; };
  if (a.banderas || a.incas || a.luces || a.papel) {
    const gPalo = new THREE.CylinderGeometry(0.08, 0.1, ALTO, 6), mPalo = lam('#5b3d24'), gBola = new THREE.SphereGeometry(0.16, 8, 6), mOro = lam('#f5c84c');
    const gLuz = new THREE.SphereGeometry(0.13, 6, 5), mLuz = LUCES.map(bas), gTira = new THREE.PlaneGeometry(1, 1);
    const ds = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.25 });
    const mRojo = ds('#d91023'), mBlanco = ds('#ffffff'), mArco = ARCO.map(ds), mPapel = LUCES.map(ds);
    const gCuerda = new THREE.CylinderGeometry(0.02, 0.02, 1, 4), mCuerda = lam('#2b2118');
    const P = [];
    for (let i = 0; i < POSTES; i++) { const t = (i + 0.5) / POSTES * Math.PI * 2, x = Math.cos(t) * RADIO, z = Math.sin(t) * RADIO, y = suelo(x, z); P.push([x, y, z]); pon(gPalo, mPalo, x, y + ALTO / 2, z); pon(gBola, mOro, x, y + ALTO + 0.1, z); }
    const n = baja ? 6 : 10;
    for (let i = 0; i < POSTES; i++) {
      const p = P[i], q = P[(i + 1) % POSTES], ry = Math.atan2(q[0] - p[0], q[2] - p[2]) + Math.PI / 2;
      const en = k => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k + ALTO - 3.2 * k * (1 - k), p[2] + (q[2] - p[2]) * k];
      for (let k = 0; k < n; k++) {
        const u = en(k / n), v = en((k + 1) / n), m = en((k + 0.5) / n);
        const d = new THREE.Vector3(v[0] - u[0], v[1] - u[1], v[2] - u[2]), L = d.length();
        const c = pon(gCuerda, mCuerda, m[0], m[1], m[2], [1, L, 1]); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        if (a.luces && (k % 2 || !(a.banderas || a.incas || a.papel))) { pon(gLuz, mLuz[(k + i) % 5], m[0], m[1] - 0.16, m[2]); continue; }
        const tira = (mat, dx, dy, w, h) => pon(gTira, mat, m[0] + Math.cos(ry) * dx, m[1] - 0.06 - dy, m[2] - Math.sin(ry) * dx, [w, h, 1], [0, ry, 0]);
        if (a.banderas) { tira(mRojo, -0.22, 0.24, 0.22, 0.46); tira(mBlanco, 0, 0.24, 0.22, 0.46); tira(mRojo, 0.22, 0.24, 0.22, 0.46); }
        else if (a.incas) mArco.forEach((mt, j) => tira(mt, 0, 0.05 + j * 0.075, 0.6, 0.075));
        else if (a.papel) tira(mPapel[(k + i) % 5], 0, 0.22, 0.46, 0.42);
      }
    }
  }
  if (a.arbol) {
    const x = -24, z = 1, y = suelo(x, z), gC = new THREE.ConeGeometry(1, 1, 9), v1 = lam('#17643a'), v2 = lam('#1f7a43'), gB = new THREE.SphereGeometry(0.17, 6, 5), mB = LUCES.map(bas);
    pon(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 7), lam('#5a3a1e'), x, y + 0.6, z);
    for (let k = 0; k < 4; k++) {
      const r = 2.7 - k * 0.55, b = y + 1 + k * 1.35; pon(gC, k % 2 ? v2 : v1, x, b + 1.1, z, [r, 2.2, r]);
      const m = baja ? 5 : 8; for (let j = 0; j < m; j++) { const t = j / m * Math.PI * 2 + k * 0.5; pon(gB, mB[(j + k) % 5], x + Math.cos(t) * r * 0.86, b + 0.22, z + Math.sin(t) * r * 0.86); }
    }
    const e = pon(new THREE.OctahedronGeometry(0.5, 0), bas('#ffe066'), x, y + 7.6, z, [1, 1.4, 1]); e.rotation.y = 0.4;
    const gR = new THREE.BoxGeometry(1, 1, 1);
    [['#d32f2f', 1.7, 0.6, 0.7], ['#1e88e5', -1.5, 1.3, 0.55], ['#fdd835', 0.4, 2, 0.5], ['#8e24aa', -0.6, -1.9, 0.6]].forEach(([c, dx, dz, s]) => { const xx = x + dx, zz = z + dz; pon(gR, lam(c), xx, suelo(xx, zz) + s / 2, zz, [s, s, s], [0, dx, 0]); pon(gR, lam('#fff'), xx, suelo(xx, zz) + s / 2, zz, [s * 1.03, s * 1.03, s * 0.2], [0, dx, 0]); });
  }
  if (a.velas) {
    const gV = new THREE.CylinderGeometry(0.07, 0.07, 0.4, 6), mV = lam('#f5efe0'), gF = new THREE.ConeGeometry(0.07, 0.17, 5), mF = bas('#ffc24a');
    for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2, x = Math.cos(t) * 11.2, z = Math.sin(t) * 11.2, y = suelo(x, z); pon(gV, mV, x, y + 0.2, z); pon(gF, mF, x, y + 0.48, z); }
  }
  if (a.sol) {   // disco del Inti en alto
    const y = suelo(0, 0) + 12, m = bas('#ffc233'), gR = new THREE.ConeGeometry(0.35, 1.2, 4);
    pon(new THREE.CylinderGeometry(1.5, 1.5, 0.25, 20), m, 0, y, 0, null, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2; pon(gR, m, Math.cos(t) * 2.2, y + Math.sin(t) * 2.2, 0, null, [0, 0, t - Math.PI / 2]); }
  }
  return G;
}

// Copos que caen alrededor de la cámara (nieve del clima y nevada de Navidad).
export function crearNevada(n) {
  const p = new Float32Array(n * 3), g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 44; p[i * 3 + 1] = Math.random() * 22; p[i * 3 + 2] = (Math.random() - 0.5) * 44; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.17, transparent: true, opacity: 0.92, depthWrite: false }));
  m.frustumCulled = false; m.visible = false;
  return { m, mover(dt, t, cam) {
    for (let i = 0; i < n; i++) { const k = i * 3; p[k] += Math.sin(t / 1100 + i) * 0.5 * dt; p[k + 1] -= (1.6 + (i % 5) * 0.25) * dt; if (p[k + 1] < 0) p[k + 1] += 22; }
    g.attributes.position.needsUpdate = true; m.position.set(cam.x, cam.y - 11, cam.z);
  } };
}

// Traje del vecino durante la fiesta (modelos.js crearNpc: color de ropa y accesorio).
const TRAJE = {
  papanoel: { color: '#c62828', acc: 'noel' }, andino: { color: '#b3261e', acc: 'chullo' }, inca: { color: '#d99a1c', acc: 'penacho' },
  bruja: { color: '#4c2a78', acc: 'sombrero', accC: '#2b2140' }, criollo: { color: '#f1ead8', acc: 'paja', accC: '#f1e4c3' },
  carnaval: { color: '#ec407a', acc: 'arlequin' }, morado: { color: '#6b21a8', acc: 'capucha', accC: '#5b1a94' },
};
export const lookFiesta = (npc, look) => TRAJE[npc] || look;
