import { z } from 'zod';

export const RegisterSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username cannot exceed 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores (e.g. arjun_99)'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Valid email address is required'),
  mobile: z.string().min(10, 'Mobile number must be at least 10 digits').max(15),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(8),
  pin: z.string().regex(/^\d{4,6}$/, 'Financial PIN must be 4 to 6 numeric digits'),
  confirmPin: z.string(),
  referralCode: z.string().optional().or(z.literal('')),
  captchaResponse: z.string().optional(),
  acceptTerms: z.boolean().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
}).refine((data) => data.pin === data.confirmPin, {
  message: "Financial PINs do not match",
  path: ["confirmPin"],
});

export const LoginSchema = z.object({
  usernameOrEmail: z.string().optional(),
  identifier: z.string().optional(),
  email: z.string().optional(),
  username: z.string().optional(),
  mobile: z.string().optional(),
  password: z.string().min(1, 'Password is required'),
}).refine((data) => Boolean(data.usernameOrEmail || data.identifier || data.email || data.username || data.mobile), {
  message: "Username or email is required",
  path: ["usernameOrEmail"],
});

export const AdminLoginSchema = z.object({
  emailOrUsername: z.string().optional(),
  identifier: z.string().optional(),
  password: z.string().min(1, 'Password is required'),
}).refine((data) => Boolean(data.emailOrUsername || data.identifier), {
  message: "Username or email is required",
  path: ["emailOrUsername"],
});

export const OrderCreateSchema = z.object({
  planId: z.number().int().positive('Valid plan is required'),
  amount: z.number().positive('Investment amount must be greater than 0'),
  acceptTerms: z.boolean().optional(),
  pin: z.string().regex(/^\d{4,6}$/, 'Financial PIN required to confirm investment'),
});

export const DepositSubmitSchema = z.object({
  amount: z.number().min(500, 'Minimum deposit is ₹500'),
  upiTransactionId: z.string().min(6, 'Valid UPI reference / UTR number is required').max(100),
  screenshotUrl: z.string().optional(),
});

export const BankAccountSchema = z.object({
  accountHolderName: z.string().min(2, 'Account holder name is required'),
  accountNumber: z.string().min(9, 'Bank account number must be 9-18 digits').max(25),
  confirmAccountNumber: z.string(),
  ifscCode: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC code format (e.g. HDFC0001234)'),
  bankName: z.string().min(2, 'Bank name is required'),
}).refine((data) => data.accountNumber === data.confirmAccountNumber, {
  message: "Account numbers do not match",
  path: ["confirmAccountNumber"],
});

export const WithdrawalSubmitSchema = z.object({
  bankAccountId: z.number().int().positive('Bank account must be selected'),
  amount: z.number().min(500, 'Minimum withdrawal is ₹500'),
  pin: z.string().regex(/^\d{4,6}$/, 'Financial transaction PIN is required'),
});

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
  confirmPassword: z.string().optional(),
});

export const ChangePinSchema = z.object({
  currentPassword: z.string().min(1, 'Account password is required for security'),
  newPin: z.string().regex(/^\d{4,6}$/, 'New PIN must be 4 to 6 digits'),
  confirmPin: z.string().optional(),
});

export const KycSubmitSchema = z.object({
  fullName: z.string().min(2, 'Full legal name is required'),
  dob: z.string().min(10, 'Valid date of birth required'),
  address: z.string().min(10, 'Full residential address required'),
  docType: z.enum(['PASSPORT', 'NATIONAL_ID', 'DRIVING_LICENSE', 'OTHER']),
  docNumber: z.string().min(4, 'Document identifier number is required'),
  frontImageUrl: z.string().optional(),
  backImageUrl: z.string().optional(),
});

export const SupportTicketSchema = z.object({
  category: z.enum(['GENERAL', 'DEPOSIT', 'WITHDRAWAL', 'INVESTMENT', 'KYC', 'SECURITY']),
  subject: z.string().min(5, 'Subject must be at least 5 characters').max(200),
  description: z.string().min(10, 'Please provide detailed description of your issue'),
  attachmentUrl: z.string().optional(),
});

export const TicketReplySchema = z.object({
  message: z.string().min(1, 'Reply message cannot be empty'),
  status: z.string().optional(),
});

export const AdminReviewDepositSchema = z.object({
  action: z.enum(['APPROVED', 'REJECTED']).optional(),
  status: z.enum(['APPROVED', 'REJECTED']).optional(),
  rejectionReason: z.string().optional(),
}).refine((data) => data.action || data.status, {
  message: "Either 'action' or 'status' (APPROVED/REJECTED) is required",
  path: ["action"],
});

export const AdminReviewWithdrawalSchema = z.object({
  action: z.enum(['PAID', 'REJECTED']).optional(),
  status: z.enum(['PAID', 'REJECTED']).optional(),
  payoutReference: z.string().optional(),
  rejectionReason: z.string().optional(),
}).refine((data) => data.action || data.status, {
  message: "Either 'action' or 'status' (PAID/REJECTED) is required",
  path: ["action"],
});

export const AdminReviewKycSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  rejectionReason: z.string().optional(),
});

export const AdminPlanSchema = z.object({
  name: z.string().min(3),
  description: z.string().min(10),
  imageUrl: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
  minAmount: z.number().positive(),
  maxAmount: z.number().positive(),
  fixedAmount: z.number().nullable().optional(),
  proposedDailyReturn: z.number().min(0),
  returnPercentage: z.number().min(0),
  durationDays: z.number().int().positive(),
  maxSlots: z.number().int().positive(),
  maxSlotsPerUser: z.number().int().positive(),
  eligibilityRules: z.string().optional(),
  termsAndConditions: z.string().min(10),
  riskDisclosure: z.string().min(10),
  displayOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
  isPublished: z.boolean().default(false),
  complianceStatus: z.enum(['DRAFT', 'UNDER_REVIEW', 'APPROVED', 'REJECTED']).default('DRAFT'),
});
