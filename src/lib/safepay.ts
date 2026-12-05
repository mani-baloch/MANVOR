import crypto from "node:crypto";

export interface SafepayConfig {
  enabled: boolean;
  env: "sandbox" | "production";
  publicKey: string;
  secretKey: string;
}

export function getSafepayConfig(): SafepayConfig {
  const env =
    process.env.SAFEPAY_ENV?.trim().toLowerCase() === "production"
      ? "production"
      : "sandbox";
  const publicKey = process.env.SAFEPAY_PUBLIC_KEY?.trim() || "";
  const secretKey = process.env.SAFEPAY_SECRET_KEY?.trim() || "";
  return {
    enabled: Boolean(publicKey && secretKey),
    env,
    publicKey,
    secretKey,
  };
}

export async function createSafepayCheckout(params: {
  orderId: string;
  amountPkr: number;
  origin: string;
}): Promise<{ tracker: string; checkoutUrl: string }> {
  const cfg = getSafepayConfig();
  if (!cfg.enabled) {
    throw new Error("Safepay keys are not configured.");
  }

  const apiBase =
    cfg.env === "production"
      ? "https://api.getsafepay.com"
      : "https://sandbox.api.getsafepay.com";

  const initRes = await fetch(`${apiBase}/order/v1/init`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client: cfg.publicKey,
      amount: Math.round(params.amountPkr * 100), // PKR in paisas
      currency: "PKR",
      environment: cfg.env,
    }),
  });

  const json = (await initRes.json()) as {
    data?: { token?: string };
    status?: { errors?: unknown[]; message?: string };
  };

  const tracker = json.data?.token;
  if (!initRes.ok || !tracker) {
    throw new Error(
      `Safepay init failed (${initRes.status}): ${JSON.stringify(json.status || json)}`
    );
  }

  const hostedBase =
    cfg.env === "production"
      ? "https://www.getsafepay.com/components"
      : "https://sandbox.api.getsafepay.com/components";

  const callbackUrl = `${params.origin}/api/payments/safepay/callback?order_id=${encodeURIComponent(
    params.orderId
  )}`;
  const cancelUrl = `${params.origin}/?payment=cancelled&orderId=${encodeURIComponent(
    params.orderId
  )}`;

  const qs = new URLSearchParams({
    env: cfg.env,
    beacon: tracker,
    source: "custom",
    order_id: params.orderId,
    redirect_url: callbackUrl,
    cancel_url: cancelUrl,
  });

  return {
    tracker,
    checkoutUrl: `${hostedBase}?${qs.toString()}`,
  };
}

export function verifySafepaySignature(
  tracker: string,
  incomingSignature: string
): boolean {
  const cfg = getSafepayConfig();
  if (!cfg.secretKey || !tracker || !incomingSignature) return false;

  const expected = crypto
    .createHmac("sha256", cfg.secretKey)
    .update(tracker)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(incomingSignature.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
