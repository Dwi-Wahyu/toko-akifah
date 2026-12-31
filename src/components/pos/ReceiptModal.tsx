"use client";

import React from "react";
import { MessageCircle, Printer } from "lucide-react";
import { Button, Modal } from "@/components/ui";
import {
  buildWaReceiptUrl,
  formatDateID,
  formatRupiah,
  paymentMethodLabel,
} from "@/lib/format";

export interface ReceiptTransaction {
  id: string;
  invoiceNo: string;
  createdAt: string;
  paymentMethod: string;
  totalAmount: number;
  paidAmount: number;
  changeAmount: number;
  customerName?: string | null;
  customerPhone?: string | null;
  cashier?: { name: string } | null;
  items: Array<{
    id: string;
    productName: string;
    unit: string;
    qty: number;
    unitPrice: number;
    subtotal: number;
  }>;
}

export function ReceiptModal({
  open,
  onClose,
  transaction,
  storeName,
  storeAddress,
  receiptFooter,
}: {
  open: boolean;
  onClose: () => void;
  transaction: ReceiptTransaction | null;
  storeName: string;
  storeAddress: string;
  receiptFooter: string;
}) {
  if (!transaction) return null;

  const waUrl = buildWaReceiptUrl({
    customerPhone: transaction.customerPhone,
    storeName,
    invoiceNo: transaction.invoiceNo,
    date: transaction.createdAt,
    paymentMethod: paymentMethodLabel(transaction.paymentMethod),
    totalAmount: transaction.totalAmount,
    paidAmount: transaction.paidAmount,
    changeAmount: transaction.changeAmount,
    items: transaction.items,
    footer: receiptFooter,
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Struk Transaksi"
      description={transaction.invoiceNo}
      size="sm"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2 w-full">
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          <a href={waUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="subtle">
              <MessageCircle className="h-4 w-4" />
              Kirim WA
            </Button>
          </a>
          <Button variant="primary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Cetak struk
          </Button>
        </div>
      }
    >
      <div
        id="thermal-receipt-print"
        className="mx-auto max-w-[300px] bg-white text-[#1a1a1a] border border-[var(--line)] rounded-[4px] p-4 font-mono text-[12px] leading-relaxed"
      >
        <div className="text-center border-b border-dashed border-neutral-400 pb-2.5 mb-2.5">
          <p className="font-bold text-[14px] tracking-wide">{storeName}</p>
          <p className="text-[11px] text-neutral-600">{storeAddress}</p>
        </div>

        <div className="space-y-0.5 text-[11px] border-b border-dashed border-neutral-400 pb-2.5 mb-2.5">
          <div className="flex justify-between">
            <span>No</span>
            <span>{transaction.invoiceNo}</span>
          </div>
          <div className="flex justify-between">
            <span>Waktu</span>
            <span>{formatDateID(transaction.createdAt, true)}</span>
          </div>
          {transaction.cashier?.name && (
            <div className="flex justify-between">
              <span>Kasir</span>
              <span>{transaction.cashier.name}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Metode</span>
            <span>{paymentMethodLabel(transaction.paymentMethod)}</span>
          </div>
          {transaction.customerName && (
            <div className="flex justify-between">
              <span>Pelanggan</span>
              <span>{transaction.customerName}</span>
            </div>
          )}
        </div>

        <div className="space-y-1.5 border-b border-dashed border-neutral-400 pb-2.5 mb-2.5">
          {transaction.items.map((item) => (
            <div key={item.id}>
              <p className="font-medium leading-tight">{item.productName}</p>
              <div className="flex justify-between text-[11px] tabular-nums">
                <span>
                  {item.qty} {item.unit} x {formatRupiah(item.unitPrice)}
                </span>
                <span>{formatRupiah(item.subtotal)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-0.5 tabular-nums text-[12px]">
          <div className="flex justify-between font-bold text-[13px]">
            <span>TOTAL</span>
            <span>{formatRupiah(transaction.totalAmount)}</span>
          </div>
          <div className="flex justify-between">
            <span>Bayar</span>
            <span>{formatRupiah(transaction.paidAmount)}</span>
          </div>
          {transaction.paymentMethod === "CASH" && (
            <div className="flex justify-between">
              <span>Kembali</span>
              <span>{formatRupiah(transaction.changeAmount)}</span>
            </div>
          )}
        </div>

        <p className="mt-3 pt-2.5 border-t border-dashed border-neutral-400 text-center text-[11px] text-neutral-600">
          {receiptFooter}
        </p>
      </div>
    </Modal>
  );
}
