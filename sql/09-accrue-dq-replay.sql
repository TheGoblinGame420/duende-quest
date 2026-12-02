-- ═══════════════════════════════════════════════════════
-- 09 — accrue_dq sin repeticion: un ticket de partida solo se cobra una vez
--
-- Igual que accrue_dq_web (08-seguridad-oct.sql): la funcion recibe la hora de
-- inicio firmada de la partida (p_run_ts) y solo acredita si es mas nueva que
-- la ultima cobrada (profiles.dq_last_run_ts).
--
-- ORDEN: ejecutar ANTES de publicar el codigo nuevo. wallet.js ya manda
-- p_run_ts; sin esta funcion PostgREST responde 404 y se acreditan 0 DQ.
-- Ejecutarlo antes no estorba: la version de 4 parametros sigue existiendo y
-- el codigo publicado la sigue usando.
--
-- Idempotente: se puede ejecutar mas de una vez.
-- ═══════════════════════════════════════════════════════

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS dq_last_run_ts BIGINT DEFAULT 0;

CREATE OR REPLACE FUNCTION public.accrue_dq(
  p_tg_id TEXT, p_amount INTEGER, p_day TEXT, p_daily_cap INTEGER, p_run_ts BIGINT
) RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_used    INTEGER;
  v_last    BIGINT;
  v_granted INTEGER;
BEGIN
  IF p_amount <= 0 THEN RETURN 0; END IF;
  IF p_run_ts IS NULL THEN RETURN 0; END IF;   -- con NULL la guarda de abajo no saltaria

  SELECT CASE WHEN dq_earn_day = p_day THEN COALESCE(dq_earn_today, 0) ELSE 0 END,
         COALESCE(dq_last_run_ts, 0)
    INTO v_used, v_last
    FROM public.profiles WHERE telegram_id = p_tg_id FOR UPDATE;

  IF NOT FOUND THEN RETURN 0; END IF;
  IF p_run_ts <= v_last THEN RETURN 0; END IF;   -- ticket ya usado

  v_granted := LEAST(p_amount, GREATEST(0, p_daily_cap - v_used));

  -- El ticket se gasta aunque hoy ya no quede tope.
  UPDATE public.profiles
     SET dq_redeemable  = COALESCE(dq_redeemable, 0) + v_granted,
         dq_earn_today  = v_used + v_granted,
         dq_earn_day    = p_day,
         dq_last_run_ts = p_run_ts
   WHERE telegram_id = p_tg_id;

  RETURN v_granted;
END $$;

REVOKE EXECUTE ON FUNCTION public.accrue_dq(TEXT, INTEGER, TEXT, INTEGER, BIGINT) FROM anon, authenticated, PUBLIC;

-- Que PostgREST vea ya la firma nueva
NOTIFY pgrst, 'reload schema';


-- ── A MANO, DESPUES de publicar y comprobar que una partida acredita DQ ──
-- La firma vieja de 4 parametros no tiene guarda contra repeticion. Cuando no
-- quede ningun llamador (hoy solo llama functions/api/wallet.js, ya con
-- p_run_ts), borrala:
--   DROP FUNCTION IF EXISTS public.accrue_dq(TEXT, INTEGER, TEXT, INTEGER);
--   NOTIFY pgrst, 'reload schema';
-- No vuelvas a ejecutar despues 01-blindaje.sql ni redeemable-balance.sql: la
-- recrean. Si hay que volver al codigo anterior, hace falta la de 4.


-- ── COMPROBACIONES ──
-- 1) Debe salir una fila con pronargs = 5 y prosecdef = true. (Hasta el DROP
--    de arriba sale tambien la vieja, con pronargs = 4.)
SELECT proname, pronargs, prosecdef, proconfig FROM pg_proc
 WHERE pronamespace = 'public'::regnamespace AND proname = 'accrue_dq'
 ORDER BY pronargs DESC;
-- 2) Debe devolver false, false, true.
SELECT has_function_privilege('anon',          'public.accrue_dq(text,integer,text,integer,bigint)', 'EXECUTE'),
       has_function_privilege('authenticated', 'public.accrue_dq(text,integer,text,integer,bigint)', 'EXECUTE'),
       has_function_privilege('service_role',  'public.accrue_dq(text,integer,text,integer,bigint)', 'EXECUTE');
-- 3) Repeticion, sin dejar rastro. Cambia TU_TELEGRAM_ID y ejecuta las cuatro
--    lineas juntas: el primero da 1 y el segundo, con el mismo p_run_ts, 0.
--   BEGIN;
--   SELECT public.accrue_dq('TU_TELEGRAM_ID', 1, 'prueba', 100, 9999999999999);
--   SELECT public.accrue_dq('TU_TELEGRAM_ID', 1, 'prueba', 100, 9999999999999);
--   ROLLBACK;
