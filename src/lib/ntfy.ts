import { formatPKR } from "@/data/jacket";
import { OrderRecord } from "@/lib/orders-types";

export function getNtfyConfig(): {
  configured: boolean;
  topic: string;
  serverUrl: string;
} {
  const topic = (process.env.NTFY_TOPIC || "").trim();
  const serverUrl = (process.env.NTFY_SERVER_URL || "https://ntfy.sh")
    .trim()
    .replace(/\/$/, "");
  return {
    configured: topic.length > 0,
    topic,
    serverUrl,
  };
}

export function formatOrderNtfyBody(order: OrderRecord): string {
  const itemLines = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.title} (${item.colorName}) | Size ${item.size} x ${item.quantity} — ${formatPKR(item.lineTotalPkr)}`
    )
    .join("\n");

  const paymentLabel =
    order.paymentMethod === "SAFEPAY"
      ? `ONLINE SAFEPAY (${order.paymentStatus.toUpperCase()})`
      : order.paymentMethod === "ONLINE_TRANSFER"
        ? `ONLINE TRANSFER (TID: ${order.transactionRef || "N/A"})`
        : "CASH ON DELIVERY (COD)";

  const lines = [
    `Order ID: ${order.id}`,
    `Customer: ${order.customer.fullName}`,
    `Phone: ${order.customer.phone}`,
    `City: ${order.customer.city}`,
    `Address: ${order.customer.address}`,
  ];

  if (order.customer.notes?.trim()) {
    lines.push(`Notes: ${order.customer.notes.trim()}`);
  }

  lines.push("--------------------", itemLines, "--------------------");
  lines.push(`Payment: ${paymentLabel}`);
  lines.push(`Subtotal: ${formatPKR(order.subtotalPkr)}`);

  if (order.codFeePkr > 0) {
    lines.push(`COD Charges: +${formatPKR(order.codFeePkr)}`);
  }

  if (order.hasPaymentProof) {
    lines.push("Receipt: Screenshot uploaded (open /admin to verify)");
  }

  lines.push(`Total Payable: ${formatPKR(order.totalPkr)}`);

  return lines.join("\n");
}

export async function sendOrderNtfyAlert(
  order: OrderRecord,
  origin: string
): Promise<{ sent: boolean; error?: string }> {
  const cfg = getNtfyConfig();
  if (!cfg.configured) {
    return { sent: false, error: "NTFY_TOPIC is not configured." };
  }

  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim() || origin;
  const adminUrl = `${base}/admin`;

  try {
    const res = await fetch(
      `${cfg.serverUrl}/${encodeURIComponent(cfg.topic)}`,
      {
        method: "POST",
        headers: {
          Title: `NEW MANVOR ORDER — ${order.id} (${formatPKR(order.totalPkr)})`,
          Priority: "4",
          Tags: "shopping_bags,package",
          Click: adminUrl,
          Actions: `view, Open Admin, ${adminUrl}`,
        },
        body: formatOrderNtfyBody(order),
      }
    );

    if (!res.ok) {
      const text = await res.text();
      console.error("[MANVOR ntfy Error]", res.status, text);
      return { sent: false, error: `ntfy returned ${res.status}` };
    }

    return { sent: true };
  } catch (err) {
    console.error("[MANVOR ntfy Exception]", err);
    return { sent: false, error: "Network error sending ntfy alert" };
  }
}

export async function sendNtfyTestAlert(
  origin: string
): Promise<{ sent: boolean; error?: string }> {
  const cfg = getNtfyConfig();
  if (!cfg.configured) {
    return { sent: false, error: "NTFY_TOPIC is not configured." };
  }

  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim() || origin;
  const adminUrl = `${base}/admin`;

  try {
    const res = await fetch(
      `${cfg.serverUrl}/${encodeURIComponent(cfg.topic)}`,
      {
        method: "POST",
        headers: {
          Title: "MANVOR Test Alert",
          Priority: "4",
          Tags: "white_check_mark,loudspeaker",
          Click: adminUrl,
        },
        body: "Your MANVOR free ntfy order notifications are active and ready!",
      }
    );

    if (!res.ok) {
      return { sent: false, error: `ntfy returned ${res.status}` };
    }
    return { sent: true };
  } catch {
    return { sent: false, error: "Network error reaching ntfy.sh" };
  }
}
