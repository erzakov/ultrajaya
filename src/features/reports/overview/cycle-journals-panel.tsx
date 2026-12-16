"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { CycleKey } from "@/shared/cycles";
import { formatIndoDate } from "@/features/cycles/pendapatan/pendapatan-api";
import { formatRupiahFull } from "@/features/cycles/pendapatan/data";
import styles from "@/features/cycles/penggajian/penggajian.module.css";
import type { ReportDocument } from "./report-document-panel";

type JournalRow = {
  id: string;
  reference: string;
  date: string;
  type: string;
  description: string;
  amount: string;
  status: string;
};

type JournalResponse = {
  success?: boolean;
  message?: string;
  error?: string;
  data?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown, fallback = "—") {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function number(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return 0;
}

async function readCycleJournal(
  cycle: CycleKey,
  document: ReportDocument,
): Promise<JournalRow[]> {
  const endpoint =
    cycle === "pendapatan"
      ? "/api/backend/siklus-pendapatan/akuntansi/jurnal"
      : cycle === "pengeluaran"
        ? "/api/backend/siklus-pengeluaran/akuntansi/jurnal?limit=100"
        : "/api/backend/penggajian/jurnal/ringkasan";
  const response = await fetch(endpoint, { cache: "no-store" });
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      response.status === 404
        ? `Endpoint jurnal Siklus ${cycle} tidak tersedia di backend.`
        : `Backend mengembalikan respons non-JSON untuk jurnal Siklus ${cycle} (HTTP ${response.status}).`,
    );
  }

  const payload = (await response.json()) as JournalResponse;
  if (!response.ok || payload.success === false) {
    throw new Error(
      payload.message ||
        payload.error ||
        `Gagal memuat jurnal Siklus ${cycle} (HTTP ${response.status}).`,
    );
  }

  const rawRows = Array.isArray(payload.data)
    ? payload.data
    : isRecord(payload.data) && Array.isArray(payload.data.items)
      ? payload.data.items
      : [];
  const records = rawRows.filter(isRecord);

  if (cycle === "pendapatan") {
    const isCashReceiptDocument = document.key === "cash-receipt-journal";
    return records
      .filter((row) => {
        const source = text(row.jenis_sumber, "").toLowerCase();
        const isCashReceipt = /(cash|receipt|penerimaan|kas)/.test(source);
        const isSales = /(invoice|sales|penjualan|piutang)/.test(source);
        if (isCashReceiptDocument) return isCashReceipt || !isSales;
        return isSales || !isCashReceipt;
      })
      .map((row, index) => ({
        id: `revenue-${String(row.jurnal_id ?? row.no_jurnal ?? index)}`,
        reference: text(
          row.no_jurnal,
          `#${String(row.jurnal_id ?? "—")}`,
        ),
        date: formatIndoDate(text(row.tanggal_jurnal, "")),
        type: text(row.jenis_sumber, "Pendapatan"),
        description: text(row.deskripsi),
        amount:
          row.total_debit === undefined
            ? "—"
            : formatRupiahFull(number(row.total_debit)),
        status: text(row.status),
      }));
  }

  if (cycle === "pengeluaran") {
    const matchingRows = records.filter((row) => {
      const source = text(row.jenis_sumber, "").toLowerCase();
      if (!source) return true;
      return document.key === "purchase-journal"
        ? !source.includes("kas")
        : source.includes("kas") || source.includes("bayar");
    });
    return matchingRows.map((row, index) => ({
      id: `expense-${String(row.jurnal_id ?? row.no_jurnal ?? index)}`,
      reference: text(
        row.no_jurnal,
        `#${String(row.jurnal_id ?? "—")}`,
      ),
      date: formatIndoDate(text(row.tanggal_jurnal, "")),
      type: text(row.jenis_sumber),
      description: text(row.deskripsi),
      amount:
        row.total_debit === undefined
          ? "—"
          : formatRupiahFull(number(row.total_debit)),
      status: text(row.status),
    }));
  }

  const grouped = new Map<string, {
    date: string;
    period: string;
    description: string;
    debit: number;
    credit: number;
    status: string;
  }>();
  for (const row of records) {
    const id = String(row.id_jurnal ?? "");
    if (!id) continue;
    const entry = grouped.get(id) ?? {
      date: text(row.tgl_jurnal ?? row.tanggal_jurnal, ""),
      period: text(row.periode, ""),
      description: text(row.periode)
        ? `Ringkasan jurnal periode ${text(row.periode)}`
        : "Ringkasan jurnal penggajian",
      debit: 0,
      credit: 0,
      status: text(row.status_posting ?? row.status),
    };
    entry.debit += number(row.debit ?? row.total_debit);
    entry.credit += number(row.kredit ?? row.total_kredit);
    grouped.set(id, entry);
  }

  return [...grouped.entries()].map(([id, entry]) => ({
    id: `payroll-${id}`,
    reference: entry.period ? `JRN-GAJI-${entry.period}` : `JRN-${id}`,
    date: formatIndoDate(entry.date),
    type: "Penggajian",
    description: entry.description,
    amount: formatRupiahFull(entry.debit || entry.credit),
    status: entry.status,
  }));
}

export function CycleJournalsPanel({
  cycle,
  document,
  search,
  onClearSearch,
}: {
  cycle: CycleKey;
  document: ReportDocument;
  search: string;
  onClearSearch: () => void;
}) {
  const [rows, setRows] = useState<JournalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const searchTerm = search.trim().toLocaleLowerCase("id-ID");
  const visibleRows = searchTerm
    ? rows.filter((row) =>
        `${row.reference} ${row.type} ${row.description}`
          .toLocaleLowerCase("id-ID")
          .includes(searchTerm),
      )
    : rows;

  const reload = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      const result = await readCycleJournal(cycle, document);
      setRows(result);
    } catch (loadError) {
      setRows([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : `Gagal memuat jurnal Siklus ${cycle}.`,
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [cycle, document]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reload asynchronously fetches journal data
    void reload();
  }, [reload]);

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <div className={styles.cardHeaderStack}>
          <h2 className={styles.cardTitle}>{document.title}</h2>
          <p className={styles.cardSubtitle}>
            Daftar jurnal yang tersedia untuk Siklus {cycle}.
          </p>
        </div>
        <button
          type="button"
          className={styles.secondaryButton}
          onClick={() => void reload()}
          disabled={refreshing}
        >
          <RefreshCw size={15} aria-hidden />
          {refreshing ? "Memuat..." : "Muat Ulang"}
        </button>
      </div>

      {error && <p role="alert" className={styles.journalError}>{error}</p>}
      {search && !error && (
        <div className={styles.journalEditorActions}>
          <span className={styles.cellNote}>
            Filter referensi: {search}
          </span>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={onClearSearch}
          >
            Hapus Filter
          </button>
        </div>
      )}

      <div className={styles.tableWrap}>
        <table>
          <thead>
            <tr>
              <th>No. Jurnal / Referensi</th>
              <th>Tanggal</th>
              <th>Jenis</th>
              <th>Deskripsi</th>
              <th>Nominal</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {!loading && !error && visibleRows.length === 0 ? (
              <tr>
                <td colSpan={6} className={styles.journalEmpty}>
                  {search
                    ? "Tidak ada jurnal yang cocok dengan referensi tersebut."
                    : "Belum ada jurnal untuk ditampilkan."}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr key={row.id}>
                  <td>{row.reference}</td>
                  <td>{row.date || "—"}</td>
                  <td>{row.type}</td>
                  <td>{row.description}</td>
                  <td className={styles.tabular}>{row.amount}</td>
                  <td>{row.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {loading && <p className={styles.journalEmpty}>Memuat jurnal...</p>}
      </div>
    </section>
  );
}
