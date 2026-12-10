import type { Metadata } from "next";
import { getLang } from "@/lib/i18n";
import { FEE_PCT, HOLD_DAYS, MIN_WITHDRAW, mmk } from "@/lib/config";
import { EnglishOriginal, LegalPage, contact } from "../components/legal";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Terms of Service — ShalClip" : "ဝန်ဆောင်မှု စည်းမျဉ်းများ — ShalClip" };
}

export default async function Terms() {
  const lang = await getLang();
  const english = (
    <>
      <p>By using ShalClip you agree to these terms. If you don&apos;t agree, please don&apos;t use the service.</p>

      <h2>The service</h2>
      <p>
        Campaign makers (streamers, brands, creators) fund campaigns with a rate per 1,000 views. Clippers create short clips from the
        campaign&apos;s footage, post them on their own TikTok account and submit the link. Approved clips earn the rate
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
        <li>Minimum withdrawal is {mmk(MIN_WITHDRAW)}. You are responsible for correct payout details and any taxes.</li>
        <li>Follow TikTok&apos;s own rules and community guidelines.</li>
      </ul>

      <h2>Campaign makers</h2>
      <ul>
        <li>You must own or have the rights to the footage you provide and allow clippers to use it for your campaign.</li>
        <li>Campaigns start after your deposit is confirmed. ShalClip charges a {FEE_PCT}% platform fee on top of your budget (a 100,000 Ks budget costs 110,000 Ks); the full budget is the clipper pool.</li>
        <li>You pay only for verified views of approved clips. Unused budget is refunded when the campaign ends (less the platform fee).</li>
        <li>No illegal, hateful, political-campaign, gambling or adult content.</li>
      </ul>

      <h2>UGC videos</h2>
      <ul>
        <li>In a UGC campaign, creators upload a video file they made for the brief. You pay the set price only for videos you approve.</li>
        <li>
          Once you approve a video and it is paid for, you may post it on your own pages and use it in ads, for as long as you like. You may
          edit it (cut, subtitle, add your logo). You may not resell it or claim someone else made it.
        </li>
        <li>
          Creators: upload only your own work. Everyone who appears in the video must agree to it, and music must be free to use. A video
          that copies someone else&apos;s work is rejected, and if it is found after payment the money is taken back.
        </li>
        <li>
          A brand may ask for changes up to 2 times. The creator uploads a fixed version, and the brand then approves or rejects it.
        </li>
        <li>Videos that are not approved stay the creator&apos;s; the brand may not use them.</li>
        <li>
          Using, posting, editing or sharing a video that was not approved and paid for through ShalClip (including copies, screen
          recordings or parts of it) is a breach of these terms and of the creator&apos;s copyright. ShalClip will close the brand&apos;s
          account, and ShalClip and the creator may take legal action to recover at least the full video price plus costs.
        </li>
      </ul>

      <h2>Our role</h2>
      <p>
        ShalClip matches campaign makers and clippers and verifies views as well as it reasonably can. View counts come from TikTok or
        submitted proof; we may correct them if they turn out to be wrong or fraudulent. We can remove content or accounts that break these
        terms.
      </p>

      <h2>Liability</h2>
      <p>
        The service is provided as is. To the extent allowed by law, ShalClip is not liable for indirect losses, platform outages, or actions
        taken by TikTok or payment providers.
      </p>

      <h2>Contact</h2>
      <p>{contact()}</p>
    </>
  );

  if (lang === "en")
    return (
      <LegalPage title="Terms of Service" updated="10 December 2026">
        {english}
      </LegalPage>
    );

  return (
    <LegalPage
      title="ဝန်ဆောင်မှု စည်းမျဉ်းများ"
      updatedLabel="နောက်ဆုံး ပြင်ဆင်သည့်နေ့ —"
      updated="၂၀၂၆ ဒီဇင်ဘာ ၁၀"
      intro={`အကျဉ်းချုပ် — ကိုယ်ပိုင်အကောင့်က ကလစ်တွေပဲ တင်ပါ။ View ဝယ်ခြင်း၊ bot၊ TikTok Promote အပါအဝင် ပိုက်ဆံပေး boost လုံးဝ မလုပ်ရ။ ရငွေကို ${HOLD_DAYS} ရက် ထိန်းထားပြီး စစ်ပါတယ်။ View အတုဆိုရင် ရငွေပြန်ယူ၊ အကောင့် ban ပါမယ်။ Brand တွေက budget အပေါ် ${FEE_PCT}% platform ကြေး ထပ်ပေးရပါတယ်။`}
    >
      <p className="text-sm text-muted">ဘာသာပြန်ချက်နှင့် ကွဲလွဲပါက အောက်ဆုံးရှိ အင်္ဂလိပ်ဗားရှင်းကို အတည်ယူပါသည်။</p>
      <p>ShalClip ကို အသုံးပြုခြင်းဖြင့် ဤစည်းမျဉ်းများကို သဘောတူပါသည်။ သဘောမတူပါက ဝန်ဆောင်မှုကို အသုံးမပြုပါနှင့်။</p>

      <h2>ဝန်ဆောင်မှု</h2>
      <p>
        Campaign ဖန်တီးသူများ (streamer၊ brand၊ creator) က view ၁,၀၀၀ လျှင် ပေးမည့်နှုန်းဖြင့် campaign များကို ငွေထည့်ပါသည်။ Clipper
        များက campaign ၏ ဗီဒီယိုမှ ကလစ်တိုများ ပြုလုပ်ပြီး မိမိကိုယ်ပိုင် TikTok အကောင့်တွင် တင်ကာ link ကို ShalClip တွင် ပေးပို့ပါသည်။
        အတည်ပြုထားသော ကလစ်များသည် campaign တွင် budget ကျန်ရှိနေသရွေ့ စစ်ဆေးပြီးသော view များအတွက် ကလစ်တစ်ခုလျှင် အများဆုံး
        ကန့်သတ်ချက်အထိ ငွေရရှိပါသည်။
      </p>

      <h2>Clipper များ</h2>
      <ul>
        <li>
          ShalClip တွင် အတည်ပြုထားသော မိမိကိုယ်ပိုင်အကောင့်များမှ တင်ထားပြီး ထို campaign အတွက် ပြုလုပ်ကာ campaign ၏ လမ်းညွှန်ချက်အတိုင်း
          ဖြစ်သော ကလစ်များကိုသာ ပေးပို့ရပါမည်။
        </li>
        <li>
          Engagement အတုများကို လုံးဝ တားမြစ်ပါသည် — ဝယ်ထားသော သို့မဟုတ် bot ဖြင့်ရသော view၊ like၊ comment၊ follower များ၊ view-for-view
          အဖွဲ့များနှင့် ပိုက်ဆံပေး boost များ (TikTok Promote အပါအဝင်)။
        </li>
        <li>
          ရငွေများကို view အတု စစ်ဆေးရန် {HOLD_DAYS} ရက် ထိန်းထားပြီး ကလစ်ကို စစ်ဆေးနေစဉ် ရပ်ထားနိုင်ပါသည်။ လိမ်လည်မှု အတည်ဖြစ်ပါက
          ကလစ်ကို ပယ်ချမည်၊ ရငွေကို ပြန်နုတ်မည် (ငွေထုတ်ပြီးသား ဖြစ်ပါက နောင်ရငွေများမှ နုတ်ယူမည်) ဖြစ်ပြီး အကောင့်ကို ban နိုင်ပါသည်။
        </li>
        <li>
          ဆက်လက်တည်ရှိနေသော view များအတွက်သာ ငွေပေးပါသည်။ နောက်ပိုင်း view များ ကျဆင်းပါက (ဥပမာ TikTok က မမှန်ကန်သော view များကို
          ဖယ်ရှားပါက) ရငွေကိုလည်း လိုက်လျှော့ပါမည်။
        </li>
        <li>
          Clipper အသစ်များသည် ကလစ်အချို့ hold ကာလကို ပြဿနာမရှိ ကျော်ဖြတ်ပြီးသည်အထိ ကလစ်တစ်ခုလျှင် ကန့်သတ်ချက် နည်းပါသည်။ ထို့နောက်
          campaign ၏ ပုံမှန် အများဆုံးကန့်သတ်ချက်အတိုင်း ရရှိပါမည်။
        </li>
        <li>
          အနည်းဆုံး ငွေထုတ်ယူနိုင်သည့် ပမာဏမှာ {mmk(MIN_WITHDRAW, "ကျပ်")} ဖြစ်ပါသည်။ ငွေလက်ခံမည့် အချက်အလက် မှန်ကန်စေရန်နှင့် အခွန်များအတွက်
          သင့်တွင် တာဝန်ရှိပါသည်။
        </li>
        <li>TikTok ၏ စည်းမျဉ်းများနှင့် community guidelines များကို လိုက်နာရပါမည်။</li>
      </ul>

      <h2>Campaign ဖန်တီးသူများ</h2>
      <ul>
        <li>
          သင်ပေးသော ဗီဒီယိုများ၏ ပိုင်ဆိုင်ခွင့် သို့မဟုတ် အသုံးပြုခွင့် သင့်တွင် ရှိရမည်ဖြစ်ပြီး clipper များအား သင့် campaign အတွက်
          အသုံးပြုခွင့် ပေးရပါမည်။
        </li>
        <li>
          သင့်ငွေထည့်မှုကို အတည်ပြုပြီးမှ campaign စတင်ပါမည်။ ShalClip က platform ကြေး {FEE_PCT}% ကို budget အပေါ် ထပ်ယူပြီး
          (budget ၁၀၀,၀၀၀ ကျပ်ဆိုလျှင် ၁၁၀,၀၀၀ ကျပ်) budget အပြည့်သည် clipper များကို ပေးမည့် pool ဖြစ်ပါသည်။
        </li>
        <li>
          အတည်ပြုထားသော ကလစ်များ၏ စစ်ဆေးပြီး view များအတွက်သာ ပေးရပါသည်။ Campaign ပြီးဆုံးချိန်တွင် မသုံးရသေးသော budget ကို ပြန်အမ်းပါမည်
          (platform ကြေး မပါ)။
        </li>
        <li>တရားမဝင်သော၊ အမုန်းစကား၊ နိုင်ငံရေး မဲဆွယ်မှု၊ လောင်းကစား သို့မဟုတ် လူကြီးသာကြည့်ရန် အကြောင်းအရာ မပါရပါ။</li>
      </ul>

      <h2>UGC ဗီဒီယိုများ</h2>
      <ul>
        <li>UGC campaign တွင် creator များက brief အတိုင်း ရိုက်ထားသော ဗီဒီယို file ကို တင်ပါသည်။ Brand က approve လုပ်သော ဗီဒီယိုများအတွက်သာ သတ်မှတ်ဈေး ပေးရပါသည်။</li>
        <li>
          ဗီဒီယိုကို approve လုပ်ပြီး ငွေပေးပြီးသည်နှင့် brand သည် ၎င်းကို မိမိ page များတွင် တင်ခြင်း၊ ကြော်ငြာများတွင် သုံးခြင်းကို အချိန်အကန့်အသတ်မရှိ
          ပြုလုပ်နိုင်ပါသည်။ ဖြတ်ခြင်း၊ subtitle ထည့်ခြင်း၊ logo ထည့်ခြင်း လုပ်နိုင်ပါသည်။ ပြန်ရောင်းခြင်း၊ အခြားသူ ရိုက်သည်ဟု ပြောခြင်း မပြုရပါ။
        </li>
        <li>
          Creator များ — ကိုယ်တိုင် ရိုက်ထားသော ဗီဒီယိုကိုသာ တင်ပါ။ ဗီဒီယိုထဲ ပါဝင်သူအားလုံး သဘောတူရမည်ဖြစ်ပြီး သီချင်းသည် အခမဲ့သုံးခွင့်ရှိရပါမည်။
          အခြားသူ၏ လက်ရာကို ကူးထားလျှင် ပယ်ချမည်ဖြစ်ပြီး ငွေပေးပြီးမှ တွေ့လျှင် ငွေပြန်ယူပါမည်။
        </li>
        <li>Brand သည် ဗီဒီယိုတစ်ပုဒ်ကို ၂ ကြိမ်အထိ ပြင်ခိုင်းနိုင်ပါသည်။ Creator က ပြင်ပြီးသား ဗီဒီယိုကို ပြန်တင်ပြီး brand က approve သို့မဟုတ် ပယ်ချ လုပ်ပါသည်။</li>
        <li>Approve မဖြစ်သော ဗီဒီယိုများသည် creator ၏ ပိုင်ဆိုင်မှုသာ ဖြစ်ပြီး brand က အသုံးမပြုရပါ။</li>
        <li>
          ShalClip မှတစ်ဆင့် approve လုပ်ပြီး ငွေမပေးရသေးသော ဗီဒီယို (copy၊ screen record သို့မဟုတ် အပိုင်းအစ အပါအဝင်) ကို အသုံးပြုခြင်း၊ တင်ခြင်း၊
          ပြင်ခြင်း၊ မျှဝေခြင်းသည် ဤစည်းကမ်းနှင့် creator ၏ မူပိုင်ခွင့်ကို ချိုးဖောက်ခြင်း ဖြစ်ပါသည်။ ShalClip က brand ၏ account ကို ပိတ်မည်ဖြစ်ပြီး ShalClip နှင့်
          creator က ဗီဒီယိုဈေး အပြည့်နှင့် ကုန်ကျစရိတ်များ ပြန်ရရန် ဥပဒေကြောင်းအရ အရေးယူနိုင်ပါသည်။
        </li>
      </ul>

      <h2>ကျွန်ုပ်တို့၏ အခန်းကဏ္ဍ</h2>
      <p>
        ShalClip သည် campaign ဖန်တီးသူများနှင့် clipper များကို ချိတ်ဆက်ပေးပြီး view များကို ကျိုးကြောင်းဆီလျော်စွာ တတ်နိုင်သမျှ စစ်ဆေးပါသည်။
        View အရေအတွက်များကို TikTok သို့မဟုတ် ပေးပို့ထားသော အထောက်အထားများမှ ရယူပြီး မှားယွင်းကြောင်း သို့မဟုတ် လိမ်လည်မှုဖြစ်ကြောင်း
        တွေ့ရှိပါက ပြင်ဆင်နိုင်ပါသည်။ ဤစည်းမျဉ်းများကို ချိုးဖောက်သော အကြောင်းအရာ သို့မဟုတ် အကောင့်များကို ဖယ်ရှားနိုင်ပါသည်။
      </p>

      <h2>တာဝန်ယူမှု</h2>
      <p>
        ဝန်ဆောင်မှုကို ရှိသည့်အတိုင်း (as is) ပေးပါသည်။ ဥပဒေခွင့်ပြုသည့် အတိုင်းအတာအထိ သွယ်ဝိုက်ဆုံးရှုံးမှုများ၊ platform ပြတ်တောက်မှုများ
        သို့မဟုတ် TikTok နှင့် ငွေပေးချေမှု ဝန်ဆောင်မှုပေးသူများ၏ လုပ်ဆောင်ချက်များအတွက် ShalClip တွင် တာဝန်မရှိပါ။
      </p>

      <h2>ဆက်သွယ်ရန်</h2>
      <p>{contact()}</p>

      <EnglishOriginal>{english}</EnglishOriginal>
    </LegalPage>
  );
}
