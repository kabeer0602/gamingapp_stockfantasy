import { query, queryOne, execute, withTransaction } from '../config/db.js';
import { KycVerificationRow } from '../types/db.types.js';
import { RowDataPacket } from 'mysql2';
import { randomUUID } from 'crypto';

export class KycRepository {
  static async findByUserId(userId: number): Promise<KycVerificationRow | null> {
    return queryOne<RowDataPacket>(
      `SELECT k.*, a.name as reviewer_name
       FROM kyc_verifications k
       LEFT JOIN admin_users a ON a.id = k.reviewed_by_admin_id
       WHERE k.user_id = ?`,
      [userId]
    ) as Promise<KycVerificationRow | null>;
  }

  static async submitKyc(data: {
    userId: number;
    fullName: string;
    dob: string;
    address: string;
    docType: string;
    docNumber: string;
    frontImageUrl?: string;
    backImageUrl?: string;
  }): Promise<void> {
    await withTransaction(async (conn) => {
      await conn.query(
        `INSERT INTO kyc_verifications (
          uuid, user_id, full_name, dob, address, doc_type, doc_number,
          front_image_url, back_image_url, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')
        ON DUPLICATE KEY UPDATE
          full_name = VALUES(full_name),
          dob = VALUES(dob),
          address = VALUES(address),
          doc_type = VALUES(doc_type),
          doc_number = VALUES(doc_number),
          front_image_url = VALUES(front_image_url),
          back_image_url = VALUES(back_image_url),
          status = 'PENDING',
          rejection_reason = NULL,
          reviewed_by_admin_id = NULL,
          reviewed_at = NULL`,
        [
          randomUUID(),
          data.userId,
          data.fullName,
          data.dob,
          data.address,
          data.docType,
          data.docNumber,
          data.frontImageUrl || null,
          data.backImageUrl || null,
        ]
      );

      await conn.query(`UPDATE users SET kyc_status = 'PENDING' WHERE id = ?`, [data.userId]);
    });
  }

  static async getAllKycAdmin(params: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ submissions: KycVerificationRow[]; total: number }> {
    const page = params.page || 1;
    const limit = params.limit || 15;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.status) {
      where += ' AND k.status = ?';
      queryParams.push(params.status);
    }

    if (params.search) {
      where += ' AND (k.full_name LIKE ? OR k.doc_number LIKE ? OR u.mobile LIKE ?)';
      const s = `%${params.search}%`;
      queryParams.push(s, s, s);
    }

    const countRes = await queryOne<RowDataPacket>(
      `SELECT COUNT(*) as count
       FROM kyc_verifications k
       JOIN users u ON u.id = k.user_id
       ${where}`,
      queryParams
    );

    const total = Number(countRes?.count || 0);

    const submissions = await query<RowDataPacket>(
      `SELECT k.*, u.mobile as user_mobile, u.email as user_email, a.name as reviewer_name
       FROM kyc_verifications k
       JOIN users u ON u.id = k.user_id
       LEFT JOIN admin_users a ON a.id = k.reviewed_by_admin_id
       ${where}
       ORDER BY k.created_at DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    ) as KycVerificationRow[];

    return { submissions, total };
  }

  static async reviewKyc(
    kycId: number,
    adminId: number,
    adminName: string,
    decision: 'APPROVED' | 'REJECTED',
    rejectionReason?: string
  ): Promise<void> {
    await withTransaction(async (conn) => {
      const [rows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM kyc_verifications WHERE id = ?`,
        [kycId]
      );
      if (rows.length === 0) throw new Error('KYC submission not found');
      const kyc = rows[0];

      await conn.query(
        `UPDATE kyc_verifications
         SET status = ?, rejection_reason = ?, reviewed_by_admin_id = ?, reviewed_at = NOW()
         WHERE id = ?`,
        [decision, rejectionReason || null, adminId, kycId]
      );

      await conn.query(`UPDATE users SET kyc_status = ? WHERE id = ?`, [decision, kyc.user_id]);

      await conn.query(
        `INSERT INTO notifications (uuid, user_id, title, message, type, link)
         VALUES (?, ?, ?, ?, ?, '/kyc')`,
        [
          randomUUID(),
          kyc.user_id,
          decision === 'APPROVED' ? 'KYC Verified' : 'KYC Verification Rejected',
          decision === 'APPROVED'
            ? 'Your identity documents have been approved by the compliance team.'
            : `Your KYC documents could not be approved. Reason: ${rejectionReason || 'Documentation issue'}`,
          decision === 'APPROVED' ? 'SUCCESS' : 'DANGER',
        ]
      );

      await conn.query(
        `INSERT INTO admin_audit_logs (admin_id, admin_name, action, target_entity, target_id, details_json)
         VALUES (?, ?, 'REVIEW_KYC', 'KYC_VERIFICATION', ?, ?)`,
        [
          adminId,
          adminName,
          String(kycId),
          JSON.stringify({ decision, userId: kyc.user_id, reason: rejectionReason }),
        ]
      );
    });
  }
}
