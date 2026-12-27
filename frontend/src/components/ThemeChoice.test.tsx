// @vitest-environment jsdom
// Light or dark (screens.md, "Sidebar"): three choices, "Same as device" by default, kept on this device.
import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setThemeChoice, THEME_KEY } from "../lib/theme";
import { routes } from "../routes";
import { renderRoutes } from "../test/render";

const sidebarTheme = () =>
  within(screen.getByRole("navigation", { name: "Main" })).getByRole("group", { name: "Theme" });

const checked = (radio: HTMLElement) => (radio as HTMLInputElement).checked;

beforeEach(() => setThemeChoice("device"));
afterEach(() => localStorage.clear());

describe("theme in the sidebar", () => {
  it("offers Light, Dark and Same as device, with Same as device chosen at first", async () => {
    renderRoutes(routes);
    await screen.findByRole("heading", { level: 1 });
    const group = sidebarTheme();
    expect(checked(within(group).getByRole("radio", { name: "Light" }))).toBe(false);
    expect(checked(within(group).getByRole("radio", { name: "Dark" }))).toBe(false);
    expect(checked(within(group).getByRole("radio", { name: "Same as device" }))).toBe(true);
  });

  it("applies a choice straight away and keeps it on this device", async () => {
    const { user } = renderRoutes(routes);
    await screen.findByRole("heading", { level: 1 });
    await user.click(within(sidebarTheme()).getByRole("radio", { name: "Dark" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");

    await user.click(within(sidebarTheme()).getByRole("radio", { name: "Light" }));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem(THEME_KEY)).toBe("light");
  });
});

describe("theme button on the dashboard (phone)", () => {
  it("opens a card with the choices, the current one chosen; choosing one closes it", async () => {
    const { user } = renderRoutes(routes);
    await user.click(await screen.findByRole("button", { name: "Theme: Same as device" }));
    const card = screen.getByRole("dialog", { name: "Theme" });
    expect(checked(within(card).getByRole("radio", { name: "Same as device" }))).toBe(true);

    await user.click(within(card).getByRole("radio", { name: "Dark" }));
    expect(screen.queryByRole("dialog", { name: "Theme" })).toBeNull();
    expect(document.documentElement.dataset.theme).toBe("dark");
    // The sidebar row follows the same choice.
    expect(checked(within(sidebarTheme()).getByRole("radio", { name: "Dark" }))).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Theme: Dark" }));
  });

  it("closes when the word of a choice is tapped, as on a phone", async () => {
    const { user } = renderRoutes(routes);
    await user.click(await screen.findByRole("button", { name: "Theme: Same as device" }));
    await user.click(within(screen.getByRole("dialog", { name: "Theme" })).getByText("Light"));
    expect(screen.queryByRole("dialog", { name: "Theme" })).toBeNull();
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("chooses with Enter from the keyboard", async () => {
    const { user } = renderRoutes(routes);
    await user.click(await screen.findByRole("button", { name: "Theme: Same as device" }));
    within(screen.getByRole("dialog", { name: "Theme" }))
      .getByRole("radio", { name: "Dark" })
      .focus();
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog", { name: "Theme" })).toBeNull();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("stays open when the arrow keys move the choice", async () => {
    const { user } = renderRoutes(routes);
    await user.click(await screen.findByRole("button", { name: "Theme: Same as device" }));
    // An arrow key checks the next radio with a click and no pointer before it.
    fireEvent.click(within(screen.getByRole("dialog", { name: "Theme" })).getByRole("radio", { name: "Dark" }));
    expect(screen.getByRole("dialog", { name: "Theme" })).toBeTruthy();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("does not count a press that slides onto a choice, so the arrow keys later keep it open", async () => {
    const { user } = renderRoutes(routes);
    await user.click(await screen.findByRole("button", { name: "Theme: Same as device" }));
    const card = screen.getByRole("dialog", { name: "Theme" });
    fireEvent.pointerDown(within(card).getByRole("heading", { name: "Theme" }), { button: 0 });
    fireEvent.pointerUp(within(card).getByText("Light"), { button: 0 });
    expect(checked(within(card).getByRole("radio", { name: "Same as device" }))).toBe(true);
    // An arrow key onto Light: a click with no tap before it.
    fireEvent.click(within(card).getByRole("radio", { name: "Light" }));
    expect(screen.getByRole("dialog", { name: "Theme" })).toBeTruthy();
    expect(checked(within(card).getByRole("radio", { name: "Light" }))).toBe(true);
  });

  it("closes on Escape without changing the choice", async () => {
    const { user } = renderRoutes(routes);
    await user.click(await screen.findByRole("button", { name: "Theme: Same as device" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Theme" })).toBeNull();
    expect(screen.getByRole("button", { name: "Theme: Same as device" })).toBeTruthy();
  });
});
