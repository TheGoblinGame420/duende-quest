// ═══════════════════════════════════════════════════════
// Ambiente de las fiestas del Perú en CLASSIC (2D), todo dibujado en el lienzo.
//
// Sin estado ni imágenes: se calcula con el tiempo, como la vida de fondo2d.js.
// Qué fiesta hay lo manda el servidor ({ t: 'fiesta' }); `A` es ambienteDe(ids)
// de calendario.js (A.amb: nieve, luces, arbol, banderas, incas, fuegos, papel,
// velas, sol, hojas · A.npc: traje de los vecinos).
// ═══════════════════════════════════════════════════════
const LUCES = ['#ff4d4d', '#ffd84a', '#4ade80', '#60a5fa', '#f472b6'];
const ARCO = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#29b6f6', '#1e3a8a', '#8e24aa'];
const azar = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

// Detrás de los personajes. p = { g, camX, VW, SUELO, ancho, t (ms), noche, ligero, pueblo }
export function fiestaFondo(A, p) {
  const a = A.amb, { g, camX, VW, SUELO, t } = p;
  if (a.sol) { g.globalAlpha = .12 + .03 * Math.sin(t / 900); g.fillStyle = '#ffb020'; g.fillRect(0, SUELO - 400, VW, 400); g.globalAlpha = 1; }
  if (a.fuegos && p.noche) fuegos(p);
  // Guirnaldas entre postes (aldea y zonas): banderas, incas, papel picado o luces.
  if (a.banderas || a.incas || a.luces || a.papel) {
    const paso = p.pueblo ? 200 : 420, alto = 118;
    const i0 = Math.max(0, Math.floor((camX - paso) / paso)), i1 = Math.min(Math.floor(p.ancho / paso) - 1, Math.ceil((camX + VW) / paso));
    for (let i = i0; i <= i1; i++) {
      const x0 = i * paso + 60 - camX, x1 = x0 + 200, y = SUELO - alto;
      g.fillStyle = '#4a3220'; g.fillRect(x0 - 2, y, 4, alto); g.fillRect(x1 - 2, y, 4, alto);
      g.fillStyle = '#f5c84c'; g.fillRect(x0 - 3, y - 4, 6, 4); g.fillRect(x1 - 3, y - 4, 6, 4);
      g.strokeStyle = '#2b2118'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y + 34, x1, y); g.stroke();
      const n = 9;
      for (let k = 1; k < n; k++) {
        const q = k / n, x = x0 + (x1 - x0) * q, yy = y + 68 * q * (1 - q), m = Math.sin(t / 420 + k + i) * 1.5;
        if ((a.banderas || a.incas || a.papel) && (k % 2 || !a.luces)) {
          if (a.banderas) { g.fillStyle = '#d91023'; g.fillRect(x - 6 + m, yy, 4, 12); g.fillRect(x + 2 + m, yy, 4, 12); g.fillStyle = '#fff'; g.fillRect(x - 2 + m, yy, 4, 12); }
          else if (a.incas) ARCO.forEach((c, j) => { g.fillStyle = c; g.fillRect(x - 6 + m, yy + j * 1.8, 12, 1.8); });
          else { g.fillStyle = LUCES[(k + i) % 5]; g.beginPath(); g.moveTo(x - 6, yy); g.lineTo(x + 6, yy); g.lineTo(x + m, yy + 13); g.fill(); }
        } else if (a.luces) {
          const c = LUCES[(k + i) % 5], on = Math.sin(t / 320 + k * 2.1 + i) > -.35;
          g.globalAlpha = on ? .3 : .08; g.fillStyle = c; g.beginPath(); g.arc(x, yy + 4, 8, 0, 7); g.fill();
          g.globalAlpha = on ? 1 : .45; g.beginPath(); g.arc(x, yy + 4, 3, 0, 7); g.fill(); g.globalAlpha = 1;
        }
      }
    }
  }
  if (a.arbol) for (let x = p.pueblo ? 330 : 700; x < p.ancho; x += p.pueblo ? 900 : 1500) arbol(p, x - camX);
  if (a.velas) for (let x = 110; x < p.ancho; x += 150) {
    const s = x - camX; if (s < -20 || s > VW + 20) continue;
    const f = Math.sin(t / 90 + x) * 1.2;
    g.globalAlpha = .22; g.fillStyle = '#ffb84a'; g.beginPath(); g.arc(s, SUELO - 16, 15 + f, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#f5efe0'; g.fillRect(s - 2, SUELO - 11, 4, 11); g.fillStyle = '#ffc24a'; g.fillRect(s - 1, SUELO - 17 + f * .5, 2, 5);
  }
  if (a.nieve) {   // montoncitos en el suelo
    g.fillStyle = '#f1f5f9';
    for (let i = Math.floor((camX - 90) / 90); i * 90 < camX + VW + 90; i++) { const s = i * 90 + azar(i) * 50 - camX, w = 22 + azar(i + 9) * 34; g.beginPath(); g.ellipse(s, SUELO + 1, w, 4 + azar(i + 3) * 4, 0, Math.PI, 0); g.fill(); }
  }
}
function arbol(p, x) {
  const { g, SUELO, VW, t } = p;
  if (x < -80 || x > VW + 80) return;
  g.fillStyle = '#5a3a1e'; g.fillRect(x - 5, SUELO - 16, 10, 16);
  for (let k = 0; k < 4; k++) {
    const w = 46 - k * 9, y = SUELO - 14 - k * 25;
    g.fillStyle = k % 2 ? '#1f7a43' : '#17643a'; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x, y - 42); g.fill();
    g.fillStyle = '#eef4f8'; g.beginPath(); g.moveTo(x - w * .22, y - 33); g.lineTo(x + w * .22, y - 33); g.lineTo(x, y - 42); g.fill();
    for (let j = -2; j <= 2; j++) { g.globalAlpha = Math.sin(t / 300 + j * 2 + k) > -.3 ? 1 : .35; g.fillStyle = LUCES[(j + 2 + k) % 5]; g.beginPath(); g.arc(x + j * w * .36, y - 5, 3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  const y = SUELO - 135; g.fillStyle = '#ffe066'; g.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 10, an = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); }
  g.fill();
}
function fuegos(p) {
  const { g, VW, SUELO, t } = p, n = p.ligero ? 1 : 3;
  for (let k = 0; k < n; k++) {
    const per = 2600 + k * 700, q = (t + k * 900) % per / per, id = Math.floor((t + k * 900) / per) * 7 + k;
    const x = VW * (.12 + .76 * azar(id)), y = SUELO - 330 + azar(id + 1) * 120, c = LUCES[Math.floor(azar(id + 2) * 5)];
    if (q < .3) { g.fillStyle = '#ffe9b0'; g.fillRect(x, SUELO - 120 - (SUELO - 120 - y) * (q / .3), 2, 8); continue; }
    const e = (q - .3) / .7, r = 62 * (1 - Math.pow(1 - e, 3)), rayos = p.ligero ? 12 : 22;
    g.globalAlpha = Math.max(0, 1 - e) * .95; g.fillStyle = c;
    for (let i = 0; i < rayos; i++) { const an = i / rayos * Math.PI * 2, cx = Math.cos(an), sy = Math.sin(an); g.fillRect(x + cx * r, y + sy * r + e * e * 26, 3, 3); g.fillRect(x + cx * r * .6, y + sy * r * .6 + e * e * 20, 2, 2); }
    g.globalAlpha = 1;
  }
}
// Delante: nieve, confeti u hojas.
export function fiestaFrente(A, p) {
  const a = A.amb, { g, VW, SUELO, t, camX } = p;
  if (!a.nieve && !a.papel && !a.hojas) return;
  const n = p.ligero ? 22 : 60, H = 520, W = VW + 40;
  for (let i = 0; i < n; i++) {
    const v = .05 + azar(i) * .05, x = ((i * 97 + Math.sin(t / 1200 + i) * 22 - camX * .3) % W + W) % W - 20, y = (i * 53 + t * v) % H + SUELO - 460;
    if (a.nieve) { const s = 1.5 + azar(i + 5) * 2.2; g.globalAlpha = .85; g.fillStyle = '#f8fafc'; g.fillRect(x, y, s, s); }
    else { g.globalAlpha = .9; g.fillStyle = a.papel ? LUCES[i % 5] : '#7fae5a'; g.fillRect(x, y, Math.abs(Math.sin(t / 260 + i)) * 5 + 1, 4); }
  }
  g.globalAlpha = 1;
}

// Gorro o tocado del vecino. (x, y) = coronilla; f = hacia dónde mira.
export function gorroNpc(g, tipo, x, y, f, t) {
  if (!tipo) return;
  g.save(); g.translate(x, y); g.scale(f, 1);
  const B = (c, ...r) => { g.fillStyle = c; g.fillRect(...r); };
  const T = (c, pts) => { g.fillStyle = c; g.beginPath(); for (const q of pts) g.lineTo(q[0], q[1]); g.fill(); };
  const O = (c, a, b, r) => { g.fillStyle = c; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); };
  if (tipo === 'papanoel') { T('#d32f2f', [[-12, 0], [12, 0], [2, -15], [-13, -11]]); B('#fff', -14, -2, 28, 6); O('#fff', -14, -9 + Math.sin(t / 300), 4); }
  else if (tipo === 'andino') { T('#c62828', [[-12, 0], [12, 0], [0, -17]]); B('#fdd835', -11, -3, 22, 2); B('#1e88e5', -8, -7, 16, 2); B('#c62828', -14, 0, 5, 11); B('#c62828', 9, 0, 5, 11); O('#fff', 0, -18, 3.5); }
  else if (tipo === 'inca') { B('#f5c84c', -13, -4, 26, 6); B('#d32f2f', -13, -1, 26, 2); for (const [k, c] of [[-6, '#e53935'], [0, '#fdd835'], [6, '#43a047']]) T(c, [[k - 3, -4], [k + 3, -4], [k * 1.3, -20]]); }
  else if (tipo === 'bruja') { B('#241b3a', -17, -2, 34, 4); T('#33264f', [[-11, -2], [11, -2], [-4, -25]]); B('#ff9a3c', -10, -6, 20, 3); }
  else if (tipo === 'criollo') { B('#f1e4c3', -17, -2, 34, 4); B('#f7eed8', -9, -11, 18, 9); B('#1b1b1b', -9, -5, 18, 3); }
  else if (tipo === 'carnaval') { T('#ec407a', [[-12, 0], [0, 0], [-15, -17]]); T('#42a5f5', [[0, 0], [12, 0], [15, -17]]); T('#fdd835', [[-7, 0], [7, 0], [0, -19]]); O('#fff', -15, -18, 2.6); O('#fff', 15, -18, 2.6); O('#fff', 0, -20, 2.6); }
  else if (tipo === 'morado') T('#6b21a8', [[-13, 9], [-11, -6], [0, -13], [11, -6], [13, 9], [9, 9], [7, -1], [-7, -1], [-9, 9]]);
  g.restore();
}
