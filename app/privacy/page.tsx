import type { Metadata } from "next";
import { getLang } from "@/lib/i18n";
import { LegalPage, contact } from "../components/legal";

export const metadata: Metadata = { title: "Privacy Policy — ShalClip" };

export default async function Privacy() {
  const lang = await getLang();
  return (
    <LegalPage
      title="Privacy Policy"
      updated="29 November 2026"
      intro={
        lang === "my"
          ? "အကျဉ်းချုပ် — ShalClip က ငွေပေးဖို့နဲ့ view အတု စစ်ဖို့ လိုတဲ့ အချက်အလက်ကိုပဲ သိမ်းပါတယ်။ TikTok နဲ့ login ဝင်ရင် သင့် username၊ profile နဲ့ ShalClip မှာ တင်တဲ့ ဗီဒီယိုတွေရဲ့ view/like အရေအတွက်ကိုပဲ ဖတ်ပါတယ် — သင့်ကိုယ်စား ဘာမှ မတင်ပါ။ ဘယ်အချိန်မဆို ဖျက်ခိုင်းနိုင်ပါတယ်။"
          : undefined
      }
    >
      <p>
        ShalClip (&quot;we&quot;) is a marketplace in Myanmar where streamers, brands and creators pay clippers for verified views on short
        videos. This policy explains what we collect, why, and your choices.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Account details you give us: username, display name, password (stored only as a salted hash), optional phone number.</li>
        <li>Payout details you give us: payment method (KBZPay, WavePay, AYA Pay, CB Pay or bank), account number and account name.</li>
        <li>Campaign and clip data: clip links you submit, their view, like, comment and share counts over time, and review decisions.</li>
        <li>Payment proof you upload (deposit slips, analytics screenshots).</li>
        <li>Basic technical data: IP address for rate limiting and a session cookie to keep you signed in.</li>
      </ul>

      <h2>When you log in with TikTok</h2>
      <p>If you choose &quot;Continue with TikTok&quot;, TikTok asks for your permission and then shares with us:</p>
      <ul>
        <li>
          <b>user.info.basic / user.info.profile</b> — your TikTok open ID, username, display name and avatar, so we know the account is
          really yours.
        </li>
        <li>
          <b>user.info.stats</b> — follower and video counts, shown to you on your accounts page and used as a fake-view risk signal.
        </li>
        <li>
          <b>video.list</b> — view, like, comment and share counts of <i>your own</i> videos that you submit to a campaign, so we can pay you
          for real views.
        </li>
      </ul>
      <p>
        We never post, edit, delete or message anything on your TikTok account. Access and refresh tokens are stored encrypted on our server
        and are only used for the purposes above. You can disconnect at any time by removing the account in ShalClip or in your TikTok app
        settings (Security → Manage app permissions).
      </p>

      <h2>How we use data</h2>
      <ul>
        <li>To run campaigns, calculate earnings and send payouts.</li>
        <li>To detect fake or bought views (engagement checks, view-curve checks, account checks) and prevent fraud.</li>
        <li>To show public campaign leaderboards (display name, views and earnings of approved clips).</li>
      </ul>
      <p>We do not sell personal data and we do not use it for advertising.</p>

      <h2>Sharing</h2>
      <p>
        Brands see the clips submitted to their own campaigns (link, TikTok handle, display name, views and engagement). Payment details are
        only seen by ShalClip admins who send payouts. We may disclose data if required by law.
      </p>

      <h2>Retention and deletion</h2>
      <p>
        We keep account and payment records while your account is active and as long as needed for accounting and fraud prevention. Ask us
        to delete your account and we will delete your personal data and TikTok tokens, except records we must keep by law.
      </p>

      <h2>Contact</h2>
      <p>Questions or deletion requests: {contact()}.</p>
    </LegalPage>
  );
}
