"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { User } from "@/shared/contracts/auth";
import { canReadCycleJournals, canReadCycleReports } from "../access";
import { CYCLES, type CycleKey } from "@/shared/cycles";
import { CycleJournalsPanel } from "./cycle-journals-panel";
import { ProductionJournalPanel } from "@/features/cycles/produksi/production-journal-panel";
import {
  ReportDocumentPanel,
  type ReportDocument,
} from "./report-document-panel";
import styles from "@/components/foundation.module.css";
import reportSwitchStyles from "@/features/cycles/penggajian/penggajian.module.css";
import productionStyles from "@/features/cycles/produksi/produksi.module.css";

type ViewMode = "laporan" | "jurnal";

function canReadView(user: User, cycle: CycleKey, mode: ViewMode) {
  return mode === "laporan"
    ? canReadCycleReports(user, cycle)
    : canReadCycleJournals(user, cycle);
}

function preferredView(
  user: User,
  cycle: CycleKey,
  preferred: ViewMode,
): ViewMode {
  if (canReadView(user, cycle, preferred)) return preferred;
  return preferred === "laporan" ? "jurnal" : "laporan";
}

const DOCUMENTS: Record<
  CycleKey,
  Record<ViewMode, ReportDocument[]>
> = {
  pendapatan: {
    laporan: [
      {
        key: "piutang",
        title: "Piutang",
        description:
          "Tinjau saldo piutang, umur tagihan, serta tindak lanjut invoice pelanggan.",
      },
      {
        key: "kas",
        title: "Kas",
        description:
          "Lihat aktivitas penerimaan kas dan rekonsiliasi pembayaran pada siklus pendapatan.",
      },
    ],
    jurnal: [
      {
        key: "sales-journal",
        title: "Sales Journal",
        description:
          "Jurnal transaksi penjualan, piutang pelanggan, dan pajak keluaran.",
        href: "/cycles/pendapatan?tab=piutang",
        journalSources: ["PENJUALAN_KREDIT", "CUSTOMER_INVOICE"],
      },
      {
        key: "cash-receipt-journal",
        title: "Cash Receipt Journal (Penerimaan Kas)",
        description:
          "Jurnal penerimaan kas dari penjualan tunai dan pelunasan piutang pelanggan.",
        href: "/cycles/pendapatan",
        journalSources: ["PENJUALAN_TUNAI", "PENERIMAAN_KAS", "CASH_RECEIPT"],
      },
    ],
  },
  pengeluaran: {
    laporan: [
      {
        key: "utang",
        title: "Utang",
        description:
          "Tinjau saldo utang pemasok, faktur, dan status pembayarannya.",
      },
      {
        key: "kas",
        title: "Kas",
        description:
          "Lihat pembayaran pemasok dan pengeluaran kas pada siklus pengeluaran.",
      },
    ],
    jurnal: [
      {
        key: "purchase-journal",
        title: "Jurnal Pembelian",
        description:
          "Jurnal pembelian bahan/barang dan pencatatan kewajiban kepada pemasok.",
      },
      {
        key: "cash-disbursement-journal",
        title: "Jurnal Pengeluaran Kas",
        description:
          "Jurnal pembayaran utang pemasok dan transaksi pengeluaran kas.",
      },
    ],
  },
  produksi: {
    laporan: [
      {
        key: "production-cost",
        title: "Laporan Biaya Produksi",
        description:
          "Ringkasan biaya bahan baku, upah langsung, overhead, dan HPP per batch.",
        productionDocumentKey: "production-cost",
      },
    ],
    jurnal: [
      {
        key: "raw-material-usage",
        title: "Jurnal Pemakaian Bahan Baku",
        description:
          "Pemakaian bahan baku yang dibebankan ke Barang Dalam Proses.",
        journalSources: ["PRODUKSI_PEMAKAIAN_BAHAN"],
        productionDocumentKey: "raw-material-usage",
      },
      {
        key: "direct-labor-overhead",
        title: "Jurnal Upah Langsung & Overhead",
        description:
          "Akumulasi biaya tenaga kerja langsung dan overhead produksi.",
        journalSources: ["PRODUKSI_TKL", "PRODUKSI_BOP"],
        productionDocumentKey: "direct-labor-overhead",
      },
      {
        key: "finished-goods",
        title: "Jurnal Produk Selesai",
        description:
          "Pemindahan biaya batch selesai dari Barang Dalam Proses ke persediaan barang jadi.",
        journalSources: ["PRODUKSI_PENYELESAIAN"],
        productionDocumentKey: "finished-goods",
      },
    ],
  },
  penggajian: {
    laporan: [
      {
        key: "payroll-summary",
        title: "Rekap Penggajian",
        description:
          "Ringkasan periode penggajian dan komponen biaya karyawan.",
      },
    ],
    jurnal: [
      {
        key: "payroll-accrual",
        title: "Jurnal Gaji (termasuk BPJS perusahaan)",
        description:
          "Akrual beban gaji dan kontribusi BPJS yang ditanggung perusahaan.",
      },
      {
        key: "payroll-payment",
        title: "Jurnal Pembayaran Gaji",
        description:
          "Pencatatan pembayaran gaji kepada karyawan.",
      },
      {
        key: "tax-bpjs-remittance",
        title: "Jurnal Setoran Pajak & BPJS",
        description:
          "Pencatatan setoran PPh 21 dan kewajiban BPJS.",
      },
    ],
  },
};

export function ReportsPage({ user }: { user: User }) {
  const searchParams = useSearchParams();
  const allowedCycles = CYCLES.filter((cycle) =>
    canReadCycleReports(user, cycle.key) ||
    canReadCycleJournals(user, cycle.key),
  );
  const requestedCycle = searchParams.get("cycle");
  const initialCycle =
    allowedCycles.find((cycle) => cycle.key === requestedCycle)?.key ??
    allowedCycles[0]?.key ??
    "pendapatan";
  const requestedViewMode: ViewMode =
    searchParams.get("view") === "jurnal" ? "jurnal" : "laporan";
  const initialViewMode = preferredView(
    user,
    initialCycle,
    requestedViewMode,
  );
  const [activeCycle, setActiveCycle] = useState<CycleKey>(initialCycle);
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [journalSearch, setJournalSearch] = useState(
    searchParams.get("search") ?? "",
  );
  const [activeDocument, setActiveDocument] = useState(
    DOCUMENTS[initialCycle][initialViewMode][0].key,
  );

  const visibleCycle = allowedCycles.some(
    (cycle) => cycle.key === activeCycle,
  )
    ? activeCycle
    : allowedCycles[0]?.key;
  const cycleInfo = CYCLES.find((cycle) => cycle.key === visibleCycle);
  const documents = visibleCycle ? DOCUMENTS[visibleCycle][viewMode] : [];
  const selectedDocument =
    documents.find((document) => document.key === activeDocument) ??
    documents[0];
  const canReadSelectedJournal =
    !!visibleCycle && canReadCycleJournals(user, visibleCycle);

  function selectCycle(cycle: CycleKey) {
    const nextViewMode = preferredView(user, cycle, viewMode);
    setActiveCycle(cycle);
    setViewMode(nextViewMode);
    setJournalSearch("");
    setActiveDocument(DOCUMENTS[cycle][nextViewMode][0].key);
  }

  function selectViewMode(mode: ViewMode) {
    setViewMode(mode);
    setJournalSearch("");
    if (visibleCycle) {
      setActiveDocument(DOCUMENTS[visibleCycle][mode][0].key);
    }
  }

  return (
    <section>
      <header className={styles.banner}>
        <h1>Laporan</h1>
      </header>

      {allowedCycles.length === 0 || !visibleCycle || !cycleInfo ? (
        <section className={productionStyles.card}>
          <div className={productionStyles.cardTitleGroup}>
            <h2 className={productionStyles.cardTitle}>Laporan Siklus</h2>
            <p>
              Akun Anda belum memiliki penugasan siklus aktif untuk melihat laporan.
            </p>
          </div>
        </section>
      ) : (
        <>
          <div
            className={styles.reportTabs}
            role="tablist"
            aria-label="Pilih siklus laporan"
          >
            {allowedCycles.map((cycle) => (
              <button
                key={cycle.key}
                type="button"
                role="tab"
                aria-selected={visibleCycle === cycle.key}
                aria-controls="report-cycle-panel"
                id={`report-cycle-tab-${cycle.key}`}
                onClick={() => selectCycle(cycle.key)}
              >
                Siklus {cycle.title}
              </button>
            ))}
          </div>

          <div
            id="report-cycle-panel"
            role="tabpanel"
            aria-labelledby={`report-cycle-tab-${visibleCycle}`}
            className={styles.reportCyclePanel}
          >
            <div className={styles.reportModeSwitch}>
              <div
                className={reportSwitchStyles.subViewSwitch}
                role="group"
                aria-label="Pilih tampilan"
              >
                {canReadCycleReports(user, visibleCycle) && (
                  <button
                    type="button"
                    className={reportSwitchStyles.subViewButton}
                    aria-pressed={viewMode === "laporan"}
                    onClick={() => selectViewMode("laporan")}
                  >
                    Laporan
                  </button>
                )}
                {canReadCycleJournals(user, visibleCycle) && (
                  <button
                    type="button"
                    className={reportSwitchStyles.subViewButton}
                    aria-pressed={viewMode === "jurnal"}
                    onClick={() => selectViewMode("jurnal")}
                  >
                    Jurnal
                  </button>
                )}
              </div>
            </div>

            <div
              className={styles.reportTabs}
              role="tablist"
              aria-label={`Dokumen ${viewMode} siklus ${cycleInfo.title}`}
            >
              {documents.map((document) => (
                <button
                  key={document.key}
                  type="button"
                  role="tab"
                  aria-selected={
                    (selectedDocument?.key ?? "") === document.key
                  }
                  aria-controls="report-document-panel"
                  id={`report-document-tab-${document.key}`}
                  onClick={() => setActiveDocument(document.key)}
                >
                  {document.title}
                </button>
              ))}
            </div>

            {selectedDocument && (
              <div
                id="report-document-panel"
                role="tabpanel"
                aria-labelledby={`report-document-tab-${selectedDocument.key}`}
                className={styles.reportDocumentPanel}
              >
                {visibleCycle === "produksi" &&
                selectedDocument.productionDocumentKey &&
                (viewMode !== "jurnal" || canReadSelectedJournal) ? (
                  <ProductionJournalPanel
                    key={selectedDocument.productionDocumentKey}
                    user={user}
                    documentKey={selectedDocument.productionDocumentKey}
                  />
                ) : viewMode === "jurnal" &&
                  visibleCycle === "produksi" &&
                  !canReadSelectedJournal ? (
                  <section className={productionStyles.card}>
                    <div className={productionStyles.cardTitleGroup}>
                      <h2 className={productionStyles.cardTitle}>
                        {selectedDocument.title}
                      </h2>
                      <p>
                        Akun Anda belum memiliki izin untuk melihat jurnal
                        Siklus {cycleInfo.title}.
                      </p>
                    </div>
                  </section>
                ) : viewMode === "laporan" &&
                  canReadCycleReports(user, visibleCycle) ? (
                  <ReportDocumentPanel
                    key={`${visibleCycle}-${selectedDocument.key}`}
                    cycle={visibleCycle}
                    document={selectedDocument}
                    user={user}
                  />
                ) : canReadSelectedJournal ? (
                  <CycleJournalsPanel
                    key={`${visibleCycle}-${selectedDocument.key}`}
                    cycle={visibleCycle}
                    document={selectedDocument}
                    search={journalSearch}
                    onClearSearch={() => setJournalSearch("")}
                  />
                ) : (
                  <section className={productionStyles.card}>
                    <div className={productionStyles.cardTitleGroup}>
                      <h2 className={productionStyles.cardTitle}>
                        {selectedDocument.title}
                      </h2>
                      <p>
                        Akun Anda belum memiliki izin untuk melihat jurnal
                        Siklus {cycleInfo.title}.
                      </p>
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
