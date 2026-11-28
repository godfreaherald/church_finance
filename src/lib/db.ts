import mysql, { type Pool, type PoolConnection, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';

const g = globalThis as unknown as { __pool?: Pool };

function create(): Pool {
  return mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 4000),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === 'false' ? undefined : { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    connectionLimit: 5, // small pool: serverless functions each hold their own
    waitForConnections: true,
    enableKeepAlive: true,
    dateStrings: true, // DATE columns stay 'YYYY-MM-DD' strings, no timezone shifts
  });
}

export const pool: Pool = g.__pool ?? (g.__pool = create());
export type Q = Pool | PoolConnection;

export async function rows<T>(sql: string, params: unknown[] = [], db: Q = pool): Promise<T[]> {
  const [r] = await db.query<RowDataPacket[]>(sql, params);
  return r as unknown as T[];
}

export async function exec(sql: string, params: unknown[] = [], db: Q = pool): Promise<ResultSetHeader> {
  const [r] = await db.query<ResultSetHeader>(sql, params);
  return r;
}

export async function tx<T>(fn: (c: PoolConnection) => Promise<T>): Promise<T> {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const result = await fn(c);
    await c.commit();
    return result;
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}
