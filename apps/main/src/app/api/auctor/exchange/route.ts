import { createHash } from "node:crypto";
import {
  validSecret,
  grants,
  secret,
  digest,
  reply,
} from "@/lib/server/auctor-workspace";
export async function POST(req: Request) {
  const input = await req.json().catch(() => null);
  if (!validSecret(input?.code) || !validSecret(input?.verifier))
    return reply({ error: "Invalid sign-in" }, 400);
  const challenge = createHash("sha256")
    .update(input.verifier)
    .digest("base64url");
  const { data, error } = await grants()
    .delete()
    .eq("digest", digest(input.code))
    .eq("challenge", challenge)
    .gt("expires_at", new Date().toISOString())
    .select("owner_id")
    .maybeSingle();
  if (error) return reply({ error: "Workspace unavailable" }, 503);
  if (!data) return reply({ error: "Sign-in expired" }, 401);
  const token = secret();
  const session = await grants().insert({
    digest: digest(token),
    owner_id: data.owner_id,
    expires_at: new Date(Date.now() + 8 * 3600000).toISOString(),
  });
  return session.error
    ? reply({ error: "Workspace unavailable" }, 503)
    : reply({ token });
}
