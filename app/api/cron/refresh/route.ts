import { expireCampaigns } from "@/lib/db";
import { refreshAutoViews } from "@/lib/views";

// Hit this every 1–3 hours from a cron / systemd timer:
//   curl -H "authorization: Bearer $CRON_SECRET" https://your-site/api/cron/refresh
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return new Response("Unauthorized", { status: 401 });
  expireCampaigns();
  const r = await refreshAutoViews();
  return Response.json(r);
}
