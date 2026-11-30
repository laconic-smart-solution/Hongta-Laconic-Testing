import { httpClient } from "@/app/api/http-client";
import { storeGet, storeList } from "@/shared/services/store.service";

export type PettyStatus = "pending" | "approved" | "paid" | "cleared";

export interface PettyRequest {
  id: string;
  no: string;
  title: string;
  requester: string;
  amount: number;
  status: PettyStatus;
  date: string;
}

export interface PettyOverview {
  requests: PettyRequest[];
}

interface PettyDto {
  pettyId: number;
  reqNo?: string;
  purpose?: string;
  requesterEmail?: string;
  amount?: number;
  statusCode?: string;
  createdAt?: string;
}

function statusOf(code?: string): PettyStatus {
  const value = (code || "").toLowerCase();
  if (value === "cleared") return "cleared";
  if (value === "clear" || value === "change" || value === "diff") return "paid";
  if (value === "pay") return "approved";
  const upper = (code || "").toUpperCase();
  if (upper.includes("CLEAR") && upper.includes("ED")) return "cleared";
  if (upper.includes("PAID") || upper.includes("CLEAR")) return "paid";
  if (upper.includes("APPROV") || upper.includes("PAY")) return "approved";
  return "pending";
}

function toRequest(row: PettyDto): PettyRequest {
  return {
    id: String(row.pettyId),
    no: row.reqNo || `PC-${row.pettyId}`,
    title: row.purpose || "",
    requester: row.requesterEmail || "",
    amount: Number(row.amount) || 0,
    status: statusOf(row.statusCode),
    date: (row.createdAt || "").slice(0, 10),
  };
}

function toStoreRequest(row: Record<string, unknown>): PettyRequest {
  const date = String(row.createdDate ?? row.createdIso ?? row.createdAt ?? "");
  return {
    id: String(row.id ?? ""),
    no: String(row.no ?? row.reqNo ?? ""),
    title: String(row.what ?? row.purpose ?? row.title ?? ""),
    requester: String(row.who ?? row.requester ?? row.requesterEmail ?? row.name ?? ""),
    amount: Number(row.amount) || 0,
    status: statusOf(String(row.status ?? row.statusCode ?? "")),
    date: date.slice(0, 10),
  };
}

export async function getPetty(): Promise<PettyOverview> {
  const [rows] = await Promise.all([
    storeList("pettyCash"),
    storeGet("pettyConfig", "main").catch(() => ({})),
  ]);
  const requests = rows
    .slice()
    .sort((a, b) => String(b.createdIso ?? b.createdDate ?? "").localeCompare(String(a.createdIso ?? a.createdDate ?? "")))
    .map(toStoreRequest);
  return { requests };
}

export async function createPetty(input: { deptCode: string; amount: number; purpose: string }) {
  const { data } = await httpClient.post<PettyDto>("/api/v1/petty", input);
  return toRequest(data);
}

export async function approvePetty(id: string) {
  await httpClient.post(`/api/v1/petty/${id}/approve`);
}

export async function payPetty(id: string, slipUrl: string) {
  await httpClient.post(`/api/v1/petty/${id}/pay`, { slipUrl });
}

export async function clearPetty(id: string, note: string) {
  await httpClient.post(`/api/v1/petty/${id}/clear`, { note });
}

export async function rejectPetty(id: string) {
  await httpClient.post(`/api/v1/petty/${id}/reject`);
}

export async function expressPetty(id: string, note: string) {
  await httpClient.post(`/api/v1/petty/${id}/express`, { note });
}

export async function postPettyLink(body: Record<string, unknown>) {
  const { data } = await httpClient.post<Record<string, unknown>>("/api/v1/petty-link", body);
  return data ?? {};
}
