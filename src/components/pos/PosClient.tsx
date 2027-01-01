"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  CloudOff,
  Package,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  Badge,
  Button,
  CurrencyField,
  EmptyState,
  NumberStepper,
  RadioGroup,
  SearchField,
  Select,
  TextField,
  useToast,
} from "@/components/ui";
import { formatRupiah } from "@/lib/format";
import { readSnapshot, saveSnapshot } from "@/lib/offline-store";
import { useOfflineSync } from "@/components/pwa/OfflineSyncProvider";
import { BarcodeScannerModal } from "./BarcodeScannerModal";
import { ReceiptModal, type ReceiptTransaction } from "./ReceiptModal";

export interface PosProduct {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  categoryId: string;
  categoryName: string;
  unit: string;
  sellPrice: number;
  stock: number;
  minStock: number;
  imageUrl: string | null;
}

export interface PosCategory {
  id: string;
  name: string;
}

export interface PosStoreSettings {
  storeName: string;
  address: string;
  receiptFooter: string;
  qrisImageUrl: string | null;
  bankInfo: string | null;
}

interface CartLine {
  productId: string;
  name: string;
  unit: string;
  sellPrice: number;
  stock: number;
  qty: number;
}

function makeOfflineInvoiceNo(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `OFF-${y}${m}${d}-${rand}`;
}

export function PosClient({
  initialProducts,
  categories,
  settings,
}: {
  initialProducts: PosProduct[];
  categories: PosCategory[];
  settings: PosStoreSettings;
}) {
  const { showToast } = useToast();
  const { isOnline, outbox, syncing, enqueue, syncAll, openQueueModal } =
    useOfflineSync();

  const [products, setProducts] = useState<PosProduct[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("ALL");
  const [cart, setCart] = useState<CartLine[]>([]);

  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "QRIS" | "TRANSFER">("CASH");
  const [paidAmount, setPaidAmount] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [receiptTx, setReceiptTx] = useState<ReceiptTransaction | null>(null);
  const [cartDrawerMobile, setCartDrawerMobile] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);

  // Cache initial products into IndexedDB snapshot, or restore from snapshot when offline
  useEffect(() => {
    let active = true;
    const syncCache = async () => {
      if (initialProducts.length > 0) {
        await saveSnapshot("pos_products", initialProducts);
      } else {
        const snap = await readSnapshot<PosProduct[]>("pos_products");
        if (active && snap?.data?.length) {
          setProducts(snap.data);
        }
      }
    };
    void syncCache();
    return () => {
      active = false;
    };
  }, [initialProducts]);

  const refreshProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/products?activeOnly=1");
      if (!res.ok) return;
      const json = await res.json();
      if (json.products) {
        const mapped = (
          json.products as Array<
            Omit<PosProduct, "categoryName"> & { category: { name: string } }
          >
        ).map((p) => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          barcode: p.barcode,
          categoryId: p.categoryId,
          categoryName: p.category.name,
          unit: p.unit,
          sellPrice: p.sellPrice,
          stock: p.stock,
          minStock: p.minStock,
          imageUrl: p.imageUrl,
        }));
        setProducts(mapped);
        await saveSnapshot("pos_products", mapped);
      }
    } catch {
      // keep local snapshot when offline
    }
  }, []);

  const handleSync = async () => {
    const result = await syncAll();
    if (result.synced > 0) {
      await refreshProducts();
    }
  };

  const addProduct = useCallback(
    (product: PosProduct) => {
      if (product.stock <= 0) {
        showToast(`Stok "${product.name}" sedang habis.`, "error");
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        if (existing) {
          if (existing.qty >= product.stock) {
            showToast(
              `Maksimal stok tersedia untuk "${product.name}" adalah ${product.stock} ${product.unit}.`,
              "info"
            );
            return prev;
          }
          return prev.map((i) =>
            i.productId === product.id ? { ...i, qty: i.qty + 1 } : i
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            unit: product.unit,
            sellPrice: product.sellPrice,
            stock: product.stock,
            qty: 1,
          },
        ];
      });
    },
    [showToast]
  );

  const handleBarcodeCode = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim().toLowerCase();
      if (!code) return;
      const matched = products.find(
        (p) =>
          p.barcode?.toLowerCase() === code || p.sku?.toLowerCase() === code
      );
      if (matched) {
        addProduct(matched);
        showToast(`Ditambahkan: ${matched.name}`, "success");
      } else {
        showToast(`Barcode "${rawCode}" tidak ditemukan.`, "error");
      }
    },
    [products, addProduct, showToast]
  );

  // Global USB HID barcode scanner listener
  useEffect(() => {
    let buffer = "";
    let lastTime = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (!isEditable && e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (isEditable) return;

      const now = Date.now();
      if (now - lastTime > 80) {
        buffer = "";
      }
      lastTime = now;

      if (e.key === "Enter" && buffer.length >= 4) {
        e.preventDefault();
        handleBarcodeCode(buffer);
        buffer = "";
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        buffer += e.key;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleBarcodeCode]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = categoryId === "ALL" || p.categoryId === categoryId;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.barcode?.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, search, categoryId]);

  const totalAmount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty * item.sellPrice, 0),
    [cart]
  );

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const changeAmount =
    paymentMethod === "CASH" ? Math.max(0, paidAmount - totalAmount) : 0;

  const quickAmounts = useMemo(() => {
    if (totalAmount <= 0) return [];
    const candidates = new Set<number>([
      totalAmount,
      Math.ceil(totalAmount / 10000) * 10000,
      Math.ceil(totalAmount / 20000) * 20000,
      Math.ceil(totalAmount / 50000) * 50000,
      100000,
    ]);
    return Array.from(candidates)
      .filter((n) => n >= totalAmount)
      .sort((a, b) => a - b)
      .slice(0, 4);
  }, [totalAmount]);

  const updateCartQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId
          ? { ...i, qty: Math.min(qty, i.stock) }
          : i
      )
    );
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    const effectivePaid = paymentMethod === "CASH" ? paidAmount : totalAmount;
    const effectiveChange =
      paymentMethod === "CASH" ? Math.max(0, effectivePaid - totalAmount) : 0;

    if (paymentMethod === "CASH" && effectivePaid < totalAmount) {
      showToast("Nominal uang tunai kurang dari total belanja.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const snapshotItems = cart.map((i) => ({
        productId: i.productId,
        productName: i.name,
        unit: i.unit,
        qty: i.qty,
        unitPrice: i.sellPrice,
        subtotal: i.qty * i.sellPrice,
      }));

      const payload = {
        paymentMethod,
        paidAmount: effectivePaid,
        customerName: customerName.trim() || null,
        customerPhone: customerPhone.trim() || null,
        items: snapshotItems.map((i) => ({
          productId: i.productId,
          qty: i.qty,
        })),
      };

      const applyLocalStockUpdate = async () => {
        const soldMap = new Map(cart.map((i) => [i.productId, i.qty]));
        const nextProducts = products.map((p) => {
          const sold = soldMap.get(p.id);
          return sold ? { ...p, stock: Math.max(0, p.stock - sold) } : p;
        });
        setProducts(nextProducts);
        await saveSnapshot("pos_products", nextProducts);
      };

      const resetCheckout = () => {
        setCart([]);
        setPaidAmount(0);
        setCustomerName("");
        setCustomerPhone("");
        setCartDrawerMobile(false);
      };

      // Online: send directly to VPS database immediately
      if (navigator.onLine) {
        try {
          const res = await fetch("/api/transactions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (!res.ok) {
            showToast(data.error || "Gagal menyimpan transaksi.", "error");
            return;
          }

          await applyLocalStockUpdate();
          resetCheckout();
          setReceiptTx(data.transaction as ReceiptTransaction);
          showToast(
            `Transaksi ${data.transaction.invoiceNo} berhasil tersinkron.`,
            "success"
          );
          return;
        } catch {
          // Network failure while attempting POST -> fall through to offline queue
        }
      }

      // Offline fallback: store in local IndexedDB queue for later sync
      const invoiceNo = makeOfflineInvoiceNo();
      const createdAt = new Date().toISOString();
      const saved = await enqueue({
        type: "POS_TRANSACTION",
        refNo: invoiceNo,
        label: `${snapshotItems.length} item (${snapshotItems.reduce((s, i) => s + i.qty, 0)} qty)`,
        amount: totalAmount,
        endpoint: "/api/transactions",
        method: "POST",
        payload: {
          ...payload,
          note: `Transaksi offline (${invoiceNo})`,
        },
      });

      await applyLocalStockUpdate();
      resetCheckout();
      setReceiptTx({
        id: saved.localId,
        invoiceNo,
        createdAt,
        paymentMethod,
        totalAmount,
        paidAmount: effectivePaid,
        changeAmount: effectiveChange,
        customerName: customerName.trim() || null,
        customerPhone: customerPhone.trim() || null,
        items: snapshotItems.map((it, idx) => ({
          id: `${saved.localId}-${idx}`,
          productName: it.productName,
          unit: it.unit,
          qty: it.qty,
          unitPrice: it.unitPrice,
          subtotal: it.subtotal,
        })),
      });

      showToast(
        `Koneksi terputus — transaksi ${invoiceNo} disimpan lokal. Tekan Sinkronisasi saat online.`,
        "info"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const cartPanel = (
    <div className="flex flex-col h-full bg-elevated border-l border-[var(--line)]">
      <div className="px-4 py-3.5 border-b border-[var(--line)] flex items-center justify-between">
        <div>
          <h2 className="text-[16px] font-semibold text-ink">Keranjang kasir</h2>
          <p className="text-[12px] text-muted tabular-nums">
            {totalItems} item dipilih
          </p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setCart([]);
              setPaidAmount(0);
            }}
            className="text-[13px] text-danger hover:underline cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {cart.length === 0 ? (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-muted">
            <ShoppingCart className="h-7 w-7 mb-2 stroke-[1.5]" />
            <p className="text-sm font-medium text-ink">Belum ada item</p>
            <p className="text-[12px] mt-1 max-w-[24ch]">
              Klik produk di kiri atau scan barcode untuk menambahkan.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {cart.map((item) => (
              <li key={item.productId} className="py-3 first:pt-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[14px] font-medium text-ink leading-snug">
                    {item.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.productId, 0)}
                    aria-label={`Hapus ${item.name}`}
                    className="text-muted hover:text-danger p-1 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <NumberStepper
                    size="sm"
                    value={item.qty}
                    min={0}
                    max={item.stock}
                    ariaLabel={`Jumlah ${item.name}`}
                    onChange={(next) => updateCartQty(item.productId, next)}
                  />
                  <div className="text-right tabular-nums">
                    <p className="text-[14px] font-semibold text-ink">
                      {formatRupiah(item.qty * item.sellPrice)}
                    </p>
                    <p className="text-[11px] text-muted">
                      @ {formatRupiah(item.sellPrice)}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Payment section */}
      <div className="border-t border-[var(--line)] bg-bg/65 p-4 space-y-3.5 shrink-0">
        <RadioGroup
          label="Metode pembayaran"
          value={paymentMethod}
          onChange={(val) => {
            setPaymentMethod(val);
            if (val !== "CASH") setPaidAmount(totalAmount);
          }}
          options={[
            { value: "CASH", label: "Tunai" },
            { value: "QRIS", label: "QRIS" },
            { value: "TRANSFER", label: "Transfer" },
          ]}
        />

        {paymentMethod === "CASH" && (
          <CurrencyField
            label="Uang diterima"
            value={paidAmount}
            onChange={setPaidAmount}
            quickAmounts={quickAmounts}
            placeholder="0"
          />
        )}

        {paymentMethod === "QRIS" && (
          <div className="rounded-[4px] border border-[var(--line)] bg-elevated p-2.5 text-[12px] text-muted leading-snug">
            Pastikan pembayaran QRIS sudah masuk sebelum menyimpan transaksi.
          </div>
        )}

        {paymentMethod === "TRANSFER" && settings.bankInfo && (
          <div className="rounded-[4px] border border-[var(--line)] bg-elevated p-2.5 text-[12px] text-muted leading-snug">
            {settings.bankInfo}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <TextField
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Nama (opsional)"
            aria-label="Nama pelanggan"
          />
          <TextField
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="No WA struk (ops.)"
            aria-label="Nomor WhatsApp pelanggan"
          />
        </div>

        <div className="pt-2 border-t border-[var(--line)] space-y-1 tabular-nums">
          <div className="flex justify-between items-baseline">
            <span className="text-sm text-muted">Total bayar</span>
            <span className="text-2xl font-semibold text-ink">
              {formatRupiah(totalAmount)}
            </span>
          </div>
          {paymentMethod === "CASH" && totalAmount > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-muted">Kembalian</span>
              <span
                className={
                  paidAmount >= totalAmount
                    ? "font-semibold text-accent"
                    : "font-medium text-danger"
                }
              >
                {paidAmount >= totalAmount
                  ? formatRupiah(changeAmount)
                  : `Kurang ${formatRupiah(totalAmount - paidAmount)}`}
              </span>
            </div>
          )}
        </div>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={submitting}
          disabled={cart.length === 0}
          onClick={handleCheckout}
        >
          <CheckCircle2 className="h-4.5 w-4.5" />
          Simpan transaksi
        </Button>
      </div>
    </div>
  );

  return (
    <div className="h-[calc(100vh-56px)] lg:h-screen flex flex-col lg:flex-row overflow-hidden">
      {/* Left: Catalog / Product picker */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        <div className="px-4 md:px-6 py-4 border-b border-[var(--line)] bg-bg space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-ink leading-tight">
                  Kasir POS
                </h1>
                <Badge tone={isOnline ? "success" : "warning"}>
                  {isOnline ? (
                    <span className="inline-flex items-center gap-1">
                      <Wifi className="h-3 w-3" /> Online
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <WifiOff className="h-3 w-3" /> Offline
                    </span>
                  )}
                </Badge>
              </div>
              <p className="text-[13px] text-muted">
                Transaksi langsung tersinkron saat online; disimpan lokal hanya jika koneksi terputus.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {outbox.length > 0 && (
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={openQueueModal}
                >
                  <CloudOff className="h-4 w-4 text-warning" />
                  <span className="tabular-nums">{outbox.length} antrean</span>
                </Button>
              )}
              <Button
                variant={outbox.length > 0 ? "primary" : "secondary"}
                size="sm"
                loading={syncing}
                disabled={!isOnline}
                onClick={() => void handleSync()}
              >
                <RefreshCw className="h-4 w-4" />
                Sinkronisasi
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setScannerOpen(true)}
              >
                <Camera className="h-4 w-4" />
                Scan kamera
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_200px] gap-2.5">
            <SearchField
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
              onKeyDown={(e) => {
                if (e.key === "Enter" && search.trim()) {
                  const exact = products.find(
                    (p) =>
                      p.barcode?.toLowerCase() === search.trim().toLowerCase() ||
                      p.sku?.toLowerCase() === search.trim().toLowerCase()
                  );
                  if (exact) {
                    e.preventDefault();
                    addProduct(exact);
                    setSearch("");
                  }
                }
              }}
              placeholder="Cari produk atau scan barcode... ( / )"
            />
            <Select
              value={categoryId}
              onChange={setCategoryId}
              options={[
                { value: "ALL", label: "Semua kategori" },
                ...categories.map((c) => ({ value: c.id, label: c.name })),
              ]}
              placeholder="Semua kategori"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {filteredProducts.length === 0 ? (
            <EmptyState
              icon={<Package className="h-5 w-5" />}
              title="Produk tidak ditemukan"
              description="Periksa kata kunci pencarian atau filter kategori."
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5 pb-20 lg:pb-4">
              {filteredProducts.map((product) => {
                const out = product.stock <= 0;
                const low = product.stock > 0 && product.stock <= product.minStock;
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={out}
                    onClick={() => addProduct(product)}
                    className="group text-left flex flex-col border border-[var(--line)] bg-elevated rounded-[6px] overflow-hidden transition-all duration-150 hover:border-accent/60 hover:-translate-y-[1px] active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <div className="aspect-[4/3] w-full bg-surface border-b border-[var(--line)] flex items-center justify-center overflow-hidden">
                      {product.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-7 w-7 text-muted/60 stroke-[1.5]" />
                      )}
                    </div>
                    <div className="p-3 flex flex-col flex-1 w-full">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[11px] font-medium text-muted truncate">
                          {product.categoryName}
                        </span>
                        <Badge tone={out ? "danger" : low ? "warning" : "neutral"}>
                          {product.stock} {product.unit}
                        </Badge>
                      </div>
                      <p className="text-[14px] font-medium text-ink leading-snug line-clamp-2 flex-1">
                        {product.name}
                      </p>
                      <div className="mt-2 pt-2 border-t border-[var(--line)] flex items-center justify-between">
                        <span className="text-[15px] font-semibold text-ink tabular-nums">
                          {formatRupiah(product.sellPrice)}
                        </span>
                        <span className="h-6 w-6 rounded-[4px] bg-accent-soft text-accent flex items-center justify-center group-hover:bg-accent group-hover:text-white transition-colors">
                          <Plus className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Desktop Right Cart Panel */}
      <div className="hidden lg:block w-[370px] xl:w-[400px] shrink-0 h-full">
        {cartPanel}
      </div>

      {/* Mobile Floating Checkout Button */}
      <div className="lg:hidden fixed bottom-3 inset-x-3 z-30">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => setCartDrawerMobile(true)}
          className="justify-between shadow-[0_12px_28px_rgba(42,29,23,0.28)]"
        >
          <span className="flex items-center gap-2">
            <ShoppingCart className="h-4.5 w-4.5" />
            Keranjang ({totalItems})
          </span>
          <span className="tabular-nums font-semibold">
            {formatRupiah(totalAmount)}
          </span>
        </Button>
      </div>

      {/* Mobile Cart Sheet */}
      {cartDrawerMobile && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="absolute inset-0 bg-ink/45 anim-overlay"
            onClick={() => setCartDrawerMobile(false)}
          />
          <div className="relative h-[88vh] bg-bg rounded-t-[10px] overflow-hidden flex flex-col border-t border-[var(--line-strong)] anim-sheet">
            <div className="flex justify-end px-3 pt-2 bg-elevated">
              <button
                type="button"
                onClick={() => setCartDrawerMobile(false)}
                className="text-sm font-medium text-muted hover:text-ink py-1 px-2 cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="flex-1 min-h-0">{cartPanel}</div>
          </div>
        </div>
      )}

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={handleBarcodeCode}
      />

      <ReceiptModal
        open={Boolean(receiptTx)}
        onClose={() => setReceiptTx(null)}
        transaction={receiptTx}
        storeName={settings.storeName}
        storeAddress={settings.address}
        receiptFooter={settings.receiptFooter}
      />
    </div>
  );
}
