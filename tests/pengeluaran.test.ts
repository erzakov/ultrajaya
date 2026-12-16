import test from "node:test";
import assert from "node:assert/strict";
import {
  mapProductionBatchFromApi,
  mapProductionOrderFromApi,
} from "../src/features/cycles/produksi/data";

test("API production records use only values from their own response", () => {
  const order = mapProductionOrderFromApi({
    id_order: "PRD-API-001",
    status_order: "Dirilis ke produksi",
    target_quantity: 80,
    product_id: "PRD-COK250",
    product_name: "Ultra Milk Cokelat 250ml",
  });

  assert.ok(order);
  assert.equal(order.number, "PRD-API-001");
  assert.equal(order.plannedQty, 80);
  assert.equal(order.materials.length, 0);

  const batch = mapProductionBatchFromApi({
    id_batch: "batch-api-001",
    batch_number: "BATCH-API-001",
    product_id: "PRD-COK250",
    product_name: "Ultra Milk Cokelat 250ml",
    status_batch: "Dalam Proses",
  });

  assert.ok(batch);
  assert.equal(batch.batchNumber, "BATCH-API-001");
  assert.equal(batch.actualQty, 0);
  assert.equal(batch.timeline.length, 0);
  assert.equal(batch.hppJournalRef, "-");
});
