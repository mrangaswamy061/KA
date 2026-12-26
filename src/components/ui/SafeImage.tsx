"use client";

import Image, { type ImageProps } from "next/image";
import { useCallback, useState } from "react";

interface SafeImageProps extends Omit<ImageProps, "src" | "onError" | "onLoad"> {
  src?: string | null;
  fallbackSrc: string;
  showPlaceholder?: boolean;
}

/**
 * Next.js Image wrapper with a subtle loading backdrop and automatic fallback
 * so remote media never renders as an empty grey rectangle.
 */
export function SafeImage({
  src,
  fallbackSrc,
  alt,
  className = "",
  showPlaceholder = true,
  ...rest
}: SafeImageProps) {
  const initialSrc = src?.trim() || fallbackSrc;
  const [imgSrc, setImgSrc] = useState(initialSrc);
  const [loaded, setLoaded] = useState(false);
  const shouldShowPlaceholder = showPlaceholder && Boolean(rest.fill) && !loaded;

  const handleImgRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || !img.complete) return;
      queueMicrotask(() => {
        if (img.naturalWidth > 0) {
          setLoaded(true);
        } else if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        } else {
          setLoaded(true);
        }
      });
    },
    [imgSrc, fallbackSrc]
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
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (imgSrc !== fallbackSrc) {
            setImgSrc(fallbackSrc);
          } else {
            setLoaded(true);
          }
        }}
        className={className}
      />
    </>
  );
}
