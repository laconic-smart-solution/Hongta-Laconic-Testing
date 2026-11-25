import { getAllPagesSafe, httpClient } from "@/app/api/http-client";

export type ProdStatus = "todo" | "doing" | "done";

export interface ProdUnit {
  id: string;
  jobId: string;
  doc: string;
  customer: string;
  desc: string;
  step: string;
  dept: string;
  status: ProdStatus;
  who: string;
}

export interface Installer {
  id: string;
  name: string;
  phone: string;
  idCard: string;
  team: string;
  zone: string;
  time: string;
  line: string;
  note: string;
}

export interface Subcontractor {
  id: string;
  name: string;
  phone: string;
  type: string;
  note: string;
}

export interface CatalogProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  flow: string;
  price: number;
  unit: string;
  note: string;
}

export interface RrCatalog {
  units: ProdUnit[];
  installers: Installer[];
  subcontractors: Subcontractor[];
  products: CatalogProduct[];
}

interface ProdTaskDto {
  taskId: number;
  projectId?: number;
  stepLabel?: string;
  deptName?: string;
  statusCode?: string;
  assigneeName?: string;
}

interface InstallerDto {
  installerId: number;
  installerName?: string;
  phone?: string;
  lineId?: string;
  zoneName?: string;
  notes?: string;
}

interface SubDto {
  subId: number;
  subName?: string;
  phone?: string;
  zoneName?: string;
  notes?: string;
  sourceText?: string;
}

interface ProductDto {
  productId: number;
  productCode?: string;
  productName?: string;
  categoryName?: string;
  unitName?: string;
  price?: number;
  notes?: string;
  steps?: Array<{ stepLabel?: string }>;
}

function prodStatus(code?: string): ProdStatus {
  const value = (code || "").toUpperCase();
  if (value.includes("DONE") || value.includes("FIN")) return "done";
  if (value.includes("DO") || value.includes("START") || value.includes("WIP")) return "doing";
  return "todo";
}

export async function getRrCatalog(): Promise<RrCatalog> {
  const [units, installers, subcontractors, products] = await Promise.all([
    httpClient.get<ProdTaskDto[]>("/api/v1/prodboard").then((res) => res.data ?? []).catch(() => [] as ProdTaskDto[]),
    getAllPagesSafe<InstallerDto>("/api/v1/installers"),
    getAllPagesSafe<SubDto>("/api/v1/subcontractors"),
    getAllPagesSafe<ProductDto>("/api/v1/products"),
  ]);
  return {
    units: units.map((unit) => ({
      id: String(unit.taskId),
      jobId: unit.projectId ? String(unit.projectId) : "",
      doc: unit.projectId ? String(unit.projectId) : "",
      customer: "",
      desc: unit.stepLabel || "",
      step: unit.stepLabel || "",
      dept: unit.deptName || "",
      status: prodStatus(unit.statusCode),
      who: unit.assigneeName || "",
    })),
    installers: installers.map((row) => ({
      id: String(row.installerId),
      name: row.installerName || "",
      phone: row.phone || "",
      idCard: "",
      team: "",
      zone: row.zoneName || "",
      time: "",
      line: row.lineId || "",
      note: row.notes || "",
    })),
    subcontractors: subcontractors.map((row) => ({
      id: String(row.subId),
      name: row.subName || "",
      phone: row.phone || "",
      type: row.sourceText || row.zoneName || "",
      note: row.notes || "",
    })),
    products: products.map((row) => ({
      id: String(row.productId),
      sku: row.productCode || "",
      name: row.productName || "",
      category: row.categoryName || "",
      flow: (row.steps ?? []).map((step) => step.stepLabel).filter(Boolean).join(" → "),
      price: Number(row.price) || 0,
      unit: row.unitName || "",
      note: row.notes || "",
    })),
  };
}

export async function setProdUnitStatus(id: string, next: ProdStatus): Promise<ProdUnit> {
  if (next === "doing") await httpClient.post(`/api/v1/prodboard/${id}/start`);
  else if (next === "done") await httpClient.post(`/api/v1/prodboard/${id}/finish`);
  const catalog = await getRrCatalog();
  const unit = catalog.units.find((item) => item.id === id);
  if (!unit) throw new Error("unit not found");
  return unit;
}

export async function addProdShot(projectId: string, fileUrl: string) {
  await httpClient.post("/api/v1/prodboard/shots", { projectId: Number(projectId), fileUrl });
}

export async function releaseProd(projectId: string, productId: string) {
  await httpClient.post("/api/v1/prodboard/release", { projectId: Number(projectId), productId: Number(productId) });
}

export async function getInstaller(id: string) {
  const { data } = await httpClient.get(`/api/v1/installers/${id}`);
  return data;
}

export async function createInstaller(input: {
  installerName: string;
  phone?: string;
  lineId?: string;
  zoneName?: string;
  notes?: string;
}) {
  const { data } = await httpClient.post("/api/v1/installers", { ...input, activeFlag: "Y" });
  return data;
}

export async function updateInstaller(
  id: string,
  input: { installerName: string; phone?: string; lineId?: string; zoneName?: string; notes?: string },
) {
  const { data } = await httpClient.put(`/api/v1/installers/${id}`, { ...input, activeFlag: "Y" });
  return data;
}

export async function getSubcontractor(id: string) {
  const { data } = await httpClient.get(`/api/v1/subcontractors/${id}`);
  return data;
}

export async function createSubcontractor(input: {
  subName: string;
  phone?: string;
  zoneName?: string;
  notes?: string;
  sourceText?: string;
}) {
  const { data } = await httpClient.post("/api/v1/subcontractors", { ...input, activeFlag: "Y" });
  return data;
}

export async function updateSubcontractor(
  id: string,
  input: { subName: string; phone?: string; zoneName?: string; notes?: string; sourceText?: string },
) {
  const { data } = await httpClient.put(`/api/v1/subcontractors/${id}`, { ...input, activeFlag: "Y" });
  return data;
}

export async function getProduct(id: string) {
  const { data } = await httpClient.get(`/api/v1/products/${id}`);
  return data;
}

export async function createProduct(input: {
  productCode?: string;
  productName: string;
  categoryName?: string;
  unitName?: string;
  price?: number;
  notes?: string;
}) {
  const { data } = await httpClient.post("/api/v1/products", input);
  return data;
}

export async function updateProduct(
  id: string,
  input: {
    productCode?: string;
    productName: string;
    categoryName?: string;
    unitName?: string;
    price?: number;
    notes?: string;
  },
) {
  const { data } = await httpClient.put(`/api/v1/products/${id}`, input);
  return data;
}
