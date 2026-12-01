import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";

/** Testing screenshot / Lumi actions are not ported. The petty cash page binds the Drive button itself. */
export function FabDock() {
  const { t } = useTranslation("billing");
  const unavailable = () => toast.info(t("chrome.fab_unavailable"));
  const drivePage = useLocation().pathname === "/petty";
  return (
    <div id="fab-dock" className="fab-dock">
      <button
        type="button"
        id={drivePage ? "btn-connect-drive" : undefined}
        className="fab-btn drive"
        title={t("chrome.fab_drive")}
        onClick={drivePage ? undefined : unavailable}
      >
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
