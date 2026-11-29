import type { Role } from "../generated/prisma/enums.js";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: Role };
      /** validate() middleware-ээр parse хийгдсэн query (Express 5-д req.query read-only) */
      validatedQuery?: unknown;
    }
  }
}

export {};
