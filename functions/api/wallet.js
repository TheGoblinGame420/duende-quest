// ═══════════════════════════════════════════════════════
// DUENDE QUEST — Secure Wallet API (Cloudflare Worker)
//
// All $DUENDE-crediting operations from the Telegram Mini App go
// through here. The client NEVER decides amounts:
//   1. Identity  → Telegram initData HMAC verification
//   2. Payment   → TON transfer verified on-chain via toncenter
//   3. Amounts   → computed server-side from live prices
//   4. Replay    → tx hash recorded in ton_credits (unique)
//   5. Canje DQ  → se paga contra dq_redeemable, que solo crece aquí al
//                  recibir partidas (tope por partida y por día). El saldo
//                  del cloud save (dq_coins) es cosmético y no da dinero.
// ═══════════════════════════════════════════════════════

import {
  getEnv, json, corsHeaders, supabaseQuery, verifyInitData, igualesTiempoConstante, verifySupabaseUser, findTonPayment, tonDust, tonBucket, tonDustsValidos,
  getDuendePriceUsd, getTonPriceUsd, SKIN_PRICES_USD,
} from './lib.js';

const MIN_PURCHASE_USD = 10;
const MAX_WITHDRAW_USD_24H = 100;   // tope de retiros ton_sell por usuario y día
const STAKE_LOCKS = { 7: 1, 30: 1.5, 90: 2.5 };
const CAMPAIGN_STAR_LEVELS = 45;    // 5 biomas x 3 etapas x 3 estrellas — ver LEVELS en js/engine.js

// Construye el patch del cloud save (compartido por Telegram y web): valores
// cosméticos que manda el cliente, saneados con topes generosos para que un
// cliente manipulado no pueda escribir basura ilimitada en la fila.
function cloudSavePatch(body) {
  const patch = {
    dq_coins: Math.max(0, Math.min(10000000, Math.floor(+body.dq_coins || 0))),
    dq_level: Math.max(1, Math.min(200, Math.floor(+body.dq_level || 1))),
    dq_xp: Math.max(0, Math.min(1000000, Math.floor(+body.dq_xp || 0))),
    streak_day: Math.max(0, Math.min(3650, Math.floor(+body.streak_day || 0))),
    streak_last: String(body.streak_last || '').slice(0, 10),
  };
  if (typeof body.campaign_stars === 'string' && body.campaign_stars.length <= 4000) {
    try {
      const parsed = JSON.parse(body.campaign_stars);
      const clean = {};
      let n = 0;
      for (const k of Object.keys(parsed)) {
        if (n >= CAMPAIGN_STAR_LEVELS) break;
        if (!/^[1-5]-[1-3]$/.test(k)) continue;
        clean[k] = Math.max(0, Math.min(3, Math.floor(+parsed[k] || 0)));
        n++;
      }
      patch.campaign_stars = clean;
    } catch (e) { /* ignora estrellas mal formadas, no rompe el resto del guardado */ }
  }
  return patch;
}

// ── INTERRUPTORES DE EMERGENCIA ──
// Para pausar una vía sin desplegar código: pon la variable de entorno
// correspondiente a "off" (npx wrangler secret put PAUSE_STAKE, valor "off").
// Para reactivar, ponla a "on".
//
// ton_stake está APAGADO por defecto a propósito. Recibir cripto de un usuario,
// custodiarla y devolverla incrementada es, en Perú, la conducta del art. 11 de
// la Ley 26702 (captación de fondos del público sin autorización de la SBS),
// sancionada por el art. 246 del Código Penal. Además el código actual acredita
// la recompensa al instante y ningún proceso devuelve el principal en unlock_at.
// No lo reactives sin haber consultado con un abogado peruano y sin haber
// implementado la devolución del principal.
// ton_buy/ton_sell/request_redemption: distribuian $DUENDE (token de Solana)
// DENTRO de la Mini App de Telegram, que las Blockchain Guidelines de
// Telegram prohiben (solo permiten promocionar/distribuir tokens de TON).
// Decision del dueño (2026-09-28): comprar y canjear $DUENDE se hace solo en
// la web. Las skins (skin_ton) se quedan encendidas: no son un token, son un
// cosmetico pagado con TON o Stars, eso si lo permite Telegram.
const SWITCHES = {
  ton_stake: 'off',
  ton_buy: 'off',
  ton_sell: 'off',
  request_redemption: 'off',
};

function isEnabled(env, action) {
  const override = env[`PAUSE_${action.toUpperCase()}`];
  const value = override || SWITCHES[action] || 'on';
  return String(value).toLowerCase() !== 'off';
}

// ── Economía del canje DQ → $DUENDE ──
// El saldo canjeable NO es el del cloud save (ese lo manda el cliente y no es
// de fiar): se acumula aquí, partida a partida, con tope por partida y por día.
const DQ_PER_DUENDE = 1000;
const DQ_MIN_REDEEM = 5000;
const DQ_CAP_PER_GAME = 1500;  // techo duro de una sola partida
const DQ_CAP_PER_DAY = 3000;   // techo diario (≈3 $DUENDE/día jugando en serio)

// DQ plausible de una partida: las monedas escalan con las waves sobrevividas.
function plausibleDq(coins, wave) {
  return Math.max(0, Math.min(coins, 60 + wave * 30, DQ_CAP_PER_GAME));
}

// Candidatos de username para un perfil nuevo, del más bonito al más seguro.
// profiles.username exige longitud 3-20 y es UNIQUE, así que hay que tener
// alternativas: el último candidato lleva el telegram_id y no puede chocar.
function buildUsernames(user, tgId) {
  const clean = s => String(s || '').replace(/[^\w]/g, '').slice(0, 20);
  const base = clean(user.username) || clean(user.first_name);
  const out = [];
  if (base.length >= 3) out.push(base);
  if (base.length >= 1 && base.length < 3) out.push((base + '_dq').slice(0, 20));
  if (base.length >= 3) out.push((base.slice(0, 14) + '_' + tgId.slice(-4)).slice(0, 20));
  out.push(('duende_' + tgId).slice(0, 20));
  return out;
}

async function alreadyCredited(env, txHash) {
  const rows = await supabaseQuery(env, `ton_credits?tx_hash=eq.${encodeURIComponent(txHash)}&select=id`);
  return Array.isArray(rows) && rows.length > 0;
}

// El INSERT es el cerrojo: ton_credits.tx_hash es UNIQUE, asi que de dos
// peticiones simultaneas con el mismo pago solo una consigue la fila. Antes se
// hacia SELECT -> INSERT (ignorando su error) -> acreditar, y disparar varias
// peticiones a la vez acreditaba el mismo pago N veces.
// Devuelve true solo si ESTA peticion registro el pago.
async function claimCredit(env, { txHash, tgId, nanotons, tokens, action }) {
  const rows = await supabaseQuery(env, 'ton_credits', {
    method: 'POST',
    body: { tx_hash: txHash, telegram_id: tgId, nanotons: String(nanotons), tokens_credited: tokens, action },
  });
  return Array.isArray(rows) && rows.length === 1;
}

// ── Ticket de partida ──
// El score lo calcula el cliente, asi que no se puede probar que sea real.
// Lo que si se puede es acotarlo: el servidor firma la hora de inicio de la
// partida y al recibir el score comprueba que la oleada y los puntos caben
// en el tiempo jugado. Medido con el jugador automatico: ~30 s por oleada y
// ~5.000 puntos por oleada (~167 puntos/s). Los topes son 25 s por oleada y
// 800 puntos/s: 1,25x y 4,8x ese ritmo.
async function firmarRun(secret, tgId, ts) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode('run:' + secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(tgId + '|' + ts)));
  return [...sig.slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function leerRun(secret, tgId, run) {
  const [tsStr, sig] = String(run || '').split('.');
  const ts = parseInt(tsStr, 10);
  if (!ts || !sig || !igualesTiempoConstante(sig, await firmarRun(secret, tgId, ts))) return null;
  return ts;
}
// Tickets ya presentados en este isolate (ver submit_score)
const _runsUsados = new Set();

// Respuestas de error de PostgREST. Las columnas nuevas (run_key,
// dq_last_issued_ts) llegan con sql/08-seguridad-oct.sql: mientras no se
// ejecute, PostgREST responde 42703/PGRST204 y se sigue como antes.
function faltaColumna(r) {
  const c = r && !Array.isArray(r) ? String(r.code || '') : '';
  return c === '42703' || c === 'PGRST204';
}
function esDuplicado(r) {
  return !!r && !Array.isArray(r) && String(r.code || '') === '23505';
}

// Inserta la fila del ranking gastando el ticket: run_key tiene indice UNIQUE,
// asi que de N envios en paralelo con el mismo ticket solo uno consigue la
// fila y el resto recibe 'usado' ANTES de acreditar DQ.
// Sin la columna (SQL 08 sin ejecutar) inserta como antes.
async function insertarScore(env, fila, runKey) {
  let r = await supabaseQuery(env, 'game_scores', { method: 'POST', body: { ...fila, run_key: runKey } });
  if (esDuplicado(r)) return 'usado';
  if (faltaColumna(r)) r = await supabaseQuery(env, 'game_scores', { method: 'POST', body: fila });
  return Array.isArray(r) && r.length ? 'ok' : 'error';
}

// Topes por tiempo real jugado en la web (segundos entre ticket y envio):
// el jugador automatico hace ~170 puntos/s y ~1,5 monedas/s.
const WEB_SCORE_POR_SEG = 500;
const WEB_COINS_POR_SEG = 2;
// Canje web: correo confirmado y cuenta con al menos 3 dias
const WEB_REDEEM_MIN_DIAS = 3;

async function creditDuende(env, tgId, amount) {
  return supabaseQuery(env, 'rpc/add_duende_by_tgid', { method: 'POST', body: { p_tg_id: tgId, p_amount: amount } });
}

// Verifies identity + on-chain TON payment. Returns {tgId, payment, tonUsd, duendeUsd} or a Response error.
async function verifyTonFlow(request, env, body) {
  const user = await verifyInitData(body.init_data, env.BOT_TOKEN);
  if (!user?.id) return { err: json(request, { error: 'auth_failed', detail: 'initData inválido o expirado' }, 401) };
  const tgId = String(user.id);

  const ton = parseFloat(body.ton) || 0;
  const [tonUsd, duendeUsd] = await Promise.all([getTonPriceUsd(true), getDuendePriceUsd(true)]);
  if (!tonUsd || !duendeUsd) return { err: json(request, { error: 'price_unavailable', detail: 'Precio no disponible, reintenta en un minuto.' }, 503) };
  if (ton * tonUsd < MIN_PURCHASE_USD * 0.95) return { err: json(request, { error: 'below_minimum' }, 400) };

  const pagos = await findTonPayment(env, {
    dusts: await tonDustsValidos(env.BOT_TOKEN, tgId, body.action),
    minNanotons: Math.floor(ton * 1e9) - 1000000,
  });
  if (!pagos.length) return { err: json(request, { error: 'payment_not_found', detail: 'No se encontró la transacción TON. Espera 1-2 min y reintenta.' }, 402) };

  return { tgId, pagos, ton, tonUsd, duendeUsd };
}

async function onRequestPost(context) {
  const { request } = context;
  const env = getEnv(context);

  try {
    const body = await request.json();
    const action = body.action;

    // getEnv() devuelve un objeto acotado, así que el override se lee del entorno crudo.
    if (!isEnabled(context.env, action)) {
      return json(request, { error: 'paused', detail: 'Esta función está temporalmente desactivada.' }, 503);
    }

    // ── RESTO DE PAGO TON (ver tonDust en lib.js) ──
    // El cliente lo pide justo antes de pagar y lo pone en los 6 ultimos
    // digitos del importe en nanotons.
    if (action === 'ton_quote') {
      const user = await verifyInitData(body.init_data, env.BOT_TOKEN);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const pay = String(body.pay_action || '');
      if (!['ton_buy', 'skin_ton', 'ton_stake'].includes(pay)) return json(request, { error: 'bad_action' }, 400);
      return json(request, { success: true, dust: await tonDust(env.BOT_TOKEN, String(user.id), pay, tonBucket()) });
    }

    // ── BUY $DUENDE WITH TON ──
    if (action === 'ton_buy') {
      const v = await verifyTonFlow(request, env, body);
      if (v.err) return v.err;
      let tokens = 0, pago = null;
      for (const p of v.pagos) {
        const t = Math.floor(((p.nanotons / 1e9) * v.tonUsd) / v.duendeUsd);
        if (await claimCredit(env, { txHash: p.hash, tgId: v.tgId, nanotons: p.nanotons, tokens: t, action })) { pago = p; tokens = t; break; }
      }
      if (!pago) return json(request, { error: 'already_credited' }, 409);
      v.payment = pago;
      const paidUsd = (pago.nanotons / 1e9) * v.tonUsd;
      await creditDuende(env, v.tgId, tokens);
      await supabaseQuery(env, 'stars_purchases', {
        method: 'POST',
        body: { telegram_id: v.tgId, amount_usd: +paidUsd.toFixed(2), amount_stars: 0, tokens_credited: tokens, tx_id: 'ton_' + v.payment.hash },
      });
      return json(request, { success: true, tokens });
    }

    // ── STAKE TON → $DUENDE REWARD ──
    if (action === 'ton_stake') {
      const lockDays = parseInt(body.lock_days, 10);
      const mult = STAKE_LOCKS[lockDays];
      if (!mult) return json(request, { error: 'invalid_lock' }, 400);
      const v = await verifyTonFlow(request, env, body);
      if (v.err) return v.err;
      v.payment = v.pagos[0];
      const paidUsd = (v.payment.nanotons / 1e9) * v.tonUsd;
      const apy = Math.min(240, Math.max(50, Math.floor(1000 * v.tonUsd / v.duendeUsd / 1000000)));
      const baseTokens = Math.floor(paidUsd / v.duendeUsd);
      const reward = Math.floor(baseTokens * (apy / 100) * (lockDays / 365) * mult);
      const unlockDate = new Date(Date.now() + lockDays * 86400000).toISOString();
      if (!(await claimCredit(env, { txHash: v.payment.hash, tgId: v.tgId, nanotons: v.payment.nanotons, tokens: reward, action }))) {
        return json(request, { error: 'already_credited' }, 409);
      }
      await supabaseQuery(env, 'ton_stakes', {
        method: 'POST',
        body: {
          telegram_id: v.tgId, wallet_ton: body.wallet_ton || '', amount_ton: +(v.payment.nanotons / 1e9).toFixed(4),
          amount_usd: +paidUsd.toFixed(2), lock_days: lockDays, multiplier: mult, apy, reward_duende: reward, unlock_at: unlockDate,
        },
      });
      await creditDuende(env, v.tgId, reward);
      return json(request, { success: true, reward, apy });
    }

    // ── SELL $DUENDE → WITHDRAWAL REQUEST ──
    if (action === 'ton_sell') {
      const user = await verifyInitData(body.init_data, env.BOT_TOKEN);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const tgId = String(user.id);
      const tokens = Math.floor(parseFloat(body.tokens) || 0);
      if (tokens <= 0) return json(request, { error: 'invalid_amount' }, 400);

      // El destino del retiro es SIEMPRE profiles.wallet_ton, nunca el del
      // body: antes se mandaba a body.wallet_ton (lo que pusiera el cliente
      // en esa peticion), asi que un initData robado (vale 6h) bastaba para
      // retirar a la wallet del atacante conectandola en el momento. Ademas
      // se exige que llevara >=24h registrada (wallet_ton_actualizado, que
      // solo mueve un trigger — el cliente no puede adelantarlo).
      const perfilW = await supabaseQuery(env, `profiles?telegram_id=eq.${tgId}&select=wallet_ton,wallet_ton_actualizado&limit=1`);
      const walletTon = perfilW?.[0]?.wallet_ton || '';
      const actualizada = perfilW?.[0]?.wallet_ton_actualizado;
      if (!walletTon) return json(request, { error: 'missing_wallet', detail: 'Conecta y guarda tu wallet TON desde WALLET antes de retirar' }, 400);
      if (!actualizada || Date.now() - Date.parse(actualizada) < 24 * 3600000) {
        return json(request, { error: 'wallet_too_new', detail: 'Tu wallet TON debe llevar al menos 24h conectada antes de poder retirar a ella' }, 403);
      }

      const [tonUsd, duendeUsd] = await Promise.all([getTonPriceUsd(true), getDuendePriceUsd(true)]);
      if (!tonUsd || !duendeUsd) return json(request, { error: 'price_unavailable' }, 503);
      const usd = tokens * duendeUsd;
      if (usd < MIN_PURCHASE_USD * 0.95) return json(request, { error: 'below_minimum' }, 400);

      // una solicitud pendiente a la vez
      const openWd = await supabaseQuery(env, `withdrawal_requests?telegram_id=eq.${tgId}&status=eq.pending&select=id&limit=1`);
      if (Array.isArray(openWd) && openWd.length > 0) return json(request, { error: 'already_pending', detail: 'Ya tienes un retiro pendiente' }, 409);

      // Tope de 24 h por usuario: con un initData robado (vale 6 h) se podia
      // pedir el saldo entero de golpe a cualquier wallet. Con el tope, el
      // dueño tiene tiempo de ver una peticion rara antes de aprobarla.
      const desde = new Date(Date.now() - 86400000).toISOString();
      const recientes = await supabaseQuery(env, `withdrawal_requests?telegram_id=eq.${tgId}&created_at=gte.${encodeURIComponent(desde)}&select=usd_value`);
      const usd24h = Array.isArray(recientes) ? recientes.reduce((t, r) => t + Number(r.usd_value || 0), 0) : 0;
      if (usd24h + usd > MAX_WITHDRAW_USD_24H) {
        return json(request, { error: 'daily_limit', detail: `Máximo $${MAX_WITHDRAW_USD_24H} en retiros cada 24 h` }, 429);
      }

      // Descuento atómico: si no alcanza no toca nada y devuelve -1. Antes esto
      // era leer-comparar-restar en tres pasos, y dos peticiones a la vez
      // generaban dos retiros con el mismo saldo.
      const spent = await supabaseQuery(env, 'rpc/spend_duende', { method: 'POST', body: { p_tg_id: tgId, p_amount: tokens } });
      const newBalance = Number(Array.isArray(spent) ? spent[0] : spent);
      if (!Number.isFinite(newBalance) || newBalance < 0) {
        const profiles = await supabaseQuery(env, `profiles?telegram_id=eq.${tgId}&select=duende_balance`);
        const balance = Number(profiles?.[0]?.duende_balance || 0);
        return json(request, { error: 'insufficient_balance', balance }, 400);
      }

      await supabaseQuery(env, 'withdrawal_requests', {
        method: 'POST',
        body: {
          telegram_id: tgId, wallet_ton: walletTon, tokens_burned: tokens,
          ton_amount: +(usd / tonUsd).toFixed(6), usd_value: +usd.toFixed(2), status: 'pending',
        },
      });
      return json(request, { success: true, ton_amount: +(usd / tonUsd).toFixed(6) });
    }

    // ── BUY SKIN WITH TON ──
    if (action === 'skin_ton') {
      const user = await verifyInitData(body.init_data, env.BOT_TOKEN);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const tgId = String(user.id);
      const skinId = String(body.skin_id || '');
      const usd = Object.hasOwn(SKIN_PRICES_USD, skinId) ? SKIN_PRICES_USD[skinId] : undefined;
      if (!usd) return json(request, { error: 'unknown_skin' }, 400);

      const owned = await supabaseQuery(env, `skin_purchases?telegram_id=eq.${tgId}&skin_id=eq.${skinId}&select=id`);
      if (Array.isArray(owned) && owned.length > 0) return json(request, { success: true, already_owned: true });

      const tonUsd = await getTonPriceUsd(true);
      if (!tonUsd) return json(request, { error: 'price_unavailable' }, 503);
      const expectedNanotons = Math.floor((usd / tonUsd) * 1e9);
      const pagos = await findTonPayment(env, {
        dusts: await tonDustsValidos(env.BOT_TOKEN, tgId, 'skin_ton'),
        minNanotons: Math.floor(expectedNanotons * 0.95),
      });
      if (!pagos.length) return json(request, { error: 'payment_not_found', detail: 'No se encontró la transacción TON. Espera 1-2 min y reintenta.' }, 402);
      let payment = null;
      for (const p of pagos) {
        if (await claimCredit(env, { txHash: p.hash, tgId, nanotons: p.nanotons, tokens: 0, action: 'skin_' + skinId })) { payment = p; break; }
      }
      if (!payment) return json(request, { error: 'already_credited' }, 409);
      await supabaseQuery(env, 'skin_purchases', {
        method: 'POST',
        body: { telegram_id: tgId, skin_id: skinId, payment_type: 'ton', amount_paid: +(payment.nanotons / 1e9).toFixed(4) },
      });
      return json(request, { success: true, skin_id: skinId });
    }

    // ── LINK / GET PROFILE (identidad verificada, sin secuestro por username) ──
    if (action === 'link_profile') {
      const user = await verifyInitData(body.init_data, env.BOT_TOKEN);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const tgId = String(user.id);
      let profiles = await supabaseQuery(env, `profiles?telegram_id=eq.${tgId}&select=*&limit=1`);
      if (Array.isArray(profiles) && profiles.length > 0) return json(request, { success: true, profile: profiles[0] });

      // Crear perfil nuevo ligado al telegram_id verificado.
      // profiles.username tiene UNIQUE y CHECK de longitud 3-20: un nombre corto
      // o repetido hacía fallar el INSERT en silencio y el jugador se quedaba
      // sin perfil (y sin cloud save).
      for (const candidate of buildUsernames(user, tgId)) {
        const created = await supabaseQuery(env, 'profiles', { method: 'POST', body: { telegram_id: tgId, username: candidate } });
        if (Array.isArray(created) && created[0]?.id) return json(request, { success: true, profile: created[0] });
      }
      // Si el telegram_id ya existía por una carrera, devolvemos el perfil que ganó.
      profiles = await supabaseQuery(env, `profiles?telegram_id=eq.${tgId}&select=*&limit=1`);
      if (Array.isArray(profiles) && profiles.length > 0) return json(request, { success: true, profile: profiles[0] });
      return json(request, { error: 'profile_failed' }, 500);
    }

    // ── UPDATE PROFILE (solo campos permitidos, solo el dueño) ──
    if (action === 'update_profile') {
      const user = await verifyInitData(body.init_data, env.BOT_TOKEN);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const tgId = String(user.id);
      const allowed = {};
      if (typeof body.equipped_skin === 'string' && body.equipped_skin.length <= 30) {
        // Solo se puede equipar una skin comprada: antes bastaba con mandar
        // 'legendaria' para tenerla (y sus buffs) sin pagar.
        if (body.equipped_skin !== 'comun') {
          if (typeof body.equipped_skin !== 'string' || !Object.hasOwn(SKIN_PRICES_USD, body.equipped_skin)) return json(request, { error: 'unknown_skin' }, 400);
          const own = await supabaseQuery(env, `skin_purchases?telegram_id=eq.${tgId}&skin_id=eq.${encodeURIComponent(body.equipped_skin)}&select=id&limit=1`);
          if (!Array.isArray(own) || own.length === 0) return json(request, { error: 'not_owned' }, 403);
        }
        allowed.equipped_skin = body.equipped_skin;
      }
      if (typeof body.wallet_ton === 'string' && body.wallet_ton.length <= 80) allowed.wallet_ton = body.wallet_ton;
      if (Object.keys(allowed).length === 0) return json(request, { error: 'no_fields' }, 400);
      await supabaseQuery(env, `profiles?telegram_id=eq.${tgId}`, { method: 'PATCH', body: allowed });
      return json(request, { success: true });
    }

    // ── MIS DATOS: saldo, skins compradas y stakes del usuario verificado ──
    // Antes la Mini App los leia directamente de Supabase con la clave anon,
    // lo que obligaba a dejar esas tablas legibles por CUALQUIERA (mapa
    // telegram_id <-> wallets <-> saldos). Pasando por aqui se pueden cerrar.
    if (action === 'my_data') {
      const user = await verifyInitData(body.init_data, env.BOT_TOKEN);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const tgId = String(user.id);
      const [prof, skins, stakes] = await Promise.all([
        supabaseQuery(env, `profiles?telegram_id=eq.${tgId}&select=duende_balance,dq_redeemable,equipped_skin&limit=1`),
        supabaseQuery(env, `skin_purchases?telegram_id=eq.${tgId}&select=skin_id`),
        supabaseQuery(env, `ton_stakes?telegram_id=eq.${tgId}&select=*&order=created_at.desc&limit=5`),
      ]);
      return json(request, {
        success: true,
        profile: Array.isArray(prof) ? prof[0] || null : null,
        skins: Array.isArray(skins) ? skins.map(s => s.skin_id) : [],
        stakes: Array.isArray(stakes) ? stakes : [],
      });
    }

    // ── INICIO DE PARTIDA: ticket firmado para submit_score ──
    if (action === 'start_game') {
      const user = await verifyInitData(body.init_data, env.BOT_TOKEN);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const ts = Date.now();
      return json(request, { success: true, run: ts + '.' + await firmarRun(env.BOT_TOKEN, String(user.id), ts) });
    }

    // ── SUBMIT SCORE (firmado con initData + límites anti-cheat) ──
    if (action === 'submit_score') {
      const user = await verifyInitData(body.init_data, env.BOT_TOKEN);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const tgId = String(user.id);
      const score = Math.max(0, Math.min(5000000, Math.floor(+body.score || 0)));
      const wave = Math.max(1, Math.min(500, Math.floor(+body.wave || 1)));
      const level = Math.max(1, Math.min(200, Math.floor(+body.level || 1)));
      const coins = Math.max(0, Math.min(100000, Math.floor(+body.coins || 0)));
      // Antes se aceptaba score 5.000.000 en la oleada 500 con una sola peticion
      // y sin jugar: primer puesto del torneo y 1.500 DQ canjeables por envio.
      const MAX_RUN = 6 * 3600;
      const inicio = await leerRun(env.BOT_TOKEN, tgId, body.run);
      if (!inicio) return json(request, { error: 'bad_run' }, 400);
      const seg = (Date.now() - inicio) / 1000;
      if (seg < 15 || seg > MAX_RUN) return json(request, { error: 'implausible' }, 422);
      if (wave > 1 + seg / 25) return json(request, { error: 'implausible' }, 422);
      if (score > 25000 * wave + 30000 || score > 800 * seg + 50000) return json(request, { error: 'implausible' }, 422);
      // Freno a envios en paralelo con el mismo ticket (memoria del isolate,
      // mejor esfuerzo: lo atomico de verdad necesita un indice UNIQUE en SQL).
      const claveRun = tgId + '|' + String(body.run);
      if (_runsUsados.has(claveRun)) return json(request, { error: 'run_used' }, 409);
      if (_runsUsados.size > 10000) _runsUsados.clear();
      _runsUsados.add(claveRun);
      // Un ticket vale para un solo envio: si ya hay un score posterior al
      // inicio de esta partida, el ticket esta gastado.
      const ultimo = await supabaseQuery(env, `game_scores?telegram_id=eq.${tgId}&select=created_at&order=created_at.desc&limit=1`);
      if (Array.isArray(ultimo) && ultimo[0] && Date.parse(ultimo[0].created_at) >= inicio) {
        return json(request, { error: 'run_used' }, 409);
      }
      const username = (user.username || user.first_name || 'duende_' + tgId).slice(0, 20);
      // verified explicito: la columna tiene DEFAULT false y Postgres lo aplica
      // ANTES del trigger, asi que el COALESCE(NEW.verified, true) del trigger
      // nunca daba true y el torneo semanal no encontraba a nadie que premiar.
      const ins = await insertarScore(env, { username, score, wave, level, telegram_id: tgId, verified: true }, 'tg:' + tgId + ':' + inicio);
      if (ins === 'usado') return json(request, { error: 'run_used' }, 409);
      // actualizar bests del perfil
      const profiles = await supabaseQuery(env, `profiles?telegram_id=eq.${tgId}&select=best_score,best_wave,games_played,total_coins&limit=1`);
      const p = Array.isArray(profiles) && profiles[0] ? profiles[0] : {};
      await supabaseQuery(env, `profiles?telegram_id=eq.${tgId}`, {
        method: 'PATCH',
        body: {
          best_score: Math.max(Number(p.best_score || 0), score),
          best_wave: Math.max(Number(p.best_wave || 0), wave),
          games_played: Number(p.games_played || 0) + 1,
          total_coins: Number(p.total_coins || 0) + coins,
        },
      });

      // DQ canjeable: única vía de entrada, acotada por partida y por día
      let granted = 0;
      try {
        const day = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);   // dia de Lima, como accrue_dq_web
        const res = await supabaseQuery(env, 'rpc/accrue_dq', {
          method: 'POST',
          body: { p_tg_id: tgId, p_amount: plausibleDq(coins, wave), p_day: day, p_daily_cap: DQ_CAP_PER_DAY, p_run_ts: inicio },
        });
        granted = Number(Array.isArray(res) ? res[0] : res) || 0;
      } catch (e) {
        console.error('[accrue_dq]', e);
      }
      return json(request, { success: true, dq_granted: granted });
    }

    // ── CLOUD SAVE: sincroniza progreso DQ del jugador (Telegram) ──
    // OJO: estos valores los manda el cliente y son SOLO cosméticos (que no se
    // pierda el progreso al cambiar de teléfono). El dinero real vive en
    // dq_redeemable, que solo crece desde submit_score. No mezclar los dos.
    if (action === 'sync_progress') {
      const user = await verifyInitData(body.init_data, env.BOT_TOKEN);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const tgId = String(user.id);
      const patch = cloudSavePatch(body);
      await supabaseQuery(env, `profiles?telegram_id=eq.${tgId}`, { method: 'PATCH', body: patch });
      return json(request, { success: true });
    }

    // ── CLOUD SAVE WEB: lo mismo que sync_progress pero para cuentas de la
    // web (Supabase Auth), que hasta ahora no tenían ningun cloud save — el
    // progreso (monedas del cofre, nivel/XP, racha, estrellas de campaña)
    // solo vivia en localStorage del navegador y se perdia al cambiar de
    // dispositivo o borrar datos del sitio. ──
    if (action === 'web_sync_progress') {
      const user = await verifySupabaseUser(env, body.access_token);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const patch = cloudSavePatch(body);
      await supabaseQuery(env, `profiles?id=eq.${user.id}`, { method: 'PATCH', body: patch });
      return json(request, { success: true });
    }

    // ── VINCULAR WALLET TON DESDE LA WEB (Supabase Auth) ──
    // Mismo campo profiles.wallet_ton que ya llena update_profile en Telegram,
    // pero identificando al dueño por sesion de Supabase en vez de initData:
    // asi la wallet TON queda vinculada al perfil sin importar si el jugador
    // entro por Telegram o por el navegador.
    if (action === 'web_update_profile') {
      const user = await verifySupabaseUser(env, body.access_token);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const allowed = {};
      if (typeof body.wallet_ton === 'string' && body.wallet_ton.length <= 80) allowed.wallet_ton = body.wallet_ton;
      if (Object.keys(allowed).length === 0) return json(request, { error: 'no_fields' }, 400);
      await supabaseQuery(env, `profiles?id=eq.${user.id}`, { method: 'PATCH', body: allowed });
      return json(request, { success: true });
    }

    // ── CANJE DQ → $DUENDE (manual semanal) ──
    // 1000 DQ = 1 $DUENDE. Se paga SOLO contra dq_redeemable (ganado partida a
    // partida en el servidor), nunca contra el saldo del cloud save.
    if (action === 'request_redemption') {
      const user = await verifyInitData(body.init_data, env.BOT_TOKEN);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const tgId = String(user.id);
      const wallet = String(body.wallet_sol || '').trim();
      const dq = Math.floor(+body.dq_amount || 0);

      if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet)) return json(request, { error: 'bad_wallet', detail: 'Dirección Solana inválida' }, 400);
      if (dq < DQ_MIN_REDEEM) return json(request, { error: 'below_minimum', detail: `Mínimo ${DQ_MIN_REDEEM.toLocaleString()} DQ` }, 400);
      if (dq % DQ_PER_DUENDE !== 0) return json(request, { error: 'bad_amount', detail: `Múltiplos de ${DQ_PER_DUENDE} DQ` }, 400);

      // una solicitud pendiente a la vez
      const open = await supabaseQuery(env, `redemptions?telegram_id=eq.${tgId}&status=eq.pending&select=id&limit=1`);
      if (Array.isArray(open) && open.length > 0) return json(request, { error: 'already_pending', detail: 'Ya tienes un canje pendiente' }, 409);

      // descuento atómico: si no alcanza, no toca nada y devuelve -1
      const rpc = await supabaseQuery(env, 'rpc/redeem_dq', { method: 'POST', body: { p_tg_id: tgId, p_dq: dq } });
      const newBalance = Number(Array.isArray(rpc) ? rpc[0] : rpc);
      if (!Number.isFinite(newBalance) || newBalance < 0) {
        const profiles = await supabaseQuery(env, `profiles?telegram_id=eq.${tgId}&select=dq_redeemable`);
        const balance = Number(profiles?.[0]?.dq_redeemable || 0);
        return json(request, { error: 'insufficient', detail: `Saldo canjeable: ${balance.toLocaleString()} DQ`, balance }, 400);
      }

      const duende = dq / DQ_PER_DUENDE;
      const profiles = await supabaseQuery(env, `profiles?telegram_id=eq.${tgId}&select=username`);
      await supabaseQuery(env, 'redemptions', {
        method: 'POST',
        body: { telegram_id: tgId, username: profiles?.[0]?.username || '', wallet_sol: wallet, dq_amount: dq, duende_amount: duende, status: 'pending' },
      });
      return json(request, { success: true, duende, dq, new_balance: newBalance });
    }

    // ══ CANJE DQ→$DUENDE PARA LA WEB (Supabase Auth, no Telegram) ══
    // Mismo mecanismo (ticket firmado al empezar, limites de verosimilitud al
    // terminar, accrue_dq/redeem_dq con tope) que la version de Telegram, pero
    // identificando al jugador por su sesion de Supabase en vez de initData.
    // "web:" en el ticket evita que uno de Telegram sirva aqui o al reves.
    if (action === 'web_start_run') {
      const user = await verifySupabaseUser(env, body.access_token);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const ts = Date.now();
      // Ultimo ticket emitido: un ticket nuevo invalida los anteriores, asi
      // que pedir varios a la vez ya no deja cobrar varias partidas.
      // Si la columna aun no existe (SQL 08 sin ejecutar) se ignora el error.
      await supabaseQuery(env, `profiles?id=eq.${user.id}`, { method: 'PATCH', body: { dq_last_issued_ts: ts } });
      return json(request, { success: true, run: ts + '.' + await firmarRun(env.BOT_TOKEN, 'web:' + user.id, ts) });
    }

    if (action === 'web_submit_score') {
      const user = await verifySupabaseUser(env, body.access_token);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const uid = user.id;
      const score = Math.max(0, Math.min(5000000, Math.floor(+body.score || 0)));
      const wave = Math.max(1, Math.min(500, Math.floor(+body.wave || 1)));
      const level = Math.max(1, Math.min(200, Math.floor(+body.level || 1)));
      const MAX_RUN = 6 * 3600;
      const inicio = await leerRun(env.BOT_TOKEN, 'web:' + uid, body.run);
      if (!inicio) return json(request, { error: 'bad_run' }, 400);
      const seg = (Date.now() - inicio) / 1000;
      if (seg < 15 || seg > MAX_RUN) return json(request, { error: 'implausible' }, 422);
      if (wave > 1 + seg / 25) return json(request, { error: 'implausible' }, 422);
      if (score > 25000 * wave + 30000 || score > 800 * seg + 50000) return json(request, { error: 'implausible' }, 422);
      // Tope por tiempo real: los puntos y las monedas no pueden crecer mas
      // rapido que el tiempo jugado (antes bastaba esperar con el ticket).
      if (score > WEB_SCORE_POR_SEG * seg + 30000) return json(request, { error: 'implausible' }, 422);
      const coins = Math.max(0, Math.min(100000, Math.floor(WEB_COINS_POR_SEG * seg), Math.floor(+body.coins || 0)));
      // Freno en memoria a envios en paralelo (lo atomico es run_key)
      const claveRun = 'web|' + uid + '|' + String(body.run);
      if (_runsUsados.has(claveRun)) return json(request, { error: 'run_used' }, 409);
      if (_runsUsados.size > 10000) _runsUsados.clear();
      _runsUsados.add(claveRun);
      // Solo vale el ultimo ticket emitido (0 = aun no se ha guardado ninguno)
      let perfil = await supabaseQuery(env, `profiles?id=eq.${uid}&select=username,dq_last_issued_ts&limit=1`);
      if (faltaColumna(perfil)) perfil = await supabaseQuery(env, `profiles?id=eq.${uid}&select=username&limit=1`);
      const p = Array.isArray(perfil) && perfil[0] ? perfil[0] : {};
      const emitido = Number(p.dq_last_issued_ts || 0);
      if (emitido > 0 && emitido !== inicio) return json(request, { error: 'run_used' }, 409);
      // Un ticket vale para un solo envio: si ya hay un score posterior al
      // inicio de esta partida, el ticket esta gastado.
      const ultimo = await supabaseQuery(env, `game_scores?user_id=eq.${uid}&select=created_at&order=created_at.desc&limit=1`);
      if (Array.isArray(ultimo) && ultimo[0] && Date.parse(ultimo[0].created_at) >= inicio) {
        return json(request, { error: 'run_used' }, 409);
      }
      // La fila del ranking la inserta el servidor (verified y username del
      // perfil, nunca del cliente). Si el ticket ya se gasto, no se acredita.
      const fila = {
        user_id: uid, username: String(p.username || 'duende').slice(0, 20), score, wave, level, coins,
        bosses_killed: Math.max(0, Math.min(100000, Math.floor(+body.bosses_killed || 0))),
        combos_max: Math.max(0, Math.min(100000, Math.floor(+body.combos_max || 0))),
        verified: true,
      };
      if (await insertarScore(env, fila, 'web:' + uid + ':' + inicio) === 'usado') return json(request, { error: 'run_used' }, 409);
      let granted = 0;
      try {
        const day = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);   // dia de Lima (America/Lima, UTC-5 sin horario de verano)
        const res = await supabaseQuery(env, 'rpc/accrue_dq_web', {
          method: 'POST',
          body: { p_user_id: uid, p_amount: plausibleDq(coins, wave), p_day: day, p_daily_cap: DQ_CAP_PER_DAY, p_run_ts: inicio },
        });
        granted = Number(Array.isArray(res) ? res[0] : res) || 0;
      } catch (e) { console.error('[accrue_dq_web]', e); }
      return json(request, { success: true, dq_granted: granted });
    }

    if (action === 'web_redeem') {
      const user = await verifySupabaseUser(env, body.access_token);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const uid = user.id;
      // Cuentas web gratis en serie: solo canjea un correo confirmado y una
      // cuenta con unos dias de antiguedad (datos de Supabase Auth).
      if (!user.email_confirmed_at) return json(request, { error: 'email_unconfirmed', detail: 'Confirma tu correo antes de canjear' }, 403);
      if (!(Date.now() - Date.parse(user.created_at || '') >= WEB_REDEEM_MIN_DIAS * 86400000)) {
        return json(request, { error: 'account_too_new', detail: `Tu cuenta debe tener al menos ${WEB_REDEEM_MIN_DIAS} días para canjear` }, 403);
      }
      const wallet = String(body.wallet_sol || '').trim();
      const dq = Math.floor(+body.dq_amount || 0);

      if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet)) return json(request, { error: 'bad_wallet', detail: 'Dirección Solana inválida' }, 400);
      if (dq < DQ_MIN_REDEEM) return json(request, { error: 'below_minimum', detail: `Mínimo ${DQ_MIN_REDEEM.toLocaleString()} DQ` }, 400);
      if (dq % DQ_PER_DUENDE !== 0) return json(request, { error: 'bad_amount', detail: `Múltiplos de ${DQ_PER_DUENDE} DQ` }, 400);

      const open = await supabaseQuery(env, `redemptions?user_id=eq.${uid}&status=eq.pending&select=id&limit=1`);
      if (Array.isArray(open) && open.length > 0) return json(request, { error: 'already_pending', detail: 'Ya tienes un canje pendiente' }, 409);

      const rpc = await supabaseQuery(env, 'rpc/redeem_dq_web', { method: 'POST', body: { p_user_id: uid, p_dq: dq } });
      const newBalance = Number(Array.isArray(rpc) ? rpc[0] : rpc);
      if (!Number.isFinite(newBalance) || newBalance < 0) {
        const profiles = await supabaseQuery(env, `profiles?id=eq.${uid}&select=dq_redeemable`);
        const balance = Number(profiles?.[0]?.dq_redeemable || 0);
        return json(request, { error: 'insufficient', detail: `Saldo canjeable: ${balance.toLocaleString()} DQ`, balance }, 400);
      }

      const duende = dq / DQ_PER_DUENDE;
      const profiles = await supabaseQuery(env, `profiles?id=eq.${uid}&select=username`);
      await supabaseQuery(env, 'redemptions', {
        method: 'POST',
        body: { user_id: uid, username: profiles?.[0]?.username || '', wallet_sol: wallet, dq_amount: dq, duende_amount: duende, status: 'pending' },
      });
      return json(request, { success: true, duende, dq, new_balance: newBalance });
    }

    if (action === 'web_my_data') {
      const user = await verifySupabaseUser(env, body.access_token);
      if (!user?.id) return json(request, { error: 'auth_failed' }, 401);
      const profiles = await supabaseQuery(env, `profiles?id=eq.${user.id}&select=dq_redeemable&limit=1`);
      return json(request, { success: true, dq_redeemable: Number(profiles?.[0]?.dq_redeemable || 0) });
    }

    return json(request, { error: 'unknown_action' }, 400);
  } catch (err) {
    console.error('[Wallet API]', err);
    return json(context.request, { error: 'server_error' }, 500);
  }
}

async function onRequestOptions(context) {
  return new Response('', { headers: corsHeaders(context.request) });
}

export default { onRequestPost, onRequestOptions };
