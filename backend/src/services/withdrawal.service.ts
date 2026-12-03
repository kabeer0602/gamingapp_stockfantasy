import { WithdrawalRepository } from '../repositories/withdrawal.repository.js';
import { BankRepository } from '../repositories/bank.repository.js';
import { UserRepository } from '../repositories/user.repository.js';
import { SettingsRepository } from '../repositories/settings.repository.js';
import { verifyPin } from '../utils/password.js';
import { generateReference } from '../utils/reference.js';
import { ApiError } from '../utils/api-error.js';
import { randomUUID } from 'crypto';

export class WithdrawalService {
  static async submitWithdrawal(params: {
    userId: number;
    bankAccountId: number;
    amount: number;
    pin: string;
  }) {
    const user = await UserRepository.findById(params.userId);
    if (!user) throw ApiError.notFound('User not found');
    if (user.account_status !== 'ACTIVE') throw ApiError.forbidden('Account is restricted');

    const isPinValid = await verifyPin(params.pin, user.pin_hash);
    if (!isPinValid) {
      throw ApiError.badRequest('Invalid financial PIN. Please enter your correct transaction PIN.');
    }

    const bankAccount = await BankRepository.findById(params.bankAccountId, params.userId);
    if (!bankAccount) {
      throw ApiError.notFound('Selected bank account not found or is inactive.');
    }

    const minWithSetting = await SettingsRepository.getByKey('min_withdrawal');
    const maxWithSetting = await SettingsRepository.getByKey('max_withdrawal');
    const flatFeeSetting = await SettingsRepository.getByKey('withdrawal_fee_flat');
    const pctFeeSetting = await SettingsRepository.getByKey('withdrawal_fee_pct');

    const minAmount = minWithSetting ? parseFloat(minWithSetting) : 500;
    const maxAmount = maxWithSetting ? parseFloat(maxWithSetting) : 100000;
    const flatFee = flatFeeSetting ? parseFloat(flatFeeSetting) : 15.0;
    const pctFee = pctFeeSetting ? parseFloat(pctFeeSetting) : 1.0;

    if (params.amount < minAmount) {
      throw ApiError.badRequest(`Minimum withdrawal amount is ₹${minAmount.toFixed(2)}.`);
    }
    if (params.amount > maxAmount) {
      throw ApiError.badRequest(`Maximum single withdrawal amount is ₹${maxAmount.toFixed(2)}.`);
    }

    const calculatedFee = Number((flatFee + (params.amount * pctFee) / 100).toFixed(2));
    const payableAmount = Number((params.amount - calculatedFee).toFixed(2));

    if (payableAmount <= 0) {
      throw ApiError.badRequest('Withdrawal amount after fee deduction must be greater than zero.');
    }

    const requestNumber = generateReference('WTH');
    const withdrawalId = await WithdrawalRepository.createWithdrawalAtomic({
      uuid: randomUUID(),
      requestNumber,
      userId: params.userId,
      bankAccountId: params.bankAccountId,
      requestedAmount: params.amount,
      feeAmount: calculatedFee,
      payableAmount,
    });

    return {
      withdrawalId,
      requestNumber,
      requestedAmount: params.amount,
      feeAmount: calculatedFee,
      payableAmount,
    };
  }

  static async reviewWithdrawal(params: {
    withdrawalId: number;
    adminId: number;
    adminName: string;
    action: 'PAID' | 'REJECTED';
    payoutReference?: string;
    rejectionReason?: string;
  }) {
    if (params.action === 'PAID') {
      if (!params.payoutReference || !params.payoutReference.trim()) {
        throw ApiError.badRequest('A bank payment transfer reference (e.g. UTR / NEFT ref) is required to mark as PAID.');
      }
      await WithdrawalRepository.markAsPaidAtomic(
        params.withdrawalId,
        params.adminId,
        params.adminName,
        params.payoutReference.trim()
      );
    } else {
      if (!params.rejectionReason || !params.rejectionReason.trim()) {
        throw ApiError.badRequest('A rejection reason must be stated to restore the user balance.');
      }
      await WithdrawalRepository.rejectWithdrawalAtomic(
        params.withdrawalId,
        params.adminId,
        params.adminName,
        params.rejectionReason.trim()
      );
    }
  }
}
