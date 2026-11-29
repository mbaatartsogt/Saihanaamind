import { Router } from "express";
import { productIdParamSchema } from "@volt/shared";
import { notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { productCardSelect, toProductCard } from "../catalog/mappers.js";

export const wishlistRouter = Router();

wishlistRouter.use(requireAuth);

const MAX_WISHLIST = 100;

wishlistRouter.get("/", async (req, res) => {
  const rows = await prisma.wishlist.findMany({
    where: { userId: req.user!.id, product: { isActive: true } },
    orderBy: { createdAt: "desc" },
    select: { product: { select: productCardSelect } },
  });
  res.json({ products: rows.map((r) => toProductCard(r.product)) });
});

/** Зүрхэн тэмдгийн төлөвт — зөвхөн ID-ууд */
wishlistRouter.get("/ids", async (req, res) => {
  const rows = await prisma.wishlist.findMany({ where: { userId: req.user!.id }, select: { productId: true } });
  res.json({ ids: rows.map((r) => r.productId) });
});

wishlistRouter.post("/:productId", validate({ params: productIdParamSchema }), async (req, res) => {
  const userId = req.user!.id;
  const productId = req.params.productId as string;

  const product = await prisma.product.findFirst({ where: { id: productId, isActive: true }, select: { id: true } });
  if (!product) throw notFound("Бараа олдсонгүй");

  const count = await prisma.wishlist.count({ where: { userId } });
  if (count >= MAX_WISHLIST) {
    res.status(400).json({ error: { code: "WISHLIST_FULL", message: `Хадгалсан бараа ${MAX_WISHLIST}-аас хэтрэхгүй` } });
    return;
  }

  // Давхар дарахад алдаа гаргахгүй (idempotent)
  await prisma.wishlist.upsert({
    where: { userId_productId: { userId, productId } },
    update: {},
    create: { userId, productId },
  });
  res.status(201).json({ ok: true });
});

wishlistRouter.delete("/:productId", validate({ params: productIdParamSchema }), async (req, res) => {
  await prisma.wishlist.deleteMany({ where: { userId: req.user!.id, productId: req.params.productId as string } });
  res.status(204).end();
});
