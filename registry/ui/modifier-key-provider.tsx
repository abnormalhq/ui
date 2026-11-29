"use client";

import { useMemo, type ReactNode } from "react";
import { detectPlatform, HotkeysProvider } from "@tanstack/react-hotkeys";

/**
 * Lets the server render the platform's modifier instead of a stand-in: given the request's User-Agent header, useModifierKey answers
 * with the same key on the server, during hydration and after it, so a hint such as "⌘K" does not change to "Ctrl K" once the page
 * hydrates. It is TanStack Hotkeys' HotkeysProvider with that platform, so `Mod` in the hotkeys inside and the labels of
 * useFormatForDisplay follow the same platform. Put it in a layout or page that is dynamic anyway (reading the header makes it so).
 */
function ModifierKeyProvider({ userAgent, children }: { userAgent: string | null | undefined; children?: ReactNode }) {
  const defaultOptions = useMemo(() => (userAgent ? { platform: detectPlatform(userAgent) } : {}), [userAgent]);
  return <HotkeysProvider defaultOptions={defaultOptions}>{children}</HotkeysProvider>;
}

export { ModifierKeyProvider };
