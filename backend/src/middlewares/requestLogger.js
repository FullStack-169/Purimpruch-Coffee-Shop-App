// src/middlewares/requestLogger.js
// Structured JSON request logger (never logs Authorization, Cookie, secrets, or request body).

export function requestLogger(req, res, next) {
  res.on('finish', () => {
    const durationNs = req.startedAt ? process.hrtime.bigint() - req.startedAt : 0n;
    const durationMs = Number(durationNs) / 1e6;
    const logEntry = {
      level: res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
      time: new Date().toISOString(),
      requestId: req.requestId || 'unknown',
      method: req.method,
      path: req.originalUrl ? req.originalUrl.split('?')[0] : req.path,
      status: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
    };
    // Emit structured JSON line
    process.stdout.write(`${JSON.stringify(logEntry)}\n`);
  });
  next();
}
