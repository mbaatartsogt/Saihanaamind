import { Router } from "express";
import { loginSchema, registerSchema, resetPasswordSchema, sendOtpSchema } from "@volt/shared";
import { requireAuth } from "../../middleware/auth.js";
import { authLimiter, otpSendLimiter } from "../../middleware/rateLimit.js";
import { validate } from "../../middleware/validate.js";
import * as ctrl from "./auth.controller.js";

export const authRouter = Router();

authRouter.get("/channels", ctrl.channels);
/** Бүртгэл / нууц үг сэргээх код (SMS эсвэл имэйл) */
authRouter.post("/otp", otpSendLimiter, validate({ body: sendOtpSchema }), ctrl.sendOtp);
authRouter.post("/register", authLimiter, validate({ body: registerSchema }), ctrl.register);
authRouter.post("/login", authLimiter, validate({ body: loginSchema }), ctrl.login);
authRouter.post("/refresh", ctrl.refresh);
authRouter.post("/logout", ctrl.logout);
authRouter.post("/logout-all", requireAuth, ctrl.logoutAll);
authRouter.get("/me", requireAuth, ctrl.me);
authRouter.post("/reset-password", authLimiter, validate({ body: resetPasswordSchema }), ctrl.resetPassword);
