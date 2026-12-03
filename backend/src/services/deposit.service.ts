import { DepositRepository } from '../repositories/deposit.repository.js';
import { generateReference } from '../utils/reference.js';
import { ApiError } from '../utils/api-error.js';
import { randomUUID } from 'crypto';

export class DepositService {
  static async submitDeposit(params: {
    userId: number;
    amount: number;
    upiTransactionId: string;
    screenshotUrl?: string;
  }) {
    const cleanUpi = params.upiTransactionId.trim();
    const existing = await DepositRepository.findByUpiTransactionId(cleanUpi);
    if (existing) {
      throw ApiError.badRequest(`Transaction reference '${cleanUpi}' has already been submitted. Duplicate submissions are not allowed.`);
    }

    const requestNumber = generateReference('DEP');
    const depositId = await DepositRepository.create({
      uuid: randomUUID(),
      requestNumber,
      userId: params.userId,
      amount: params.amount,
      paymentMethod: 'UPI',
      upiTransactionId: cleanUpi,
      screenshotPath: params.screenshotUrl,
    });

    return {
      depositId,
      requestNumber,
      amount: params.amount,
      status: 'SUBMITTED',
    };
  }

  static async reviewDeposit(
    depositId: number,
    adminId: number,
    adminName: string,
    action: 'APPROVED' | 'REJECTED',
    rejectionReason?: string
  ) {
    if (action === 'APPROVED') {
      const ok = await DepositRepository.approveDepositAtomic(depositId, adminId, adminName);
      if (!ok) {
        throw ApiError.badRequest('This deposit was already reviewed or approved previously.');
      }
    } else {
      if (!rejectionReason || !rejectionReason.trim()) {
        throw ApiError.badRequest('A valid reason must be provided when rejecting a deposit request.');
      }
      await DepositRepository.rejectDeposit(depositId, adminId, adminName, rejectionReason.trim());
    }
  }
}
