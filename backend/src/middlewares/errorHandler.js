// src/middlewares/errorHandler.js
// 404 handler and global error handler returning RFC 9457 application/problem+json.

import { NotFoundError, toProblemDetails } from '../utils/errors.js';

export function notFoundHandler(req, _res, next) {
  next(new NotFoundError('ไม่พบเส้นทาง API ที่ร้องขอ', `${req.method} ${req.path}`));
}

export function globalErrorHandler(err, req, res, _next) {
  const requestId = req.requestId || 'unknown';
  const problem = toProblemDetails(err, requestId);

  if (problem.status >= 500) {
    process.stderr.write(
      `${JSON.stringify({
        level: 'error',
        time: new Date().toISOString(),
        requestId,
        errorName: err?.name || 'Error',
        errorMessage: err?.message || 'Unknown error',
      })}\n`
    );
  }

  res
    .status(problem.status)
    .type('application/problem+json')
    .json(problem);
}
