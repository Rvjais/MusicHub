"use client";

import { useEffect, useRef, useState } from "react";

/**
 * <img> that walks through a list of candidate URLs, moving to the next one
 * whenever the current one fails to load (dead links in artist media are
 * common). Shows a soft brand gradient if every candidate fails.
 */
export function FallbackImage({
  sources,
  alt,
  className = "",
}: {
  sources: string[];
  alt: string;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const imgRef = useRef<HTMLImageElement>(null);
  const src = sources[index];

  // An image that already failed before hydration never fires onError for
  // React, so check its state once it is mounted.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setIndex((i) => i + 1);
    }
  }, [src]);

  if (!src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-gradient-to-br from-[#FF4D6D] via-[#E11D48] to-[#7A1027] ${className}`}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={src}
      ref={imgRef}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setIndex((i) => i + 1)}
      className={className}
    />
  );
}
