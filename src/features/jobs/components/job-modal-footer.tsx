import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

interface JobModalFooterProps {
  saving: boolean;
  deleting?: boolean;
  onCancel: () => void;
  onPrint: () => void;
  onReturn: () => void;
  onDelete: () => void;
}

export function JobModalFooter({ saving, deleting, onCancel, onPrint, onReturn, onDelete }: JobModalFooterProps) {
  const { t } = useTranslation("billing");

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button type="button" variant="outline" size="icon" title={t("job.print")} onClick={onPrint}>
        🖨
      </Button>
      <Button type="button" variant="outline" size="icon" className="text-destructive" title={t("job.return")} onClick={onReturn}>
        ↩️
      </Button>
      <Button type="button" variant="outline" size="icon" className="text-destructive" title={t("job.delete")} disabled={deleting} onClick={onDelete}>
        🗑
      </Button>
      <Button type="button" variant="outline" size="icon" title={t("job.close")} onClick={onCancel}>
        ✕
      </Button>
      <Button type="submit" size="icon" form="job-form" disabled={saving} title={t("job.save")} className="bg-primary">
        💾
      </Button>
    </div>
  );
}
