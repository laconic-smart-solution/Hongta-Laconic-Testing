/**
 * Department "View as" impersonation — port of Testing `_impDept` / `_setViewDept` /
 * `applyPermissions` / `permCanSeePage`.
 *
 * Testing only rewrites `profile.department` (+ floor flag). Page visibility still uses
 * the signed-in account's pages/caps, then dept page-limits + special cases — it does
 * NOT swap in a staff preset allow-list. `_setViewDept` always `switchTab("dashboard")`,
 * then `applyPermissions` bounces to the first allowed tab if needed.
 */
import { useMemo } from "react";

import { isPaulApprover, PAUL_APPROVER_EMAILS } from "@/constants/approvers";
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

/** Testing `PERM_PAGES` order — used for applyPermissions first-OK bounce. */
const PERM_PAGE_ORDER = [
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
  "petty",
] as const;

const PAGE_PATHS: Record<string, string> = {
  dashboard: "/billing/dashboard",
  outstanding: "/billing/outstanding",
  workpath: "/billing/workpath",
  board: "/billing/board",
  list: "/billing/list",
  workflow: "/billing/workflow",
  issues: "/billing/issues",
  commission: "/billing/commission",
  prodboard: "/rr/prodboard",
  installers: "/rr/installers",
  subcontractors: "/rr/subcontractors",
  products: "/rr/products",
  qtrriv: "/docflow/qtrriv",
  "qtrriv-list": "/docflow/qtrriv-list",
  "qtrriv-urgent": "/docflow/qtrriv-urgent",
  warehouse: "/warehouse",
  petty: "/petty",
  followups: "/followups",
  assistant: "/assistant",
  activity: "/activity",
  customers: "/customers",
  groups: "/groups",
};

export function pathForPage(key: string): string | undefined {
  return PAGE_PATHS[pageOfTab(key)];
}

export function firstAllowedPath(canSee: (key: string) => boolean): string {
  for (const key of PERM_PAGE_ORDER) {
    if (canSee(key) && PAGE_PATHS[key]) return PAGE_PATHS[key];
  }
  return "/petty";
}

/**
 * Testing `_setViewDept` → `switchTab("dashboard")`, then applyPermissions may bounce.
 * Prefer dashboard when allowed; otherwise first allowed page.
 */
export function deptViewLandingPath(canSee: (key: string) => boolean): string {
  if (canSee("dashboard")) return "/billing/dashboard";
  return firstAllowedPath(canSee);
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
  canManageSubcontractors: boolean;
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
  /** Effective dept for caps/UI — view-as when set, else the signed-in user's department. */
  const sessionDept = String(session?.department || "");
  const effectiveDept = impersonating ? impDept : sessionDept;
  const myDepts = effectiveDept ? [effectiveDept] : [];
  const isAdminSelf = canSwitch && !impersonating;
  const presetKey = impFloor ? "prod_floor" : DEPT_TO_PRESET[effectiveDept] || "";
  const caps = PRESET_CAPS[presetKey] ?? {};

  /** Dept-default cap hints (import/support). Toolbar create still uses signed-in caps. */
  const deptCan = (cap: string) => Boolean(caps[cap]);

  /**
   * Testing `permCan` while view-as: `permIsAdmin()` is false, then check the signed-in
   * user's caps. Admins who can open dept-view usually have no `create` cap, so sales /
   * accounting preview shows Import + Template only.
   */
  const hasExplicitPerms = Boolean(session?.caps?.length || session?.pages?.length);
  const sessionCan = (cap: string) => {
    if (isAdminSelf) return true;
    if (impersonating) return (session?.caps ?? []).includes(cap);
    if (!hasExplicitPerms) return true;
    return (session?.caps ?? []).includes(cap);
  };

  const pageLimit = (() => {
    if (!myDepts.length || !myDepts.every((d) => PAGE_LIMIT_DEPTS[d])) return null;
    return new Set(myDepts.flatMap((d) => PAGE_LIMIT_DEPTS[d]));
  })();

  /** Mirror Testing `permCanSeePage` order while `_impDept` is set. */
  const canSeePage = (rawKey: string): boolean => {
    if (!impersonating) return true;
    const key = pageOfTab(rawKey);
    if (impFloor) return key === "dashboard";
    if (key === "petty") return true;
    // Testing: viewAllPages short-circuit (before page limits) via permCan.
    if (sessionCan("viewAllPages")) return true;
    if (key === "support") return sessionCan("techSupport") || deptCan("techSupport");
    if (key === "products" || key === "prodboard" || key === "subcontractors") return true;
    if (key === "warehouse") {
      return inAnyDept(myDepts, ["ฝ่ายผลิต/หน้างาน", "ฝ่ายขาย", "ฝ่ายจัดซื้อ"]);
    }
    if (key === "workpath") {
      const isPaulEmail = PAUL_APPROVER_EMAILS.some(
        (email) => email.toLowerCase() === (session?.email ?? "").toLowerCase(),
      );
      return isPaulEmail || inAnyDept(myDepts, ["ฝ่ายขาย", "ฝ่ายบัญชี", "ฝ่ายการเงิน", "ผู้บริหาร"]);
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
    // Testing fallthrough: signed-in account pages (not a dept preset allow-list).
    // Testing's firestore-compat always sets profile.perms = { pages: {}, caps: {} },
    // so permHasPerms() is always true and an empty pages list denies unlisted pages.
    return (session?.pages ?? []).includes(key);
  };

  // Testing: hide create/export/template when every dept is production or purchasing.
  const hideStaffActions = myDepts.length > 0 && myDepts.every((d) => d === "ฝ่ายผลิต/หน้างาน" || d === "ฝ่ายจัดซื้อ");
  /**
   * Toolbar create (QT/SX/SD/SS/SF/Stock): Testing `permCan("create")` uses the signed-in
   * account's caps while view-as only flips department. Admins who can open dept-view usually
   * have no `create` on that account, so Testing shows only Import + Template for sales/accounting
   * view-as. Use session caps (not dept preset) so Web matches that two-button toolbar.
   */
  const canCreate = sessionCan("create") && !hideStaffActions;
  const canExport = sessionCan("export") && !hideStaffActions;
  // Testing `_canBulkImport`: real admin, or effective dept in sales/accounting/finance.
  const canImport = isAdminSelf || inAnyDept(myDepts, ["ฝ่ายขาย", "ฝ่ายบัญชี", "ฝ่ายการเงิน"]);
  // Testing `btn-sync-so-status` → permIsAdmin() only (false during view-as).
  const canSyncSo = isAdminSelf;
  const canTemplate = (canImport || sessionCan("export")) && !hideStaffActions;
  // Testing: manageCustomers from signed-in caps only; sales may still edit contacts via dept.
  const canManageCustomerFull = sessionCan("manageCustomers");
  const canEditCustContacts = canManageCustomerFull || inAnyDept(myDepts, ["ฝ่ายขาย"]);
  // Testing `canManageSubcontractors`: admin, manageInstallers cap, purchasing, or design.
  const canManageSubcontractors =
    isAdminSelf || sessionCan("manageInstallers") || inAnyDept(myDepts, ["ฝ่ายจัดซื้อ", "ฝ่ายออกแบบ"]);

  let visibleDashRows: string[] | null = null;
  if (impersonating && myDepts.length && myDepts.every((d) => ROW_CUT[d])) {
    visibleDashRows = ["mine", ...new Set(myDepts.flatMap((d) => ROW_CUT[d]))];
  }

  let findPlaceholderKey: DeptViewState["findPlaceholderKey"] = "find_placeholder";
  if (hideStaffActions) {
    if (myDepts.every((d) => d === "ฝ่ายผลิต/หน้างาน")) findPlaceholderKey = "find_placeholder_production";
    else if (myDepts.every((d) => d === "ฝ่ายจัดซื้อ")) findPlaceholderKey = "find_placeholder_purchasing";
  }

  const canSeeAmount = impersonating
    ? !NO_AMOUNT_DEPTS.includes(impDept)
    : isAdminSelf || !NO_AMOUNT_DEPTS.includes(sessionDept);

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
    canManageSubcontractors,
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
