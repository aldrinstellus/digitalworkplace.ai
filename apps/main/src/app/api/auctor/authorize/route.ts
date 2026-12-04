import { auth } from "@clerk/nextjs/server";
import {
  AUCTOR,
  PORTAL,
  validSecret,
  grants,
  secret,
  digest,
  reply,
} from "@/lib/server/auctor-workspace";
export async function POST(req: Request) {
  if (req.headers.get("origin") !== PORTAL)
    return reply({ error: "Invalid origin" }, 403);
  const { userId } = await auth();
  if (!userId) return reply({ error: "Sign in to continue" }, 401);
  const form = await req.formData(),
    state = form.get("state"),
    challenge = form.get("challenge");
  if (!validSecret(state) || !validSecret(challenge))
    return reply({ error: "Restart the connection from Auctor" }, 400);
  const code = secret();
  const { error } = await grants().insert({
    digest: digest(code),
    owner_id: userId,
    challenge,
    expires_at: new Date(Date.now() + 180000).toISOString(),
  });
  if (error) return reply({ error: "Workspace temporarily unavailable" }, 503);
  const url = new URL("/api/workspace/callback", AUCTOR);
  url.searchParams.set("state", state);
  url.searchParams.set("code", code);
  // Finish the same-origin form POST before navigating to the fixed Auctor callback.
  // Chrome applies form-action 'self' to the entire HTTP redirect chain.
  const destination = url.href.replaceAll("&", "&amp;");
  return new Response(
    `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="referrer" content="no-referrer">
    <meta http-equiv="refresh" content="0;url=${destination}">
    <title>Return to Auctor</title></head><body>
    <main><h1>Workplace sign-in confirmed</h1><a href="${destination}">Return to Auctor</a></main>
    </body></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "private, no-store",
      },
    },
  );
}
