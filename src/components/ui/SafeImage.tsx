"use client";

import Image, { type ImageProps } from "next/image";
import { useCallback, useState } from "react";

interface SafeImageProps extends Omit<ImageProps, "src" | "onError" | "onLoad"> {
  src?: string | null;
  fallbackSrc: string;
  showPlaceholder?: boolean;
}

/**
 * Next.js Image wrapper with progressive fallback:
 * 1. Optimized `/_next/image` request for `src`.
 * 2. Direct unoptimized `src` if the optimizer cannot fetch upstream (e.g., NAT64 local dev).
 * 3. `fallbackSrc` only if the direct image itself fails to load.
 */
export function SafeImage({
  src,
  fallbackSrc,
  alt,
  className = "",
  showPlaceholder = true,
  unoptimized: unoptimizedProp,
  ...rest
}: SafeImageProps) {
  const initialSrc = src?.trim() || fallbackSrc;
  const [prevInitialSrc, setPrevInitialSrc] = useState(initialSrc);
  const [imgSrc, setImgSrc] = useState(initialSrc);
  const [forceUnoptimized, setForceUnoptimized] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (prevInitialSrc !== initialSrc) {
    setPrevInitialSrc(initialSrc);
    setImgSrc(initialSrc);
    setForceUnoptimized(false);
    setLoaded(false);
  }

  const shouldShowPlaceholder = showPlaceholder && Boolean(rest.fill) && !loaded;

  const advanceFallback = useCallback(() => {
    if (imgSrc === initialSrc && !unoptimizedProp && !forceUnoptimized && /^https?:\/\//i.test(initialSrc)) {
      setForceUnoptimized(true);
      return;
    }
    if (imgSrc !== fallbackSrc) {
      setForceUnoptimized(false);
      setImgSrc(fallbackSrc);
      return;
    }
    setLoaded(true);
  }, [imgSrc, initialSrc, unoptimizedProp, forceUnoptimized, fallbackSrc]);

  const handleImgRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || !img.complete) return;
      queueMicrotask(() => {
        if (img.naturalWidth > 0) {
          setLoaded(true);
        } else {
          advanceFallback();
        }
      });
    },
    [advanceFallback]
  );

  return (
    <>
      {shouldShowPlaceholder && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#CBD5CE]/50 via-[#E6ECE7] to-[#CBD5CE]/35 animate-pulse"
        />
      )}
      <Image
        {...rest}
        ref={handleImgRef}
        src={imgSrc}
        alt={alt}
        unoptimized={Boolean(unoptimizedProp || forceUnoptimized)}
        onLoad={() => setLoaded(true)}
        onError={advanceFallback}
        className={className}
      />
    </>
  );
}
