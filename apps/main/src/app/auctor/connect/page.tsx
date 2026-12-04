import { AUCTOR, validSecret } from "@/lib/server/auctor-workspace";
export default async function Connect({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; challenge?: string }>;
}) {
  const { state, challenge } = await searchParams;
  if (!validSecret(state) || !validSecret(challenge))
    return (
      <main className="mx-auto max-w-lg p-8">
        Open your private workspace from{" "}
        <a className="underline" href={AUCTOR + "/workspace"}>
          Auctor GRC
        </a>
        .
      </main>
    );
  return (
    <main className="mx-auto max-w-lg space-y-5 p-8">
      <h1 className="text-2xl font-semibold">Connect your Auctor workspace</h1>
      <p>
        Save synthetic reports, POA&amp;M records and eMASS drafts privately
        under your Digital Workplace account. Saved records have no automatic
        expiry.
      </p>
      <form action="/api/auctor/authorize" method="post">
        <input type="hidden" name="state" value={state} />
        <input type="hidden" name="challenge" value={challenge} />
        <button
          className="rounded bg-blue-700 px-4 py-2 text-white"
          type="submit"
        >
          Continue to Auctor
        </button>
      </form>
    </main>
  );
}
