import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/preact";
import { Alert, Badge, Button, Input } from "../src/components/ui";

describe("Button", () => {
  it("renders a gold primary button by default", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.className).toContain("from-gold-300");
  });

  it("renders a link when given href", () => {
    render(
      <Button href="/users" variant="secondary">
        Users
      </Button>,
    );
    expect(screen.getByRole("link", { name: "Users" })).toHaveAttribute("href", "/users");
  });

  it("is disabled and busy while loading", () => {
    const onClick = jest.fn();
    render(
      <Button loading onClick={onClick}>
        Saving
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Saving" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Input", () => {
  it("links the label to the input", () => {
    render(<Input label="Email" />);
    expect(screen.getByLabelText("Email")).toBeInstanceOf(HTMLInputElement);
  });
});

describe("Alert and Badge", () => {
  it("announces danger alerts", () => {
    render(<Alert tone="danger" title="Failed" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Failed");
  });

  it("applies the badge tone", () => {
    render(<Badge tone="success">Online</Badge>);
    expect(screen.getByText("Online").className).toContain("emerald");
  });
});
