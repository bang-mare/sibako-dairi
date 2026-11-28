-- Menyimpan satu entri baru ke jejak audit aktivitas.
INSERT INTO audit_logs (
  id, timestamp, actor_id, actor_name, actor_role, action, collection, target_id, summary
)
VALUES ($1, COALESCE($2::TIMESTAMPTZ, NOW()), $3, $4, $5, $6, $7, $8, $9);
