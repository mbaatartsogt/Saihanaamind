import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginInput } from "@volt/shared";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { safeRedirect } from "@/features/auth/guards";
import { useLogin } from "@/features/auth/hooks";
import { getErrorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/form";
import { usePageTitle } from "@/lib/usePageTitle";
import { AuthShell } from "./AuthShell";

export default function LoginPage() {
  usePageTitle("Нэвтрэх");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const login = useLogin();
  const redirect = safeRedirect(params.get("redirect"));

  const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { login: params.get("login") ?? "", password: "" } });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: (user) => {
        toast.success(`Тавтай морил, ${user.name}!`);
        navigate(redirect, { replace: true });
      },
      onError: (err) => {
        if (!applyServerErrors(err, form.setError)) toast.error(getErrorMessage(err));
      },
    }),
  );

  return (
    <AuthShell
      title="Нэвтрэх"
      subtitle="Захиалгаа хянах, хадгалсан бараа, хаягаа ашиглахын тулд нэвтэрнэ үү."
      footer={
        <>
          Бүртгэлгүй юу?{" "}
          <Link to={`/register${params.get("redirect") ? `?redirect=${encodeURIComponent(redirect)}` : ""}`} className="font-medium text-volt hover:underline">
            Бүртгүүлэх
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Field label="Имэйл эсвэл утасны дугаар" error={errors.login?.message}>
          <Input autoComplete="username" placeholder="9911 2233 эсвэл name@example.mn" {...form.register("login")} />
        </Field>
        <Field label="Нууц үг" error={errors.password?.message}>
          <PasswordInput autoComplete="current-password" {...form.register("password")} />
        </Field>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-medium text-volt hover:underline">
            Нууц үгээ мартсан уу?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={login.isPending}>
          Нэвтрэх
        </Button>
      </form>
    </AuthShell>
  );
}
