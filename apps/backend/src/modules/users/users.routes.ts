import { Router } from "express";
import { changePasswordSchema, sendContactCodeSchema, updateProfileSchema, verifyContactSchema } from "@volt/shared";
import { REFRESH_COOKIE } from "../../lib/cookies.js";
import { requireAuth } from "../../middleware/auth.js";
import { authLimiter, otpSendLimiter } from "../../middleware/rateLimit.js";
import { validate } from "../../middleware/validate.js";
import { getMe } from "../auth/auth.service.js";
import * as usersService from "./users.service.js";

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get("/me", async (req, res) => {
  res.json({ user: await getMe(req.user!.id) });
});

usersRouter.patch("/me", validate({ body: updateProfileSchema }), async (req, res) => {
  res.json({ user: await usersService.updateProfile(req.user!.id, req.body) });
});

usersRouter.patch("/me/password", validate({ body: changePasswordSchema }), async (req, res) => {
  await usersService.changePassword(req.user!.id, req.body, req.cookies?.[REFRESH_COOKIE]);
  res.json({ message: "Нууц үг амжилттай солигдлоо" });
});

/** Утас / имэйл нэмэх, солих, баталгаажуулах — эхлээд код, дараа нь баталгаажуулалт */
usersRouter.post("/me/contact/code", otpSendLimiter, validate({ body: sendContactCodeSchema }), async (req, res) => {
  res.json(await usersService.sendContactCode(req.user!.id, req.body, req.ip));
});

usersRouter.post("/me/contact/verify", authLimiter, validate({ body: verifyContactSchema }), async (req, res) => {
  res.json({ user: await usersService.verifyContact(req.user!.id, req.body) });
});
