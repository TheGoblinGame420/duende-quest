// Genera los iconos de PROMPTS-ICONOS.md con la IA de imágenes del dueño (Gemini o Venice).
// La clave se lee SOLO de la variable de entorno (GEMINI_API_KEY o VENICE_API_KEY) y nunca se imprime.
//
//   node tools/iconos/generar.mjs --lista                 qué iconos hay y cuáles ya están
//   node tools/iconos/generar.mjs --pegar                 escribe iconos-nuevos/PROMPTS-PARA-PEGAR.txt
//   node tools/iconos/generar.mjs --ia gemini [--solo hud3_] [--rehacer] [--max 10] [--modelo X]
//   node tools/iconos/generar.mjs --ia venice [--solo pw_] [--modelo X]
//   node tools/iconos/generar.mjs --ia venice --modelos   lista los modelos de imagen de Venice
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MD = path.join(RAIZ, 'PROMPTS-ICONOS.md');
const SALIDA = path.join(RAIZ, 'iconos-nuevos');

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf('--' + n); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };

// ---------- Lectura de PROMPTS-ICONOS.md ----------
export function leerPrompts(texto) {
  const lineas = texto.split(/\r?\n/);
  const bloques = [];      // bloques ``` en orden
  let enBloque = null;
  const fondos = {};       // clase -> fondo
  const iconos = [];
  let marco = '', seccion = '', ultimoBloque = '';
  for (const l of lineas) {
    if (l.startsWith('```')) {
      if (enBloque === null) enBloque = [];
      else { ultimoBloque = enBloque.join(' ').replace(/\s+/g, ' ').trim(); bloques.push(ultimoBloque); enBloque = null; }
      continue;
    }
    if (enBloque) { enBloque.push(l.trim()); continue; }
    let m;
    if ((m = l.match(/^## (.+)/))) { seccion = m[1]; marco = ''; continue; }
    if ((m = l.match(/^(?:Marco común|Marco|Mismo marco que el HUD)[^`]*`([^`]+)`/))) { marco = m[1]; continue; }
    if ((m = l.match(/^- \*\*([^:*]+):\*\* `([^`]+)`/))) { fondos[m[1].trim()] = m[2]; continue; }
    if ((m = l.match(/^### (.+)/))) { if (fondos[m[1].trim()]) marco = fondos[m[1].trim()]; continue; }
    if ((m = l.match(/^\|\s*([^|]+?)\s*\|\s*`([^`]+\.png)`\s*\|\s*(.+?)\s*\|\s*$/))) {
      iconos.push({ nombre: m[1], archivo: m[2], sujeto: m[3], marco, seccion, base: true });
      continue;
    }
    if ((m = l.match(/^Archivo: `([^`]+\.png)`/)) && ultimoBloque) {
      iconos.push({ nombre: 'Icono de la app', archivo: m[1], sujeto: ultimoBloque, marco: '', seccion, base: false });
    }
  }
  const [estilo, negativo] = bloques;
  for (const ic of iconos) {
    ic.prompt = ic.base ? [estilo, ic.marco ? ic.marco + '.' : '', 'Subject: ' + ic.sujeto].filter(Boolean).join(' ') : ic.sujeto;
    ic.negativo = negativo;
  }
  return iconos;
}

const iconos = leerPrompts(fs.readFileSync(MD, 'utf8'));
const hecho = (a) => ['.png', '.jpg', '.webp'].some((e) => fs.existsSync(path.join(SALIDA, a.replace(/\.png$/, e))));
let lista = iconos;
if (opt('solo')) lista = lista.filter((i) => i.archivo.includes(opt('solo')) || i.nombre.toLowerCase().includes(String(opt('solo')).toLowerCase()));

if (opt('lista') || (!opt('ia') && !opt('pegar'))) {
  let ya = 0;
  for (const i of lista) { const h = hecho(i.archivo); if (h) ya++; console.log((h ? '[hecho] ' : '[falta] ') + i.archivo.padEnd(24) + i.nombre); }
  console.log(`\n${lista.length} iconos, ${ya} hechos, ${lista.length - ya} por hacer.`);
  if (!opt('lista')) console.log('Usa --ia gemini o --ia venice para generarlos, o --pegar para copiarlos a mano.');
  process.exit(0);
}

fs.mkdirSync(SALIDA, { recursive: true });

if (opt('pegar')) {
  const txt = lista.map((i) => `=== ${i.archivo}  (${i.nombre})\n${i.prompt}\n\nNegativo: ${i.negativo}\n`).join('\n');
  fs.writeFileSync(path.join(SALIDA, 'PROMPTS-PARA-PEGAR.txt'), txt);
  console.log(`Escrito iconos-nuevos/PROMPTS-PARA-PEGAR.txt con ${lista.length} prompts.`);
  process.exit(0);
}

// ---------- Generación ----------
const ia = String(opt('ia')).toLowerCase();
const VAR = ia === 'gemini' ? 'GEMINI_API_KEY' : ia === 'venice' ? 'VENICE_API_KEY' : null;
if (!VAR) { console.error('--ia debe ser gemini o venice'); process.exit(1); }
const clave = process.env[VAR] || process.env[ia === 'gemini' ? 'GOOGLE_API_KEY' : 'VENICE_KEY'];
if (!clave) {
  console.error(`No encuentro la clave en la variable ${VAR}.\nGuárdala en PowerShell con:\n  [Environment]::SetEnvironmentVariable('${VAR}','PEGA_AQUI','User')\ny vuelve a abrir la app.`);
  process.exit(2);
}
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const error = async (r) => { let t = ''; try { t = await r.text(); } catch {} return `HTTP ${r.status}: ${t.slice(0, 300)}`; };

async function gemini(prompt) {
  const modelo = opt('modelo') || process.env.GEMINI_MODELO || 'gemini-2.5-flash-image';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': clave },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt + ' Avoid: ' + iconos[0].negativo }] }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } },
    }),
  });
  if (!r.ok) throw Object.assign(new Error(await error(r)), { status: r.status });
  const j = await r.json();
  const parte = (j.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData || p.inline_data);
  if (!parte) throw new Error('Gemini no devolvió imagen: ' + JSON.stringify(j).slice(0, 300));
  const d = parte.inlineData || parte.inline_data;
  return { datos: Buffer.from(d.data, 'base64'), tipo: d.mimeType || d.mime_type || 'image/png' };
}

let modeloVenice = null;
async function modelosVenice() {
  const r = await fetch('https://api.venice.ai/api/v1/models?type=image', { headers: { authorization: 'Bearer ' + clave } });
  if (!r.ok) throw new Error(await error(r));
  return (await r.json()).data || [];
}
async function venice(prompt, negativo) {
  if (!modeloVenice) {
    modeloVenice = opt('modelo') || process.env.VENICE_MODELO;
    if (!modeloVenice) {
      const ms = await modelosVenice();
      modeloVenice = (ms.find((m) => (m.model_spec?.traits || []).includes('default')) || ms[0])?.id;
      console.log('Modelo de Venice: ' + modeloVenice);
    }
  }
  const r = await fetch('https://api.venice.ai/api/v1/image/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + clave },
    body: JSON.stringify({ model: modeloVenice, prompt, negative_prompt: negativo, width: 1024, height: 1024, format: 'png', hide_watermark: true }),
  });
  if (!r.ok) throw Object.assign(new Error(await error(r)), { status: r.status });
  const j = await r.json();
  if (!j.images?.[0]) throw new Error('Venice no devolvió imagen: ' + JSON.stringify(j).slice(0, 300));
  return { datos: Buffer.from(j.images[0], 'base64'), tipo: 'image/png' };
}

if (ia === 'venice' && opt('modelos')) {
  for (const m of await modelosVenice()) console.log(m.id.padEnd(28) + (m.model_spec?.traits || []).join(', '));
  process.exit(0);
}

const pendientes = lista.filter((i) => opt('rehacer') || !hecho(i.archivo)).slice(0, Number(opt('max')) || Infinity);
console.log(`${pendientes.length} iconos por generar con ${ia}.`);
let bien = 0, mal = 0;
for (const ic of pendientes) {
  for (let intento = 1; intento <= 4; intento++) {
    try {
      const { datos, tipo } = ia === 'gemini' ? await gemini(ic.prompt) : await venice(ic.prompt, ic.negativo);
      const ext = tipo.includes('jpeg') ? '.jpg' : tipo.includes('webp') ? '.webp' : '.png';
      fs.writeFileSync(path.join(SALIDA, ic.archivo.replace(/\.png$/, ext)), datos);
      console.log(`[ok] ${ic.archivo}`);
      bien++;
      break;
    } catch (e) {
      const limite = e.status === 429 || e.status === 503;
      if (limite && intento < 4) { console.log(`  límite de la IA, espero ${20 * intento} s...`); await espera(20000 * intento); continue; }
      console.log(`[mal] ${ic.archivo}: ${e.message}`);
      mal++;
      if (e.status === 401 || e.status === 403 || e.status === 402) { console.log('La clave no sirve o no tiene saldo/permiso para imágenes. Paro.'); process.exit(3); }
      break;
    }
  }
  await espera(ia === 'gemini' ? 4000 : 1500);
}
console.log(`\nListo: ${bien} generados, ${mal} con error. Están en iconos-nuevos/.`);
