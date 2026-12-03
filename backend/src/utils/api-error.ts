export class ApiError extends Error {
  public statusCode: number;
  public details?: any;

  constructor(message: string, statusCode: number = 400, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  static badRequest(message: string, details?: any) {
    return new ApiError(message, 400, details);
  }

  static unauthorized(message: string = 'Authentication required') {
    return new ApiError(message, 401);
  }

  static forbidden(message: string = 'Access denied') {
    return new ApiError(message, 403);
  }

  static notFound(message: string = 'Resource not found') {
    return new ApiError(message, 404);
  }

  static unprocessable(message: string = 'Validation error', details?: any) {
    return new ApiError(message, 422, details);
  }

  static tooManyRequests(message: string = 'Too many requests. Please try again later.') {
    return new ApiError(message, 429);
  }

  static internal(message: string = 'Internal server error') {
    return new ApiError(message, 500);
  }
}
