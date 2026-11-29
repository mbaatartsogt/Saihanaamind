import { zodResolver } from "@hookform/resolvers/zod";
import {
  DEFAULT_FOOTER,
  footerSettingsSchema,
  PERK_ICON_LABELS,
  PERK_ICONS,
  SOCIAL_KEYS,
  SOCIAL_LABELS,
  type SocialKey,
  type FooterSettings,
  type FooterSettingsInput,
} from "@volt/shared";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/admin/ui";
import { FooterContent, PERK_ICON_COMPONENTS, useFooterMethods } from "@/components/layout/Footer";
import { SocialIcon } from "@/components/layout/SocialLinks";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminFooter, useSaveFooter } from "@/features/admin/api";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { usePageTitle } from "@/lib/usePageTitle";
import { cn } from "@/lib/utils";

const SOCIAL_PLACEHOLDERS: Record<SocialKey, string> = {
  facebook: "https://www.facebook.com/…",
  instagram: "https://www.instagram.com/…",
  youtube: "https://www.youtube.com/@…",
  tiktok: "https://www.tiktok.com/@…",
  x: "https://x.com/…",
  threads: "https://www.threads.net/@…",
};

export default function SettingsPage() {
  usePageTitle("Тохиргоо");
  const { data, isPending } = useAdminFooter();
  const save = useSaveFooter();
  const form = useForm<FooterSettingsInput, unknown, FooterSettings>({
    resolver: zodResolver(footerSettingsSchema),
    defaultValues: DEFAULT_FOOTER,
  });
  const { register, control, handleSubmit, reset, setError, formState } = form;
  const hours = useFieldArray({ control, name: "hours" });
  const perks = useFieldArray({ control, name: "perks" });
  const methods = useFooterMethods();
  const live = useWatch({ control }) as FooterSettingsInput;

  useEffect(() => {
    if (data) reset(data);
  }, [data, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync(values);
      reset(saved);
      toast.success("Хадгалагдлаа — сайтын доод хэсэгт шууд харагдана");
    } catch (err) {
      if (!applyServerErrors(err, setError)) toast.error(getErrorMessage(err));
    }
  });

  // Урьдчилан харахад зөвхөн бөглөсөн мөрүүд
  const preview: FooterSettings = {
    ...DEFAULT_FOOTER,
    ...live,
    hours: (live.hours ?? []).filter((h) => h?.label || h?.value).map((h) => ({ label: h?.label ?? "", value: h?.value ?? "" })),
    socials: { ...DEFAULT_FOOTER.socials, ...(live.socials ?? {}) },
    perks: (live.perks ?? [])
      .filter((p) => p?.title)
      .map((p) => ({ icon: p?.icon ?? "shield", title: p?.title ?? "", text: p?.text ?? "" })),
  } as FooterSettings;
  const e = formState.errors;

  if (isPending) return <Skeleton className="h-[600px] rounded-xl" />;

  return (
    <form onSubmit={onSubmit} noValidate>
      <PageHeader
        title="Тохиргоо"
        description="Сайтын доод хэсэгт (footer) харагдах мэдээлэл. Давуу талууд нэвтрэх хуудсанд ч гарна."
        actions={
          <>
            <Button type="button" variant="ghost" size="sm" onClick={() => reset(DEFAULT_FOOTER, { keepDefaultValues: true })}>
              <RotateCcw /> Анхдагч утга
            </Button>
            <Button type="submit" variant="ink" size="sm" loading={save.isPending} disabled={!formState.isDirty}>
              Хадгалах
            </Button>
          </>
        }
      />

      <section className="mb-6" aria-label="Урьдчилан харах">
        <p className="mb-2 text-[13px] font-medium text-muted">Урьдчилан харах — бичих явцад шууд шинэчлэгдэнэ</p>
        <div className="pointer-events-none overflow-hidden rounded-2xl border border-line bg-canvas shadow-[0_1px_2px_rgba(16,24,40,0.04)]" aria-hidden>
          <FooterContent footer={preview} methods={methods} />
        </div>
      </section>

      <Panel
        title={
          <span>
            Давуу талууд <span className="ml-1 text-[13px] font-normal text-muted">footer-ийн дээд мөр · ихдээ 4</span>
          </span>
        }
        className="mb-4"
        actions={
          perks.fields.length < 4 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => perks.append({ icon: "badge", title: "", text: "" })}
            >
              <Plus /> Нэмэх
            </Button>
          ) : undefined
        }
      >
        {perks.fields.length === 0 ? (
          <p className="text-sm text-muted">Давуу талын мөр харуулахгүй. "Нэмэх" дарж оруулна.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {perks.fields.map((f, i) => (
              <li key={f.id} className="rounded-xl border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <Controller
                    control={control}
                    name={`perks.${i}.icon`}
                    render={({ field }) => (
                      <div role="radiogroup" aria-label="Дүрс" className="flex flex-wrap gap-1.5">
                        {PERK_ICONS.map((icon) => {
                          const Icon = PERK_ICON_COMPONENTS[icon];
                          const active = field.value === icon;
                          return (
                            <button
                              key={icon}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              aria-label={PERK_ICON_LABELS[icon]}
                              title={PERK_ICON_LABELS[icon]}
                              onClick={() => field.onChange(icon)}
                              className={cn(
                                "flex size-9 items-center justify-center rounded-lg border transition-colors",
                                active ? "border-ink bg-volt-soft text-ink" : "border-line text-muted hover:border-muted hover:text-ink",
                              )}
                            >
                              <Icon className="size-[18px]" strokeWidth={1.75} />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-9 shrink-0 text-sale"
                    onClick={() => perks.remove(i)}
                    aria-label="Устгах"
                  >
                    <Trash2 />
                  </Button>
                </div>
                <div className="mt-3 grid gap-3">
                  <Field label="Гарчиг" error={e.perks?.[i]?.title?.message}>
                    <Input {...register(`perks.${i}.title`)} placeholder="24 цагт хүргэнэ" />
                  </Field>
                  <Field label="Тайлбар" optional error={e.perks?.[i]?.text?.message}>
                    <Input {...register(`perks.${i}.text`)} placeholder="Улаанбаатар дотор…" />
                  </Field>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <div className="space-y-4">
          <Panel title="Дэлгүүрийн тухай">
            <Field label="Товч танилцуулга" optional error={e.about?.message} hint="Footer-ийн зүүн талд, дэлгүүрийн нэрийн доор">
              <Textarea rows={3} {...register("about")} />
            </Field>
          </Panel>

          <Panel title="Холбоо барих">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Утас" optional error={e.phone?.message}>
                <Input {...register("phone")} placeholder="7700-1234" inputMode="tel" />
              </Field>
              <Field label="Имэйл" optional error={e.email?.message}>
                <Input type="email" {...register("email")} placeholder="hello@saihanaamind.mn" />
              </Field>
              <Field label="Хаяг" optional error={e.address?.message} className="sm:col-span-2">
                <Input {...register("address")} placeholder="Сүхбаатар дүүрэг, Сөүлийн гудамж 14" />
              </Field>
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel
            title="Цагийн хуваарь"
            actions={
              hours.fields.length < 6 ? (
                <Button type="button" variant="outline" size="sm" onClick={() => hours.append({ label: "", value: "" })}>
                  <Plus /> Мөр
                </Button>
              ) : undefined
            }
          >
            {hours.fields.length === 0 ? (
              <p className="text-sm text-muted">Цагийн хуваарь харуулахгүй. "Мөр" дарж нэмнэ.</p>
            ) : (
              <div className="space-y-2">
                {hours.fields.map((f, i) => (
                  <div key={f.id} className="grid grid-cols-[1fr_1fr_40px] gap-2">
                    <Input aria-label="Өдөр" {...register(`hours.${i}.label`)} placeholder="Даваа–Баасан" className="h-10 text-sm" />
                    <Input aria-label="Цаг" {...register(`hours.${i}.value`)} placeholder="10:00–20:00" className="h-10 text-sm" />
                    <Button type="button" variant="ghost" size="icon" className="size-10 text-sale" onClick={() => hours.remove(i)} aria-label="Мөр устгах">
                      <Trash2 />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Сошиал хаяг">
            <div className="grid gap-4 sm:grid-cols-2">
              {SOCIAL_KEYS.map((k) => (
                <Field
                  key={k}
                  label={
                    <span className="inline-flex items-center gap-1.5">
                      <SocialIcon name={k} className="size-3.5" />
                      {SOCIAL_LABELS[k]}
                    </span>
                  }
                  optional
                  error={e.socials?.[k]?.message}
                >
                  <Input {...register(`socials.${k}`)} placeholder={SOCIAL_PLACEHOLDERS[k]} inputMode="url" />
                </Field>
              ))}
            </div>
          </Panel>

          <Panel title="Зохиогчийн эрх">
            <Field label="Доод мөрийн текст" optional error={e.copyright?.message} hint={`© ${new Date().getFullYear()} SaihanaaMind. …`}>
              <Input {...register("copyright")} />
            </Field>
          </Panel>
        </div>

      </div>
    </form>
  );
}
