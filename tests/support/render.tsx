import "./dom.ts";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

/** Mounts a tree into document.body; unmount it at the end of the test so portals and timers go away with it. */
export async function render(ui: ReactNode) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(ui));
  return {
    container,
    rerender: (next: ReactNode) => act(async () => root.render(next)),
    unmount: async () => {
      await act(async () => root.unmount());
      container.remove();
    },
  };
}

/** A real click: React listens on the root, so the event has to bubble. */
export async function click(element: Element, init: MouseEventInit = {}) {
  await act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init }));
  });
}

/**
 * The pointer moving onto an element with a mouse: pointerover for React's enter events and pointerenter for
 * listeners on the element itself, as a browser sends both.
 */
export async function hover(element: Element) {
  await act(async () => {
    const init = { pointerType: "mouse", relatedTarget: document.body };
    element.dispatchEvent(new PointerEvent("pointerover", { ...init, bubbles: true }));
    element.dispatchEvent(new PointerEvent("pointerenter", init));
    element.dispatchEvent(new PointerEvent("pointermove", { ...init, bubbles: true }));
  });
}

/** The pointer leaving an element for the page around it. */
export async function unhover(element: Element) {
  await act(async () => {
    const init = { pointerType: "mouse", relatedTarget: document.body };
    element.dispatchEvent(new PointerEvent("pointerout", { ...init, bubbles: true }));
    element.dispatchEvent(new PointerEvent("pointerleave", init));
    // Then on across the page, away from the element and anything it opened.
    document.body.dispatchEvent(
      new PointerEvent("pointermove", { ...init, bubbles: true, clientX: 10_000, clientY: 10_000 }),
    );
  });
}
