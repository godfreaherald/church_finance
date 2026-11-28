import bcrypt from 'bcryptjs';
import { z } from 'zod';

const COST = 12;
export const hashPassword = (p: string) => bcrypt.hash(p, COST);
export const verifyPassword = (p: string, hash: string) => bcrypt.compare(p, hash);

let dummy: Promise<string> | undefined;
/** Used to keep login timing similar when the email does not exist. */
export const dummyHash = () => (dummy ??= bcrypt.hash('not-a-real-password', COST));

export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(100)
  .regex(/[A-Za-z]/, 'Password must include a letter')
  .regex(/\d/, 'Password must include a number');
