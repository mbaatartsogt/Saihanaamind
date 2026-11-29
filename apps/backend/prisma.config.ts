import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * `prisma generate` (npm install-ийн postinstall) DB холболт шаарддаггүй тул
 * зөвхөн тэр үед .env байхгүй бол placeholder ашиглана.
 * migrate / seed / studio зэрэг бусад командууд жинхэнэ DATABASE_URL шаардана.
 */
const isGenerate = process.argv.includes("generate");
let DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  if (isGenerate) {
    DATABASE_URL = "postgresql://placeholder:placeholder@localhost:5432/placeholder";
  } else {
    throw new Error(
      "DATABASE_URL олдсонгүй. apps/backend/.env файл үүсгэнэ үү " +
        "(apps/backend/.env.example-ийг хуулж, DATABASE_URL-ийг өөрийн PostgreSQL-д тааруулна).",
    );
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: DATABASE_URL,
  },
});
