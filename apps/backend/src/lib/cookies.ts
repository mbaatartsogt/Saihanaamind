import type { CookieOptions, Response } from "express";
import { env } from "../config/env.js";

export const ACCESS_COOKIE = "volt_at";
export const REFRESH_COOKIE = "volt_rt";
/** Refresh cookie зөвхөн auth endpoint-уудад илгээгдэнэ */
export const REFRESH_COOKIE_PATH = "/api/v1/auth";

const base = (): CookieOptions => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: "lax",
  domain: env.COOKIE_DOMAIN,
});

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie(ACCESS_COOKIE, accessToken, {
    ...base(),
    path: "/",
    maxAge: env.ACCESS_TOKEN_TTL_MINUTES * 60 * 1000,
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...base(),
    path: REFRESH_COOKIE_PATH,
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, { ...base(), path: "/" });
  res.clearCookie(REFRESH_COOKIE, { ...base(), path: REFRESH_COOKIE_PATH });
}

// ───────────── Админ: дэлгүүрээс тусдаа session ─────────────
// Админ cookie зөвхөн /api/v1/admin руу илгээгдэнэ → дэлгүүрийн хуудсууд админыг "нэвтэрсэн" гэж харахгүй.
export const ADMIN_ACCESS_COOKIE = "volt_admin_at";
export const ADMIN_REFRESH_COOKIE = "volt_admin_rt";
export const ADMIN_ACCESS_PATH = "/api/v1/admin";
export const ADMIN_REFRESH_PATH = "/api/v1/admin/auth";

export function setAdminCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie(ADMIN_ACCESS_COOKIE, accessToken, {
    ...base(),
    sameSite: "strict",
    path: ADMIN_ACCESS_PATH,
    maxAge: env.ACCESS_TOKEN_TTL_MINUTES * 60 * 1000,
  });
  res.cookie(ADMIN_REFRESH_COOKIE, refreshToken, {
    ...base(),
    sameSite: "strict",
    path: ADMIN_REFRESH_PATH,
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearAdminCookies(res: Response) {
  res.clearCookie(ADMIN_ACCESS_COOKIE, { ...base(), sameSite: "strict", path: ADMIN_ACCESS_PATH });
  res.clearCookie(ADMIN_REFRESH_COOKIE, { ...base(), sameSite: "strict", path: ADMIN_REFRESH_PATH });
}
