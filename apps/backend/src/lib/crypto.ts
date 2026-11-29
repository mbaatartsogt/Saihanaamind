import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { env } from "../config/env.js";

export const hashPassword = (password: string) => bcrypt.hash(password, env.BCRYPT_ROUNDS);

export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

/**
 * Хэрэглэгч олдоогүй үед ч bcrypt.compare ажиллуулж хариу өгөх хугацааг ижил байлгана
 * (имэйл бүртгэлтэй эсэхийг хугацаагаар таах боломжийг хаана).
 */
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 10);
export const fakeVerify = (password: string) => bcrypt.compare(password, DUMMY_HASH);

/** URL-д ашиглаж болох санамсаргүй opaque token */
export const generateToken = (bytes = 48) => randomBytes(bytes).toString("base64url");

/** DB-д түүхий token биш, зөвхөн hash хадгална */
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
