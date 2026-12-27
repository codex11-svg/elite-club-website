export interface CompressToWebpOptions {
  /** WebP quality between 0.5 and 0.98. Defaults to 0.86 (high visual fidelity, small file size). */
  quality?: number;
  /** Maximum width or height in pixels while preserving aspect ratio. Defaults to 1920. */
  maxDimension?: number;
}

export interface CompressedImageResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  savedPercent: number;
  width: number;
  height: number;
  converted: boolean;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function toWebpFilename(originalName: string): string {
  const base = originalName.replace(/\.[^.]+$/, "").trim() || "photo";
  return `${base}.webp`;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not decode image: ${file.name}`));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/webp", quality);
  });
}

/**
 * Compresses an image file to WebP on the client before upload.
 * Keeps animated GIFs intact and keeps the original file if WebP is not smaller.
 */
export async function compressImageToWebp(
  file: File,
  options: CompressToWebpOptions = {}
): Promise<CompressedImageResult> {
  const quality = Math.min(0.98, Math.max(0.5, options.quality ?? 0.86));
  const maxDimension = Math.max(320, options.maxDimension ?? 1920);
  const originalSize = file.size;

  // Preserve animated GIFs and non-image files untouched
  if (!file.type.startsWith("image/") || file.type === "image/gif") {
    return {
      file,
      originalSize,
      compressedSize: originalSize,
      savedPercent: 0,
      width: 0,
      height: 0,
      converted: false,
    };
  }

  try {
    const img = await loadImage(file);
    let { naturalWidth: width, naturalHeight: height } = img;
    if (!width || !height) {
      throw new Error("Empty image dimensions");
    }

    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context unavailable");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, width, height);

    const webpBlob = await canvasToBlob(canvas, quality);
    if (!webpBlob || webpBlob.type !== "image/webp") {
      return {
        file,
        originalSize,
        compressedSize: originalSize,
        savedPercent: 0,
        width,
        height,
        converted: false,
      };
    }

    // If the file is already a WebP and the re-encoded version isn't smaller, keep original
    if (file.type === "image/webp" && webpBlob.size >= originalSize) {
      return {
        file,
        originalSize,
        compressedSize: originalSize,
        savedPercent: 0,
        width,
        height,
        converted: false,
      };
    }

    // For JPG/PNG, only keep original if WebP somehow got larger
    if (webpBlob.size >= originalSize) {
      return {
        file,
        originalSize,
        compressedSize: originalSize,
        savedPercent: 0,
        width,
        height,
        converted: false,
      };
    }

    const webpFile = new File([webpBlob], toWebpFilename(file.name), {
      type: "image/webp",
      lastModified: Date.now(),
    });
    const savedPercent =
      originalSize > 0
        ? Math.max(0, Math.round(((originalSize - webpFile.size) / originalSize) * 100))
        : 0;

    return {
      file: webpFile,
      originalSize,
      compressedSize: webpFile.size,
      savedPercent,
      width,
      height,
      converted: true,
    };
  } catch {
    return {
      file,
      originalSize,
      compressedSize: originalSize,
      savedPercent: 0,
      width: 0,
      height: 0,
      converted: false,
    };
  }
}
