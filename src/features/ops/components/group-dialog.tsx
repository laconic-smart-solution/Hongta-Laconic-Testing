import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FILTER_SELECT_CLASS } from "@/constants/filter";
import type { GroupRow } from "@/features/ops/lib/ops-collections";

const GROUP_COLORS = [
  { value: "#fef3c7", label: "🟡 Yellow" },
  { value: "#dbeafe", label: "🔵 Blue" },
  { value: "#dcfce7", label: "🟢 Green" },
  { value: "#fce7f3", label: "💗 Pink" },
  { value: "#ede9fe", label: "🟣 Purple" },
  { value: "#fee4e2", label: "🔴 Light Red" },
  { value: "#e0f2fe", label: "💧 Sky Blue" },
  { value: "#f3f4f6", label: "⚪ Gray" },
] as const;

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
      <DialogContent className="ops-dialog group-dialog max-h-[90vh] overflow-y-auto">
        <DialogTitle>{row ? t("grp.modal_edit") : "Add a new group"}</DialogTitle>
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
              <label>Group code <span className="text-destructive">*</span></label>
              <Input value={code} onChange={(event) => setCode(event.target.value)} placeholder="For example, central / ptg / general" disabled={Boolean(row)} />
            </div>
            <div>
              <label>Color (for tags)</label>
              <select className={`${FILTER_SELECT_CLASS} w-full`} value={color} onChange={(event) => setColor(event.target.value)}>
                {GROUP_COLORS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <label>Group Name <span className="text-destructive">*</span></label>
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="For example, Central Group." />
          </div>
          <div className="form-row">
            <label>Description</label>
            <Input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Brief description" />
          </div>
          <div className="form-row">
            <label>Note</label>
            <textarea
              rows={2}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-y"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Additional notes"
            />
          </div>
          <div className="section-title" style={{ color: "var(--primary)" }}>GROUP SPECIAL PROCEDURES</div>
          <div className="mb-3 flex flex-col gap-2">
            <label className="chk !items-start">
              <input type="checkbox" className="mt-1" checked={requiresCapex} onChange={(event) => setRequiresCapex(event.target.checked)} />
              <span>💰 All customers in this group must complete the following steps: <b>Capex</b> (Investment budget)</span>
            </label>
            <label className="chk !items-start">
              <input type="checkbox" className="mt-1" checked={requiresGR} onChange={(event) => setRequiresGR(event.target.checked)} />
              <span>📦 All customers in this group must complete the following steps: <b>GR</b> (Goods receipt)</span>
            </label>
            <label className="chk !items-start">
              <input type="checkbox" className="mt-1" checked={requiresMail} onChange={(event) => setRequiresMail(event.target.checked)} />
              <span>✉️ Special steps are required: <b>Mail</b> (Send email before opening IV/billing, e.g. Central, CRG, MK)</span>
            </label>
            <label className="chk !items-start">
              <input type="checkbox" className="mt-1" checked={requiresPO} onChange={(event) => setRequiresPO(event.target.checked)} />
              <span>📄 Customers in this group must have: <b>PO</b> (Opening SO, e.g. PTG)</span>
            </label>
          </div>
          <div className="form-row">
            <label>
              📧 CC billing emails (this group){" "}
              <span className="text-[10.5px] font-normal text-muted-foreground">
                (1 line/1 email or separated by commas — CC the supervisor automatically for every email)
              </span>
            </label>
            <textarea
              rows={3}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-y"
              value={billCc}
              onChange={(event) => setBillCc(event.target.value)}
              placeholder={"chitlada.su@pt.co.th\npabhapat.pi@pt.co.th ..."}
            />
          </div>
          <div className="group-special-note">
            ✓ Check the box and press save → The system will automatically update for all customers in the group.
          </div>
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
