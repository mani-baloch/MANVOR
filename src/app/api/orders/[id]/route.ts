import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { deleteOrder, updateOrder, updateOrderStatus } from "@/lib/orders-store";
import {
  OrderStatus,
  sendCustomerPaymentStatusWhatsApp,
} from "@/lib/whatsapp";

const VALID_STATUSES = new Set<OrderStatus>([
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as {
    status?: OrderStatus;
    paymentAction?: "verify" | "reject";
  };

  if (body.paymentAction === "verify") {
    const updated = await updateOrder(id, {
      paymentStatus: "paid",
      status: "confirmed",
    });
    if (!updated) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    await sendCustomerPaymentStatusWhatsApp(updated, true);
    return NextResponse.json({ ok: true, order: updated });
  }

  if (body.paymentAction === "reject") {
    const updated = await updateOrder(id, {
      paymentStatus: "failed",
      status: "cancelled",
      cancelReason: "Payment / TID could not be verified",
    });
    if (!updated) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    await sendCustomerPaymentStatusWhatsApp(updated, false);
    return NextResponse.json({ ok: true, order: updated });
  }

  if (!body.status || !VALID_STATUSES.has(body.status)) {
    return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
  }

  const updated = await updateOrderStatus(id, body.status);
  if (!updated) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, order: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const removed = await deleteOrder(id);
  if (!removed) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
