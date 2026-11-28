import bcrypt from 'bcryptjs';
import { connect } from './_conn.mjs';

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD first.');
  process.exit(1);
}
if (ADMIN_PASSWORD.length < 10) {
  console.error('ADMIN_PASSWORD must be at least 10 characters.');
  process.exit(1);
}

const conn = await connect();
const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
const [r] = await conn.query(
  "INSERT IGNORE INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
  [ADMIN_NAME, ADMIN_EMAIL.toLowerCase(), hash],
);
console.log(r.affectedRows ? 'Admin created.' : 'An account with that email already exists; nothing changed.');
await conn.end();
