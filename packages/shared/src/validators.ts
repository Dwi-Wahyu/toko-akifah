import * as yup from "yup";

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors: Record<string, string> };

export function safeValidate<T>(
  schema: yup.Schema<T>,
  input: unknown
): ValidationResult<T> {
  try {
    const data = schema.validateSync(input, {
      abortEarly: false,
      stripUnknown: true,
    }) as T;
    return { success: true, data };
  } catch (err) {
    if (err instanceof yup.ValidationError) {
      const fieldErrors: Record<string, string> = {};
      if (err.inner.length > 0) {
        for (const inner of err.inner) {
          if (inner.path && !fieldErrors[inner.path]) {
            fieldErrors[inner.path] = inner.message;
          }
        }
      } else if (err.path) {
        fieldErrors[err.path] = err.message;
      }
      const firstMessage =
        err.inner[0]?.message || err.message || "Data yang dikirim tidak valid.";
      return {
        success: false,
        error: firstMessage,
        fieldErrors,
      };
    }
    return {
      success: false,
      error: "Data yang dikirim tidak valid.",
      fieldErrors: {},
    };
  }
}

export function scrollToFirstFieldError(container?: ParentNode | null): void {
  if (typeof window === "undefined") return;
  window.requestAnimationFrame(() => {
    const root = container || document;
    const target = root.querySelector<HTMLElement>(
      '[data-field-error="true"], [aria-invalid="true"]'
    );
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    const focusable = target.matches("input, textarea, select, button")
      ? target
      : target.querySelector<HTMLElement>("input, textarea, select, button");
    focusable?.focus({ preventScroll: true });
  });
}

export const loginSchema = yup.object({
  email: yup
    .string()
    .trim()
    .email("Format email tidak valid.")
    .required("Email wajib diisi."),
  password: yup.string().min(1, "Kata sandi wajib diisi.").required("Kata sandi wajib diisi."),
});

export type LoginInput = yup.InferType<typeof loginSchema>;

export const categorySchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, "Nama kategori minimal 2 karakter.")
    .max(60)
    .required("Nama kategori wajib diisi."),
  description: yup.string().trim().max(240).nullable().optional(),
  sortOrder: yup
    .number()
    .integer()
    .min(0)
    .max(999)
    .default(0)
    .required(),
});

export type CategoryInput = yup.InferType<typeof categorySchema>;

export const productSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, "Nama produk minimal 2 karakter.")
    .max(120)
    .required("Nama produk wajib diisi."),
  sku: yup.string().trim().max(60).nullable().optional(),
  barcode: yup.string().trim().max(60).nullable().optional(),
  categoryId: yup.string().min(1, "Pilih kategori produk.").required("Pilih kategori produk."),
  unit: yup
    .string()
    .trim()
    .min(1, "Satuan wajib diisi.")
    .max(24)
    .required("Satuan wajib diisi."),
  costPrice: yup
    .number()
    .integer()
    .min(0, "Harga modal tidak boleh negatif.")
    .required(),
  sellPrice: yup
    .number()
    .integer()
    .min(1, "Harga jual harus lebih dari 0.")
    .required(),
  stock: yup
    .number()
    .integer()
    .min(0, "Stok tidak boleh negatif.")
    .required(),
  minStock: yup
    .number()
    .integer()
    .min(0, "Batas stok menipis tidak boleh negatif.")
    .default(5)
    .required(),
  imageUrl: yup.string().trim().nullable().optional(),
  description: yup.string().trim().max(500).nullable().optional(),
  isActive: yup.boolean().default(true).required(),
  showOnLanding: yup.boolean().default(true).required(),
});

export type ProductInput = yup.InferType<typeof productSchema>;

export const transactionCreateSchema = yup.object({
  paymentMethod: yup
    .mixed<"CASH" | "QRIS" | "TRANSFER">()
    .oneOf(["CASH", "QRIS", "TRANSFER"], "Metode pembayaran tidak valid.")
    .required(),
  paidAmount: yup.number().integer().min(0).required(),
  customerName: yup.string().trim().max(100).nullable().optional(),
  customerPhone: yup.string().trim().max(30).nullable().optional(),
  note: yup.string().trim().max(300).nullable().optional(),
  items: yup
    .array()
    .of(
      yup.object({
        productId: yup.string().min(1).required(),
        qty: yup.number().integer().min(1, "Jumlah minimal 1.").required(),
      })
    )
    .min(1, "Keranjang transaksi masih kosong.")
    .required("Keranjang transaksi masih kosong."),
});

export type TransactionCreateInput = yup.InferType<typeof transactionCreateSchema>;

export const purchaseCreateSchema = yup.object({
  supplierName: yup.string().trim().max(120).nullable().optional(),
  purchasedAt: yup.string().optional(),
  note: yup.string().trim().max(400).nullable().optional(),
  receiptImageUrl: yup.string().trim().nullable().optional(),
  items: yup
    .array()
    .of(
      yup.object({
        productId: yup.string().min(1).required(),
        qty: yup.number().integer().min(1, "Jumlah beli minimal 1.").required(),
        unitCost: yup
          .number()
          .integer()
          .min(0, "Harga beli tidak boleh negatif.")
          .required(),
      })
    )
    .min(1, "Tambahkan minimal satu produk belanja.")
    .required("Tambahkan minimal satu produk belanja."),
});

export type PurchaseCreateInput = yup.InferType<typeof purchaseCreateSchema>;

export const expenseCreateSchema = yup.object({
  category: yup
    .string()
    .trim()
    .min(2, "Pilih kategori pengeluaran.")
    .max(60)
    .required("Pilih kategori pengeluaran."),
  title: yup
    .string()
    .trim()
    .min(2, "Judul pengeluaran wajib diisi.")
    .max(140)
    .required("Judul pengeluaran wajib diisi."),
  amount: yup
    .number()
    .integer()
    .min(1, "Nominal harus lebih dari 0.")
    .required("Nominal wajib diisi."),
  spentAt: yup.string().optional(),
  note: yup.string().trim().max(400).nullable().optional(),
  receiptImageUrl: yup.string().trim().nullable().optional(),
});

export type ExpenseCreateInput = yup.InferType<typeof expenseCreateSchema>;

export const opnameCreateSchema = yup.object({
  categoryId: yup.string().nullable().optional(),
  note: yup.string().trim().max(400).nullable().optional(),
  items: yup
    .array()
    .of(
      yup.object({
        productId: yup.string().min(1).required(),
        actualStock: yup
          .number()
          .integer()
          .min(0, "Stok fisik tidak boleh negatif.")
          .required(),
        reason: yup.string().trim().max(200).nullable().optional(),
      })
    )
    .min(1, "Minimal satu produk harus diperiksa.")
    .required("Minimal satu produk harus diperiksa."),
});

export type OpnameCreateInput = yup.InferType<typeof opnameCreateSchema>;

export const settingsSchema = yup.object({
  storeName: yup.string().trim().min(2).max(100).required(),
  tagline: yup.string().trim().min(5).max(240).required(),
  address: yup.string().trim().min(3).max(200).required(),
  regency: yup.string().trim().min(2).max(100).required(),
  province: yup.string().trim().min(2).max(100).required(),
  latitude: yup.number().min(-90).max(90).required(),
  longitude: yup.number().min(-180).max(180).required(),
  whatsappNumber: yup.string().trim().min(8).max(20).required(),
  openingTime: yup
    .string()
    .trim()
    .matches(/^\d{2}:\d{2}$/, "Format jam buka harus JJ:MM.")
    .required(),
  closingTime: yup
    .string()
    .trim()
    .matches(/^\d{2}:\d{2}$/, "Format jam tutup harus JJ:MM.")
    .required(),
  openingHours: yup.string().trim().min(3).max(160).optional(),
  heroImageUrl: yup.string().trim().nullable().optional(),
  qrisImageUrl: yup.string().trim().nullable().optional(),
  bankInfo: yup.string().trim().max(300).nullable().optional(),
  receiptFooter: yup.string().trim().max(200).required(),
  lowStockThreshold: yup.number().integer().min(0).max(999).required(),
});

export type SettingsInput = yup.InferType<typeof settingsSchema>;

export const userCreateSchema = yup.object({
  name: yup.string().trim().min(2, "Nama wajib diisi.").max(80).required("Nama wajib diisi."),
  email: yup.string().trim().email("Email tidak valid.").required("Email wajib diisi."),
  password: yup
    .string()
    .min(6, "Kata sandi minimal 6 karakter.")
    .required("Kata sandi wajib diisi."),
  role: yup
    .mixed<"OWNER" | "KASIR">()
    .oneOf(["OWNER", "KASIR"])
    .required(),
});

export type UserCreateInput = yup.InferType<typeof userCreateSchema>;

export const userUpdateSchema = yup.object({
  name: yup.string().trim().min(2).max(80).optional(),
  role: yup.mixed<"OWNER" | "KASIR">().oneOf(["OWNER", "KASIR"]).optional(),
  isActive: yup.boolean().optional(),
  password: yup.string().min(6, "Kata sandi minimal 6 karakter.").optional(),
});

export type UserUpdateInput = yup.InferType<typeof userUpdateSchema>;
