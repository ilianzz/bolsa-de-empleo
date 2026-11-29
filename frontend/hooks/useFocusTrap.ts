"use client";

import { useEffect, useRef } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useFocusTrap(active: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef<Element | null>(null);

  useEffect(() => {
    if (!active) return;
    previous.current = document.activeElement;

    const el = ref.current;
    if (!el) return;

    const focusable = el.querySelectorAll<HTMLElement>(FOCUSABLE);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    first?.focus();

    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !el) return;
      const focused = el.querySelector<HTMLElement>(":focus");
      if (e.shiftKey) {
        if (focused === first) { e.preventDefault(); last?.focus(); }
      } else {
        if (focused === last) { e.preventDefault(); first?.focus(); }
      }
    };

    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("keydown", handler);
      (previous.current as HTMLElement)?.focus();
    };
  }, [active]);

  return ref;
}
