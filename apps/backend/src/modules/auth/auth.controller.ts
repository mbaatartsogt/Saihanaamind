import type { Request, Response } from "express";
import {
  ADMIN_REFRESH_COOKIE,
  clearAdminCookies,
  clearAuthCookies,
  REFRESH_COOKIE,
  setAdminCookies,
  setAuthCookies,
} from "../../lib/cookies.js";
import { unauthorized } from "../../lib/errors.js";
import * as authService from "./auth.service.js";
import { availableChannels } from "./otp.service.js";

const meta = (req: Request): authService.ClientMeta => ({
  ip: req.ip,
  userAgent: req.get("user-agent"),
});

/**
 * Гар утасны апп `X-Client: mobile` header илгээнэ. Аппд cookie найдваргүй тул
 * token-уудыг хариуны body-д буцааж, апп нь төхөөрөмжийн нууц санд (SecureStore) хадгална.
 * Вэб хөтөч энэ хариуг өөр origin-оос уншиж чадахгүй (CORS), тиймээс аюулгүй.
 */
const isMobile = (req: Request) => req.get("x-client") === "mobile";

function sendSession(
  req: Request,
  res: Response,
  status: number,
  user: unknown,
  tokens: { accessToken: string; refreshToken: string } | null,
) {
  if (isMobile(req)) {
    res.status(status).json({ user, tokens });
    return;
  }
  if (tokens) setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  res.status(status).json({ user });
}

/** Refresh token: аппаас body-оор, вэбээс cookie-гоор */
function refreshTokenOf(req: Request): string | undefined {
  if (isMobile(req)) {
    const t = (req.body as { refreshToken?: unknown } | undefined)?.refreshToken;
    return typeof t === "string" && t.length < 1000 ? t : undefined;
  }
  return req.cookies?.[REFRESH_COOKIE];
}

export async function register(req: Request, res: Response) {
  const { user, tokens } = await authService.register(req.body, meta(req));
  sendSession(req, res, 201, user, tokens);
}

export async function login(req: Request, res: Response) {
  const { user, tokens } = await authService.login(req.body, meta(req));
  sendSession(req, res, 200, user, tokens);
}

export async function refresh(req: Request, res: Response) {
  try {
    const { user, tokens } = await authService.refresh(refreshTokenOf(req), meta(req), "customer");
    sendSession(req, res, 200, user, tokens);
  } catch (err) {
    if (!isMobile(req)) clearAuthCookies(res);
    throw err;
  }
}

// ───────────── Админ session (тусдаа cookie) ─────────────

export async function adminLogin(req: Request, res: Response) {
  const { user, tokens } = await authService.login(req.body, meta(req), "admin");
  setAdminCookies(res, tokens.accessToken, tokens.refreshToken);
  res.json({ user });
}

export async function adminRefresh(req: Request, res: Response) {
  try {
    const { user, tokens } = await authService.refresh(req.cookies?.[ADMIN_REFRESH_COOKIE], meta(req), "admin");
    if (tokens) setAdminCookies(res, tokens.accessToken, tokens.refreshToken);
    res.json({ user });
  } catch (err) {
    clearAdminCookies(res);
    throw err;
  }
}

export async function adminLogout(req: Request, res: Response) {
  await authService.logout(req.cookies?.[ADMIN_REFRESH_COOKIE]);
  clearAdminCookies(res);
  res.status(204).end();
}

export async function adminMe(req: Request, res: Response) {
  const user = await authService.getMe(req.user!.id);
  if (user.role !== "ADMIN") throw unauthorized();
  res.json({ user });
}

export async function logout(req: Request, res: Response) {
  await authService.logout(refreshTokenOf(req));
  clearAuthCookies(res);
  res.status(204).end();
}

export async function logoutAll(req: Request, res: Response) {
  await authService.logoutAll(req.user!.id);
  clearAuthCookies(res);
  res.status(204).end();
}

export async function me(req: Request, res: Response) {
  res.json({ user: await authService.getMe(req.user!.id) });
}

/** Бүртгэл / нууц үг сэргээх код илгээх */
export async function sendOtp(req: Request, res: Response) {
  res.json(await authService.sendOtp(req.body, req.ip));
}

/** Аль сувгаар (утас / имэйл) бүртгүүлэх боломжтой */
export function channels(_req: Request, res: Response) {
  res.set("Cache-Control", "public, max-age=60").json(availableChannels());
}

export async function resetPassword(req: Request, res: Response) {
  await authService.resetPassword(req.body);
  clearAuthCookies(res);
  res.json({ message: "Нууц үг амжилттай шинэчлэгдлээ. Шинэ нууц үгээрээ нэвтэрнэ үү." });
}
