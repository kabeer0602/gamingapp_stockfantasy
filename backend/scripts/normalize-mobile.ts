import { query, execute, getPool } from '../src/config/db.js';

async function main() {
  console.log('--- Inspecting and Normalizing User Mobile Numbers in Database ---');
  const users = (await query('SELECT id, mobile, name, email FROM users')) as any[];
  console.log(`Found ${users.length} users in database:`);

  for (const u of users) {
    console.log(`User ID ${u.id}: Name="${u.name}", Mobile="${u.mobile}"`);
    let raw = (u.mobile || '').trim();
    let normalized = raw;

    // Clean any spaces or dashes
    const digitsOnly = raw.replace(/\D/g, '');

    if (!raw.startsWith('+')) {
      if (digitsOnly.length === 10) {
        normalized = `+91${digitsOnly}`;
      } else if (digitsOnly.length > 10) {
        normalized = `+${digitsOnly}`;
      }
    }

    if (normalized !== raw) {
      console.log(`Updating User ID ${u.id}: "${raw}" -> "${normalized}"`);
      await execute('UPDATE users SET mobile = ? WHERE id = ?', [normalized, u.id]);
    }
  }

  // Also check admin_users
  const admins = (await query('SELECT id, username, mobile, name FROM admin_users')) as any[];
  console.log(`\nFound ${admins.length} admin accounts in database:`);
  for (const a of admins) {
    console.log(`Admin ID ${a.id}: Username="${a.username}", Mobile="${a.mobile}"`);
    let raw = (a.mobile || '').trim();
    if (raw && !raw.startsWith('+')) {
      const digitsOnly = raw.replace(/\D/g, '');
      const normalized = digitsOnly.length === 10 ? `+91${digitsOnly}` : `+${digitsOnly}`;
      if (normalized !== raw) {
        console.log(`Updating Admin ID ${a.id}: "${raw}" -> "${normalized}"`);
        await execute('UPDATE admin_users SET mobile = ? WHERE id = ?', [normalized, a.id]);
      }
    }
  }

  console.log('--- Finished checking and normalizing mobile numbers ---');
  await getPool().end();
  process.exit(0);
}

main().catch((err) => {
  console.error('Error normalizing mobiles:', err);
  process.exit(1);
});
