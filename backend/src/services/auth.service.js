// src/services/auth.service.js
// DTI 201 Ch. 10: Registration, login (generic error to prevent email enumeration), opaque sessions.

import { ConflictError, UnauthorizedError } from '../utils/errors.js';
import { generateSessionToken, hashPassword, verifyPassword } from '../utils/security.js';
import { parseLoginInput, parseRegisterInput } from '../utils/validators.js';

const toPublicUser = (user) => ({
  id: user.id,
  email: user.email,
  displayName: user.displayName,
  role: user.role,
});

export function createAuthService(repo, config) {
  return {
    async register(payload) {
      const { email, displayName, password } = parseRegisterInput(payload);
      const existing = await repo.findUserByEmail(email);
      if (existing) {
        throw new ConflictError('อีเมลนี้ถูกใช้งานแล้ว');
      }
      const passwordHash = await hashPassword(password);
      // Always assign 'customer' on public registration (prevent privilege escalation)
      const user = await repo.createUser({ email, displayName, passwordHash, role: 'customer' });
      const token = generateSessionToken();
      await repo.createSession(token, user.id, config.sessionTtlHours);
      return { user: toPublicUser(user), token };
    },

    async login(payload) {
      const { email, password } = parseLoginInput(payload);
      const user = await repo.findUserByEmail(email);
      // Generic message to prevent user enumeration
      if (!user) {
        throw new UnauthorizedError('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
      }
      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        throw new UnauthorizedError('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
      }
      const token = generateSessionToken();
      await repo.createSession(token, user.id, config.sessionTtlHours);
      return { user: toPublicUser(user), token };
    },

    async logout(token) {
      if (token) {
        await repo.deleteSession(token);
      }
    },

    async getUserFromToken(token) {
      if (!token) return null;
      return repo.findSessionWithUser(token);
    },
  };
}
