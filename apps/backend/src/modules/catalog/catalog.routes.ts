import { Router, type Response } from "express";
import { z } from "zod";
import {
  compareQuerySchema,
  createReviewSchema,
  productListQuerySchema,
  reviewListQuerySchema,
  searchSuggestQuerySchema,
  slugParamSchema,
} from "@volt/shared";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import * as reviews from "../reviews/reviews.service.js";
import * as catalog from "./catalog.service.js";

export const catalogRouter = Router();

/** Нийтийн мэдээлэлд богино cache (CDN/browser) */
const cache = (res: Response, seconds: number) =>
  res.set("Cache-Control", `public, max-age=${seconds}, stale-while-revalidate=${seconds * 5}`);

catalogRouter.get("/home", async (_req, res) => {
  cache(res, 60);
  res.json(await catalog.getHome());
});

catalogRouter.get("/spotlights", async (_req, res) => {
  cache(res, 300);
  // Цэсэнд зөвхөн брэнд, ангилал хэрэгтэй — бараа илгээхгүй
  const spotlights = await catalog.getSpotlights();
  res.json({ spotlights: spotlights.map((s) => ({ ...s, products: [] })) });
});

catalogRouter.get("/categories", async (_req, res) => {
  cache(res, 300);
  res.json({ categories: await catalog.getCategoryTree() });
});

catalogRouter.get("/brands", async (_req, res) => {
  cache(res, 300);
  res.json({ brands: await catalog.getBrands() });
});

catalogRouter.get(
  "/banners",
  validate({ query: z.object({ position: z.enum(["HERO", "PROMO"]).default("HERO") }) }),
  async (req, res) => {
    const { position } = req.validatedQuery as { position: "HERO" | "PROMO" };
    cache(res, 60);
    res.json({ banners: await catalog.getBanners(position) });
  },
);

catalogRouter.get("/products", validate({ query: productListQuerySchema }), async (req, res) => {
  cache(res, 30);
  res.json(await catalog.listProducts(req.validatedQuery as catalog.ListQuery));
});

// :slug-ээс өмнө байх ёстой
catalogRouter.get("/products/search/suggest", validate({ query: searchSuggestQuerySchema }), async (req, res) => {
  const { q } = req.validatedQuery as { q: string };
  cache(res, 30);
  res.json(await catalog.suggest(q));
});

catalogRouter.get("/products/compare", validate({ query: compareQuerySchema }), async (req, res) => {
  const { ids } = req.validatedQuery as { ids: string[] };
  res.json(await catalog.compare(ids));
});

catalogRouter.get("/products/:slug", validate({ params: slugParamSchema }), async (req, res) => {
  cache(res, 30);
  res.json({ product: await catalog.getProduct(req.params.slug as string) });
});

catalogRouter.get("/products/:slug/related", validate({ params: slugParamSchema }), async (req, res) => {
  cache(res, 60);
  res.json({ products: await catalog.getRelated(req.params.slug as string) });
});

catalogRouter.get(
  "/products/:slug/reviews",
  validate({ params: slugParamSchema, query: reviewListQuerySchema }),
  async (req, res) => {
    const q = req.validatedQuery as { sort: "newest" | "highest" | "lowest"; page: number; limit: number };
    res.json(await reviews.listReviews(req.params.slug as string, q));
  },
);

catalogRouter.post(
  "/products/:slug/reviews",
  requireAuth,
  validate({ params: slugParamSchema, body: createReviewSchema }),
  async (req, res) => {
    res.status(201).json(await reviews.createReview(req.user!.id, req.params.slug as string, req.body));
  },
);
