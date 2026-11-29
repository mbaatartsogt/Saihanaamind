import "dotenv/config";
import { z } from "zod";

const bool = z
  .enum(["true", "false", "1", "0", ""])
  .optional()
  .transform((v) => v === "true" || v === "1");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),

  APP_URL: z.url().default("http://localhost:5173"),
  /** Гар утасны аппын deep link scheme (карт төлбөрийн дараа апп руу буцахад) */
  MOBILE_APP_SCHEME: z
    .string()
    .regex(/^[a-z][a-z0-9+.-]*$/)
    .default("saihanaamind"),
  CORS_ORIGINS: z.string().default("http://localhost:5173,http://localhost:8081"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL тохируулаагүй байна"),

  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET хамгийн багадаа 32 тэмдэгт байх ёстой"),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().positive().default(60),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  COOKIE_SECURE: bool,
  COOKIE_DOMAIN: z
    .string()
    .optional()
    .transform((v) => (v ? v : undefined)),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_SECURE: bool,
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default("SaihanaaMind <no-reply@saihanaamind.mn>"),

  // ───── SMS (утсаар бүртгэл, нууц үг сэргээх OTP) ─────
  // console: SMS илгээхгүй, кодыг backend-ийн console-д хэвлэнэ (хөгжүүлэлт)
  // messagepro: CallPro MessagePro (https://callpro.mn)
  SMS_PROVIDER: z.enum(["console", "messagepro"]).default("console"),
  MESSAGEPRO_ENDPOINT: z.url().default("https://api.callpro.mn/messagepro"),
  MESSAGEPRO_API_KEY: z.string().optional(),
  /** MessagePro-д бүртгэлтэй илгээгч дугаар */
  MESSAGEPRO_FROM: z.string().optional(),

  // ───── OTP код ─────
  OTP_TTL_MINUTES: z.coerce.number().int().min(1).max(60).default(10),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(5),
  /** Дахин код авах хүртэл хүлээх хугацаа */
  OTP_RESEND_SECONDS: z.coerce.number().int().min(10).max(600).default(60),
  /** Нэг утас/имэйл рүү 1 цагт илгээх дээд тоо */
  OTP_MAX_PER_HOUR: z.coerce.number().int().min(1).max(50).default(5),

  // Хүргэлт (төгрөг)
  SHIPPING_UB_FEE: z.coerce.number().int().min(0).default(5000),
  SHIPPING_PROVINCE_FEE: z.coerce.number().int().min(0).default(15000),
  FREE_SHIPPING_THRESHOLD: z.coerce.number().int().min(0).default(500000),

  // ─── QPay ───
  // mock: туршилтын (QPay-д холбогдохгүй), sandbox: merchant-sandbox.qpay.mn, production: merchant.qpay.mn
  QPAY_MODE: z.enum(["mock", "sandbox", "production"]).default("mock"),
  QPAY_USERNAME: z.string().optional(),
  QPAY_PASSWORD: z.string().optional(),
  QPAY_INVOICE_CODE: z.string().optional(),
  QPAY_BASE_URL: z.url().optional(),
  // QPay callback ирэх нийтэд нээлттэй API хаяг (жишээ нь https://api.saihanaamind.mn)
  PUBLIC_API_URL: z.url().default("http://localhost:4000"),
  PAYMENT_TTL_MINUTES: z.coerce.number().int().min(5).max(120).default(15),

  // ─── Бусад төлбөрийн хэрэгслүүд ───
  // Checkout-д харуулах хэрэгслүүд (дарааллаар). Production-д mock горимтой хэрэгсэл автоматаар нуугдана.
  PAYMENT_METHODS: z.string().default("QPAY,SOCIALPAY,CARD,MONPAY,STOREPAY,BANK_TRANSFER"),

  // Голомт банк — карт болон SocialPay (ecommerce.golomtbank.com)
  GOLOMT_MODE: z.enum(["mock", "production"]).default("mock"),
  GOLOMT_ENDPOINT: z.url().default("https://ecommerce.golomtbank.com"),
  GOLOMT_SECRET: z.string().optional(),
  GOLOMT_BEARER_TOKEN: z.string().optional(),

  // MonPay — QR төлбөр
  MONPAY_MODE: z.enum(["mock", "production"]).default("mock"),
  MONPAY_ENDPOINT: z.url().default("https://api.monpay.mn"),
  MONPAY_USERNAME: z.string().optional(),
  MONPAY_ACCOUNT_ID: z.string().optional(),

  // StorePay — хувааж төлөх
  STOREPAY_MODE: z.enum(["mock", "production"]).default("mock"),
  STOREPAY_AUTH_URL: z.url().default("https://auth.storepay.mn"),
  STOREPAY_BASE_URL: z.url().default("https://api.storepay.mn"),
  STOREPAY_APP_USERNAME: z.string().optional(),
  STOREPAY_APP_PASSWORD: z.string().optional(),
  STOREPAY_USERNAME: z.string().optional(),
  STOREPAY_PASSWORD: z.string().optional(),
  STOREPAY_STORE_ID: z.string().optional(),
  STOREPAY_TTL_MINUTES: z.coerce.number().int().min(5).max(1440).default(60),

  // Дансаар шилжүүлэх — админ гараар баталгаажуулна
  BANK_TRANSFER_BANK: z.string().default("Хаан банк"),
  BANK_TRANSFER_ACCOUNT: z.string().optional(),
  BANK_TRANSFER_NAME: z.string().optional(),
  BANK_TRANSFER_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(24),

  // Нүүр хуудас, цэсэнд тусгайлан онцлох брэндүүдийн slug, таслалаар (хоосон бол идэвхгүй)
  SPOTLIGHT_BRANDS: z.string().trim().optional(),
  /** @deprecated SPOTLIGHT_BRANDS ашиглана */
  SPOTLIGHT_BRAND: z.string().trim().optional(),

  /**
   * Туршилтын (demo) сервер: production дээр ч туршилтын төлбөр (mock) болон
   * OTP кодыг дэлгэцэнд харуулахыг зөвшөөрнө. Жинхэнэ худалдаанд заавал false.
   */
  DEMO_MODE: bool,

  /** Вэбийн build (хоосон бол apps/frontend/dist) — байвал backend өөрөө үйлчилнэ */
  WEB_DIST: z.string().optional(),
  /** Аппын вэб build (хоосон бол apps/mobile/dist) — /app дор үйлчилнэ */
  APP_DIST: z.string().optional(),
  /** Хоосон мэдээллийн сантай асахад жишээ өгөгдөл (seed) суулгах эсэх */
  SEED_IF_EMPTY: bool,

  // Зураг хадгалах хавтас (хоосон бол apps/backend/uploads)
  UPLOAD_DIR: z.string().optional(),
});

/**
 * Render нь сервисийн нийтийн хаягийг RENDER_EXTERNAL_URL-д өгдөг — вэб, API, апп нэг домэйнд байх тул
 * APP_URL / PUBLIC_API_URL / CORS_ORIGINS-ийг тусад нь бичихгүй байж болно.
 */
const source: NodeJS.ProcessEnv = { ...process.env };
const externalUrl = source.RENDER_EXTERNAL_URL?.replace(/\/$/, "");
if (externalUrl) {
  source.APP_URL ||= externalUrl;
  source.PUBLIC_API_URL ||= externalUrl;
  source.CORS_ORIGINS ||= externalUrl;
}

const parsed = schema
  .superRefine((v, ctx) => {
    if (v.QPAY_MODE !== "mock") {
      for (const key of ["QPAY_USERNAME", "QPAY_PASSWORD", "QPAY_INVOICE_CODE"] as const) {
        if (!v[key]) ctx.addIssue({ code: "custom", path: [key], message: `QPAY_MODE=${v.QPAY_MODE} үед заавал тохируулна` });
      }
    }
    const need = (mode: string, prefix: string, keys: (keyof typeof v)[]) => {
      if (mode === "mock") return;
      for (const key of keys) {
        if (!v[key]) ctx.addIssue({ code: "custom", path: [key], message: `${prefix}_MODE=production үед заавал тохируулна` });
      }
    };
    if (v.SMS_PROVIDER === "messagepro") {
      for (const key of ["MESSAGEPRO_API_KEY", "MESSAGEPRO_FROM"] as const) {
        if (!v[key]) ctx.addIssue({ code: "custom", path: [key], message: "SMS_PROVIDER=messagepro үед заавал тохируулна" });
      }
    }
    need(v.GOLOMT_MODE, "GOLOMT", ["GOLOMT_SECRET", "GOLOMT_BEARER_TOKEN"]);
    need(v.MONPAY_MODE, "MONPAY", ["MONPAY_USERNAME", "MONPAY_ACCOUNT_ID"]);
    need(v.STOREPAY_MODE, "STOREPAY", [
      "STOREPAY_APP_USERNAME",
      "STOREPAY_APP_PASSWORD",
      "STOREPAY_USERNAME",
      "STOREPAY_PASSWORD",
      "STOREPAY_STORE_ID",
    ]);
  })
  .safeParse(source);

if (!parsed.success) {
  console.error("❌ .env тохиргоо буруу байна:");
  for (const issue of parsed.error.issues) {
    console.error(`   - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === "production",
  corsOrigins: parsed.data.CORS_ORIGINS.split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};

export const spotlightBrands = (env.SPOTLIGHT_BRANDS ?? env.SPOTLIGHT_BRAND ?? "anker,iqmeet")
  .split(",")
  .map((v) => v.trim().toLowerCase())
  .filter(Boolean)
  .slice(0, 4);

export const qpayBaseUrl =
  env.QPAY_BASE_URL ?? (env.QPAY_MODE === "production" ? "https://merchant.qpay.mn" : "https://merchant-sandbox.qpay.mn");

if (env.isProd && env.DEMO_MODE) {
  console.warn("⚠️  DEMO_MODE=true — туршилтын төлбөр, OTP код дэлгэцэнд харагдана. Жинхэнэ худалдаанд унтраана уу.");
} else if (env.isProd && env.QPAY_MODE === "mock") {
  console.warn("⚠️  Production орчинд QPAY_MODE=mock байна — жинхэнэ төлбөр хүлээн авахгүй!");
}

if (env.isProd && !env.COOKIE_SECURE) {
  console.warn("⚠️  Production орчинд COOKIE_SECURE=true байх ёстой (HTTPS).");
}
