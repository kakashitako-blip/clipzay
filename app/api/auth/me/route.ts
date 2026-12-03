import { currentUser } from "@/lib/session";

// Tiny "am I signed in?" check for pages a browser may show from cache (login / sign-up). No personal data.
export async function GET() {
  const u = await currentUser();
  return Response.json({ signedIn: !!u }, { headers: { "cache-control": "no-store" } });
}
