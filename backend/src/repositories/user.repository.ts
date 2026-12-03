import { query, queryOne, execute } from '../config/db.js';
import { UserRow, UserBalanceRow } from '../types/db.types.js';
import { RowDataPacket } from 'mysql2';

export class UserRepository {
  static async findById(id: number): Promise<UserRow | null> {
    return queryOne<RowDataPacket>(`SELECT * FROM users WHERE id = ?`, [id]) as Promise<UserRow | null>;
  }

  static async findByMobile(mobile: string): Promise<UserRow | null> {
    const trimmed = mobile.trim();
    const cleanDigits = trimmed.replace(/\D/g, '');
    const variants = new Set<string>();
    if (trimmed) {
      variants.add(trimmed);
      if (trimmed.startsWith('+')) {
        variants.add(trimmed.slice(1));
      } else {
        variants.add(`+${trimmed}`);
      }
    }

    // Handle common 10-digit Indian & international numbers interchangeably
    if (cleanDigits.length === 10) {
      variants.add(cleanDigits);
      variants.add(`+91${cleanDigits}`);
      variants.add(`91${cleanDigits}`);
    } else if (cleanDigits.length > 10 && cleanDigits.startsWith('91')) {
      variants.add(cleanDigits.slice(2));
      variants.add(`+${cleanDigits}`);
      variants.add(cleanDigits);
    }

    const arr = Array.from(variants);
    const placeholders = arr.map(() => '?').join(', ');
    return queryOne<RowDataPacket>(
      `SELECT * FROM users WHERE mobile IN (${placeholders}) LIMIT 1`,
      arr
    ) as Promise<UserRow | null>;
  }

  static async findByReferralCode(code: string): Promise<UserRow | null> {
    return queryOne<RowDataPacket>(`SELECT * FROM users WHERE referral_code = ?`, [code]) as Promise<UserRow | null>;
  }

  static async findByUsername(username: string): Promise<UserRow | null> {
    const trimmed = username.trim().toLowerCase();
    return queryOne<RowDataPacket>(
      `SELECT * FROM users WHERE LOWER(username) = ? LIMIT 1`,
      [trimmed]
    ) as Promise<UserRow | null>;
  }

  static async findByEmail(email: string): Promise<UserRow | null> {
    const trimmed = email.trim().toLowerCase();
    return queryOne<RowDataPacket>(
      `SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1`,
      [trimmed]
    ) as Promise<UserRow | null>;
  }

  static async findByUsernameOrEmail(identifier: string): Promise<UserRow | null> {
    const trimmed = identifier.trim().toLowerCase();
    // Check username or email
    const byUserOrEmail = await queryOne<RowDataPacket>(
      `SELECT * FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1`,
      [trimmed, trimmed]
    );
    if (byUserOrEmail) return byUserOrEmail as UserRow;

    // Fallback: check mobile if user entered their phone number
    return await this.findByMobile(identifier);
  }

  static async getAvailableUsernameSuggestions(rawBase: string): Promise<string[]> {
    const cleanBase = rawBase
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 18) || 'user';

    const currentYear = new Date().getFullYear();
    const candidatePool = [
      `${cleanBase}_pro`,
      `${cleanBase}_ai`,
      `${cleanBase}_trader`,
      `${cleanBase}${Math.floor(100 + Math.random() * 899)}`,
      `the_${cleanBase}`,
      `${cleanBase}_${currentYear}`,
      `${cleanBase}x`,
      `${cleanBase}_official`,
    ];

    const placeholders = candidatePool.map(() => '?').join(', ');
    const existing = await query<RowDataPacket>(
      `SELECT LOWER(username) as username FROM users WHERE LOWER(username) IN (${placeholders})`,
      candidatePool
    );
    const existingSet = new Set(existing.map((r) => r.username.toLowerCase()));

    const available = candidatePool.filter((c) => !existingSet.has(c.toLowerCase()));
    return available.slice(0, 4);
  }

  static async create(data: {
    uuid: string;
    username: string;
    mobile: string;
    email: string;
    name: string;
    passwordHash: string;
    pinHash: string;
    referralCode: string;
    referredById?: number | null;
  }): Promise<number> {
    const res = await execute(
      `INSERT INTO users (
        uuid, username, mobile, email, name, password_hash, pin_hash, referral_code, referred_by_id, kyc_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'APPROVED')`,
      [
        data.uuid,
        data.username.trim().toLowerCase(),
        data.mobile,
        data.email.trim().toLowerCase(),
        data.name,
        data.passwordHash,
        data.pinHash,
        data.referralCode,
        data.referredById || null,
      ]
    );

    const userId = res.insertId;

    // Initialize balance row
    await execute(
      `INSERT INTO user_balances (user_id, available_balance, reserved_balance, total_deposited)
       VALUES (?, 0.0000, 0.0000, 0.0000)`,
      [userId]
    );

    return userId;
  }

  static async getBalance(userId: number): Promise<UserBalanceRow | null> {
    return queryOne<RowDataPacket>(`SELECT * FROM user_balances WHERE user_id = ?`, [userId]) as Promise<UserBalanceRow | null>;
  }

  static async updatePassword(userId: number, passwordHash: string): Promise<void> {
    await execute(`UPDATE users SET password_hash = ? WHERE id = ?`, [passwordHash, userId]);
  }

  static async updatePin(userId: number, pinHash: string): Promise<void> {
    await execute(`UPDATE users SET pin_hash = ? WHERE id = ?`, [pinHash, userId]);
  }

  static async updateKycStatus(userId: number, status: string): Promise<void> {
    await execute(`UPDATE users SET kyc_status = ? WHERE id = ?`, [status, userId]);
  }

  static async updateAccountStatus(userId: number, status: string): Promise<void> {
    await execute(`UPDATE users SET account_status = ? WHERE id = ?`, [status, userId]);
  }

  static async getAllUsers(params: {
    search?: string;
    kycStatus?: string;
    accountStatus?: string;
    page?: number;
    limit?: number;
  }): Promise<{ users: any[]; total: number }> {
    const page = params.page || 1;
    const limit = params.limit || 15;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.search) {
      whereClause += ' AND (u.name LIKE ? OR u.mobile LIKE ? OR u.email LIKE ? OR u.referral_code LIKE ?)';
      const s = `%${params.search}%`;
      queryParams.push(s, s, s, s);
    }

    if (params.kycStatus) {
      whereClause += ' AND u.kyc_status = ?';
      queryParams.push(params.kycStatus);
    }

    if (params.accountStatus) {
      whereClause += ' AND u.account_status = ?';
      queryParams.push(params.accountStatus);
    }

    const [countRes, users] = await Promise.all([
      queryOne<RowDataPacket>(
        `SELECT COUNT(*) as count FROM users u ${whereClause}`,
        queryParams
      ),
      query<RowDataPacket>(
        `SELECT u.id, u.uuid, u.name, u.avatar_url, u.mobile, u.email, u.referral_code, u.kyc_status,
                u.account_status, u.created_at,
                b.available_balance, b.reserved_balance, b.total_deposited, b.total_withdrawn,
                (SELECT COUNT(*) FROM battle_participants bp WHERE bp.user_id = u.id) as battle_count
         FROM users u
         LEFT JOIN user_balances b ON b.user_id = u.id
         ${whereClause}
         ORDER BY u.created_at DESC
         LIMIT ? OFFSET ?`,
        [...queryParams, limit, offset]
      ),
    ]);

    const total = Number(countRes?.count || 0);
    return { users, total };
  }
}
