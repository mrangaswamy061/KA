export interface OptimizedUploadResult {
  file: File;
  wasCompressed: boolean;
  originalBytes: number;
  finalBytes: number;
}

/**
 * Resizes and converts large raster images to WebP in the browser before upload.
 * Preserves GIFs, SVGs, tiny icons, or original files when WebP does not save bytes.
 */
export async function optimizeImageForUpload(
  file: File,
  options: { maxDimension?: number; quality?: number } = {}
): Promise<OptimizedUploadResult> {
  const originalBytes = file.size;
  const fallback: OptimizedUploadResult = {
    file,
    wasCompressed: false,
    originalBytes,
    finalBytes: originalBytes,
  };

  if (typeof window === "undefined" || typeof document === "undefined") {
    return fallback;
  }

  const skipTypes = new Set(["image/gif", "image/svg+xml", "image/avif"]);
  if (skipTypes.has(file.type.toLowerCase()) || !file.type.startsWith("image/")) {
    return fallback;
  }

  // Skip tiny images (< 80 KB) unless wider than 1600px
  const maxDim = options.maxDimension ?? 1600;
  const quality = options.quality ?? 0.84;

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Image decode error"));
        el.src = objectUrl;
      });

      const { naturalWidth, naturalHeight } = img;
      if (!naturalWidth || !naturalHeight) return fallback;

      const scale = Math.min(1, maxDim / Math.max(naturalWidth, naturalHeight));
      const needsResize = scale < 1;
      if (!needsResize && originalBytes < 90 * 1024 && file.type === "image/webp") {
        return fallback;
      }

      const targetW = Math.max(1, Math.round(naturalWidth * scale));
      const targetH = Math.max(1, Math.round(naturalHeight * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return fallback;
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const webpBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((blob) => resolve(blob), "image/webp", quality)
      );
      if (!webpBlob || webpBlob.size >= originalBytes) {
        return fallback;
      }

      const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
      const optimizedFile = new File([webpBlob], `${baseName}.webp`, {
        type: "image/webp",
        lastModified: Date.now(),
      });

      return {
        file: optimizedFile,
        wasCompressed: true,
        originalBytes,
        finalBytes: optimizedFile.size,
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return fallback;
  }
}
