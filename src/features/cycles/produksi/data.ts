export type ProduksiTab = "ringkasan" | "perencanaan" | "batch" | "gudang-hpp";

export type PeriodOption = "30d" | "7d" | "90d";
export type ProductFilterOption =
  | "ALL"
  | "PRD-FC1L"
  | "PRD-COK250"
  | "PRD-TK300"
  | "PRD-KI250";

export type PlanningViewOption = "orders" | "mps" | "mrp";
export type GudangHppViewOption = "gudang" | "hpp";

export type TaskStatus =
  | "Sedang berjalan"
  | "Perlu ditinjau"
  | "Menunggu QC"
  | "Siap disimpan";

export type ProductionOrderStatus =
  | "Kekurangan bahan"
  | "Menunggu bahan (FPBB)"
  | "Siap dirilis"
  | "Dirilis ke produksi";

export type BatchStatus =
  | "Dalam Proses"
  | "Menunggu QC"
  | "Ditahan"
  | "Dirilis QC";

export type BatchNextActionType =
  | "CATAT_HASIL"
  | "TINJAU_UJI"
  | "RILIS_BATCH"
  | "NONE";

export type QcReleaseState = "Dirilis QC" | "Menunggu QC" | "Ditahan";
export type StorageState =
  | "Tersimpan di AS/RS"
  | "Siap disimpan"
  | "Karantina QC"
  | "Belum di gudang";
export type InventorySyncState =
  | "Tersinkron ke Stok"
  | "Menunggu konfirmasi"
  | "Ditangguhkan";

export type HppAuditStatus =
  | "Terverifikasi Audit"
  | "Perlu tinjauan HPP"
  | "Menunggu penyelesaian batch";

export interface ProductCatalogItem {
  id: Exclude<ProductFilterOption, "ALL">;
  name: string;
  shortName: string;
  unit: "karton";
  packSpec: string;
}

export interface TargetActualPoint {
  label: string;
  targetKarton: number;
  actualKarton: number;
}

export interface SummarySeriesDataset {
  period: PeriodOption;
  periodLabel: string;
  product: ProductFilterOption;
  productLabel: string;
  unit: "karton";
  targetTotal: number;
  actualTotal: number;
  yMax: number;
  yTicks: number[];
  points: TargetActualPoint[];
}

export interface ProductionTaskItem {
  id: string;
  task: string;
  reference: string;
  referenceType: "order" | "batch";
  stage: string;
  status: TaskStatus;
  actionLabel: string;
  targetTab: ProduksiTab;
  targetSubView?: PlanningViewOption | GudangHppViewOption;
  ownerRole: string;
  description: string;
}

export interface OrderMaterialRequirement {
  materialId: string;
  code: string;
  name: string;
  unit: "L" | "kg" | "pcs";
  requiredQty: number;
  availableQty: number;
  shortQty: number;
}

export interface ProductionOrderRecord {
  id: string;
  number: string;
  mpsCode: string;
  productId: Exclude<ProductFilterOption, "ALL">;
  productName: string;
  productionLine: string;
  scheduleDateLabel: string;
  shiftLabel: string;
  plannedQty: number;
  unit: "karton";
  status: ProductionOrderStatus;
  warehouseName: string;
  fpbbReference?: string;
  linkedBatchNumber?: string;
  materials: OrderMaterialRequirement[];
  planningNote: string;
}

export interface MpsScheduleRow {
  id: string;
  mpsCode: string;
  periodWindow: string;
  scheduleDateLabel: string;
  shiftLabel: string;
  productionLine: string;
  productId: Exclude<ProductFilterOption, "ALL">;
  productName: string;
  plannedQty: number;
  unit: "karton";
  orderNumber: string;
  status: ProductionOrderStatus;
}

export interface MrpRequirementItem {
  id: string;
  materialId: string;
  code: string;
  name: string;
  warehouseName: string;
  unit: "L" | "kg" | "pcs";
  requiredTotal: number;
  availableStock: number;
  shortageQty: number;
  affectedOrderNumbers: string[];
  fpbbReference?: string;
  status: "Tersedia lengkap" | "Kekurangan stok" | "FPBB diajukan";
}

export interface BatchTimelineStep {
  key: "inspeksi" | "uht" | "qc";
  title:
    | "Inspeksi & Persiapan Bahan"
    | "UHT & Pengemasan"
    | "Uji Batch & Rilis QC";
  state: "completed" | "current" | "held" | "upcoming";
  timestampLabel: string;
  actorLabel: string;
  resultSummary: string;
}

export interface ProductionBatchRecord {
  id: string;
  batchNumber: string;
  orderNumber: string;
  productId: Exclude<ProductFilterOption, "ALL">;
  productName: string;
  productionLine: string;
  dateLabel: string;
  shiftLabel: string;
  plannedQty: number;
  actualQty: number;
  rejectQty: number;
  unit: "karton";
  status: BatchStatus;
  nextAction: BatchNextActionType;
  uhtTempCelsius: string;
  phLevel: string;
  microbiologyResult: string;
  sealIntegrityResult: string;
  holdReason?: string;
  holdZone?: string;
  timeline: BatchTimelineStep[];
  qcReleaseState: QcReleaseState;
  storageState: StorageState;
  inventorySyncState: InventorySyncState;
  asrsZone: string;
  asrsLocation: string;
  storedQty: number;
  fgReceiptRef?: string;
  materialCost: number;
  laborCost: number;
  overheadCost: number;
  standardHppPerUnit: number;
  hppAuditStatus: HppAuditStatus;
  hppJournalRef: string;
  hppControllerNote: string;
}

export const PRODUKSI_TABS: readonly {
  key: ProduksiTab;
  label: string;
  bannerTitle: string;
}[] = [
  {
    key: "ringkasan",
    label: "Ringkasan",
    bannerTitle: "Ringkasan Produksi",
  },
  {
    key: "perencanaan",
    label: "Perencanaan",
    bannerTitle: "Perencanaan Produksi",
  },
  {
    key: "batch",
    label: "Batch Produksi",
    bannerTitle: "Batch Produksi",
  },
  {
    key: "gudang-hpp",
    label: "Gudang & HPP",
    bannerTitle: "Gudang & HPP",
  },
];

export const PRODUCT_CATALOG: readonly ProductCatalogItem[] = [
  {
    id: "PRD-FC1L",
    name: "Ultra Milk Full Cream 1L",
    shortName: "Full Cream 1L",
    unit: "karton",
    packSpec: "12 × 1L Aseptik",
  },
  {
    id: "PRD-COK250",
    name: "Ultra Milk Cokelat 250ml",
    shortName: "Cokelat 250ml",
    unit: "karton",
    packSpec: "24 × 250ml Aseptik",
  },
  {
    id: "PRD-TK300",
    name: "Teh Kotak Jasmine 300ml",
    shortName: "Teh Kotak 300ml",
    unit: "karton",
    packSpec: "24 × 300ml Aseptik",
  },
  {
    id: "PRD-KI250",
    name: "Sari Kacang Ijo 250ml",
    shortName: "Kacang Ijo 250ml",
    unit: "karton",
    packSpec: "24 × 250ml Aseptik",
  },
];

export function formatNumberId(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatQuantityWithUnit(
  value: number,
  unit: "karton" | "L" | "kg" | "pcs",
): string {
  return `${formatNumberId(value)} ${unit}`;
}

export function formatRupiahFull(amount: number): string {
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(amount)));
  return `Rp${formatted}`;
}

export function formatRupiahCompact(amount: number): string {
  if (amount <= 0) return "Rp0";
  if (amount >= 1_000_000_000) {
    const billions = amount / 1_000_000_000;
    const formatted = new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(billions);
    return `Rp${formatted} M`;
  }
  if (amount >= 1_000_000) {
    const millions = amount / 1_000_000;
    const formatted = new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(millions);
    return `Rp${formatted} jt`;
  }
  return formatRupiahFull(amount);
}

const PRODUCTION_ORDER_STATUSES: ProductionOrderStatus[] = [
  "Kekurangan bahan", "Menunggu bahan (FPBB)", "Siap dirilis", "Dirilis ke produksi",
];

function readString(source: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = source[key];
    if (value !== null && value !== undefined && String(value).trim() !== "") return String(value).trim();
  }
  return undefined;
}

function readNumber(source: Record<string, unknown>, ...keys: string[]): number | undefined {
  for (const key of keys) {
    const value = source[key];
    if (value !== null && value !== undefined && value !== "") {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return undefined;
}

function nestedRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function readNumberOrDefault(
  source: Record<string, unknown>,
  keys: string[],
  defaultValue: number,
): number {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const value = source[key];
      if (value === null || value === undefined || value === "") return 0;
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : 0;
    }
  }
  return defaultValue;
}

function formatApiDate(value?: string): string | undefined {
  if (!value) return undefined;
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(parsed);
}


export function mapProductionOrderFromApi(
  raw: unknown,
): ProductionOrderRecord | null {
  const item = nestedRecord(raw);

  const id = readString(item, "id_order", "id", "order_id");
  if (!id) return null;

  const plan = nestedRecord(
    item.rencana_produksi ?? item.production_plan,
  );
  const bom = nestedRecord(plan.bom ?? plan.boms);

  const productRecord = nestedRecord(
    bom.products ?? bom.product ?? plan.products ?? item.product,
  );

  const productName =
    readString(productRecord, "product_name", "nama_produk", "name") ??
    readString(item, "product_name", "nama_produk");

  const productCode =
    readString(productRecord, "product_code", "kode_produk", "product_id") ??
    readString(item, "product_code", "kode_produk", "product_id");

  const product = PRODUCT_CATALOG.find(
    (entry) =>
      entry.name.toLowerCase() === (productName ?? "").toLowerCase() ||
      entry.id === productCode,
  );

  if (!product) return null;

  const statusRaw = readString(item, "status_order", "status");

  if (
    !statusRaw ||
    !PRODUCTION_ORDER_STATUSES.includes(
      statusRaw as ProductionOrderStatus,
    )
  ) {
    return null;
  }

  // Ambil detail bahan langsung dari relasi BOM di BE.
  const detailBom = Array.isArray(bom.detail_bom)
    ? bom.detail_bom
    : [];

  const materials: OrderMaterialRequirement[] = detailBom.length
    ? detailBom.map((entry) => {
        const detail = nestedRecord(entry);
        const bahan = nestedRecord(detail.bahan);

        const requiredPerUnit =
          readNumber(detail, "jumlah_kebutuhan") ?? 0;

        const plannedQty =
          readNumber(item, "target_quantity", "planned_qty") ?? 0;

        const requiredQty = requiredPerUnit * plannedQty;

        const availableQty =
          readNumber(bahan, "stok_saat_ini") ?? 0;

        const rawUnit =
          readString(detail, "satuan") ??
          readString(bahan, "satuan");

        const unit: OrderMaterialRequirement["unit"] =
          rawUnit === "L" || rawUnit === "pcs" ? rawUnit : "kg";

        const materialId =
          readString(bahan, "bahan_id") ??
          readString(detail, "id_detail_bom") ??
          "";

        return {
          materialId,
          code: readString(bahan, "kode_bahan", "code") ?? "-",
          name:
            readString(bahan, "nama_bahan") ??
            "Bahan baku tidak diketahui",
          unit,
          requiredQty,
          availableQty,
          shortQty: Math.max(0, requiredQty - availableQty),
        };
      })
    : [];

  const tanggalOrder = readString(
    item,
    "tanggal_order",
    "schedule_date",
    "tanggal_produksi",
  );

  const periode = readString(plan, "periode");

  return {
    id,
    number: id,

    mpsCode: readString(item, "mps_code", "kode_mps") ?? "-",

    productId: product.id,
    productName: product.name,

    productionLine:
      readString(item, "production_line", "lini_produksi") ??
      readString(plan, "production_line", "lini_produksi") ??
      "-",

    scheduleDateLabel:
      formatApiDate(tanggalOrder) ??
      periode ??
      "-",

    shiftLabel: readString(item, "shift", "shift_label") ?? "-",

    plannedQty:
      readNumber(item, "target_quantity", "planned_qty", "jumlah_rencana") ??
      0,

    unit: "karton",
    status: statusRaw as ProductionOrderStatus,

    warehouseName:
      readString(item, "warehouse_name", "nama_gudang") ??
      "-",

    fpbbReference: readString(
      item,
      "fpbb_reference",
      "nomor_fpbb",
    ),

    linkedBatchNumber: readString(
      item,
      "linked_batch_number",
      "batch_number",
    ),

    materials,

    planningNote:
      readString(item, "planning_note", "catatan_perencanaan") ??
      "",
  };
}


export function computeBatchTotalCost(batch: ProductionBatchRecord): number {
  return batch.materialCost + batch.laborCost + batch.overheadCost;
}

export function computeBatchUnitHpp(batch: ProductionBatchRecord): number {
  // HPP aktual hanya valid setelah hasil produksi tercatat di batch.
  if (batch.actualQty <= 0) return 0;
  return Math.round(computeBatchTotalCost(batch) / batch.actualQty);
}

function firstRelation(raw: unknown) {
  if (Array.isArray(raw)) {
    return nestedRecord(raw[0]);
  }

  return nestedRecord(raw);
}

function relationExists(raw: unknown): boolean {
  if (Array.isArray(raw)) {
    return raw.length > 0;
  }

  if (raw && typeof raw === "object") {
    return Object.keys(raw).length > 0;
  }

  return false;
}

export function mapProductionBatchFromApi(
  raw: unknown,
): ProductionBatchRecord | null {
  const item = nestedRecord(raw);

  // Field utama dari tabel batch_produksi
  const id = readString(item, "id_batch", "id", "batch_id");
  const batchNumber = readString(
    item,
    "kode_batch",
    "batch_number",
    "batchNumber",
    "nomor_batch",
  );

  if (!id || !batchNumber) return null;

  // Relasi production_order -> rencana_produksi -> bom -> products
  const linkedOrder = firstRelation(item.production_order);
  const linkedPlan = firstRelation(linkedOrder.rencana_produksi);
  const linkedBom = firstRelation(linkedPlan.bom);
  const linkedProduct = firstRelation(linkedBom.products);

  // Relasi Gudang, biaya, HPP
  const storageRaw = item.penyimpanan_gudang;
  const costsRaw = item.biaya_produksi;
  const hppRaw = item.perhitungan_hpp;

  const storage = firstRelation(storageRaw);
  const costs = firstRelation(costsRaw);
  const hpp = firstRelation(hppRaw);

  const orderNumber =
    readString(item, "id_order") ??
    readString(linkedOrder, "id_order") ??
    "-";

  const productName =
    readString(linkedProduct, "product_name", "nama_produk") ??
    readString(item, "product_name", "nama_produk") ??
    "Produk tidak diketahui";

  const productCode = readString(
    linkedProduct,
    "product_id",
    "product_code",
    "kode_produk",
  ) ?? readString(item, "product_id", "product_code", "kode_produk");

  const product =
    PRODUCT_CATALOG.find(
      (entry) =>
        entry.id === productCode ||
        entry.name.toLowerCase() === productName.toLowerCase(),
    );
  if (!product) return null;

  // Status batch dari BE
  const statusRaw =
    readString(item, "status_mutu", "status_batch", "status") ??
    "Dalam Proses";

  const status: BatchStatus = [
    "Dalam Proses",
    "Menunggu QC",
    "Ditahan",
    "Dirilis QC",
  ].includes(statusRaw)
    ? (statusRaw as BatchStatus)
    : "Dalam Proses";

  // QC
  const qcRows = Array.isArray(item.pemeriksaan_qc)
    ? item.pemeriksaan_qc
    : [];

  const hasReviewedQc = qcRows.some((entry) => {
    const review = nestedRecord(entry);

    return (
      readString(review, "jenis_pemeriksaan")
        ?.toLowerCase()
        .includes("review") === true &&
      readString(review, "status") === "Ditinjau"
    );
  });

  const qcReleaseState: QcReleaseState =
    status === "Dirilis QC"
      ? "Dirilis QC"
      : status === "Ditahan"
        ? "Ditahan"
        : "Menunggu QC";

  const nextAction: BatchNextActionType =
    status === "Dalam Proses"
      ? "CATAT_HASIL"
      : status === "Menunggu QC"
        ? hasReviewedQc
          ? "RILIS_BATCH"
          : "TINJAU_UJI"
        : "NONE";

  // Gudang
  const hasStorage = relationExists(storageRaw);

  const storageState: StorageState = hasStorage
    ? "Tersimpan di AS/RS"
    : status === "Dirilis QC"
      ? "Siap disimpan"
      : "Belum di gudang";

  // HPP dan otorisasi akuntansi
  const otorisasiRaw = hpp.otorisasi_akuntansi;
  const otorisasi = firstRelation(otorisasiRaw);

  const hppStatusRaw = readString(
    otorisasi,
    "status_persetujuan",
  );

  const hasRecordedCosts = relationExists(costsRaw);
  const actualQuantity = readNumberOrDefault(
    item,
    ["actual_quantity", "actual_qty"],
    0,
  );

  const inventorySyncStateRaw =
    readString(item, "inventory_sync_state", "status_sinkronisasi") ??
    readString(storage, "inventory_sync_state", "status_sinkronisasi");
  const inventorySyncState: InventorySyncState = [
    "Tersinkron ke Stok",
    "Menunggu konfirmasi",
    "Ditangguhkan",
  ].includes(inventorySyncStateRaw ?? "")
    ? (inventorySyncStateRaw as InventorySyncState)
    : "Menunggu konfirmasi";

  const hppAuditStatus: HppAuditStatus =
    hppStatusRaw === "Terverifikasi Audit"
      ? "Terverifikasi Audit"
      : actualQuantity > 0 && (hasRecordedCosts || relationExists(hppRaw))
        ? "Perlu tinjauan HPP"
        : "Menunggu penyelesaian batch";

  const hppControllerNote =
    readString(otorisasi, "catatan_controller") ??
    "";

  // Timeline
  const timelineRaw = item.timeline ?? item.batch_timeline;

  const timeline: BatchTimelineStep[] = Array.isArray(timelineRaw)
    ? timelineRaw.map((entry, index) => {
        const step = nestedRecord(entry);

        const rawKey =
          readString(step, "key", "stage") ??
          ["inspeksi", "uht", "qc"][index] ??
          "qc";

        const key: BatchTimelineStep["key"] =
          rawKey === "inspeksi" || rawKey === "uht"
            ? rawKey
            : "qc";

        const rawState =
          readString(step, "state", "status") ?? "upcoming";

        const state: BatchTimelineStep["state"] = [
          "completed",
          "current",
          "held",
          "upcoming",
        ].includes(rawState)
          ? (rawState as BatchTimelineStep["state"])
          : "upcoming";

        const title: BatchTimelineStep["title"] =
          key === "inspeksi"
            ? "Inspeksi & Persiapan Bahan"
            : key === "uht"
              ? "UHT & Pengemasan"
              : "Uji Batch & Rilis QC";

        return {
          key,
          title,
          state,
          timestampLabel:
            readString(
              step,
              "timestamp_label",
              "timestamp",
              "created_at",
            ) ?? "-",
          actorLabel:
            readString(
              step,
              "actor_label",
              "actor",
              "nama_petugas",
            ) ?? "-",
          resultSummary:
            readString(
              step,
              "result_summary",
              "note",
              "catatan",
            ) ?? "-",
        };
      })
    : [];

  return {
    id,
    batchNumber,
    orderNumber,

    productId: product.id,
    productName: product.name,

    productionLine:
      readString(
        linkedOrder,
        "production_line",
        "lini_produksi",
      ) ??
      readString(item, "production_line", "lini_produksi") ??
      "-",

    dateLabel:
      formatApiDate(
        readString(item, "tanggal_produksi", "tanggal_batch"),
      ) ??
      "-",

    shiftLabel:
      readString(item, "shift", "shift_label") ??
      readString(linkedOrder, "shift", "shift_label") ??
      "-",

    plannedQty:
      readNumber(linkedOrder, "target_quantity", "planned_qty") ??
      readNumber(item, "planned_quantity", "planned_qty") ??
      0,

    actualQty: actualQuantity,

    rejectQty:
      readNumber(item, "reject_qty", "reject_quantity") ??
      0,

    unit: "karton",
    status,
    nextAction,

    uhtTempCelsius:
      readString(item, "uht_temp_celsius", "suhu_uht") ?? "-",
    phLevel: readString(item, "ph_level", "hasil_ph") ?? "-",
    microbiologyResult:
      readString(item, "microbiology_result", "hasil_mikrobiologi") ?? "-",
    sealIntegrityResult:
      readString(item, "seal_integrity_result", "hasil_integritas_seal") ??
      "-",

    holdReason: readString(item, "hold_reason", "alasan_hold"),
    holdZone: readString(item, "hold_zone", "zona_hold"),

    timeline,
    qcReleaseState,
    storageState,

    inventorySyncState,

    asrsZone: readString(storage, "zona_asrs", "zona") ?? "-",

    asrsLocation:
      readString(storage, "lokasi_rak") ??
      "-",

    storedQty: readNumber(storage, "jumlah_tersimpan", "stored_qty") ?? 0,

    fgReceiptRef:
      readString(storage, "fg_receipt_ref", "nomor_penerimaan") ??
      readString(item, "fg_receipt_ref", "nomor_penerimaan"),

    materialCost: readNumberOrDefault(
      costs,
      ["biaya_bahan_baku"],
      0,
    ),

    laborCost: readNumberOrDefault(
      costs,
      ["biaya_tkl"],
      0,
    ),

    overheadCost: readNumberOrDefault(
      costs,
      ["biaya_bop"],
      0,
    ),

    standardHppPerUnit: readNumber(hpp, "hpp_per_unit") ?? 0,

    hppAuditStatus,

    hppJournalRef:
      readString(hpp, "journal_ref", "hpp_journal_ref") ??
      readString(item, "hpp_journal_ref", "journal_ref") ??
      "-",

    hppControllerNote,
  };
}



export function mapMrpRequirementFromApi(
  raw: unknown,
  index = 0,
): MrpRequirementItem {
  const item = nestedRecord(raw);

  const id = readString(item, "id_bahan", "id") ?? "";
  const code = readString(item, "code") ?? "";
  const name = readString(item, "nama_bahan", "name") ?? "";

  const requiredTotal =
    readNumber(item, "total_kebutuhan") ?? 0;

  const availableStock =
    readNumber(item, "stok_tersedia") ?? 0;

  const shortageQty =
    readNumber(item, "kekurangan") ??
    Math.max(0, requiredTotal - availableStock);

  const unitRaw = readString(item, "satuan", "unit");
  const unit: MrpRequirementItem["unit"] =
    unitRaw === "L" || unitRaw === "pcs" ? unitRaw : "kg";

  const status: MrpRequirementItem["status"] =
    shortageQty > 0 ? "Kekurangan stok" : "Tersedia lengkap";

  return {
    id: id || `mrp-item-${index}`,
    materialId: id,
    code,
    name,
    warehouseName: "-",
    unit,
    requiredTotal,
    availableStock,
    shortageQty,
    affectedOrderNumbers: Array.isArray(item.order_terkait)
      ? item.order_terkait.filter(
          (value): value is string => typeof value === "string",
        )
      : [],
    fpbbReference: undefined,
    status,
  };
}