import { useApi } from "@/lib/api";

export default function UserPage({ params }: PageProps<{ id: string }>) {
  const { data: user, error, loading } = useApi("GET /users/:id", { params: { id: params.id } });
  useMetadata({ title: user?.name, description: user ? `${user.name}'s profile and posts` : undefined });

  if (loading) return <Spinner />;
  // Unknown user: render the 404 page from routes.ts.
  if (error instanceof ApiError && error.status === 404) notFound();
  if (error || !user) {
    return (
      <div class="space-y-4">
        <Alert tone="danger" title="User not found">
          {error?.message}
        </Alert>
        <Button href="/users" variant="ghost" size="sm">
          ← All users
        </Button>
      </div>
    );
  }

  return (
    <article class="space-y-8">
      <Button href="/users" variant="ghost" size="sm">
        ← All users
      </Button>
      <header class="flex items-center gap-5">
        <span class="grid size-16 place-items-center rounded-full bg-gradient-to-br from-gold-300 to-gold-600 text-2xl font-bold text-ink-950 shadow-glow">
          {user.name.charAt(0)}
        </span>
        <div>
          <h1 class="text-silver text-4xl font-bold">{user.name}</h1>
          <p class="text-ink-400">{user.email}</p>
          <p class="text-xs text-ink-500">Joined {new Date(user.createdAt).toLocaleDateString()}</p>
        </div>
      </header>

      <section class="space-y-3">
        <h2 class="text-lg font-semibold text-white">Posts</h2>
        {user.posts.length === 0 && <p class="text-sm text-ink-500">No posts yet.</p>}
        {user.posts.map((post) => (
          <Card key={post.id}>
            <div class="flex items-start justify-between gap-4">
              <CardTitle>{post.title}</CardTitle>
              <Badge tone={post.published ? "gold" : "glass"}>{post.published ? "Published" : "Draft"}</Badge>
            </div>
            <CardText>{post.body}</CardText>
          </Card>
        ))}
      </section>
    </article>
  );
}
