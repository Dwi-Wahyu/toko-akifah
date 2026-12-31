import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(60),
  description: z.string().trim().max(240).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Nama produk minimal 2 karakter.").max(120),
  sku: z.string().trim().max(60).optional().nullable(),
  barcode: z.string().trim().max(60).optional().nullable(),
  categoryId: z.string().min(1, "Pilih kategori produk."),
  unit: z.string().trim().min(1, "Satuan wajib diisi.").max(24),
  costPrice: z.number().int().min(0, "Harga modal tidak boleh negatif."),
  sellPrice: z.number().int().min(1, "Harga jual harus lebih dari 0."),
  stock: z.number().int().min(0, "Stok tidak boleh negatif."),
  minStock: z.number().int().min(0, "Batas stok menipis tidak boleh negatif.").default(5),
  imageUrl: z.string().trim().optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().default(true),
  showOnLanding: z.boolean().default(true),
});

export const transactionCreateSchema = z.object({
  paymentMethod: z.enum(["CASH", "QRIS", "TRANSFER"]),
  paidAmount: z.number().int().min(0),
  customerName: z.string().trim().max(100).optional().nullable(),
  customerPhone: z.string().trim().max(30).optional().nullable(),
  note: z.string().trim().max(300).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.number().int().min(1, "Jumlah minimal 1."),
      })
    )
    .min(1, "Keranjang transaksi masih kosong."),
});

export const purchaseCreateSchema = z.object({
  supplierName: z.string().trim().max(120).optional().nullable(),
  purchasedAt: z.string().optional(),
  note: z.string().trim().max(400).optional().nullable(),
  receiptImageUrl: z.string().trim().optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.number().int().min(1, "Jumlah beli minimal 1."),
        unitCost: z.number().int().min(0, "Harga beli tidak boleh negatif."),
      })
    )
    .min(1, "Tambahkan minimal satu produk belanja."),
});

export const expenseCreateSchema = z.object({
  category: z.string().trim().min(2, "Pilih kategori pengeluaran.").max(60),
  title: z.string().trim().min(2, "Judul pengeluaran wajib diisi.").max(140),
  amount: z.number().int().min(1, "Nominal harus lebih dari 0."),
  spentAt: z.string().optional(),
  note: z.string().trim().max(400).optional().nullable(),
  receiptImageUrl: z.string().trim().optional().nullable(),
});

export const opnameCreateSchema = z.object({
  categoryId: z.string().optional().nullable(),
  note: z.string().trim().max(400).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        actualStock: z.number().int().min(0, "Stok fisik tidak boleh negatif."),
        reason: z.string().trim().max(200).optional().nullable(),
      })
    )
    .min(1, "Minimal satu produk harus diperiksa."),
});

export const settingsSchema = z.object({
  storeName: z.string().trim().min(2).max(100),
  tagline: z.string().trim().min(5).max(240),
  address: z.string().trim().min(3).max(200),
  regency: z.string().trim().min(2).max(100),
  province: z.string().trim().min(2).max(100),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  whatsappNumber: z.string().trim().min(8).max(20),
  openingTime: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, "Format jam buka harus JJ:MM."),
  closingTime: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, "Format jam tutup harus JJ:MM."),
  openingHours: z.string().trim().min(3).max(160).optional(),
  heroImageUrl: z.string().trim().optional().nullable(),
  qrisString: z.string().trim().max(2000).optional().nullable(),
  qrisImageUrl: z.string().trim().optional().nullable(),
  bankInfo: z.string().trim().max(300).optional().nullable(),
  receiptFooter: z.string().trim().max(200),
  lowStockThreshold: z.number().int().min(0).max(999),
});

export const userCreateSchema = z.object({
  name: z.string().trim().min(2, "Nama wajib diisi.").max(80),
  email: z.string().trim().email("Email tidak valid."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
  role: z.enum(["OWNER", "KASIR"]),
});

export const userUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(["OWNER", "KASIR"]).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(6, "Kata sandi minimal 6 karakter.").optional(),
});
