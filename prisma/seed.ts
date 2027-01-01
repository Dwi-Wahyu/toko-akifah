import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, PaymentMethod, StockMovementType, UserRole } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth";
import { slugify } from "../src/lib/format";

import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to run seed.");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const CATEGORIES = [
  { name: "Sembako", description: "Beras, minyak goreng, gula, telur, dan bahan pokok harian.", sortOrder: 1 },
  { name: "Mi & Bahan Masak", description: "Mi instan, bumbu dapur, kecap, saus, dan penyedap.", sortOrder: 2 },
  { name: "Minuman", description: "Air mineral, teh botol, kopi siap minum, dan susu.", sortOrder: 3 },
  { name: "Snack & Biskuit", description: "Camilan ringan, kerupuk, biskuit, dan roti kemasan.", sortOrder: 4 },
  { name: "Kopi & Teh", description: "Kopi sachet, teh celup, dan minuman seduh hangat.", sortOrder: 5 },
  { name: "Perawatan & Mandi", description: "Sabun mandi, sampo, pasta gigi, dan kebutuhan harian.", sortOrder: 6 },
  { name: "Kebersihan Rumah", description: "Deterjen, sabun cuci piring, dan tisu.", sortOrder: 7 },
];

const PRODUCTS = [
  { name: "Beras Pulen Sidrap 5 kg", category: "Sembako", unit: "karung", costPrice: 68000, sellPrice: 74000, stock: 18, minStock: 5, sku: "SMB-001", barcode: "8991001000011", imageUrl: "/images/products/smb-001.jpg" },
  { name: "Minyak Goreng Kemasan 1 L", category: "Sembako", unit: "botol", costPrice: 16500, sellPrice: 19000, stock: 24, minStock: 6, sku: "SMB-002", barcode: "8991001000028", imageUrl: "/images/products/smb-002.jpg" },
  { name: "Gula Pasir Kristal 1 kg", category: "Sembako", unit: "bungkus", costPrice: 15500, sellPrice: 18000, stock: 20, minStock: 5, sku: "SMB-003", barcode: "8991001000035", imageUrl: "/images/products/smb-003.jpg" },
  { name: "Telur Ayam Ras (1 Rak / 30 btr)", category: "Sembako", unit: "rak", costPrice: 48000, sellPrice: 54000, stock: 8, minStock: 3, sku: "SMB-004", barcode: "8991001000042", imageUrl: "/images/products/smb-004.jpg" },
  { name: "Tepung Terigu Serbaguna 1 kg", category: "Sembako", unit: "bungkus", costPrice: 10500, sellPrice: 12500, stock: 16, minStock: 5, sku: "SMB-005", barcode: "8991001000059", imageUrl: "/images/products/smb-005.jpg" },
  { name: "Garam Dapur Beryodium 250 g", category: "Mi & Bahan Masak", unit: "bungkus", costPrice: 2500, sellPrice: 3500, stock: 30, minStock: 8, sku: "BMS-001", barcode: "8991002000018", imageUrl: "/images/products/bms-001.jpg" },
  { name: "Mi Instan Goreng", category: "Mi & Bahan Masak", unit: "bungkus", costPrice: 2700, sellPrice: 3500, stock: 60, minStock: 15, sku: "BMS-002", barcode: "8991002000025", imageUrl: "/images/products/bms-002.jpg" },
  { name: "Mi Instan Kuah Ayam", category: "Mi & Bahan Masak", unit: "bungkus", costPrice: 2600, sellPrice: 3500, stock: 45, minStock: 15, sku: "BMS-003", barcode: "8991002000032", imageUrl: "/images/products/bms-003.jpg" },
  { name: "Kecap Manis Botol 275 ml", category: "Mi & Bahan Masak", unit: "botol", costPrice: 11000, sellPrice: 13500, stock: 14, minStock: 4, sku: "BMS-004", barcode: "8991002000049", imageUrl: "/images/products/bms-004.jpg" },
  { name: "Saus Sambal Botol 335 ml", category: "Mi & Bahan Masak", unit: "botol", costPrice: 10500, sellPrice: 13000, stock: 4, minStock: 5, sku: "BMS-005", barcode: "8991002000056", imageUrl: "/images/products/bms-005.jpg" },
  { name: "Air Mineral 600 ml", category: "Minuman", unit: "botol", costPrice: 2400, sellPrice: 4000, stock: 48, minStock: 12, sku: "MNM-001", barcode: "8991003000015", imageUrl: "/images/products/mnm-001.jpg" },
  { name: "Teh Melati Botol 450 ml", category: "Minuman", unit: "botol", costPrice: 4200, sellPrice: 6000, stock: 28, minStock: 8, sku: "MNM-002", barcode: "8991003000022", imageUrl: "/images/products/mnm-002.jpg" },
  { name: "Susu UHT Cokelat 250 ml", category: "Minuman", unit: "kotak", costPrice: 4800, sellPrice: 6500, stock: 22, minStock: 6, sku: "MNM-003", barcode: "8991003000039", imageUrl: "/images/products/mnm-003.jpg" },
  { name: "Air Mineral Galon 19 L", category: "Minuman", unit: "galon", costPrice: 16000, sellPrice: 21000, stock: 3, minStock: 4, sku: "MNM-004", barcode: "8991003000046", imageUrl: "/images/products/mnm-004.jpg" },
  { name: "Biskuit Kelapa Kaleng", category: "Snack & Biskuit", unit: "bungkus", costPrice: 8000, sellPrice: 10500, stock: 16, minStock: 4, sku: "SNK-001", barcode: "8991004000012", imageUrl: "/images/products/snk-001.jpg" },
  { name: "Keripik Kentang Gurih 68 g", category: "Snack & Biskuit", unit: "bungkus", costPrice: 8500, sellPrice: 11000, stock: 14, minStock: 4, sku: "SNK-002", barcode: "8991004000029", imageUrl: "/images/products/snk-002.jpg" },
  { name: "Wafer Krim Cokelat", category: "Snack & Biskuit", unit: "bungkus", costPrice: 4500, sellPrice: 6000, stock: 0, minStock: 5, sku: "SNK-003", barcode: "8991004000036", imageUrl: "/images/products/snk-003.jpg" },
  { name: "Kopi Bubuk Toraja 165 g", category: "Kopi & Teh", unit: "bungkus", costPrice: 16000, sellPrice: 20000, stock: 15, minStock: 4, sku: "KPT-001", barcode: "8991005000019", imageUrl: "/images/products/kpt-001.jpg" },
  { name: "Teh Celup Isi 25", category: "Kopi & Teh", unit: "kotak", costPrice: 6200, sellPrice: 8500, stock: 18, minStock: 5, sku: "KPT-002", barcode: "8991005000026", imageUrl: "/images/products/kpt-002.jpg" },
  { name: "Sabun Mandi Batang", category: "Perawatan & Mandi", unit: "pcs", costPrice: 3500, sellPrice: 5000, stock: 26, minStock: 6, sku: "PRW-001", barcode: "8991006000016", imageUrl: "/images/products/prw-001.jpg" },
  { name: "Pasta Gigi Herbal 120 g", category: "Perawatan & Mandi", unit: "pcs", costPrice: 9500, sellPrice: 12500, stock: 12, minStock: 4, sku: "PRW-002", barcode: "8991006000023", imageUrl: "/images/products/prw-002.jpg" },
  { name: "Deterjen Bubuk 770 g", category: "Kebersihan Rumah", unit: "bungkus", costPrice: 18500, sellPrice: 22500, stock: 12, minStock: 4, sku: "KBR-001", barcode: "8991007000013", imageUrl: "/images/products/kbr-001.jpg" },
  { name: "Sabun Cuci Piring 755 ml", category: "Kebersihan Rumah", unit: "botol", costPrice: 13000, sellPrice: 16500, stock: 10, minStock: 4, sku: "KBR-002", barcode: "8991007000020", imageUrl: "/images/products/kbr-002.jpg" },
];

async function main() {
  console.log("Seeding TOKO AKIFAH database...");

  // Store settings
  await prisma.storeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      storeName: "TOKO AKIFAH",
      tagline: "Kebutuhan harian lengkap dan rapi untuk warga Desa Tonrong Rijang.",
      address: "Desa Tonrong Rijang, Kec. Baranti",
      regency: "Kab. Sidenreng Rappang",
      province: "Sulawesi Selatan",
      latitude: -3.8094139616844966,
      longitude: 119.76916398601881,
      whatsappNumber: "6281234567890",
      openingTime: "07:00",
      closingTime: "21:00",
      openingHours: "Setiap hari, 07.00 – 21.00 WITA",
      heroImageUrl: "/images/hero-store.jpg",
      qrisString: null,
      bankInfo: "Transfer Bank — silakan ubah nomor rekening di menu Pengaturan Toko.",
      receiptFooter: "Terima kasih sudah berbelanja di TOKO AKIFAH.",
      lowStockThreshold: 5,
    },
  });

  // Users
  const ownerEmail = process.env.SEED_OWNER_EMAIL || "owner@tokoakifah.local";
  const ownerPass = process.env.SEED_OWNER_PASSWORD;
  const kasirEmail = process.env.SEED_KASIR_EMAIL || "kasir@tokoakifah.local";
  const kasirPass = process.env.SEED_KASIR_PASSWORD;

  if (!ownerPass || !kasirPass) {
    throw new Error(
      "SEED_OWNER_PASSWORD and SEED_KASIR_PASSWORD must be set in .env before running seed."
    );
  }

  const owner = await prisma.user.upsert({
    where: { email: ownerEmail },
    update: {},
    create: {
      name: "Pemilik Toko Akifah",
      email: ownerEmail,
      passwordHash: hashPassword(ownerPass),
      role: UserRole.OWNER,
      isActive: true,
    },
  });

  const kasir = await prisma.user.upsert({
    where: { email: kasirEmail },
    update: {},
    create: {
      name: "Kasir Toko Akifah",
      email: kasirEmail,
      passwordHash: hashPassword(kasirPass),
      role: UserRole.KASIR,
      isActive: true,
    },
  });

  // Categories
  const catMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { name: cat.name },
      update: { sortOrder: cat.sortOrder, description: cat.description },
      create: {
        name: cat.name,
        slug: slugify(cat.name),
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
    });
    catMap.set(cat.name, record.id);
  }

  // Products
  const prodMap = new Map<string, { id: string; name: string; unit: string; costPrice: number; sellPrice: number; stock: number }>();
  for (const p of PRODUCTS) {
    const categoryId = catMap.get(p.category);
    if (!categoryId) continue;
    const record = await prisma.product.upsert({
      where: { slug: slugify(p.name) },
      update: {},
      create: {
        name: p.name,
        slug: slugify(p.name),
        sku: p.sku,
        barcode: p.barcode,
        categoryId,
        unit: p.unit,
        costPrice: p.costPrice,
        sellPrice: p.sellPrice,
        stock: p.stock,
        minStock: p.minStock,
        imageUrl: p.imageUrl ?? null,
        isActive: true,
        showOnLanding: true,
      },
    });
    prodMap.set(p.sku, {
      id: record.id,
      name: record.name,
      unit: record.unit,
      costPrice: record.costPrice,
      sellPrice: record.sellPrice,
      stock: record.stock,
    });
  }

  // Seed sample transactions, purchases, and expenses only if none exist yet
  const existingTx = await prisma.transaction.count();
  if (existingTx === 0) {
    const now = new Date();
    const samples: Array<{
      daysAgo: number;
      method: PaymentMethod;
      items: Array<{ sku: string; qty: number }>;
    }> = [
      { daysAgo: 5, method: PaymentMethod.CASH, items: [{ sku: "SMB-001", qty: 2 }, { sku: "SMB-002", qty: 2 }, { sku: "BMS-002", qty: 5 }] },
      { daysAgo: 4, method: PaymentMethod.QRIS, items: [{ sku: "SMB-004", qty: 1 }, { sku: "KPT-001", qty: 2 }, { sku: "MNM-001", qty: 4 }] },
      { daysAgo: 3, method: PaymentMethod.CASH, items: [{ sku: "SMB-003", qty: 3 }, { sku: "BMS-004", qty: 1 }, { sku: "SNK-001", qty: 2 }] },
      { daysAgo: 2, method: PaymentMethod.TRANSFER, items: [{ sku: "SMB-001", qty: 1 }, { sku: "KBR-001", qty: 2 }, { sku: "MNM-002", qty: 3 }] },
      { daysAgo: 1, method: PaymentMethod.CASH, items: [{ sku: "SMB-002", qty: 3 }, { sku: "MNM-003", qty: 4 }, { sku: "BMS-003", qty: 6 }] },
      { daysAgo: 0, method: PaymentMethod.QRIS, items: [{ sku: "SMB-004", qty: 1 }, { sku: "SNK-002", qty: 2 }, { sku: "KPT-002", qty: 2 }] },
      { daysAgo: 0, method: PaymentMethod.CASH, items: [{ sku: "BMS-002", qty: 4 }, { sku: "MNM-001", qty: 3 }, { sku: "PRW-001", qty: 2 }] },
    ];

    for (let i = 0; i < samples.length; i++) {
      const sample = samples[i];
      const dt = new Date(now.getTime() - sample.daysAgo * 86400000);
      const lineItems = sample.items
        .map((it) => {
          const p = prodMap.get(it.sku);
          if (!p) return null;
          return {
            productId: p.id,
            productName: p.name,
            unit: p.unit,
            qty: it.qty,
            unitPrice: p.sellPrice,
            costPrice: p.costPrice,
            subtotal: p.sellPrice * it.qty,
            totalCost: p.costPrice * it.qty,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      const totalAmount = lineItems.reduce((a, b) => a + b.subtotal, 0);
      const totalCost = lineItems.reduce((a, b) => a + b.totalCost, 0);
      const invoiceNo = `AKF-SEED-${String(i + 1).padStart(4, "0")}`;

      await prisma.transaction.create({
        data: {
          invoiceNo,
          cashierId: i % 2 === 0 ? kasir.id : owner.id,
          paymentMethod: sample.method,
          totalAmount,
          totalCost,
          paidAmount: sample.method === PaymentMethod.CASH ? Math.ceil(totalAmount / 10000) * 10000 : totalAmount,
          changeAmount: sample.method === PaymentMethod.CASH ? Math.ceil(totalAmount / 10000) * 10000 - totalAmount : 0,
          createdAt: dt,
          items: {
            create: lineItems.map((li) => ({
              productId: li.productId,
              productName: li.productName,
              unit: li.unit,
              qty: li.qty,
              unitPrice: li.unitPrice,
              costPrice: li.costPrice,
              subtotal: li.subtotal,
            })),
          },
        },
      });
    }

    // Sample stock purchase
    const beras = prodMap.get("SMB-001");
    const minyak = prodMap.get("SMB-002");
    if (beras && minyak) {
      await prisma.stockPurchase.create({
        data: {
          purchaseNo: "BLJ-SEED-0001",
          userId: owner.id,
          supplierName: "Agen Sembako Baranti",
          totalAmount: beras.costPrice * 10 + minyak.costPrice * 12,
          note: "Restok mingguan beras dan minyak goreng",
          purchasedAt: new Date(now.getTime() - 3 * 86400000),
          items: {
            create: [
              {
                productId: beras.id,
                productName: beras.name,
                unit: beras.unit,
                qty: 10,
                unitCost: beras.costPrice,
                subtotal: beras.costPrice * 10,
              },
              {
                productId: minyak.id,
                productName: minyak.name,
                unit: minyak.unit,
                qty: 12,
                unitCost: minyak.costPrice,
                subtotal: minyak.costPrice * 12,
              },
            ],
          },
        },
      });

      await prisma.stockMovement.createMany({
        data: [
          {
            productId: beras.id,
            userId: owner.id,
            type: StockMovementType.PURCHASE,
            qtyChange: 10,
            balanceAfter: beras.stock,
            referenceNo: "BLJ-SEED-0001",
            note: "Belanja stok mingguan",
            createdAt: new Date(now.getTime() - 3 * 86400000),
          },
          {
            productId: minyak.id,
            userId: owner.id,
            type: StockMovementType.PURCHASE,
            qtyChange: 12,
            balanceAfter: minyak.stock,
            referenceNo: "BLJ-SEED-0001",
            note: "Belanja stok mingguan",
            createdAt: new Date(now.getTime() - 3 * 86400000),
          },
        ],
      });
    }

    // Sample operational expenses
    await prisma.operationalExpense.createMany({
      data: [
        {
          userId: owner.id,
          category: "Plastik & Kemasan",
          title: "Beli kantong kresek & kertas struk",
          amount: 45000,
          spentAt: new Date(now.getTime() - 2 * 86400000),
        },
        {
          userId: owner.id,
          category: "Listrik & Air",
          title: "Token listrik toko",
          amount: 100000,
          spentAt: new Date(now.getTime() - 4 * 86400000),
        },
      ],
    });
  }

  console.log("Seed complete.");
  console.log(`Owner login: ${ownerEmail}`);
  console.log(`Kasir login: ${kasirEmail}`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
