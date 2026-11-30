import { httpClient } from "@/app/api/http-client";
import { computeLegacyHomeTodos, type LegacyTile } from "@/features/billing/legacy/home-todos.legacy";

export type DeptTone = "mine" | "sales" | "purchasing" | "production" | "accounting" | "management";
export type TileTone = "info" | "success" | "warning" | "destructive" | "primary" | "accent";
export type TileKind = NonNullable<LegacyTile["kind"]>;

export interface DashboardTile {
  key: string;
  emoji: string;
  title: string;
  count: number;
  amount: number;
  unit?: string;
  note?: string;
  tone: TileTone;
  isTotal?: boolean;
  jobIds: string[];
  /** Testing card colour (hex) — drives the tile tint exactly like Testing. */
  color?: string;
  /** Testing's dim rule (count 0 and not a total/meeting/approval/mail/rush card). */
  dim?: boolean;
  kind?: TileKind;
  /** meeting: handed off today · rush: total jobs. */
  sub?: number | null;
  late?: number;
  reqN?: number;
  rowBreak?: boolean;
  docFlowLink?: boolean;
}

export interface DashboardRow {
  id: string;
  tone: DeptTone;
  icon: string;
  title: string;
  subtitle: string;
  tiles: DashboardTile[];
}

/** Light copy of a Testing project document, for the tile drill-down list. */
export interface DashboardDoc {
  id: string;
  qtNo: string;
  soNo: string;
  customer: string;
  owner: string;
  value: number;
}

export interface DashboardOverview {
  openCount: number;
  openAmount: number;
  closedCount: number;
  canSeeAmount: boolean;
  rows: DashboardRow[];
  docs: Record<string, DashboardDoc>;
}

export interface DashboardFilter {
  year?: string;
  month?: string;
  owner?: string;
}

type StoreDoc = Record<string, unknown> & { id: string };

interface StorePage {
  items?: Record<string, unknown>[];
}

interface MeRaw {
  userId: number;
  email: string;
  displayName?: string;
  department?: string;
  roleCode?: string;
  paul?: boolean;
  pages?: string[];
  caps?: string[];
}

/** Same read as Testing's firestore-compat `load(name)`: one page of up to 5000 rows, id stringified. */
export async function loadCollection(name: string): Promise<StoreDoc[]> {
  const { data } = await httpClient.get<StorePage>(`/api/v1/store/${encodeURIComponent(name)}`, {
    params: { page: 1, size: 5000 },
  });
  return (data?.items ?? []).map((row) => ({ ...row, id: String(row.id) }));
}

export async function loadCollectionSafe(name: string): Promise<StoreDoc[]> {
  try {
    return await loadCollection(name);
  } catch {
    return [];
  }
}

function flagMap(keys: string[] | undefined) {
  return Object.fromEntries((keys ?? []).map((key) => [key, true]));
}

/** Mirrors Testing's `currentUser` = { uid, email, name, profile: viewUser(account, userProfiles doc) }. */
export async function loadCurrentUser() {
  const { data: me } = await httpClient.get<MeRaw>("/api/v1/auth/me");
  const uid = String(me.userId);
  let stored: Record<string, unknown> | undefined;
  try {
    const { data } = await httpClient.get<Record<string, unknown>>(`/api/v1/store/userProfiles/${encodeURIComponent(uid)}`);
    if (data && data.id != null && data.id !== "") stored = data;
  } catch {
    stored = undefined;
  }
  const profile: Record<string, unknown> = {
    id: uid,
    uid,
    email: me.email,
    role: me.roleCode,
    department: me.department || "",
    displayName: me.displayName,
    name: me.displayName,
    paul: Boolean(me.paul),
    perms: { pages: flagMap(me.pages), caps: flagMap(me.caps) },
  };
  if (stored) {
    const extra = { ...stored };
    delete extra.id;
    Object.assign(profile, extra, { id: uid, uid, email: me.email, _profile: true });
  }
  return { uid, email: me.email, name: me.displayName || me.email, profile };
}

const ROW_META: Record<string, { id: string; tone: DeptTone; icon: string }> = {
  sales: { id: "sales", tone: "sales", icon: "①" },
  purchasing: { id: "purchasing", tone: "purchasing", icon: "②" },
  production: { id: "production", tone: "production", icon: "③" },
  accounting: { id: "accounting", tone: "accounting", icon: "④" },
  management: { id: "management", tone: "management", icon: "👑" },
};

function toTile(tile: LegacyTile): DashboardTile {
  return {
    key: tile.key,
    emoji: tile.emoji ?? "",
    title: tile.key,
    count: tile.count ?? 0,
    amount: tile.amount ?? 0,
    tone: "info",
    isTotal: tile.all,
    jobIds: tile.jobIds ?? [],
    color: tile.color,
    dim: tile.dim,
    kind: tile.kind,
    sub: tile.sub,
    late: tile.late,
    reqN: tile.reqN,
    rowBreak: tile.rowBreak,
    docFlowLink: tile.docFlowLink,
  };
}

function str(value: unknown) {
  return value == null ? "" : String(value);
}

function toDoc(project: StoreDoc): DashboardDoc {
  const stages = (project.stages ?? {}) as Record<string, { docNumber?: unknown } | undefined>;
  return {
    id: project.id,
    qtNo: str(stages.QT?.docNumber) || str(project.qtNumber) || project.id,
    soNo: str(stages.SO?.docNumber),
    customer: str(project.customer) || str(project.customerName),
    owner: str(project.primaryOwner),
    value: Number(project.value) || 0,
  };
}

/**
 * Home dashboard = Testing's `renderHomeTodos`, computed from the same documents Testing reads
 * (store collections `projects`, `customers`, `groups`, `users`, `creditNoteWait`) with the
 * verbatim legacy card engine. Read-only GETs; no backend change.
 */
export async function getDashboard(filter: DashboardFilter = {}, viewDept = ""): Promise<DashboardOverview> {
  const [projects, customers, groups, creditNoteWait, currentUser] = await Promise.all([
    loadCollection("projects"),
    loadCollectionSafe("customers"),
    loadCollectionSafe("groups"),
    loadCollectionSafe("creditNoteWait"),
    loadCurrentUser(),
  ]);
  const result = computeLegacyHomeTodos({ projects, customers, groups, creditNoteWait, currentUser, filters: filter, viewDept });

  const mine: DashboardTile[] = [];
  const rows: DashboardRow[] = [];
  result.rows.forEach((row) => {
    if (row.hidden) return;
    if (row.dep === "meeting" || row.dep === "approval") {
      mine.push(...row.tiles.map(toTile));
      return;
    }
    const meta = ROW_META[row.dep];
    if (!meta) return;
    rows.push({ ...meta, title: meta.id, subtitle: "", tiles: row.tiles.map(toTile) });
  });

  const docs: Record<string, DashboardDoc> = {};
  projects.forEach((project) => {
    docs[project.id] = toDoc(project);
  });

  return {
    openCount: result.sysTotal.count,
    openAmount: result.sysTotal.amount,
    closedCount: result.sysTotal.closed,
    canSeeAmount: result.canSeeAmount,
    rows: [{ id: "mine", tone: "mine", icon: "🗓️", title: "mine", subtitle: "", tiles: mine }, ...rows],
    docs,
  };
}
