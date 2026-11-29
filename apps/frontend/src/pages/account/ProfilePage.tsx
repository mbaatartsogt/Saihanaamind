import { zodResolver } from "@hookform/resolvers/zod";
import {
  changePasswordSchema,
  formatDate,
  formatPhone,
  updateProfileSchema,
  type ChangePasswordInput,
  type ContactChannel,
  type UpdateProfileInput,
} from "@volt/shared";
import { AlertCircle, BadgeCheck, Mail, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ContactDialog } from "@/components/auth/ContactDialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useChangePassword, useMe, useUpdateProfile } from "@/features/auth/hooks";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { usePageTitle } from "@/lib/usePageTitle";

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-b border-line py-8 first:pt-0 last:border-0 lg:grid-cols-[240px_1fr] lg:gap-10">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>
      </div>
      <div className="max-w-lg">{children}</div>
    </section>
  );
}

function ProfileForm() {
  const { data: user } = useMe();
  const update = useUpdateProfile();
  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name: user?.name ?? "" },
  });
  const { errors, isDirty } = form.formState;

  useEffect(() => {
    if (user) form.reset({ name: user.name });
  }, [user, form]);

  const onSubmit = form.handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: () => toast.success("Мэдээлэл хадгалагдлаа"),
      onError: (err) => {
        if (!applyServerErrors(err, form.setError)) toast.error(getErrorMessage(err));
      },
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <Field label="Нэр" error={errors.name?.message}>
        <Input autoComplete="name" {...form.register("name")} />
      </Field>
      <div className="flex items-center justify-between gap-4 pt-1">
        {user && <p className="text-[13px] text-muted">Бүртгүүлсэн: {formatDate(user.createdAt)}</p>}
        <Button type="submit" loading={update.isPending} disabled={!isDirty}>
          Хадгалах
        </Button>
      </div>
    </form>
  );
}

/** Утас, имэйл — баталгаажсан эсэх, нэмэх / солих */
function ContactRow({ channel }: { channel: ContactChannel }) {
  const { data: user } = useMe();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const phone = channel === "phone";
  const value = phone ? user.phone : user.email;
  const verified = phone ? user.phoneVerified : user.emailVerified;
  const mode = !value ? "add" : verified ? "change" : "verify";
  const Icon = phone ? Smartphone : Mail;

  return (
    <div className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface" aria-hidden>
        <Icon className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted">{phone ? "Утасны дугаар" : "Имэйл"}</p>
        {value ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate font-medium tabular-nums">{phone ? formatPhone(value) : value}</span>
            {verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[12px] font-medium text-success">
                <BadgeCheck className="size-3.5" aria-hidden /> Баталгаажсан
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-[12px] font-medium text-warning">
                <AlertCircle className="size-3.5" aria-hidden /> Баталгаажаагүй
              </span>
            )}
          </p>
        ) : (
          <p className="text-muted">Нэмээгүй</p>
        )}
      </div>
      <Button variant={mode === "verify" ? "primary" : "outline"} size="sm" onClick={() => setOpen(true)}>
        {mode === "add" ? "Нэмэх" : mode === "verify" ? "Баталгаажуулах" : "Солих"}
      </Button>
      <ContactDialog open={open} onOpenChange={setOpen} channel={channel} initial={mode === "verify" ? (value ?? "") : ""} mode={mode} />
    </div>
  );
}

function ContactSection() {
  return (
    <div className="divide-y divide-line">
      <ContactRow channel="phone" />
      <ContactRow channel="email" />
    </div>
  );
}

function PasswordForm() {
  const change = useChangePassword();
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    change.mutate(values, {
      onSuccess: (message) => {
        toast.success(message);
        form.reset();
      },
      onError: (err) => {
        if (!applyServerErrors(err, form.setError)) toast.error(getErrorMessage(err));
      },
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <Field label="Одоогийн нууц үг" error={errors.currentPassword?.message}>
        <PasswordInput autoComplete="current-password" {...form.register("currentPassword")} />
      </Field>
      <Field label="Шинэ нууц үг" error={errors.newPassword?.message} hint="Хамгийн багадаа 8 тэмдэгт, үсэг болон тоо агуулсан">
        <PasswordInput autoComplete="new-password" {...form.register("newPassword")} />
      </Field>
      <div className="flex justify-end pt-1">
        <Button type="submit" variant="ink" loading={change.isPending}>
          Нууц үг солих
        </Button>
      </div>
    </form>
  );
}

export default function ProfilePage() {
  usePageTitle("Профайл");
  return (
    <div>
      <Section title="Хувийн мэдээлэл" description="Захиалга, хүргэлтийн мэдэгдэлд эдгээр мэдээллийг ашиглана.">
        <ProfileForm />
      </Section>
      <Section
        title="Утас ба имэйл"
        description="Баталгаажсан утас эсвэл имэйлээрээ нэвтэрч, нууц үгээ сэргээнэ. Солиход шинэ хаяг руу код очно."
      >
        <ContactSection />
      </Section>
      <Section title="Нууц үг" description="Нууц үг солимогц энэ төхөөрөмжөөс бусад бүх газраас гарна.">
        <PasswordForm />
      </Section>
    </div>
  );
}
