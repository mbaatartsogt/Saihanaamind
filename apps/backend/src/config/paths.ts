import { fileURLToPath } from "node:url";
import { isAbsolute, join, resolve } from "node:path";
import { env } from "./env.js";

/** apps/backend — src/config/ болон dist/config/ хоёроос ижил үр дүн өгнө */
export const BACKEND_ROOT = fileURLToPath(new URL("../../", import.meta.url));

/** Monorepo-ийн үндэс */
export const REPO_ROOT = resolve(BACKEND_ROOT, "../..");

/** Production-д backend өөрөө үйлчлэх build-ууд (байвал): вэб сайт ба аппын вэб хувилбар */
export const WEB_DIST = env.WEB_DIST ? resolve(REPO_ROOT, env.WEB_DIST) : join(REPO_ROOT, "apps", "frontend", "dist");
export const APP_DIST = env.APP_DIST ? resolve(REPO_ROOT, env.APP_DIST) : join(REPO_ROOT, "apps", "mobile", "dist");

export const UPLOAD_DIR = env.UPLOAD_DIR
  ? isAbsolute(env.UPLOAD_DIR)
    ? env.UPLOAD_DIR
    : resolve(BACKEND_ROOT, env.UPLOAD_DIR)
  : join(BACKEND_ROOT, "uploads");
