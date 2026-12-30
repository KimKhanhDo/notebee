// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageError } from "./PageError";

afterEach(cleanup);

function Broken(): never {
  throw new Error("insertBefore failed");
}

describe("PageError", () => {
  it("shows the card with Try again and Go to dashboard when a page breaks", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {}); // React reports the thrown error
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const router = createMemoryRouter([{ path: "/", element: <Broken />, errorElement: <PageError /> }]);
    render(<RouterProvider router={router} />);

    const card = await screen.findByRole("alert");
    expect(card.textContent).toContain("Something went wrong on this page");
    expect(card.textContent).not.toContain("insertBefore");
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to dashboard" }).getAttribute("href")).toBe("/");
    vi.restoreAllMocks();
  });
});
