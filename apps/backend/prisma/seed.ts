/**
 * Seed: admin, туршилтын хэрэглэгч, ангилал, брэнд, 40+ бараа (variant, үзүүлэлт, зураг),
 * banner, купон, сэтгэгдэл.
 *
 * Дахин ажиллуулахад аюулгүй: байгаа бараа, купоныг дарж бичихгүй (нөөц, үнэ хэвээр үлдэнэ).
 * Бүгдийг шинээр эхлүүлэх бол: npm run db:reset
 *
 * Ажиллуулах: npm run db:seed
 */
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { discountPercent } from "@volt/shared";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { BRANDS, CATEGORIES, COUPONS, DESCRIPTION_FOOTER, PRODUCTS, REVIEW_AUTHORS, REVIEW_TEXTS, type SeedProduct } from "./seed/data.js";
import { ANKER_POWERBANKS } from "./seed/data-anker-powerbanks.js";
import { EXTRA_BRANDS, EXTRA_CATEGORIES, EXTRA_PRODUCTS } from "./seed/data-extra.js";
import { bannerSvg, compositeSvg, deviceSvg, HAS_BACK_VIEW, stageSvg, type DeviceKind } from "./seed/images.js";

const ALL_CATEGORIES = [...CATEGORIES, ...EXTRA_CATEGORIES];
const ALL_BRANDS = [...BRANDS, ...EXTRA_BRANDS];
const ALL_PRODUCTS = [...PRODUCTS, ...EXTRA_PRODUCTS, ...ANKER_POWERBANKS];

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const BACKEND_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? isAbsolute(process.env.UPLOAD_DIR)
    ? process.env.UPLOAD_DIR
    : resolve(BACKEND_ROOT, process.env.UPLOAD_DIR)
  : join(BACKEND_ROOT, "uploads");
const SEED_IMG_DIR = join(UPLOAD_DIR, "seed");
const DAY = 24 * 60 * 60 * 1000;

// ── Тогтмол санамсаргүй тоо (seed бүрт ижил үр дүн) ──
function rng(seedText: string) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const skuPart = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase()
    .slice(0, 6) || "X";

function writeImage(relPath: string, svg: string) {
  const abs = join(SEED_IMG_DIR, relPath);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, svg, "utf8");
  return `/uploads/seed/${relPath}`;
}

// ───────────── Хэрэглэгчид ─────────────
async function seedUsers() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? "admin@volt.mn").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Admin12345";

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN", isActive: true },
    create: {
      email: adminEmail,
      emailVerifiedAt: new Date(),
      name: "Систем Админ",
      role: "ADMIN",
      passwordHash: await bcrypt.hash(adminPassword, 12),
    },
  });

  await prisma.user.upsert({
    where: { email: "bat@example.mn" },
    // Жишээ хэрэглэгч имэйл эсвэл утсаар (99112233) нэвтэрнэ
    update: { emailVerifiedAt: new Date(), phoneVerifiedAt: new Date() },
    create: {
      email: "bat@example.mn",
      emailVerifiedAt: new Date(),
      name: "Бат-Эрдэнэ",
      phone: "99112233",
      phoneVerifiedAt: new Date(),
      passwordHash: await bcrypt.hash("Customer123", 12),
      addresses: {
        create: {
          label: "Гэр",
          fullName: "Бат-Эрдэнэ",
          phone: "99112233",
          city: "Улаанбаатар",
          district: "Сүхбаатар",
          khoroo: "1-р хороо",
          detail: "Сөүл гудамж, 14-р байр, 2-р орц, 5 давхар, 52 тоот",
          isDefault: true,
        },
      },
    },
  });

  // Сэтгэгдлийн демо хэрэглэгчид — нэвтрэх боломжгүй (санамсаргүй нууц үг)
  const unusable = await bcrypt.hash(crypto.randomUUID(), 10);
  const authors = [];
  for (const a of REVIEW_AUTHORS) {
    authors.push(
      await prisma.user.upsert({
        where: { email: a.email },
        update: {},
        create: { email: a.email, name: a.name, passwordHash: unusable, isActive: false },
        select: { id: true },
      }),
    );
  }

  console.log(`  ✔ Admin: ${adminEmail} / ${adminPassword}`);
  console.log("  ✔ Хэрэглэгч: bat@example.mn / Customer123");
  return authors.map((a) => a.id);
}

// ───────────── Ангилал, брэнд ─────────────
async function seedTaxonomy() {
  const categoryIds = new Map<string, string>();
  // Эцэг ангиллыг эхэлж үүсгэнэ
  for (const c of [...ALL_CATEGORIES].sort((a, b) => Number(!!a.parent) - Number(!!b.parent))) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        slug: c.slug,
        name: c.name,
        description: c.description,
        icon: c.icon,
        sortOrder: c.sortOrder,
        parentId: c.parent ? categoryIds.get(c.parent) : null,
      },
      select: { id: true },
    });
    categoryIds.set(c.slug, row.id);
  }

  const brandIds = new Map<string, string>();
  for (const b of ALL_BRANDS) {
    const row = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: {},
      create: { slug: b.slug, name: b.name },
      select: { id: true },
    });
    brandIds.set(b.slug, row.id);
  }
  console.log(`  ✔ ${ALL_CATEGORIES.length} ангилал, ${ALL_BRANDS.length} брэнд`);
  return { categoryIds, brandIds };
}

// ───────────── Бараа ─────────────
function buildImages(p: SeedProduct) {
  if (p.bundle) {
    const url = writeImage(`${p.slug}/1-front.svg`, compositeSvg(p.bundle));
    return [{ url, alt: p.name, color: p.variants[0]!.color, sortOrder: 0 }];
  }
  const colors = [...new Map(p.variants.map((v) => [v.color, v.hex])).entries()];
  const images: { url: string; alt: string; color: string; sortOrder: number }[] = [];
  colors.forEach(([color, hex], i) => {
    const views = HAS_BACK_VIEW[p.kind] ? (["front", "back"] as const) : (["front"] as const);
    // Утасны хувьд ар талыг (камер) эхэнд — дэлгүүрт илүү танигдахуйц
    const ordered = p.kind === "phone" || p.kind === "flip" ? [...views].reverse() : views;
    ordered.forEach((view, j) => {
      const url = writeImage(`${p.slug}/${i + 1}-${view}.svg`, deviceSvg(p.kind as DeviceKind, hex, view, p.phoneStyle ?? "pro"));
      images.push({
        url,
        alt: `${p.name} — ${color}${view === "back" ? ", ар тал" : ""}`,
        color,
        sortOrder: i * 2 + j,
      });
    });
  });
  return images;
}

function variantName(v: SeedProduct["variants"][number]) {
  return [v.color, v.ram && v.storage ? `${v.ram} / ${v.storage}` : (v.storage ?? v.ram), v.extra].filter(Boolean).join(" / ");
}

async function seedProducts(
  categoryIds: Map<string, string>,
  brandIds: Map<string, string>,
  authorIds: string[],
) {
  let created = 0;
  let reviewsCreated = 0;

  for (const p of ALL_PRODUCTS) {
    const images = buildImages(p); // файлыг үргэлж дахин бичнэ (устсан бол сэргээнэ)

    const exists = await prisma.product.findUnique({ where: { slug: p.slug }, select: { id: true } });
    if (exists) continue;

    const random = rng(p.slug);
    const createdAt = new Date(Date.now() - p.addedDaysAgo * DAY);
    const skuBase = p.slug.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 24);

    const variants = p.variants.map((v, i) => {
      const r = random();
      // ~6% дууссан, ~15% цөөн үлдсэн, бусад нь хангалттай
      const stock = r < 0.06 ? 0 : r < 0.21 ? 1 + Math.floor(random() * 4) : 6 + Math.floor(random() * 35);
      return {
        sku: `${skuBase}-${skuPart(v.color)}${v.storage ? `-${skuPart(v.storage)}` : ""}${v.ram ? `-${skuPart(v.ram)}` : ""}${v.extra ? `-${skuPart(v.extra)}` : ""}-${i + 1}`,
        name: variantName(v),
        color: v.color,
        colorHex: v.hex,
        storage: v.storage ?? null,
        ram: v.ram ?? null,
        price: v.price,
        salePrice: v.sale ?? null,
        stock,
        lowStockThreshold: 5,
        sortOrder: i,
      };
    });

    const effective = variants.map((v) => v.salePrice ?? v.price);

    const product = await prisma.product.create({
      data: {
        slug: p.slug,
        name: p.name,
        shortDescription: p.short,
        description: `${p.intro}\n\n${DESCRIPTION_FOOTER}`,
        keywords: p.keywords.toLowerCase(),
        isFeatured: p.featured ?? false,
        soldCount: p.sold,
        createdAt,
        metaTitle: `${p.name} — үнэ, үзүүлэлт`,
        metaDescription: p.short,
        categoryId: categoryIds.get(p.category)!,
        brandId: brandIds.get(p.brand)!,
        minPrice: Math.min(...effective),
        maxDiscount: Math.max(...variants.map((v) => discountPercent(v.price, v.salePrice))),
        totalStock: variants.reduce((s, v) => s + v.stock, 0),
        variants: { create: variants },
        images: { create: images },
        specs: { create: p.specs.map(([group, key, value], i) => ({ group, key, value, sortOrder: i })) },
      },
      select: { id: true },
    });
    created++;

    // ── Демо сэтгэгдэл (борлуулалт ихтэй бараанд илүү) ──
    const count = Math.min(authorIds.length, Math.floor(random() * 3) + (p.sold > 300 ? 4 : p.sold > 100 ? 2 : 0));
    const shuffled = [...authorIds].sort(() => random() - 0.5).slice(0, count);
    for (const userId of shuffled) {
      const r = random();
      const rating = r < 0.55 ? 5 : r < 0.87 ? 4 : 3;
      const pool = REVIEW_TEXTS[rating]!;
      const text = pool[Math.floor(random() * pool.length)]!;
      await prisma.review.create({
        data: {
          productId: product.id,
          userId,
          rating,
          title: text.title,
          comment: text.comment,
          status: "APPROVED",
          createdAt: new Date(createdAt.getTime() + random() * (Date.now() - createdAt.getTime())),
        },
      });
      reviewsCreated++;
    }
    if (count > 0) {
      const agg = await prisma.review.aggregate({
        where: { productId: product.id, status: "APPROVED" },
        _avg: { rating: true },
        _count: { _all: true },
      });
      await prisma.product.update({
        where: { id: product.id },
        data: { avgRating: Math.round((agg._avg.rating ?? 0) * 10) / 10, reviewCount: agg._count._all },
      });
    }
  }

  const total = await prisma.product.count();
  console.log(`  ✔ Бараа: ${created} шинээр нэмэгдлээ (нийт ${total}), ${reviewsCreated} сэтгэгдэл`);
}

// ───────────── Banner ─────────────
async function seedBanners() {

  /** Өнөөдрөөс эхлэн N хоногийн урамшуулал — Улаанбаатарын цагаар сүүлийн өдрийн 23:59 хүртэл */
  const campaignWindow = (days: number) => {
    const ubNow = new Date(Date.now() + 8 * 3600_000);
    const startUb = Date.UTC(ubNow.getUTCFullYear(), ubNow.getUTCMonth(), ubNow.getUTCDate());
    return {
      startsAt: new Date(startUb - 8 * 3600_000),
      endsAt: new Date(startUb + days * 86_400_000 - 60_000 - 8 * 3600_000),
    };
  };

  type B = {
    file: string;
    title: string;
    subtitle: string;
    linkUrl: string;
    buttonText: string;
    position: "HERO" | "PROMO";
    theme: "light" | "dark";
    bg: string;
    devices: Parameters<typeof bannerSvg>[0]["devices"];
    /** Hero "тайз" загвар: тунгалаг бараа зураг + гэрлийн өнгө */
    stage?: { accent: string; devices: Parameters<typeof stageSvg>[0] };
    /** Урамшууллын хугацаа (хоногоор) — тоолуур харуулна */
    campaignDays?: number;
  };
  const banners: (B & { sortOrder?: number })[] = [
    {
      file: "hero-anker.svg",
      title: "Anker хямдрал — [[20%]] хүртэл",
      subtitle: "Prime, MagGo, Nano power bank, ухаалаг цэнэглэгч. Албан ёсны баталгаатай.",
      campaignDays: 7,
      stage: {
        accent: "#f5b13d",
        devices: [
          { kind: "magpowerbank", color: "#4a505c", x: 300, y: 230, scale: 0.55 },
          { kind: "smartcharger", color: "#c9ccd1", x: 1060, y: 245, scale: 0.55 },
          { kind: "smartcharger", color: "#e4e5e7", x: 470, y: 213, scale: 0.6 },
          { kind: "magpowerbank", color: "#2f343d", x: 900, y: 205, scale: 0.58 },
          { kind: "powerbank", color: "#a7adb5", x: 448, y: -18, scale: 0.88 },
        ],
      },
      linkUrl: "/search?brand=anker&sort=popular",
      buttonText: "Anker бараа үзэх",
      position: "HERO",
      theme: "light",
      bg: "#0d1420",
      sortOrder: -2, // онцлох брэнд — slider-ийн хамгийн эхэнд
      devices: [
        { kind: "powerbank", color: "#3a3d44", x: 760, y: 40, scale: 0.62 },
        { kind: "magpowerbank", color: "#3a4150", x: 960, y: 150, scale: 0.6 },
        { kind: "smartcharger", color: "#d9dadc", x: 1200, y: 260, scale: 0.45 },
      ],
    },
    {
      file: "hero-iqmeet.svg",
      title: "IQMeet — хурлын өрөө нэг товшилтоор",
      subtitle: "4K AI видео бар, PTZ камер, утасгүй танилцуулга. Байгууллага, сургуульд.",
      linkUrl: "/search?brand=iqmeet&sort=popular",
      buttonText: "IQMeet бараа үзэх",
      position: "HERO",
      theme: "dark",
      bg: "#e9edf3",
      sortOrder: -1,
      stage: {
        accent: "#2f7df6",
        devices: [
          { kind: "ptzcam", color: "#2a2b2e", x: 380, y: 183, scale: 0.62 },
          { kind: "speakerphone", color: "#2a2b2e", x: 1000, y: 284, scale: 0.5 },
          { kind: "videobar", color: "#2a2b2e", x: 480, y: 232, scale: 0.8 },
        ],
      },
      devices: [
        { kind: "videobar", color: "#2a2b2e", x: 760, y: -110, scale: 0.75 },
        { kind: "ptzcam", color: "#2a2b2e", x: 820, y: 170, scale: 0.55 },
        { kind: "speakerphone", color: "#2a2b2e", x: 1110, y: 250, scale: 0.45 },
      ],
    },
    {
      file: "hero-iphone-17-pro.svg",
      title: "iPhone 17 Pro",
      subtitle: "Cosmic Orange. Гурван 48MP камер, A19 Pro чип.",
      linkUrl: "/products/iphone-17-pro",
      buttonText: "Дэлгэрэнгүй",
      position: "HERO",
      theme: "light",
      bg: "#101826",
      stage: {
        accent: "#ff7a3d",
        devices: [
          { kind: "phone", color: "#e4703a", view: "back", x: 410, y: 40, scale: 0.72 },
          { kind: "phone", color: "#2e3a55", view: "front", x: 610, y: 60, scale: 0.7 },
        ],
      },
      devices: [
        { kind: "phone", color: "#e4703a", view: "back", x: 860, y: 30, scale: 0.72 },
        { kind: "phone", color: "#2e3a55", view: "front", x: 1080, y: 50, scale: 0.7 },
      ],
    },
    {
      file: "hero-galaxy-s25-ultra.svg",
      title: "Galaxy S25 Ultra",
      subtitle: "₮3,999,000-аас. Хямдрал нөөц дуустал үргэлжилнэ.",
      linkUrl: "/products/galaxy-s25-ultra",
      buttonText: "Худалдан авах",
      position: "HERO",
      theme: "dark",
      bg: "#e8ecf2",
      stage: {
        accent: "#7d8fb3",
        devices: [
          { kind: "phone", color: "#a9b4c2", view: "back", x: 410, y: 40, scale: 0.72 },
          { kind: "phone", color: "#2f3033", view: "front", x: 610, y: 60, scale: 0.7 },
        ],
      },
      devices: [
        { kind: "phone", color: "#a9b4c2", view: "back", x: 880, y: 30, scale: 0.72 },
        { kind: "phone", color: "#2f3033", view: "front", x: 1100, y: 50, scale: 0.7 },
      ],
    },
    {
      file: "hero-gaming.svg",
      title: "Тоглох цаг боллоо",
      subtitle: "PlayStation 5 Pro, Nintendo Switch 2 — шууд нөөцөөс.",
      linkUrl: "/category/consoles",
      buttonText: "Консолууд үзэх",
      position: "HERO",
      theme: "light",
      bg: "#1a1530",
      stage: {
        accent: "#8b5cf6",
        devices: [
          { kind: "console", color: "#f2f2f0", x: 360, y: 40, scale: 0.7 },
          { kind: "handheld", color: "#3a3b3d", x: 580, y: 150, scale: 0.68 },
        ],
      },
      devices: [
        { kind: "console", color: "#f2f2f0", x: 820, y: 40, scale: 0.7 },
        { kind: "handheld", color: "#3a3b3d", x: 980, y: 120, scale: 0.68 },
      ],
    },
    {
      file: "promo-airpods-pro-3.svg",
      title: "AirPods Pro 3",
      subtitle: "Шинэ үеийн дуу чимээ дарах технологи.",
      linkUrl: "/products/airpods-pro-3",
      buttonText: "Үзэх",
      position: "PROMO",
      theme: "dark",
      bg: "#f3f4f7",
      devices: [{ kind: "earbuds", color: "#f4f4f2", x: 900, y: 20, scale: 0.75 }],
    },
    {
      file: "promo-anker-charging.svg",
      title: "Anker цэнэглэх шийдлүүд",
      subtitle: "MagGo 2 Pro, Nano Charger — ₮109,000-аас.",
      linkUrl: "/search?brand=anker",
      buttonText: "Anker бараа үзэх",
      position: "PROMO",
      theme: "light",
      bg: "#121a26",
      devices: [
        { kind: "magpowerbank", color: "#3a4150", x: 840, y: 40, scale: 0.72 },
        { kind: "smartcharger", color: "#d9dadc", x: 1110, y: 120, scale: 0.55 },
      ],
    },
    {
      file: "promo-iqmeet.svg",
      title: "Хурлын өрөөний шийдэл",
      subtitle: "IQMeet видео бар, PTZ камер, утасгүй танилцуулга.",
      linkUrl: "/category/conference",
      buttonText: "Үзэх",
      position: "PROMO",
      theme: "dark",
      bg: "#eef0f4",
      devices: [
        { kind: "videobar", color: "#2a2b2e", x: 800, y: -120, scale: 0.72 },
        { kind: "ptzcam", color: "#2a2b2e", x: 1110, y: 150, scale: 0.55 },
      ],
    },
    {
      file: "promo-macbook-air.svg",
      title: "MacBook Air M4",
      subtitle: "₮3,399,000-аас. Оюутан, сурагчдад.",
      linkUrl: "/products/macbook-air-13-m4",
      buttonText: "Үзэх",
      position: "PROMO",
      theme: "dark",
      bg: "#dfe8f1",
      devices: [{ kind: "laptop", color: "#c5d4e0", x: 860, y: 20, scale: 0.78 }],
    },
  ];

  let sort = 0;
  let created = 0;
  let upgraded = 0;
  for (const b of banners) {
    const legacyUrl = writeImage(`banners/${b.file}`, bannerSvg({ bg: b.bg, devices: b.devices }));
    const imageUrl = b.stage ? writeImage(`banners/stage-${b.file}`, stageSvg(b.stage.devices)) : legacyUrl;
    const design = b.stage ? { layout: "stage", accent: b.stage.accent } : { layout: "cover", accent: null };
    const campaign = b.campaignDays ? campaignWindow(b.campaignDays) : { startsAt: null, endsAt: null };
    sort++;
    // Ижил гарчигтай banner байвал (админ засварласан байж магадгүй) дарж бичихгүй
    const existing = await prisma.banner.findFirst({
      where: { OR: [{ title: b.title }, { imageUrl: legacyUrl }] },
      select: { id: true, sortOrder: true, imageUrl: true },
    });
    if (existing) {
      // Онцлох брэндийн banner-ууд үргэлж эхэнд байх (бусад banner-ын дарааллыг өөрчлөхгүй)
      if (b.sortOrder !== undefined && existing.sortOrder > b.sortOrder) {
        await prisma.banner.update({ where: { id: existing.id }, data: { sortOrder: b.sortOrder } });
      }
      // Хуучин seed зурагтай хэвээр (админ зураг солиогүй) бол шинэ "тайз" загвар руу шилжүүлнэ
      if (b.stage && existing.imageUrl === legacyUrl) {
        await prisma.banner.update({
          where: { id: existing.id },
          data: { title: b.title, imageUrl, ...design, ...campaign, theme: "light" },
        });
        upgraded++;
      }
      continue;
    }
    created++;
    await prisma.banner.create({
      data: {
        title: b.title,
        subtitle: b.subtitle,
        imageUrl,
        linkUrl: b.linkUrl,
        buttonText: b.buttonText,
        position: b.position,
        theme: b.stage ? "light" : b.theme,
        ...design,
        ...campaign,
        sortOrder: b.sortOrder ?? sort,
      },
    });
  }
  console.log(`  ✔ Banner: ${created} шинээр нэмэгдлээ, ${upgraded} шинэ загвар руу шилжлээ (нийт ${await prisma.banner.count()})`);
}

// ───────────── Купон ─────────────
async function seedCoupons() {
  for (const c of COUPONS) {
    const { expiresInDays, ...data } = c as typeof c & { expiresInDays?: number };
    await prisma.coupon.upsert({
      where: { code: data.code },
      update: {},
      create: {
        ...data,
        expiresAt: expiresInDays !== undefined ? new Date(Date.now() + expiresInDays * DAY) : null,
      },
    });
  }
  console.log(`  ✔ ${COUPONS.length} купон (${COUPONS.map((c) => c.code).join(", ")})`);
}

async function main() {
  console.log("🌱 Seed эхэллээ...");
  const authorIds = await seedUsers();
  const { categoryIds, brandIds } = await seedTaxonomy();
  await seedProducts(categoryIds, brandIds, authorIds);
  await seedBanners();
  await seedCoupons();
  console.log("🌱 Seed дууслаа.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
