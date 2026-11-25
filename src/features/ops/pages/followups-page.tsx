import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FILTER_SELECT_CLASS } from "@/constants/filter";
import {
  useAddCreditNote,
  useAddFollowup,
  useAddFollowupMail,
  useCreditNotes,
  useFollowupMails,
  useOps,
  useResolveFollowupMail,
  useUpdateFollowup,
} from "@/shared/queries/ops.query";

export function FollowupsPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const add = useAddFollowup();
  const update = useUpdateFollowup();
  const mails = useFollowupMails();
  const addMail = useAddFollowupMail();
  const resolveMail = useResolveFollowupMail();
  const credits = useCreditNotes();
  const addCredit = useAddCreditNote();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [customer, setCustomer] = useState("");
  const [matter, setMatter] = useState("");
  const [owner, setOwner] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [mailType, setMailType] = useState("QT");
  const [mailNote, setMailNote] = useState("");
  const [creditDoc, setCreditDoc] = useState("");
  const [creditAmount, setCreditAmount] = useState("");
  const rows = useMemo(() => {
    const list = data?.followups ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.customer} ${row.matter} ${row.owner}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("fu.crumb")} title={t("fu.title")} subtitle={t("fu.sub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button" onClick={() => setOpen((value) => !value)}>+ {t("fu.add")}</Button>
        <select className={FILTER_SELECT_CLASS} defaultValue="all">
          <option value="all">{t("fu.all")}</option>
          <option value="mine">{t("fu.mine")}</option>
          <option value="overdue">{t("fu.overdue")}</option>
        </select>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("fu.search")} className="h-8 max-w-xs" />
      </div>
      {open ? (
        <form
          className="mb-3 grid gap-2 rounded-[10px] border border-border bg-card p-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            void add
              .mutateAsync({ customer, matter, owner, dueDate, note })
              .then(() => {
                toast.success(tCommon("saved"));
                setCustomer("");
                setMatter("");
                setOwner("");
                setDueDate("");
                setNote("");
                setOpen(false);
              })
              .catch(() => toast.error(tCommon("error")));
          }}
        >
          <Input value={customer} onChange={(event) => setCustomer(event.target.value)} placeholder={t("fu.ph_customer")} required />
          <Input value={matter} onChange={(event) => setMatter(event.target.value)} placeholder={t("fu.ph_matter")} required />
          <Input value={owner} onChange={(event) => setOwner(event.target.value)} placeholder={t("fu.ph_owner")} />
          <Input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder={t("fu.ph_note")} className="sm:col-span-2" />
          <Button type="submit" size="sm" disabled={add.isPending}>{tCommon("save")}</Button>
        </form>
      ) : null}

      <div className="mb-3 grid gap-3 lg:grid-cols-2">
        <section className="rounded-[10px] border border-border bg-card p-3">
          <div className="mb-2 text-[13px] font-extrabold">{t("fu.mail")}</div>
          <form
            className="mb-2 flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void addMail.mutateAsync({ mailType, note: mailNote }).then(() => {
                toast.success(tCommon("saved"));
                setMailNote("");
              });
            }}
          >
            <Input value={mailType} onChange={(event) => setMailType(event.target.value)} className="h-8 w-24" />
            <Input value={mailNote} onChange={(event) => setMailNote(event.target.value)} placeholder={t("fu.ph_note")} className="h-8 flex-1" />
            <Button type="submit" size="sm">{t("fu.add_btn")}</Button>
          </form>
          <ul className="space-y-1 text-[12.5px]">
            {(mails.data ?? []).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2">
                <span>{item.mailType} · {item.note || "—"}</span>
                <Button type="button" size="sm" variant="outline" onClick={() => resolveMail.mutate(item.id)}>{t("fu.close")}</Button>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-[10px] border border-border bg-card p-3">
          <div className="mb-2 text-[13px] font-extrabold">{t("fu.credit")}</div>
          <form
            className="mb-2 flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void addCredit.mutateAsync({ docNo: creditDoc, amount: Number(creditAmount) || 0 }).then(() => {
                toast.success(tCommon("saved"));
                setCreditDoc("");
                setCreditAmount("");
              });
            }}
          >
            <Input value={creditDoc} onChange={(event) => setCreditDoc(event.target.value)} placeholder={t("fu.ph_doc")} className="h-8 flex-1" />
            <Input type="number" value={creditAmount} onChange={(event) => setCreditAmount(event.target.value)} placeholder={t("fu.ph_amount")} className="h-8 w-28" />
            <Button type="submit" size="sm">{t("fu.add_btn")}</Button>
          </form>
          <ul className="space-y-1 text-[12.5px]">
            {(credits.data ?? []).map((item) => (
              <li key={item.id}>{item.docNo || "—"} · {item.amount} · {item.note || ""}</li>
            ))}
          </ul>
        </section>
      </div>

      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">{t("fu.col_customer")}</th>
              <th className="px-2.5 py-2">{t("fu.col_dept")}</th>
              <th className="px-2.5 py-2">{t("fu.col_owner")}</th>
              <th className="px-2.5 py-2">{t("fu.col_matter")}</th>
              <th className="px-2.5 py-2">{t("fu.col_follow")}</th>
              <th className="px-2.5 py-2">{t("fu.col_due")}</th>
              <th className="px-2.5 py-2">{t("fu.col_status")}</th>
              <th className="px-2.5 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-2.5 py-2">{index + 1}</td>
                <td className="px-2.5 py-2 font-semibold">{row.customer}</td>
                <td className="px-2.5 py-2">{row.dept}</td>
                <td className="px-2.5 py-2">{row.owner}</td>
                <td className="px-2.5 py-2">{row.matter}</td>
                <td className="px-2.5 py-2">{row.followDate}</td>
                <td className="px-2.5 py-2">{row.dueDate}</td>
                <td className="px-2.5 py-2">{row.status}</td>
                <td className="px-2.5 py-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      update
                        .mutateAsync({
                          id: row.id,
                          matter: row.matter,
                          customer: row.customer,
                          owner: row.owner,
                          dueDate: row.dueDate,
                          note: row.note,
                          status: "DONE",
                        })
                        .catch(() => toast.error(tCommon("error")))
                    }
                  >
                    {t("fu.close")}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
