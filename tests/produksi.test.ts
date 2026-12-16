import test from "node:test";
import assert from "node:assert/strict";
import {
  PRODUKSI_TABS,
  computeBatchTotalCost,
  computeBatchUnitHpp,
  mapMrpRequirementFromApi,
  mapProductionBatchFromApi,
  mapProductionOrderFromApi,
} from "../src/features/cycles/produksi/data";

test("production tabs retain their established order and labels", () => {
  assert.deepEqual(
    PRODUKSI_TABS.map((tab) => tab.key),
    ["ringkasan", "perencanaan", "batch", "gudang-hpp"],
  );
  assert.deepEqual(
    PRODUKSI_TABS.map((tab) => tab.label),
    ["Ringkasan", "Perencanaan", "Batch Produksi", "Gudang & HPP"],
  );
  assert.equal(PRODUKSI_TABS[0].bannerTitle, "Ringkasan Produksi");
});

test("production order mapper uses API fields and safe defaults only", () => {
  const order = mapProductionOrderFromApi({
    id_order: "PRD-LIVE-001",
    target_quantity: 123,
    tanggal_order: "2026-12-01",
    status_order: "Siap dirilis",
    rencana_produksi: {
      production_line: "Lini API",
      bom: {
        products: {
          product_id: "PRD-FC1L",
          product_name: "Ultra Milk Full Cream 1L",
        },
        detail_bom: [
          {
            id_detail_bom: 81,
            jumlah_kebutuhan: 2,
            satuan: "L",
            bahan: {
              bahan_id: 17,
              kode_bahan: "RM-LIVE-17",
              nama_bahan: "Bahan API",
              stok_saat_ini: 40,
            },
          },
        ],
      },
    },
  });

  assert.ok(order);
  assert.equal(order.plannedQty, 123);
  assert.equal(order.status, "Siap dirilis");
  assert.equal(order.productionLine, "Lini API");
  assert.equal(order.materials[0].materialId, "17");
  assert.equal(order.materials[0].code, "RM-LIVE-17");
  assert.equal(order.materials[0].requiredQty, 246);
  assert.equal(order.mpsCode, "-");
  assert.equal(order.warehouseName, "-");
});

test("MRP mapper reads backend values and derives shortage", () => {
  const mrp = mapMrpRequirementFromApi({
    id_bahan: "material-live-1",
    code: "RM-LIVE-1",
    nama_bahan: "Bahan Live",
    total_kebutuhan: 100,
    stok_tersedia: 65,
    satuan: "L",
  });

  assert.equal(mrp.materialId, "material-live-1");
  assert.equal(mrp.requiredTotal, 100);
  assert.equal(mrp.availableStock, 65);
  assert.equal(mrp.shortageQty, 35);
  assert.equal(mrp.unit, "L");
});

test("batch mapper does not reuse fixture values for absent API fields", () => {
  const batch = mapProductionBatchFromApi({
    id_batch: "batch-live-1",
    batch_number: "BATCH-LIVE-1",
    id_order: "PRD-LIVE-001",
    product_id: "PRD-FC1L",
    product_name: "Ultra Milk Full Cream 1L",
    status_batch: "Menunggu QC",
    actual_quantity: null,
  });

  assert.ok(batch);
  assert.equal(batch.actualQty, 0);
  assert.equal(batch.status, "Menunggu QC");
  assert.equal(batch.dateLabel, "-");
  assert.equal(batch.timeline.length, 0);
  assert.equal(batch.uhtTempCelsius, "-");
  assert.equal(computeBatchUnitHpp(batch), 0);
});

test("batch cost calculations use mapped API values", () => {
  const batch = mapProductionBatchFromApi({
    id_batch: "batch-live-2",
    batch_number: "BATCH-LIVE-2",
    product_id: "PRD-FC1L",
    product_name: "Ultra Milk Full Cream 1L",
    actual_quantity: 5,
    biaya_produksi: {
      biaya_bahan_baku: 900,
      biaya_tkl: 200,
      biaya_bop: 100,
    },
  });

  assert.ok(batch);
  assert.equal(computeBatchTotalCost(batch), 1200);
  assert.equal(computeBatchUnitHpp(batch), 240);
});
