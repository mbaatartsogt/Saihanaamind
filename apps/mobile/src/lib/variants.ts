import type { VariantDto } from "@volt/shared";

export type Axis = "color" | "storage" | "ram";
export const AXES: Axis[] = ["color", "storage", "ram"];
export const AXIS_LABEL: Record<Axis, string> = { color: "Өнгө", storage: "Санах ой", ram: "RAM" };

/** Нэг тэнхлэгийн утгыг солиход бусад сонголтыг аль болох хадгалсан хамгийн тохирох variant (вэбтэй ижил) */
export function pickVariant(variants: VariantDto[], current: VariantDto, axis: Axis, value: string): VariantDto {
  const candidates = variants.filter((v) => v[axis] === value);
  const others = AXES.filter((a) => a !== axis);
  const score = (v: VariantDto) => others.filter((a) => v[a] === current[a]).length * 2 + (v.stockStatus !== "out_of_stock" ? 1 : 0);
  return candidates.sort((a, b) => score(b) - score(a))[0] ?? current;
}

/** Анхны сонголт: нөөцөд байгаа хамгийн хямд */
export function defaultVariant(variants: VariantDto[]): VariantDto | undefined {
  const inStock = variants.filter((v) => v.stockStatus !== "out_of_stock");
  return [...(inStock.length ? inStock : variants)].sort((a, b) => a.price - b.price)[0];
}

export function visibleAxes(variants: VariantDto[]): Axis[] {
  return AXES.filter((axis) => {
    const values = new Set(variants.map((v) => v[axis]).filter(Boolean));
    return axis === "color" ? values.size >= 1 : values.size > 1;
  });
}

/** Тухайн утга бусад сонголттой хослох variant, мөн дууссан эсэх */
export function optionState(variants: VariantDto[], selected: VariantDto, axis: Axis, value: string) {
  const match = variants.find((v) => v[axis] === value && AXES.every((a) => a === axis || !selected[a] || v[a] === selected[a]));
  const soldOut = match ? match.stockStatus === "out_of_stock" : variants.filter((v) => v[axis] === value).every((v) => v.stockStatus === "out_of_stock");
  return { match, soldOut, dim: !match || soldOut };
}
