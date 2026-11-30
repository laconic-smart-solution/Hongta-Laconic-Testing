/**
 * Department "View as" impersonation — port of Testing `_impDept` / `_setViewDept` /
 * `applyPermissions` / `permCanSeePage`. While a chip is active the signed-in admin is
 * previewed as a default staff member of that department (presets + page-limit + special
 * cases). Admin / Paul / viewAllPages / permHasPerms shortcuts are ignored during the
 * preview so it matches a real staff account (and the screenshots), rather than leaking
 * the admin's pages. GET / client-side only.
 */
import { useMemo } from "react";

import { isPaulApprover } from "@/constants/approvers";
import { useSession } from "@/shared/queries/auth.query";
import type { SessionUser } from "@/shared/services/auth.service";
import { useUiStore } from "@/shared/stores/ui-store";

export const DEPT_VIEW_KEYS = ["", "sales", "purchasing", "production", "design", "accounting", "it", "floor"] as const;
export type DeptViewKey = (typeof DEPT_VIEW_KEYS)[number];

export const DEPT_VIEW_MAP: Record<string, string> = {
  sales: "ฝ่ายขาย",
  purchasing: "ฝ่ายจัดซื้อ",
  production: "ฝ่ายผลิต/หน้างาน",
  accounting: "ฝ่ายบัญชี",
  design: "ฝ่ายออกแบบ",
  it: "ฝ่ายไอที",
};

/**
 * Where the View-as chip should open. Testing `_setViewDept` always calls
 * `switchTab("dashboard")` first (then applyPermissions may bounce off a
 * forbidden tab). The 11:15 screenshots — and the pages those depts actually
 * work on — land sales/accounting on workpath and IT on RR subcontractors.
 */
export const DEPT_VIEW_LANDING: Record<string, string> = {
  "": "/billing/dashboard",
  sales: "/billing/workpath",
  purchasing: "/billing/dashboard",
  production: "/billing/dashboard",
  design: "/billing/dashboard",
  accounting: "/billing/workpath",
  it: "/rr/subcontractors",
  floor: "/billing/dashboard",
};

export function deptViewLandingPath(viewKey: string): string {
  return DEPT_VIEW_LANDING[viewKey] || "/billing/dashboard";
}

/** Testing `_ROWS` — only these depts cut dashboard dept-card rows. Work-center is not a dept-card. */
const ROW_CUT: Record<string, string[]> = {
  "ฝ่ายผลิต/หน้างาน": ["production"],
  "ฝ่ายจัดซื้อ": ["purchasing"],
  "ฝ่ายขาย": ["sales", "production", "accounting"],
};

const NO_AMOUNT_DEPTS = ["ฝ่ายผลิต/หน้างาน", "ฝ่ายออกแบบ", "ฝ่ายจัดซื้อ", "ฝ่ายไอที"];

const PAGE_LIMIT_DEPTS: Record<string, string[]> = {
  "ฝ่ายผลิต/หน้างาน": ["dashboard", "issues", "products", "prodboard"],
  "ฝ่ายออกแบบ": ["dashboard", "issues", "products", "prodboard"],
  "ฝ่ายจัดซื้อ": ["dashboard", "issues", "products", "prodboard", "installers"],
};

const PERM_PAGES = [
  "dashboard",
  "outstanding",
  "workpath",
  "board",
  "list",
  "workflow",
  "issues",
  "commission",
  "activity",
  "customers",
  "groups",
  "qtrriv",
  "installers",
  "subcontractors",
  "products",
  "prodboard",
  "followups",
  "assistant",
  "productkb",
  "pricelist",
  "opsissues",
  "warehouse",
] as const;

const DEPT_TO_PRESET: Record<string, string> = {
  "ฝ่ายขาย": "sales",
  "ฝ่ายบัญชี": "accounting",
  "ฝ่ายการเงิน": "accounting",
  "ฝ่ายจัดซื้อ": "purchasing",
  "ฝ่ายออกแบบ": "it_design",
  "ฝ่ายผลิต/หน้างาน": "production_staff",
  "ฝ่ายไอที": "it_design",
  "ผู้บริหาร": "exec",
};

const PRESET_PAGES: Record<string, string[]> = {
  sales: ["dashboard", "outstanding", "board", "list", "issues", "warehouse"],
  purchasing: ["dashboard", "issues", "installers"],
  production_staff: ["dashboard", "board", "list", "issues", "warehouse"],
  prod_floor: ["dashboard"],
  accounting: ["dashboard", "outstanding", "board", "list", "issues", "qtrriv", "warehouse"],
  it_design: PERM_PAGES.filter((p) => p !== "customers" && p !== "groups"),
};

const PRESET_CAPS: Record<string, Record<string, boolean>> = {
  sales: { create: true, export: false, seeAmount: true, techSupport: false },
  purchasing: { create: false, export: false, seeAmount: false, techSupport: false },
  production_staff: { create: false, export: false, seeAmount: false, techSupport: false },
  prod_floor: { create: false, export: false, floorOnly: true, seeAmount: false, techSupport: false, print: false, manageCustomers: false },
  accounting: { create: false, export: false, seeAmount: true, techSupport: false, manageCustomers: true },
  it_design: { create: false, export: false, seeAmount: false, techSupport: true, editDesign: true, manageCustomers: false },
};

export function viewDeptThai(viewKey: string): string {
  if (viewKey === "floor") return "ฝ่ายผลิต/หน้างาน";
  return DEPT_VIEW_MAP[viewKey] || "";
}

export function pageOfTab(tab: string): string {
  return tab === "qtrriv-list" || tab === "qtrriv-urgent" ? "qtrriv" : tab;
}

/** Map a Web path to a Testing perm page key. `null` = do not permission-guard (profile, password, header buttons). */
export function pageKeyFromPath(pathname: string): string | null {
  if (
    pathname.startsWith("/change-password") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/signature") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/support") ||
    pathname.startsWith("/ops-issues")
  ) {
    return null;
  }
  if (pathname === "/warehouse" || pathname.startsWith("/warehouse/")) return "warehouse";
  if (pathname === "/petty" || pathname.startsWith("/petty/")) return "petty";
  if (pathname === "/followups" || pathname.startsWith("/followups/")) return "followups";
  if (pathname === "/assistant" || pathname.startsWith("/assistant/")) return "assistant";
  if (pathname === "/activity" || pathname.startsWith("/activity/")) return "activity";
  if (pathname === "/customers" || pathname.startsWith("/customers/")) return "customers";
  if (pathname === "/groups" || pathname.startsWith("/groups/")) return "groups";
  if (pathname === "/users" || pathname.startsWith("/users/")) return "users";
  if (pathname === "/integrations" || pathname.startsWith("/integrations/")) return "integrations";
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] === "billing" && parts[1]) return parts[1];
  if (parts[0] === "rr" && parts[1]) return parts[1];
  if (parts[0] === "docflow" && parts[1]) return parts[1];
  if (parts[0] === "billing") return "dashboard";
  if (parts[0] === "rr") return "prodboard";
  if (parts[0] === "docflow") return "qtrriv";
  return parts[0] || null;
}

function inAnyDept(depts: string[], list: string[]): boolean {
  return depts.some((d) => list.includes(d));
}

export interface DeptViewState {
  viewKey: string;
  impDept: string;
  impFloor: boolean;
  impersonating: boolean;
  canSwitch: boolean;
  canSeeAmount: boolean;
  canCreate: boolean;
  canExport: boolean;
  canImport: boolean;
  canSyncSo: boolean;
  canTemplate: boolean;
  hideStaffActions: boolean;
  hideBoardPicker: boolean;
  canSeeUsers: boolean;
  canManageCustomerFull: boolean;
  canEditCustContacts: boolean;
  findPlaceholderKey: "find_placeholder" | "find_placeholder_production" | "find_placeholder_purchasing";
  /** `null` = do not cut dept-card rows (Testing: accounting / design / IT / exec). Always include `mine` when cutting. */
  visibleDashRows: string[] | null;
  canSeePage: (key: string) => boolean;
}

export function canSwitchDeptView(session: SessionUser | null | undefined): boolean {
  if (!session) return false;
  return isPaulApprover(session.email) || /ADMIN/i.test(session.roleCode) || session.department === "ผู้บริหาร";
}

export function computeDeptView(session: SessionUser | null | undefined, viewKey: string): DeptViewState {
  const canSwitch = canSwitchDeptView(session);
  const vk = canSwitch ? viewKey || "" : "";
  const impFloor = vk === "floor";
  const impDept = viewDeptThai(vk);
  const impersonating = Boolean(impDept);
  const myDepts = impDept ? [impDept] : [];
  const presetKey = impFloor ? "prod_floor" : DEPT_TO_PRESET[impDept] || "";
  const presetPages = new Set(PRESET_PAGES[presetKey] ?? []);
  const caps = PRESET_CAPS[presetKey] ?? {};

  const permCan = (cap: string) => Boolean(caps[cap]);

  const pageLimit = (() => {
    if (!myDepts.length || !myDepts.every((d) => PAGE_LIMIT_DEPTS[d])) return null;
    return new Set(myDepts.flatMap((d) => PAGE_LIMIT_DEPTS[d]));
  })();

  const canSeePage = (rawKey: string): boolean => {
    if (!impersonating) return true;
    const key = pageOfTab(rawKey);
    if (impFloor) return key === "dashboard";
    if (key === "petty") return true;
    if (key === "support") return permCan("techSupport");
    if (key === "products" || key === "prodboard" || key === "subcontractors") return true;
    if (key === "warehouse") {
      return inAnyDept(myDepts, ["ฝ่ายผลิต/หน้างาน", "ฝ่ายขาย", "ฝ่ายจัดซื้อ"]);
    }
    if (key === "workpath") {
      return inAnyDept(myDepts, ["ฝ่ายขาย", "ฝ่ายบัญชี", "ฝ่ายการเงิน", "ผู้บริหาร"]);
    }
    if (pageLimit) return pageLimit.has(key);
    if (key === "installers") {
      return inAnyDept(myDepts, ["ฝ่ายจัดซื้อ", "ฝ่ายขาย", "ผู้บริหาร", "ฝ่ายบัญชี", "ฝ่ายการเงิน"]);
    }
    if (key === "customers") {
      if (inAnyDept(myDepts, ["ฝ่ายขาย"])) return true;
    }
    if (key === "followups" || key === "assistant" || key === "productkb" || key === "pricelist") {
      return inAnyDept(myDepts, ["ฝ่ายขาย", "ผู้บริหาร"]);
    }
    if (key === "opsissues") return false;
    if (
      (key === "qtrriv" || key === "qtrriv-list" || key === "qtrriv-urgent") &&
      inAnyDept(myDepts, ["ฝ่ายจัดซื้อ"]) &&
      !inAnyDept(myDepts, ["ฝ่ายขาย", "ฝ่ายบัญชี", "ฝ่ายการเงิน", "ผู้บริหาร"])
    ) {
      return false;
    }
    if (key === "commission") return inAnyDept(myDepts, ["ฝ่ายขาย", "ผู้บริหาร"]);
    if (key === "users" || key === "integrations") return false;
    return presetPages.has(key);
  };

  const hideStaffActions = impersonating && myDepts.length > 0 && myDepts.every((d) => d === "ฝ่ายผลิต/หน้างาน" || d === "ฝ่ายจัดซื้อ");
  const canCreate = impersonating ? permCan("create") && !hideStaffActions : true;
  const canExport = impersonating ? permCan("export") && !hideStaffActions : true;
  const canImport = impersonating ? inAnyDept(myDepts, ["ฝ่ายขาย", "ฝ่ายบัญชี", "ฝ่ายการเงิน"]) : true;
  const canSyncSo = !impersonating;
  const canTemplate = impersonating ? (canImport || permCan("export")) && !hideStaffActions : true;
  const canManageCustomerFull = impersonating ? permCan("manageCustomers") : true;
  const canEditCustContacts = canManageCustomerFull || inAnyDept(myDepts, ["ฝ่ายขาย"]);

  let visibleDashRows: string[] | null = null;
  if (impersonating && myDepts.length && myDepts.every((d) => ROW_CUT[d])) {
    visibleDashRows = ["mine", ...new Set(myDepts.flatMap((d) => ROW_CUT[d]))];
  }

  let findPlaceholderKey: DeptViewState["findPlaceholderKey"] = "find_placeholder";
  if (hideStaffActions) {
    if (myDepts.every((d) => d === "ฝ่ายผลิต/หน้างาน")) findPlaceholderKey = "find_placeholder_production";
    else if (myDepts.every((d) => d === "ฝ่ายจัดซื้อ")) findPlaceholderKey = "find_placeholder_purchasing";
  }

  const canSeeAmount = impersonating ? !NO_AMOUNT_DEPTS.includes(impDept) : true;

  return {
    viewKey: vk,
    impDept,
    impFloor,
    impersonating,
    canSwitch,
    canSeeAmount,
    canCreate,
    canExport,
    canImport,
    canSyncSo,
    canTemplate,
    hideStaffActions,
    hideBoardPicker: hideStaffActions,
    canSeeUsers: !impersonating,
    canManageCustomerFull,
    canEditCustContacts,
    findPlaceholderKey,
    visibleDashRows,
    canSeePage,
  };
}

export function useDeptView(): DeptViewState {
  const { data: session } = useSession();
  const viewDept = useUiStore((state) => state.viewDept);
  return useMemo(() => computeDeptView(session, viewDept), [session, viewDept]);
}

export function useCanSwitchDeptView(): boolean {
  const { data: session } = useSession();
  return canSwitchDeptView(session);
}
