import { expireCampaigns, listActiveCampaigns } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { CampaignCard, Empty } from "../components/ui";

export const dynamic = "force-dynamic";

export default async function Campaigns() {
  expireCampaigns();
  const { t } = await getT();
  const list = listActiveCampaigns();
  return (
    <div>
      <h1 className="mb-6 text-2xl font-black">{t("live_campaigns")}</h1>
      {list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <CampaignCard key={c.id} c={c} t={t} />
          ))}
        </div>
      ) : (
        <Empty>{t("no_campaigns")}</Empty>
      )}
    </div>
  );
}
