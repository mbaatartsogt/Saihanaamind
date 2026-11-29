import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import express, { Router } from "express";
import type { UploadResponse } from "@volt/shared";
import { UPLOAD_DIR } from "../../config/paths.js";
import { AppError, badRequest } from "../../lib/errors.js";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/**
 * Файлын эхний байтуудаар (magic bytes) төрлийг тодорхойлно — Content-Type, нэрийн өргөтгөлд итгэхгүй.
 * SVG-г зөвшөөрөхгүй (дотор нь script байж болно).
 */
function detectImage(buf: Buffer): { ext: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return { ext: "webp" };
  if (buf.subarray(0, 6).toString("ascii") === "GIF87a" || buf.subarray(0, 6).toString("ascii") === "GIF89a") return { ext: "gif" };
  if (buf.subarray(4, 8).toString("ascii") === "ftyp" && ["avif", "avis"].includes(buf.subarray(8, 12).toString("ascii"))) {
    return { ext: "avif" };
  }
  return null;
}

const FOLDERS = ["products", "banners", "brands", "categories"] as const;
type Folder = (typeof FOLDERS)[number];

export const uploadsRouter = Router();

/**
 * POST /admin/uploads?folder=products
 * Body: зургийн түүхий байт (Content-Type: image/jpeg | image/png | image/webp | image/avif | image/gif)
 */
uploadsRouter.post(
  "/",
  express.raw({ type: ["image/*", "application/octet-stream"], limit: MAX_UPLOAD_BYTES }),
  async (req, res) => {
    const body = req.body as unknown;
    if (!Buffer.isBuffer(body) || body.length === 0) {
      throw badRequest("Зургийн файл илгээнэ үү (JPG, PNG, WEBP, AVIF, GIF)");
    }
    const kind = detectImage(body);
    if (!kind) throw new AppError(415, "Зөвхөн JPG, PNG, WEBP, AVIF, GIF зураг оруулна", "UNSUPPORTED_MEDIA_TYPE");

    const folderParam = String(req.query.folder ?? "products");
    const folder: Folder = (FOLDERS as readonly string[]).includes(folderParam) ? (folderParam as Folder) : "products";
    const now = new Date();
    const month = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const dir = join(UPLOAD_DIR, folder, month);
    const name = `${randomBytes(12).toString("hex")}.${kind.ext}`;

    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, name), body, { flag: "wx" });

    const response: UploadResponse = { url: `/uploads/${folder}/${month}/${name}` };
    res.status(201).json(response);
  },
);
