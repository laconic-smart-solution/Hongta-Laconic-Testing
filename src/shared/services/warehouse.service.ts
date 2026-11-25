import { getAllPagesSafe, httpClient } from "@/app/api/http-client";

export interface WarehouseItem {
  id: string;
  sku: string;
  name: string;
  qty: number;
  unit: string;
  location: string;
}

export interface WarehouseMove {
  id: string;
  date: string;
  type: "in" | "out";
  sku: string;
  name: string;
  qty: number;
  reason: string;
  so: string;
}

export interface WarehouseOverview {
  items: WarehouseItem[];
  moves: WarehouseMove[];
}

interface StockItemDto {
  itemId: number;
  partCode?: string;
  itemName?: string;
  unitName?: string;
  warehouseCode?: string;
  balance?: number;
}

interface StockMoveDto {
  moveId: number;
  moveType?: string;
  qty?: number;
  reason?: string;
  refEoNo?: string;
  createdAt?: string;
}

export async function getWarehouse(): Promise<WarehouseOverview> {
  const items = await getAllPagesSafe<StockItemDto>("/api/v1/warehouse/items");
  const sample = items.slice(0, 8);
  const traces = await Promise.all(
    sample.map(async (item) => {
      try {
        const { data } = await httpClient.get<StockMoveDto[]>(`/api/v1/warehouse/items/${item.itemId}/trace`);
        return (data ?? []).map((move) => ({
          id: String(move.moveId),
          date: (move.createdAt || "").slice(0, 10),
          type: (move.moveType || "").toUpperCase().includes("OUT") || (move.moveType || "").toUpperCase().includes("ISSUE") ? "out" as const : "in" as const,
          sku: item.partCode || "",
          name: item.itemName || "",
          qty: Number(move.qty) || 0,
          reason: move.reason || "",
          so: move.refEoNo || "",
        }));
      } catch {
        return [] as WarehouseMove[];
      }
    }),
  );
  return {
    items: items.map((item) => ({
      id: String(item.itemId),
      sku: item.partCode || "",
      name: item.itemName || "",
      qty: Number(item.balance) || 0,
      unit: item.unitName || "",
      location: item.warehouseCode || "",
    })),
    moves: traces.flat().slice(0, 40),
  };
}

export async function createWarehouseItem(input: { sku: string; name: string; unit: string; location: string }) {
  await httpClient.post("/api/v1/warehouse/items", {
    partCode: input.sku,
    itemName: input.name,
    unitName: input.unit,
    warehouseCode: input.location,
  });
}

export async function receiveWarehouse(itemId: string, qty: number, reason: string, so = "") {
  await httpClient.post("/api/v1/warehouse/receive", {
    itemId: Number(itemId),
    qty,
    reason,
    refEoNo: so || undefined,
  });
}

export async function issueWarehouse(itemId: string, qty: number, reason: string, so = "") {
  await httpClient.post("/api/v1/warehouse/issue", {
    itemId: Number(itemId),
    qty,
    reason,
    refEoNo: so || undefined,
  });
}

export async function approveWarehouseMove(moveId: string) {
  await httpClient.post(`/api/v1/warehouse/moves/${moveId}/approve`);
}

export async function approveWarehouseMove2(moveId: string) {
  await httpClient.post(`/api/v1/warehouse/moves/${moveId}/approve2`);
}

export async function listIdleWarehouseItems() {
  const { data } = await httpClient.get<StockItemDto[]>("/api/v1/warehouse/idle");
  return (data ?? []).map((item) => ({
    id: String(item.itemId),
    sku: item.partCode || "",
    name: item.itemName || "",
    qty: Number(item.balance) || 0,
    unit: item.unitName || "",
    location: item.warehouseCode || "",
  }));
}

export async function openWarehouseJob(itemId: string, qty: number, eoNo = "") {
  const { data } = await httpClient.post<number>("/api/v1/warehouse/jobs", null, {
    params: { itemId: Number(itemId), qty, eoNo: eoNo || undefined },
  });
  return String(data);
}
