# SQL viejos: NO ejecutar

Archivados en la v498 (17-dic-2026). Crean políticas abiertas (`USING (true)` / `WITH CHECK (true)`)
o funciones `SECURITY DEFINER` sin `search_path`. Si se volvieran a ejecutar después del blindaje,
**deshacen** lo que arreglaron `01-blindaje.sql`, `security-hardening.sql` y `05-auditoria-oct.sql`
(riesgos V8 y V10 de `CLAUDE.md`).

Se guardan solo como historia del esquema. Para el estado real de la base: `sql/00-diagnostico.sql`
(solo lectura). Lo que se ejecuta va numerado en `sql/` (01 a 10, en orden).
