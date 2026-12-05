import crypto from "node:crypto";
import { after, NextRequest, NextResponse } from "next/server";
import { COD_FEE_PKR, COLORWAYS, SIZES } from "@/data/jacket";
import {
  getActiveWhatsAppProvider,
  OrderLineItem,
  OrderPaymentMethod,
  OrderRecord,
  sendCustomerOrderWhatsApp,
  sendOwnerWhatsAppAlert,
} from "@/lib/whatsapp";
import {
  findOrderByTransactionRef,
  getStorageStatus,
  readOrders,
  saveOrder,
  savePaymentProof,
} from "@/lib/orders-store";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { createSafepayCheckout } from "@/lib/safepay";
import { validateTransactionId } from "@/lib/tid-validation";

interface IncomingCartItem {
  colorwayId?: string;
  size?: string;
  quantity?: number;
}

interface IncomingOrderBody {
  customer?: {
    fullName?: string;
    phone?: string;
    city?: string;
    address?: string;
    notes?: string;
  };
  items?: IncomingCartItem[];
  paymentChoice?: "cod" | "safepay" | "online_transfer";
  transactionRef?: string;
  paymentProof?: string;
}

function generateOrderId(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `MVR-${num}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await readOrders();
  const whatsappConfig = getActiveWhatsAppProvider();
  const storageStatus = getStorageStatus();

  const summary = {
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => o.status === "pending").length,
    confirmedOrders: orders.filter(
      (o) => o.status === "confirmed" || o.status === "shipped"
    ).length,
    deliveredOrders: orders.filter((o) => o.status === "delivered").length,
    totalRevenuePkr: orders
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + (o.totalPkr ?? o.subtotalPkr), 0),
  };

  return NextResponse.json({
    ok: true,
    orders,
    summary,
    whatsappConfig,
    storageStatus,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as IncomingOrderBody;
    const customer = body.customer;
    const incomingItems = body.items;
    const paymentChoice = body.paymentChoice || "cod";
    const rawTid = (body.transactionRef || "").trim();
    const paymentProof = (body.paymentProof || "").trim();

    if (!customer) {
      return NextResponse.json(
        { error: "Customer address details are required." },
        { status: 400 }
      );
    }

    const fullName = (customer.fullName || "").trim();
    const phone = (customer.phone || "").trim();
    const city = (customer.city || "").trim();
    const address = (customer.address || "").trim();
    const notes = (customer.notes || "").trim();

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    const phoneDigits = phone.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      return NextResponse.json(
        { error: "Please enter a valid mobile / WhatsApp number." },
        { status: 400 }
      );
    }

    if (city.length < 2) {
      return NextResponse.json(
        { error: "Please enter your city." },
        { status: 400 }
      );
    }

    if (address.length < 6) {
      return NextResponse.json(
        { error: "Please enter your complete delivery address." },
        { status: 400 }
      );
    }

    if (!["cod", "safepay", "online_transfer"].includes(paymentChoice)) {
      return NextResponse.json(
        { error: "Invalid payment method selected." },
        { status: 400 }
      );
    }

    let verifiedTid: string | undefined;
    if (paymentChoice === "online_transfer") {
      const tidCheck = validateTransactionId(rawTid);
      if (!tidCheck.valid) {
        return NextResponse.json({ error: tidCheck.error }, { status: 400 });
      }
      const duplicate = await findOrderByTransactionRef(tidCheck.normalized);
      if (duplicate) {
        return NextResponse.json(
          {
            error:
              "This Transaction ID (TID) has already been used for another order.",
          },
          { status: 400 }
        );
      }
      if (!paymentProof) {
        return NextResponse.json(
          {
            error:
              "Please attach your JazzCash / Easypaisa payment screenshot.",
          },
          { status: 400 }
        );
      }
      verifiedTid = tidCheck.normalized;
    }

    if (!Array.isArray(incomingItems) || incomingItems.length === 0) {
      return NextResponse.json(
        { error: "Your bag is empty." },
        { status: 400 }
      );
    }

    const validSizes = new Set<string>(SIZES);
    const verifiedItems: OrderLineItem[] = [];

    for (const item of incomingItems) {
      const cw = COLORWAYS.find((c) => c.id === item.colorwayId);
      const size = (item.size || "").trim();
      const qty = Number(item.quantity);

      if (
        !cw ||
        !validSizes.has(size) ||
        !Number.isInteger(qty) ||
        qty < 1 ||
        qty > 20
      ) {
        return NextResponse.json(
          { error: "Invalid jacket selection or quantity." },
          { status: 400 }
        );
      }

      verifiedItems.push({
        colorwayId: cw.id,
        title: cw.title,
        colorName: cw.colorName,
        size,
        quantity: qty,
        unitPricePkr: cw.price,
        lineTotalPkr: cw.price * qty,
      });
    }

    const subtotalPkr = verifiedItems.reduce(
      (sum, item) => sum + item.lineTotalPkr,
      0
    );
    const codFeePkr = paymentChoice === "cod" ? COD_FEE_PKR : 0;
    const totalPkr = subtotalPkr + codFeePkr;

    const paymentMethod: OrderPaymentMethod =
      paymentChoice === "safepay"
        ? "SAFEPAY"
        : paymentChoice === "online_transfer"
          ? "ONLINE_TRANSFER"
          : "COD";

    const orderId = generateOrderId();
    const confirmToken = crypto.randomBytes(12).toString("hex");
    const origin = req.nextUrl.origin;

    if (paymentChoice === "online_transfer") {
      const savedProof = await savePaymentProof(orderId, paymentProof);
      if (!savedProof) {
        return NextResponse.json(
          {
            error:
              "Invalid payment screenshot. Please upload a clear JPG, PNG, or WebP image (under 2 MB).",
          },
          { status: 400 }
        );
      }
    }

    if (paymentChoice === "safepay") {
      try {
        const safepay = await createSafepayCheckout({
          orderId,
          amountPkr: totalPkr,
          origin,
        });

        const order: OrderRecord = {
          id: orderId,
          createdAt: new Date().toISOString(),
          status: "pending",
          confirmToken,
          customerDecision: "awaiting",
          customer: {
            fullName,
            phone,
            city,
            address,
            notes: notes || undefined,
          },
          items: verifiedItems,
          subtotalPkr,
          codFeePkr: 0,
          totalPkr,
          paymentMethod: "SAFEPAY",
          paymentStatus: "awaiting_payment",
          safepayTracker: safepay.tracker,
          whatsappStatus: "fallback",
        };

        await saveOrder(order);

        return NextResponse.json(
          {
            ok: true,
            orderId: order.id,
            subtotalPkr,
            codFeePkr: 0,
            totalPkr,
            paymentMethod: order.paymentMethod,
            checkoutUrl: safepay.checkoutUrl,
          },
          { status: 201 }
        );
      } catch (err) {
        console.error("[MANVOR Safepay Init Error]", err);
        return NextResponse.json(
          {
            error:
              "Online card gateway is not configured or unavailable right now. Please use Online Transfer or Cash on Delivery.",
          },
          { status: 502 }
        );
      }
    }

    const order: OrderRecord = {
      id: orderId,
      createdAt: new Date().toISOString(),
      status: "pending",
      confirmToken,
      customerDecision: "awaiting",
      customer: {
        fullName,
        phone,
        city,
        address,
        notes: notes || undefined,
      },
      items: verifiedItems,
      subtotalPkr,
      codFeePkr,
      totalPkr,
      paymentMethod,
      paymentStatus:
        paymentMethod === "ONLINE_TRANSFER"
          ? "pending_verification"
          : "cod_due",
      transactionRef: verifiedTid,
      hasPaymentProof: paymentMethod === "ONLINE_TRANSFER",
      whatsappStatus: "fallback",
    };

    const waResult = await sendOwnerWhatsAppAlert(order);
    order.whatsappStatus = waResult.sent
      ? "sent"
      : waResult.error
        ? "failed"
        : "fallback";
    order.whatsappProvider = waResult.provider;

    await saveOrder(order);

    // Send confirmation + Confirm/Cancel link to customer's WhatsApp cleanly after 5.5s cooldown
    after(async () => {
      await sleep(5500);
      await sendCustomerOrderWhatsApp(order, origin);
    });

    return NextResponse.json(
      {
        ok: true,
        orderId: order.id,
        subtotalPkr: order.subtotalPkr,
        codFeePkr: order.codFeePkr,
        totalPkr: order.totalPkr,
        paymentMethod: order.paymentMethod,
        whatsappSent: waResult.sent,
        whatsappProvider: waResult.provider,
        confirmUrl: `${origin}/order/${encodeURIComponent(
          order.id
        )}?token=${encodeURIComponent(confirmToken)}`,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[MANVOR POST /api/orders Error]", err);
    return NextResponse.json(
      { error: "Unable to place order right now. Please try again." },
      { status: 500 }
    );
  }
}
