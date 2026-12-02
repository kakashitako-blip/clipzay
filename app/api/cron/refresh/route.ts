import { createHash, timingSafeEqual } from "node:crypto";
import { expireCampaigns } from "@/lib/db";
import { refreshAutoViews } from "@/lib/views";
import { sendBudgetAlerts } from "@/lib/telegram";

// constant-time compare (hash both sides so lengths always match)
const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

// Hit this every 1–3 hours from a cron / systemd timer:
//   curl -H "authorization: Bearer $CRON_SECRET" https://your-site/api/cron/refresh
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !same(req.headers.get("authorization") ?? "", `Bearer ${secret}`))
    return new Response("Unauthorized", { status: 401 });
  expireCampaigns();
  const r = await refreshAutoViews();
  sendBudgetAlerts(); // views credited this run may have pushed a campaign's budget low
  return Response.json(r);
}
