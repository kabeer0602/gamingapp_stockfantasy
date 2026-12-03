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

async function run() {
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });

  console.log('Connected to MySQL database.');

  await conn.query(`
    CREATE TABLE IF NOT EXISTS announcements (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(36) NOT NULL UNIQUE,
      title VARCHAR(200) NOT NULL,
      message TEXT NOT NULL,
      type VARCHAR(50) DEFAULT 'INFO',
      image_url VARCHAR(500) NULL,
      action_label VARCHAR(100) NULL,
      action_url VARCHAR(255) NULL,
      show_popup BOOLEAN DEFAULT TRUE,
      is_active BOOLEAN DEFAULT TRUE,
      target_audience VARCHAR(50) DEFAULT 'ALL',
      created_by_admin_id INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_announcement_active (is_active, show_popup)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  console.log('Announcements table created/verified.');

  await conn.query(`ALTER TABLE notifications MODIFY COLUMN type VARCHAR(50) DEFAULT 'INFO'`);
  console.log('Modified notifications.type to VARCHAR(50).');

  const [cols] = await conn.query('DESCRIBE notifications');
  const hasImg = cols.some((c) => c.Field === 'image_url');
  if (!hasImg) {
    await conn.query('ALTER TABLE notifications ADD COLUMN image_url VARCHAR(500) NULL AFTER link');
    console.log('Added image_url column to notifications table.');
  }

  await conn.end();
  console.log('Setup finished successfully.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
