import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { signAuthToken } from './tokenService.js';

// Compared against when the email is unknown, so a missing account takes as long
// to reject as a wrong password. This stops attackers from discovering which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', env.bcryptRounds);

export async function register({ name, email, password, role }) {
  const existing = await User.findOne({ where: { email } });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  return User.create({ name, email, passwordHash, role });
}

export async function login({ email, password }) {
  const user = await User.findOne({ where: { email } });

  const passwordMatches = await bcrypt.compare(
    password,
    user ? user.passwordHash : DUMMY_HASH,
  );
  if (!user || !passwordMatches) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError(
      'This account has been deactivated. Please contact the shop owner.',
      403,
    );
  }

  await user.update({ lastLoginAt: new Date() });
  return { user, token: signAuthToken(user) };
}
