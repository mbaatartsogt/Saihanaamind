import { Router } from "express";
import { z } from "zod";
import {
  adminBannerSchema,
  adminBrandSchema,
  adminConfirmPaymentSchema,
  adminCategorySchema,
  adminCouponSchema,
  adminDashboardQuerySchema,
  adminOrderListQuerySchema,
  adminOrderStatusSchema,
  adminProductListQuerySchema,
  adminProductPatchSchema,
  adminProductSchema,
  adminReorderSchema,
  adminReviewListQuerySchema,
  adminReviewStatusSchema,
  adminStockSchema,
  adminUserListQuerySchema,
  adminUserPatchSchema,
  footerSettingsSchema,
  idParamSchema,
  loginSchema,
  orderNumberParamSchema,
} from "@volt/shared";
import { requireAdmin } from "../../middleware/auth.js";
import { adminLoginLimiter } from "../../middleware/rateLimit.js";
import * as auth from "../auth/auth.controller.js";
import { validate } from "../../middleware/validate.js";
import * as content from "./content.admin.service.js";
import { getDashboard, getLowStock } from "./dashboard.service.js";
import * as orders from "./orders.admin.service.js";
import * as products from "./products.admin.service.js";
import * as site from "../site/site.service.js";
import { uploadsRouter } from "./uploads.js";

export const adminRouter = Router();

adminRouter.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// ───────────── Админы нэвтрэлт (дэлгүүрээс тусдаа cookie: volt_admin_*) ─────────────
adminRouter.post("/auth/login", adminLoginLimiter, validate({ body: loginSchema }), auth.adminLogin);
adminRouter.post("/auth/refresh", auth.adminRefresh);
adminRouter.post("/auth/logout", auth.adminLogout);

// Үүнээс доош: нэвтэрсэн, DB дээр ADMIN эрхтэй, идэвхтэй хэрэглэгч
adminRouter.use(requireAdmin);
adminRouter.get("/auth/me", auth.adminMe);

type Q<T extends z.ZodType> = z.output<T>;
const q = <T extends z.ZodType>(req: { validatedQuery?: unknown }) => req.validatedQuery as Q<T>;

// ───────────── Dashboard ─────────────

adminRouter.get("/dashboard", validate({ query: adminDashboardQuerySchema }), async (req, res) => {
  res.json(await getDashboard(q<typeof adminDashboardQuerySchema>(req).days));
});

adminRouter.get("/low-stock", async (_req, res) => {
  res.json(await getLowStock(100));
});

// ───────────── Зураг ─────────────

adminRouter.use("/uploads", uploadsRouter);

// ───────────── Бараа ─────────────

adminRouter.get("/products", validate({ query: adminProductListQuerySchema }), async (req, res) => {
  res.json(await products.listProducts(q<typeof adminProductListQuerySchema>(req)));
});

adminRouter.get("/products/:id", validate({ params: idParamSchema }), async (req, res) => {
  res.json({ product: await products.getProduct(req.params.id as string) });
});

adminRouter.post("/products", validate({ body: adminProductSchema }), async (req, res) => {
  res.status(201).json({ product: await products.createProduct(req.body) });
});

adminRouter.put("/products/:id", validate({ params: idParamSchema, body: adminProductSchema }), async (req, res) => {
  res.json({ product: await products.updateProduct(req.params.id as string, req.body) });
});

adminRouter.patch("/products/:id", validate({ params: idParamSchema, body: adminProductPatchSchema }), async (req, res) => {
  await products.patchProduct(req.params.id as string, req.body);
  res.json({ ok: true });
});

adminRouter.delete("/products/:id", validate({ params: idParamSchema }), async (req, res) => {
  await products.deleteProduct(req.params.id as string);
  res.status(204).end();
});

adminRouter.post("/variants/:id/stock", validate({ params: idParamSchema, body: adminStockSchema }), async (req, res) => {
  res.json({ variant: await products.adjustStock(req.params.id as string, req.body.mode, req.body.value) });
});

// ───────────── Ангилал, брэнд ─────────────

adminRouter.get("/categories", async (_req, res) => {
  res.json({ categories: await content.listCategories() });
});
adminRouter.post("/categories", validate({ body: adminCategorySchema }), async (req, res) => {
  res.status(201).json(await content.createCategory(req.body));
});
adminRouter.put("/categories/:id", validate({ params: idParamSchema, body: adminCategorySchema }), async (req, res) => {
  res.json(await content.updateCategory(req.params.id as string, req.body));
});
adminRouter.delete("/categories/:id", validate({ params: idParamSchema }), async (req, res) => {
  await content.deleteCategory(req.params.id as string);
  res.status(204).end();
});

adminRouter.get("/brands", async (_req, res) => {
  res.json({ brands: await content.listBrands() });
});
adminRouter.post("/brands", validate({ body: adminBrandSchema }), async (req, res) => {
  res.status(201).json(await content.createBrand(req.body));
});
adminRouter.put("/brands/:id", validate({ params: idParamSchema, body: adminBrandSchema }), async (req, res) => {
  res.json(await content.updateBrand(req.params.id as string, req.body));
});
adminRouter.delete("/brands/:id", validate({ params: idParamSchema }), async (req, res) => {
  await content.deleteBrand(req.params.id as string);
  res.status(204).end();
});

// ───────────── Захиалга ─────────────

adminRouter.get("/orders", validate({ query: adminOrderListQuerySchema }), async (req, res) => {
  res.json(await orders.listOrders(q<typeof adminOrderListQuerySchema>(req)));
});

adminRouter.get("/orders/:orderNumber", validate({ params: orderNumberParamSchema }), async (req, res) => {
  res.json({ order: await orders.getOrderDetail(req.params.orderNumber as string) });
});

adminRouter.post(
  "/orders/:orderNumber/status",
  validate({ params: orderNumberParamSchema, body: adminOrderStatusSchema }),
  async (req, res) => {
    const order = await orders.changeStatus(req.params.orderNumber as string, req.body.status, req.body.reason, req.user!.id, req.ip);
    res.json({ order });
  },
);

adminRouter.post("/orders/:orderNumber/check-payment", validate({ params: orderNumberParamSchema }), async (req, res) => {
  res.json({ order: await orders.checkPayment(req.params.orderNumber as string, req.ip) });
});

adminRouter.post(
  "/orders/:orderNumber/confirm-payment",
  validate({ params: orderNumberParamSchema, body: adminConfirmPaymentSchema }),
  async (req, res) => {
    const order = await orders.confirmPayment(req.params.orderNumber as string, req.body.amount, req.body.note, req.user!.id, req.ip);
    res.json({ order });
  },
);

adminRouter.post("/orders/:orderNumber/refund", validate({ params: orderNumberParamSchema }), async (req, res) => {
  res.json({ order: await orders.markRefunded(req.params.orderNumber as string, req.user!.id, req.ip) });
});

// ───────────── Купон ─────────────

adminRouter.get("/coupons", async (_req, res) => {
  res.json({ coupons: await content.listCoupons() });
});
adminRouter.post("/coupons", validate({ body: adminCouponSchema }), async (req, res) => {
  res.status(201).json(await content.createCoupon(req.body));
});
adminRouter.put("/coupons/:id", validate({ params: idParamSchema, body: adminCouponSchema }), async (req, res) => {
  res.json(await content.updateCoupon(req.params.id as string, req.body));
});
adminRouter.delete("/coupons/:id", validate({ params: idParamSchema }), async (req, res) => {
  await content.deleteCoupon(req.params.id as string);
  res.status(204).end();
});

// ───────────── Banner ─────────────

adminRouter.get("/banners", async (_req, res) => {
  res.json({ banners: await content.listBanners() });
});
adminRouter.post("/banners", validate({ body: adminBannerSchema }), async (req, res) => {
  res.status(201).json(await content.createBanner(req.body));
});
adminRouter.put("/banners/reorder", validate({ body: adminReorderSchema }), async (req, res) => {
  await content.reorderBanners(req.body.ids);
  res.json({ ok: true });
});
adminRouter.put("/banners/:id", validate({ params: idParamSchema, body: adminBannerSchema }), async (req, res) => {
  res.json(await content.updateBanner(req.params.id as string, req.body));
});
adminRouter.delete("/banners/:id", validate({ params: idParamSchema }), async (req, res) => {
  await content.deleteBanner(req.params.id as string);
  res.status(204).end();
});

// ───────────── Сэтгэгдэл ─────────────

adminRouter.get("/reviews", validate({ query: adminReviewListQuerySchema }), async (req, res) => {
  res.json(await content.listReviews(q<typeof adminReviewListQuerySchema>(req)));
});
adminRouter.patch("/reviews/:id", validate({ params: idParamSchema, body: adminReviewStatusSchema }), async (req, res) => {
  await content.setReviewStatus(req.params.id as string, req.body.status);
  res.json({ ok: true });
});
adminRouter.delete("/reviews/:id", validate({ params: idParamSchema }), async (req, res) => {
  await content.deleteReview(req.params.id as string);
  res.status(204).end();
});

// ───────────── Сайтын тохиргоо ─────────────

adminRouter.get("/settings/footer", async (_req, res) => {
  res.json({ footer: await site.getFooter() });
});
adminRouter.put("/settings/footer", validate({ body: footerSettingsSchema }), async (req, res) => {
  res.json({ footer: await site.updateFooter(req.body, req.user!.id) });
});

// ───────────── Хэрэглэгч ─────────────

adminRouter.get("/users", validate({ query: adminUserListQuerySchema }), async (req, res) => {
  res.json(await content.listUsers(q<typeof adminUserListQuerySchema>(req)));
});
adminRouter.patch("/users/:id", validate({ params: idParamSchema, body: adminUserPatchSchema }), async (req, res) => {
  await content.patchUser(req.params.id as string, req.user!.id, req.body);
  res.json({ ok: true });
});
