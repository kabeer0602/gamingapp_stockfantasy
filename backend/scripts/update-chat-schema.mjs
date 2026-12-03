import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'invest_platform_db',
  });

  try {
    const [cols] = await connection.query('DESCRIBE chat_messages');
    const colNames = cols.map((c) => c.Field);
    
    if (!colNames.includes('message_type')) {
      await connection.query("ALTER TABLE chat_messages ADD COLUMN message_type VARCHAR(20) NOT NULL DEFAULT 'text'");
      console.log('Added message_type column');
    } else {
      console.log('message_type already exists');
    }

    if (!colNames.includes('media_url')) {
      await connection.query("ALTER TABLE chat_messages ADD COLUMN media_url LONGTEXT NULL");
      console.log('Added media_url column');
    } else {
      console.log('media_url already exists');
    }

    console.log('Schema migration completed successfully');
  } catch (err) {
    console.error('Migration error:', err);
  } finally {
    await connection.end();
  }
}

run();
