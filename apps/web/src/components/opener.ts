"use client";

import * as React from "react";

/* ─────────────────────────────────────────────────────────
 * OPENER: what to give the keyboard back to when a layer closes
 *
 *   Chrome focuses a button when it's clicked, so whatever has
 *   focus as a dialog opens is what opened it. Safari doesn't
 *   focus buttons on a click: focus sits on the page, or on some
 *   container around the button. This remembers the last control
 *   that was pressed and answers with that instead.
 * ───────────────────────────────────────────────────────── */

const PRESSABLE = "button, a[href], input, select, textarea, summary, [tabindex]";

/** Call the returned function as the layer opens, before it takes focus. Null when nothing on the page opened it. */
export function useOpener(): () => HTMLElement | null {
  const pressed = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      pressed.current = e.target instanceof Element ? e.target.closest<HTMLElement>(PRESSABLE) : null;
    };
    // From the keyboard, focus already says where the person was.
    const onKey = () => {
      pressed.current = null;
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, []);

  return React.useCallback(() => {
    const active = document.activeElement as HTMLElement | null;
    const nowhere = !active || active === document.body;
    const button = pressed.current;
    if (button?.isConnected && (nowhere || active.contains(button))) return button;
    return nowhere ? null : active;
  }, []);
}
