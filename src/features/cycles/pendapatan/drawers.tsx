"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { User } from "@/shared/contracts/auth";
import { can } from "@/lib/auth/permissions";
import {
  formatRupiahCompact,
  formatRupiahFull,
  type CustomerRecord,
  type InvoiceRecord,
  type OrderStatus,
  type PendapatanTab,
  type QueueTask,
  type SalesOrderItem,
} from "./data";
import styles from "./pendapatan.module.css";

function DrawerShell({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          className="drawer"
          style={{ overscrollBehavior: "contain" }}
        >
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
          <Dialog.Close
            className="icon-button drawer-close"
            aria-label="Tutup panel"
          >
            <X size={20} />
          </Dialog.Close>
          <div className="drawer-body">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  const cls =
    status === "Menunggu verifikasi"
      ? styles.pillInfo
      : status === "Perlu cek stok"
        ? styles.pillWarning
        : status === "Siap dikirim"
          ? styles.pillSuccess
          : styles.pillNeutral;
  return <span className={`${styles.pill} ${cls}`}>{status}</span>;
}

export function InvoiceStatusPill({
  status,
}: {
  status: InvoiceRecord["status"];
}) {
  const cls =
    status === "Perlu pencocokan"
      ? styles.pillWarning
      : status === "Menunggu pembayaran"
        ? styles.pillInfo
        : status === "Lewat jatuh tempo"
          ? styles.pillDanger
          : styles.pillSuccess;
  return <span className={`${styles.pill} ${cls}`}>{status}</span>;
}

export function TaskStatusPill({ status }: { status: QueueTask["status"] }) {
  const cls =
    status === "Sedang berjalan"
      ? styles.pillInfo
      : status === "Perlu ditinjau"
        ? styles.pillWarning
        : styles.pillNeutral;
  return <span className={`${styles.pill} ${cls}`}>{status}</span>;
}

export function CreateOrderDrawer({
  open,
  onOpenChange,
  user,
  customers,
  onCreateOrder,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
  customers: CustomerRecord[];
  onCreateOrder: (input: {
    customerId: string;
    productId: number;
    quantity: number;
    unitPrice: number;
    warehouse: string;
  }) => Promise<void>;
}) {
  const canCreate = can(user, "sales_orders:write");
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [productId, setProductId] = useState(1);
  const [quantityInput, setQuantityInput] = useState("10");
  const [unitPriceInput, setUnitPriceInput] = useState("150000");
  const [warehouse, setWarehouse] = useState("Gudang Jadi Cimahi");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCustomerId =
    customerId && customers.some((c) => c.id === customerId)
      ? customerId
      : (customers[0]?.id ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canCreate || submitting) return;
    const quantity = Number(quantityInput.replaceAll(/[^0-9]/g, ""));
    const unitPrice = Number(unitPriceInput.replaceAll(/[^0-9]/g, ""));
    if (!selectedCustomerId) {
      setError("Pilih pelanggan terlebih dahulu.");
      return;
    }
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      setError("Masukkan kuantitas pesanan yang valid.");
      return;
    }
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      setError("Masukkan harga satuan yang valid.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onCreateOrder({
        customerId: selectedCustomerId,
        productId,
        quantity,
        unitPrice,
        warehouse,
      });
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membuat Sales Order.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DrawerShell
      open={open}
      onOpenChange={onOpenChange}
      title="Buat Sales Order"
      description="Formulir entri pesanan penjualan baru pada siklus Pendapatan."
    >
      <div className={styles.drawerStack}>
        {!canCreate && (
          <div className={styles.drawerNotice} role="status">
            Peran Anda saat ini bersifat hanya-baca untuk transaksi bisnis.
            Pembuatan Sales Order hanya diotorisasi untuk peran{" "}
            <strong>Sales Admin</strong>.
          </div>
        )}
        <form onSubmit={handleSubmit} className={styles.drawerForm}>
          <label>
            Pelanggan
            <select
              value={selectedCustomerId}
              onChange={(e) => setCustomerId(e.target.value)}
              disabled={!canCreate || submitting}
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </label>
          <label>
            Produk
            <select
              value={productId}
              onChange={(e) => setProductId(Number(e.target.value))}
              disabled={!canCreate || submitting}
            >
              <option value={1}>Ultra Milk Full Cream 1L (PRD-0001)</option>
              <option value={2}>Ultra Milk Cokelat 1L (PRD-0002)</option>
              <option value={3}>Teh Kotak Jasmine 300ml (PRD-0003)</option>
            </select>
          </label>
          <label>
            Kuantitas (karton/unit)
            <input
              type="number"
              min={1}
              value={quantityInput}
              onChange={(e) => setQuantityInput(e.target.value)}
              disabled={!canCreate || submitting}
              required
            />
          </label>
          <label>
            Harga Satuan (Rp)
            <input
              type="number"
              min={1000}
              step={1000}
              value={unitPriceInput}
              onChange={(e) => setUnitPriceInput(e.target.value)}
              disabled={!canCreate || submitting}
              required
            />
          </label>
          <label>
            Gudang Asal
            <select
              value={warehouse}
              onChange={(e) => setWarehouse(e.target.value)}
              disabled={!canCreate || submitting}
            >
              <option value="Gudang Jadi Cimahi">Gudang Jadi Cimahi</option>
              <option value="Gudang Distribusi Bandung">
                Gudang Distribusi Bandung
              </option>
              <option value="Gudang Distribusi Semarang">
                Gudang Distribusi Semarang
              </option>
            </select>
          </label>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className={styles.drawerActions}>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Tutup
            </button>
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={!canCreate || submitting}
            >
              {submitting ? "Menyimpan..." : "Simpan Sales Order"}
            </button>
          </div>
        </form>
      </div>
    </DrawerShell>
  );
}

export function CustomersDrawer({
  open,
  onOpenChange,
  customers,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customers: CustomerRecord[];
}) {
  return (
    <DrawerShell
      open={open}
      onOpenChange={onOpenChange}
      title="Kelola Pelanggan"
      description="Daftar pelanggan aktif, limit kredit, eksposur berjalan, dan termin pembayaran."
    >
      <div className={styles.drawerStack}>
        {customers.map((customer) => (
          <div className={styles.customerCard} key={customer.id}>
            <div className={styles.customerCardTop}>
              <div>
                <strong style={{ color: "#081e50" }}>{customer.name}</strong>
                <div style={{ fontSize: 12, color: "#52658a" }}>
                  {customer.code} · {customer.city} · Termin{" "}
                  {customer.paymentTermsDays} hari
                </div>
              </div>
              <span
                className={`${styles.pill} ${
                  customer.status === "Aktif"
                    ? styles.pillSuccess
                    : styles.pillInfo
                }`}
              >
                {customer.status}
              </span>
            </div>
            <div className={styles.metaGrid}>
              <div className={styles.metaItem}>
                <span>Limit Kredit</span>
                <strong>{formatRupiahFull(customer.creditLimit)}</strong>
              </div>
              <div className={styles.metaItem}>
                <span>Eksposur Aktif</span>
                <strong>{formatRupiahFull(customer.activeExposure)}</strong>
              </div>
            </div>
          </div>
        ))}
      </div>
    </DrawerShell>
  );
}

export function OrderDetailDrawer({
  order,
  onOpenChange,
  user,
  onAdvanceOrder,
}: {
  order: SalesOrderItem | null;
  onOpenChange: (open: boolean) => void;
  user: User;
  onAdvanceOrder: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!order) return null;

  const canApproveCredit =
    can(user, "sales_orders:approve") && order?.createdByUserId !== user.id;
  const canCheckStock = can(user, "stock:verify");
  const canIssueDo = can(user, "dispatches:write");

  const nextAction: {
    label: string;
    nextStatus: OrderStatus;
    allowed: boolean;
    requiredRole: string;
  } | null =
    order.status === "Menunggu verifikasi"
      ? {
          label: "Setujui Kredit",
          nextStatus: "Perlu cek stok",
          allowed: canApproveCredit,
          requiredRole: "Credit Manager / Finance Manager",
        }
      : order.status === "Perlu cek stok"
        ? {
            label: "Konfirmasi Ketersediaan Stok",
            nextStatus: "Siap dikirim",
            allowed: canCheckStock,
            requiredRole: "Gudang / Logistik",
          }
        : order.status === "Siap dikirim"
          ? {
              label: "Terbitkan Delivery Order (DO)",
              nextStatus: "Dikirim",
              allowed: canIssueDo,
              requiredRole: "Gudang / Logistik",
            }
          : null;

  return (
    <DrawerShell
      open={!!order}
      onOpenChange={onOpenChange}
      title={`${order.number} — ${order.customerName}`}
      description={`Rincian Sales Order tanggal ${order.dateLabel}`}
    >
      <div className={styles.drawerStack}>
        <div className={styles.drawerSection}>
          <div className={styles.customerCardTop}>
            <h3>Ringkasan Pesanan</h3>
            <OrderStatusPill status={order.status} />
          </div>
          <div className={styles.metaGrid}>
            <div className={styles.metaItem}>
              <span>Nomor SO</span>
              <strong>{order.number}</strong>
            </div>
            <div className={styles.metaItem}>
              <span>Nilai Pesanan</span>
              <strong>{formatRupiahFull(order.amount)}</strong>
            </div>
            <div className={styles.metaItem}>
              <span>Tanggal</span>
              <strong>{order.dateLabel}</strong>
            </div>
            <div className={styles.metaItem}>
              <span>Gudang</span>
              <strong>{order.warehouse}</strong>
            </div>
          </div>
        </div>

        <div className={styles.drawerSection}>
          <h3>Detail Produk</h3>
          <p style={{ margin: 0, fontSize: 14, color: "#081e50" }}>
            {order.itemsSummary}
          </p>
        </div>

        <div className={styles.drawerSection}>
          <h3>Status Kredit &amp; Stok</h3>
          <p style={{ margin: 0, fontSize: 13, color: "#36476a" }}>
            <strong>Kredit:</strong> {order.creditNote}
          </p>
          <p style={{ margin: 0, fontSize: 13, color: "#36476a" }}>
            <strong>Stok:</strong> {order.stockNote}
          </p>
        </div>

        {nextAction && !nextAction.allowed && (
          <div className={styles.drawerNotice} role="status">
            Tindakan <strong>{nextAction.label}</strong> diotorisasi untuk peran{" "}
            <strong>{nextAction.requiredRole}</strong>. Akun Anda saat ini hanya
            dapat meninjau rincian dokumen.
          </div>
        )}

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}

        <div className={styles.drawerActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => {
              setError(null);
              onOpenChange(false);
            }}
            disabled={submitting}
          >
            Tutup
          </button>
          {nextAction && (
            <button
              type="button"
              className={styles.primaryButton}
              disabled={!nextAction.allowed || submitting}
              onClick={async () => {
                setError(null);
                setSubmitting(true);
                try {
                  await onAdvanceOrder(order.id, nextAction.nextStatus);
                  onOpenChange(false);
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Gagal memproses Sales Order.",
                  );
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              {submitting ? "Memproses..." : nextAction.label}
            </button>
          )}
        </div>
      </div>
    </DrawerShell>
  );
}

export function InvoiceDetailDrawer({
  invoice,
  onOpenChange,
  user,
  onRecordPayment,
  onVerifyMatching,
}: {
  invoice: InvoiceRecord | null;
  onOpenChange: (open: boolean) => void;
  user: User;
  onRecordPayment: (invoiceId: string, paidAmount: number) => Promise<void>;
  onVerifyMatching: (invoiceId: string) => Promise<void>;
}) {
  const [paymentInput, setPaymentInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!invoice) return null;

  const canRecordPayment = can(user, "receipts_incoming:write");
  const canMatch = can(user, "customer_invoices:write");

  async function handlePaymentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!invoice || !canRecordPayment || submitting) return;
    const raw = paymentInput.trim()
      ? Number(paymentInput.replaceAll(/[^0-9]/g, ""))
      : invoice.remainingAmount;
    if (!Number.isFinite(raw) || raw <= 0 || raw > invoice.remainingAmount) {
      setError(
        `Masukkan nominal antara Rp1 hingga ${formatRupiahFull(invoice.remainingAmount)}.`,
      );
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onRecordPayment(invoice.id, raw);
      setPaymentInput("");
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mencatat pembayaran.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DrawerShell
      open={!!invoice}
      onOpenChange={onOpenChange}
      title={`${invoice.number} — ${invoice.customerName}`}
      description={`Rincian tagihan dan pencocokan dokumen penjualan`}
    >
      <div className={styles.drawerStack}>
        <div className={styles.drawerSection}>
          <div className={styles.customerCardTop}>
            <h3>Informasi Invoice</h3>
            <InvoiceStatusPill status={invoice.status} />
          </div>
          <div className={styles.metaGrid}>
            <div className={styles.metaItem}>
              <span>Referensi SO / DO</span>
              <strong>
                {invoice.soNumber} · {invoice.doNumber}
              </strong>
            </div>
            <div className={styles.metaItem}>
              <span>Jatuh Tempo</span>
              <strong>{invoice.dueDateLabel}</strong>
            </div>
            <div className={styles.metaItem}>
              <span>Nilai Tagihan</span>
              <strong>{formatRupiahCompact(invoice.totalAmount)}</strong>
            </div>
            <div className={styles.metaItem}>
              <span>Sisa Tagihan</span>
              <strong>{formatRupiahCompact(invoice.remainingAmount)}</strong>
            </div>
          </div>
        </div>

        <div className={styles.drawerSection}>
          <h3>Status Pencocokan &amp; Penagihan</h3>
          <p style={{ margin: 0, fontSize: 13, color: "#36476a" }}>
            {invoice.matchingNote}
          </p>
        </div>

        {invoice.status === "Perlu pencocokan" && (
          <>
            {!canMatch && (
              <div className={styles.drawerNotice} role="status">
                Pencocokan SO, DO, dan invoice diotorisasi untuk peran{" "}
                <strong>Piutang Dagang (AR)</strong>.
              </div>
            )}
            <div className={styles.drawerActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                Tutup
              </button>
              <button
                type="button"
                className={styles.primaryButton}
                disabled={!canMatch || submitting}
                onClick={async () => {
                  setError(null);
                  setSubmitting(true);
                  try {
                    await onVerifyMatching(invoice.id);
                    onOpenChange(false);
                  } catch (err) {
                    setError(
                      err instanceof Error
                        ? err.message
                        : "Gagal memverifikasi 3-way matching.",
                    );
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                {submitting ? "Memproses..." : "Selesaikan Pencocokan Dokumen"}
              </button>
            </div>
          </>
        )}

        {(invoice.status === "Menunggu pembayaran" ||
          invoice.status === "Lewat jatuh tempo") && (
          <form onSubmit={handlePaymentSubmit} className={styles.drawerForm}>
            {!canRecordPayment && (
              <div className={styles.drawerNotice} role="status">
                Pencatatan penerimaan pembayaran diotorisasi untuk peran{" "}
                <strong>Piutang Dagang (AR)</strong> dan divalidasi oleh{" "}
                <strong>Treasury</strong>.
              </div>
            )}
            <label>
              Nominal Pembayaran Diterima (Rp)
              <input
                type="number"
                min={1}
                max={invoice.remainingAmount}
                placeholder={String(invoice.remainingAmount)}
                value={paymentInput}
                onChange={(e) => setPaymentInput(e.target.value)}
                disabled={!canRecordPayment}
              />
            </label>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <div className={styles.drawerActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                Tutup
              </button>
              <button
                type="submit"
                className={styles.primaryButton}
                disabled={!canRecordPayment || submitting}
              >
                {submitting ? "Menyimpan..." : "Catat Pembayaran"}
              </button>
            </div>
          </form>
        )}

        {invoice.status === "Lunas" && (
          <div className={styles.drawerActions}>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => onOpenChange(false)}
            >
              Tutup
            </button>
          </div>
        )}
      </div>
    </DrawerShell>
  );
}

export function TaskDetailDrawer({
  task,
  onOpenChange,
  onNavigateTarget,
}: {
  task: QueueTask | null;
  onOpenChange: (open: boolean) => void;
  onNavigateTarget: (tab: PendapatanTab, reference: string) => void;
}) {
  if (!task) return null;

  return (
    <DrawerShell
      open={!!task}
      onOpenChange={onOpenChange}
      title={task.task}
      description={`Referensi ${task.reference} · Penanggung jawab: ${task.ownerRole}`}
    >
      <div className={styles.drawerStack}>
        <div className={styles.drawerSection}>
          <div className={styles.customerCardTop}>
            <h3>Detail Tugas</h3>
            <TaskStatusPill status={task.status} />
          </div>
          <p style={{ margin: 0, fontSize: 14, color: "#081e50" }}>
            {task.description}
          </p>
          <div className={styles.metaGrid}>
            <div className={styles.metaItem}>
              <span>Referensi Dokumen</span>
              <strong>{task.reference}</strong>
            </div>
            <div className={styles.metaItem}>
              <span>Peran Terkait</span>
              <strong>{task.ownerRole}</strong>
            </div>
          </div>
        </div>
        <div className={styles.drawerActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => onOpenChange(false)}
          >
            Tutup
          </button>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => {
              onNavigateTarget(task.targetTab, task.reference);
              onOpenChange(false);
            }}
          >
            Buka Tab {task.targetTab === "pesanan" ? "Pesanan" : "Piutang"}
          </button>
        </div>
      </div>
    </DrawerShell>
  );
}
