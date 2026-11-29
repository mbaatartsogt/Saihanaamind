import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Router } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { installMongolianZodErrors } from "@volt/shared";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { prisma } from "./lib/prisma.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { APP_DIST, UPLOAD_DIR, WEB_DIST } from "./config/paths.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { siteRouter } from "./modules/site/site.routes.js";
import { addressesRouter } from "./modules/addresses/addresses.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { cartRouter, couponsRouter } from "./modules/cart/cart.routes.js";
import { catalogRouter } from "./modules/catalog/catalog.routes.js";
import { ordersRouter } from "./modules/orders/orders.routes.js";
import { paymentsRouter } from "./modules/payments/payments.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";
import { wishlistRouter } from "./modules/wishlist/wishlist.routes.js";

installMongolianZodErrors();

/**
 * Production-д вэб сайт (apps/frontend/dist) болон аппын вэб хувилбарыг (apps/mobile/dist → /app)
 * API-тай нэг сервер, нэг домэйноос үйлчилнэ — cookie, CORS асуудалгүй, нэг үнэгүй сервер хангална.
 */
function serveBuilds(app: express.Express) {
  const hasWeb = existsSync(join(WEB_DIST, "index.html"));
  const hasApp = existsSync(join(APP_DIST, "index.html"));
  if (!hasWeb && !hasApp) return;

  const assets = { maxAge: "1y", immutable: true, index: false } as const;
  if (hasApp) {
    app.use("/app/_expo", express.static(join(APP_DIST, "_expo"), assets));
    app.use("/app", express.static(APP_DIST, { index: false, maxAge: "1h" }));
  }
  if (hasWeb) {
    app.use("/assets", express.static(join(WEB_DIST, "assets"), assets));
    app.use(express.static(WEB_DIST, { index: false, maxAge: "1h" }));
  }

  // SPA: файлгүй GET хүсэлтэд index.html (client-side routing)
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    if (req.path.startsWith("/api/") || req.path.startsWith("/uploads/")) return next();
    if (!req.accepts("html")) return next();
    const isApp = req.path === "/app" || req.path.startsWith("/app/");
    if (isApp ? !hasApp : !hasWeb) return next();
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(join(isApp ? APP_DIST : WEB_DIST, "index.html"));
  });
  logger.info({ web: hasWeb, app: hasApp }, "Вэб build-уудыг үйлчилж байна");
}

export function createApp() {
  const app = express();

  app.set("trust proxy", env.TRUST_PROXY);
  app.disable("x-powered-by");

  app.use(
    helmet({
      // Зураг (uploads) өөр origin-оос ачаалагдах боломжтой байх
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.use(
    cors({
      origin(origin, cb) {
        // Same-origin болон server-to-server (origin байхгүй) хүсэлтийг зөвшөөрнө
        if (!origin || env.corsOrigins.includes(origin)) return cb(null, true);
        // Хөгжүүлэлтэд компьютер дээрх бүх localhost порт (вэб 5173, апп 8081 г.м.) — .env-д нэмэхгүйгээр
        if (!env.isProd && /^http:\/\/(localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(origin)) return cb(null, true);
        cb(null, false);
      },
      credentials: true,
    }),
  );
  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url === "/api/v1/health" },
      customLogLevel: (_req, res, err) => (err || res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info"),
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));
  app.use(cookieParser());

  // Барааны зураг (local upload, seed зураг)
  app.use(
    "/uploads",
    express.static(UPLOAD_DIR, {
      maxAge: env.isProd ? "30d" : 0,
      immutable: env.isProd,
      fallthrough: false,
      dotfiles: "deny",
      setHeaders: (res) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
        // SVG дотор script ажиллахаас хамгаална
        res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; sandbox");
      },
    }),
  );

  const api = Router();
  api.use(apiLimiter);

  api.get("/health", async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  api.use("/admin", adminRouter);
  api.use("/site", siteRouter);
  api.use("/auth", authRouter);
  api.use("/users", usersRouter);
  api.use("/addresses", addressesRouter);
  api.use("/", catalogRouter);
  api.use("/cart", cartRouter);
  api.use("/coupons", couponsRouter);
  api.use("/wishlist", wishlistRouter);
  api.use("/orders", ordersRouter);
  api.use("/payments", paymentsRouter);

  app.use("/api/v1", api);

  serveBuilds(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
