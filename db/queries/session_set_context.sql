-- Mengatur variabel konteks sesi PostgreSQL standar untuk penegakan RLS per transaksi.
SELECT
  set_config('app.current_user_id', COALESCE($1, ''), TRUE),
  set_config('app.current_role', COALESCE($2, 'belum'), TRUE),
  set_config('app.current_opd', COALESCE($3, ''), TRUE),
  set_config('app.current_nip', COALESCE($4, ''), TRUE);
