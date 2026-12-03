import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/** Session token stored in the auth cookie. */
export const signAuthToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, env.jwt.secret, {
    algorithm: 'HS256',
    expiresIn: `${env.jwt.expiresInDays}d`,
  });

export const verifyAuthToken = (token) =>
  jwt.verify(token, env.jwt.secret, { algorithms: ['HS256'] });
