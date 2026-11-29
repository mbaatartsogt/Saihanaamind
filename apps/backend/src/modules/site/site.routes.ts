import { Router } from "express";
import type { SiteSettingsResponse } from "@volt/shared";
import { getFooter } from "./site.service.js";

export const siteRouter = Router();

/** Нийтийн сайтын тохиргоо (footer). Админ өөрчилбөл 1 минутын дотор харагдана. */
siteRouter.get("/", async (_req, res) => {
  const body: SiteSettingsResponse = { footer: await getFooter() };
  res.set("Cache-Control", "public, max-age=60").json(body);
});
