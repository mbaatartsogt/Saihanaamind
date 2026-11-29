import { MAX_ADDRESSES_PER_USER, type AddressInput } from "@volt/shared";
import type { Address } from "../../generated/prisma/client.js";
import { badRequest, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";

type ParsedAddress = Omit<AddressInput, "isDefault"> & { isDefault: boolean; phone: string };

const toDto = (a: Address) => ({
  id: a.id,
  label: a.label,
  fullName: a.fullName,
  phone: a.phone,
  city: a.city,
  district: a.district,
  khoroo: a.khoroo,
  detail: a.detail,
  isDefault: a.isDefault,
  createdAt: a.createdAt.toISOString(),
  updatedAt: a.updatedAt.toISOString(),
});

const ORDER = [{ isDefault: "desc" as const }, { createdAt: "desc" as const }];

export async function list(userId: string) {
  const rows = await prisma.address.findMany({ where: { userId }, orderBy: ORDER });
  return rows.map(toDto);
}

async function getOwned(userId: string, id: string) {
  const address = await prisma.address.findFirst({ where: { id, userId } });
  if (!address) throw notFound("Хаяг олдсонгүй");
  return address;
}

export async function create(userId: string, input: ParsedAddress) {
  return prisma.$transaction(async (tx) => {
    const count = await tx.address.count({ where: { userId } });
    if (count >= MAX_ADDRESSES_PER_USER) {
      throw badRequest(`Хамгийн ихдээ ${MAX_ADDRESSES_PER_USER} хаяг хадгалах боломжтой`);
    }
    // Анхны хаяг автоматаар үндсэн болно
    const isDefault = input.isDefault || count === 0;
    if (isDefault) await tx.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });

    const address = await tx.address.create({
      data: {
        userId,
        label: input.label ?? null,
        fullName: input.fullName,
        phone: input.phone,
        city: input.city,
        district: input.district,
        khoroo: input.khoroo ?? null,
        detail: input.detail,
        isDefault,
      },
    });
    return toDto(address);
  });
}

export async function update(userId: string, id: string, input: ParsedAddress) {
  const existing = await getOwned(userId, id);
  return prisma.$transaction(async (tx) => {
    // Үндсэн хаягийг "үндсэн биш" болгох боломжгүй — өөр хаягийг үндсэн болгох замаар солино
    const isDefault = existing.isDefault || input.isDefault;
    if (isDefault && !existing.isDefault) {
      await tx.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
    }
    const address = await tx.address.update({
      where: { id },
      data: {
        label: input.label ?? null,
        fullName: input.fullName,
        phone: input.phone,
        city: input.city,
        district: input.district,
        khoroo: input.khoroo ?? null,
        detail: input.detail,
        isDefault,
      },
    });
    return toDto(address);
  });
}

export async function setDefault(userId: string, id: string) {
  await getOwned(userId, id);
  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } }),
    prisma.address.update({ where: { id }, data: { isDefault: true } }),
  ]);
  return list(userId);
}

export async function remove(userId: string, id: string) {
  const existing = await getOwned(userId, id);
  await prisma.$transaction(async (tx) => {
    await tx.address.delete({ where: { id } });
    if (existing.isDefault) {
      const next = await tx.address.findFirst({ where: { userId }, orderBy: { createdAt: "desc" } });
      if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  });
}
