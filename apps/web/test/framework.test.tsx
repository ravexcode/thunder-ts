// Framework components and hooks, used here without imports: the auto-importer adds them.
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/preact";
import { createRouter, resolveMetadata } from "@thunderts/core/client";
import { imageSources } from "@thunderts/core/client";

function mount(routes: Parameters<typeof createRouter>[0], path: string) {
  window.history.replaceState(null, "", path);
  const App = createRouter(routes);
  return render(<App />);
}

const page = (Component: () => any, extra: Record<string, unknown> = {}) => () =>
  Promise.resolve({ default: Component, ...extra });

describe("Link", () => {
  it("renders an anchor with the formatted href", () => {
    render(<Link href={{ pathname: "/search", query: { q: "ada", page: 2, empty: undefined } }}>Search</Link>);
    expect(screen.getByRole("link", { name: "Search" })).toHaveAttribute("href", "/search?q=ada&page=2");
  });

  it("replaces the history entry when replace is set", async () => {
    function Home() {
      return (
        <Link href="/next" replace>
          Next
        </Link>
      );
    }
    mount({ routes: [{ path: "/", page: page(Home) }, { path: "/next", page: page(() => <p>Next page</p>) }] }, "/");
    const length = history.length;
    fireEvent.click(await screen.findByRole("link", { name: "Next" }));
    expect(await screen.findByText("Next page")).toBeInTheDocument();
    expect(location.pathname).toBe("/next");
    expect(history.length).toBe(length);
  });

  it("can cancel navigation from onNavigate", async () => {
    function Home() {
      return (
        <Link href="/next" onNavigate={(e) => e.preventDefault()}>
          Next
        </Link>
      );
    }
    mount({ routes: [{ path: "/", page: page(Home) }] }, "/");
    fireEvent.click(await screen.findByRole("link", { name: "Next" }));
    expect(location.pathname).toBe("/");
  });

  it("prefetches the target page on hover", async () => {
    const load = jest.fn(page(() => <p>Target</p>));
    mount(
      {
        routes: [
          { path: "/", page: page(() => <Link href="/target/1">Go</Link>) },
          { path: "/target/:id", page: load },
        ],
      },
      "/",
    );
    fireEvent.mouseEnter(await screen.findByRole("link", { name: "Go" }));
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe("useRouter, redirect and notFound", () => {
  it("navigates with push", async () => {
    function Home() {
      const router = useRouter();
      return <button onClick={() => router.push("/about?tab=team")}>Go</button>;
    }
    function About() {
      const params = useSearchParams();
      return (
        <p>
          {usePathname()} {params.get("tab")}
        </p>
      );
    }
    mount({ routes: [{ path: "/", page: page(Home) }, { path: "/about", page: page(About) }] }, "/");
    fireEvent.click(await screen.findByRole("button", { name: "Go" }));
    expect(await screen.findByText("/about team")).toBeInTheDocument();
  });

  it("reads params with useParams", async () => {
    function Post() {
      const { slug } = useParams<{ slug: string }>();
      return <p>Post {slug}</p>;
    }
    mount({ routes: [{ path: "/posts/:slug", page: page(Post) }] }, "/posts/hello");
    expect(await screen.findByText("Post hello")).toBeInTheDocument();
  });

  it("redirect() during render moves to the new URL", async () => {
    function Old(): null {
      redirect("/new");
    }
    mount({ routes: [{ path: "/old", page: page(Old) }, { path: "/new", page: page(() => <p>New home</p>) }] }, "/old");
    expect(await screen.findByText("New home")).toBeInTheDocument();
    expect(location.pathname).toBe("/new");
  });

  it("notFound() renders the notFound page", async () => {
    function Missing(): null {
      notFound();
    }
    mount(
      { routes: [{ path: "/x", page: page(Missing) }], notFound: page(() => <p>Nothing here</p>) },
      "/x",
    );
    expect(await screen.findByText("Nothing here")).toBeInTheDocument();
  });

  it("refresh() remounts the page", async () => {
    let mounts = 0;
    function Counter() {
      const router = useRouter();
      useEffect(() => {
        mounts++;
      }, []);
      return <button onClick={router.refresh}>Refresh</button>;
    }
    mount({ routes: [{ path: "/", page: page(Counter) }] }, "/");
    const button = await screen.findByRole("button", { name: "Refresh" });
    await waitFor(() => expect(mounts).toBe(1));
    fireEvent.click(button);
    await waitFor(() => expect(mounts).toBe(2));
  });
});

describe("metadata", () => {
  it("uses the page's exported metadata and the title template", async () => {
    const metadata = { title: "Pricing", description: "Plans and prices" };
    mount(
      { titleTemplate: "%s | Acme", routes: [{ path: "/pricing", page: page(() => <p>Plans</p>, { metadata }) }] },
      "/pricing",
    );
    await screen.findByText("Plans");
    expect(document.title).toBe("Pricing | Acme");
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute("content", "Plans and prices");
  });

  it("lets useMetadata override static metadata", async () => {
    function Profile() {
      useMetadata({ title: { absolute: "Ada" }, openGraph: { title: "Ada" } });
      return <p>Profile</p>;
    }
    mount({ titleTemplate: "%s | Acme", routes: [{ path: "/p", page: page(Profile), title: "Profile" }] }, "/p");
    await screen.findByText("Profile");
    expect(document.title).toBe("Ada");
    expect(resolveMetadata().openGraph?.title).toBe("Ada");
    expect(document.querySelector('meta[property="og:title"]')).toHaveAttribute("content", "Ada");
  });
});

describe("ThunderImage", () => {
  it("lazy-loads by default and reserves space", () => {
    render(<ThunderImage src="/a.png" alt="A" width={200} height={100} />);
    const img = screen.getByAltText("A");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).toHaveAttribute("decoding", "async");
    expect(img).toHaveAttribute("width", "200");
    expect(img).toHaveAttribute("height", "100");
  });

  it("loads preload images eagerly with high priority", () => {
    render(<ThunderImage src="/hero.png" alt="Hero" width={1200} height={600} preload />);
    const img = screen.getByAltText("Hero");
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).toHaveAttribute("fetchpriority", "high");
  });

  it("fills the parent in fill mode", () => {
    render(<ThunderImage src="/cover.png" alt="Cover" fill />);
    const img = screen.getByAltText("Cover");
    expect(img.style.position).toBe("absolute");
    expect(img).not.toHaveAttribute("width");
  });

  it("builds srcset from a loader", () => {
    const loader = ({ src, width, quality }: { src: string; width: number; quality: number }) =>
      `${src}?w=${width}&q=${quality}`;
    expect(imageSources({ src: "/a.png", width: 300, loader })).toEqual({
      src: "/a.png?w=600&q=75",
      srcSet: "/a.png?w=300&q=75 1x, /a.png?w=600&q=75 2x",
    });
    expect(imageSources({ src: "/a.png", sizes: "50vw", loader }).srcSet).toContain("/a.png?w=640&q=75 640w");
    expect(imageSources({ src: "/a.png", width: 300, loader, unoptimized: true })).toEqual({ src: "/a.png" });
  });

  it("shows a blur placeholder until the image loads", () => {
    render(
      <ThunderImage src="/b.png" alt="B" width={10} height={10} placeholder="blur" blurDataURL="data:image/png;base64,AA" />,
    );
    const img = screen.getByAltText("B");
    expect(img.style.backgroundSize).toBe("cover");
    fireEvent.load(img);
    expect(img.style.backgroundSize).toBe("");
  });
});

describe("Script", () => {
  beforeEach(() => document.querySelectorAll("script[data-thunder-script]").forEach((el) => el.remove()));

  it("adds an external script once and calls onLoad and onReady", () => {
    const onLoad = jest.fn();
    const onReady = jest.fn();
    render(
      <>
        <Script src="https://cdn.example.com/a.js" onLoad={onLoad} onReady={onReady} />
        <Script src="https://cdn.example.com/a.js" onReady={onReady} />
      </>,
    );
    const scripts = document.querySelectorAll('script[src="https://cdn.example.com/a.js"]');
    expect(scripts).toHaveLength(1);
    fireEvent.load(scripts[0]);
    return Promise.resolve().then(() => {
      expect(onLoad).toHaveBeenCalledTimes(1);
      expect(onReady).toHaveBeenCalledTimes(2);
    });
  });

  it("runs inline scripts by id", () => {
    render(<Script id="inline-test">{"window.__thunder = 1"}</Script>);
    expect(document.getElementById("inline-test")?.textContent).toBe("window.__thunder = 1");
  });
});

describe("Form", () => {
  it("navigates to the action with the fields as the query string", async () => {
    function Home() {
      return (
        <Form action="/search">
          <input name="q" defaultValue="ada" />
          <button type="submit">Search</button>
        </Form>
      );
    }
    function Results() {
      return <p>Results for {useSearchParams().get("q")}</p>;
    }
    mount({ routes: [{ path: "/", page: page(Home) }, { path: "/search", page: page(Results) }] }, "/");
    fireEvent.click(await screen.findByRole("button", { name: "Search" }));
    expect(await screen.findByText("Results for ada")).toBeInTheDocument();
  });

  it("calls a function action with the form data", async () => {
    const action = jest.fn<(data: FormData) => void>();
    render(
      <Form action={action}>
        <input name="email" defaultValue="ada@example.com" />
        <button type="submit">Save</button>
      </Form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await act(() => Promise.resolve());
    expect(action.mock.calls[0][0].get("email")).toBe("ada@example.com");
  });
});
