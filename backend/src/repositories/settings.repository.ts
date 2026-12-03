import { query, queryOne, execute } from '../config/db.js';
import { RowDataPacket } from 'mysql2';

// In-Memory Settings Cache with 60s TTL to eliminate redundant DB roundtrips
let cachedSettingsMap: Record<string, string> | null = null;
let cacheExpiryTime = 0;
const CACHE_TTL_MS = 60 * 1000;

export class SettingsRepository {
  private static async loadCacheIfNeeded(): Promise<Record<string, string>> {
    const now = Date.now();
    if (cachedSettingsMap && now < cacheExpiryTime) {
      return cachedSettingsMap;
    }

    const rows = await query<RowDataPacket>(
      `SELECT setting_key, setting_value FROM application_settings`
    );
    const map: Record<string, string> = {};
    for (const r of rows) {
      map[(r as any).setting_key] = (r as any).setting_value;
    }
    cachedSettingsMap = map;
    cacheExpiryTime = now + CACHE_TTL_MS;
    return cachedSettingsMap;
  }

  static invalidateCache(): void {
    cachedSettingsMap = null;
    cacheExpiryTime = 0;
  }

  static async getAllSettings(): Promise<any[]> {
    return query<RowDataPacket>(`SELECT * FROM application_settings ORDER BY category, id`);
  }

  static async getPublicSettings(): Promise<Record<string, string>> {
    const rows = await query<RowDataPacket>(
      `SELECT setting_key, setting_value FROM application_settings WHERE is_public = 1`
    );
    const map: Record<string, string> = {};
    for (const r of rows) {
      map[(r as any).setting_key] = (r as any).setting_value;
    }
    return map;
  }

  static async getByKey(key: string): Promise<string | null> {
    const cache = await this.loadCacheIfNeeded();
    if (key in cache) {
      return cache[key];
    }
    // Fallback direct query if not in cache
    const res = await queryOne<RowDataPacket>(
      `SELECT setting_value FROM application_settings WHERE setting_key = ?`,
      [key]
    );
    const val = (res as any)?.setting_value || null;
    if (val !== null) {
      cache[key] = val;
    }
    return val;
  }

  static async updateSetting(key: string, value: string, category: string = 'general'): Promise<void> {
    await execute(
      `INSERT INTO application_settings (setting_key, setting_value, category)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [key, String(value ?? ''), category]
    );
    this.invalidateCache();
  }

  static async updateBatch(settings: Record<string, string>): Promise<void> {
    for (const [key, val] of Object.entries(settings)) {
      let category = 'general';
      if (key.startsWith('game_')) category = 'games';
      else if (key.startsWith('upi_') || key.startsWith('min_dep') || key.startsWith('max_dep') || key.startsWith('qr_')) category = 'payment';
      else if (key.startsWith('min_with') || key.startsWith('max_with') || key.startsWith('withdrawal_')) category = 'withdrawal';
      else if (key.startsWith('referral_')) category = 'referral';
      else if (key.startsWith('session_') || key.startsWith('max_login_') || key.startsWith('mfa_')) category = 'security';

      await execute(
        `INSERT INTO application_settings (setting_key, setting_value, category)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, String(val ?? ''), category]
      );
    }
    this.invalidateCache();
  }
}

