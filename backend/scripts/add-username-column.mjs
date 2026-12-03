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

async function migrate() {
  console.log(`Connecting to ${DB_NAME} to add username and unique email...`);
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });

  try {
    // 1. Check if username column exists
    const [cols] = await conn.query(`SHOW COLUMNS FROM users LIKE 'username'`);
    if (cols.length === 0) {
      console.log('Adding username column to users table...');
      await conn.query(`ALTER TABLE users ADD COLUMN username VARCHAR(50) NULL AFTER uuid`);
    } else {
      console.log('username column already exists.');
    }

    // 2. Populate usernames for existing users who have null/empty username
    const [users] = await conn.query(`SELECT id, name, email FROM users WHERE username IS NULL OR username = ''`);
    console.log(`Found ${users.length} users needing usernames.`);

    for (const u of users) {
      let baseUsername = u.name
        ? u.name.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '')
        : 'user';
      if (!baseUsername || baseUsername.length < 3) baseUsername = `user_${u.id}`;

      let candidate = baseUsername;
      let counter = 1;

      while (true) {
        const [existing] = await conn.query(`SELECT id FROM users WHERE username = ? AND id != ?`, [candidate, u.id]);
        if (existing.length === 0) break;
        candidate = `${baseUsername}_${counter++}`;
      }

      await conn.query(`UPDATE users SET username = ? WHERE id = ?`, [candidate, u.id]);
      console.log(`Assigned username '${candidate}' to user id ${u.id} (${u.name})`);
    }

    // 3. Ensure username column is NOT NULL and UNIQUE
    try {
      await conn.query(`ALTER TABLE users MODIFY COLUMN username VARCHAR(50) NOT NULL`);
      console.log('Set username to NOT NULL.');
    } catch (e) {
      console.log('Note on username NOT NULL:', e.message);
    }

    // 4. Add unique index on username
    try {
      await conn.query(`ALTER TABLE users ADD UNIQUE KEY idx_user_username (username)`);
      console.log('Added UNIQUE index idx_user_username.');
    } catch (e) {
      console.log('Index idx_user_username note:', e.message);
    }

    // 5. Add unique index on email if not present
    try {
      await conn.query(`ALTER TABLE users ADD UNIQUE KEY idx_user_email (email)`);
      console.log('Added UNIQUE index idx_user_email.');
    } catch (e) {
      console.log('Index idx_user_email note:', e.message);
    }

    console.log('Migration completed successfully!');
  } finally {
    await conn.end();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
