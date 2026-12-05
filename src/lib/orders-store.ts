import fs from "node:fs/promises";
import path from "node:path";
import { OrderRecord, OrderStatus } from "@/lib/whatsapp";

const ORDERS_DIR = path.join(process.cwd(), "data");
const ORDERS_FILE = path.join(ORDERS_DIR, "orders.json");
const PROOFS_DIR = path.join(ORDERS_DIR, "proofs");

export async function readOrders(): Promise<OrderRecord[]> {
  try {
    const raw = await fs.readFile(ORDERS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((o) => ({
      ...o,
      status: o.status || "pending",
      codFeePkr: typeof o.codFeePkr === "number" ? o.codFeePkr : 0,
      totalPkr:
        typeof o.totalPkr === "number"
          ? o.totalPkr
          : (o.subtotalPkr || 0) + (o.codFeePkr || 0),
      paymentStatus: o.paymentStatus || "cod_due",
      customerDecision: o.customerDecision || "awaiting",
    }));
  } catch {
    return [];
  }
}

async function writeOrders(orders: OrderRecord[]): Promise<void> {
  await fs.mkdir(ORDERS_DIR, { recursive: true });
  await fs.writeFile(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf8");
}

export async function saveOrder(order: OrderRecord): Promise<void> {
  try {
    const existing = await readOrders();
    existing.unshift(order);
    await writeOrders(existing);
  } catch (err) {
    console.warn("[MANVOR Order Store] Could not write orders.json:", err);
  }
}

export async function findOrderById(id: string): Promise<OrderRecord | null> {
  const existing = await readOrders();
  return existing.find((o) => o.id === id) || null;
}

export async function findOrderByTransactionRef(
  tid: string
): Promise<OrderRecord | null> {
  const existing = await readOrders();
  const norm = tid.trim().toUpperCase();
  return (
    existing.find(
      (o) =>
        o.transactionRef &&
        o.transactionRef.trim().toUpperCase() === norm &&
        o.status !== "cancelled" &&
        o.paymentStatus !== "failed"
    ) || null
  );
}

export async function updateOrder(
  id: string,
  patch: Partial<OrderRecord>
): Promise<OrderRecord | null> {
  const existing = await readOrders();
  const idx = existing.findIndex((o) => o.id === id);
  if (idx === -1) return null;
  existing[idx] = { ...existing[idx], ...patch };
  await writeOrders(existing);
  return existing[idx];
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<OrderRecord | null> {
  return updateOrder(id, { status });
}

export async function deleteOrder(id: string): Promise<boolean> {
  const existing = await readOrders();
  const filtered = existing.filter((o) => o.id !== id);
  if (filtered.length === existing.length) return false;
  await writeOrders(filtered);
  try {
    await fs.unlink(path.join(PROOFS_DIR, `${id}.jpg`));
  } catch {
    // Ignore if no proof file existed
  }
  return true;
}

export async function savePaymentProof(
  orderId: string,
  dataUrl: string
): Promise<boolean> {
  const match = dataUrl.match(
    /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) return false;
  const buf = Buffer.from(match[2], "base64");
  if (buf.length === 0 || buf.length > 2 * 1024 * 1024) {
    return false;
  }
  await fs.mkdir(PROOFS_DIR, { recursive: true });
  await fs.writeFile(path.join(PROOFS_DIR, `${orderId}.jpg`), buf);
  return true;
}

export async function readPaymentProof(orderId: string): Promise<Buffer | null> {
  try {
    return await fs.readFile(path.join(PROOFS_DIR, `${orderId}.jpg`));
  } catch {
    return null;
  }
}
