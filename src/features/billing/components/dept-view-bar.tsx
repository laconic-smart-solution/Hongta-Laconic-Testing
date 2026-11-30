import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { DEPT_VIEW_KEYS, deptViewLandingPath, useCanSwitchDeptView, useDeptView } from "@/features/billing/lib/dept-view";
import { useUiStore } from "@/shared/stores/ui-store";

export function DeptViewBar() {
  const { t } = useTranslation("billing");
  const canSwitch = useCanSwitchDeptView();
  const viewDept = useUiStore((state) => state.viewDept);
  const setViewDept = useUiStore((state) => state.setViewDept);
  const { impersonating, impFloor } = useDeptView();
  const navigate = useNavigate();

  if (!canSwitch) return null;

  function onPick(key: string) {
    setViewDept(key);
    navigate(deptViewLandingPath(key));
  }

  return (
    <div className="dept-view-bar">
      <span className="dv-label">{t("dashboard.dv_label")}</span>
      {DEPT_VIEW_KEYS.map((key) => (
        <button
          key={key || "all"}
          type="button"
          data-active={viewDept === key ? "true" : undefined}
          onClick={() => onPick(key)}
        >
          {t(`dashboard.dv_${key || "all"}`)}
        </button>
      ))}
      {impersonating ? (
        <span className="dv-note">({impFloor ? t("dashboard.dv_note_floor") : t("dashboard.dv_note")})</span>
      ) : null}
    </div>
  );
}
