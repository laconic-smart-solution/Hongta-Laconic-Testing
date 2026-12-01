import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  DEPT_VIEW_KEYS,
  computeDeptView,
  deptViewLandingPath,
  useCanSwitchDeptView,
  useDeptView,
} from "@/features/billing/lib/dept-view";
import { setViewDeptImpersonation } from "@/features/billing/legacy/views.legacy";
import { useSession } from "@/shared/queries/auth.query";
import { useUiStore } from "@/shared/stores/ui-store";
import { workspaceByPath } from "@/constants/workspaces";

/** Testing `_DEPT_VIEW_OPTS` — always Thai·Chinese together (every language). */
const BILINGUAL_LABELS: Record<string, string> = {
  dv_label: "👁 ดูมุมมองฝ่าย·部门视角:",
  dv_all: "ทั้งหมด·全部(ตัวเอง)",
  dv_sales: "ฝ่ายขาย·业务",
  dv_purchasing: "ฝ่ายจัดซื้อ·采购",
  dv_production: "ฝ่ายผลิต·生产",
  dv_design: "ฝ่ายออกแบบ·设计",
  dv_accounting: "ฝ่ายบัญชี·会计",
  dv_it: "ฝ่ายไอที·IT",
  dv_floor: "🏭 คนหน้างาน·现场工人",
  dv_note: "กำลังดูในมุมมองฝ่าย·正以部门身份查看",
  dv_note_floor: "กำลังดูแบบคนหน้างาน·正以现场工人身份查看",
};

export function DeptViewBar() {
  const canSwitch = useCanSwitchDeptView();
  const viewDept = useUiStore((state) => state.viewDept);
  const setViewDept = useUiStore((state) => state.setViewDept);
  const { impersonating, impFloor } = useDeptView();
  const { data: session } = useSession();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setViewDeptImpersonation(viewDept);
  }, [viewDept]);

  // Testing: bar only on workspace tabs (billing/rr/docflow/warehouse/petty) — hide on users/customers/…
  if (!canSwitch) return null;
  if (!workspaceByPath(location.pathname)) return null;

  function onPick(key: string) {
    setViewDept(key);
    setViewDeptImpersonation(key);
    // Same as Testing `_setViewDept` → switchTab("dashboard") then applyPermissions bounce.
    const next = computeDeptView(session, key);
    const target = deptViewLandingPath(next.canSeePage);
    navigate(target, { replace: true });
  }

  return (
    <div className="dept-view-bar">
      <span className="dv-label">{BILINGUAL_LABELS.dv_label}</span>
      {DEPT_VIEW_KEYS.map((key) => (
        <button
          key={key || "all"}
          type="button"
          data-active={viewDept === key ? "true" : undefined}
          onClick={() => onPick(key)}
        >
          {BILINGUAL_LABELS[`dv_${key || "all"}`]}
        </button>
      ))}
      {impersonating ? (
        <span className="dv-note">({impFloor ? BILINGUAL_LABELS.dv_note_floor : BILINGUAL_LABELS.dv_note})</span>
      ) : null}
    </div>
  );
}
