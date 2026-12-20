"use client";

const HEIGHTS = [
  35, 65, 90, 50, 80, 40, 95, 60, 75, 45, 100, 55, 70, 85, 40, 90, 60, 50, 80,
  35, 70, 95, 50, 65,
];

export function AudioBars({
  bars = 24,
  colorClass = "bg-[#E11D48]",
  heightClass = "h-8",
}: {
  bars?: number;
  colorClass?: string;
  heightClass?: string;
}) {
  return (
    <div
      className={`flex items-end gap-[3px] ${heightClass}`}
      aria-hidden="true"
    >
      {Array.from({ length: bars }).map((_, idx) => {
        const h = HEIGHTS[idx % HEIGHTS.length];
        const delay = `${((idx % 7) * 0.13).toFixed(2)}s`;
        const duration = `${(0.75 + (idx % 5) * 0.16).toFixed(2)}s`;
        return (
          <span
            key={idx}
            style={{
              height: `${h}%`,
              animationDelay: delay,
              animationDuration: duration,
            }}
            className={`eq-bar w-[3px] rounded-full ${colorClass}`}
          />
        );
      })}
    </div>
  );
}
