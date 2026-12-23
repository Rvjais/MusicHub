"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

/** The `dark` class on <html> is the single source of truth for the theme. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}
const readDark = () => document.documentElement.classList.contains("dark");

/** Light ⇄ dark "Night Mehfil" toggle. Persists to localStorage; the no-flash
 * script in the root layout applies the saved choice before first paint. */
export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, readDark, () => false);

  const toggle = () => {
    const el = document.documentElement;
    const next = !el.classList.contains("dark");
    el.classList.toggle("dark", next);
    try {
      localStorage.setItem("showwale-theme", next ? "dark" : "light");
    } catch {
      /* storage blocked — ignore */
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
      className="glass inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink transition hover:text-accent cursor-pointer"
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
