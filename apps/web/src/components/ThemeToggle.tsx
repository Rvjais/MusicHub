"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { GlassAction } from "./GlassCta";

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
    <GlassAction
      tone="clear"
      size="icon"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
    >
      {dark ? <Sun /> : <Moon />}
    </GlassAction>
  );
}
