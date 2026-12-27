// @vitest-environment jsdom
// A translation extension (TransOver, Google Translate) moves words into its own elements, so React
// later removes or inserts beside a node that is no longer where it left it.
import { describe, expect, it } from "vitest";
import { guardAgainstTranslation } from "./translateGuard";

guardAgainstTranslation();

// A parent with a text node that an extension has moved into its own wrapper.
function wrappedText() {
  const parent = document.createElement("button");
  const words = document.createTextNode("Sign in with Google");
  parent.appendChild(words);
  const wrapper = document.createElement("transwrapper");
  parent.replaceChild(wrapper, words);
  wrapper.appendChild(words);
  return { parent, words };
}

describe("guardAgainstTranslation", () => {
  it("removing a node an extension moved inside the same parent removes it from where it is now", () => {
    const { parent, words } = wrappedText();
    expect(() => parent.removeChild(words)).not.toThrow();
    expect(parent.textContent).toBe("");
  });

  it("removing a node moved out of the parent does not throw and leaves it where it is", () => {
    const parent = document.createElement("div");
    const elsewhere = document.createElement("div");
    const words = document.createTextNode("Save");
    parent.appendChild(words);
    elsewhere.appendChild(words);
    expect(() => parent.removeChild(words)).not.toThrow();
    expect(elsewhere.textContent).toBe("Save");
  });

  it("inserting before a node that was moved elsewhere appends instead of throwing", () => {
    const { parent, words } = wrappedText();
    const spinner = document.createElement("span");
    expect(() => parent.insertBefore(spinner, words)).not.toThrow();
    expect(parent.lastChild).toBe(spinner);
  });

  it("leaves ordinary removing and inserting as they were", () => {
    const parent = document.createElement("div");
    const a = document.createElement("span");
    const b = document.createElement("span");
    parent.appendChild(b);
    parent.insertBefore(a, b);
    expect([...parent.children]).toEqual([a, b]);
    expect(parent.removeChild(a)).toBe(a);
    expect([...parent.children]).toEqual([b]);
  });
});
