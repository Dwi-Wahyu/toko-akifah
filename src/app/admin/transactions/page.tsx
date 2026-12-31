import React from "react";
import { requireSession } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";
import { TransactionsClient } from "@/components/admin/TransactionsClient";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const session = await requireSession();
  const settings = await getStoreSettings();

  return (
    <TransactionsClient
      isOwner={session.role === "OWNER"}
      storeName={settings.storeName}
      storeAddress={settings.address}
      receiptFooter={settings.receiptFooter}
    />
  );
}
