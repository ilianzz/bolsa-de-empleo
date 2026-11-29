import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Tooltip } from "../tooltip";

beforeAll(() => {
  Element.prototype.getBoundingClientRect = vi.fn(() => ({
    top: 100, right: 150, bottom: 130, left: 120, width: 30, height: 30,
    x: 120, y: 100, toJSON: () => {},
  }));
});

it("shows tooltip on hover", async () => {
  const user = userEvent.setup();
  render(
    <Tooltip label="Mi Tooltip">
      <button>Hover me</button>
    </Tooltip>
  );
  expect(screen.queryByText("Mi Tooltip")).not.toBeInTheDocument();
  await user.hover(screen.getByRole("button"));
  expect(screen.getByText("Mi Tooltip")).toBeInTheDocument();
});

it("hides tooltip on leave", async () => {
  const user = userEvent.setup();
  render(
    <Tooltip label="Mi Tooltip">
      <button>Hover me</button>
    </Tooltip>
  );
  await user.hover(screen.getByRole("button"));
  expect(screen.getByText("Mi Tooltip")).toBeInTheDocument();
  await user.unhover(screen.getByRole("button"));
  expect(screen.queryByText("Mi Tooltip")).not.toBeInTheDocument();
});

it("does not show tooltip when disabled", async () => {
  const user = userEvent.setup();
  render(
    <Tooltip label="Mi Tooltip" disabled>
      <button>Hover me</button>
    </Tooltip>
  );
  await user.hover(screen.getByRole("button"));
  expect(screen.queryByText("Mi Tooltip")).not.toBeInTheDocument();
});
