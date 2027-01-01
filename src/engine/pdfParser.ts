// 100% client-side PDF & text file extractor using pdfjs-dist (zero server upload, zero API cost).
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractedFileResult {
  fileName: string;
  text: string;
  pageCount: number;
  kind: 'pdf' | 'text';
}

export async function extractDocumentText(file: File): Promise<ExtractedFileResult> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.pdf') && file.type !== 'application/pdf') {
    const text = await file.text();
    return {
      fileName: file.name,
      text,
      pageCount: 1,
      kind: 'text',
    };
  }

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const pages: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    pages.push(`--- Page ${pageNum} ---\n${strings.join(' ')}`);
  }

  return {
    fileName: file.name,
    text: pages.join('\n\n').trim(),
    pageCount: pdf.numPages,
    kind: 'pdf',
  };
}
