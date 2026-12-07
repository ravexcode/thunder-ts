import type { PageProps } from "@thunderts/core/client";
import { useApi } from "../../lib/api";

export default function UserPage({ params }: PageProps<{ id: string }>) {
  const { data: user, error, loading } = useApi("GET /users/:id", { params: { id: params.id } });

  if (loading) return <p class="text-zinc-500">Loading…</p>;
  if (error || !user) return <p class="text-red-400">{error?.message ?? "Not found"}</p>;

  return (
    <article class="space-y-6">
      <a href="/users" class="text-sm text-zinc-400 hover:text-zinc-200">
        ← All users
      </a>
      <header>
        <h1 class="text-3xl font-bold">{user.name}</h1>
        <p class="text-zinc-400">{user.email}</p>
        <p class="text-xs text-zinc-500">Joined {new Date(user.createdAt).toLocaleDateString()}</p>
      </header>
      <h2 class="text-xl font-semibold">Posts</h2>
      {user.posts.length === 0 && <p class="text-zinc-500">No posts yet.</p>}
      <ul class="space-y-3">
        {user.posts.map((post) => (
          <li key={post.id} class="rounded-lg border border-zinc-800 p-4">
            <h3 class="font-semibold">{post.title}</h3>
            <p class="text-sm text-zinc-400">{post.body}</p>
          </li>
        ))}
      </ul>
    </article>
  );
}
