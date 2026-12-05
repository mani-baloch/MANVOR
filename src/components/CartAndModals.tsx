"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ImagePlus,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Trash2,
} from "lucide-react";
import {
  COD_FEE_PKR,
  Colorway,
  formatPKR,
  SIZE_GUIDE_ROWS,
} from "@/data/jacket";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface CartItem {
  colorway: Colorway;
  size: string;
  quantity: number;
}

export interface OrderConfirmation {
  orderId: string;
  subtotalPkr: number;
  codFeePkr: number;
  totalPkr: number;
  customerName: string;
  city: string;
  paymentMethod: "COD" | "SAFEPAY" | "ONLINE_TRANSFER";
  ntfySent: boolean;
}

interface PaymentConfig {
  safepayEnabled: boolean;
  codFeePkr: number;
  transferDetails: {
    accountTitle: string;
    jazzcash: string;
    easypaisa: string;
    bankName?: string;
    bankIban?: string;
    bankDetails: string;
  };
}

interface CartSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CartItem[];
  onUpdateQty: (id: string, size: string, delta: number) => void;
  onRemoveItem: (id: string, size: string) => void;
  onClearCart: () => void;
  externalConfirmation?: OrderConfirmation | null;
  onClearExternalConfirmation?: () => void;
}

export function CartSheet({
  open,
  onOpenChange,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  externalConfirmation,
  onClearExternalConfirmation,
}: CartSheetProps) {
  const [step, setStep] = useState<"bag" | "checkout" | "confirmed">("bag");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [paymentChoice, setPaymentChoice] = useState<
    "safepay" | "online_transfer" | "cod" | null
  >(null);
  const [transactionRef, setTransactionRef] = useState("");
  const [paymentProof, setPaymentProof] = useState<string>("");
  const [proofName, setProofName] = useState<string>("");
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>({
    safepayEnabled: false,
    codFeePkr: COD_FEE_PKR,
    transferDetails: {
      accountTitle: "Muhammad Usman",
      jazzcash: "03296550845",
      easypaisa: "03296550845",
      bankName: "United Bank Limited (UBL)",
      bankIban: "PK14UNIL0109000323244404",
      bankDetails: "",
    },
  });

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(
    null
  );

  useEffect(() => {
    let active = true;
    fetch("/api/payments/config")
      .then((r) => r.json())
      .then((cfg: PaymentConfig) => {
        if (!active) return;
        setPaymentConfig(cfg);
      })
      .catch(() => {
        // Keep safe defaults
      });
    return () => {
      active = false;
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyDetail = async (key: string, value: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const el = document.createElement("textarea");
        el.value = value;
        el.setAttribute("readonly", "");
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopiedField(key);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  const activeConfirmation = externalConfirmation || confirmation;
  const effectiveStep = externalConfirmation ? "confirmed" : step;

  const subtotal = items.reduce(
    (sum, item) => sum + item.colorway.price * item.quantity,
    0
  );
  const codFee =
    paymentChoice === "cod" ? paymentConfig.codFeePkr || COD_FEE_PKR : 0;
  const totalPayable = subtotal + codFee;

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen && effectiveStep === "confirmed") {
      setStep("bag");
      setConfirmation(null);
      setErrorMsg(null);
      onClearExternalConfirmation?.();
    }
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select a valid screenshot image (JPG, PNG, WebP).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(
          1,
          maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
        );
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL("image/jpeg", 0.78);
        setPaymentProof(compressed);
        setProofName(file.name);
        setErrorMsg(null);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!paymentChoice) {
      setErrorMsg("Please select a payment method first.");
      return;
    }
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            fullName,
            phone,
            city,
            address,
            notes,
          },
          items: items.map((item) => ({
            colorwayId: item.colorway.id,
            size: item.size,
            quantity: item.quantity,
          })),
          paymentChoice,
          transactionRef:
            paymentChoice === "online_transfer" ? transactionRef : undefined,
          paymentProof:
            paymentChoice === "online_transfer" ? paymentProof : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Please check your delivery details.");
        setSubmitting(false);
        return;
      }

      if (data.checkoutUrl) {
        onClearCart();
        window.location.href = data.checkoutUrl;
        return;
      }

      setConfirmation({
        orderId: data.orderId,
        subtotalPkr: data.subtotalPkr,
        codFeePkr: data.codFeePkr || 0,
        totalPkr: data.totalPkr || data.subtotalPkr,
        customerName: fullName.trim(),
        city: city.trim(),
        paymentMethod: data.paymentMethod || "COD",
        ntfySent: Boolean(data.ntfySent),
      });
      onClearCart();
      setFullName("");
      setPhone("");
      setCity("");
      setAddress("");
      setNotes("");
      setTransactionRef("");
      setPaymentProof("");
      setProofName("");
      setPaymentChoice(null);
      setStep("confirmed");
    } catch {
      setErrorMsg("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>
            {effectiveStep === "bag"
              ? "Your Bag"
              : effectiveStep === "checkout"
                ? "Delivery & Payment"
                : "Order Confirmed"}
          </SheetTitle>
          <SheetDescription>
            {effectiveStep === "checkout"
              ? "Pay online (0 fee) or Cash on Delivery (+200 PKR)"
              : "FW26 Single-Silhouette Faux Leather"}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col justify-between overflow-y-auto p-6">
          {effectiveStep === "confirmed" && activeConfirmation ? (
            <div className="my-auto flex flex-col items-center py-6 text-center">
              <CheckCircle2
                className="size-11 text-[#f3f5fa]"
                strokeWidth={1.5}
              />
              <div className="mt-4 rounded-full border border-[#f3f5fa]/20 bg-[#f3f5fa]/[0.06] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#f3f5fa]">
                {activeConfirmation.orderId}
              </div>
              <h3 className="font-display mt-3 text-lg font-medium uppercase">
                Order Placed
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#f3f5fa]/68">
                {activeConfirmation.customerName ? (
                  <>
                    Thank you,{" "}
                    <span className="font-medium text-[#f3f5fa]">
                      {activeConfirmation.customerName}
                    </span>
                    .{" "}
                  </>
                ) : null}
                Your{" "}
                {activeConfirmation.paymentMethod === "SAFEPAY"
                  ? "paid online"
                  : activeConfirmation.paymentMethod === "ONLINE_TRANSFER"
                    ? "online transfer"
                    : "Cash on Delivery"}{" "}
                order ({formatPKR(activeConfirmation.totalPkr)})
                {activeConfirmation.city
                  ? ` to ${activeConfirmation.city}`
                  : ""}{" "}
                has been recorded.
              </p>

              <div className="mt-5 w-full rounded-[12px] border border-[#f3f5fa]/16 bg-[#f3f5fa]/[0.03] p-4 text-xs text-[#f3f5fa]/75">
                <p>
                  Your order has been saved and MANVOR has been notified. Our
                  team will confirm and dispatch your jacket shortly.
                </p>
              </div>

              <div className="mt-5 w-full">
                <Button
                  size="lg"
                  className="h-[50px] w-full"
                  onClick={() => handleOpenChange(false)}
                >
                  Continue browsing
                </Button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="my-auto flex flex-col items-center py-12 text-center">
              <ShoppingBag
                className="size-9 text-[#f3f5fa]/40"
                strokeWidth={1.4}
              />
              <p className="mt-4 text-sm text-[#f3f5fa]/64">
                Your bag is currently empty.
              </p>
              <Button
                variant="outline"
                className="mt-5"
                onClick={() => handleOpenChange(false)}
              >
                Explore the drop
              </Button>
            </div>
          ) : effectiveStep === "checkout" ? (
            <form
              onSubmit={handlePlaceOrder}
              className="flex flex-1 flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setStep("bag");
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.08em] text-[#f3f5fa]/70 transition-colors hover:text-[#f3f5fa] cursor-pointer"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Back to bag</span>
                </button>

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="mv-name"
                      className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[#f3f5fa]/68"
                    >
                      Full Name *
                    </label>
                    <input
                      id="mv-name"
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ali Raza"
                      className="h-11 w-full rounded-[10px] border border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.04] px-3.5 text-sm text-[#f3f5fa] placeholder:text-[#f3f5fa]/35 focus:border-[#f3f5fa]/60 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="mv-phone"
                        className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[#f3f5fa]/68"
                      >
                        Mobile Number *
                      </label>
                      <input
                        id="mv-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0300 1234567"
                        className="h-11 w-full rounded-[10px] border border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.04] px-3.5 text-sm text-[#f3f5fa] placeholder:text-[#f3f5fa]/35 focus:border-[#f3f5fa]/60 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="mv-city"
                        className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[#f3f5fa]/68"
                      >
                        City *
                      </label>
                      <input
                        id="mv-city"
                        type="text"
                        required
                        minLength={2}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Lahore / Karachi"
                        className="h-11 w-full rounded-[10px] border border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.04] px-3.5 text-sm text-[#f3f5fa] placeholder:text-[#f3f5fa]/35 focus:border-[#f3f5fa]/60 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="mv-address"
                      className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[#f3f5fa]/68"
                    >
                      Complete Street Address *
                    </label>
                    <textarea
                      id="mv-address"
                      required
                      minLength={6}
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House no., street, sector / block, area"
                      className="w-full resize-none rounded-[10px] border border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.04] px-3.5 py-2.5 text-sm text-[#f3f5fa] placeholder:text-[#f3f5fa]/35 focus:border-[#f3f5fa]/60 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="mv-notes"
                      className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[#f3f5fa]/68"
                    >
                      Landmark / Notes (Optional)
                    </label>
                    <input
                      id="mv-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Near main gate, call before delivery"
                      className="h-11 w-full rounded-[10px] border border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.04] px-3.5 text-sm text-[#f3f5fa] placeholder:text-[#f3f5fa]/35 focus:border-[#f3f5fa]/60 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#f3f5fa]/85">
                      Payment Method *
                    </span>
                    <span className="text-[10.5px] font-medium text-[#f3f5fa]/55">
                      {paymentChoice ? "Selected" : "Tap an option below"}
                    </span>
                  </div>

                  {paymentConfig.safepayEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentChoice("safepay");
                        setErrorMsg(null);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-[12px] border p-4 text-left transition-all cursor-pointer",
                        paymentChoice === "safepay"
                          ? "border-[#f3f5fa] bg-[#f3f5fa]/[0.14] ring-1 ring-[#f3f5fa]/35"
                          : "border-[#f3f5fa]/28 bg-[#f3f5fa]/[0.05] hover:border-[#f3f5fa]/55 hover:bg-[#f3f5fa]/[0.09]"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "flex size-4 shrink-0 items-center justify-center rounded-full border",
                            paymentChoice === "safepay"
                              ? "border-[#f3f5fa] bg-[#f3f5fa]"
                              : "border-[#f3f5fa]/45"
                          )}
                        >
                          {paymentChoice === "safepay" && (
                            <span className="size-1.5 rounded-full bg-[#05070c]" />
                          )}
                        </span>
                        <CreditCard className="size-4 shrink-0 text-[#f3f5fa]" />
                        <div>
                          <div className="text-[13px] font-bold text-[#f3f5fa]">
                            Pay Online (Card / Wallet / Safepay)
                          </div>
                          <div className="text-[11.5px] text-[#f3f5fa]/72">
                            Visa, Mastercard, Raast — Instant checkout
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-emerald-400/45 bg-emerald-400/18 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-200">
                        0 Fee
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentChoice("online_transfer");
                      setErrorMsg(null);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-[12px] border p-4 text-left transition-all cursor-pointer",
                      paymentChoice === "online_transfer"
                        ? "border-[#f3f5fa] bg-[#f3f5fa]/[0.14] ring-1 ring-[#f3f5fa]/35"
                        : "border-[#f3f5fa]/28 bg-[#f3f5fa]/[0.05] hover:border-[#f3f5fa]/55 hover:bg-[#f3f5fa]/[0.09]"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-full border",
                          paymentChoice === "online_transfer"
                            ? "border-[#f3f5fa] bg-[#f3f5fa]"
                            : "border-[#f3f5fa]/45"
                        )}
                      >
                        {paymentChoice === "online_transfer" && (
                          <span className="size-1.5 rounded-full bg-[#05070c]" />
                        )}
                      </span>
                      <Smartphone className="size-4 shrink-0 text-[#f3f5fa]" />
                      <div>
                        <div className="text-[13px] font-bold text-[#f3f5fa]">
                          Online Transfer (JazzCash / Easypaisa / Bank)
                        </div>
                        <div className="text-[11.5px] text-[#f3f5fa]/72">
                          No extra charges — pay {formatPKR(subtotal)}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-emerald-400/45 bg-emerald-400/18 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-200">
                      0 Fee
                    </span>
                  </button>

                  {paymentChoice === "online_transfer" && (
                    <div className="space-y-3 rounded-[12px] border border-[#f3f5fa]/22 bg-[#f3f5fa]/[0.05] p-3.5 text-xs">
                      <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#f3f5fa]">
                        Transfer {formatPKR(subtotal)} to:
                      </div>
                      <div className="space-y-1.5 text-[#f3f5fa]/82">
                        {[
                          {
                            key: "title",
                            label: "Account Title",
                            value: paymentConfig.transferDetails.accountTitle,
                            copyable: false,
                            mono: false,
                          },
                          ...(paymentConfig.transferDetails.jazzcash
                            ? [
                                {
                                  key: "jazzcash",
                                  label: "JazzCash",
                                  value: paymentConfig.transferDetails.jazzcash,
                                  copyable: true,
                                  mono: true,
                                },
                              ]
                            : []),
                          ...(paymentConfig.transferDetails.easypaisa
                            ? [
                                {
                                  key: "easypaisa",
                                  label: "Easypaisa",
                                  value: paymentConfig.transferDetails.easypaisa,
                                  copyable: true,
                                  mono: true,
                                },
                              ]
                            : []),
                          ...(paymentConfig.transferDetails.bankName
                            ? [
                                {
                                  key: "bank",
                                  label: "Bank",
                                  value: paymentConfig.transferDetails.bankName,
                                  copyable: false,
                                  mono: false,
                                },
                              ]
                            : []),
                          ...(paymentConfig.transferDetails.bankIban
                            ? [
                                {
                                  key: "iban",
                                  label: "IBAN",
                                  value: paymentConfig.transferDetails.bankIban,
                                  copyable: true,
                                  mono: true,
                                },
                              ]
                            : []),
                          ...(paymentConfig.transferDetails.bankDetails
                            ? [
                                {
                                  key: "bankDetails",
                                  label: "Bank Details",
                                  value: paymentConfig.transferDetails.bankDetails,
                                  copyable: false,
                                  mono: false,
                                },
                              ]
                            : []),
                        ].map((row) => {
                          const isCopied = copiedField === row.key;
                          return (
                            <div
                              key={row.key}
                              className="flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                {row.label}:{" "}
                                <strong
                                  className={cn(
                                    "break-all text-[#f3f5fa]",
                                    row.mono && "tabular-nums"
                                  )}
                                >
                                  {row.value}
                                </strong>
                              </div>
                              {row.copyable && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyDetail(row.key, row.value)}
                                  aria-label={`Copy ${row.label}`}
                                  className={cn(
                                    "inline-flex shrink-0 items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.04em] transition-colors cursor-pointer",
                                    isCopied
                                      ? "border-emerald-400/50 bg-emerald-400/18 text-emerald-200"
                                      : "border-[#f3f5fa]/22 bg-[#f3f5fa]/[0.07] text-[#f3f5fa]/85 hover:border-[#f3f5fa]/55 hover:bg-[#f3f5fa]/[0.14]"
                                  )}
                                >
                                  {isCopied ? (
                                    <>
                                      <Check className="size-3" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="size-3" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <div>
                        <label
                          htmlFor="mv-tid"
                          className="mb-1 block text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#f3f5fa]/72"
                        >
                          Transaction ID (TID / Reference) *
                        </label>
                        <input
                          id="mv-tid"
                          type="text"
                          required
                          minLength={8}
                          value={transactionRef}
                          onChange={(e) => setTransactionRef(e.target.value)}
                          placeholder="Real 8+ char TID (e.g. 0984123456)"
                          className="h-10 w-full rounded-[8px] border border-[#f3f5fa]/20 bg-[#05070c]/80 px-3 text-xs text-[#f3f5fa] placeholder:text-[#f3f5fa]/35 focus:border-[#f3f5fa]/60 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="mv-proof"
                          className="mb-1 block text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#f3f5fa]/72"
                        >
                          Payment Screenshot *
                        </label>
                        <label
                          htmlFor="mv-proof"
                          className="flex h-11 w-full cursor-pointer items-center justify-between rounded-[8px] border border-dashed border-[#f3f5fa]/28 bg-[#05070c]/70 px-3 text-xs text-[#f3f5fa]/80 transition-colors hover:border-[#f3f5fa]/60"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <ImagePlus className="size-4 shrink-0 text-[#f3f5fa]/70" />
                            <span className="truncate">
                              {proofName
                                ? `Attached: ${proofName}`
                                : "Upload JazzCash / Easypaisa / Bank receipt"}
                            </span>
                          </span>
                          {paymentProof && (
                            <span className="ml-2 shrink-0 text-[10px] font-bold uppercase text-emerald-300">
                              Ready
                            </span>
                          )}
                        </label>
                        <input
                          id="mv-proof"
                          type="file"
                          accept="image/*"
                          onChange={handleProofUpload}
                          className="sr-only"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentChoice("cod");
                      setErrorMsg(null);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-[12px] border p-4 text-left transition-all cursor-pointer",
                      paymentChoice === "cod"
                        ? "border-[#f3f5fa] bg-[#f3f5fa]/[0.14] ring-1 ring-[#f3f5fa]/35"
                        : "border-[#f3f5fa]/28 bg-[#f3f5fa]/[0.05] hover:border-[#f3f5fa]/55 hover:bg-[#f3f5fa]/[0.09]"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-full border",
                          paymentChoice === "cod"
                            ? "border-[#f3f5fa] bg-[#f3f5fa]"
                            : "border-[#f3f5fa]/45"
                        )}
                      >
                        {paymentChoice === "cod" && (
                          <span className="size-1.5 rounded-full bg-[#05070c]" />
                        )}
                      </span>
                      <Banknote className="size-4 shrink-0 text-[#f3f5fa]" />
                      <div>
                        <div className="text-[13px] font-bold text-[#f3f5fa]">
                          Cash on Delivery (COD)
                        </div>
                        <div className="text-[11.5px] text-[#f3f5fa]/72">
                          Pay cash at doorstep (+{formatPKR(COD_FEE_PKR)} fee)
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-amber-400/45 bg-amber-400/18 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-200 tabular-nums">
                      +{formatPKR(COD_FEE_PKR)}
                    </span>
                  </button>
                </div>

                {errorMsg && (
                  <p className="rounded-[10px] border border-red-400/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                    {errorMsg}
                  </p>
                )}
              </div>

              <div className="border-t border-[#f3f5fa]/16 pt-4">
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-[#f3f5fa]/64">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatPKR(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#f3f5fa]/64">
                    <span>COD Charges</span>
                    <span
                      className={cn(
                        "tabular-nums font-medium",
                        !paymentChoice
                          ? "text-[#f3f5fa]/55"
                          : codFee > 0
                            ? "text-amber-200"
                            : "text-emerald-200"
                      )}
                    >
                      {!paymentChoice
                        ? "Select method"
                        : codFee > 0
                          ? `+${formatPKR(codFee)}`
                          : "0 PKR"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 text-sm font-bold text-[#f3f5fa]">
                    <span>Total Payable</span>
                    <span className="tabular-nums">
                      {formatPKR(totalPayable)}
                    </span>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  className="mt-4 h-[52px] w-full"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>
                        {paymentChoice === "safepay"
                          ? "Redirecting to Safepay..."
                          : "Placing order..."}
                      </span>
                    </>
                  ) : (
                    <span>
                      {paymentChoice === "safepay"
                        ? `Pay Online — ${formatPKR(totalPayable)}`
                        : paymentChoice === "online_transfer"
                          ? `Confirm Online Order — ${formatPKR(totalPayable)}`
                          : paymentChoice === "cod"
                            ? `Place COD Order — ${formatPKR(totalPayable)}`
                            : `Select Payment Method — ${formatPKR(totalPayable)}`}
                    </span>
                  )}
                </Button>
              </div>
            </form>
          ) : (
            <>
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={`${item.colorway.id}-${item.size}`}
                    className="flex gap-4 rounded-[12px] border border-[#f3f5fa]/16 bg-[#f3f5fa]/[0.03] p-3"
                  >
                    <img
                      src={item.colorway.views[0].src}
                      alt={item.colorway.title}
                      className="h-24 w-[72px] shrink-0 rounded-[6px] object-cover"
                    />
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-xs font-medium uppercase tracking-[0.02em] text-[#f3f5fa]">
                            {item.colorway.title}
                          </div>
                          <div className="mt-1 text-xs text-[#f3f5fa]/60">
                            {item.colorway.colorName} · Size {item.size}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label="Remove item"
                          onClick={() =>
                            onRemoveItem(item.colorway.id, item.size)
                          }
                          className="text-[#f3f5fa]/45 transition-colors hover:text-[#f3f5fa] cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center gap-2 rounded-full border border-[#f3f5fa]/18 px-2 py-1">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(item.colorway.id, item.size, -1)
                            }
                            className="text-[#f3f5fa]/70 hover:text-white cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="size-3" />
                          </button>
                          <span className="min-w-4 text-center text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(item.colorway.id, item.size, 1)
                            }
                            className="text-[#f3f5fa]/70 hover:text-white cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="size-3" />
                          </button>
                        </div>
                        <span className="text-sm font-bold tabular-nums">
                          {formatPKR(item.colorway.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 border-t border-[#f3f5fa]/16 pt-5">
                <div className="mt-2 flex items-center justify-between text-base font-bold">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatPKR(subtotal)}</span>
                </div>
                <p className="mt-1 text-[11px] text-[#f3f5fa]/58">
                  Pay online with 0 extra charges, or Cash on Delivery (+200 PKR).
                </p>
                <Button
                  size="lg"
                  onClick={() => setStep("checkout")}
                  className="mt-5 h-[52px] w-full"
                >
                  Checkout — {formatPKR(subtotal)}
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

interface SizeGuideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SizeGuideDialog({ open, onOpenChange }: SizeGuideDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Size Guide</DialogTitle>
          <DialogDescription>
            Garment measurements in inches across the MANVOR boxy collar block.
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-x-auto rounded-[12px] border border-[#f3f5fa]/16">
          <table className="w-full min-w-[340px] text-left text-[11px] sm:text-xs">
            <thead className="border-b border-[#f3f5fa]/16 bg-[#f3f5fa]/[0.05] text-[10px] uppercase tracking-[0.08em] text-[#f3f5fa]/65 sm:text-[11px]">
              <tr>
                <th className="px-3 py-2.5 sm:px-4 sm:py-3">Size</th>
                <th className="px-3 py-2.5 sm:px-4 sm:py-3">Chest</th>
                <th className="px-3 py-2.5 sm:px-4 sm:py-3">Shoulder</th>
                <th className="px-3 py-2.5 sm:px-4 sm:py-3">Sleeve</th>
                <th className="px-3 py-2.5 sm:px-4 sm:py-3">Length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3f5fa]/12">
              {SIZE_GUIDE_ROWS.map((row) => (
                <tr key={row.size} className="text-[#f3f5fa]/85">
                  <td className="px-3 py-2.5 font-bold text-[#f3f5fa] sm:px-4 sm:py-3">
                    {row.size}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums sm:px-4 sm:py-3">
                    {row.chest}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums sm:px-4 sm:py-3">
                    {row.shoulder}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums sm:px-4 sm:py-3">
                    {row.sleeve}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums sm:px-4 sm:py-3">
                    {row.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
