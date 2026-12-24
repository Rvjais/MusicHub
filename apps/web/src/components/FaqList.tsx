/** Questions as glass tiles. Plain <details>, so they work without JavaScript. */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="grid content-start gap-2">
      {items.map((item) => (
        <details key={item.q} className="faq-item glass-clear group rounded-2xl px-6">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
            {item.q}
            <span aria-hidden="true" className="text-xl leading-none text-accent transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="pb-4 text-base leading-relaxed text-ink-soft">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
