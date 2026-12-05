import fs from "node:fs/promises";
import path from "node:path";
import { OrderRecord, OrderStatus } from "@/lib/whatsapp";

const ORDERS_DIR = path.join(process.cwd(), "data");
const ORDERS_FILE = path.join(ORDERS_DIR, "orders.json");
const PROOFS_DIR = path.join(ORDERS_DIR, "proofs");

const REDIS_ORDERS_KEY = "manvor:orders";
const REDIS_PROOF_PREFIX = "manvor:proof:";

function getRedisCreds(): { url: string; token: string } | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ""
  )
    .trim()
    .replace(/\/$/, "");
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ""
  ).trim();

  if (!url || !token) return null;
  return { url, token };
}

export function getStorageStatus(): {
  mode: "redis" | "local-fs";
  isVercelWithoutDb: boolean;
} {
  const hasRedis = Boolean(getRedisCreds());
  const onVercel = Boolean(process.env.VERCEL);
  return {
    mode: hasRedis ? "redis" : "local-fs",
    isVercelWithoutDb: onVercel && !hasRedis,
  };
}

async function redisCommand<T = unknown>(
  args: (string | number)[]
): Promise<T | null> {
  const creds = getRedisCreds();
  if (!creds) return null;

  const res = await fetch(creds.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${creds.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Redis error ${res.status}: ${text}`);
  }

  const data = (await res.json()) as { result?: T };
  return data.result ?? null;
}

function normalizeOrders(parsed: unknown): OrderRecord[] {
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
}

export async function readOrders(): Promise<OrderRecord[]> {
  if (getRedisCreds()) {
    try {
      const raw = await redisCommand<string>(["GET", REDIS_ORDERS_KEY]);
      if (!raw) return [];
      return normalizeOrders(JSON.parse(raw));
    } catch (err) {
      console.error("[MANVOR Redis readOrders Error]", err);
      return [];
    }
  }

  try {
    const raw = await fs.readFile(ORDERS_FILE, "utf8");
    return normalizeOrders(JSON.parse(raw));
  } catch {
    return [];
  }
}

async function writeOrders(orders: OrderRecord[]): Promise<void> {
  if (getRedisCreds()) {
    await redisCommand(["SET", REDIS_ORDERS_KEY, JSON.stringify(orders)]);
    return;
  }

  await fs.mkdir(ORDERS_DIR, { recursive: true });
  await fs.writeFile(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf8");
}

export async function saveOrder(order: OrderRecord): Promise<void> {
  try {
    const existing = await readOrders();
    existing.unshift(order);
    await writeOrders(existing);
  } catch (err) {
    console.warn("[MANVOR Order Store] Could not persist order:", err);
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

  if (getRedisCreds()) {
    try {
      await redisCommand(["DEL", `${REDIS_PROOF_PREFIX}${id}`]);
    } catch {
      // Ignore cleanup errors
    }
  } else {
    try {
      await fs.unlink(path.join(PROOFS_DIR, `${id}.jpg`));
    } catch {
      // Ignore if no proof file existed
    }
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

  if (getRedisCreds()) {
    await redisCommand([
      "SET",
      `${REDIS_PROOF_PREFIX}${orderId}`,
      buf.toString("base64"),
    ]);
    return true;
  }

  await fs.mkdir(PROOFS_DIR, { recursive: true });
  await fs.writeFile(path.join(PROOFS_DIR, `${orderId}.jpg`), buf);
  return true;
}

export async function readPaymentProof(orderId: string): Promise<Buffer | null> {
  if (getRedisCreds()) {
    try {
      const b64 = await redisCommand<string>([
        "GET",
        `${REDIS_PROOF_PREFIX}${orderId}`,
      ]);
      if (!b64) return null;
      return Buffer.from(b64, "base64");
    } catch {
      return null;
    }
  }

  try {
    return await fs.readFile(path.join(PROOFS_DIR, `${orderId}.jpg`));
  } catch {
    return null;
  }
}
