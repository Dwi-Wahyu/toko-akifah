/**
 * IndexedDB offline store for AKIFAH MART.
 * - Stores read snapshots for all backoffice & POS entities.
 * - Stores a durable outbox mutation queue (POS_TRANSACTION, PURCHASE, EXPENSE, OPNAME).
 * - Falls back silently if IndexedDB is unavailable.
 */

export type SyncEntityType =
  | "POS_TRANSACTION"
  | "PURCHASE"
  | "EXPENSE"
  | "OPNAME";

export interface OutboxRecord {
  localId: string;
  type: SyncEntityType;
  label: string;
  refNo: string;
  amount?: number;
  createdAt: string;
  endpoint: string;
  method: "POST";
  payload: Record<string, unknown>;
  lastError?: string | null;
}

const DB_NAME = "toko_akifah_offline_db";
const DB_VERSION = 1;
const SNAPSHOT_STORE = "snapshots";
const OUTBOX_STORE = "outbox";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB tidak tersedia."));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) {
        db.createObjectStore(SNAPSHOT_STORE, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
        db.createObjectStore(OUTBOX_STORE, { keyPath: "localId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveSnapshot<T>(key: string, data: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SNAPSHOT_STORE, "readwrite");
      tx.objectStore(SNAPSHOT_STORE).put({
        key,
        data,
        updatedAt: new Date().toISOString(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // safe fallback
    try {
      window.localStorage.setItem(
        `akifah_snap_${key}`,
        JSON.stringify({ data, updatedAt: new Date().toISOString() })
      );
    } catch {
      // ignore quota errors
    }
  }
}

export async function readSnapshot<T>(key: string): Promise<{ data: T; updatedAt: string } | null> {
  try {
    const db = await openDb();
    const res = await new Promise<{ key: string; data: T; updatedAt: string } | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(SNAPSHOT_STORE, "readonly");
        const req = tx.objectStore(SNAPSHOT_STORE).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }
    );
    db.close();
    if (res) return { data: res.data, updatedAt: res.updatedAt };
  } catch {
    // fallback below
  }
  try {
    const raw = window.localStorage.getItem(`akifah_snap_${key}`);
    if (raw) return JSON.parse(raw) as { data: T; updatedAt: string };
  } catch {
    // ignore
  }
  return null;
}

export async function listOutbox(): Promise<OutboxRecord[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<OutboxRecord[]>((resolve, reject) => {
      const tx = db.transaction(OUTBOX_STORE, "readonly");
      const req = tx.objectStore(OUTBOX_STORE).getAll();
      req.onsuccess = () => resolve((req.result as OutboxRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function addOutbox(record: OutboxRecord): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(OUTBOX_STORE, "readwrite");
    tx.objectStore(OUTBOX_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function removeOutbox(localId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(OUTBOX_STORE, "readwrite");
    tx.objectStore(OUTBOX_STORE).delete(localId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function updateOutboxError(
  localId: string,
  lastError: string | null
): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(OUTBOX_STORE, "readwrite");
    const store = tx.objectStore(OUTBOX_STORE);
    const getReq = store.get(localId);
    getReq.onsuccess = () => {
      const row = getReq.result as OutboxRecord | undefined;
      if (row) {
        row.lastError = lastError;
        store.put(row);
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function pullAllSnapshots(): Promise<void> {
  // Single batched request replaces 7 parallel API calls to avoid exhausting DB connections
  try {
    const res = await fetch("/api/sync", { credentials: "same-origin" });
    if (!res.ok) return;
    const json = (await res.json()) as {
      settings?: unknown;
      categories?: unknown;
      products?: unknown;
      transactions?: unknown;
      purchases?: unknown;
      expenses?: unknown;
      opname?: unknown;
    };

    const tasks: Array<Promise<void>> = [];
    if (json.settings !== undefined) {
      tasks.push(saveSnapshot("settings", { settings: json.settings }));
    }
    if (json.categories !== undefined) {
      tasks.push(saveSnapshot("categories", { categories: json.categories }));
    }
    if (json.products !== undefined) {
      tasks.push(saveSnapshot("products", { products: json.products }));
    }
    if (json.transactions !== undefined) {
      tasks.push(
        saveSnapshot("transactions", { transactions: json.transactions })
      );
    }
    if (json.purchases !== undefined) {
      tasks.push(saveSnapshot("purchases", { purchases: json.purchases }));
    }
    if (json.expenses !== undefined) {
      tasks.push(saveSnapshot("expenses", { expenses: json.expenses }));
    }
    if (json.opname !== undefined) {
      tasks.push(saveSnapshot("opname", json.opname));
    }

    await Promise.all(tasks);
  } catch {
    // keep existing offline snapshots
  }
}
