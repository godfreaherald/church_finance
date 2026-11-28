import { readFileSync } from 'node:fs';
import { connect } from './_conn.mjs';

const sql = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8')
  .split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
const statements = sql.split(';').map((s) => s.trim()).filter(Boolean);

const conn = await connect();
for (const s of statements) {
  await conn.query(s);
}
console.log(`Applied ${statements.length} statements.`);
await conn.end();
