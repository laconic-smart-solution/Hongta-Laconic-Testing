import { useTranslation } from "react-i18next";

interface JobModalFooterProps {
  isNew: boolean;
  saving: boolean;
  deleting?: boolean;
  onCancel: () => void;
  onPrint: () => void;
  onReturn: () => void;
  onDelete: () => void;
}

/** Testing `.modal-footer` row: [Delete (existing jobs only)] … [.footer-right icon buttons]. */
export function JobModalFooter({ isNew, saving, deleting, onCancel, onPrint, onReturn, onDelete }: JobModalFooterProps) {
  const { t } = useTranslation("billing");

  return (
    <>
      {!isNew ? (
        <button type="button" className="jd-btn-danger" disabled={deleting} onClick={onDelete}>
          {t("job.delete")}
        </button>
      ) : null}
      <div className="footer-right">
        <button type="button" className="btn-ico text-[#1d4ed8] border-[#93c5fd]!" title={t("job.print")} aria-label={t("job.print")} onClick={onPrint}>
          🖨
        </button>
        <button type="button" className="btn-ico text-[#b91c1c] border-[#fca5a5]!" title={t("job.return")} aria-label={t("job.return")} onClick={onReturn}>
          ↩️
        </button>
        <button type="button" className="btn-ico" title={t("job.close")} aria-label={t("job.close")} onClick={onCancel}>
          ✕
        </button>
        <button type="submit" form="job-form" className="btn-ico btn-ico-save" disabled={saving} title={t("job.save")} aria-label={t("job.save")}>
          💾
        </button>
      </div>
    </>
  );
}
