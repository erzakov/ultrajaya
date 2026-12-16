"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@/shared/contracts/auth";
import type { CycleKey } from "@/shared/cycles";
import { canReadPayrollSummary } from "../access";
import type { ProductionReportDocumentKey } from "@/features/cycles/produksi/production-journal-panel";
import {
  minorToRupiah,
  pendapatanApi,
} from "@/features/cycles/pendapatan/pendapatan-api";
import { formatRupiahFull } from "@/features/cycles/pendapatan/data";
import {
  apiRows,
  pengeluaranApi,
  recordNumber,
  recordText,
  type ApiRecord,
} from "@/features/cycles/pengeluaran/pengeluaran-api";
import { penggajianApi } from "@/features/cycles/penggajian/penggajian-api";
import styles from "@/features/cycles/produksi/produksi.module.css";

export type ReportDocument = {
  key: string;
  title: string;
  description: string;
  journalSources?: readonly string[];
  productionDocumentKey?: ProductionReportDocumentKey;
};

type ReportRow = {
  id: string;
  reference: string;
  date: string;
  description: string;
  amount: string;
  status: string;
};

type ReportData = {
  summary: Array<{ label: string; value: string }>;
  rows: ReportRow[];
};

const EMPTY_REPORT: ReportData = { summary: [], rows: [] };

function reportRecord(
  row: ApiRecord,
  idKeys: string[],
  referenceKeys: string[],
  dateKeys: string[],
  descriptionKeys: string[],
  amountKeys: string[],
  statusKeys: string[],
): ReportRow {
  const amountKey = amountKeys.find((key) => row[key] !== undefined && row[key] !== null);
  const reference =
    recordText(row, ...referenceKeys) ||
    `#${recordNumber(row, ...idKeys) || "—"}`;
  return {
    id: `${reference}-${recordText(row, ...dateKeys)}`,
    reference,
    date: recordText(row, ...dateKeys) || "—",
    description: recordText(row, ...descriptionKeys) || "—",
    amount:
      amountKey === undefined
        ? "—"
        : formatRupiahFull(recordNumber(row, amountKey)),
    status: recordText(row, ...statusKeys) || "—",
  };
}

async function loadReport(
  cycle: CycleKey,
  documentKey: string,
  user: User,
): Promise<ReportData> {
  if (cycle === "pendapatan" && documentKey === "piutang") {
    const report = await pendapatanApi.arAging();
    const buckets = report.summary ?? report.buckets ?? {};
    return {
      summary: [
        { label: "Belum jatuh tempo", value: formatRupiahFull(minorToRupiah(buckets.current)) },
        { label: "1–30 hari", value: formatRupiahFull(minorToRupiah(buckets.days1To30)) },
        { label: "31–60 hari", value: formatRupiahFull(minorToRupiah(buckets.days31To60)) },
        { label: "61–90 hari", value: formatRupiahFull(minorToRupiah(buckets.days61To90)) },
        { label: ">90 hari", value: formatRupiahFull(minorToRupiah(buckets.over90)) },
        { label: "Total piutang", value: formatRupiahFull(minorToRupiah(buckets.totalOutstanding)) },
      ],
      rows: (report.customers ?? []).map((customer) => ({
        id: String(customer.customerId),
        reference: customer.customerName,
        date: customer.maxOverdueDays
          ? `${customer.maxOverdueDays} hari`
          : "—",
        description: "Saldo piutang pelanggan",
        amount: formatRupiahFull(minorToRupiah(customer.totalOutstanding)),
        status: customer.overdueAmount ? "Menunggak" : "Berjalan",
      })),
    };
  }

  if (cycle === "pendapatan" && documentKey === "kas") {
    const { items } = await pendapatanApi.cashReceipts();
    return {
      ...EMPTY_REPORT,
      rows: items.map((receipt) => ({
        id: String(receipt.receiptId),
        reference: receipt.receiptNumber,
        date: receipt.receivedAt,
        description: receipt.customerName ?? "Penerimaan pelanggan",
        amount: formatRupiahFull(minorToRupiah(receipt.totalAmount)),
        status: receipt.paymentMethod,
      })),
    };
  }

  if (cycle === "pengeluaran") {
    const result =
      documentKey === "utang"
        ? await pengeluaranApi.payables()
        : await pengeluaranApi.payments();
    const rows = apiRows(result);
    return {
      ...EMPTY_REPORT,
      rows: rows.map((row) =>
        documentKey === "utang"
          ? reportRecord(
              row,
              ["transaksi_utang_id", "utang_id", "id"],
              ["nomor_transaksi", "nomor_utang", "nomor_faktur", "no_faktur"],
              ["tgl_transaksi", "tanggal_transaksi", "tanggal", "created_at"],
              ["nama_pemasok", "pemasok_nama", "deskripsi", "keterangan"],
              ["sisa_utang", "jumlah_utang", "total_utang", "nilai_utang"],
              ["status_transaksi", "status"],
            )
          : reportRecord(
              row,
              ["pembayaran_id", "id_pembayaran", "id"],
              ["nomor_pembayaran", "no_pembayaran", "referensi_pembayaran"],
              ["tgl_pembayaran", "tanggal_pembayaran", "tanggal", "created_at"],
              ["nama_pemasok", "pemasok_nama", "deskripsi", "keterangan"],
              ["jumlah_pembayaran", "total_pembayaran", "jumlah", "nominal"],
              ["status_pembayaran", "status"],
            ),
      ),
    };
  }

  if (cycle === "penggajian" && documentKey === "payroll-summary") {
    if (!canReadPayrollSummary(user)) {
      throw new Error("Akun Anda belum memiliki izin untuk melihat total penggajian.");
    }

    const payrollSummaries = await penggajianApi.payrollSummary();

    return {
      ...EMPTY_REPORT,
      rows: payrollSummaries.map((summary) => {
        const period = `${summary.tahun_periode}-${String(summary.bulan_periode).padStart(2, "0")}`;
        return {
          id: period,
          reference: period,
          date: `${summary.total_karyawan} data penggajian`,
          description: `Bruto ${formatRupiahFull(summary.total_gaji_kotor)} · Potongan ${formatRupiahFull(summary.total_potongan)}`,
          amount: formatRupiahFull(summary.total_gaji_bersih),
          status: "Tersedia",
        };
      }),
    };
  }

  return EMPTY_REPORT;
}

export function ReportDocumentPanel({
  cycle,
  document,
  user,
}: {
  cycle: CycleKey;
  document: ReportDocument;
  user: User;
}) {
  const [data, setData] = useState(EMPTY_REPORT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await loadReport(cycle, document.key, user);
      setData(result);
    } catch (loadError) {
      setData(EMPTY_REPORT);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Gagal memuat laporan.",
      );
    } finally {
      setLoading(false);
    }
  }, [cycle, document.key, user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reload asynchronously fetches report data
    void reload();
  }, [reload]);

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <div className={styles.cardTitleGroup}>
          <h2 className={styles.cardTitle}>{document.title}</h2>
          <p>{document.description}</p>
        </div>
        <button
          type="button"
          className={styles.secondaryButton}
          onClick={() => void reload()}
          disabled={loading}
        >
          {loading ? "Memuat..." : "Muat Ulang"}
        </button>
      </div>

      {error && <p role="alert" className={styles.drawerNotice}>{error}</p>}

      {data.summary.length > 0 && (
        <div className={styles.kpiGrid}>
          {data.summary.map((item) => (
            <article className={styles.kpiCard} key={item.label}>
              <span className={styles.kpiLabel}>{item.label}</span>
              <strong className={styles.kpiValue}>{item.value}</strong>
            </article>
          ))}
        </div>
      )}

      {loading ? (
        <p>Memuat laporan...</p>
      ) : !error ? (
        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>Referensi</th>
                <th>Tanggal / Periode</th>
                <th>Deskripsi</th>
                <th>Nominal</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className={styles.emptyRow}>
                    Belum ada data untuk laporan ini.
                  </td>
                </tr>
              ) : (
                data.rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.reference}</td>
                    <td>{row.date}</td>
                    <td>{row.description}</td>
                    <td>{row.amount}</td>
                    <td>{row.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
