import { useTranslation } from "react-i18next";

interface JobFoldBarProps {
  open: boolean;
  onToggle: () => void;
}

export function JobFoldBar({ open, onToggle }: JobFoldBarProps) {
  const { t } = useTranslation("billing");

  return (
    <div className="jd-fold-wrap">
      <button type="button" className="jd-fold-btn" onClick={onToggle}>
        🗂 {open ? t("job.form.fold_collapse") : t("job.form.fold_expand")}
      </button>
    </div>
  );
}
