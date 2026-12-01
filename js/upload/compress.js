// js/upload/compress.js - In-browser image compression (AVIF -> WebP -> JPEG) with memory cleanup
export async function compressImageBlob(
  file,
  {
    maxWidth = 1920,
    maxHeight = 1920,
    quality = 0.82,
    preferredTypes = ["image/avif", "image/webp", "image/jpeg"]
  } = {}
) {
  if (!file || !(file instanceof Blob)) {
    throw new Error("Valid image Blob/File required");
  }

  if (typeof document === "undefined" || typeof createImageBitmap !== "function") {
    return {
      blob: file,
      compressed: false,
      mimeType: file.type || "application/octet-stream",
      originalSize: file.size,
      finalSize: file.size
    };
  }

  let bitmap = null;
  let canvas = null;

  try {
    bitmap = await createImageBitmap(file);
    let width = bitmap.width;
    let height = bitmap.height;

    if (width > maxWidth || height > maxHeight) {
      const scale = Math.min(maxWidth / width, maxHeight / height);
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      return {
        blob: file,
        compressed: false,
        mimeType: file.type || "application/octet-stream",
        width,
        height,
        originalSize: file.size,
        finalSize: file.size
      };
    }

    ctx.drawImage(bitmap, 0, 0, width, height);

    for (const mimeType of preferredTypes) {
      const candidate = await new Promise((resolve) => {
        try {
          canvas.toBlob((blob) => resolve(blob), mimeType, quality);
        } catch {
          resolve(null);
        }
      });

      if (candidate && candidate.size > 0 && candidate.size < file.size) {
        return {
          blob: candidate,
          compressed: true,
          mimeType: candidate.type || mimeType,
          width,
          height,
          originalSize: file.size,
          finalSize: candidate.size
        };
      }
    }

    return {
      blob: file,
      compressed: false,
      mimeType: file.type || "application/octet-stream",
      width,
      height,
      originalSize: file.size,
      finalSize: file.size
    };
  } catch {
    return {
      blob: file,
      compressed: false,
      mimeType: file.type || "application/octet-stream",
      originalSize: file.size,
      finalSize: file.size
    };
  } finally {
    bitmap?.close?.();
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}
