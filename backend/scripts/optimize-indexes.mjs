import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const {
  DB_HOST = '127.0.0.1',
  DB_PORT = 3306,
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'invest_platform_db',
} = process.env;

const indexesToAdd = [
  { table: 'financial_ledger', name: 'idx_ledger_user_created', columns: 'user_id, created_at DESC' },
  { table: 'investment_orders', name: 'idx_order_user_created', columns: 'user_id, created_at DESC' },
  { table: 'investment_orders', name: 'idx_order_status_created', columns: 'status, created_at DESC' },
  { table: 'deposit_requests', name: 'idx_dep_user_created', columns: 'user_id, created_at DESC' },
  { table: 'deposit_requests', name: 'idx_dep_status_created', columns: 'status, created_at DESC' },
  { table: 'withdrawal_requests', name: 'idx_with_user_created', columns: 'user_id, created_at DESC' },
  { table: 'withdrawal_requests', name: 'idx_with_status_created', columns: 'status, created_at DESC' },
  { table: 'notifications', name: 'idx_notif_user_unread', columns: 'user_id, is_read, created_at DESC' },
  { table: 'announcements', name: 'idx_ann_active_created', columns: 'is_active, show_popup, created_at DESC' },
];

async function run() {
  console.log(`Connecting to ${DB_HOST}:${DB_PORT}/${DB_NAME}...`);
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });

  for (const idx of indexesToAdd) {
    try {
      // Check if index already exists
      const [existing] = await conn.query(
        `SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?`,
        [DB_NAME, idx.table, idx.name]
      );

      if (existing.length === 0) {
        console.log(`Adding index ${idx.name} on ${idx.table} (${idx.columns})...`);
        await conn.query(`ALTER TABLE \`${idx.table}\` ADD INDEX \`${idx.name}\` (${idx.columns})`);
        console.log(`✅ Index ${idx.name} created!`);
      } else {
        console.log(`⚡ Index ${idx.name} already exists on ${idx.table}.`);
      }
    } catch (err) {
      console.warn(`Could not add index ${idx.name} on ${idx.table}:`, err.message);
    }
  }

  await conn.end();
  console.log('Database index optimization completed successfully.');
}

run().catch((err) => {
  console.error('Optimization error:', err);
  process.exit(1);
});
