import type { RefObject } from "react";
import { useHotkeys, type HotkeyChord } from "@tanstack/react-hotkeys";

/*
 * Single-key navigation for a list with one current row, the row whose details show beside it: J and K move the
 * current row, Enter or O opens it, Escape lets go of it and "/" goes to the list's search. A file without
 * "use client", so a project's own list calls it; it renders nothing and brings no copy.
 */

type ListNavigationKeys = {
  next: readonly HotkeyChord[];
  previous: readonly HotkeyChord[];
  open: readonly HotkeyChord[];
  close: readonly HotkeyChord[];
  search: readonly HotkeyChord[];
};

const defaultKeys: ListNavigationKeys = {
  next: ["J"],
  previous: ["K"],
  open: ["Enter", "O"],
  close: ["Escape"],
  search: ["/"],
};

type ListNavigationOptions = {
  /** How many rows the list shows now. */
  count: number;
  /** The current row, or -1 when there is none. */
  index: number;
  /** A key moved the current row; the page selects it, and usually scrolls it into view. */
  onIndexChange: (index: number) => void;
  /** Enter or O on the current row. */
  onOpen?: (index: number) => void;
  /** Escape: the page closes the details, or clears the current row. */
  onClose?: () => void;
  /**
   * J past the last row (1) or K before the first (-1): the page can load the next or the previous page. Without it the
   * current row stays where it is.
   */
  onBoundary?: (direction: 1 | -1) => void;
  /** The list's search field, focused (and its text selected) by "/". */
  searchRef?: RefObject<HTMLInputElement | null>;
  /** Other keys than the defaults, each a TanStack Hotkeys chord such as "N" or "ArrowDown". */
  keys?: Partial<ListNavigationKeys>;
  /** Off while the list is not the thing on screen, such as behind a full-page form. */
  enabled?: boolean;
};

/** Typing, a menu or a dialog owns the keys: a letter there is a letter, and Escape closes that, not the list's row. */
const OWNED_BY_TARGET =
  'input, textarea, select, [contenteditable=""], dialog, [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [role="combobox"]';

/** Enter on a link, a button or a summary activates it; the list's own Enter only applies where it would do nothing. */
const ACTIVATES_ON_ENTER = 'a[href], button, summary, [role="button"], [role="link"], [role="checkbox"], [role="tab"]';

/** Whether the key belongs to where it was pressed: a field, an editor, a dialog or a menu. */
function ownedByTarget(event: KeyboardEvent) {
  const target = event.target instanceof Element ? event.target : null;
  // isContentEditable also covers an element that inherits editing from an ancestor (and "plaintext-only"); an SVG
  // element has no such property, so its nearest HTML ancestor answers for it.
  let html = target;
  while (html && !(html instanceof HTMLElement)) html = html.parentElement;
  return !!target?.closest(OWNED_BY_TARGET) || (html instanceof HTMLElement && html.isContentEditable);
}

/** Runs a key's action unless the key belongs to where it was pressed. */
const unlessOwned = (event: KeyboardEvent, run: (event: KeyboardEvent) => void) => {
  if (!ownedByTarget(event)) run(event);
};

/**
 * Registers the keys with TanStack Hotkeys on the document, so they work wherever the focus is on the page except where
 * they mean something else: in a field, a dialog or a menu, with a modifier held (⌘J stays the browser's), or in the
 * middle of an IME composition. The page keeps the current row in its own state, often its address, and passes it back
 * as `index`. Give the list a visible hint of the keys (a status bar or the empty state) and keep every action
 * reachable by Tab and the pointer as well: these keys are a shortcut, not the only way.
 */
function useListNavigation({
  count,
  index,
  onIndexChange,
  onOpen,
  onClose,
  onBoundary,
  searchRef,
  keys,
  enabled = true,
}: ListNavigationOptions) {
  const map = { ...defaultKeys, ...keys };

  const search = (event: KeyboardEvent) => {
    const input = searchRef?.current;
    if (!input) return;
    event.preventDefault();
    input.focus();
    input.select();
  };
  const move = (direction: 1 | -1) => (event: KeyboardEvent) => {
    if (count === 0) return;
    event.preventDefault();
    const next = index < 0 ? (direction === 1 ? 0 : count - 1) : index + direction;
    if (next < 0 || next >= count) onBoundary?.(direction);
    else onIndexChange(next);
  };
  const open = (event: KeyboardEvent) => {
    if (!onOpen || index < 0 || index >= count) return;
    if (event.key === "Enter" && event.target instanceof Element && event.target.closest(ACTIVATES_ON_ENTER)) return;
    event.preventDefault();
    onOpen(index);
  };
  const close = () => onClose?.();

  // Each callback decides whether the key was the list's (and only then prevents it), since a key the list does nothing
  // with, such as J in an empty list, stays the page's. Keys another handler already took are left to it, and none
  // stops the key from reaching the page's other listeners. A page's own "/" or Escape beside these is expected, not a
  // conflict to warn about.
  useHotkeys(
    [
      ...map.search.map((hotkey) => ({ hotkey, callback: (event: KeyboardEvent) => unlessOwned(event, search) })),
      ...map.next.map((hotkey) => ({ hotkey, callback: (event: KeyboardEvent) => unlessOwned(event, move(1)) })),
      ...map.previous.map((hotkey) => ({ hotkey, callback: (event: KeyboardEvent) => unlessOwned(event, move(-1)) })),
      ...map.open.map((hotkey) => ({ hotkey, callback: (event: KeyboardEvent) => unlessOwned(event, open) })),
      ...map.close.map((hotkey) => ({ hotkey, callback: (event: KeyboardEvent) => unlessOwned(event, close) })),
    ],
    {
      enabled,
      ignoreInputs: true,
      ignoreDefaultPrevented: true,
      preventDefault: false,
      stopPropagation: false,
      conflictBehavior: "allow",
    },
  );
}

export { useListNavigation, type ListNavigationKeys, type ListNavigationOptions };
