-- Mengambil 1000 catatan jejak audit terbaru.
SELECT
  id,
  timestamp,
  actor_id AS "actorId",
  actor_name AS "actorName",
  actor_role AS "actorRole",
  action,
  collection,
  target_id AS "targetId",
  summary
FROM audit_logs
ORDER BY timestamp DESC
LIMIT 1000;
