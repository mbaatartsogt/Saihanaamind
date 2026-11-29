import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

let transporter: Transporter | null = null;

if (env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
}

export interface MailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** SMTP тохируулсан эсэх (тохируулаагүй бол имэйлийг console-д хэвлэнэ) */
export const mailEnabled = () => transporter !== null;

export async function sendMail(input: MailInput): Promise<void> {
  if (!transporter) {
    logger.warn(
      { to: input.to, subject: input.subject },
      `📧 SMTP тохируулаагүй тул имэйл илгээсэнгүй. Агуулга:\n${input.text}`,
    );
    return;
  }
  await transporter.sendMail({ from: env.MAIL_FROM, ...input });
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function passwordResetEmail(name: string, link: string, ttlMinutes: number): Omit<MailInput, "to"> {
  const safeName = escapeHtml(name);
  return {
    subject: "Нууц үг сэргээх — SaihanaaMind",
    text: `Сайн байна уу, ${name}!\n\nНууц үгээ сэргээхийн тулд дараах холбоосоор орно уу (${ttlMinutes} минутын дотор хүчинтэй):\n${link}\n\nХэрэв та энэ хүсэлтийг илгээгээгүй бол энэ имэйлийг үл тоомсорлоно уу.`,
    html: `<!doctype html><html lang="mn"><body style="margin:0;background:#f5f5f7;font-family:Inter,Arial,sans-serif;color:#1d1d1f">
  <div style="max-width:520px;margin:32px auto;background:#fff;border-radius:16px;padding:32px">
    <h1 style="font-size:20px;margin:0 0 16px">Нууц үг сэргээх</h1>
    <p style="line-height:1.6">Сайн байна уу, ${safeName}!</p>
    <p style="line-height:1.6">Нууц үгээ сэргээхийн тулд доорх товч дээр дарна уу. Холбоос <b>${ttlMinutes} минутын</b> дотор хүчинтэй.</p>
    <p style="margin:28px 0"><a href="${escapeHtml(link)}" style="background:#0071e3;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600">Нууц үг шинэчлэх</a></p>
    <p style="font-size:13px;color:#6e6e73;line-height:1.6">Хэрэв та энэ хүсэлтийг илгээгээгүй бол энэ имэйлийг үл тоомсорлоно уу. Таны нууц үг өөрчлөгдөхгүй.</p>
  </div></body></html>`,
  };
}

/** Баталгаажуулах код (бүртгэл, нууц үг сэргээх, имэйл баталгаажуулах) */
export function otpEmail(code: string, purpose: "register" | "reset" | "verify", ttlMinutes: number): Omit<MailInput, "to"> {
  const title = { register: "Бүртгэлээ баталгаажуулна уу", reset: "Нууц үг сэргээх код", verify: "Имэйлээ баталгаажуулна уу" }[purpose];
  const lead = {
    register: "SaihanaaMind-д бүртгүүлж байгаад баярлалаа. Бүртгэлээ дуусгахын тулд доорх кодыг оруулна уу.",
    reset: "Нууц үгээ сэргээх хүсэлт ирлээ. Шинэ нууц үг тохируулахын тулд доорх кодыг оруулна уу.",
    verify: "Имэйл хаягаа баталгаажуулахын тулд доорх кодыг оруулна уу.",
  }[purpose];
  const spaced = code.split("").join(" ");
  return {
    subject: `${code} — ${title} | SaihanaaMind`,
    text: `${title}\n\n${lead}\n\nКод: ${code}\n\nКод ${ttlMinutes} минутын дотор хүчинтэй. Энэ кодыг хэнд ч, тэр дундаа манай ажилтанд ч бүү хэлээрэй.\nХэрэв та энэ хүсэлтийг илгээгээгүй бол энэ имэйлийг үл тоомсорлоно уу.`,
    html: `<!doctype html><html lang="mn"><body style="margin:0;background:#f3f4f7;font-family:Inter,Arial,sans-serif;color:#15171c">
  <div style="max-width:520px;margin:32px auto;background:#fff;border-radius:20px;overflow:hidden">
    <div style="background:#0b0d12;padding:20px 32px">
      <span style="display:inline-block;width:28px;height:28px;border-radius:8px;background:#2b50ec;color:#fff;text-align:center;line-height:28px;font-weight:700">⚡</span>
      <span style="color:#fff;font-size:17px;font-weight:600;vertical-align:middle;margin-left:8px">SaihanaaMind</span>
    </div>
    <div style="padding:32px">
      <h1 style="font-size:21px;margin:0 0 12px;letter-spacing:-0.02em">${escapeHtml(title)}</h1>
      <p style="line-height:1.6;color:#5d6270;margin:0">${escapeHtml(lead)}</p>
      <div style="margin:28px 0;padding:20px;border-radius:14px;background:#f3f4f7;text-align:center">
        <div style="font-size:34px;font-weight:700;letter-spacing:10px;font-family:'SF Mono',Menlo,Consolas,monospace">${escapeHtml(spaced)}</div>
        <div style="font-size:13px;color:#5d6270;margin-top:8px">${ttlMinutes} минутын дотор хүчинтэй</div>
      </div>
      <p style="font-size:13px;color:#5d6270;line-height:1.6;margin:0">Энэ кодыг хэнд ч, тэр дундаа манай ажилтанд ч бүү хэлээрэй. Хэрэв та энэ хүсэлтийг илгээгээгүй бол энэ имэйлийг үл тоомсорлоно уу.</p>
    </div>
  </div></body></html>`,
  };
}
