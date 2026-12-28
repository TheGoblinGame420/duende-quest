// Foto de todas las poses: node tools/poses/foto.mjs <salida.png> [artes] [anims]
import { abrirNavegador } from '../cdp.mjs';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TIPO = { '.js': 'text/javascript', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => {
  const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(RAIZ) || !TIPO[path.extname(f)] || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TIPO[path.extname(f)], 'cache-control': 'no-store' }); r.end(fs.readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r));
const [sal, a = '', an = '', s = ''] = process.argv.slice(2);
const nav = await abrirNavegador({ ancho: 1700, alto: 1000 });
try {
  await nav.ir(`http://127.0.0.1:${srv.address().port}/tools/poses/ver.html?a=${a}${an ? '&an=' + an : ''}${s ? '&s=' + s : ''}`);
  let l = 0; for (let i = 0; i < 60 && !(l = await nav.js('window.listo||0')); i++) await nav.esperar(120);
  const d = await nav.js(`document.getElementById('c').toDataURL('image/png')`);
  fs.writeFileSync(sal, Buffer.from(d.split(',')[1], 'base64')); console.log(l ? 'ok' : 'INCOMPLETA ' + await nav.js('JSON.stringify(errs)'));
} finally { await nav.cerrar(); srv.close(); }
