/** Photos and PDF pages as the JPEGs an AI provider accepts. Browser only: it draws on a canvas. */

import { imageFromDataUrl, type ImageInput } from "modeldispatcher-browser-agent";
import { ExtractionError } from "../ports/extractorPort";

/** Enough to read small print, small enough to send over a phone connection. */
const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.85;
const MAX_PDF_PAGES = 10;

export interface ImagesResult {
  readonly images: readonly ImageInput[];
  readonly unreadPages: number;
}

function canvasOf(width: number, height: number): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser gave no canvas to draw on");
  // JPEG has no transparency: without this, a transparent screenshot turns black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

const toJpeg = (canvas: HTMLCanvasElement): ImageInput =>
  imageFromDataUrl(canvas.toDataURL("image/jpeg", JPEG_QUALITY));

async function photoToImage(file: File): Promise<ImageInput> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const { canvas, context } = canvasOf(bitmap.width * scale, bitmap.height * scale);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return toJpeg(canvas);
  } finally {
    bitmap.close();
  }
}

/** Loaded only when a PDF is chosen: the reader is larger than the rest of the app. */
async function loadPdfReader() {
  const [pdfjs, worker] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.min.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs;
}

async function pdfToImages(file: File): Promise<ImagesResult> {
  const [pdfjs, data] = await Promise.all([loadPdfReader(), file.arrayBuffer()]);
  const loading = pdfjs.getDocument({
    data,
    wasmUrl: "/pdfjs/wasm/",
    standardFontDataUrl: "/pdfjs/standard_fonts/",
  });
  try {
    const pdf = await loading.promise;
    const count = Math.min(pdf.numPages, MAX_PDF_PAGES);
    const images: ImageInput[] = [];
    for (let number = 1; number <= count; number++) {
      const page = await pdf.getPage(number);
      const natural = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: MAX_SIDE / Math.max(natural.width, natural.height) });
      const { canvas } = canvasOf(viewport.width, viewport.height);
      await page.render({ canvas, viewport }).promise;
      images.push(toJpeg(canvas));
    }
    return { images, unreadPages: pdf.numPages - count };
  } finally {
    await loading.destroy();
  }
}

export const isPdf = (file: File): boolean => file.type === "application/pdf" || /\.pdf$/i.test(file.name);

/**
 * Raises:
 *   ExtractionError: a file can't be read (damaged, locked, or a photo format
 *     this browser doesn't know).
 */
export async function filesToImages(files: readonly File[]): Promise<ImagesResult> {
  const images: ImageInput[] = [];
  let unreadPages = 0;
  for (const file of files) {
    try {
      if (isPdf(file)) {
        const pages = await pdfToImages(file);
        images.push(...pages.images);
        unreadPages += pages.unreadPages;
      } else {
        images.push(await photoToImage(file));
      }
    } catch (cause) {
      throw new ExtractionError(isPdf(file) ? "unreadable-pdf" : "unreadable-image", "", { cause });
    }
  }
  return { images, unreadPages };
}
