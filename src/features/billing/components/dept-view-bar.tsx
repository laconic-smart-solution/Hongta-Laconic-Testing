import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

import { workspaceByPath } from "@/constants/workspaces";
import { DEPT_VIEW_KEYS, deptViewLandingPath, useCanSwitchDeptView, useDeptView } from "@/features/billing/lib/dept-view";
import { useUiStore } from "@/shared/stores/ui-store";

export function DeptViewBar() {
  const { t } = useTranslation("billing");
  const canSwitch = useCanSwitchDeptView();
  const viewDept = useUiStore((state) => state.viewDept);
  const setViewDept = useUiStore((state) => state.setViewDept);
  const { impersonating, impFloor } = useDeptView();
  const location = useLocation();
  const navigate = useNavigate();
  const workspace = workspaceByPath(location.pathname);

  if (!canSwitch) return null;
  // Testing: only on workspace / order pages — hide on customers, groups, activity, support, users.
  if (!workspace) return null;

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
