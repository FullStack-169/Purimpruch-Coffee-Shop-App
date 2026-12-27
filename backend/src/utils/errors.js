// src/utils/errors.js
// Domain errors & RFC 9457 Problem Details (application/problem+json) serializer.

export class ApiError extends Error {
  constructor(status, title, { type = 'about:blank', detail = '', errors = undefined } = {}) {
    super(title);
    this.name = this.constructor.name;
    this.status = status;
    this.title = title;
    this.type = type;
    this.detail = detail;
    this.errors = errors;
  }
}

export class ValidationError extends ApiError {
  constructor(errors, title = 'ข้อมูลคำขอไม่ถูกต้อง') {
    super(422, title, {
      type: 'https://campus-coffee-queue.local/problems/validation-error',
      detail: 'กรุณาตรวจสอบข้อมูลที่กรอกและลองใหม่อีกครั้ง',
      errors,
    });
  }
}

export class BadRequestError extends ApiError {
  constructor(title = 'คำขอไม่ถูกต้อง', detail = '') {
    super(400, title, {
      type: 'https://campus-coffee-queue.local/problems/bad-request',
      detail,
    });
  }
}

export class UnauthorizedError extends ApiError {
  constructor(title = 'กรุณาเข้าสู่ระบบก่อนใช้งาน', detail = '') {
    super(401, title, {
      type: 'https://campus-coffee-queue.local/problems/unauthorized',
      detail,
    });
  }
}

export class ForbiddenError extends ApiError {
  constructor(title = 'คุณไม่มีสิทธิ์ดำเนินการนี้', detail = '') {
    super(403, title, {
      type: 'https://campus-coffee-queue.local/problems/forbidden',
      detail,
    });
  }
}

export class NotFoundError extends ApiError {
  constructor(title = 'ไม่พบข้อมูลที่ต้องการ', detail = '') {
    super(404, title, {
      type: 'https://campus-coffee-queue.local/problems/not-found',
      detail,
    });
  }
}

export class ConflictError extends ApiError {
  constructor(title = 'ข้อมูลขัดแย้งกับสถานะปัจจุบัน', detail = '') {
    super(409, title, {
      type: 'https://campus-coffee-queue.local/problems/conflict',
      detail,
    });
  }
}

/**
 * Convert any error into an RFC 9457 Problem Details payload.
 * Never leaks stack traces or internal database errors to clients.
 */
export function toProblemDetails(err, requestId = 'unknown') {
  if (err instanceof ApiError) {
    const body = {
      type: err.type,
      title: err.title,
      status: err.status,
      requestId,
    };
    if (err.detail) body.detail = err.detail;
    if (err.errors && Object.keys(err.errors).length > 0) body.errors = err.errors;
    return body;
  }

  // Handle malformed JSON body from express.json()
  if (err && err.type === 'entity.parse.failed') {
    return {
      type: 'https://campus-coffee-queue.local/problems/invalid-json',
      title: 'รูปแบบ JSON ไม่ถูกต้อง',
      status: 400,
      requestId,
    };
  }

  return {
    type: 'https://campus-coffee-queue.local/problems/internal-error',
    title: 'เกิดข้อผิดพลาดภายในระบบ',
    status: 500,
    requestId,
  };
}
