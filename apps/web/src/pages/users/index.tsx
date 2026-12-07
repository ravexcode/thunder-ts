import { useState } from "preact/hooks";
import { ApiError } from "@thunderts/core/client";
import { api, useApi } from "../../lib/api";

export default function Users() {
  const users = useApi("GET /users", { query: { take: 50 } });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();

  async function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    setError(undefined);
    try {
      await api("POST /users", { body: { name, email } });
      setName("");
      setEmail("");
      await users.refetch();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create user");
    }
  }

  return (
    <section class="space-y-8">
      <h1 class="text-3xl font-bold">Users</h1>

      <form onSubmit={onSubmit} class="flex flex-wrap gap-3">
        <input
          class="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
          placeholder="Name"
          value={name}
          onInput={(e) => setName(e.currentTarget.value)}
          required
        />
        <input
          class="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
          placeholder="Email"
          type="email"
          value={email}
          onInput={(e) => setEmail(e.currentTarget.value)}
          required
        />
        <button class="rounded-md bg-thunder-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-thunder-400">
          Add user
        </button>
        {error && <p class="w-full text-sm text-red-400">{error}</p>}
      </form>

      {users.loading && !users.data && <p class="text-zinc-500">Loading…</p>}
      {users.error && <p class="text-red-400">{users.error.message}</p>}
      <ul class="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
        {users.data?.map((user) => (
          <li key={user.id}>
            <a href={`/users/${user.id}`} class="flex justify-between px-4 py-3 hover:bg-zinc-900">
              <span>
                {user.name} <span class="text-zinc-500">{user.email}</span>
              </span>
              <span class="text-sm text-zinc-500">{user._count.posts} posts</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
