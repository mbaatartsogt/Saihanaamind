import { zodResolver } from "@hookform/resolvers/zod";
import { createReviewSchema, formatDate, REVIEW_SORTS, type CreateReviewInput } from "@volt/shared";
import { BadgeCheck, Star } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/features/auth/hooks";
import { useCreateReview, useReviews } from "@/features/catalog/hooks";
import { getErrorCode, getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Stars } from "./Rating";

const SORT_LABELS: Record<(typeof REVIEW_SORTS)[number], string> = {
  newest: "Шинэ нь эхэндээ",
  highest: "Өндөр үнэлгээ",
  lowest: "Бага үнэлгээ",
};

function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div role="radiogroup" aria-label="Үнэлгээ" className="flex gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} од`}
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          className="rounded p-0.5"
        >
          <Star
            className={cn("size-8 transition-colors", (hover || value) >= n ? "fill-amber-400 text-amber-400" : "text-line")}
            strokeWidth={1.5}
          />
        </button>
      ))}
    </div>
  );
}

function ReviewForm({ slug }: { slug: string }) {
  const create = useCreateReview(slug);
  const [done, setDone] = useState<string | null>(null);
  const form = useForm<CreateReviewInput>({
    resolver: zodResolver(createReviewSchema),
    defaultValues: { rating: 0, title: "", comment: "" },
  });
  const { errors } = form.formState;

  if (done) {
    return (
      <p className="rounded-lg bg-surface p-5 text-[15px]" role="status">
        {done}
      </p>
    );
  }

  return (
    <form
      noValidate
      className="space-y-4 rounded-lg border border-line p-5"
      onSubmit={form.handleSubmit((values) =>
        create.mutate(values, {
          onSuccess: (message) => setDone(message),
          onError: (err) => {
            if (getErrorCode(err) === "REVIEW_EXISTS") setDone(getErrorMessage(err));
            else toast.error(getErrorMessage(err));
          },
        }),
      )}
    >
      <p className="font-semibold">Сэтгэгдэл бичих</p>
      <div>
        <Controller control={form.control} name="rating" render={({ field }) => <StarInput value={Number(field.value)} onChange={field.onChange} />} />
        {errors.rating && <p className="mt-1 text-[13px] text-sale">Үнэлгээ сонгоно уу</p>}
      </div>
      <Field label="Гарчиг" optional error={errors.title?.message}>
        <Input placeholder="Нэг өгүүлбэрээр" {...form.register("title")} />
      </Field>
      <Field label="Сэтгэгдэл" error={errors.comment?.message}>
        <Textarea rows={4} placeholder="Юу таалагдсан, юу таалагдаагүй вэ?" {...form.register("comment")} />
      </Field>
      <Button type="submit" loading={create.isPending}>
        Сэтгэгдэл илгээх
      </Button>
    </form>
  );
}

export function Reviews({ slug }: { slug: string }) {
  const [sort, setSort] = useState<(typeof REVIEW_SORTS)[number]>("newest");
  const [page, setPage] = useState(1);
  const { data, isPending } = useReviews(slug, sort, page);
  const { data: user } = useMe();
  const location = useLocation();

  if (isPending || !data) return <Skeleton className="h-48 w-full" />;
  const { summary } = data;

  return (
    <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
      <div>
        <div className="flex items-end gap-3">
          <span className="text-5xl font-semibold tracking-[-0.03em] tabular-nums">{summary.average.toFixed(1)}</span>
          <div className="pb-1.5">
            <Stars value={summary.average} size={16} />
            <p className="mt-1 text-sm text-muted">{summary.count} сэтгэгдэл</p>
          </div>
        </div>
        <ul className="mt-5 space-y-1.5" aria-label="Үнэлгээний тархалт">
          {([5, 4, 3, 2, 1] as const).map((n) => {
            const c = summary.distribution[n];
            const pct = summary.count ? (c / summary.count) * 100 : 0;
            return (
              <li key={n} className="flex items-center gap-3 text-sm">
                <span className="w-3 tabular-nums text-muted">{n}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                </span>
                <span className="w-6 text-right tabular-nums text-muted">{c}</span>
              </li>
            );
          })}
        </ul>
        <div className="mt-6">
          {user ? (
            <ReviewForm slug={slug} />
          ) : (
            <p className="text-sm text-muted">
              Сэтгэгдэл бичихийн тулд{" "}
              <Link to={`/login?redirect=${encodeURIComponent(location.pathname)}`} className="font-medium text-volt hover:underline">
                нэвтэрнэ үү
              </Link>
              .
            </p>
          )}
        </div>
      </div>

      <div>
        {data.total > 0 && (
          <div className="flex justify-end">
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted">Эрэмбэ</span>
              <Select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as typeof sort);
                  setPage(1);
                }}
                className="h-9 w-auto rounded-full text-sm"
              >
                {REVIEW_SORTS.map((s) => (
                  <option key={s} value={s}>
                    {SORT_LABELS[s]}
                  </option>
                ))}
              </Select>
            </label>
          </div>
        )}
        {data.items.length === 0 ? (
          <p className="py-10 text-center text-muted">Энэ бараанд одоогоор сэтгэгдэл алга. Анхны сэтгэгдлийг та үлдээгээрэй.</p>
        ) : (
          <ul className="divide-y divide-line">
            {data.items.map((r) => (
              <li key={r.id} className="py-6">
                <div className="flex items-center gap-3">
                  <Stars value={r.rating} size={14} />
                  {r.title && <p className="font-semibold">{r.title}</p>}
                </div>
                <p className="mt-2 max-w-prose text-[15px] leading-relaxed">{r.comment}</p>
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                  <span>{r.author}</span>
                  <span>{formatDate(r.createdAt)}</span>
                  {r.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-success">
                      <BadgeCheck className="size-3.5" /> Худалдан авсан
                    </span>
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
        {data.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Өмнөх
            </Button>
            <span className="text-sm text-muted tabular-nums">
              {page} / {data.totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
              Дараах
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
