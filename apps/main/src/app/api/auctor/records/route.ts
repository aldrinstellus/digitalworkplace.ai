import {
  ownerFor,
  records,
  reply,
  grants,
  digest,
} from "@/lib/server/auctor-workspace";
const kinds = new Set(["report", "poam", "emass", "upload"]);
const validId = (id: unknown): id is string =>
  typeof id === "string" && /^[a-zA-Z0-9_-]{1,120}$/.test(id);
export async function GET(req: Request) {
  const owner = await ownerFor(req);
  if (!owner) return reply({ error: "Connect your Workplace account" }, 401);
  const params = new URL(req.url).searchParams,
    kind = params.get("kind"),
    id = params.get("id");
  if (kind === null && id === null) {
    const offset = Number(params.get("offset") ?? 0);
    if (
      !Number.isSafeInteger(offset) ||
      offset < 0 ||
      offset > Number.MAX_SAFE_INTEGER - 51
    )
      return reply({ error: "Invalid page" }, 400);
    const { data, error } = await records()
      .select("kind,item_id,title,revision,updated_at")
      .eq("owner_id", owner)
      .order("updated_at", { ascending: false })
      .order("kind")
      .order("item_id")
      .range(offset, offset + 50);
    return error
      ? reply({ error: "Could not list records" }, 503)
      : reply({
          items: (data ?? []).slice(0, 50),
          hasMore: (data ?? []).length > 50,
        });
  }
  if (!kinds.has(kind ?? "") || !validId(id))
    return reply({ error: "Invalid record" }, 400);
  const { data, error } = await records()
    .select("kind,item_id,title,revision,updated_at,payload")
    .eq("owner_id", owner)
    .eq("kind", kind)
    .eq("item_id", id)
    .maybeSingle();
  if (error) return reply({ error: "Could not read record" }, 503);
  return data ? reply(data) : reply({ error: "Record unavailable" }, 404);
}
export async function POST(req: Request) {
  const owner = await ownerFor(req);
  if (!owner) return reply({ error: "Connect your Workplace account" }, 401);
  const input = await req.json().catch(() => null);
  if (
    !kinds.has(input?.kind) ||
    !validId(input?.id) ||
    typeof input.title !== "string" ||
    !input.title.trim() ||
    input.title.length > 255 ||
    !input.payload ||
    typeof input.payload !== "object" ||
    Array.isArray(input.payload) ||
    !Number.isSafeInteger(input.revision) ||
    input.revision < 0
  )
    return reply({ error: "Invalid record" }, 400);
  if (Buffer.byteLength(JSON.stringify(input.payload)) > 1900000)
    return reply({ error: "Record exceeds the storage limit" }, 413);
  if (
    input.kind === "upload" &&
    input.revision === 0 &&
    !(await ownerFor(req, 180000))
  )
    return reply(
      { error: "Reconnect Workplace before starting analysis" },
      401,
    );
  const fields = {
    title: input.title,
    payload: input.payload,
    revision: input.revision + 1,
    updated_at: new Date().toISOString(),
  };
  const write =
    input.revision === 0
      ? records().insert({
          ...fields,
          owner_id: owner,
          kind: input.kind,
          item_id: input.id,
        })
      : records()
          .update(fields)
          .eq("owner_id", owner)
          .eq("kind", input.kind)
          .eq("item_id", input.id)
          .eq("revision", input.revision);
  const { data, error } = await write.select("revision").maybeSingle();
  if (error && error.code !== "23505")
    return reply({ error: "Could not save record" }, 503);
  return data
    ? reply(data)
    : reply(
        { error: "A newer version exists. Reopen your saved record." },
        409,
      );
}
export async function DELETE(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (token)
    await grants().delete().eq("digest", digest(token)).is("challenge", null);
  return reply({ ok: true });
}
