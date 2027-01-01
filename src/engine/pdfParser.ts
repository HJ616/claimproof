// 100% client-side PDF, Photo & Scanned-PDF OCR extractor (zero server upload, zero API cost).
// Text PDFs use pdfjs-dist; photos & scanned PDFs (<40 chars text) lazy-load tesseract.js on demand.
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractedFileResult {
  fileName: string;
  text: string;
  pageCount: number;
  kind: 'pdf' | 'pdf-ocr' | 'image-ocr' | 'text';
}

export type ExtractProgressCallback = (status: string) => void;

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

async function runLazyTesseractOcr(
  source: HTMLCanvasElement | File,
  label: string,
  onProgress?: ExtractProgressCallback
): Promise<string> {
  onProgress?.(`Loading on-device OCR engine for ${label}...`);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (msg) => {
      if (msg.status === 'recognizing text' && typeof msg.progress === 'number') {
        onProgress?.(`OCR ${label}: ${Math.round(msg.progress * 100)}%`);
      }
    },
  });
  try {
    const { data } = await worker.recognize(source);
    return (data.text ?? '').trim();
  } finally {
    await worker.terminate();
  }
}

export async function extractDocumentText(
  file: File,
  onProgress?: ExtractProgressCallback
): Promise<ExtractedFileResult> {
  const lower = file.name.toLowerCase();
  const isImage =
    file.type.startsWith('image/') || IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));

  if (isImage) {
    const text = await runLazyTesseractOcr(file, file.name, onProgress);
    return {
      fileName: file.name,
      text: text || '(No readable text detected in image. Try a sharper, well-lit photo.)',
      pageCount: 1,
      kind: 'image-ocr',
    };
  }

  const isPdf = lower.endsWith('.pdf') || file.type === 'application/pdf';
  if (!isPdf) {
    onProgress?.(`Reading ${file.name}...`);
    const text = await file.text();
    return {
      fileName: file.name,
      text,
      pageCount: 1,
      kind: 'text',
    };
  }

  onProgress?.(`Parsing PDF text layer (${file.name})...`);
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const pages: string[] = [];
  let totalRawChars = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    const pageText = strings.join(' ').trim();
    totalRawChars += pageText.length;
    pages.push(`--- Page ${pageNum} ---\n${pageText}`);
  }

  // Automatic fallback to lazy-loaded OCR if PDF appears to be a scanned image (< 40 chars)
  if (totalRawChars < 40) {
    const ocrPages: string[] = [];
    const maxOcrPages = Math.min(pdf.numPages, 3);
    for (let pageNum = 1; pageNum <= maxOcrPages; pageNum++) {
      onProgress?.(`Scanned PDF detected — rendering page ${pageNum}/${maxOcrPages} for OCR...`);
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.8 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      const text = await runLazyTesseractOcr(
        canvas,
        `${file.name} (p${pageNum}/${maxOcrPages})`,
        onProgress
      );
      ocrPages.push(`--- Page ${pageNum} (OCR) ---\n${text}`);
    }
    return {
      fileName: file.name,
      text: ocrPages.join('\n\n').trim(),
      pageCount: pdf.numPages,
      kind: 'pdf-ocr',
    };
  }

  return {
    fileName: file.name,
    text: pages.join('\n\n').trim(),
    pageCount: pdf.numPages,
    kind: 'pdf',
  };
}
