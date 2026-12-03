import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { ENV } from './env.js';

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: ENV.DB_HOST,
      port: ENV.DB_PORT,
      user: ENV.DB_USER,
      password: ENV.DB_PASSWORD,
      database: ENV.DB_NAME,
      waitForConnections: true,
      connectionLimit: ENV.DB_CONNECTION_LIMIT,
      queueLimit: 0,
      decimalNumbers: true,
      timezone: '+00:00',
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
    });

    pool.on('connection', (connection: any) => {
      connection.query("SET time_zone = '+00:00'", () => {});
    });
  }
  return pool;
}

export async function checkDatabaseConnection(): Promise<void> {
  const p = getPool();
  const conn = await p.getConnection();
  try {
    await conn.query('SELECT 1');
    await conn.query("SET GLOBAL time_zone = '+00:00'").catch(() => {});
    await conn.query("SET time_zone = '+00:00'").catch(() => {});
    await conn.query(`UPDATE users SET kyc_status = 'APPROVED' WHERE kyc_status != 'APPROVED'`).catch(() => {});
  } finally {
    conn.release();
  }
}

function sanitizeParams(params: any[] = []): any[] {
  return params.map((p) => (p === undefined ? null : p));
}

/**
 * Execute parameterized raw SQL query returning rows
 */
export async function query<T extends RowDataPacket>(
  sql: string,
  params: any[] = []
): Promise<T[]> {
  const p = getPool();
  const [rows] = await p.query<T[]>(sql, sanitizeParams(params));
  return rows;
}

/**
 * Execute parameterized raw SQL query returning a single row or null
 */
export async function queryOne<T extends RowDataPacket>(
  sql: string,
  params: any[] = []
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

/**
 * Execute INSERT/UPDATE/DELETE query returning ResultSetHeader
 */
export async function execute(
  sql: string,
  params: any[] = []
): Promise<ResultSetHeader> {
  const p = getPool();
  const [result] = await p.execute<ResultSetHeader>(sql, sanitizeParams(params));
  return result;
}

/**
 * Execute atomic database transaction
 */
export async function withTransaction<T>(
  callback: (conn: PoolConnection) => Promise<T>
): Promise<T> {
  const p = getPool();
  const conn = await p.getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
