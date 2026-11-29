export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code: string = "ERROR",
    public readonly details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const badRequest = (message = "Хүсэлт буруу байна", details?: Record<string, string[]>) =>
  new AppError(400, message, "BAD_REQUEST", details);

export const unauthorized = (message = "Нэвтрэх шаардлагатай", code = "UNAUTHORIZED") =>
  new AppError(401, message, code);

export const forbidden = (message = "Танд энэ үйлдлийг хийх эрх байхгүй") =>
  new AppError(403, message, "FORBIDDEN");

export const notFound = (message = "Олдсонгүй") => new AppError(404, message, "NOT_FOUND");

export const conflict = (message: string, code = "CONFLICT") => new AppError(409, message, code);
