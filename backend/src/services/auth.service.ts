import { UserRepository } from '../repositories/user.repository.js';
import { AdminRepository } from '../repositories/admin.repository.js';
import { hashPassword, verifyPassword, hashPin, verifyPin } from '../utils/password.js';
import { signUserToken, signAdminToken, UserTokenPayload, AdminTokenPayload } from '../utils/jwt.js';
import { generateReferralCode } from '../utils/reference.js';
import { ApiError } from '../utils/api-error.js';
import { randomUUID } from 'crypto';

export class AuthService {
  static async registerUser(data: {
    username: string;
    mobile: string;
    name: string;
    email: string;
    password: string;
    pin: string;
    referralCode?: string;
  }) {
    const cleanUsername = data.username.trim().toLowerCase();

    // 1. Check if username is already taken and provide smart suggestions
    const existingUsername = await UserRepository.findByUsername(cleanUsername);
    if (existingUsername) {
      const suggestions = await UserRepository.getAvailableUsernameSuggestions(cleanUsername);
      const err = ApiError.badRequest(`Username '@${cleanUsername}' is already taken.`);
      (err as any).suggestions = suggestions;
      (err as any).usernameTaken = true;
      throw err;
    }

    // 2. Check if email is already registered
    const cleanEmail = data.email.trim().toLowerCase();
    const existingEmail = await UserRepository.findByEmail(cleanEmail);
    if (existingEmail) {
      throw ApiError.badRequest('An account with this email address is already registered.');
    }

    // 3. Format & validate mobile
    let mobileToSave = data.mobile.trim();
    if (!mobileToSave.startsWith('+')) {
      const digitsOnly = mobileToSave.replace(/\D/g, '');
      if (digitsOnly.length === 10) {
        mobileToSave = `+91${digitsOnly}`;
      } else if (digitsOnly.length > 0) {
        mobileToSave = `+${digitsOnly}`;
      }
    }

    const existingMobile = await UserRepository.findByMobile(mobileToSave);
    if (existingMobile) {
      throw ApiError.badRequest('A user with this mobile number is already registered.');
    }

    let referredById: number | null = null;
    if (data.referralCode && data.referralCode.trim()) {
      const referrer = await UserRepository.findByReferralCode(data.referralCode.trim().toUpperCase());
      if (referrer) {
        referredById = referrer.id;
      }
    }

    const passwordHash = await hashPassword(data.password);
    const pinHash = await hashPin(data.pin);
    const newReferralCode = generateReferralCode(data.name);

    const userId = await UserRepository.create({
      uuid: randomUUID(),
      username: cleanUsername,
      mobile: mobileToSave,
      email: cleanEmail,
      name: data.name,
      passwordHash,
      pinHash,
      referralCode: newReferralCode,
      referredById,
    });

    const user = await UserRepository.findById(userId);
    if (!user) throw ApiError.internal('User creation failed');

    const tokenPayload: UserTokenPayload = {
      userId: user.id,
      uuid: user.uuid,
      username: user.username,
      email: user.email,
      mobile: user.mobile,
      role: 'USER',
      accountStatus: user.account_status,
    };
    const token = signUserToken(tokenPayload);

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        mobile: user.mobile,
        email: user.email,
        referralCode: user.referral_code,
        kycStatus: 'APPROVED',
        accountStatus: user.account_status,
      },
    };
  }

  static async loginUser(identifier: string, plainPassword: string) {
    const user = await UserRepository.findByUsernameOrEmail(identifier);
    if (!user) {
      throw ApiError.unauthorized('Invalid username, email, or password');
    }

    if (user.account_status === 'SUSPENDED') {
      throw ApiError.forbidden('Your account has been suspended. Please contact support.');
    }

    const isMatch = await verifyPassword(plainPassword, user.password_hash);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid username, email, or password');
    }

    const tokenPayload: UserTokenPayload = {
      userId: user.id,
      uuid: user.uuid,
      username: user.username,
      email: user.email,
      mobile: user.mobile,
      role: 'USER',
      accountStatus: user.account_status,
    };
    const token = signUserToken(tokenPayload);

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        mobile: user.mobile,
        email: user.email,
        referralCode: user.referral_code,
        kycStatus: 'APPROVED',
        accountStatus: user.account_status,
      },
    };
  }

  static async loginAdmin(identifier: string, plainPassword: string) {
    const admin = await AdminRepository.findByUsernameOrEmail(identifier);
    if (!admin) {
      throw ApiError.unauthorized('Invalid credentials or inactive administrator account');
    }

    const isMatch = await verifyPassword(plainPassword, admin.password_hash);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid credentials');
    }

    const tokenPayload: AdminTokenPayload = {
      adminId: admin.id,
      uuid: admin.uuid,
      username: admin.username,
      email: admin.email,
      role: admin.role,
    };
    const token = signAdminToken(tokenPayload);

    return {
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        username: admin.username,
        email: admin.email,
        role: admin.role,
      },
    };
  }

  static async changePassword(userId: number, currentPass: string, newPass: string) {
    const user = await UserRepository.findById(userId);
    if (!user) throw ApiError.notFound('User not found');

    const isMatch = await verifyPassword(currentPass, user.password_hash);
    if (!isMatch) throw ApiError.badRequest('Current password does not match');

    const newHash = await hashPassword(newPass);
    await UserRepository.updatePassword(userId, newHash);
  }

  static async changePin(userId: number, accountPassword: string, newPin: string) {
    const user = await UserRepository.findById(userId);
    if (!user) throw ApiError.notFound('User not found');

    const isMatch = await verifyPassword(accountPassword, user.password_hash);
    if (!isMatch) throw ApiError.badRequest('Account password verification failed');

    const newPinHash = await hashPin(newPin);
    await UserRepository.updatePin(userId, newPinHash);
  }
}
