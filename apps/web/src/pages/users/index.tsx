import { useState } from "preact/hooks";
import { ApiError } from "@thunderts/core/client";
import { Alert, Badge, Button, Card, Input, Spinner } from "../../components/ui";
import { api, useApi } from "../../lib/api";

export default function Users() {
  const users = useApi("GET /users", { query: { take: 50 } });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    setError(undefined);
    setSaving(true);
    try {
      await api("POST /users", { body: { name, email } });
      setName("");
      setEmail("");
      await users.refetch();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create user");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section class="space-y-8">
      <header class="flex items-end justify-between">
        <div>
          <h1 class="text-3xl font-bold tracking-tight">Users</h1>
          <p class="text-sm text-ink-400">Stored with Prisma, served by Fastify.</p>
        </div>
        {users.data && <Badge>{users.data.length} total</Badge>}
      </header>

      <Card>
        <form onSubmit={onSubmit} class="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Input label="Name" placeholder="Ada Lovelace" value={name} onInput={(e) => setName(e.currentTarget.value)} required />
          <Input
            label="Email"
            type="email"
            placeholder="ada@example.com"
            value={email}
            onInput={(e) => setEmail(e.currentTarget.value)}
            required
          />
          <Button type="submit" loading={saving}>
            Add user
          </Button>
        </form>
        {error && (
          <div class="mt-4">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
      </Card>

      {users.loading && !users.data && <Spinner />}
      {users.error && <Alert tone="danger" title="Could not load users">{users.error.message}</Alert>}

      {users.data && (
        <ul class="divide-y divide-ink-800 overflow-hidden rounded-xl border border-ink-800 bg-ink-900/60">
          {users.data.map((user) => (
            <li key={user.id}>
              <a href={`/users/${user.id}`} class="flex items-center justify-between px-5 py-4 transition hover:bg-ink-850">
                <span class="flex items-center gap-3">
                  <span class="grid size-9 place-items-center rounded-full bg-gold-950 text-sm font-semibold text-gold-300 ring-1 ring-gold-800">
                    {user.name.charAt(0)}
                  </span>
                  <span>
                    <span class="block font-medium">{user.name}</span>
                    <span class="block text-xs text-ink-500">{user.email}</span>
                  </span>
                </span>
                <Badge tone="neutral">
                  {user._count.posts} {user._count.posts === 1 ? "post" : "posts"}
                </Badge>
              </a>
            </li>
          ))}
          {users.data.length === 0 && <li class="px-5 py-8 text-center text-sm text-ink-500">No users yet.</li>}
        </ul>
      )}
    </section>
  );
}
