-- ═══════════════════════════════════════════════════════
-- 10 — Las tablas de dinero dejan de ser legibles con la clave publica (anon)
--
-- Segunda barrera: aunque alguien vuelva a crear una politica SELECT abierta
-- (los scripts viejos de sql/ lo hacen), anon ya no tiene el permiso.
--
-- ANTES de ejecutar: comprueba que el Worker tiene SUPABASE_SERVICE_KEY. Si
-- faltara, lib.js usa la clave anon y estas lecturas fallarian.
-- Solo quita SELECT a anon. El rol authenticated no cambia.
-- Si alguna tabla no existe, esa linea da error: comentala y repite.
-- ═══════════════════════════════════════════════════════

-- NO legible por el cliente: retiros con wallet e importe; los lee el Worker con la service role.
REVOKE SELECT ON public.withdrawal_requests FROM anon;

-- NO legible por el cliente: solo sirve al Worker para no acreditar dos veces un mismo pago TON.
REVOKE SELECT ON public.ton_credits FROM anon;

-- NO legible por el cliente: ordenes de pago en SOL; las crea y consulta /api/helius-verify.
REVOKE SELECT ON public.sol_orders FROM anon;

-- NO legible por el cliente: canjes con wallet de destino; el jugador los pide por /api/wallet.
REVOKE SELECT ON public.redemptions FROM anon;

-- NO legible por el cliente: relaciona telegram_id entre jugadores; la usa el bot con la service role.
REVOKE SELECT ON public.referrals FROM anon;

-- NO legible por el cliente: compras con Stars; el jugador ve las suyas por /api/wallet (my_data).
REVOKE SELECT ON public.stars_purchases FROM anon;

-- NO legible por el cliente: skins compradas; el jugador ve las suyas por /api/wallet (my_data).
REVOKE SELECT ON public.skin_purchases FROM anon;

-- NO legible por el cliente: staking con wallet e importe; el jugador ve el suyo por /api/wallet.
REVOKE SELECT ON public.ton_stakes FROM anon;


-- ── COMPROBACION ── Las 8 filas deben salir con anon_lee = false.
-- Si alguna sale true, el permiso viene de PUBLIC: REVOKE SELECT ON public.<tabla> FROM PUBLIC;
SELECT t AS tabla, has_any_column_privilege('anon', 'public.' || t, 'SELECT') AS anon_lee
  FROM unnest(ARRAY['withdrawal_requests','ton_credits','sol_orders','redemptions',
                    'referrals','stars_purchases','skin_purchases','ton_stakes']) AS t;
