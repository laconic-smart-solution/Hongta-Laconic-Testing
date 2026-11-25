import { useTranslation } from "react-i18next";

interface JobFoldBarProps {
  open: boolean;
  onToggle: () => void;
}

export function JobFoldBar({ open, onToggle }: JobFoldBarProps) {
  const { t } = useTranslation("billing");

  return (
    <div className="mb-2 flex justify-end gap-1.5">
      <button
        type="button"
        className="rounded-md border border-border bg-card px-3 py-1.5 text-[12px] text-muted-foreground"
        onClick={onToggle}
      >
        🗂 {open ? t("job.form.fold_collapse") : t("job.form.fold_expand")}
      </button>
    </div>
  );
}
