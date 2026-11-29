import { z } from "zod";

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `${max} тэмдэгтээс хэтрэхгүй` })
    .default("");

const httpsUrl = z
  .string()
  .trim()
  .max(300)
  .default("")
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), { error: "https:// -ээр эхэлсэн холбоос оруулна уу" });

/** Давуу талын мөрийн дүрс */
export const SOCIAL_KEYS = ["facebook", "instagram", "youtube", "tiktok", "x", "threads"] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];
export const SOCIAL_LABELS: Record<SocialKey, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  x: "X",
  threads: "Threads",
};

export const PERK_ICONS = ["shield", "truck", "wallet", "refresh", "headset", "gift", "store", "badge"] as const;
export type PerkIcon = (typeof PERK_ICONS)[number];
export const PERK_ICON_LABELS: Record<PerkIcon, string> = {
  shield: "Баталгаа",
  truck: "Хүргэлт",
  wallet: "Төлбөр",
  refresh: "Буцаалт",
  headset: "Тусламж",
  gift: "Бэлэг",
  store: "Дэлгүүр",
  badge: "Чанар",
};

const perkSchema = z.object({
  icon: z.enum(PERK_ICONS).default("shield"),
  title: text(48),
  text: text(120),
});

export const DEFAULT_PERKS: z.output<typeof perkSchema>[] = [
  { icon: "shield", title: "Албан ёсны баталгаа", text: "Импортлогчийн баталгаатай, НӨАТ-ын баримттай." },
  { icon: "truck", title: "24 цагт хүргэнэ", text: "Улаанбаатар дотор. ₮500,000-аас дээш бол үнэгүй." },
  { icon: "wallet", title: "Хүссэнээрээ төл", text: "QPay, карт, MonPay, StorePay-ээр хуваан." },
  { icon: "refresh", title: "7 хоногийн буцаалт", text: "Хэрэглээгүй бараагаа буцааж, мөнгөө авна." },
];

/** Сайтын доод хэсэг (footer) — админ самбараас засна */
export const footerSettingsSchema = z.object({
  perks: z
    .array(perkSchema)
    .max(4, { error: "Хамгийн ихдээ 4" })
    .default(DEFAULT_PERKS)
    .transform((rows) => rows.filter((r) => r.title)),
  about: text(400),
  phone: text(40),
  email: z
    .string()
    .trim()
    .max(120)
    .default("")
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), { error: "Имэйл буруу байна" }),
  address: text(200),
  hours: z
    .array(z.object({ label: text(40), value: text(60) }))
    .max(6, { error: "Хамгийн ихдээ 6 мөр" })
    .default([])
    .transform((rows) => rows.filter((r) => r.label || r.value)),
  socials: z
    .object({
      facebook: httpsUrl,
      instagram: httpsUrl,
      youtube: httpsUrl,
      tiktok: httpsUrl,
      x: httpsUrl,
      threads: httpsUrl,
    })
    .default({ facebook: "", instagram: "", youtube: "", tiktok: "", x: "", threads: "" }),
  copyright: text(160),
});
export type FooterSettings = z.output<typeof footerSettingsSchema>;
export type FooterSettingsInput = z.input<typeof footerSettingsSchema>;

export const DEFAULT_FOOTER: FooterSettings = {
  perks: DEFAULT_PERKS,
  about: "Anker, IQMeet болон дэлхийн шилдэг брэндүүдийн утас, компьютер, дагалдах хэрэгслийг албан ёсны баталгаатай нь.",
  phone: "7700-1234",
  email: "hello@saihanaamind.mn",
  address: "Сүхбаатар дүүрэг, Сөүлийн гудамж 14",
  hours: [
    { label: "Даваа–Баасан", value: "10:00–20:00" },
    { label: "Бямба–Ням", value: "11:00–19:00" },
  ],
  // Жишээ хаягууд — админ → Тохиргоо хэсгээс жинхэнэ хаягаар солино
  socials: {
    facebook: "https://www.facebook.com/saihanaamind",
    instagram: "https://www.instagram.com/saihanaamind",
    youtube: "https://www.youtube.com/@saihanaamind",
    tiktok: "https://www.tiktok.com/@saihanaamind",
    x: "",
    threads: "",
  },
  copyright: "Бүх эрх хуулиар хамгаалагдсан.",
};

export interface SiteSettingsResponse {
  footer: FooterSettings;
}
