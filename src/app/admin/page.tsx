"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  BellOff,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Lock,
  LogOut,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { formatPKR } from "@/data/jacket";
import type { OrderRecord, OrderStatus } from "@/lib/orders-types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface OrderSummary {
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  deliveredOrders: number;
  totalRevenuePkr: number;
}

interface NtfyConfigInfo {
  configured: boolean;
  topic: string;
  serverUrl: string;
}

interface StorageStatusInfo {
  mode: "redis" | "local-fs";
  isVercelWithoutDb: boolean;
}

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

function getLocalDayKey(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "unknown";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDayLabel(dayKey: string, todayKey: string, yesterdayKey: string): string {
  if (dayKey === "unknown") return "Unknown Date";
  const [y, m, d] = dayKey.split("-").map(Number);
  const dateObj = new Date(y, (m || 1) - 1, d || 1);
  const formatted = dateObj.toLocaleDateString("en-PK", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  if (dayKey === todayKey) return `Today · ${formatted}`;
  if (dayKey === yesterdayKey) return `Yesterday · ${formatted}`;
  return formatted;
}

function toWhatsAppNumber(rawPhone: string): string {
  const cleaned = rawPhone.trim().replace(/[^\d+]/g, "");
  let digits = cleaned.startsWith("+")
    ? cleaned.slice(1)
    : cleaned.startsWith("00")
      ? cleaned.slice(2)
      : cleaned;

  digits = digits.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `92${digits.slice(1)}`;
  }
  if (digits.length === 10 && digits.startsWith("3")) {
    return `92${digits}`;
  }
  return digits;
}

function buildWhatsAppConfirmationLink(order: OrderRecord): string {
  const waPhone = toWhatsAppNumber(order.customer.phone);
  const itemsText = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.title} (${item.colorName}) - Size ${item.size} x ${item.quantity} (${formatPKR(item.lineTotalPkr)})`
    )
    .join("\n");

  const paymentLabel =
    order.paymentMethod === "COD"
      ? "Cash on Delivery (COD)"
      : order.paymentMethod === "ONLINE_TRANSFER"
        ? "Online Transfer"
        : "Online Payment (Safepay)";

  const total = formatPKR(order.totalPkr ?? order.subtotalPkr);

  const lines = [
    `Assalam-o-Alaikum ${order.customer.fullName},`,
    ``,
    `Thank you for shopping with *MANVOR*! Please review and confirm your order details:`,
    ``,
    `*Order ID:* ${order.id}`,
    `*Items:*`,
    itemsText,
    ...(order.codFeePkr > 0 ? [`*COD Charges:* ${formatPKR(order.codFeePkr)}`] : []),
    `*Total Payable:* ${total}`,
    `*Payment Method:* ${paymentLabel}`,
    ...(order.transactionRef ? [`*Transaction ID:* ${order.transactionRef}`] : []),
    `*Delivery Address:* ${order.customer.address}, ${order.customer.city}`,
    ...(order.customer.notes ? [`*Notes:* ${order.customer.notes}`] : []),
    ``,
    `Please reply *"Confirm"* or *"Yes"* on WhatsApp so we can proceed with your order dispatch.`,
  ];

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
}

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "border-amber-400/35 bg-amber-400/12 text-amber-200",
  confirmed: "border-sky-400/35 bg-sky-400/12 text-sky-200",
  shipped: "border-violet-400/35 bg-violet-400/12 text-violet-200",
  delivered: "border-emerald-400/35 bg-emerald-400/12 text-emerald-200",
  cancelled: "border-red-400/35 bg-red-400/12 text-red-200",
};

function playNotificationChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const notes = [
        { freq: 587.33, start: 0, dur: 0.14 },
        { freq: 783.99, start: 0.12, dur: 0.14 },
        { freq: 1046.5, start: 0.24, dur: 0.32 },
        { freq: 1318.51, start: 0.36, dur: 0.45 },
      ];
      for (const note of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(note.freq, ctx.currentTime + note.start);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + note.start);
        gain.gain.linearRampToValueAtTime(0.45, ctx.currentTime + note.start + 0.02);
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          ctx.currentTime + note.start + note.dur
        );
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + note.start);
        osc.stop(ctx.currentTime + note.start + note.dur + 0.02);
      }
      window.setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 1200);
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance("New order received");
      utterance.lang = "en-US";
      utterance.rate = 0.98;
      utterance.pitch = 1.05;
      utterance.volume = 1;
      window.setTimeout(() => {
        try {
          window.speechSynthesis.speak(utterance);
        } catch {
          // Ignore blocked speech
        }
      }, 380);
    }
  } catch {
    // Ignore audio errors if blocked before user gesture
  }
}

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [summary, setSummary] = useState<OrderSummary>({
    totalOrders: 0,
    pendingOrders: 0,
    confirmedOrders: 0,
    deliveredOrders: 0,
    totalRevenuePkr: 0,
  });
  const [ntfyConfig, setNtfyConfig] = useState<NtfyConfigInfo | null>(null);
  const [storageStatus, setStorageStatus] = useState<StorageStatusInfo | null>(
    null
  );
  const [testAlertState, setTestAlertState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [topicCopied, setTopicCopied] = useState(false);

  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [dayFilter, setDayFilter] = useState<string>("all");
  const [todayKey, setTodayKey] = useState<string>("");
  const [yesterdayKey, setYesterdayKey] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [proofOrderId, setProofOrderId] = useState<string | null>(null);

  const prevCountRef = useRef<number | null>(null);

  useEffect(() => {
    if (!authToken) return;
    if (
      prevCountRef.current !== null &&
      orders.length > prevCountRef.current &&
      soundEnabled
    ) {
      playNotificationChime();
    }
    prevCountRef.current = orders.length;
  }, [authToken, orders.length, soundEnabled]);

  const fetchOrders = useCallback(async (token: string) => {
    try {
      const res = await fetch("/api/orders", {
        headers: { "x-admin-password": token },
        cache: "no-store",
      });

      if (res.status === 401) {
        localStorage.removeItem("manvor_admin_key");
        setAuthToken(null);
        setAuthError("Invalid password. Please try again.");
        return false;
      }

      const data = await res.json();
      if (res.ok && data.ok) {
        const incoming: OrderRecord[] = data.orders || [];
        setOrders(incoming);
        setSummary(data.summary);
        setNtfyConfig(data.ntfyConfig || null);
        setStorageStatus(data.storageStatus || null);
        setAuthToken(token);
        setLastUpdated(
          new Date().toLocaleTimeString("en-PK", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
        const now = new Date();
        const yest = new Date(now);
        yest.setDate(now.getDate() - 1);
        setTodayKey(getLocalDayKey(now.toISOString()));
        setYesterdayKey(getLocalDayKey(yest.toISOString()));
        return true;
      }
    } catch {
      // Keep current view on transient network drop
    }
    return false;
  }, []);

  // Restore saved password session & live poll every 30 seconds (pauses when tab is hidden)
  useEffect(() => {
    const saved = localStorage.getItem("manvor_admin_key");
    const initialToken = authToken || saved;
    if (!initialToken) return;

    let cancelled = false;
    const sync = async () => {
      if (!cancelled) await fetchOrders(initialToken);
    };

    const initTimer = window.setTimeout(() => {
      void sync();
    }, 0);
    const intervalId = window.setInterval(() => {
      if (!document.hidden) {
        void sync();
      }
    }, 30000);
    const onVisibilityChange = () => {
      if (!document.hidden) {
        void sync();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [authToken, fetchOrders]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const trimmed = password.trim();
    if (!trimmed) return;
    setLoading(true);
    const ok = await fetchOrders(trimmed);
    setLoading(false);
    if (ok) {
      localStorage.setItem("manvor_admin_key", trimmed);
      setAuthToken(trimmed);
      setPassword("");
    }
  };

  const handleManualRefresh = async () => {
    if (!authToken) return;
    setLoading(true);
    await fetchOrders(authToken);
    setLoading(false);
  };

  const handleStatusChange = async (id: string, nextStatus: OrderStatus) => {
    if (!authToken) return;
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": authToken,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await fetchOrders(authToken);
    }
  };

  const handleDelete = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "x-admin-password": authToken },
    });
    if (res.ok) {
      await fetchOrders(authToken);
    }
  };

  const handlePaymentAction = async (
    id: string,
    paymentAction: "verify" | "reject"
  ) => {
    if (!authToken) return;
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": authToken,
      },
      body: JSON.stringify({ paymentAction }),
    });
    if (res.ok) {
      await fetchOrders(authToken);
    }
  };

  const handleViewProof = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}/proof`, {
      headers: { "x-admin-password": authToken },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    setProofOrderId(id);
    setProofPreviewUrl(url);
  };

  const handleSendTestAlert = async () => {
    if (!authToken) return;
    setTestAlertState("sending");
    try {
      const res = await fetch("/api/ntfy/test", {
        method: "POST",
        headers: { "x-admin-password": authToken },
      });
      setTestAlertState(res.ok ? "sent" : "error");
      window.setTimeout(() => setTestAlertState("idle"), 3000);
    } catch {
      setTestAlertState("error");
      window.setTimeout(() => setTestAlertState("idle"), 3000);
    }
  };

  const handleCopyTopic = () => {
    if (!ntfyConfig?.topic) return;
    void navigator.clipboard.writeText(ntfyConfig.topic);
    setTopicCopied(true);
    window.setTimeout(() => setTopicCopied(false), 2000);
  };

  const availableDays = Array.from(
    new Set(orders.map((o) => getLocalDayKey(o.createdAt)))
  ).sort((a, b) => (a < b ? 1 : -1));

  const dayScopedOrders =
    dayFilter === "all"
      ? orders
      : orders.filter((order) => getLocalDayKey(order.createdAt) === dayFilter);

  const statusCounts: Record<OrderStatus, number> = {
    pending: 0,
    confirmed: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };
  let scopedRevenuePkr = 0;

  for (const order of dayScopedOrders) {
    if (order.status in statusCounts) {
      statusCounts[order.status] += 1;
    }
    if (order.status !== "cancelled") {
      scopedRevenuePkr += order.totalPkr ?? order.subtotalPkr;
    }
  }

  const filteredOrders = dayScopedOrders.filter((order) => {
    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      order.id.toLowerCase().includes(q) ||
      order.customer.fullName.toLowerCase().includes(q) ||
      order.customer.phone.toLowerCase().includes(q) ||
      order.customer.city.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const groupedByDay: {
    dayKey: string;
    label: string;
    orders: OrderRecord[];
    revenuePkr: number;
  }[] = [];

  for (const order of filteredOrders) {
    const key = getLocalDayKey(order.createdAt);
    let group = groupedByDay.find((g) => g.dayKey === key);
    if (!group) {
      group = {
        dayKey: key,
        label: formatDayLabel(key, todayKey, yesterdayKey),
        orders: [],
        revenuePkr: 0,
      };
      groupedByDay.push(group);
    }
    group.orders.push(order);
    if (order.status !== "cancelled") {
      group.revenuePkr += order.totalPkr ?? order.subtotalPkr;
    }
  }

  if (!authToken) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#05070c] px-4 text-[#f3f5fa]">
        <div className="w-full max-w-sm rounded-[18px] border border-[#f3f5fa]/16 bg-[#0a0d16] p-6 sm:p-7">
          <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.12em] text-[#f3f5fa]/60">
            <span>MANVOR ATELIER</span>
            <Lock className="size-3.5" />
          </div>
          <h1 className="font-display mt-3 text-xl font-extrabold uppercase tracking-[0.02em]">
            Admin Panel
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#f3f5fa]/64">
            Enter your admin password to view incoming jacket orders and live
            totals.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-pw"
                className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[#f3f5fa]/68"
              >
                Admin Password
              </label>
              <input
                id="admin-pw"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="h-11 w-full rounded-[10px] border border-[#f3f5fa]/18 bg-[#f3f5fa]/[0.04] px-3.5 text-sm text-[#f3f5fa] placeholder:text-[#f3f5fa]/35 focus:border-[#f3f5fa]/60 focus:outline-none"
              />
            </div>

            {authError && (
              <p className="rounded-[10px] border border-red-400/35 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                {authError}
              </p>
            )}

            <Button type="submit" disabled={loading} className="h-11 w-full">
              {loading ? "Checking..." : "Open Orders Dashboard"}
            </Button>
          </form>

          <div className="mt-5 border-t border-[#f3f5fa]/14 pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#f3f5fa]/65 hover:text-[#f3f5fa]"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to MANVOR store</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#05070c] px-4 py-6 text-[#f3f5fa] sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl">
        {/* Top Bar */}
        <header className="flex flex-col gap-4 border-b border-[#f3f5fa]/16 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="font-display text-lg font-extrabold uppercase tracking-[0.02em]"
              >
                MANVOR
              </Link>
              <span className="rounded-full border border-[#f3f5fa]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#f3f5fa]/75">
                Orders Admin
              </span>
            </div>
            <p className="mt-1 text-xs text-[#f3f5fa]/60">
              Live order feed · Auto-refreshes every 30s
              {lastUpdated ? ` · Last sync ${lastUpdated}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playNotificationChime();
              }}
              className="gap-1.5"
            >
              {soundEnabled ? (
                <Bell className="size-3.5" />
              ) : (
                <BellOff className="size-3.5" />
              )}
              <span>{soundEnabled ? "Order Voice On" : "Order Voice Off"}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => playNotificationChime()}
              className="gap-1.5"
            >
              <span>Test Sound</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              className="gap-1.5"
            >
              <RefreshCw
                className={cn("size-3.5", loading && "animate-spin")}
              />
              <span>Refresh</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                localStorage.removeItem("manvor_admin_key");
                setAuthToken(null);
              }}
              className="gap-1.5 text-[#f3f5fa]/70"
            >
              <LogOut className="size-3.5" />
              <span>Logout</span>
            </Button>
          </div>
        </header>

        {/* Summary Stats (All Statuses + Revenue) */}
        <section className="mt-6 space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={cn(
                "rounded-[14px] border bg-[#0a0d16] p-4 text-left transition-colors cursor-pointer",
                statusFilter === "all"
                  ? "border-[#f3f5fa]/55"
                  : "border-[#f3f5fa]/16 hover:border-[#f3f5fa]/35"
              )}
            >
              <div className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#f3f5fa]/65">
                Total Orders
              </div>
              <div className="font-display mt-2 text-2xl font-light tabular-nums">
                {dayFilter === "all" ? summary.totalOrders : dayScopedOrders.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("pending")}
              className={cn(
                "rounded-[14px] border bg-[#0a0d16] p-4 text-left transition-colors cursor-pointer",
                statusFilter === "pending"
                  ? "border-amber-300/70"
                  : "border-[#f3f5fa]/16 hover:border-amber-300/35"
              )}
            >
              <div className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-amber-200/85">
                Pending
              </div>
              <div className="font-display mt-2 text-2xl font-light tabular-nums text-amber-200">
                {statusCounts.pending}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("confirmed")}
              className={cn(
                "rounded-[14px] border bg-[#0a0d16] p-4 text-left transition-colors cursor-pointer",
                statusFilter === "confirmed"
                  ? "border-sky-300/70"
                  : "border-[#f3f5fa]/16 hover:border-sky-300/35"
              )}
            >
              <div className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-sky-200/85">
                Confirmed
              </div>
              <div className="font-display mt-2 text-2xl font-light tabular-nums text-sky-200">
                {statusCounts.confirmed}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("shipped")}
              className={cn(
                "rounded-[14px] border bg-[#0a0d16] p-4 text-left transition-colors cursor-pointer",
                statusFilter === "shipped"
                  ? "border-violet-300/70"
                  : "border-[#f3f5fa]/16 hover:border-violet-300/35"
              )}
            >
              <div className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-violet-200/85">
                Shipped
              </div>
              <div className="font-display mt-2 text-2xl font-light tabular-nums text-violet-200">
                {statusCounts.shipped}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("delivered")}
              className={cn(
                "rounded-[14px] border bg-[#0a0d16] p-4 text-left transition-colors cursor-pointer",
                statusFilter === "delivered"
                  ? "border-emerald-300/70"
                  : "border-[#f3f5fa]/16 hover:border-emerald-300/35"
              )}
            >
              <div className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-emerald-200/85">
                Delivered
              </div>
              <div className="font-display mt-2 text-2xl font-light tabular-nums text-emerald-200">
                {statusCounts.delivered}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("cancelled")}
              className={cn(
                "rounded-[14px] border bg-[#0a0d16] p-4 text-left transition-colors cursor-pointer",
                statusFilter === "cancelled"
                  ? "border-red-300/70"
                  : "border-[#f3f5fa]/16 hover:border-red-300/35"
              )}
            >
              <div className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-red-200/85">
                Cancelled
              </div>
              <div className="font-display mt-2 text-2xl font-light tabular-nums text-red-200">
                {statusCounts.cancelled}
              </div>
            </button>
          </div>

          {/* Day Filter + Revenue Bar */}
          <div className="flex flex-col justify-between gap-3 rounded-[14px] border border-[#f3f5fa]/16 bg-[#0a0d16] p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#f3f5fa]/70">
                <Calendar className="size-3.5" />
                <span>Day View:</span>
              </span>

              <button
                type="button"
                onClick={() => setDayFilter("all")}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  dayFilter === "all"
                    ? "border-[#f3f5fa] bg-[#f3f5fa] text-[#05070c]"
                    : "border-[#f3f5fa]/18 text-[#f3f5fa]/75 hover:border-[#f3f5fa]/45"
                )}
              >
                All Days ({orders.length})
              </button>

              {todayKey && (
                <button
                  type="button"
                  onClick={() => setDayFilter(todayKey)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                    dayFilter === todayKey
                      ? "border-[#f3f5fa] bg-[#f3f5fa] text-[#05070c]"
                      : "border-[#f3f5fa]/18 text-[#f3f5fa]/75 hover:border-[#f3f5fa]/45"
                  )}
                >
                  Today (
                  {orders.filter((o) => getLocalDayKey(o.createdAt) === todayKey).length}
                  )
                </button>
              )}

              {availableDays.length > 0 && (
                <select
                  aria-label="Filter orders by specific date"
                  value={dayFilter}
                  onChange={(e) => setDayFilter(e.target.value)}
                  className="h-8 rounded-full border border-[#f3f5fa]/20 bg-[#05070c] px-3 text-xs font-medium text-[#f3f5fa] focus:border-[#f3f5fa]/55 focus:outline-none cursor-pointer"
                >
                  <option value="all">All Dates</option>
                  {availableDays.map((dk) => (
                    <option key={dk} value={dk}>
                      {formatDayLabel(dk, todayKey, yesterdayKey)} (
                      {orders.filter((o) => getLocalDayKey(o.createdAt) === dk).length}
                      )
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-baseline justify-between gap-3 border-t border-[#f3f5fa]/12 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#f3f5fa]/60">
                {dayFilter === "all" ? "Total Revenue" : "Day Revenue"}
              </span>
              <span className="font-display text-xl font-light tabular-nums text-[#f3f5fa]">
                {formatPKR(
                  dayFilter === "all" ? summary.totalRevenuePkr : scopedRevenuePkr
                )}
              </span>
            </div>
          </div>
        </section>

        {/* Database Warning Banner on Vercel when Redis/KV is not connected yet */}
        {storageStatus?.isVercelWithoutDb && (
          <div className="mt-4 rounded-[14px] border border-red-400/35 bg-red-500/10 p-4 text-xs text-red-100">
            <strong>Cloud Database Not Connected on Vercel:</strong> Orders
            cannot persist on Vercel&apos;s temporary file system. In{" "}
            <strong>Vercel Dashboard → Storage → Create → Upstash Redis</strong>{" "}
            (free), connect a Redis store to this project and redeploy — orders
            will immediately start saving here permanently.
          </div>
        )}

        {/* ntfy Free Push Notification Banner */}
        {ntfyConfig && (
          <div
            className={cn(
              "mt-4 flex flex-col justify-between gap-3 rounded-[14px] border p-4 text-xs sm:flex-row sm:items-center",
              ntfyConfig.configured
                ? "border-emerald-400/25 bg-emerald-500/8 text-emerald-100"
                : "border-amber-400/25 bg-amber-500/8 text-amber-100"
            )}
          >
            <div className="flex items-start gap-2.5 sm:items-center">
              {ntfyConfig.configured ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300 sm:mt-0" />
              ) : (
                <Clock className="mt-0.5 size-4 shrink-0 text-amber-300 sm:mt-0" />
              )}
              <div>
                {ntfyConfig.configured ? (
                  <span>
                    Free <strong>ntfy</strong> push notifications active.
                    Subscribe in the <strong>ntfy</strong> mobile app to topic:{" "}
                    <code className="rounded bg-black/40 px-1.5 py-0.5 font-bold text-white">
                      {ntfyConfig.topic}
                    </code>
                  </span>
                ) : (
                  <span>
                    To receive 100% free instant push notifications on your
                    phone, add <code>NTFY_TOPIC</code> in Vercel Environment
                    Variables (or <code>.env.local</code>) and subscribe in the{" "}
                    <strong>ntfy</strong> app.
                  </span>
                )}
              </div>
            </div>

            {ntfyConfig.configured && (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyTopic}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/35 bg-emerald-400/12 px-3 py-1.5 text-[11px] font-bold text-emerald-100 hover:bg-emerald-400/20 cursor-pointer"
                >
                  {topicCopied ? (
                    <>
                      <Check className="size-3" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3" />
                      <span>Copy Topic</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleSendTestAlert}
                  disabled={testAlertState === "sending"}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-3 py-1.5 text-[11px] font-bold text-black hover:bg-emerald-300 cursor-pointer disabled:opacity-60"
                >
                  <Send className="size-3" />
                  <span>
                    {testAlertState === "sending"
                      ? "Sending..."
                      : testAlertState === "sent"
                        ? "Test Sent!"
                        : testAlertState === "error"
                          ? "Failed"
                          : "Send Test Alert"}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Filter & Search Bar */}
        <section className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                statusFilter === "all"
                  ? "border-[#f3f5fa] bg-[#f3f5fa] text-[#05070c]"
                  : "border-[#f3f5fa]/18 text-[#f3f5fa]/75 hover:border-[#f3f5fa]/45"
              )}
            >
              All ({dayScopedOrders.length})
            </button>
            {STATUS_OPTIONS.map((st) => (
              <button
                key={st.value}
                type="button"
                onClick={() => setStatusFilter(st.value)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  statusFilter === st.value
                    ? "border-[#f3f5fa] bg-[#f3f5fa] text-[#05070c]"
                    : "border-[#f3f5fa]/18 text-[#f3f5fa]/75 hover:border-[#f3f5fa]/45"
                )}
              >
                {st.label} ({statusCounts[st.value]})
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#f3f5fa]/45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, name, city, phone..."
              className="h-10 w-full rounded-full border border-[#f3f5fa]/18 bg-[#0a0d16] pl-9 pr-4 text-xs text-[#f3f5fa] placeholder:text-[#f3f5fa]/40 focus:border-[#f3f5fa]/50 focus:outline-none"
            />
          </div>
        </section>

        {/* Orders List (Grouped Day-by-Day) */}
        <section className="mt-6 space-y-8">
          {filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[16px] border border-[#f3f5fa]/14 bg-[#0a0d16] py-16 text-center">
              <Package
                className="size-9 text-[#f3f5fa]/35"
                strokeWidth={1.4}
              />
              <p className="mt-3 text-sm text-[#f3f5fa]/65">
                {orders.length === 0
                  ? "No orders received yet. New customer orders will appear here automatically."
                  : "No orders match the selected day or filter."}
              </p>
            </div>
          ) : (
            groupedByDay.map((dayGroup) => (
              <div key={dayGroup.dayKey} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#f3f5fa] bg-[#f3f5fa] px-4 py-3 text-[#05070c] shadow-lg">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="flex size-7 items-center justify-center rounded-full bg-[#05070c]/12 text-[#05070c]">
                      <Calendar className="size-3.5" />
                    </span>
                    <h2 className="text-[15px] font-bold tracking-[0.01em] text-[#05070c] sm:text-base">
                      {dayGroup.label}
                    </h2>
                    <span className="rounded-full bg-[#05070c] px-2.5 py-0.5 text-[11px] font-bold text-[#f3f5fa]">
                      {dayGroup.orders.length}{" "}
                      {dayGroup.orders.length === 1 ? "order" : "orders"}
                    </span>
                  </div>
                  <div className="rounded-full bg-[#05070c] px-3 py-1 text-xs font-bold tabular-nums text-[#f3f5fa]">
                    Day Total: {formatPKR(dayGroup.revenuePkr)}
                  </div>
                </div>

                <div className="space-y-4">
                  {dayGroup.orders.map((order) => {
              return (
                <article
                  key={order.id}
                  className="rounded-[16px] border border-[#f3f5fa]/16 bg-[#0a0d16] p-4 sm:p-6"
                >
                  {/* Card Header */}
                  <div className="flex flex-col gap-3 border-b border-[#f3f5fa]/12 pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display text-sm font-bold tracking-[0.04em]">
                        {order.id}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em]",
                          STATUS_STYLES[order.status]
                        )}
                      >
                        {order.status}
                      </span>
                      <span className="text-xs text-[#f3f5fa]/55">
                        {new Date(order.createdAt).toLocaleString("en-PK", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Update status for ${order.id}`}
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(
                            order.id,
                            e.target.value as OrderStatus
                          )
                        }
                        className="h-9 rounded-full border border-[#f3f5fa]/22 bg-[#05070c] px-3 text-xs font-medium text-[#f3f5fa] focus:border-[#f3f5fa]/60 focus:outline-none cursor-pointer"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => handleDelete(order.id)}
                        aria-label={`Delete order ${order.id}`}
                        className="flex size-9 items-center justify-center rounded-full border border-[#f3f5fa]/16 text-[#f3f5fa]/50 transition-colors hover:border-red-400/50 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Customer + Items Split */}
                  <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div className="space-y-2 text-xs">
                      <div className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#f3f5fa]/50">
                        Customer &amp; Delivery Address
                      </div>
                      <div className="text-sm font-bold text-[#f3f5fa]">
                        {order.customer.fullName}
                      </div>
                      <div className="flex items-center gap-2 text-[#f3f5fa]/80">
                        <Phone className="size-3.5 text-[#f3f5fa]/50" />
                        <a
                          href={`tel:${order.customer.phone}`}
                          className="underline underline-offset-4 hover:text-white"
                        >
                          {order.customer.phone}
                        </a>
                      </div>
                      <div className="flex items-start gap-2 text-[#f3f5fa]/80">
                        <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#f3f5fa]/50" />
                        <span>
                          {order.customer.address},{" "}
                          <strong className="text-[#f3f5fa]">
                            {order.customer.city}
                          </strong>
                        </span>
                      </div>
                      {order.customer.notes && (
                        <div className="rounded-[8px] border border-[#f3f5fa]/12 bg-[#f3f5fa]/[0.03] px-3 py-2 text-[#f3f5fa]/70">
                          Note: {order.customer.notes}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#f3f5fa]/50">
                          <span>Jacket Items ({order.paymentMethod})</span>
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase",
                              order.paymentStatus === "paid"
                                ? "border-emerald-400/35 bg-emerald-400/12 text-emerald-200"
                                : order.paymentStatus === "pending_verification"
                                  ? "border-sky-400/35 bg-sky-400/12 text-sky-200"
                                  : order.paymentStatus === "failed"
                                    ? "border-red-400/35 bg-red-400/12 text-red-200"
                                    : "border-amber-400/35 bg-amber-400/12 text-amber-200"
                            )}
                          >
                            {order.paymentStatus.replace("_", " ")}
                          </span>
                        </div>
                        {order.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between rounded-[10px] border border-[#f3f5fa]/12 bg-[#f3f5fa]/[0.025] px-3 py-2 text-xs"
                          >
                            <div>
                              <div className="font-medium text-[#f3f5fa]">
                                {item.title}
                              </div>
                              <div className="text-[#f3f5fa]/60">
                                {item.colorName} · Size {item.size} ×{" "}
                                {item.quantity}
                              </div>
                            </div>
                            <span className="font-bold tabular-nums">
                              {formatPKR(item.lineTotalPkr)}
                            </span>
                          </div>
                        ))}
                        {order.codFeePkr > 0 && (
                          <div className="flex items-center justify-between px-1 text-xs text-amber-200/85">
                            <span>COD Extra Charge</span>
                            <span className="font-bold tabular-nums">
                              +{formatPKR(order.codFeePkr)}
                            </span>
                          </div>
                        )}
                        {order.transactionRef && (
                          <div className="space-y-2 rounded-[10px] border border-sky-400/25 bg-sky-400/10 p-3 text-xs text-sky-100">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span>
                                TID:{" "}
                                <strong className="tabular-nums">
                                  {order.transactionRef}
                                </strong>
                              </span>
                              {order.hasPaymentProof && (
                                <button
                                  type="button"
                                  onClick={() => handleViewProof(order.id)}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/35 bg-sky-400/15 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.06em] text-sky-100 hover:bg-sky-400/25 cursor-pointer"
                                >
                                  <Eye className="size-3" />
                                  <span>View Receipt</span>
                                </button>
                              )}
                            </div>

                            {order.paymentStatus === "pending_verification" && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePaymentAction(order.id, "verify")
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-bold text-black hover:bg-emerald-400 cursor-pointer"
                                >
                                  <ShieldCheck className="size-3.5" />
                                  <span>Verify &amp; Confirm</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePaymentAction(order.id, "reject")
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-full border border-red-400/45 bg-red-500/20 px-3 py-1 text-[11px] font-bold text-red-100 hover:bg-red-500/35 cursor-pointer"
                                >
                                  <XCircle className="size-3.5" />
                                  <span>Reject Fake TID</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f3f5fa]/12 pt-3">
                        <div>
                          <span className="text-xs text-[#f3f5fa]/60">
                            Total ({order.paymentMethod}):{" "}
                          </span>
                          <span className="text-base font-bold tabular-nums">
                            {formatPKR(order.totalPkr ?? order.subtotalPkr)}
                          </span>
                        </div>

                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="border-emerald-400/40 bg-emerald-500/12 text-emerald-200 hover:border-emerald-400/70 hover:bg-emerald-500/22 hover:text-emerald-100"
                        >
                          <a
                            href={buildWhatsAppConfirmationLink(order)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="gap-1.5"
                          >
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.9"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="size-3.5"
                            >
                              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                            </svg>
                            <span>WhatsApp Customer</span>
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
                  })}
                </div>
              </div>
            ))
          )}
        </section>
      </div>

      {/* Receipt Proof Viewer Dialog */}
      <Dialog
        open={Boolean(proofPreviewUrl)}
        onOpenChange={(open) => {
          if (!open && proofPreviewUrl) {
            URL.revokeObjectURL(proofPreviewUrl);
            setProofPreviewUrl(null);
            setProofOrderId(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Payment Receipt — {proofOrderId}</DialogTitle>
            <DialogDescription>
              Verify amount and Transaction ID in your JazzCash / Easypaisa app
              before approving.
            </DialogDescription>
          </DialogHeader>
          {proofPreviewUrl && (
            <div className="overflow-hidden rounded-[12px] border border-[#f3f5fa]/16 bg-[#05070c]">
              <img
                src={proofPreviewUrl}
                alt={`Payment receipt for ${proofOrderId}`}
                className="max-h-[70vh] w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
