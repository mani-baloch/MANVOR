import { after, NextRequest, NextResponse } from "next/server";
import { findOrderById, updateOrder } from "@/lib/orders-store";
import { verifySafepaySignature } from "@/lib/safepay";
import {
  sendCustomerOrderWhatsApp,
  sendOwnerWhatsAppAlert,
} from "@/lib/whatsapp";

async function processCallback(params: {
  orderId: string;
  tracker: string;
  signature: string;
  origin: string;
}) {
  const { orderId, tracker, signature, origin } = params;
  const order = orderId ? await findOrderById(orderId) : null;

  if (!order || !tracker || !signature) {
    return NextResponse.redirect(`${origin}/?payment=failed`, 303);
  }

  const valid = verifySafepaySignature(tracker, signature);
  if (!valid) {
    await updateOrder(order.id, { paymentStatus: "failed" });
    return NextResponse.redirect(
      `${origin}/?payment=failed&orderId=${encodeURIComponent(order.id)}`,
      303
    );
  }

  // Idempotent update: avoid duplicate WhatsApp alerts if Safepay hits callback twice
  if (order.paymentStatus !== "paid") {
    const updatedOrder = await updateOrder(order.id, {
      paymentStatus: "paid",
      safepayTracker: tracker,
    });
    if (updatedOrder) {
      const waResult = await sendOwnerWhatsAppAlert(updatedOrder);
      await updateOrder(order.id, {
        whatsappStatus: waResult.sent
          ? "sent"
          : waResult.error
            ? "failed"
            : "fallback",
        whatsappProvider: waResult.provider,
      });
      after(async () => {
        await new Promise((r) => setTimeout(r, 5500));
        await sendCustomerOrderWhatsApp(updatedOrder, origin);
      });
    }
  }

  return NextResponse.redirect(
    `${origin}/?payment=success&orderId=${encodeURIComponent(order.id)}&total=${order.totalPkr}`,
    303
  );
}

export async function POST(req: NextRequest) {
  const url = req.nextUrl;
  let orderId = url.searchParams.get("order_id") || "";
  let tracker = "";
  let signature = "";

  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const body = (await req.json()) as Record<string, string>;
    orderId = body.order_id || orderId;
    tracker = body.tracker || body.beacon || "";
    signature = body.sig || body.signature || "";
  } else {
    const form = await req.formData();
    orderId = String(form.get("order_id") || orderId);
    tracker = String(form.get("tracker") || form.get("beacon") || "");
    signature = String(form.get("sig") || form.get("signature") || "");
  }

  return processCallback({
    orderId,
    tracker,
    signature,
    origin: url.origin,
  });
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  return processCallback({
    orderId: sp.get("order_id") || "",
    tracker: sp.get("tracker") || sp.get("beacon") || "",
    signature: sp.get("sig") || sp.get("signature") || "",
    origin: req.nextUrl.origin,
  });
}
