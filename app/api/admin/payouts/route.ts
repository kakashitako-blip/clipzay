import { payoutSheet } from "@/lib/db";
import { currentUser } from "@/lib/session";

// Friday payout sheet as CSV (opens in Excel / Google Sheets). Admins only.
export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "admin") return new Response("Not found", { status: 404 });
  // quote every cell; neutralise spreadsheet formulas (=, +, -, @) in user-typed fields
  const cell = (v: string | number) => {
    let s = String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = [["withdrawal_id", "requested_at_utc", "username", "name", "method", "account", "account_name", "amount_mmk", "banned"]];
  for (const w of payoutSheet())
    rows.push([String(w.id), w.created_at, w.username, w.display_name, w.method, w.account, w.account_name, String(w.amount), w.banned ? "yes" : ""]);
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n"); // BOM so Excel reads Burmese names
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="shalclip-payouts-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
