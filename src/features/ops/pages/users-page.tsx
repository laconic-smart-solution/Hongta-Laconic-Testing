import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useApplyUserPreset,
  useCreateStaffUser,
  useOps,
  usePasswordAdmin,
  useReplaceUserAccess,
  useUserCatalog,
} from "@/shared/queries/ops.query";
import { getUser } from "@/shared/services/user-admin.service";

export function UsersPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const catalog = useUserCatalog();
  const createUser = useCreateStaffUser();
  const replaceAccess = useReplaceUserAccess();
  const applyPreset = useApplyUserPreset();
  const pwdAdmin = usePasswordAdmin();
  const [query, setQuery] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [department, setDepartment] = useState("");
  const [roleCode, setRoleCode] = useState("STAFF");
  const rows = useMemo(() => {
    const list = data?.users ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.email} ${row.name} ${row.dept} ${row.role}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("users.crumb")} title={t("users.title")} subtitle={t("users.sub")} />
      <div className="mb-3 rounded-[10px] border border-warning bg-warning/10 p-3.5 text-[13px]">
        <div className="mb-1 font-bold">{t("users.tools")}</div>
        <p className="text-[11px] text-warning-foreground">{t("users.tools_hint")}</p>
      </div>
      {catalog.data ? (
        <p className="mb-3 text-[12px] text-muted-foreground">
          {t("users.pages_caps", {
            pages: (catalog.data.pages ?? []).join(", ") || "—",
            caps: (catalog.data.caps ?? []).join(", ") || "—",
          })}
        </p>
      ) : null}
      <form
        className="mb-3 grid gap-2 rounded-[10px] border border-border bg-card p-3 sm:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          void createUser
            .mutateAsync({ email, displayName, department, roleCode, password: "123456789" })
            .then(() => {
              toast.success(tCommon("saved"));
              setEmail("");
              setDisplayName("");
            })
            .catch(() => toast.error(tCommon("error")));
        }}
      >
        <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t("users.ph_email")} required />
        <Input value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder={t("users.ph_name")} required />
        <Input value={department} onChange={(event) => setDepartment(event.target.value)} placeholder={t("users.ph_dept")} />
        <Input value={roleCode} onChange={(event) => setRoleCode(event.target.value)} placeholder={t("users.ph_role")} />
        <Button type="submit" size="sm" disabled={createUser.isPending}>{t("users.add")}</Button>
      </form>
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("users.search")} className="mb-3 h-8 max-w-xs" />
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">{t("users.col_email")}</th>
              <th className="px-2.5 py-2">{t("users.col_name")}</th>
              <th className="px-2.5 py-2">{t("users.col_dept")}</th>
              <th className="px-2.5 py-2">{t("users.col_role")}</th>
              <th className="px-2.5 py-2">{t("users.col_perms")}</th>
              <th className="px-2.5 py-2">{t("users.col_login")}</th>
              <th className="px-2.5 py-2">{t("users.col_actions")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-2.5 py-2">{index + 1}</td>
                <td className="px-2.5 py-2">{row.email}</td>
                <td className="px-2.5 py-2 font-semibold">{row.name}</td>
                <td className="px-2.5 py-2">{row.dept}</td>
                <td className="px-2.5 py-2">{row.role}</td>
                <td className="px-2.5 py-2">{row.perms}</td>
                <td className="px-2.5 py-2">{row.lastLogin}</td>
                <td className="px-2.5 py-2">
                  <div className="flex flex-wrap gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        getUser(row.id)
                          .then((user) => toast.message(JSON.stringify(user)))
                          .catch(() => toast.error(tCommon("error")))
                      }
                    >
                      {t("users.view")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        replaceAccess
                          .mutateAsync({
                            id: row.id,
                            pages: catalog.data?.pages ?? [],
                            caps: catalog.data?.caps ?? [],
                          })
                          .then(() => toast.success(t("users.access_ok")))
                          .catch(() => toast.error(tCommon("error")))
                      }
                    >
                      {t("users.access")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const preset = catalog.data?.presets?.[0];
                        const key = preset?.positionKey || window.prompt("preset key") || "";
                        if (!key) return;
                        void applyPreset
                          .mutateAsync({ id: row.id, positionKey: key })
                          .then(() => toast.success(t("users.preset_ok")))
                          .catch(() => toast.error(tCommon("error")));
                      }}
                    >
                      {t("users.preset")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        pwdAdmin
                          .mutateAsync({ action: "reset", uid: row.id })
                          .then(() => toast.success(t("users.reset_ok")))
                          .catch(() => toast.error(tCommon("error")))
                      }
                    >
                      {t("users.reset_pw")}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
