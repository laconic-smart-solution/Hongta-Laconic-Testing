import { useRef, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";

export function SignaturePage() {
  const { t } = useTranslation("ops");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  function draw(event: MouseEvent<HTMLCanvasElement>) {
    if (event.buttons !== 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const box = canvas.getBoundingClientRect();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(event.clientX - box.left, event.clientY - box.top, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  return (
    <div>
      <PageHead crumb={t("sig.crumb")} title={t("sig.title")} subtitle={t("sig.sub")} />
      <canvas
        ref={canvasRef}
        width={640}
        height={220}
        onMouseMove={draw}
        className="mb-3 max-w-full cursor-crosshair rounded-[12px] border border-border bg-card"
      />
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            const canvas = canvasRef.current;
            canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
          }}
        >
          {t("sig.clear")}
        </Button>
        <Button type="button" onClick={() => toast.success(t("sig.saved"))}>
          {t("sig.save")}
        </Button>
      </div>
    </div>
  );
}
