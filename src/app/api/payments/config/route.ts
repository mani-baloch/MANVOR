import { connection, NextResponse } from "next/server";
import { COD_FEE_PKR } from "@/data/jacket";
import { getSafepayConfig } from "@/lib/safepay";

export async function GET() {
  await connection();
  const safepay = getSafepayConfig();
  return NextResponse.json({
    safepayEnabled: safepay.enabled,
    safepayEnv: safepay.env,
    codFeePkr: COD_FEE_PKR,
    transferDetails: {
      accountTitle:
        process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_TITLE?.trim() ||
        "Muhammad Usman",
      jazzcash:
        process.env.NEXT_PUBLIC_JAZZCASH_NUMBER?.trim() || "03354277865",
      easypaisa:
        process.env.NEXT_PUBLIC_EASYPAISA_NUMBER?.trim() || "03354277865",
      bankDetails: process.env.NEXT_PUBLIC_BANK_DETAILS?.trim() || "",
    },
  });
}
