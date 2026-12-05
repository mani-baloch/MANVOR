"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  Package,
  XCircle,
} from "lucide-react";
import { formatPKR } from "@/data/jacket";
import type {
  CustomerDecision,
  OrderLineItem,
  OrderPaymentMethod,
  OrderPaymentStatus,
  OrderStatus,
} from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";

interface PublicOrderView {
  id: string;
  createdAt: string;
  status: OrderStatus;
  customerDecision: CustomerDecision;
  customerName: string;
  city: string;
  address: string;
  items: OrderLineItem[];
  subtotalPkr: number;
  codFeePkr: number;
  totalPkr: number;
  paymentMethod: OrderPaymentMethod;
  paymentStatus: OrderPaymentStatus;
}

function OrderConfirmationContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const orderId = params?.id || "";
  const token = searchParams.get("token") || "";

  const missingToken = !orderId || !token;
  const [loading, setLoading] = useState(!missingToken);
  const [error, setError] = useState<string | null>(
    missingToken ? "Invalid or incomplete confirmation link." : null
  );
  const [order, setOrder] = useState<PublicOrderView | null>(null);
  const [submitting, setSubmitting] = useState<"confirm" | "cancel" | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelBox, setShowCancelBox] = useState(false);

  useEffect(() => {
    if (missingToken) return;

    fetch(
      `/api/orders/${encodeURIComponent(orderId)}/respond?token=${encodeURIComponent(
        token
      )}`,
      { cache: "no-store" }
    )
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "Order not found.");
        }
        setOrder(data.order);
      })
      .catch((err: Error) => {
        setError(err.message || "Unable to load order.");
      })
      .finally(() => setLoading(false));
  }, [missingToken, orderId, token]);

  const handleRespond = async (action: "confirm" | "cancel") => {
    if (!order) return;
    setSubmitting(action);
    setError(null);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(order.id)}/respond`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            action,
            reason: action === "cancel" ? cancelReason : undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to update order.");
        return;
      }
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              status: data.status,
              customerDecision: data.customerDecision,
            }
          : prev
      );
      setShowCancelBox(false);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#05070c] px-4 py-10 text-[#f3f5fa]">
      <div className="w-full max-w-lg rounded-[18px] border border-[#f3f5fa]/16 bg-[#0a0d16] p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#f3f5fa]/14 pb-4">
          <Link
            href="/"
            className="font-display text-lg font-extrabold uppercase tracking-[0.02em]"
          >
            MANVOR
          </Link>
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#f3f5fa]/60">
            Order Confirmation
          </span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Loader2 className="size-7 animate-spin text-[#f3f5fa]/70" />
            <p className="mt-3 text-xs text-[#f3f5fa]/60">
              Loading your order...
            </p>
          </div>
        ) : error && !order ? (
          <div className="flex flex-col items-center py-12 text-center">
            <AlertCircle className="size-9 text-red-300" />
            <p className="mt-3 text-sm text-[#f3f5fa]/80">{error}</p>
            <Button asChild variant="outline" className="mt-6">
              <Link href="/">Back to MANVOR</Link>
            </Button>
          </div>
        ) : order ? (
          <div className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] uppercase tracking-[0.1em] text-[#f3f5fa]/55">
                  Order ID
                </div>
                <div className="font-display text-lg font-bold">
                  {order.id}
                </div>
              </div>

              <span className="rounded-full border border-[#f3f5fa]/22 bg-[#f3f5fa]/[0.06] px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.1em]">
                {order.customerDecision === "confirmed"
                  ? "Confirmed"
                  : order.customerDecision === "cancelled"
                    ? "Cancelled"
                    : "Awaiting Confirmation"}
              </span>
            </div>

            <div className="rounded-[12px] border border-[#f3f5fa]/14 bg-[#f3f5fa]/[0.03] p-4 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-[#f3f5fa]">
                <Package className="size-4 text-[#f3f5fa]/65" />
                <span>{order.customerName}</span>
              </div>
              <div className="flex items-start gap-2 text-[#f3f5fa]/75">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#f3f5fa]/55" />
                <span>
                  {order.address}, <strong>{order.city}</strong>
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {order.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-[10px] border border-[#f3f5fa]/12 bg-[#f3f5fa]/[0.025] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-medium text-[#f3f5fa]">
                      {item.title}
                    </div>
                    <div className="text-[#f3f5fa]/60">
                      {item.colorName} · Size {item.size} × {item.quantity}
                    </div>
                  </div>
                  <span className="font-bold tabular-nums">
                    {formatPKR(item.lineTotalPkr)}
                  </span>
                </div>
              ))}

              <div className="space-y-1 border-t border-[#f3f5fa]/14 pt-3 text-xs">
                {order.codFeePkr > 0 && (
                  <div className="flex justify-between text-[#f3f5fa]/65">
                    <span>COD Charges</span>
                    <span>+{formatPKR(order.codFeePkr)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#f3f5fa]">
                  <span>Total ({order.paymentMethod})</span>
                  <span className="tabular-nums">
                    {formatPKR(order.totalPkr)}
                  </span>
                </div>
              </div>
            </div>

            {error && (
              <p className="rounded-[10px] border border-red-400/35 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                {error}
              </p>
            )}

            {order.customerDecision === "confirmed" ? (
              <div className="flex flex-col items-center rounded-[14px] border border-emerald-400/30 bg-emerald-400/10 p-5 text-center">
                <CheckCircle2 className="size-8 text-emerald-300" />
                <div className="mt-2 text-sm font-bold text-emerald-100">
                  Order Confirmed
                </div>
                <p className="mt-1 text-xs text-emerald-100/80">
                  MANVOR has been notified on WhatsApp. Your jacket will be
                  dispatched shortly.
                </p>
              </div>
            ) : order.customerDecision === "cancelled" ||
              order.status === "cancelled" ? (
              <div className="flex flex-col items-center rounded-[14px] border border-red-400/30 bg-red-400/10 p-5 text-center">
                <XCircle className="size-8 text-red-300" />
                <div className="mt-2 text-sm font-bold text-red-100">
                  Order Cancelled
                </div>
                <p className="mt-1 text-xs text-red-100/80">
                  MANVOR has been notified on WhatsApp that this order was
                  cancelled.
                </p>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <Button
                  type="button"
                  size="lg"
                  disabled={submitting !== null}
                  onClick={() => handleRespond("confirm")}
                  className="h-[52px] w-full"
                >
                  {submitting === "confirm" ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>Confirming...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="size-4" />
                      <span>Confirm My Order</span>
                    </>
                  )}
                </Button>

                {!showCancelBox ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    disabled={submitting !== null}
                    onClick={() => setShowCancelBox(true)}
                    className="h-[46px] w-full text-xs uppercase tracking-[0.08em]"
                  >
                    Cancel Order
                  </Button>
                ) : (
                  <div className="space-y-2.5 rounded-[12px] border border-[#f3f5fa]/16 bg-[#f3f5fa]/[0.03] p-3.5">
                    <label
                      htmlFor="cancel-reason"
                      className="block text-[11px] uppercase tracking-[0.08em] text-[#f3f5fa]/65"
                    >
                      Reason for cancellation (Optional)
                    </label>
                    <input
                      id="cancel-reason"
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="e.g. Ordered wrong size / changed mind"
                      className="h-10 w-full rounded-[8px] border border-[#f3f5fa]/18 bg-[#05070c] px-3 text-xs text-[#f3f5fa] placeholder:text-[#f3f5fa]/35 focus:border-[#f3f5fa]/60 focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowCancelBox(false)}
                        className="flex-1"
                      >
                        Keep Order
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={submitting !== null}
                        onClick={() => handleRespond("cancel")}
                        className="flex-1 bg-red-500 text-white hover:bg-red-600"
                      >
                        {submitting === "cancel"
                          ? "Cancelling..."
                          : "Confirm Cancel"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </main>
  );
}

export default function OrderRespondPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#05070c] text-[#f3f5fa]">
          <Loader2 className="size-7 animate-spin text-[#f3f5fa]/70" />
        </main>
      }
    >
      <OrderConfirmationContent />
    </Suspense>
  );
}
