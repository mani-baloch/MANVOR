import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { findOrderById, updateOrder } from "@/lib/orders-store";
import { sendOwnerDecisionWhatsApp } from "@/lib/whatsapp";

function verifyToken(expected?: string, supplied?: string): boolean {
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(supplied.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const token = req.nextUrl.searchParams.get("token") || "";
  const order = await findOrderById(id);

  if (!order || !verifyToken(order.confirmToken, token)) {
    return NextResponse.json(
      { error: "Invalid or expired order confirmation link." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    order: {
      id: order.id,
      createdAt: order.createdAt,
      status: order.status,
      customerDecision: order.customerDecision || "awaiting",
      customerName: order.customer.fullName,
      city: order.customer.city,
      address: order.customer.address,
      items: order.items,
      subtotalPkr: order.subtotalPkr,
      codFeePkr: order.codFeePkr,
      totalPkr: order.totalPkr,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
    },
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json()) as {
    token?: string;
    action?: "confirm" | "cancel";
    reason?: string;
  };

  const order = await findOrderById(id);
  if (!order || !verifyToken(order.confirmToken, body.token)) {
    return NextResponse.json(
      { error: "Invalid or expired order confirmation link." },
      { status: 404 }
    );
  }

  if (body.action !== "confirm" && body.action !== "cancel") {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  const nextStatus = body.action === "confirm" ? "confirmed" : "cancelled";
  const nextDecision = body.action === "confirm" ? "confirmed" : "cancelled";
  const cleanReason = (body.reason || "").trim();

  const updated = await updateOrder(order.id, {
    status: nextStatus,
    customerDecision: nextDecision,
    customerDecisionAt: new Date().toISOString(),
    cancelReason: body.action === "cancel" ? cleanReason || undefined : undefined,
  });

  if (updated) {
    await sendOwnerDecisionWhatsApp(updated, nextDecision, cleanReason);
  }

  return NextResponse.json({
    ok: true,
    status: nextStatus,
    customerDecision: nextDecision,
  });
}
