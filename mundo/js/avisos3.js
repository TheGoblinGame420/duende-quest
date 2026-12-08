// ═══════════════════════════════════════════════════════
// Avisos de ataque en el suelo (ORIGINS): un solo shader por aviso en vez de
// 3-4 mallas planas. Formas: circulo ('c'), cono ('k') y linea ('l').
//
//   crearAviso(THREE, { forma, r, an, w, color })  → Mesh con mesh.userData.u (uniforms)
//   u.uProg.value = 0..1 (lo que falta para el golpe)   u.uT.value = segundos
//
// Lectura en una mirada (y sin depender solo del color):
//   · filo claro y nitido en el borde (luminancia, no solo rojo);
//   · relleno que avanza desde el origen hasta el golpe, con un frente brillante;
//   · ondas que corren hacia donde va a caer el golpe;
//   · pulso que se acelera al final.
// Geometrias unitarias compartidas: el cono es el disco recortado en el shader
// (cualquier apertura sin crear geometria nueva).
// ═══════════════════════════════════════════════════════
let GEO_DISCO = null, GEO_LINEA = null;

const VERT = 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAG = `uniform float uProg; uniform float uT; uniform float uForma; uniform float uAn; uniform float uOp; uniform vec2 uTam; uniform vec3 uCol;
varying vec2 vP;
void main() {
  float borde; float avance;
  if (uForma < 0.5) {
    float d = length(vP); if (d > 1.0) discard;
    borde = (1.0 - d) * uTam.x; avance = d;
  } else if (uForma < 1.5) {
    float d = length(vP); float a = abs(atan(vP.x, vP.y)); if (d > 1.0 || a > uAn) discard;
    borde = min((1.0 - d) * uTam.x, (uAn - a) * d * uTam.x); avance = d;
  } else {
    borde = min((0.5 - abs(vP.x)) * uTam.x, min(vP.y, 1.0 - vP.y) * uTam.y); avance = vP.y;
  }
  float filo = smoothstep(0.26, 0.0, borde);
  float nucleo = smoothstep(0.08, 0.0, borde);
  float lleno = step(avance, uProg);
  float frente = smoothstep(0.07, 0.0, abs(avance - uProg)) * step(0.001, uProg) * step(uProg, 0.999);
  float ond = 0.5 + 0.5 * sin(avance * uTam.y * 1.7 - uT * 7.0);
  ond = smoothstep(0.55, 1.0, ond) * 0.16 * (1.0 - lleno);
  float pulso = 0.82 + 0.18 * sin(uT * (7.0 + uProg * uProg * 22.0));
  float a = (0.11 + ond + lleno * (0.22 + 0.26 * uProg) + frente * 0.6) * pulso + filo * 0.8;
  vec3 col = mix(uCol, vec3(1.0, 0.82, 0.45), frente * 0.75);
  col = mix(col, vec3(1.0), nucleo * 0.85);
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0) * uOp);
  #include <colorspace_fragment>
}`;

export const FORMA = { c: 0, k: 1, l: 2 };

export function crearAviso(THREE, o) {
  if (!GEO_DISCO) GEO_DISCO = new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2);
  if (!GEO_LINEA) GEO_LINEA = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const forma = o.forma || 'c', r = Math.max(0.3, o.r || 1), w = Math.max(0.3, o.w || 1);
  const u = {
    uProg: { value: 0 }, uT: { value: 0 }, uOp: { value: 1 },
    uForma: { value: FORMA[forma] ?? 0 }, uAn: { value: o.an || 0.8 },
    uTam: { value: new THREE.Vector2(forma === 'l' ? w : r, r) },
    uCol: { value: new THREE.Color(o.color ?? 0xff2a2a) },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const m = new THREE.Mesh(forma === 'l' ? GEO_LINEA : GEO_DISCO, mat);
  if (forma === 'l') m.scale.set(w, 1, r); else m.scale.set(r, 1, r);
  m.renderOrder = 2; m.frustumCulled = false;
  m.userData.u = u;
  return m;
}

// Libera solo el material (las geometrias son compartidas).
export function soltarAviso(m) { if (m && m.material) m.material.dispose(); }
