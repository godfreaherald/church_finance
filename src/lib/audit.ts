import { exec, pool, type Q } from './db';

export async function audit(
  userId: number | null,
  action: string,
  entity: string,
  entityId: number | null,
  details: string,
  db: Q = pool,
) {
  await exec('INSERT INTO audit_log (user_id, action, entity, entity_id, details) VALUES (?, ?, ?, ?, ?)', [
    userId,
    action,
    entity,
    entityId,
    details.slice(0, 500),
  ], db);
}
