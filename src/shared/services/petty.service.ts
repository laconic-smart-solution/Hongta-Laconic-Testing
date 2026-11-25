import { getAllPagesSafe, httpClient } from "@/app/api/http-client";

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
  const value = (code || "").toUpperCase();
  if (value.includes("CLEAR")) return "cleared";
  if (value.includes("PAID")) return "paid";
  if (value.includes("APPROV")) return "approved";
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

export async function getPetty(): Promise<PettyOverview> {
  const rows = await getAllPagesSafe<PettyDto>("/api/v1/petty");
  return { requests: rows.map(toRequest) };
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
