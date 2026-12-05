import { connection, NextResponse } from "next/server";
import { COD_FEE_PKR } from "@/data/jacket";
import { getSafepayConfig } from "@/lib/safepay";

const DEFAULT_WALLET_NUMBER = "03296550845";
const DEPRECATED_WALLET_NUMBER = "03354277865";

function resolveWalletNumber(raw: string | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed || trimmed === DEPRECATED_WALLET_NUMBER) {
    return DEFAULT_WALLET_NUMBER;
  }
  return trimmed;
}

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
      jazzcash: resolveWalletNumber(process.env.NEXT_PUBLIC_JAZZCASH_NUMBER),
      easypaisa: resolveWalletNumber(process.env.NEXT_PUBLIC_EASYPAISA_NUMBER),
      bankName:
        process.env.NEXT_PUBLIC_BANK_NAME?.trim() ||
        "United Bank Limited (UBL)",
      bankIban:
        process.env.NEXT_PUBLIC_BANK_IBAN?.trim() ||
        "PK14UNIL0109000323244404",
      bankDetails: process.env.NEXT_PUBLIC_BANK_DETAILS?.trim() || "",
    },
  });
}
