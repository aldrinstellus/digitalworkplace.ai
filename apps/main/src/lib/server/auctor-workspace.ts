import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { getAdminDatabase } from "./supabase";

export const AUCTOR = "https://auctorgrc.vercel.app";
export const PORTAL = "https://www.digitalworkplace.ai";
export const grants = () => getAdminDatabase().from("auctor_workspace_grants");
export const records = () =>
  getAdminDatabase().from("auctor_workspace_records");
export const secret = () => randomBytes(32).toString("base64url");
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const validSecret = (value: unknown): value is string =>
  typeof value === "string" && /^[\w-]{43}$/.test(value);
export const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
export async function ownerFor(req: Request, minRemainingMs = 0) {
  const token = req.headers
    .get("authorization")
    ?.match(/^Bearer ([\w-]{43})$/)?.[1];
  if (!validSecret(token)) return null;
  const { data, error } = await grants()
    .select("owner_id")
    .eq("digest", digest(token))
    .is("challenge", null)
    .gt("expires_at", new Date(Date.now() + minRemainingMs).toISOString())
    .maybeSingle();
  if (error) throw new Error("Workspace unavailable");
  return data?.owner_id as string | undefined;
}
