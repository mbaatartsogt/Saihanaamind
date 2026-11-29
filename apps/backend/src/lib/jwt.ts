import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { Role } from "../generated/prisma/enums.js";

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

const ISSUER = "volt-store";
const AUDIENCE = "volt-store-web";

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign({ role: payload.role }, env.JWT_ACCESS_SECRET, {
    subject: payload.sub,
    expiresIn: env.ACCESS_TOKEN_TTL_MINUTES * 60,
    issuer: ISSUER,
    audience: AUDIENCE,
    algorithm: "HS256",
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ["HS256"],
    });
    if (typeof decoded === "string" || !decoded.sub) return null;
    const role = (decoded as jwt.JwtPayload).role;
    if (role !== "ADMIN" && role !== "CUSTOMER") return null;
    return { sub: decoded.sub, role };
  } catch {
    return null;
  }
}
