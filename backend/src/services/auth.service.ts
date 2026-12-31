import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma';
import { config } from '../utils/config';
import { AppError } from '../middleware/errorHandler';
import { JwtPayload } from '../types';

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });

  // Always run bcrypt compare to prevent timing attacks even when user not found
  const dummyHash = '$2b$10$invalidhashfortimingprotectiononly000000000000000000000';
  const hash = user ? user.passwordHash : dummyHash;
  const valid = await bcrypt.compare(password, hash);

  if (!user || !valid) {
    throw new AppError(401, 'Invalid email or password');
  }

  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
  };

  const token = jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}
