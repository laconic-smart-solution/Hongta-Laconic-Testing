import { useTranslation } from "react-i18next";
import { toast } from "sonner";

/** Visual FABs only — Testing Drive / screenshot / Lumi actions are not ported (writes / OAuth). */
export function FabDock() {
  const { t } = useTranslation("billing");
  const unavailable = () => toast.info(t("chrome.fab_unavailable"));
  return (
    <div id="fab-dock" className="fab-dock">
      <button type="button" className="fab-btn drive" title={t("chrome.fab_drive")} onClick={unavailable}>
        🔗
      </button>
      <button type="button" className="fab-btn shot" title={t("chrome.fab_shot")} onClick={unavailable}>
        📷
      </button>
      <button type="button" className="fab-btn lumi" title={t("chrome.fab_lumi")} onClick={unavailable}>
        💬
      </button>
    </div>
  );
}
