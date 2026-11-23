import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";

import { AuthCard } from "@/components/common/auth-card";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useSaveProfile, useSession } from "@/shared/queries/auth.query";

const profileSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  nickname: z.string().min(1),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const { t } = useTranslation("auth");
  const navigate = useNavigate();
  const { data: session, isLoading } = useSession();
  const saveProfile = useSaveProfile();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: "", lastName: "", nickname: "" },
  });

  if (isLoading) return null;
  if (!session) return <Navigate to="/login" replace />;
  if (session.mustChangePassword) return <Navigate to="/change-password" replace />;

  async function onSubmit(values: ProfileFormValues) {
    await saveProfile.mutateAsync(values);
    navigate("/billing/dashboard", { replace: true });
  }

  const fieldClass =
    "h-auto rounded-[9px] px-3 py-[11px] text-[15px] focus-visible:border-primary focus-visible:ring-primary/20";

  return (
    <AuthCard
      className="max-w-[480px]"
      title={t("profile.title")}
      titleZh={t("profile.title_zh")}
      subtitle={t("profile.subtitle")}
    >
      <Form {...form}>
        <form className="flex flex-col gap-1.5 text-left" onSubmit={form.handleSubmit(onSubmit)}>
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem className="gap-1">
                <FormLabel className="mt-2 text-[12.5px] font-semibold text-muted-foreground">
                  {t("profile.first_name")}
                </FormLabel>
                <FormControl>
                  <Input className={fieldClass} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem className="gap-1">
                <FormLabel className="mt-2 text-[12.5px] font-semibold text-muted-foreground">
                  {t("profile.last_name")}
                </FormLabel>
                <FormControl>
                  <Input className={fieldClass} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="nickname"
            render={({ field }) => (
              <FormItem className="gap-1">
                <FormLabel className="mt-2 text-[12.5px] font-semibold text-muted-foreground">
                  {t("profile.nickname")}
                </FormLabel>
                <FormControl>
                  <Input className={fieldClass} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            disabled={saveProfile.isPending}
            className="mt-4 h-auto w-full rounded-[9px] py-[13px] text-[15.5px] font-bold"
          >
            {t("profile.submit")}
          </Button>
        </form>
      </Form>
    </AuthCard>
  );
}
