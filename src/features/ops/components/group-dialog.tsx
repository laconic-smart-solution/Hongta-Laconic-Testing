import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { GroupRow } from "@/features/ops/lib/ops-collections";

type Group = GroupRow;

interface GroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: Group | null;
  inUse: number;
  saving?: boolean;
  onSave: (input: {
    id?: string;
    code: string;
    name: string;
    description: string;
    notes: string;
    color: string;
    requiresCapex: boolean;
    requiresGR: boolean;
    requiresMail: boolean;
    requiresPO: boolean;
    billCcEmails: string[];
  }) => void;
  onDelete?: (id: string) => void;
}

export function GroupDialog({ open, onOpenChange, row, inUse, saving, onSave, onDelete }: GroupDialogProps) {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [color, setColor] = useState("#fef3c7");
  const [requiresCapex, setRequiresCapex] = useState(false);
  const [requiresGR, setRequiresGR] = useState(false);
  const [requiresMail, setRequiresMail] = useState(false);
  const [requiresPO, setRequiresPO] = useState(false);
  const [billCc, setBillCc] = useState("");

  useEffect(() => {
    if (!open) return;
    setCode(row?.code ?? "");
    setName(row?.name ?? "");
    setDescription(row?.description ?? "");
    setNotes(row?.notes ?? "");
    setColor(row?.color || "#fef3c7");
    setRequiresCapex(Boolean(row?.requiresCapex));
    setRequiresGR(Boolean(row?.requiresGR));
    setRequiresMail(Boolean(row?.requiresMail));
    setRequiresPO(Boolean(row?.requiresPO));
    setBillCc((row?.billCcEmails ?? []).join("\n"));
  }, [open, row]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="ops-dialog group-dialog">
        <DialogTitle>{row ? t("grp.modal_edit") : t("grp.modal_add")}</DialogTitle>
        <DialogDescription className="sr-only">{t("grp.sub")}</DialogDescription>
        <form
          className="mt-2"
          onSubmit={(event) => {
            event.preventDefault();
            onSave({
              id: row?.id,
              code: code.trim(),
              name: name.trim(),
              description: description.trim(),
              notes: notes.trim(),
              color,
              requiresCapex,
              requiresGR,
              requiresMail,
              requiresPO,
              billCcEmails: billCc.split(/[\n,; ]+/).map((item) => item.trim()).filter(Boolean),
            });
          }}
        >
          <div className="form-row two-cols">
            <div>
              <label>{t("grp.col_code")}</label>
              <Input value={code} onChange={(event) => setCode(event.target.value)} placeholder={t("grp.ph_code")} disabled={Boolean(row)} />
            </div>
            <div>
              <label>{t("grp.ph_color")}</label>
              <Input type="color" value={color} onChange={(event) => setColor(event.target.value)} className="h-9 p-1" />
            </div>
          </div>
          <div className="form-row">
            <label>{t("grp.col_name")}</label>
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t("grp.ph_name")} />
          </div>
          <div className="form-row">
            <label>{t("grp.col_desc")}</label>
            <Input value={description} onChange={(event) => setDescription(event.target.value)} placeholder={t("grp.ph_desc")} />
          </div>
          <div className="form-row">
            <label>{t("grp.ph_notes")}</label>
            <Input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={t("grp.ph_notes")} />
          </div>
          <div className="section-title" style={{ color: "var(--primary)" }}>{t("grp.specials")}</div>
          <div className="mb-3 flex flex-wrap gap-4">
            <label className="chk">
              <input type="checkbox" checked={requiresCapex} onChange={(event) => setRequiresCapex(event.target.checked)} />
              {t("grp.capex")}
            </label>
            <label className="chk">
              <input type="checkbox" checked={requiresGR} onChange={(event) => setRequiresGR(event.target.checked)} />
              {t("grp.gr")}
            </label>
            <label className="chk">
              <input type="checkbox" checked={requiresMail} onChange={(event) => setRequiresMail(event.target.checked)} />
              {t("grp.mail")}
            </label>
            <label className="chk">
              <input type="checkbox" checked={requiresPO} onChange={(event) => setRequiresPO(event.target.checked)} />
              {t("grp.po")}
            </label>
          </div>
          <div className="form-row">
            <label>{t("grp.bill_cc")}</label>
            <textarea
              className="search-input min-h-[72px] w-full"
              value={billCc}
              onChange={(event) => setBillCc(event.target.value)}
            />
          </div>
          <div className="group-special-note">{t("grp.special_note")}</div>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            {row && onDelete ? (
              <Button
                type="button"
                variant="outline"
                className="mr-auto text-destructive"
                onClick={() => {
                  const message = inUse > 0 ? t("grp.confirm_delete_inuse", { count: inUse }) : t("grp.confirm_delete");
                  if (window.confirm(message)) onDelete(row.id);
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
