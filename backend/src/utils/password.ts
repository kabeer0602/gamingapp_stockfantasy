import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export async function hashPassword(plainText: string): Promise<string> {
  return bcrypt.hash(plainText, SALT_ROUNDS);
}

export async function verifyPassword(plainText: string, hashed: string): Promise<boolean> {
  return bcrypt.compare(plainText, hashed);
}

export async function hashPin(plainPin: string): Promise<string> {
  return bcrypt.hash(plainPin, 10);
}

export async function verifyPin(plainPin: string, hashedPin: string): Promise<boolean> {
  return bcrypt.compare(plainPin, hashedPin);
}
