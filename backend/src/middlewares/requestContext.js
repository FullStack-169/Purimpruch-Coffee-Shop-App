// src/middlewares/requestContext.js
// Assigns X-Request-Id and startedAt timestamp to every incoming request.

import crypto from 'node:crypto';

export function requestContext(req, res, next) {
  const incomingId = req.get('X-Request-Id');
  const requestId = incomingId && /^[\w-]{1,64}$/.test(incomingId) ? incomingId : crypto.randomUUID();
  req.requestId = requestId;
  req.startedAt = process.hrtime.bigint();
  res.setHeader('X-Request-Id', requestId);
  next();
}
