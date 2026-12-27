// src/middlewares/auth.js
// Session extraction & RBAC authorization middleware.

import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';
import { parseCookieHeader } from '../utils/security.js';

export function attachUser(authService, cookieName) {
  return async (req, _res, next) => {
    try {
      const cookies = parseCookieHeader(req.headers.cookie);
      const token = cookies[cookieName];
      req.user = token ? await authService.getUserFromToken(token) : null;
      req.sessionToken = token || null;
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireAuth(req, _res, next) {
  if (!req.user) {
    return next(new UnauthorizedError());
  }
  return next();
}

export function requireRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError('สิทธิ์ของคุณไม่เพียงพอสำหรับการดำเนินการนี้'));
    }
    return next();
  };
}
