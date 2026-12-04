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
  return new Response(null, {
    status: 303,
    headers: {
      Location: url.href,
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "no-store",
    },
  });
}
