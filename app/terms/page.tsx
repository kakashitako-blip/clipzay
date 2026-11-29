import type { Metadata } from "next";
import { getLang } from "@/lib/i18n";
import { FEE_PCT, HOLD_DAYS, MIN_WITHDRAW } from "@/lib/config";
import { LegalPage, contact } from "../components/legal";

export const metadata: Metadata = { title: "Terms of Service — ShalClip" };

export default async function Terms() {
  const lang = await getLang();
  return (
    <LegalPage
      title="Terms of Service"
      updated="29 November 2026"
      intro={
        lang === "my"
          ? `အကျဉ်းချုပ် — ကိုယ်ပိုင်အကောင့်က ကလစ်တွေပဲ တင်ပါ။ View ဝယ်ခြင်း၊ bot၊ TikTok Promote အပါအဝင် ပိုက်ဆံပေး boost လုံးဝ မလုပ်ရ။ ရငွေကို ${HOLD_DAYS} ရက် ထိန်းထားပြီး စစ်ပါတယ်။ View အတုဆိုရင် ရငွေပြန်ယူ၊ အကောင့် ban ပါမယ်။ Brand တွေက ${FEE_PCT}% platform ကြေး ပေးရပါတယ်။`
          : undefined
      }
    >
      <p>By using ShalClip you agree to these terms. If you don&apos;t agree, please don&apos;t use the service.</p>

      <h2>The service</h2>
      <p>
        Campaign makers (streamers, brands, creators) fund campaigns with a rate per 1,000 views. Clippers create short clips from the
        campaign&apos;s footage, post them on their own TikTok (or YouTube Shorts) account and submit the link. Approved clips earn the rate
        for verified views, up to the per-clip cap, while the campaign has budget.
      </p>

      <h2>Clippers</h2>
      <ul>
        <li>Only submit clips posted from accounts you own and have verified on ShalClip, made for that campaign and following its brief.</li>
        <li>
          Fake engagement is forbidden: bought or botted views, likes, comments or followers, view-for-view groups, and paid boosts
          (including TikTok Promote).
        </li>
        <li>
          Earnings are held for {HOLD_DAYS} days for fraud checks and may be paused while a clip is reviewed. Confirmed fraud means the clip
          is rejected, its earnings are reversed (including from future earnings if already withdrawn) and the account may be banned.
        </li>
        <li>
          You are paid for views that stay. If views drop later (for example TikTok removes invalid views), earnings are reduced to match.
        </li>
        <li>
          New clippers have a lower per-clip limit until a few of their clips have passed the hold period; then the campaign&apos;s full
          per-clip maximum applies.
        </li>
        <li>Minimum withdrawal is {MIN_WITHDRAW.toLocaleString("en-US")} Ks. You are responsible for correct payout details and any taxes.</li>
        <li>Follow TikTok&apos;s and YouTube&apos;s own rules and community guidelines.</li>
      </ul>

      <h2>Campaign makers</h2>
      <ul>
        <li>You must own or have the rights to the footage you provide and allow clippers to use it for your campaign.</li>
        <li>Campaigns start after your deposit is confirmed. ShalClip keeps a {FEE_PCT}% platform fee; the rest is the clipper pool.</li>
        <li>You pay only for verified views of approved clips. Unused budget is refunded when the campaign ends (less the platform fee).</li>
        <li>No illegal, hateful, political-campaign, gambling or adult content.</li>
      </ul>

      <h2>Our role</h2>
      <p>
        ShalClip matches campaign makers and clippers and verifies views as well as it reasonably can. View counts come from TikTok/YouTube or
        submitted proof; we may correct them if they turn out to be wrong or fraudulent. We can remove content or accounts that break these
        terms.
      </p>

      <h2>Liability</h2>
      <p>
        The service is provided as is. To the extent allowed by law, ShalClip is not liable for indirect losses, platform outages, or actions
        taken by TikTok, YouTube or payment providers.
      </p>

      <h2>Contact</h2>
      <p>{contact()}</p>
    </LegalPage>
  );
}
