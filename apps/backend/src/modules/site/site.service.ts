import { DEFAULT_FOOTER, footerSettingsSchema, type FooterSettings } from "@volt/shared";
import type { Prisma } from "../../generated/prisma/client.js";
import { logger } from "../../lib/logger.js";
import { prisma } from "../../lib/prisma.js";

const FOOTER_KEY = "footer";

/** Хадгалсан footer (байхгүй / эвдэрсэн бол анхдагч) */
export async function getFooter(): Promise<FooterSettings> {
  const row = await prisma.siteSetting.findUnique({ where: { key: FOOTER_KEY } });
  if (!row) return DEFAULT_FOOTER;
  const parsed = footerSettingsSchema.safeParse(row.value);
  if (!parsed.success) {
    logger.warn({ issues: parsed.error.issues }, "Хадгалсан footer тохиргоо буруу — анхдагчийг ашиглалаа");
    return DEFAULT_FOOTER;
  }
  return parsed.data;
}

export async function updateFooter(input: FooterSettings, adminId: string): Promise<FooterSettings> {
  const value = input as unknown as Prisma.InputJsonValue;
  await prisma.siteSetting.upsert({
    where: { key: FOOTER_KEY },
    create: { key: FOOTER_KEY, value, updatedById: adminId },
    update: { value, updatedById: adminId },
  });
  return getFooter();
}
