import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  CloudOff,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Save,
  Settings,
  ShoppingCart,
  Tags,
  Trash2,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  buildWaReceiptUrl,
  categorySchema,
  formatDateID,
  formatDateInputValue,
  formatOpeningHours,
  formatRupiah,
  loginSchema,
  paymentMethodLabel,
  productSchema,
  safeValidate,
  stockStatusInfo,
  type ApiCategory,
  type ApiDashboardResponse,
  type ApiExpense,
  type ApiMovement,
  type ApiOpname,
  type ApiProduct,
  type ApiPurchase,
  type ApiStoreSettings,
  type ApiTransaction,
  type ApiUser,
} from "@shared";
import {
  Badge,
  BrandWordmark,
  Button,
  ConfirmDialog,
  CurrencyField,
  DatePicker,
  EmptyState,
  Modal,
  NumberStepper,
  PasswordField,
  RadioGroup,
  SearchField,
  SegmentedTabs,
  Select,
  Switch,
  TextAreaField,
  TextField,
  useToast,
} from "./components/ui";
import {
  apiFetch,
  clearAuth,
  enqueueOutbox,
  getStoredToken,
  getStoredUser,
  readLocalSnapshot,
  readOutbox,
  resolveAssetUrl,
  saveAuth,
  saveLocalSnapshot,
  writeOutbox,
  type DesktopOutboxItem,
} from "./lib/api";

type ViewKey =
  | "DASHBOARD"
  | "POS"
  | "TRANSACTIONS"
  | "PRODUCTS"
  | "CATEGORIES"
  | "PURCHASES"
  | "OPNAME"
  | "SETTINGS";

const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = String(Math.floor(i / 2)).padStart(2, "0");
  const m = i % 2 === 0 ? "00" : "30";
  return { value: `${h}:${m}`, label: `${h}.${m} WITA` };
});

export function App() {
  const { showToast } = useToast();
  const [user, setUser] = useState<ApiUser | null>(() =>
    getStoredToken() ? getStoredUser() : null
  );
  const [view, setView] = useState<ViewKey>(() =>
    getStoredUser()?.role === "KASIR" ? "POS" : "DASHBOARD"
  );
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [outbox, setOutbox] = useState<DesktopOutboxItem[]>(() => readOutbox());
  const [syncing, setSyncing] = useState(false);

  // Shared cached entities
  const [products, setProducts] = useState<ApiProduct[]>(
    () => readLocalSnapshot<ApiProduct[]>("products") || []
  );
  const [categories, setCategories] = useState<ApiCategory[]>(
    () => readLocalSnapshot<ApiCategory[]>("categories") || []
  );
  const [transactions, setTransactions] = useState<ApiTransaction[]>(
    () => readLocalSnapshot<ApiTransaction[]>("transactions") || []
  );
  const [purchases, setPurchases] = useState<ApiPurchase[]>(
    () => readLocalSnapshot<ApiPurchase[]>("purchases") || []
  );
  const [expenses, setExpenses] = useState<ApiExpense[]>(
    () => readLocalSnapshot<ApiExpense[]>("expenses") || []
  );
  const [opnames, setOpnames] = useState<ApiOpname[]>(
    () => readLocalSnapshot<ApiOpname[]>("opnames") || []
  );
  const [movements, setMovements] = useState<ApiMovement[]>(
    () => readLocalSnapshot<ApiMovement[]>("movements") || []
  );
  const [settings, setSettings] = useState<ApiStoreSettings | null>(
    () => readLocalSnapshot<ApiStoreSettings>("settings")
  );
  const [receiptTx, setReceiptTx] = useState<ApiTransaction | null>(null);
  const [queueModalOpen, setQueueModalOpen] = useState(false);

  const syncSnapshot = useCallback(async () => {
    if (!getStoredToken() || !navigator.onLine) return;
    try {
      const json = await apiFetch<{
        settings?: ApiStoreSettings;
        categories?: ApiCategory[];
        products?: ApiProduct[];
        transactions?: ApiTransaction[];
        purchases?: ApiPurchase[];
        expenses?: ApiExpense[];
        opname?: { opnames: ApiOpname[]; movements: ApiMovement[] };
      }>("/api/sync");

      if (json.settings) {
        setSettings(json.settings);
        saveLocalSnapshot("settings", json.settings);
      }
      if (json.categories) {
        setCategories(json.categories);
        saveLocalSnapshot("categories", json.categories);
      }
      if (json.products) {
        setProducts(json.products);
        saveLocalSnapshot("products", json.products);
      }
      if (json.transactions) {
        setTransactions(json.transactions);
        saveLocalSnapshot("transactions", json.transactions);
      }
      if (json.purchases) {
        setPurchases(json.purchases);
        saveLocalSnapshot("purchases", json.purchases);
      }
      if (json.expenses) {
        setExpenses(json.expenses);
        saveLocalSnapshot("expenses", json.expenses);
      }
      if (json.opname) {
        setOpnames(json.opname.opnames);
        setMovements(json.opname.movements);
        saveLocalSnapshot("opnames", json.opname.opnames);
        saveLocalSnapshot("movements", json.opname.movements);
      }
    } catch {
      // keep local cached snapshot
    }
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (user) void syncSnapshot();
  }, [user, syncSnapshot]);

  const handleSyncAll = async () => {
    if (!navigator.onLine) {
      showToast("Koneksi masih offline.", "error");
      return;
    }
    setSyncing(true);
    let synced = 0;
    const remaining: DesktopOutboxItem[] = [];
    const queue = [...readOutbox()].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    );

    for (const item of queue) {
      try {
        await apiFetch(item.endpoint, {
          method: "POST",
          body: JSON.stringify(item.payload),
        });
        synced++;
      } catch (err) {
        remaining.push({
          ...item,
          lastError: err instanceof Error ? err.message : "Gagal sinkronisasi.",
        });
      }
    }

    writeOutbox(remaining);
    setOutbox(remaining);
    await syncSnapshot();
    setSyncing(false);

    if (remaining.length === 0) {
      showToast(
        synced > 0
          ? `${synced} antrean berhasil disinkronkan.`
          : "Seluruh data lokal sudah tersinkron.",
        "success"
      );
      setQueueModalOpen(false);
    } else {
      showToast(
        `${synced} berhasil, ${remaining.length} gagal disinkronkan.`,
        "info"
      );
    }
  };

  if (!user) {
    return (
      <LoginView
        onLogin={(loggedInUser) => {
          setUser(loggedInUser);
          setView(loggedInUser.role === "KASIR" ? "POS" : "DASHBOARD");
        }}
      />
    );
  }

  const isOwner = user.role === "OWNER";
  const allNavItems: Array<{
    key: ViewKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    ownerOnly?: boolean;
  }> = [
    { key: "DASHBOARD", label: "Dashboard", icon: LayoutDashboard, ownerOnly: true },
    { key: "POS", label: "Kasir POS", icon: ShoppingCart },
    { key: "TRANSACTIONS", label: "Transaksi", icon: Receipt },
    { key: "PRODUCTS", label: "Produk & Stok", icon: Package },
    { key: "CATEGORIES", label: "Kategori", icon: Tags, ownerOnly: true },
    { key: "PURCHASES", label: "Belanja & Beban", icon: Wallet, ownerOnly: true },
    { key: "OPNAME", label: "Stok Opname", icon: ClipboardCheck, ownerOnly: true },
    { key: "SETTINGS", label: "Pengaturan", icon: Settings, ownerOnly: true },
  ];
  const navItems = allNavItems.filter((item) => !item.ownerOnly || isOwner);

  return (
    <div className="min-h-screen flex bg-bg text-ink">
      {/* Sidebar */}
      <aside className="w-[240px] shrink-0 bg-surface border-r border-[var(--line)] flex flex-col sticky top-0 h-screen">
        <div className="h-[64px] px-4 border-b border-[var(--line)] flex items-center">
          <BrandWordmark size="md" align="center" />
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setView(item.key)}
                className={`w-full flex items-center gap-2.5 px-3 h-10 rounded-[4px] text-[14px] font-medium cursor-pointer transition-colors ${
                  active
                    ? "bg-elevated text-accent border border-[var(--line)]"
                    : "text-ink/80 hover:bg-bg/70 border border-transparent"
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--line)] space-y-2">
          <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[12px]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                {isOnline ? (
                  <>
                    <Wifi className="h-3.5 w-3.5 text-accent" /> Online
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3.5 w-3.5 text-warning" /> Offline
                  </>
                )}
              </span>
              {outbox.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQueueModalOpen(true)}
                  className="text-[11px] font-medium text-warning hover:underline cursor-pointer inline-flex items-center gap-1 tabular-nums"
                >
                  <CloudOff className="h-3 w-3" /> {outbox.length}
                </button>
              )}
            </div>
            <Button
              variant={outbox.length > 0 ? "primary" : "subtle"}
              size="sm"
              fullWidth
              loading={syncing}
              disabled={!isOnline}
              onClick={() => void handleSyncAll()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sinkronisasi
            </Button>
          </div>

          <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-semibold truncate">{user.name}</p>
              <Badge tone={isOwner ? "success" : "neutral"}>
                {isOwner ? "Owner" : "Kasir"}
              </Badge>
            </div>
            <p className="text-[12px] text-muted truncate mt-0.5">{user.email}</p>
            <button
              type="button"
              onClick={() => {
                clearAuth();
                setUser(null);
              }}
              className="mt-2.5 flex items-center gap-1.5 text-[13px] font-medium text-danger hover:underline cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        {view === "DASHBOARD" && isOwner && <DashboardView />}
        {view === "POS" && (
          <PosView
            products={products}
            categories={categories}
            settings={settings}
            onProductsChange={(next) => {
              setProducts(next);
              saveLocalSnapshot("products", next);
            }}
            onEnqueue={(item) => {
              const created = enqueueOutbox(item);
              setOutbox(readOutbox());
              return created;
            }}
            onReceipt={setReceiptTx}
            onSynced={syncSnapshot}
          />
        )}
        {view === "TRANSACTIONS" && (
          <TransactionsView
            isOwner={isOwner}
            rows={transactions}
            onReceipt={setReceiptTx}
          />
        )}
        {view === "PRODUCTS" && (
          <ProductsView
            isOwner={isOwner}
            products={products}
            categories={categories}
            onRefresh={syncSnapshot}
          />
        )}
        {view === "CATEGORIES" && isOwner && (
          <CategoriesView categories={categories} onRefresh={syncSnapshot} />
        )}
        {view === "PURCHASES" && isOwner && (
          <PurchasesView
            products={products}
            purchases={purchases}
            expenses={expenses}
            onRefresh={syncSnapshot}
            onEnqueue={(item) => {
              enqueueOutbox(item);
              setOutbox(readOutbox());
            }}
          />
        )}
        {view === "OPNAME" && isOwner && (
          <OpnameView
            products={products}
            categories={categories}
            opnames={opnames}
            movements={movements}
            onRefresh={syncSnapshot}
            onEnqueue={(item) => {
              enqueueOutbox(item);
              setOutbox(readOutbox());
            }}
          />
        )}
        {view === "SETTINGS" && isOwner && (
          <SettingsView settings={settings} onRefresh={syncSnapshot} />
        )}
      </main>

      {/* Receipt Modal */}
      <ReceiptDialog
        tx={receiptTx}
        onClose={() => setReceiptTx(null)}
        storeName={settings?.storeName || "TOKO AKIFAH"}
        storeAddress={settings?.address || "Desa Tonrong Rijang"}
        receiptFooter={
          settings?.receiptFooter || "Terima kasih sudah berbelanja di TOKO AKIFAH."
        }
      />

      {/* Outbox Queue Modal */}
      <Modal
        open={queueModalOpen}
        onClose={() => setQueueModalOpen(false)}
        title="Antrean Sinkronisasi Lokal"
        description={`${outbox.length} data menunggu dikirim ke server`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setQueueModalOpen(false)}>
              Tutup
            </Button>
            <Button
              variant="primary"
              loading={syncing}
              disabled={!isOnline}
              onClick={() => void handleSyncAll()}
            >
              Sinkronisasi semua
            </Button>
          </>
        }
      >
        <ul className="divide-y divide-[var(--line)]">
          {outbox.map((rec) => (
            <li key={rec.localId} className="py-3 first:pt-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm tabular-nums">
                  {rec.refNo}
                </span>
                <Badge tone="warning">{rec.type}</Badge>
              </div>
              <p className="text-[13px] text-muted">{rec.label}</p>
              {rec.lastError && (
                <p className="text-[12px] text-danger">{rec.lastError}</p>
              )}
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}

/* ---------------- LOGIN VIEW ---------------- */
function LoginView({ onLogin }: { onLogin: (user: ApiUser) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = safeValidate(loginSchema, { email, password });
    if (!parsed.success) {
      setError(parsed.error);
      return;
    }

    setLoading(true);
    try {
      const data = await apiFetch<{ token: string; user: ApiUser }>(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify(parsed.data),
        }
      );
      saveAuth(data.token, data.user);
      onLogin(data.user);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal masuk ke server API."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-[8px] border border-[var(--line-strong)] bg-elevated p-8">
        <div className="flex flex-col items-start gap-2">
          <BrandWordmark size="lg" align="center" />
          <p className="text-sm text-muted">
            Aplikasi desktop kasir & manajemen stok (Tauri v2).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <TextField
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@tokoakifah.local"
          />
          <PasswordField
            label="Kata sandi"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan kata sandi"
          />
          {error && (
            <p className="rounded-[4px] bg-[var(--danger-soft)] px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
          <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
            Masuk
          </Button>
        </form>
      </div>
    </div>
  );
}

/* ---------------- DASHBOARD VIEW ---------------- */
function DashboardView() {
  const today = new Date();
  const [from, setFrom] = useState(
    formatDateInputValue(new Date(today.getTime() - 6 * 86400000))
  );
  const [to, setTo] = useState(formatDateInputValue(today));
  const [data, setData] = useState<ApiDashboardResponse | null>(
    () => readLocalSnapshot<ApiDashboardResponse>("dashboard")
  );
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const json = await apiFetch<ApiDashboardResponse>(
        `/api/dashboard?from=${from}&to=${to}`
      );
      setData(json);
      saveLocalSnapshot("dashboard", json);
    } catch {
      // keep cached dashboard
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const s = data?.summary;
  return (
    <div className="p-6 space-y-6 max-w-[1360px]">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em]">
            Dashboard Revenue
          </h1>
          <p className="text-sm text-muted">
            Ringkasan omzet, HPP moving average, belanja stok, dan beban operasional.
          </p>
        </div>
        <div className="flex items-end gap-2">
          <div className="w-36">
            <DatePicker label="Dari" value={from} onChange={setFrom} />
          </div>
          <div className="w-36">
            <DatePicker label="Sampai" value={to} align="right" onChange={setTo} />
          </div>
          <Button variant="secondary" size="md" loading={loading} onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-4">
          <p className="text-[13px] text-muted">Total omzet</p>
          <p className="mt-1.5 text-[26px] font-semibold tabular-nums">
            {s ? formatRupiah(s.revenue) : "—"}
          </p>
        </div>
        <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-4">
          <p className="text-[13px] text-muted">Estimasi laba kotor</p>
          <p className="mt-1.5 text-[26px] font-semibold text-accent tabular-nums">
            {s ? formatRupiah(s.grossProfit) : "—"}
          </p>
        </div>
        <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-4">
          <p className="text-[13px] text-muted">Belanja stok</p>
          <p className="mt-1.5 text-[26px] font-semibold tabular-nums">
            {s ? formatRupiah(s.totalPurchases) : "—"}
          </p>
        </div>
        <div className="rounded-[6px] bg-inv-bg text-inv-ink border border-inv-line p-4">
          <p className="text-[13px] text-inv-muted">Estimasi laba bersih</p>
          <p className="mt-1.5 text-[26px] font-semibold tabular-nums">
            {s ? formatRupiah(s.netEstimate) : "—"}
          </p>
        </div>
      </div>

      <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-5 h-[320px]">
        {data && data.daily.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.daily.map((d) => ({ ...d, label: d.date.slice(5) }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(27,32,48,0.1)" />
              <XAxis dataKey="label" tick={{ fill: "#565a66", fontSize: 12 }} />
              <YAxis tick={{ fill: "#565a66", fontSize: 12 }} />
              <Tooltip
                formatter={(val) => formatRupiah(Number(val || 0))}
                contentStyle={{
                  backgroundColor: "#fbfbf9",
                  border: "1px solid rgba(27,32,48,0.2)",
                  borderRadius: "4px",
                  color: "#1b2030",
                  fontSize: "13px",
                }}
              />
              <Legend />
              <Bar dataKey="omzet" name="Omzet" fill="#2456a6" radius={[3, 3, 0, 0]} />
              <Bar dataKey="belanja" name="Belanja" fill="#1b2030" radius={[3, 3, 0, 0]} />
              <Bar dataKey="beban" name="Beban" fill="#a86a00" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-sm text-muted">
            Belum ada data pada rentang tanggal ini.
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- POS VIEW ---------------- */
function PosView({
  products,
  categories,
  settings,
  onProductsChange,
  onEnqueue,
  onReceipt,
  onSynced,
}: {
  products: ApiProduct[];
  categories: ApiCategory[];
  settings: ApiStoreSettings | null;
  onProductsChange: (next: ApiProduct[]) => void;
  onEnqueue: (
    item: Omit<DesktopOutboxItem, "localId" | "createdAt" | "lastError">
  ) => DesktopOutboxItem;
  onReceipt: (tx: ApiTransaction) => void;
  onSynced: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [catId, setCatId] = useState("ALL");
  const [cart, setCart] = useState<
    Array<{ product: ApiProduct; qty: number }>
  >([]);
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "QRIS" | "TRANSFER">("CASH");
  const [paidAmount, setPaidAmount] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const activeProducts = useMemo(
    () =>
      products.filter((p) => {
        if (!p.isActive) return false;
        const matchCat = catId === "ALL" || p.categoryId === catId;
        const q = search.trim().toLowerCase();
        const matchQ =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.sku?.toLowerCase().includes(q) ||
          p.barcode?.toLowerCase().includes(q);
        return matchCat && matchQ;
      }),
    [products, catId, search]
  );

  const addProduct = useCallback(
    (p: ApiProduct) => {
      if (p.stock <= 0) {
        showToast(`Stok "${p.name}" habis.`, "error");
        return;
      }
      setCart((prev) => {
        const hit = prev.find((i) => i.product.id === p.id);
        if (hit) {
          if (hit.qty >= p.stock) return prev;
          return prev.map((i) =>
            i.product.id === p.id ? { ...i, qty: i.qty + 1 } : i
          );
        }
        return [...prev, { product: p, qty: 1 }];
      });
    },
    [showToast]
  );

  // USB HID barcode scanner listener
  useEffect(() => {
    let buf = "";
    let last = 0;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      const now = Date.now();
      if (now - last > 80) buf = "";
      last = now;
      if (e.key === "Enter" && buf.length >= 4) {
        const code = buf.trim().toLowerCase();
        const hit = products.find(
          (p) =>
            p.barcode?.toLowerCase() === code || p.sku?.toLowerCase() === code
        );
        if (hit) addProduct(hit);
        buf = "";
      } else if (e.key.length === 1) {
        buf += e.key;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [products, addProduct]);

  const totalAmount = cart.reduce((s, i) => s + i.qty * i.product.sellPrice, 0);
  const change = paymentMethod === "CASH" ? Math.max(0, paidAmount - totalAmount) : 0;

  const checkout = async () => {
    if (cart.length === 0) return;
    const paid = paymentMethod === "CASH" ? paidAmount : totalAmount;
    if (paymentMethod === "CASH" && paid < totalAmount) {
      showToast("Nominal tunai kurang dari total.", "error");
      return;
    }

    const payload = {
      paymentMethod,
      paidAmount: paid,
      customerName: customerName.trim() || null,
      items: cart.map((i) => ({ productId: i.product.id, qty: i.qty })),
    };

    const reduceStock = () => {
      const map = new Map(cart.map((i) => [i.product.id, i.qty]));
      onProductsChange(
        products.map((p) =>
          map.has(p.id) ? { ...p, stock: Math.max(0, p.stock - map.get(p.id)!) } : p
        )
      );
    };

    setSubmitting(true);
    try {
      if (navigator.onLine) {
        try {
          const data = await apiFetch<{ transaction: ApiTransaction }>(
            "/api/transactions",
            {
              method: "POST",
              body: JSON.stringify(payload),
            }
          );
          reduceStock();
          setCart([]);
          setPaidAmount(0);
          setCustomerName("");
          onReceipt(data.transaction);
          showToast(`Transaksi ${data.transaction.invoiceNo} tersinkron.`, "success");
          void onSynced();
          return;
        } catch (err) {
          if (err instanceof Error && !err.message.includes("Failed to fetch")) {
            showToast(err.message, "error");
            return;
          }
        }
      }

      const refNo = `OFF-${Date.now().toString().slice(-6)}`;
      const rec = onEnqueue({
        type: "POS_TRANSACTION",
        refNo,
        label: `${cart.length} item`,
        amount: totalAmount,
        endpoint: "/api/transactions",
        payload: { ...payload, note: `Offline desktop (${refNo})` },
      });
      reduceStock();
      onReceipt({
        id: rec.localId,
        invoiceNo: refNo,
        paymentMethod,
        totalAmount,
        totalCost: 0,
        paidAmount: paid,
        changeAmount: change,
        customerName: customerName.trim() || null,
        customerPhone: null,
        createdAt: new Date().toISOString(),
        items: cart.map((i, idx) => ({
          id: `${idx}`,
          productId: i.product.id,
          productName: i.product.name,
          unit: i.product.unit,
          qty: i.qty,
          unitPrice: i.product.sellPrice,
          subtotal: i.qty * i.product.sellPrice,
        })),
      });
      setCart([]);
      setPaidAmount(0);
      setCustomerName("");
      showToast(`Offline — transaksi ${refNo} masuk antrean sinkronisasi.`, "info");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-screen flex overflow-hidden">
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="p-4 border-b border-[var(--line)] bg-bg space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-[20px] font-semibold">Kasir POS</h1>
            <span className="text-[12px] text-muted">
              Online-first · offline otomatis masuk antrean
            </span>
          </div>
          <div className="grid grid-cols-[1fr_200px] gap-2.5">
            <SearchField
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
              placeholder="Cari produk atau scan barcode..."
            />
            <Select
              value={catId}
              onChange={setCatId}
              options={[
                { value: "ALL", label: "Semua kategori" },
                ...categories.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 content-start">
          {activeProducts.map((p) => {
            const img = resolveAssetUrl(p.imageUrl);
            return (
              <button
                key={p.id}
                type="button"
                disabled={p.stock <= 0}
                onClick={() => addProduct(p)}
                className="text-left flex flex-col border border-[var(--line)] bg-elevated rounded-[6px] overflow-hidden hover:border-accent disabled:opacity-50 cursor-pointer"
              >
                <div className="aspect-[4/3] w-full bg-surface border-b border-[var(--line)] flex items-center justify-center overflow-hidden">
                  {img ? (
                    <img src={img} alt={p.name} className="h-full w-full object-cover" />
                  ) : (
                    <Package className="h-6 w-6 text-muted/60" />
                  )}
                </div>
                <div className="p-2.5 flex flex-col flex-1 w-full">
                  <div className="flex justify-between gap-1 mb-1">
                    <span className="text-[11px] text-muted truncate">
                      {p.category?.name || ""}
                    </span>
                    <Badge tone={p.stock <= 0 ? "danger" : p.stock <= p.minStock ? "warning" : "neutral"}>
                      {p.stock}
                    </Badge>
                  </div>
                  <p className="text-[13px] font-medium line-clamp-2 flex-1">{p.name}</p>
                  <p className="mt-1.5 text-[14px] font-semibold tabular-nums">
                    {formatRupiah(p.sellPrice)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Cart */}
      <div className="w-[370px] shrink-0 bg-elevated border-l border-[var(--line)] flex flex-col">
        <div className="px-4 py-3 border-b border-[var(--line)] flex justify-between items-center">
          <h2 className="text-[15px] font-semibold">Keranjang</h2>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setCart([])}
              className="text-[12px] text-danger hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3 divide-y divide-[var(--line)]">
          {cart.length === 0 ? (
            <p className="text-sm text-muted text-center py-12">Belum ada item.</p>
          ) : (
            cart.map((item) => (
              <div key={item.product.id} className="py-2.5 space-y-2">
                <div className="flex justify-between gap-2">
                  <p className="text-[13px] font-medium">{item.product.name}</p>
                  <button
                    type="button"
                    onClick={() =>
                      setCart((prev) => prev.filter((x) => x.product.id !== item.product.id))
                    }
                    className="text-muted hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex justify-between items-center">
                  <NumberStepper
                    size="sm"
                    value={item.qty}
                    min={1}
                    max={item.product.stock}
                    onChange={(qty) =>
                      setCart((prev) =>
                        prev.map((x) =>
                          x.product.id === item.product.id ? { ...x, qty } : x
                        )
                      )
                    }
                  />
                  <span className="text-[13px] font-semibold tabular-nums">
                    {formatRupiah(item.qty * item.product.sellPrice)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="p-4 border-t border-[var(--line)] bg-bg/65 space-y-3">
          <RadioGroup
            label="Metode"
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
              quickAmounts={
                totalAmount > 0
                  ? [
                      totalAmount,
                      Math.ceil(totalAmount / 10000) * 10000,
                      Math.ceil(totalAmount / 50000) * 50000,
                      100000,
                    ].filter((v, i, a) => v >= totalAmount && a.indexOf(v) === i)
                  : []
              }
            />
          )}
          {paymentMethod === "QRIS" && (
            <p className="text-[12px] text-muted bg-elevated border border-[var(--line)] rounded-[4px] p-2">
              Pastikan pembayaran QRIS sudah masuk sebelum menyimpan transaksi.
            </p>
          )}
          {paymentMethod === "TRANSFER" && settings?.bankInfo && (
            <p className="text-[12px] text-muted bg-elevated border border-[var(--line)] rounded-[4px] p-2">
              {settings.bankInfo}
            </p>
          )}
          <TextField
            placeholder="Nama pelanggan (opsional)"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
          <div className="pt-2 border-t border-[var(--line)] flex justify-between items-baseline tabular-nums">
            <span className="text-sm text-muted">Total</span>
            <span className="text-xl font-semibold">{formatRupiah(totalAmount)}</span>
          </div>
          {paymentMethod === "CASH" && totalAmount > 0 && (
            <div className="flex justify-between text-[13px] tabular-nums">
              <span className="text-muted">Kembalian</span>
              <span className={paidAmount >= totalAmount ? "text-accent font-semibold" : "text-danger"}>
                {paidAmount >= totalAmount ? formatRupiah(change) : `Kurang ${formatRupiah(totalAmount - paidAmount)}`}
              </span>
            </div>
          )}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={submitting}
            disabled={cart.length === 0}
            onClick={() => void checkout()}
          >
            <CheckCircle2 className="h-4.5 w-4.5" /> Simpan transaksi
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- TRANSACTIONS VIEW ---------------- */
function TransactionsView({
  isOwner,
  rows,
  onReceipt,
}: {
  isOwner: boolean;
  rows: ApiTransaction[];
  onReceipt: (tx: ApiTransaction) => void;
}) {
  return (
    <div className="p-6 space-y-5 max-w-[1360px]">
      <h1 className="text-[24px] font-semibold">Riwayat Transaksi</h1>
      <div className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-surface border-b border-[var(--line)] text-left text-[12px] text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">No Struk</th>
              <th className="px-4 py-3 font-medium">Waktu</th>
              <th className="px-4 py-3 font-medium">Metode</th>
              <th className="px-4 py-3 font-medium text-right">Total</th>
              {isOwner && <th className="px-4 py-3 font-medium text-right">Laba</th>}
              <th className="px-4 py-3 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {rows.map((tx) => (
              <tr key={tx.id}>
                <td className="px-4 py-2.5 font-medium tabular-nums">{tx.invoiceNo}</td>
                <td className="px-4 py-2.5 text-muted tabular-nums">
                  {formatDateID(tx.createdAt, true)}
                </td>
                <td className="px-4 py-2.5">
                  <Badge tone="neutral">{paymentMethodLabel(tx.paymentMethod)}</Badge>
                </td>
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                  {formatRupiah(tx.totalAmount)}
                </td>
                {isOwner && (
                  <td className="px-4 py-2.5 text-right text-accent tabular-nums">
                    {formatRupiah(tx.totalAmount - tx.totalCost)}
                  </td>
                )}
                <td className="px-4 py-2.5 text-right">
                  <Button variant="subtle" size="sm" onClick={() => onReceipt(tx)}>
                    Struk
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- PRODUCTS VIEW ---------------- */
function ProductsView({
  isOwner,
  products,
  categories,
  onRefresh,
}: {
  isOwner: boolean;
  products: ApiProduct[];
  categories: ApiCategory[];
  onRefresh: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<ApiProduct | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<ApiProduct | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState({
    name: "",
    sku: "",
    barcode: "",
    categoryId: "",
    unit: "pcs",
    costPrice: 0,
    sellPrice: 0,
    stock: 0,
    minStock: 5,
    imageUrl: "",
    isActive: true,
    showOnLanding: true,
  });

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "products");
      const data = await apiFetch<{ url: string }>("/api/upload", {
        method: "POST",
        body: fd,
      });
      setForm((f) => ({ ...f, imageUrl: data.url }));
      showToast("Foto produk berhasil diunggah.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengunggah foto produk.",
        "error"
      );
    } finally {
      setUploadingImage(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  };

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    return !q || p.name.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q);
  });

  const save = async () => {
    const parsed = safeValidate(productSchema, {
      ...form,
      sku: form.sku.trim() || null,
      barcode: form.barcode.trim() || null,
      imageUrl: form.imageUrl.trim() || null,
    });
    if (!parsed.success) {
      showToast(parsed.error, "error");
      return;
    }
    setSaving(true);
    try {
      await apiFetch(editing ? `/api/products/${editing.id}` : "/api/products", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(parsed.data),
      });
      await onRefresh();
      setOpen(false);
      showToast(editing ? "Produk diperbarui." : "Produk baru ditambahkan.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menyimpan.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-5 max-w-[1360px]">
      <div className="flex justify-between items-center gap-4">
        <h1 className="text-[24px] font-semibold">Produk & Stok</h1>
        {isOwner && (
          <Button
            onClick={() => {
              setEditing(null);
              setForm({
                name: "",
                sku: "",
                barcode: "",
                categoryId: categories[0]?.id || "",
                unit: "pcs",
                costPrice: 0,
                sellPrice: 0,
                stock: 0,
                minStock: 5,
                imageUrl: "",
                isActive: true,
                showOnLanding: true,
              });
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Tambah produk
          </Button>
        )}
      </div>

      <SearchField
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onClear={() => setSearch("")}
        placeholder="Cari produk atau SKU..."
      />

      <div className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-surface border-b border-[var(--line)] text-left text-[12px] text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Produk</th>
              <th className="px-4 py-3 font-medium">Kategori</th>
              <th className="px-4 py-3 font-medium text-right">Harga Jual</th>
              <th className="px-4 py-3 font-medium text-center">Stok</th>
              {isOwner && <th className="px-4 py-3 font-medium text-right">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {filtered.map((p) => {
              const st = stockStatusInfo(p.stock, p.minStock);
              return (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-medium">
                    <div className="flex items-center gap-3">
                      {p.imageUrl ? (
                        <img
                          src={resolveAssetUrl(p.imageUrl) || ""}
                          alt={p.name}
                          className="h-9 w-9 rounded-[4px] object-cover border border-[var(--line)] shrink-0 bg-surface"
                        />
                      ) : (
                        <div className="h-9 w-9 rounded-[4px] border border-[var(--line)] bg-surface flex items-center justify-center text-muted shrink-0">
                          <Package className="h-4 w-4" />
                        </div>
                      )}
                      <span>{p.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-muted">{p.category?.name || "—"}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-semibold">
                    {formatRupiah(p.sellPrice)}/{p.unit}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <Badge tone={st.key === "OK" ? "success" : st.key === "LOW" ? "warning" : "danger"}>
                      {p.stock} {p.unit}
                    </Badge>
                  </td>
                  {isOwner && (
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <Button
                        variant="subtle"
                        size="sm"
                        onClick={() => {
                          setEditing(p);
                          setForm({
                            name: p.name,
                            sku: p.sku || "",
                            barcode: p.barcode || "",
                            categoryId: p.categoryId,
                            unit: p.unit,
                            costPrice: p.costPrice,
                            sellPrice: p.sellPrice,
                            stock: p.stock,
                            minStock: p.minStock,
                            imageUrl: p.imageUrl || "",
                            isActive: p.isActive,
                            showOnLanding: p.showOnLanding,
                          });
                          setOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" /> Ubah
                      </Button>{" "}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleting(p)}
                      >
                        <Trash2 className="h-4 w-4 text-danger" />
                      </Button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Ubah produk" : "Tambah produk"}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
            <Button loading={saving} onClick={() => void save()}>Simpan</Button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <TextField
              label="Nama produk"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <Select
            label="Kategori"
            value={form.categoryId}
            onChange={(val) => setForm((f) => ({ ...f, categoryId: val }))}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />
          <TextField
            label="Satuan"
            value={form.unit}
            onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
          />
          <TextField
            label="SKU"
            value={form.sku}
            onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
          />
          <TextField
            label="Barcode"
            value={form.barcode}
            onChange={(e) => setForm((f) => ({ ...f, barcode: e.target.value }))}
          />
          <CurrencyField
            label="Harga modal"
            value={form.costPrice}
            onChange={(costPrice) => setForm((f) => ({ ...f, costPrice }))}
          />
          <CurrencyField
            label="Harga jual"
            value={form.sellPrice}
            onChange={(sellPrice) => setForm((f) => ({ ...f, sellPrice }))}
          />
          <NumberStepper
            label="Stok"
            value={form.stock}
            onChange={(stock) => setForm((f) => ({ ...f, stock }))}
          />
          <NumberStepper
            label="Stok minimum"
            value={form.minStock}
            onChange={(minStock) => setForm((f) => ({ ...f, minStock }))}
          />
          <div className="col-span-2 space-y-2 pt-2 border-t border-[var(--line)]">
            <label className="block text-[13px] font-medium text-ink">
              Foto produk
            </label>
            <div className="flex items-center gap-3">
              {form.imageUrl ? (
                <div className="relative h-16 w-16 rounded-[6px] overflow-hidden border border-[var(--line-strong)] bg-surface shrink-0">
                  <img
                    src={resolveAssetUrl(form.imageUrl) || ""}
                    alt="Pratinjau foto produk"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, imageUrl: "" }))}
                    aria-label="Hapus foto produk"
                    className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-ink/80 text-white flex items-center justify-center hover:bg-ink cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="h-16 w-16 rounded-[6px] border border-dashed border-[var(--line-strong)] bg-surface flex items-center justify-center text-muted shrink-0">
                  <ImagePlus className="h-5 w-5" />
                </div>
              )}
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleImageUpload(file);
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    loading={uploadingImage}
                    onClick={() => imageInputRef.current?.click()}
                  >
                    <ImagePlus className="h-4 w-4" />
                    {form.imageUrl ? "Ganti foto" : "Unggah foto"}
                  </Button>
                  <span className="text-[12px] text-muted">
                    JPG/PNG/WebP/AVIF (maks. 5 MB)
                  </span>
                </div>
                <TextField
                  placeholder="Atau tempel URL gambar (https://...)"
                  value={form.imageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <div className="col-span-2 space-y-2 pt-2 border-t border-[var(--line)]">
            <Switch
              label="Produk aktif"
              checked={form.isActive}
              onChange={(isActive) => setForm((f) => ({ ...f, isActive }))}
            />
            <Switch
              label="Tampil di landing page"
              checked={form.showOnLanding}
              onChange={(showOnLanding) => setForm((f) => ({ ...f, showOnLanding }))}
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Hapus produk?"
        description={`Produk "${deleting?.name}" akan dihapus/dinonaktifkan.`}
        danger
        loading={saving}
        onConfirm={async () => {
          if (!deleting) return;
          setSaving(true);
          try {
            await apiFetch(`/api/products/${deleting.id}`, { method: "DELETE" });
            await onRefresh();
            setDeleting(null);
            showToast("Produk dihapus.", "success");
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Gagal menghapus.", "error");
          } finally {
            setSaving(false);
          }
        }}
      />
    </div>
  );
}

/* ---------------- CATEGORIES VIEW ---------------- */
function CategoriesView({
  categories,
  onRefresh,
}: {
  categories: ApiCategory[];
  onRefresh: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const add = async () => {
    const parsed = safeValidate(categorySchema, { name, sortOrder: categories.length + 1 });
    if (!parsed.success) {
      showToast(parsed.error, "error");
      return;
    }
    setSaving(true);
    try {
      await apiFetch("/api/categories", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setName("");
      await onRefresh();
      showToast("Kategori ditambahkan.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menambah kategori.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-5 max-w-[900px]">
      <h1 className="text-[24px] font-semibold">Kategori</h1>
      <div className="flex gap-2">
        <TextField
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama kategori baru..."
        />
        <Button loading={saving} onClick={() => void add()}>
          <Plus className="h-4 w-4" /> Tambah
        </Button>
      </div>
      <div className="rounded-[6px] border border-[var(--line)] bg-elevated divide-y divide-[var(--line)]">
        {categories.map((c) => (
          <div key={c.id} className="px-4 py-3 flex justify-between items-center text-sm">
            <span className="font-medium">{c.name}</span>
            <Badge tone="neutral">{c._count?.products ?? 0} produk</Badge>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- PURCHASES & EXPENSES VIEW ---------------- */
function PurchasesView({
  products,
  purchases,
  expenses,
  onRefresh,
  onEnqueue,
}: {
  products: ApiProduct[];
  purchases: ApiPurchase[];
  expenses: ApiExpense[];
  onRefresh: () => Promise<void>;
  onEnqueue: (
    item: Omit<DesktopOutboxItem, "localId" | "createdAt" | "lastError">
  ) => void;
}) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"PURCHASE" | "EXPENSE">("PURCHASE");
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState("Listrik & Air");
  const [saving, setSaving] = useState(false);

  const [prodId, setProdId] = useState(products[0]?.id || "");
  const [qty, setQty] = useState(1);
  const [unitCost, setUnitCost] = useState(0);
  const [supplier, setSupplier] = useState("");

  const submit = async () => {
    setSaving(true);
    try {
      if (tab === "PURCHASE") {
        const payload = {
          supplierName: supplier.trim() || null,
          items: [{ productId: prodId, qty, unitCost }],
        };
        if (!navigator.onLine) {
          onEnqueue({
            type: "PURCHASE",
            refNo: `OFF-BLJ-${Date.now().toString().slice(-5)}`,
            label: supplier || "Belanja stok",
            amount: qty * unitCost,
            endpoint: "/api/purchases",
            payload,
          });
          showToast("Belanja masuk antrean offline.", "info");
        } else {
          await apiFetch("/api/purchases", { method: "POST", body: JSON.stringify(payload) });
          await onRefresh();
          showToast("Belanja disimpan & HPP diperbarui.", "success");
        }
      } else {
        const payload = { category, title: title.trim(), amount };
        if (!navigator.onLine) {
          onEnqueue({
            type: "EXPENSE",
            refNo: `OFF-BBN-${Date.now().toString().slice(-5)}`,
            label: `${category}: ${title}`,
            amount,
            endpoint: "/api/expenses",
            payload,
          });
          showToast("Pengeluaran masuk antrean offline.", "info");
        } else {
          await apiFetch("/api/expenses", { method: "POST", body: JSON.stringify(payload) });
          await onRefresh();
          showToast("Pengeluaran disimpan.", "success");
        }
      }
      setOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menyimpan.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-5 max-w-[1200px]">
      <div className="flex justify-between items-center gap-4">
        <h1 className="text-[24px] font-semibold">Belanja & Pengeluaran</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />{" "}
          {tab === "PURCHASE" ? "Catat belanja" : "Catat pengeluaran"}
        </Button>
      </div>
      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "PURCHASE", label: "Belanja Stok", count: purchases.length },
          { value: "EXPENSE", label: "Pengeluaran", count: expenses.length },
        ]}
      />
      {tab === "PURCHASE" ? (
        <div className="rounded-[6px] border border-[var(--line)] bg-elevated divide-y divide-[var(--line)]">
          {purchases.length === 0 ? (
            <EmptyState icon={<Wallet className="h-5 w-5" />} title="Belum ada belanja" description="Catat restok barang di sini." />
          ) : (
            purchases.map((p) => (
              <div key={p.id} className="px-4 py-3 flex justify-between text-sm">
                <div>
                  <p className="font-medium">{p.purchaseNo} · {p.supplierName || "Supplier umum"}</p>
                  <p className="text-[12px] text-muted">{formatDateID(p.purchasedAt)}</p>
                </div>
                <span className="font-semibold tabular-nums">{formatRupiah(p.totalAmount)}</span>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="rounded-[6px] border border-[var(--line)] bg-elevated divide-y divide-[var(--line)]">
          {expenses.map((e) => (
            <div key={e.id} className="px-4 py-3 flex justify-between text-sm">
              <div>
                <p className="font-medium">{e.title}</p>
                <p className="text-[12px] text-muted">{e.category} · {formatDateID(e.spentAt)}</p>
              </div>
              <span className="font-semibold tabular-nums">{formatRupiah(e.amount)}</span>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={tab === "PURCHASE" ? "Catat belanja stok" : "Catat pengeluaran"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
            <Button loading={saving} onClick={() => void submit()}>Simpan</Button>
          </>
        }
      >
        {tab === "PURCHASE" ? (
          <div className="space-y-4">
            <TextField
              label="Supplier (opsional)"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
            />
            <Select
              label="Produk"
              searchable
              value={prodId}
              onChange={(val) => {
                setProdId(val);
                const hit = products.find((p) => p.id === val);
                if (hit) setUnitCost(hit.costPrice);
              }}
              options={products.map((p) => ({ value: p.id, label: p.name }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <NumberStepper label="Qty" value={qty} min={1} onChange={setQty} />
              <CurrencyField label="Harga beli" value={unitCost} onChange={setUnitCost} />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Select
              label="Kategori"
              value={category}
              onChange={setCategory}
              options={["Listrik & Air", "Plastik & Kemasan", "Transport / Bensin", "Lainnya"].map((x) => ({ value: x, label: x }))}
            />
            <TextField label="Judul" value={title} onChange={(e) => setTitle(e.target.value)} />
            <CurrencyField label="Nominal" value={amount} onChange={setAmount} />
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ---------------- OPNAME VIEW ---------------- */
function OpnameView({
  products,
  categories,
  opnames,
  movements,
  onRefresh,
  onEnqueue,
}: {
  products: ApiProduct[];
  categories: ApiCategory[];
  opnames: ApiOpname[];
  movements: ApiMovement[];
  onRefresh: () => Promise<void>;
  onEnqueue: (
    item: Omit<DesktopOutboxItem, "localId" | "createdAt" | "lastError">
  ) => void;
}) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"SESSION" | "HISTORY" | "LEDGER">("SESSION");
  const [catId, setCatId] = useState("ALL");
  const [actuals, setActuals] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);

  const list = products.filter(
    (p) => p.isActive && (catId === "ALL" || p.categoryId === catId)
  );

  const saveOpname = async () => {
    const payload = {
      categoryId: catId === "ALL" ? null : catId,
      items: list.map((p) => ({
        productId: p.id,
        actualStock: actuals[p.id] ?? p.stock,
      })),
    };
    setSaving(true);
    try {
      if (!navigator.onLine) {
        onEnqueue({
          type: "OPNAME",
          refNo: `OFF-OPN-${Date.now().toString().slice(-5)}`,
          label: `Opname ${list.length} produk`,
          endpoint: "/api/opname",
          payload,
        });
        showToast("Sesi opname masuk antrean offline.", "info");
      } else {
        await apiFetch("/api/opname", { method: "POST", body: JSON.stringify(payload) });
        await onRefresh();
        setTab("HISTORY");
        showToast("Stok opname diterapkan.", "success");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menyimpan opname.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-5 max-w-[1200px]">
      <h1 className="text-[24px] font-semibold">Stok Opname & Kartu Stok</h1>
      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "SESSION", label: "Sesi Baru" },
          { value: "HISTORY", label: "Riwayat", count: opnames.length },
          { value: "LEDGER", label: "Mutasi", count: movements.length },
        ]}
      />
      {tab === "SESSION" && (
        <div className="space-y-4">
          <div className="max-w-xs">
            <Select
              label="Kategori"
              value={catId}
              onChange={setCatId}
              options={[
                { value: "ALL", label: "Semua produk" },
                ...categories.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
          </div>
          <div className="rounded-[6px] border border-[var(--line)] bg-elevated overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface border-b border-[var(--line)] text-left text-[12px] text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Produk</th>
                  <th className="px-4 py-2.5 font-medium text-center">Sistem</th>
                  <th className="px-4 py-2.5 font-medium text-center">Fisik</th>
                  <th className="px-4 py-2.5 font-medium text-center">Selisih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {list.map((p) => {
                  const val = actuals[p.id] ?? p.stock;
                  const diff = val - p.stock;
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-medium">
                    <div className="flex items-center gap-3">
                      {p.imageUrl ? (
                        <img
                          src={resolveAssetUrl(p.imageUrl) || ""}
                          alt={p.name}
                          className="h-9 w-9 rounded-[4px] object-cover border border-[var(--line)] shrink-0 bg-surface"
                        />
                      ) : (
                        <div className="h-9 w-9 rounded-[4px] border border-[var(--line)] bg-surface flex items-center justify-center text-muted shrink-0">
                          <Package className="h-4 w-4" />
                        </div>
                      )}
                      <span>{p.name}</span>
                    </div>
                  </td>
                      <td className="px-4 py-2.5 text-center tabular-nums text-muted">{p.stock}</td>
                      <td className="px-4 py-2.5 text-center">
                        <NumberStepper
                          size="sm"
                          value={val}
                          onChange={(next) => setActuals((prev) => ({ ...prev, [p.id]: next }))}
                        />
                      </td>
                      <td className="px-4 py-2.5 text-center tabular-nums">
                        {diff === 0 ? "—" : diff > 0 ? `+${diff}` : diff}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Button loading={saving} onClick={() => void saveOpname()}>
            Simpan & sesuaikan stok
          </Button>
        </div>
      )}
      {tab === "HISTORY" && (
        <div className="rounded-[6px] border border-[var(--line)] bg-elevated divide-y divide-[var(--line)]">
          {opnames.map((o) => (
            <div key={o.id} className="px-4 py-3 flex justify-between text-sm">
              <span>{o.opnameNo} · {formatDateID(o.createdAt, true)}</span>
              <Badge tone="neutral">Selisih {o.totalDiffQty}</Badge>
            </div>
          ))}
        </div>
      )}
      {tab === "LEDGER" && (
        <div className="rounded-[6px] border border-[var(--line)] bg-elevated divide-y divide-[var(--line)]">
          {movements.map((m) => (
            <div key={m.id} className="px-4 py-2.5 flex justify-between text-sm">
              <span>{m.product.name} ({m.type})</span>
              <span className="tabular-nums font-medium">
                {m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange} → {m.balanceAfter}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- SETTINGS VIEW ---------------- */
function SettingsView({
  settings,
  onRefresh,
}: {
  settings: ApiStoreSettings | null;
  onRefresh: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ApiStoreSettings>(
    settings || {
      storeName: "TOKO AKIFAH",
      tagline: "",
      address: "",
      regency: "",
      province: "",
      latitude: -3.8094139616844966,
      longitude: 119.76916398601881,
      whatsappNumber: "",
      openingTime: "07:00",
      closingTime: "21:00",
      openingHours: "Setiap hari, 07.00 – 21.00 WITA",
      heroImageUrl: null,
      qrisImageUrl: null,
      bankInfo: "",
      receiptFooter: "",
      lowStockThreshold: 5,
    }
  );

  const save = async () => {
    setSaving(true);
    try {
      await apiFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({
          ...form,
          openingHours: formatOpeningHours(form.openingTime, form.closingTime),
        }),
      });
      await onRefresh();
      showToast("Pengaturan disimpan.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menyimpan.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-5 max-w-[900px]">
      <div className="flex justify-between items-center">
        <h1 className="text-[24px] font-semibold">Pengaturan Toko</h1>
        <Button loading={saving} onClick={() => void save()}>
          <Save className="h-4 w-4" /> Simpan
        </Button>
      </div>
      <div className="rounded-[6px] border border-[var(--line)] bg-elevated p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label="Nama toko"
            value={form.storeName}
            onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))}
          />
          <TextField
            label="Nomor WhatsApp"
            value={form.whatsappNumber}
            onChange={(e) => setForm((f) => ({ ...f, whatsappNumber: e.target.value }))}
          />
          <Select
            label="Jam buka"
            searchable
            value={form.openingTime}
            onChange={(openingTime) => setForm((f) => ({ ...f, openingTime }))}
            options={TIME_OPTIONS}
          />
          <Select
            label="Jam tutup"
            searchable
            value={form.closingTime}
            onChange={(closingTime) => setForm((f) => ({ ...f, closingTime }))}
            options={TIME_OPTIONS}
          />
        </div>
        <TextAreaField
          label="Tagline"
          value={form.tagline}
          onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
        />
        <TextAreaField
          label="Info Transfer Bank"
          value={form.bankInfo || ""}
          onChange={(e) => setForm((f) => ({ ...f, bankInfo: e.target.value }))}
        />
        <TextAreaField
          label="Footer struk"
          value={form.receiptFooter}
          onChange={(e) => setForm((f) => ({ ...f, receiptFooter: e.target.value }))}
        />
      </div>
    </div>
  );
}

/* ---------------- RECEIPT DIALOG ---------------- */
function ReceiptDialog({
  tx,
  onClose,
  storeName,
  storeAddress,
  receiptFooter,
}: {
  tx: ApiTransaction | null;
  onClose: () => void;
  storeName: string;
  storeAddress: string;
  receiptFooter: string;
}) {
  if (!tx) return null;
  const waUrl = buildWaReceiptUrl({
    customerPhone: tx.customerPhone,
    storeName,
    invoiceNo: tx.invoiceNo,
    date: tx.createdAt,
    paymentMethod: paymentMethodLabel(tx.paymentMethod),
    totalAmount: tx.totalAmount,
    paidAmount: tx.paidAmount,
    changeAmount: tx.changeAmount,
    items: tx.items,
    footer: receiptFooter,
  });

  return (
    <Modal
      open
      onClose={onClose}
      title="Struk Transaksi"
      description={tx.invoiceNo}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Tutup</Button>
          <a href={waUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="subtle">
              <MessageCircle className="h-4 w-4" /> WA
            </Button>
          </a>
          <Button variant="primary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Cetak
          </Button>
        </>
      }
    >
      <div
        id="thermal-receipt-print"
        className="mx-auto max-w-[290px] bg-white text-black border border-[var(--line)] p-4 font-mono text-[12px]"
      >
        <p className="text-center font-bold">{storeName}</p>
        <p className="text-center text-[11px] text-neutral-600 mb-2">{storeAddress}</p>
        <div className="border-y border-dashed border-neutral-400 py-2 space-y-1">
          {tx.items.map((it) => (
            <div key={it.id} className="flex justify-between gap-2 tabular-nums">
              <span>{it.productName} x{it.qty}</span>
              <span>{formatRupiah(it.subtotal)}</span>
            </div>
          ))}
        </div>
        <div className="pt-2 space-y-0.5 tabular-nums font-bold flex justify-between">
          <span>TOTAL</span>
          <span>{formatRupiah(tx.totalAmount)}</span>
        </div>
        <p className="mt-2 text-center text-[11px] text-neutral-600">{receiptFooter}</p>
      </div>
    </Modal>
  );
}
