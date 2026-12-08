import { beforeEach, describe, expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/preact";
import { createRouter } from "@thunderts/core/client";
import routes from "../src/routes";

const users = [
  { id: 1, name: "Ada Lovelace", email: "ada@example.com", createdAt: "2026-01-01T00:00:00.000Z", _count: { posts: 2 } },
];

function mockFetch() {
  globalThis.fetch = ((url: string) => {
    const body = url.startsWith("/api/health")
      ? { ok: true }
      : url.startsWith("/api/users/1")
        ? { ...users[0], posts: [] }
        : url.startsWith("/api/users/")
          ? null
          : url.startsWith("/api/users")
            ? users
            : null;
    // jsdom has no Response; the client only needs ok, status and text().
    const status = body ? 200 : 404;
    return Promise.resolve({ ok: status < 400, status, text: () => Promise.resolve(JSON.stringify(body)) });
  }) as unknown as typeof fetch;
}

function visit(path: string) {
  window.history.replaceState(null, "", path);
  const App = createRouter(routes);
  return render(<App />);
}

describe("routes.ts", () => {
  beforeEach(mockFetch);

  it("renders the home page inside the layout", async () => {
    visit("/");
    expect(await screen.findByText(/lightning fast/)).toBeInTheDocument();
    expect(await screen.findByText(/API online/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  });

  it("loads users from the API", async () => {
    visit("/users");
    expect(await screen.findByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("2 posts")).toBeInTheDocument();
  });

  it("renders the 404 page for unknown URLs", async () => {
    visit("/does/not/exist");
    expect(await screen.findByText("This page does not exist.")).toBeInTheDocument();
  });

  it("sets the document title from the route", async () => {
    visit("/ui");
    await screen.findByText(/UI kit/, { selector: "h1" });
    expect(document.title).toBe("UI kit · ThunderTS");
  });

  it("sets metadata from useMetadata once the data loads", async () => {
    visit("/users/1");
    await screen.findByText("ada@example.com");
    expect(document.title).toBe("Ada Lovelace · ThunderTS");
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      "content",
      "Ada Lovelace's profile and posts",
    );
  });

  it("renders the 404 page when a page calls notFound()", async () => {
    visit("/users/999");
    expect(await screen.findByText("This page does not exist.")).toBeInTheDocument();
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  });
});
