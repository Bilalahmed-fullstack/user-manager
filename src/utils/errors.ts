export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export class NotFoundError extends AppError {
  constructor(
    message: string = 'The requested resource was not found. Please check the ID and try again.'
  ) {
    super(404, message);
  }
}

export class RateLimitError extends AppError {
  constructor(
    message: string = 'Too many requests. Please slow down and try again later.',
    public retryAfter?: number
  ) {
    super(429, message);
  }
}

export class ValidationError extends AppError {
  constructor(message: string = 'Invalid request data. Please check your input and try again.') {
    super(400, message);
  }
}
