import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { BILL_ROUTES, type CustomerRow, type GroupRow } from "@/features/ops/lib/ops-collections";

type Customer = CustomerRow;
type Group = GroupRow;

interface CustomerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: Customer | null;
  groups: Group[];
  saving?: boolean;
  onSave: (input: {
    id?: string;
    code: string;
    name: string;
    branch: string;
    group: string;
    address: string;
    email: string;
    notes: string;
    billingMethod: string;
    requiresPO: boolean;
  }) => void;
  onDelete?: (id: string) => void;
}

export function CustomerDialog({ open, onOpenChange, row, groups, saving, onSave, onDelete }: CustomerDialogProps) {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [branch, setBranch] = useState("");
  const [group, setGroup] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [billingMethod, setBillingMethod] = useState("");
  const [requiresPO, setRequiresPO] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCode(row?.code ?? "");
    setName(row?.name ?? "");
    setBranch(row?.branch ?? "");
    setGroup(row?.group ?? "");
    setAddress(row?.address ?? "");
    setEmail(row?.email ?? "");
    setNotes(row?.notes ?? "");
    setBillingMethod(row?.billingMethod ?? "");
    setRequiresPO(Boolean(row?.requiresPO));
  }, [open, row]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="ops-dialog cust-dialog">
        <DialogTitle>{row ? t("cust.modal_edit") : t("cust.modal_add")}</DialogTitle>
        <DialogDescription className="sr-only">{t("cust.sub")}</DialogDescription>
        <form
          className="mt-2"
          onSubmit={(event) => {
            event.preventDefault();
            onSave({
              id: row?.id,
              code: code.trim(),
              name: name.trim(),
              branch: branch.trim(),
              group: group.trim(),
              address: address.trim(),
              email: email.trim(),
              notes: notes.trim(),
              billingMethod,
              requiresPO,
            });
          }}
        >
          <div className="form-row two-cols">
            <div>
              <label>{t("cust.col_code")}</label>
              <Input value={code} onChange={(event) => setCode(event.target.value)} placeholder={t("cust.ph_code")} disabled={Boolean(row)} />
            </div>
            <div>
              <label>{t("cust.col_name")}</label>
              <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t("cust.ph_name")} />
            </div>
          </div>
          <div className="form-row two-cols">
            <div>
              <label>{t("cust.col_branch")}</label>
              <Input value={branch} onChange={(event) => setBranch(event.target.value)} placeholder={t("cust.ph_branch")} />
            </div>
            <div>
              <label>{t("cust.ph_group")}</label>
              <select className={`${FILTER_SELECT_CLASS} w-full`} value={group} onChange={(event) => setGroup(event.target.value)}>
                <option value="">{t("cust.ph_group")}</option>
                {groups.map((item) => (
                  <option key={item.id} value={item.code}>
                    {item.name || item.code}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <label>{t("cust.col_address")}</label>
            <Input value={address} onChange={(event) => setAddress(event.target.value)} placeholder={t("cust.ph_address")} />
          </div>
          <div className="form-row two-cols">
            <div>
              <label>{t("cust.ph_email")}</label>
              <Input value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t("cust.ph_email")} />
            </div>
            <div>
              <label>{t("cust.bill_route")}</label>
              <select className={`${FILTER_SELECT_CLASS} w-full`} value={billingMethod} onChange={(event) => setBillingMethod(event.target.value)}>
                {BILL_ROUTES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {t(item.labelKey)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <label className="chk">
              <input type="checkbox" checked={requiresPO} onChange={(event) => setRequiresPO(event.target.checked)} />
              {t("cust.needs_po")}
            </label>
          </div>
          <div className="form-row">
            <label>{t("cust.ph_notes")}</label>
            <Input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={t("cust.ph_notes")} />
          </div>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            {row && onDelete ? (
              <Button
                type="button"
                variant="outline"
                className="mr-auto text-destructive"
                onClick={() => {
                  if (window.confirm(t("cust.confirm_delete"))) onDelete(row.id);
                }}
              >
                {tCommon("delete")}
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon("cancel")}
            </Button>
            <Button type="submit" disabled={saving} className="btn-primary">
              {tCommon("save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
