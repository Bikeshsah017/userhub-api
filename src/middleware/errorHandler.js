import { ApiError } from '../utils/ApiError.js';

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let failure = error;
  if (!(error instanceof ApiError)) {
    const messages = {
      400: 'Invalid request syntax or JSON',
      413: 'Request body exceeds 16 KB',
      415: 'Unsupported body encoding'
    };
    const status = Object.hasOwn(messages, error.status) ? error.status : 500;
    failure = new ApiError(status, messages[status] || 'Internal server error');
  }
  res.status(failure.status).json({ success: false, message: failure.message, errors: failure.errors });
}
