"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Download,
  Printer,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Badge,
  Button,
  DatePicker,
  SegmentedTabs,
  useToast,
} from "@/components/ui";
import {
  formatDateInputValue,
  formatNumber,
  formatRupiah,
  paymentMethodLabel,
} from "@/lib/format";
import { readSnapshot, saveSnapshot } from "@/lib/offline-store";

interface DashboardData {
  range: { from: string; to: string };
  summary: {
    revenue: number;
    totalCost: number;
    grossProfit: number;
    totalPurchases: number;
    totalExpenses: number;
    netEstimate: number;
    transactionCount: number;
    avgOrderValue: number;
    activeProducts: number;
    lowStockCount: number;
  };
  daily: Array<{
    date: string;
    omzet: number;
    belanja: number;
    beban: number;
    laba: number;
  }>;
  netProfitWeekly?: Array<{
    label: string;
    labaBersih: number;
    labaKotor: number;
    beban: number;
  }>;
  netProfitMonthly?: Array<{
    label: string;
    labaBersih: number;
    labaKotor: number;
    beban: number;
  }>;
  paymentBreakdown: Array<{ method: string; total: number; count: number }>;
  topProducts: Array<{
    productId: string;
    name: string;
    unit: string;
    qty: number;
    revenue: number;
  }>;
  lowStockProducts: Array<{
    id: string;
    name: string;
    categoryName: string;
    stock: number;
    minStock: number;
    unit: string;
  }>;
}

type Preset = "TODAY" | "7D" | "MONTH" | "CUSTOM";

function shortDayLabel(iso: string) {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

export function DashboardClient() {
  const { showToast } = useToast();
  const now = new Date();
  const todayIso = formatDateInputValue(now);
  const weekAgoIso = formatDateInputValue(new Date(now.getTime() - 6 * 86400000));

  const [preset, setPreset] = useState<Preset>("7D");
  const [from, setFrom] = useState(weekAgoIso);
  const [to, setTo] = useState(todayIso);
  const [profitPeriod, setProfitPeriod] = useState<"WEEKLY" | "MONTHLY">("WEEKLY");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (f: string, t: string) => {
      try {
        setLoading(true);
        const res = await fetch(`/api/dashboard?from=${f}&to=${t}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Gagal memuat dashboard.");
        setData(json as DashboardData);
        await saveSnapshot(`dashboard_${f}_${t}`, json);
      } catch (err) {
        const cached = await readSnapshot<DashboardData>(`dashboard_${f}_${t}`);
        if (cached) {
          setData(cached.data);
          showToast("Menampilkan data dashboard tersimpan (offline).", "info");
        } else {
          showToast(
            err instanceof Error ? err.message : "Gagal memuat laporan.",
            "error"
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    let active = true;
    const fetchInitial = async () => {
      try {
        const res = await fetch(`/api/dashboard?from=${from}&to=${to}`);
        const json = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(json.error || "Gagal memuat dashboard.");
        setData(json as DashboardData);
        await saveSnapshot(`dashboard_${from}_${to}`, json);
      } catch (err) {
        if (!active) return;
        const cached = await readSnapshot<DashboardData>(`dashboard_${from}_${to}`);
        if (cached) {
          setData(cached.data);
        } else {
          showToast(
            err instanceof Error ? err.message : "Gagal memuat laporan.",
            "error"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchInitial();
    return () => {
      active = false;
    };
  }, [from, to, showToast]);

  const applyPreset = (next: Preset) => {
    setPreset(next);
    const today = new Date();
    const tStr = formatDateInputValue(today);
    if (next === "TODAY") {
      setFrom(tStr);
      setTo(tStr);
    } else if (next === "7D") {
      setFrom(formatDateInputValue(new Date(today.getTime() - 6 * 86400000)));
      setTo(tStr);
    } else if (next === "MONTH") {
      const first = new Date(today.getFullYear(), today.getMonth(), 1);
      setFrom(formatDateInputValue(first));
      setTo(tStr);
    }
  };

  const summary = data?.summary;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1400px]">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-ink">
            Dashboard Revenue
          </h1>
          <p className="text-sm text-muted mt-1">
            Ringkasan omzet penjualan, estimasi laba kotor (moving average), belanja stok, dan beban operasional.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/export?type=transactions&from=${from}&to=${to}`}
            className="inline-flex"
          >
            <Button variant="secondary" size="sm">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </a>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            Cetak
          </Button>
          <Button
            variant="subtle"
            size="sm"
            onClick={() => void load(from, to)}
            loading={loading}
          >
            <RefreshCw className="h-4 w-4" />
            Muat ulang
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-end gap-3 justify-between">
        <SegmentedTabs
          value={preset}
          onChange={applyPreset}
          options={[
            { value: "TODAY", label: "Hari ini" },
            { value: "7D", label: "7 hari" },
            { value: "MONTH", label: "Bulan ini" },
            { value: "CUSTOM", label: "Kustom" },
          ]}
        />

        <div className="grid grid-cols-2 gap-2.5 w-full lg:w-[340px]">
          <DatePicker
            value={from}
            onChange={(val) => {
              setPreset("CUSTOM");
              setFrom(val);
            }}
          />
          <DatePicker
            value={to}
            align="right"
            onChange={(val) => {
              setPreset("CUSTOM");
              setTo(val);
            }}
          />
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-muted">Total omzet</p>
            <span className="h-9 w-9 rounded-[6px] bg-surface border border-[var(--line)] flex items-center justify-center text-ink shrink-0">
              <Banknote className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="mt-2 text-[28px] font-semibold tracking-[-0.02em] text-ink tabular-nums">
            {summary ? formatRupiah(summary.revenue) : "—"}
          </p>
          <p className="mt-1.5 text-[13px] text-muted tabular-nums">
            {summary ? `${formatNumber(summary.transactionCount)} transaksi · rata-rata ${formatRupiah(summary.avgOrderValue)}` : "Memuat..."}
          </p>
        </div>

        <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-muted">Estimasi laba kotor</p>
            <span className="h-9 w-9 rounded-[6px] bg-accent-soft flex items-center justify-center text-accent shrink-0">
              <TrendingUp className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="mt-2 text-[28px] font-semibold tracking-[-0.02em] text-accent tabular-nums">
            {summary ? formatRupiah(summary.grossProfit) : "—"}
          </p>
          <p className="mt-1.5 text-[13px] text-muted tabular-nums">
            {summary ? `HPP terjual ${formatRupiah(summary.totalCost)}` : "Memuat..."}
          </p>
        </div>

        <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-muted">Belanja stok</p>
            <span className="h-9 w-9 rounded-[6px] bg-surface border border-[var(--line)] flex items-center justify-center text-ink shrink-0">
              <ShoppingBag className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="mt-2 text-[28px] font-semibold tracking-[-0.02em] text-ink tabular-nums">
            {summary ? formatRupiah(summary.totalPurchases) : "—"}
          </p>
          <p className="mt-1.5 text-[13px] text-muted tabular-nums">
            {summary ? `Beban operasional ${formatRupiah(summary.totalExpenses)}` : "Memuat..."}
          </p>
        </div>

        <div className="rounded-[6px] bg-inv-bg text-inv-ink border border-inv-line p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-inv-muted">Estimasi laba bersih</p>
            <span className="h-9 w-9 rounded-[6px] bg-white/10 flex items-center justify-center text-inv-ink shrink-0">
              <Wallet className="h-4.5 w-4.5" />
            </span>
          </div>
          <p className="mt-2 text-[28px] font-semibold tracking-[-0.02em] tabular-nums">
            {summary ? formatRupiah(summary.netEstimate) : "—"}
          </p>
          <p className="mt-1.5 text-[13px] text-inv-muted tabular-nums">
            Laba kotor dikurangi beban operasional
          </p>
        </div>
      </div>

      {/* Net Profit Line Chart */}
      <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[16px] font-semibold text-ink">
              Tren Laba Bersih
            </h2>
            <p className="text-[13px] text-muted">
              {profitPeriod === "WEEKLY"
                ? "8 minggu terakhir (laba kotor dikurangi beban operasional)"
                : "6 bulan terakhir (laba kotor dikurangi beban operasional)"}
            </p>
          </div>
          <SegmentedTabs
            value={profitPeriod}
            onChange={setProfitPeriod}
            options={[
              { value: "WEEKLY", label: "Per minggu" },
              { value: "MONTHLY", label: "Per bulan" },
            ]}
          />
        </div>
        <div className="h-[260px] w-full">
          {(profitPeriod === "WEEKLY"
            ? data?.netProfitWeekly
            : data?.netProfitMonthly
          )?.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={
                  profitPeriod === "WEEKLY"
                    ? data?.netProfitWeekly
                    : data?.netProfitMonthly
                }
                margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(27,32,48,0.1)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#565a66", fontSize: 12 }}
                  axisLine={{ stroke: "rgba(27,32,48,0.2)" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#565a66", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    Math.abs(v) >= 1000000
                      ? `${(v / 1000000).toFixed(1)}jt`
                      : Math.abs(v) >= 1000
                        ? `${Math.round(v / 1000)}rb`
                        : String(v)
                  }
                />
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
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Line
                  type="monotone"
                  dataKey="labaBersih"
                  name="Laba Bersih"
                  stroke="#2456a6"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#2456a6" }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="beban"
                  name="Beban Ops"
                  stroke="#a86a00"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  dot={{ r: 2.5, fill: "#a86a00" }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-muted">
              {loading ? "Memuat grafik..." : "Belum ada data laba bersih."}
            </div>
          )}
        </div>
      </div>

      {/* Main Chart + Payment Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 rounded-[6px] bg-elevated border border-[var(--line)] p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[16px] font-semibold text-ink">
                Grafik Omzet, Belanja &amp; Beban
              </h2>
              <p className="text-[13px] text-muted">
                Perbandingan arus harian periode {from} s.d. {to}
              </p>
            </div>
          </div>

          <div className="h-[300px] w-full">
            {data && data.daily.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.daily.map((d) => ({
                    ...d,
                    label: shortDayLabel(d.date),
                  }))}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(27,32,48,0.1)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "#565a66", fontSize: 12 }}
                    axisLine={{ stroke: "rgba(27,32,48,0.2)" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#565a66", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      v >= 1000000
                        ? `${(v / 1000000).toFixed(1)}jt`
                        : v >= 1000
                          ? `${Math.round(v / 1000)}rb`
                          : String(v)
                    }
                  />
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
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="omzet" name="Omzet" fill="#2456a6" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="belanja" name="Belanja Stok" fill="#1b2030" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="beban" name="Beban Ops" fill="#a86a00" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted">
                {loading ? "Memuat grafik..." : "Belum ada data pada rentang ini."}
              </div>
            )}
          </div>
        </div>

        <div className="xl:col-span-4 rounded-[6px] bg-elevated border border-[var(--line)] p-5 flex flex-col">
          <h2 className="text-[16px] font-semibold text-ink mb-1">
            Metode pembayaran
          </h2>
          <p className="text-[13px] text-muted mb-4">
            Sebaran nominal transaksi pada periode ini
          </p>

          <div className="space-y-3 flex-1">
            {data && data.paymentBreakdown.length > 0 ? (
              data.paymentBreakdown.map((pm) => {
                const pct =
                  summary && summary.revenue > 0
                    ? Math.round((pm.total / summary.revenue) * 100)
                    : 0;
                return (
                  <div key={pm.method} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-ink">
                        {paymentMethodLabel(pm.method)}
                      </span>
                      <span className="tabular-nums text-muted">
                        {pm.count} trx &middot; {pct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-surface overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[14px] font-semibold text-ink tabular-nums">
                      {formatRupiah(pm.total)}
                    </p>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-muted py-6 text-center">
                Belum ada transaksi pada rentang ini.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom: Top Products & Low Stock Alert */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[16px] font-semibold text-ink">Produk terlaris</h2>
            <Link
              href="/admin/transactions"
              className="text-[13px] font-medium text-accent hover:underline inline-flex items-center gap-1"
            >
              Lihat transaksi <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data && data.topProducts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-left text-[12px] text-muted">
                    <th className="pb-2 font-medium">Produk</th>
                    <th className="pb-2 font-medium text-right">Terjual</th>
                    <th className="pb-2 font-medium text-right">Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {data.topProducts.map((tp) => (
                    <tr key={tp.productId}>
                      <td className="py-2.5 font-medium text-ink">{tp.name}</td>
                      <td className="py-2.5 text-right tabular-nums text-muted">
                        {tp.qty} {tp.unit}
                      </td>
                      <td className="py-2.5 text-right tabular-nums font-semibold text-ink">
                        {formatRupiah(tp.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted py-6 text-center">
              Belum ada penjualan produk pada rentang ini.
            </p>
          )}
        </div>

        <div className="rounded-[6px] bg-elevated border border-[var(--line)] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[16px] font-semibold text-ink flex items-center gap-2">
              <AlertTriangle className="h-4.5 w-4.5 text-warning" />
              Peringatan stok menipis
            </h2>
            <Link
              href="/admin/purchases"
              className="text-[13px] font-medium text-accent hover:underline inline-flex items-center gap-1"
            >
              Catat belanja <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data && data.lowStockProducts.length > 0 ? (
            <ul className="divide-y divide-[var(--line)]">
              {data.lowStockProducts.map((lp) => (
                <li
                  key={lp.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-ink truncate">{lp.name}</p>
                    <p className="text-[12px] text-muted">{lp.categoryName}</p>
                  </div>
                  <Badge tone={lp.stock <= 0 ? "danger" : "warning"}>
                    Sisa {lp.stock} {lp.unit}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted py-6 text-center">
              Semua stok produk berada di atas batas minimum.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
