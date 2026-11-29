import { Router } from "express";
import { addressSchema, idParamSchema } from "@volt/shared";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import * as service from "./addresses.service.js";

export const addressesRouter = Router();

addressesRouter.use(requireAuth);

addressesRouter.get("/", async (req, res) => {
  res.json({ addresses: await service.list(req.user!.id) });
});

addressesRouter.post("/", validate({ body: addressSchema }), async (req, res) => {
  res.status(201).json({ address: await service.create(req.user!.id, req.body) });
});

addressesRouter.patch("/:id", validate({ params: idParamSchema, body: addressSchema }), async (req, res) => {
  res.json({ address: await service.update(req.user!.id, req.params.id as string, req.body) });
});

addressesRouter.patch("/:id/default", validate({ params: idParamSchema }), async (req, res) => {
  res.json({ addresses: await service.setDefault(req.user!.id, req.params.id as string) });
});

addressesRouter.delete("/:id", validate({ params: idParamSchema }), async (req, res) => {
  await service.remove(req.user!.id, req.params.id as string);
  res.status(204).end();
});
