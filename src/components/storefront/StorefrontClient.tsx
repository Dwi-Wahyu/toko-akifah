"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  MapPin,
  Menu,
  MessageCircle,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  Drawer,
  EmptyState,
  NumberStepper,
  SearchField,
  Select,
  TextAreaField,
  TextField,
  useToast,
} from "@/components/ui";
import { buildWaOrderUrl, formatRupiah, normalizeWaPhone, stockStatusInfo } from "@/lib/format";

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

export interface PublicProduct {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  unit: string;
  sellPrice: number;
  stock: number;
  minStock: number;
  imageUrl: string | null;
  description: string | null;
}

export interface PublicSettings {
  storeName: string;
  tagline: string;
  address: string;
  regency: string;
  province: string;
  latitude: number;
  longitude: number;
  whatsappNumber: string;
  openingHours: string;
  heroImageUrl: string | null;
}

interface CartItem {
  productId: string;
  name: string;
  unit: string;
  price: number;
  imageUrl: string | null;
  qty: number;
}

const CART_STORAGE_KEY = "toko_akifah_wa_cart_v1";

function StoreMark({ inverse = false }: { inverse?: boolean }) {
  return (
    <span
      className={`inline-flex h-8 w-8 items-center justify-center rounded-[4px] border font-semibold text-sm tracking-tight shrink-0 ${
        inverse
          ? "border-inv-line bg-inv-surface text-inv-ink"
          : "border-[var(--line-strong)] bg-elevated text-accent"
      }`}
      aria-hidden="true"
    >
      TA
    </span>
  );
}

export function StorefrontClient({
  settings,
  categories,
  products,
}: {
  settings: PublicSettings;
  categories: PublicCategory[];
  products: PublicProduct[];
}) {
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // WA Checkout form state
  const [customerName, setCustomerName] = useState("");
  const [note, setNote] = useState("");
  const [nameError, setNameError] = useState("");

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(CART_STORAGE_KEY);
        if (saved) {
          setCart(JSON.parse(saved) as CartItem[]);
        }
      } catch {
        // ignore storage errors
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart, hydrated]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat =
        selectedCategory === "ALL" || p.categoryId === selectedCategory;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, search, selectedCategory]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) map.set(item.productId, item.qty);
    return map;
  }, [cart]);

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const totalPrice = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty * item.price, 0),
    [cart]
  );

  const addToCart = (product: PublicProduct) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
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
          price: product.sellPrice,
          imageUrl: product.imageUrl,
          qty: 1,
        },
      ];
    });
    showToast(`${product.name} ditambahkan ke keranjang.`, "success");
  };

  const updateQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, qty } : i))
    );
  };

  const handleCheckoutWa = () => {
    if (cart.length === 0) return;
    if (!customerName.trim()) {
      setNameError("Mohon isi nama Anda agar pesanan mudah disiapkan.");
      return;
    }
    setNameError("");
    const url = buildWaOrderUrl({
      storePhone: settings.whatsappNumber,
      storeName: settings.storeName,
      customerName: customerName.trim(),
      note,
      items: cart.map((i) => ({
        name: i.name,
        unit: i.unit,
        qty: i.qty,
        price: i.price,
      })),
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const mapsUrl = `https://www.google.com/maps?q=${settings.latitude},${settings.longitude}`;
  const mapsEmbedUrl = `https://maps.google.com/maps?q=${settings.latitude},${settings.longitude}&z=16&output=embed`;
  const directWaUrl = `https://wa.me/${normalizeWaPhone(settings.whatsappNumber)}?text=${encodeURIComponent(
    `Halo ${settings.storeName}, saya ingin menanyakan stok barang.`
  )}`;

  const categoryOptions = useMemo(
    () => [
      { value: "ALL", label: "Semua kategori" },
      ...categories.map((c) => ({ value: c.id, label: c.name })),
    ],
    [categories]
  );

  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      {/* Fixed Opaque Header */}
      <header className="sticky top-0 z-40 h-[72px] w-full bg-bg border-b border-[var(--line)]">
        <div className="wrap h-full flex items-center justify-between gap-4">
          <Link
            href="#top"
            className="flex items-center gap-2.5 text-ink no-underline group shrink-0"
          >
            <StoreMark />
            <span className="text-[18px] font-semibold tracking-[-0.02em]">
              {settings.storeName}
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7"
          >
            <a
              href="#katalog"
              className="text-[15px] font-medium text-ink/85 hover:text-ink transition-colors"
            >
              Katalog
            </a>
            <a
              href="#pilihan"
              className="text-[15px] font-medium text-ink/85 hover:text-ink transition-colors"
            >
              Etalase
            </a>
            <a
              href="#kunjungi"
              className="text-[15px] font-medium text-ink/85 hover:text-ink transition-colors"
            >
              Kunjungi
            </a>
            <Link
              href="/login"
              className="text-[15px] font-medium text-muted hover:text-ink transition-colors"
            >
              Masuk
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="primary"
              size="md"
              onClick={() => setCartOpen(true)}
              aria-label={`Buka keranjang pesanan (${totalItems} barang)`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Keranjang</span>
              <span className="tabular-nums inline-flex h-5 min-w-5 items-center justify-center rounded-[3px] bg-white/20 px-1 text-[12px] font-semibold">
                {totalItems}
              </span>
            </Button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
              aria-expanded={mobileMenuOpen}
              className="md:hidden h-11 w-11 rounded-[4px] border border-[var(--line-strong)] bg-elevated flex items-center justify-center text-ink cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav Sheet */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-x-0 top-[72px] bottom-0 bg-bg border-t border-[var(--line)] z-40 flex flex-col justify-between p-6">
            <nav className="flex flex-col divide-y divide-[var(--line)]">
              {[
                { href: "#katalog", label: "Katalog Produk" },
                { href: "#pilihan", label: "Etalase Harian" },
                { href: "#kunjungi", label: "Kunjungi Toko" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-4 text-xl font-medium text-ink"
                >
                  {item.label}
                </a>
              ))}
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-4 text-xl font-medium text-accent"
              >
                Masuk Kasir / Owner
              </Link>
            </nav>
            <div className="border-t border-[var(--line)] pt-4 text-sm text-muted space-y-1">
              <p className="font-medium text-ink">{settings.address}</p>
              <p>{settings.openingHours}</p>
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {/* HERO SECTION */}
        <section id="top" className="border-b border-[var(--line)] py-12 md:py-20">
          <div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 hero-enter flex flex-col items-start">
              <p className="text-[13px] font-medium text-muted mb-4">
                {settings.address} &middot; {settings.regency}
              </p>
              <h1 className="text-[36px] sm:text-[44px] lg:text-[50px] font-normal leading-[1.08] tracking-[-0.03em] text-ink">
                Belanja harian warga Tonrong Rijang, cukup pesan lewat WhatsApp.
              </h1>
              <p className="mt-5 text-[16px] leading-[1.6] text-muted max-w-[46ch]">
                {settings.tagline} Cek ketersediaan stok sembako, minuman, dan kebutuhan rumah lalu pesan lewat WhatsApp untuk langsung diambil di toko.
              </p>
              <p className="mt-4 inline-flex items-center gap-2 text-[14px] font-medium text-ink">
                <Clock className="h-4 w-4 text-accent shrink-0" />
                <span>{settings.openingHours}</span>
              </p>
              <div className="mt-8 flex flex-wrap gap-3 w-full sm:w-auto">
                <a href="#katalog" className="w-full sm:w-auto">
                  <Button variant="primary" size="lg" fullWidth>
                    Lihat katalog
                  </Button>
                </a>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto"
                >
                  <Button variant="secondary" size="lg" fullWidth>
                    <MapPin className="h-4 w-4" />
                    Buka lokasi
                  </Button>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 hero-enter">
              <div className="overflow-hidden bg-surface border border-[var(--line)] aspect-[16/10] w-full group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.heroImageUrl || "/images/hero-store.jpg"}
                  alt={`Suasana rak dan etalase ${settings.storeName}`}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ETALASE / AISLES BAND */}
        <section
          id="pilihan"
          className="bg-surface border-b border-[var(--line)] py-16 md:py-24"
        >
          <div className="wrap">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <h2 className="text-[28px] md:text-[34px] font-normal tracking-[-0.025em] leading-[1.15] text-ink max-w-[24ch]">
                Rak kebutuhan pokok, minuman, dan jajanan harian.
              </h2>
              <p className="text-[15px] text-muted max-w-[40ch]">
                Harga rapi mengikuti kasir toko. Pesanan WhatsApp langsung disiapkan dari etalase yang sama.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  title: "Sembako & dapur",
                  desc: "Beras pulen, minyak goreng, gula pasir, telur ayam, dan bumbu masak rumah tangga.",
                  image: "/images/staples.jpg",
                  alt: "Sembako harian berupa beras, telur, dan minyak goreng",
                  catMatch: "sembako",
                },
                {
                  title: "Minuman segar",
                  desc: "Air mineral botol maupun galon, teh kemasan, serta susu untuk stok di rumah.",
                  image: "/images/drinks.jpg",
                  alt: "Rak minuman botol tertata rapi",
                  catMatch: "minuman",
                },
                {
                  title: "Snack, kopi & teh",
                  desc: "Biskuit, keripik, wafer, kopi bubuk, dan teh celup untuk teman santai sore.",
                  image: "/images/snacks.jpg",
                  alt: "Aneka biskuit, keripik, dan kopi di rak kayu",
                  catMatch: "snack",
                },
              ].map((tile) => {
                const targetCat = categories.find((c) =>
                  c.slug.includes(tile.catMatch)
                );
                return (
                  <button
                    key={tile.title}
                    type="button"
                    onClick={() => {
                      if (targetCat) setSelectedCategory(targetCat.id);
                      document
                        .getElementById("katalog")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="group text-left flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                  >
                    <div className="overflow-hidden bg-bg border border-[var(--line)] aspect-[4/3] w-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={tile.image}
                        alt={tile.alt}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="pt-4 flex items-center justify-between gap-2">
                      <h3 className="text-[19px] font-medium text-ink">
                        {tile.title}
                      </h3>
                      <ArrowUpRight className="h-4.5 w-4.5 text-muted group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                    <p className="mt-1.5 text-[15px] text-muted leading-relaxed">
                      {tile.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* KATALOG PRODUK */}
        <section id="katalog" className="border-b border-[var(--line)] py-16 md:py-24">
          <div className="wrap">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div>
                <h2 className="text-[28px] md:text-[34px] font-normal tracking-[-0.025em] leading-[1.15] text-ink">
                  Katalog produk
                </h2>
                <p className="mt-2 text-[15px] text-muted">
                  Pilih barang ke keranjang, lalu kirim daftar pesanan langsung ke WhatsApp toko.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_220px] gap-3 w-full lg:w-auto lg:min-w-[500px]">
                <SearchField
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onClear={() => setSearch("")}
                  placeholder="Cari beras, minyak, kopi..."
                  aria-label="Cari produk"
                />
                <Select
                  value={selectedCategory}
                  onChange={setSelectedCategory}
                  options={categoryOptions}
                  placeholder="Semua kategori"
                  ariaLabel="Filter kategori produk"
                />
              </div>
            </div>

            {/* Horizontal category filter pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
              {categoryOptions.map((cat) => {
                const active = selectedCategory === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setSelectedCategory(cat.value)}
                    className={`px-3.5 h-9 rounded-[4px] border text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? "bg-ink text-bg border-ink"
                        : "bg-elevated text-ink border-[var(--line)] hover:bg-surface"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {filteredProducts.length === 0 ? (
              <EmptyState
                icon={<Package className="h-5 w-5" />}
                title="Produk belum ditemukan"
                description="Coba ganti kata kunci pencarian atau pilih kategori lain."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearch("");
                      setSelectedCategory("ALL");
                    }}
                  >
                    Tampilkan semua
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {filteredProducts.map((product) => {
                  const status = stockStatusInfo(product.stock, product.minStock);
                  const qtyInCart = cartQtyMap.get(product.id) || 0;
                  const outOfStock = status.key === "OUT";

                  return (
                    <article
                      key={product.id}
                      className="flex flex-col border border-[var(--line)] bg-elevated transition-transform duration-150 ease-out hover:-translate-y-[2px]"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-surface border-b border-[var(--line)] flex items-center justify-center">
                        {product.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-muted/65 p-4 text-center">
                            <Package className="h-8 w-8 mb-1.5 stroke-[1.5]" />
                            <span className="text-[12px] font-medium">
                              {product.categoryName}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-4 flex flex-col flex-1">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[12px] font-medium text-muted truncate">
                            {product.categoryName}
                          </span>
                          <Badge
                            tone={
                              status.key === "OK"
                                ? "success"
                                : status.key === "LOW"
                                  ? "warning"
                                  : "danger"
                            }
                          >
                            {status.label}
                          </Badge>
                        </div>

                        <h3 className="text-[16px] font-medium text-ink leading-snug line-clamp-2 min-h-[44px]">
                          {product.name}
                        </h3>

                        <div className="mt-3 pt-3 border-t border-[var(--line)] flex items-end justify-between gap-2">
                          <div>
                            <p className="text-[18px] font-semibold text-ink tabular-nums leading-tight">
                              {formatRupiah(product.sellPrice)}
                            </p>
                            <p className="text-[12px] text-muted mt-0.5">
                              per {product.unit}
                            </p>
                          </div>

                          {outOfStock ? (
                            <Button variant="subtle" size="sm" disabled>
                              Habis
                            </Button>
                          ) : qtyInCart > 0 ? (
                            <NumberStepper
                              size="sm"
                              value={qtyInCart}
                              min={0}
                              max={999}
                              ariaLabel={`Jumlah ${product.name}`}
                              onChange={(next) => updateQty(product.id, next)}
                            />
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => addToCart(product)}
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Tambah
                            </Button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* KUNJUNGI TOKO */}
        <section id="kunjungi" className="py-16 md:py-24 bg-bg">
          <div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6">
              <h2 className="text-[28px] md:text-[34px] font-normal tracking-[-0.025em] leading-[1.15] text-ink">
                Kunjungi langsung atau tanya stok lewat WhatsApp.
              </h2>
              <p className="mt-4 text-[16px] text-muted leading-relaxed max-w-[46ch]">
                Kami melayani belanja langsung di konter toko maupun pemesanan ringkas untuk warga sekitar Desa Tonrong Rijang.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a href={directWaUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="primary" size="lg">
                    <MessageCircle className="h-4.5 w-4.5" />
                    Chat WhatsApp
                  </Button>
                </a>
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="secondary" size="lg">
                    <MapPin className="h-4.5 w-4.5" />
                    Petunjuk arah
                  </Button>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 border-t lg:border-t-0 lg:border-l border-[var(--line)] pt-8 lg:pt-0 lg:pl-12">
              <dl className="divide-y divide-[var(--line)]">
                <div className="py-4 first:pt-0">
                  <dt className="text-[13px] font-medium text-muted">Alamat</dt>
                  <dd className="mt-1 text-[16px] font-medium text-ink">
                    {settings.address}, {settings.regency}, {settings.province}
                  </dd>
                </div>
                <div className="py-4">
                  <dt className="text-[13px] font-medium text-muted">Jam operasional</dt>
                  <dd className="mt-1 text-[16px] font-medium text-ink">
                    {settings.openingHours}
                  </dd>
                </div>
                <div className="py-4">
                  <dt className="text-[13px] font-medium text-muted">Pembayaran di toko</dt>
                  <dd className="mt-1 text-[16px] text-ink">
                    Tunai, QRIS, dan Transfer Bank
                  </dd>
                </div>
                <div className="py-4">
                  <dt className="text-[13px] font-medium text-muted">Koordinat lokasi</dt>
                  <dd className="mt-1 text-[14px] text-muted tabular-nums">
                    {settings.latitude.toFixed(6)}, {settings.longitude.toFixed(6)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      </main>

      {/* DARK CHOCOLATE FOOTER */}
      <footer className="bg-inv-bg text-inv-ink py-14 border-t border-inv-line">
        <div className="wrap">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-inv-line items-start">
            <div className="lg:col-span-4 space-y-6">
              <div>
                <div className="flex items-center gap-3">
                  <StoreMark inverse />
                  <span className="text-2xl font-medium tracking-[-0.02em]">
                    {settings.storeName}
                  </span>
                </div>
                <p className="mt-3 text-[15px] text-inv-muted max-w-[38ch]">
                  {settings.address}, {settings.regency}, {settings.province}.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-6 text-[15px]">
                <div className="space-y-2.5">
                  <p className="text-[13px] font-medium text-inv-muted mb-3">Navigasi</p>
                  <a href="#katalog" className="block text-inv-ink/90 hover:text-white">
                    Katalog produk
                  </a>
                  <a href="#pilihan" className="block text-inv-ink/90 hover:text-white">
                    Etalase harian
                  </a>
                  <a href="#kunjungi" className="block text-inv-ink/90 hover:text-white">
                    Kunjungi toko
                  </a>
                </div>

                <div className="space-y-2.5">
                  <p className="text-[13px] font-medium text-inv-muted mb-3">Pengelola</p>
                  <Link href="/login" className="block text-inv-ink/90 hover:text-white">
                    Masuk Kasir &amp; Admin
                  </Link>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-inv-ink/90 hover:text-white"
                  >
                    Buka Google Maps
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="overflow-hidden border border-inv-line bg-inv-surface w-full aspect-[16/9] sm:aspect-[21/9]">
                <iframe
                  title={`Peta lokasi ${settings.storeName}`}
                  src={mapsEmbedUrl}
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-inv-muted">
                <span className="tabular-nums">
                  {settings.latitude.toFixed(6)}, {settings.longitude.toFixed(6)}
                </span>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-inv-ink/90 hover:text-white transition-colors"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Buka petunjuk arah di Google Maps
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[13px] text-inv-muted">
            <p>&copy; {new Date().getFullYear()} {settings.storeName}. Desa Tonrong Rijang.</p>
            <p>{settings.openingHours}</p>
          </div>
        </div>
      </footer>

      {/* Floating mobile cart bar when items exist */}
      {totalItems > 0 && !cartOpen && (
        <div className="sm:hidden fixed bottom-4 inset-x-4 z-30">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => setCartOpen(true)}
            className="justify-between shadow-[0_12px_28px_rgba(42,29,23,0.28)]"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4.5 w-4.5" />
              {totalItems} barang
            </span>
            <span className="tabular-nums font-semibold">
              {formatRupiah(totalPrice)}
            </span>
          </Button>
        </div>
      )}

      {/* WHATSAPP CART DRAWER */}
      <Drawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title="Keranjang WhatsApp"
        subtitle={`${totalItems} barang dipilih`}
        footer={
          cart.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-base">
                <span className="text-muted">Total sementara</span>
                <span className="text-xl font-semibold text-ink tabular-nums">
                  {formatRupiah(totalPrice)}
                </span>
              </div>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={handleCheckoutWa}
              >
                <MessageCircle className="h-4.5 w-4.5" />
                Kirim pesanan ke WhatsApp
              </Button>
              <button
                type="button"
                onClick={() => setCart([])}
                className="w-full text-center text-[13px] text-muted hover:text-danger cursor-pointer"
              >
                Kosongkan keranjang
              </button>
            </div>
          ) : null
        }
      >
        {cart.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5" />}
            title="Keranjang masih kosong"
            description="Tambahkan produk dari katalog untuk membuat ringkasan pesanan WhatsApp."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setCartOpen(false);
                  document
                    .getElementById("katalog")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Jelajahi katalog
              </Button>
            }
          />
        ) : (
          <div className="space-y-6">
            <ul className="divide-y divide-[var(--line)]">
              {cart.map((item) => (
                <li key={item.productId} className="py-3.5 first:pt-0 flex gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-medium text-ink leading-snug">
                      {item.name}
                    </p>
                    <p className="text-[13px] text-muted tabular-nums mt-0.5">
                      {formatRupiah(item.price)} / {item.unit}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <NumberStepper
                        size="sm"
                        value={item.qty}
                        min={0}
                        ariaLabel={`Jumlah ${item.name}`}
                        onChange={(next) => updateQty(item.productId, next)}
                      />
                      <span className="text-[14px] font-semibold text-ink tabular-nums">
                        {formatRupiah(item.qty * item.price)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateQty(item.productId, 0)}
                    aria-label={`Hapus ${item.name}`}
                    className="h-8 w-8 rounded-[4px] flex items-center justify-center text-muted hover:text-danger hover:bg-[var(--danger-soft)] cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="border-t border-[var(--line)] pt-5 space-y-4">
              <div className="rounded-[4px] bg-surface border border-[var(--line)] px-3.5 py-2.5 text-[13px] text-muted">
                Pesanan disiapkan untuk <strong className="text-ink">diambil langsung di toko</strong> (tanpa pengantaran).
              </div>

              <TextField
                label="Nama pemesan"
                required
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (nameError) setNameError("");
                }}
                placeholder="Mis. Ibu Siti / Pak Rahman"
                error={nameError}
              />

              <TextAreaField
                label="Catatan tambahan (opsional)"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Mis. Tolong pilih telur yang besar"
              />
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
