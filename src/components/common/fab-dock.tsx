import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import {
  captureScreenForAnnotate,
  ScreenshotAnnotator,
} from "@/components/common/screenshot-annotator";

/** FAB dock — screenshot matches Testing; Drive / Lumi still stubs. */
export function FabDock() {
  const { t } = useTranslation("billing");
  const [shotImage, setShotImage] = useState<HTMLImageElement | null>(null);
  const [capturing, setCapturing] = useState(false);
  const unavailable = () => toast.info(t("chrome.fab_unavailable"));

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
        <button type="button" className="fab-btn drive" title={t("chrome.fab_drive")} onClick={unavailable}>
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
