// Avisa a Bing, Yandex, Seznam y Naver (IndexNow) de que las páginas del sitemap cambiaron.
// Google NO usa IndexNow: para Google está Search Console (ver SIGUIENTE.md).
// Uso, después de publicar: node tools/indexnow.mjs
// La clave es pública a propósito: es el archivo <clave>.txt de la raíz (así IndexNow comprueba que el sitio es nuestro).
import fs from 'node:fs';

const HOST = 'duendequest.com';
const clave = fs.readdirSync('.').map(f => /^([0-9a-f]{32})\.txt$/.exec(f)).find(Boolean)?.[1];
if (!clave) { console.error('Falta el archivo <clave>.txt en la raíz.'); process.exit(1); }
const urls = [...fs.readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);

const prueba = await fetch(`https://${HOST}/${clave}.txt`);
if (!prueba.ok || (await prueba.text()).trim() !== clave) { console.error('La clave todavía no está publicada en el sitio: primero haz push.'); process.exit(1); }

const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: clave, keyLocation: `https://${HOST}/${clave}.txt`, urlList: urls }),
});
console.log(`IndexNow: ${r.status} ${r.statusText} (${urls.length} páginas)`);
process.exit(r.status === 200 || r.status === 202 ? 0 : 1);
