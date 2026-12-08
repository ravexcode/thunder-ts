import { describe, expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/preact";
import Home from "../src/pages/home";

describe("home page", () => {
  it("renders", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { name: "ThunderTS" })).toBeInTheDocument();
  });
});
