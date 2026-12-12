import { limited } from "@/lib/ratelimit";
import { signUp } from "@/lib/session";
import { go, sameOrigin } from "@/lib/auth-post";
import { googleConfigured } from "@/lib/google-auth";
import { PRIVATE_MODE } from "@/lib/config";

// Plain form POST from /signup. Errors go back as ?e=<code>; role and username are kept (never the password).
export async function POST(req: Request) {
  if (!(await sameOrigin())) return go("/signup");
  if (PRIVATE_MODE || googleConfigured()) return go("/signup"); // opening soon / new accounts only via Google // new accounts are made with Google only
  const f = await req.formData();
  const role = String(f.get("role") ?? "") === "brand" ? "brand" : "clipper";
  const username = String(f.get("username") ?? "").trim();
  const back = (e: string) => go(`/signup?role=${role}&e=${e}${username ? `&u=${encodeURIComponent(username.slice(0, 20))}` : ""}`);
  if (await limited("signup", 8, 60_000)) return back("too_many");
  const err = await signUp({
    username,
    displayName: String(f.get("display_name") ?? "").trim(),
    password: String(f.get("password") ?? ""),
    role,
    phone: String(f.get("phone") ?? "").trim(),
  });
  if (err) return back(err);
  return go(role === "brand" ? "/brand/new" : "/dashboard/accounts");
}
