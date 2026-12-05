import { NextRequest } from "next/server";

export function isAdminAuthorized(req: NextRequest): boolean {
  const expected = (process.env.ADMIN_PASSWORD || "manvor2026").trim();
  const supplied = (req.headers.get("x-admin-password") || "").trim();
  return supplied.length > 0 && supplied === expected;
}
