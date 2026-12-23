"use client";

import Image from "next/image";

/** Marks the opening as finished; the 3D stage waits for this to fly in. */
function finish() {
  document.documentElement.classList.add("boot-done");
}

const BEATS = [0, 0.18, 0.32, 0.08, 0.26, 0.4, 0.14];

/** 2.6 second opening. The animation itself is CSS (see globals.css). */
export function BootScreen() {
  return (
    <div
      className="boot"
      aria-hidden
      onClick={finish}
      onAnimationEnd={(e) => {
        if (e.animationName === "boot-clear") finish();
      }}
    >
      <div className="boot-curtain boot-curtain-l" />
      <div className="boot-curtain boot-curtain-r" />
      <div className="boot-light" />
      <div className="boot-mark">
        <Image
          src="/brand-logo.png"
          alt=""
          width={104}
          height={104}
          priority
          className="boot-logo rounded-[26px] shadow-2xl"
        />
        <p className="boot-word mt-7 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          MehfilAdda
        </p>
        <div className="boot-bars mt-4">
          {BEATS.map((d, i) => (
            <i key={i} style={{ animationDelay: `-${d}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
