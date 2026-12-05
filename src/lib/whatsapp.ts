import { formatPKR } from "@/data/jacket";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type OrderPaymentMethod = "COD" | "SAFEPAY" | "ONLINE_TRANSFER";

export type OrderPaymentStatus =
  | "cod_due"
  | "awaiting_payment"
  | "paid"
  | "pending_verification"
  | "failed";

export type CustomerDecision = "awaiting" | "confirmed" | "cancelled";

export interface OrderCustomer {
  fullName: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
}

export interface OrderLineItem {
  colorwayId: string;
  title: string;
  colorName: string;
  size: string;
  quantity: number;
  unitPricePkr: number;
  lineTotalPkr: number;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  status: OrderStatus;
  confirmToken?: string;
  customerDecision?: CustomerDecision;
  customerDecisionAt?: string;
  cancelReason?: string;
  customer: OrderCustomer;
  items: OrderLineItem[];
  subtotalPkr: number;
  codFeePkr: number;
  totalPkr: number;
  paymentMethod: OrderPaymentMethod;
  paymentStatus: OrderPaymentStatus;
  transactionRef?: string;
  hasPaymentProof?: boolean;
  safepayTracker?: string;
  whatsappStatus: "sent" | "fallback" | "failed";
  whatsappProvider?: "meta-cloud" | "textmebot" | "callmebot" | "none";
}

export function normalizePhoneForWhatsApp(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) {
    return `92${digits.slice(1)}`;
  }
  return digits;
}

export function formatOrderWhatsAppMessage(order: OrderRecord): string {
  const itemLines = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. *${item.title}* (${item.colorName})\n   Size: ${item.size} x ${item.quantity} - ${formatPKR(item.lineTotalPkr)}`
    )
    .join("\n");

  const paymentLabel =
    order.paymentMethod === "SAFEPAY"
      ? `ONLINE SAFEPAY (${order.paymentStatus.toUpperCase()})`
      : order.paymentMethod === "ONLINE_TRANSFER"
        ? `ONLINE TRANSFER - PENDING VERIFY (TID: ${order.transactionRef || "N/A"})`
        : "CASH ON DELIVERY (COD)";

  const lines = [
    `*NEW MANVOR ORDER* - ${order.id}`,
    "--------------------",
    `*Customer:* ${order.customer.fullName}`,
    `*Phone / WA:* ${order.customer.phone}`,
    `*City:* ${order.customer.city}`,
    `*Address:* ${order.customer.address}`,
  ];

  if (order.customer.notes?.trim()) {
    lines.push(`*Notes:* ${order.customer.notes.trim()}`);
  }

  lines.push(
    "--------------------",
    "*Items:*",
    itemLines,
    "--------------------",
    `*Payment:* ${paymentLabel}`,
    `*Subtotal:* ${formatPKR(order.subtotalPkr)}`
  );

  if (order.codFeePkr > 0) {
    lines.push(`*COD Charges:* +${formatPKR(order.codFeePkr)}`);
  }

  if (order.hasPaymentProof) {
    lines.push("*Receipt:* Screenshot uploaded (verify in /admin)");
  }

  lines.push(
    `*Total:* ${formatPKR(order.totalPkr)}`,
    `*Placed:* ${new Date(order.createdAt).toLocaleString("en-PK", {
      timeZone: "Asia/Karachi",
    })}`
  );

  return lines.join("\n");
}

export interface WhatsAppDeliveryResult {
  sent: boolean;
  provider: "meta-cloud" | "textmebot" | "callmebot" | "none";
  whatsappUrl: string | null;
  error?: string;
}

export async function sendWhatsAppText(
  rawRecipientPhone: string,
  message: string
): Promise<WhatsAppDeliveryResult> {
  const targetPhone = normalizePhoneForWhatsApp(rawRecipientPhone);
  if (!targetPhone) {
    return { sent: false, provider: "none", whatsappUrl: null };
  }

  const whatsappUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(
    message
  )}`;

  // 1. Official Meta WhatsApp Cloud API
  const cloudToken = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (cloudToken && phoneNumberId) {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cloudToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: targetPhone,
            type: "text",
            text: { body: message },
          }),
        }
      );

      if (res.ok) {
        return { sent: true, provider: "meta-cloud", whatsappUrl };
      }
      const errText = await res.text();
      console.error("[MANVOR WhatsApp Cloud Error]", res.status, errText);
    } catch (err) {
      console.error("[MANVOR WhatsApp Cloud Exception]", err);
    }
  }

  // 2. TextMeBot API
  const textMeBotKey = process.env.TEXTMEBOT_API_KEY?.trim();
  if (textMeBotKey) {
    try {
      const url = `https://api.textmebot.com/send.php?recipient=${encodeURIComponent(
        `+${targetPhone}`
      )}&apikey=${encodeURIComponent(
        textMeBotKey
      )}&text=${encodeURIComponent(message)}`;
      const res = await fetch(url, { method: "GET" });
      const bodyText = await res.text();
      if (res.ok && /success/i.test(bodyText)) {
        return { sent: true, provider: "textmebot", whatsappUrl };
      }
      console.error("[MANVOR TextMeBot Error]", res.status, bodyText);
    } catch (err) {
      console.error("[MANVOR TextMeBot Exception]", err);
    }
  }

  // 3. CallMeBot Personal WhatsApp API (owner only)
  const callMeBotKey = process.env.CALLMEBOT_API_KEY?.trim();
  const ownerPhone = normalizePhoneForWhatsApp(
    process.env.OWNER_WHATSAPP_NUMBER ||
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
      ""
  );
  if (callMeBotKey && targetPhone === ownerPhone) {
    try {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
        targetPhone
      )}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(
        callMeBotKey
      )}`;
      const res = await fetch(url, { method: "GET" });
      if (res.ok) {
        return { sent: true, provider: "callmebot", whatsappUrl };
      }
    } catch (err) {
      console.error("[MANVOR CallMeBot Exception]", err);
    }
  }

  return { sent: false, provider: "none", whatsappUrl };
}

function getOwnerRawPhone(): string {
  return (
    process.env.OWNER_WHATSAPP_NUMBER ||
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    ""
  );
}

export async function sendOwnerWhatsAppAlert(
  order: OrderRecord
): Promise<WhatsAppDeliveryResult> {
  return sendWhatsAppText(getOwnerRawPhone(), formatOrderWhatsAppMessage(order));
}

export async function sendCustomerOrderWhatsApp(
  order: OrderRecord,
  origin: string
): Promise<WhatsAppDeliveryResult> {
  const itemSummary = order.items
    .map((i) => `${i.title} (Size ${i.size} x ${i.quantity})`)
    .join(", ");

  const publicBase = process.env.NEXT_PUBLIC_SITE_URL?.trim() || origin;
  const actionUrl = `${publicBase}/order/${encodeURIComponent(
    order.id
  )}?token=${encodeURIComponent(order.confirmToken || "")}`;

  const paymentNote =
    order.paymentMethod === "SAFEPAY"
      ? "Paid Online (Safepay)"
      : order.paymentMethod === "ONLINE_TRANSFER"
        ? `Online Transfer (TID: ${order.transactionRef} - under verification)`
        : `Cash on Delivery (includes +${formatPKR(order.codFeePkr)} COD fee)`;

  const msg = [
    `*MANVOR - Order Confirmation*`,
    `Assalam-o-Alaikum ${order.customer.fullName}!`,
    "",
    `Your order *${order.id}* has been received.`,
    `Item: ${itemSummary}`,
    `Total: *${formatPKR(order.totalPkr)}*`,
    `Payment: ${paymentNote}`,
    `Address: ${order.customer.address}, ${order.customer.city}`,
    "",
    `Please tap below to *CONFIRM* or *CANCEL* your order:`,
    actionUrl,
  ].join("\n");

  return sendWhatsAppText(order.customer.phone, msg);
}

export async function sendOwnerDecisionWhatsApp(
  order: OrderRecord,
  decision: "confirmed" | "cancelled",
  reason?: string
): Promise<WhatsAppDeliveryResult> {
  const lines = [
    decision === "confirmed"
      ? `*ORDER CONFIRMED BY CUSTOMER* - ${order.id}`
      : `*ORDER CANCELLED BY CUSTOMER* - ${order.id}`,
    "--------------------",
    `*Customer:* ${order.customer.fullName}`,
    `*Phone:* ${order.customer.phone}`,
    `*City:* ${order.customer.city}`,
    `*Total:* ${formatPKR(order.totalPkr)} (${order.paymentMethod})`,
  ];

  if (decision === "cancelled" && reason?.trim()) {
    lines.push(`*Cancel Reason:* ${reason.trim()}`);
  }

  return sendWhatsAppText(getOwnerRawPhone(), lines.join("\n"));
}

export async function sendCustomerPaymentStatusWhatsApp(
  order: OrderRecord,
  approved: boolean
): Promise<WhatsAppDeliveryResult> {
  const msg = approved
    ? `*MANVOR - Payment Verified*\nAssalam-o-Alaikum ${order.customer.fullName}, your online payment (${formatPKR(
        order.totalPkr
      )}) for order *${order.id}* has been verified and confirmed for dispatch!`
    : `*MANVOR - Payment Issue (${order.id})*\nAssalam-o-Alaikum ${order.customer.fullName}, we could not verify Transaction ID (${
        order.transactionRef || "N/A"
      }) in our account, so order *${order.id}* has been cancelled. If you paid, please reply with your receipt screenshot.`;

  return sendWhatsAppText(order.customer.phone, msg);
}

export function getActiveWhatsAppProvider(): {
  configured: boolean;
  provider: "meta-cloud" | "textmebot" | "callmebot" | "none";
  ownerNumber: string;
} {
  const ownerNumber = normalizePhoneForWhatsApp(getOwnerRawPhone());
  if (
    process.env.WHATSAPP_CLOUD_TOKEN?.trim() &&
    process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() &&
    ownerNumber
  ) {
    return { configured: true, provider: "meta-cloud", ownerNumber };
  }
  if (process.env.TEXTMEBOT_API_KEY?.trim() && ownerNumber) {
    return { configured: true, provider: "textmebot", ownerNumber };
  }
  if (process.env.CALLMEBOT_API_KEY?.trim() && ownerNumber) {
    return { configured: true, provider: "callmebot", ownerNumber };
  }
  return { configured: false, provider: "none", ownerNumber };
}
