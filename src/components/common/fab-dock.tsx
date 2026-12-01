import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";

import {
  captureScreenForAnnotate,
  ScreenshotAnnotator,
} from "@/components/common/screenshot-annotator";

/** FAB dock — screenshot matches Testing; petty cash page binds Drive itself; Lumi is still a stub. */
export function FabDock() {
  const { t } = useTranslation("billing");
  const [shotImage, setShotImage] = useState<HTMLImageElement | null>(null);
  const [capturing, setCapturing] = useState(false);
  const unavailable = () => toast.info(t("chrome.fab_unavailable"));
  const drivePage = useLocation().pathname === "/petty";

  async function onScreenshot() {
    if (capturing) return;
    if (!navigator.mediaDevices?.getDisplayMedia) {
      toast.error(t("chrome.ss_unsupported"));
      return;
    }
    setCapturing(true);
    try {
      const img = await captureScreenForAnnotate();
      if (img) setShotImage(img);
    } catch {
      toast.error(t("chrome.ss_fail"));
    } finally {
      setCapturing(false);
    }
  }

  return (
    <>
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
        <button
          type="button"
          className="fab-btn shot"
          title={t("chrome.fab_shot")}
          disabled={capturing}
          onClick={() => void onScreenshot()}
        >
          📷
        </button>
        <button type="button" className="fab-btn lumi" title={t("chrome.fab_lumi")} onClick={unavailable}>
          💬
        </button>
      </div>
      <ScreenshotAnnotator image={shotImage} onClose={() => setShotImage(null)} />
    </>
  );
}
