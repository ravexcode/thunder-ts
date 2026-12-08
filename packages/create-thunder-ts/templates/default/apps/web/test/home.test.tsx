import { beforeEach, describe, expect, it } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/preact";
import Home from "../src/pages/home";

let total = 0;

beforeEach(() => {
  total = 0;
  // jsdom has no Response; the client only needs ok, status and text().
  globalThis.fetch = ((_url: string, init?: RequestInit) => {
    if (init?.method === "POST") total++;
    return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ total })) });
  }) as unknown as typeof fetch;
});

describe("home page", () => {
  it("counts requests and shows their response time", async () => {
    render(<Home />);
    const button = screen.getByRole("button", { name: "Send a click to the API" });

    fireEvent.click(button);
    expect(await screen.findByText("1", { selector: '[aria-label="Requests"]' })).toBeInTheDocument();
    fireEvent.click(button);
    expect(await screen.findByText("2", { selector: '[aria-label="Requests"]' })).toBeInTheDocument();

    expect(screen.getByLabelText("Last").textContent).toMatch(/ms$/);
    expect(screen.getByLabelText("Failed").textContent).toBe("0");
    expect(await screen.findByText("2", { selector: ".text-gold-200" })).toBeInTheDocument();
  });

  it("counts failed requests", async () => {
    globalThis.fetch = () => Promise.reject(new Error("offline"));
    render(<Home />);
    fireEvent.click(screen.getByRole("button", { name: "Send a click to the API" }));
    expect(await screen.findByText("1", { selector: '[aria-label="Failed"]' })).toBeInTheDocument();
  });
});
