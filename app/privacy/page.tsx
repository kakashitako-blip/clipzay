import type { Metadata } from "next";
import { getLang } from "@/lib/i18n";
import { EnglishOriginal, LegalPage, contact } from "../components/legal";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Privacy Policy — ShalClip" : "ကိုယ်ရေးအချက်အလက် မူဝါဒ — ShalClip" };
}

export default async function Privacy() {
  const lang = await getLang();
  const english = (
    <>
        <p>
          ShalClip (&quot;we&quot;) is a marketplace in Myanmar where streamers, brands and creators pay clippers for verified views on short
          videos. This policy explains what we collect, why, and your choices.
        </p>

        <h2>What we collect</h2>
        <ul>
          <li>Account details you give us: username, display name, password (stored only as a salted hash), optional phone number.</li>
          <li>If you choose &quot;Continue with Google&quot;: your Google account ID, verified email address and name. We use them only to sign you in; the email is never shown to other users.</li>
          <li>Payout details you give us: payment method (KBZPay, WavePay, AYA Pay, CB Pay or bank), account number and account name.</li>
          <li>Campaign and clip data: clip links you submit, their view, like, comment and share counts over time, and review decisions.</li>
          <li>Payment proof you upload (deposit slips, analytics screenshots).</li>
          <li>Basic technical data: IP address for rate limiting and a session cookie to keep you signed in.</li>
          <li>
            Anonymous visit statistics from Cloudflare Web Analytics (pages viewed, country, device type, load speed). It sets no cookies
            and does not track you across other sites.
          </li>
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
    </>
  );

  if (lang === "en")
    return (
      <LegalPage title="Privacy Policy" updated="1 December 2026">
        {english}
      </LegalPage>
    );

  return (
    <LegalPage
      title="ကိုယ်ရေးအချက်အလက် မူဝါဒ"
      updatedLabel="နောက်ဆုံး ပြင်ဆင်သည့်နေ့ —"
      updated="၂၀၂၆ ဒီဇင်ဘာ ၁"
      intro="အကျဉ်းချုပ် — ShalClip က ငွေပေးဖို့နဲ့ view အတု စစ်ဖို့ လိုတဲ့ အချက်အလက်ကိုပဲ သိမ်းပါတယ်။ TikTok နဲ့ login ဝင်ရင် သင့် username၊ profile နဲ့ ShalClip မှာ တင်တဲ့ ဗီဒီယိုတွေရဲ့ view/like အရေအတွက်ကိုပဲ ဖတ်ပါတယ် — သင့်ကိုယ်စား ဘာမှ မတင်ပါ။ ဘယ်အချိန်မဆို ဖျက်ခိုင်းနိုင်ပါတယ်။"
    >
      <p className="text-sm text-muted">ဘာသာပြန်ချက်နှင့် ကွဲလွဲပါက အောက်ဆုံးရှိ အင်္ဂလိပ်ဗားရှင်းကို အတည်ယူပါသည်။</p>
      <p>
        ShalClip (&quot;ကျွန်ုပ်တို့&quot;) သည် streamer၊ brand နှင့် creator များက ဗီဒီယိုတိုများရှိ စစ်ဆေးပြီး view များအတွက် clipper များကို
        ငွေပေးသည့် မြန်မာနိုင်ငံရှိ marketplace တစ်ခု ဖြစ်ပါသည်။ ဤမူဝါဒတွင် ကျွန်ုပ်တို့ ဘာအချက်အလက်များ စုဆောင်းသည်၊ ဘာကြောင့်
        စုဆောင်းသည်နှင့် သင် ရွေးချယ်နိုင်သည့်အရာများကို ရှင်းပြထားပါသည်။
      </p>

      <h2>စုဆောင်းသော အချက်အလက်များ</h2>
      <ul>
        <li>သင်ပေးသော အကောင့်အချက်အလက် — username၊ display name၊ password (salted hash အဖြစ်သာ သိမ်းသည်)၊ ဖုန်းနံပါတ် (ထည့်လိုမှ)။</li>
        <li>&quot;Google နဲ့ ဆက်သွားမယ်&quot; ကို ရွေးလျှင် — Google account ID၊ အတည်ပြုထားသော email နှင့် နာမည်။ Login ဝင်ရန်အတွက်သာ သုံးပြီး email ကို အခြားသူများအား မပြပါ။</li>
        <li>
          သင်ပေးသော ငွေလက်ခံမည့် အချက်အလက် — ငွေပေးချေမှုနည်းလမ်း (KBZPay၊ WavePay၊ AYA Pay၊ CB Pay သို့မဟုတ် ဘဏ်)၊ အကောင့်နံပါတ်နှင့်
          အကောင့်အမည်။
        </li>
        <li>
          Campaign နှင့် ကလစ် အချက်အလက် — သင်ပေးပို့သော ကလစ် link များ၊ အချိန်နှင့်အမျှ view၊ like၊ comment၊ share အရေအတွက်များနှင့်
          စစ်ဆေးဆုံးဖြတ်ချက်များ။
        </li>
        <li>သင်တင်သော ငွေပေးချေမှု အထောက်အထားများ (ငွေလွှဲ slip၊ analytics screenshot)။</li>
        <li>အခြေခံ နည်းပညာ အချက်အလက် — တောင်းဆိုမှု အရေအတွက် ကန့်သတ်ရန် IP address နှင့် login ဆက်ရှိနေစေရန် session cookie။</li>
        <li>
          Cloudflare Web Analytics မှ အမည်မဖော်သော ဝင်ရောက်မှု စာရင်း (ကြည့်သော စာမျက်နှာ၊ နိုင်ငံ၊ စက်အမျိုးအစား၊ ဖွင့်ချိန်)။ ၎င်းသည်
          cookie မသုံးဘဲ အခြား website များတွင် သင့်ကို လိုက်မကြည့်ပါ။
        </li>
      </ul>

      <h2>TikTok ဖြင့် login ဝင်သောအခါ</h2>
      <p>&quot;TikTok ဖြင့် ဆက်လုပ်မယ်&quot; ကို ရွေးပါက TikTok က သင့်ခွင့်ပြုချက်ကို တောင်းပြီးမှ အောက်ပါတို့ကို ကျွန်ုပ်တို့ထံ မျှဝေပါသည် —</p>
      <ul>
        <li>
          <b>user.info.basic / user.info.profile</b> — အကောင့်သည် သင့်ကိုယ်ပိုင် ဖြစ်ကြောင်း သိရှိရန် TikTok open ID၊ username၊ display
          name နှင့် profile ပုံ။
        </li>
        <li>
          <b>user.info.stats</b> — follower နှင့် ဗီဒီယို အရေအတွက်။ သင့်အကောင့်များ စာမျက်နှာတွင် ပြသပြီး view အတု ဖြစ်နိုင်ခြေကို
          စစ်ရာတွင် အသုံးပြုသည်။
        </li>
        <li>
          <b>video.list</b> — view အစစ်အတွက် ငွေပေးနိုင်ရန် campaign သို့ သင်ပေးပို့သော <b>သင့်ကိုယ်ပိုင်</b> ဗီဒီယိုများ၏ view၊ like၊
          comment၊ share အရေအတွက်။
        </li>
      </ul>
      <p>
        သင့် TikTok အကောင့်တွင် ဘာမှ တင်ခြင်း၊ ပြင်ခြင်း၊ ဖျက်ခြင်း သို့မဟုတ် message ပို့ခြင်း လုံးဝ မပြုလုပ်ပါ။ Access နှင့် refresh token
        များကို ကျွန်ုပ်တို့ server တွင် encrypt လုပ်၍ သိမ်းဆည်းပြီး အထက်ပါ ရည်ရွယ်ချက်များအတွက်သာ အသုံးပြုပါသည်။ ShalClip တွင် အကောင့်ကို
        ဖယ်ရှားခြင်း သို့မဟုတ် TikTok app ၏ settings (Security → Manage app permissions) မှ အချိန်မရွေး ချိတ်ဆက်မှု ဖြုတ်နိုင်ပါသည်။
      </p>

      <h2>အချက်အလက်ကို အသုံးပြုပုံ</h2>
      <ul>
        <li>Campaign များ လည်ပတ်ရန်၊ ရငွေ တွက်ချက်ရန်နှင့် ငွေလွှဲပေးရန်။</li>
        <li>View အတု သို့မဟုတ် ဝယ်ထားသော view များကို ဖမ်းရန် (engagement၊ view curve နှင့် အကောင့် စစ်ဆေးမှုများ) နှင့် လိမ်လည်မှု ကာကွယ်ရန်။</li>
        <li>Campaign leaderboard များ ပြသရန် (display name၊ အတည်ပြုထားသော ကလစ်များ၏ view နှင့် ရငွေ)။</li>
      </ul>
      <p>ကိုယ်ရေးအချက်အလက်များကို မရောင်းချပါ။ ကြော်ငြာအတွက်လည်း အသုံးမပြုပါ။</p>

      <h2>မျှဝေခြင်း</h2>
      <p>
        Brand များသည် ၎င်းတို့ campaign များသို့ ပေးပို့ထားသော ကလစ်များ (link၊ TikTok handle၊ display name၊ view နှင့် engagement) ကိုသာ
        မြင်ရပါသည်။ ငွေပေးချေမှု အချက်အလက်များကို ငွေလွှဲပေးသော ShalClip admin များသာ မြင်ရပါသည်။ ဥပဒေအရ လိုအပ်ပါက အချက်အလက်များကို
        ထုတ်ပြန်နိုင်ပါသည်။
      </p>

      <h2>သိမ်းဆည်းချိန်နှင့် ဖျက်ခြင်း</h2>
      <p>
        သင့်အကောင့် အသုံးပြုနေသရွေ့နှင့် စာရင်းကိုင်ခြင်း၊ လိမ်လည်မှု ကာကွယ်ခြင်းအတွက် လိုအပ်သရွေ့ အကောင့်နှင့် ငွေပေးချေမှု မှတ်တမ်းများကို
        သိမ်းထားပါသည်။ အကောင့်ဖျက်ရန် တောင်းဆိုပါက ဥပဒေအရ သိမ်းထားရမည့် မှတ်တမ်းများမှလွဲ၍ သင့်ကိုယ်ရေးအချက်အလက်များနှင့် TikTok token
        များကို ဖျက်ပေးပါမည်။
      </p>

      <h2>ဆက်သွယ်ရန်</h2>
      <p>မေးခွန်းများ သို့မဟုတ် ဖျက်ရန် တောင်းဆိုချက်များ — {contact()}</p>

      <EnglishOriginal>{english}</EnglishOriginal>
    </LegalPage>
  );
}
