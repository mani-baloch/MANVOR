import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { sendNtfyTestAlert } from "@/lib/ntfy";

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const res = await sendNtfyTestAlert(req.nextUrl.origin);
  if (!res.sent) {
    return NextResponse.json(
      { ok: false, error: res.error || "Unable to send ntfy test alert." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
