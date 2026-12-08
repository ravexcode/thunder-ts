import { describe, expect, it } from "@jest/globals";
import { act, fireEvent, screen, waitFor } from "@testing-library/preact";

import { prerenderPage } from "@thunderts/core/prerender";

const routes = defineRoutes({
  layout: ({ children }) => <main>{children}</main>,
  routes: [
    {
      path: "/",
      page: () =>
        Promise.resolve({
          default: function Home() {
            const [count, setCount] = useState(0);
            return <button onClick={() => setCount(count + 1)}>Clicked {count}</button>;
          },
        }),
    },
  ],
});

describe("prerendered HTML", () => {
  it("is hydrated in place, not rendered twice, and stays interactive", async () => {
    const { html } = await prerenderPage(routes, "/");
    document.body.innerHTML = `<div id="app">${html}</div>`;
    const before = document.querySelector("button");

    await act(async () => {
      createApp(routes);
      await new Promise((r) => setTimeout(r, 10));
    });

    expect(document.querySelectorAll("button")).toHaveLength(1);
    expect(document.querySelector("button")).toBe(before);
    fireEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(screen.getByRole("button").textContent).toBe("Clicked 1"));
  });
});
