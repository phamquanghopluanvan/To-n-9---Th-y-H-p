const PDFJS_VERSION = '5.4.149';
const PDFJS_CDN_MODULE_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`;
const PDFJS_CDN_WORKER_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;

export interface PdfLoadingTask {
  promise: Promise<any>;
  destroy: () => Promise<void> | void;
}

export interface PdfJsModule {
  GlobalWorkerOptions: {
    workerSrc: string;
  };
  OPS: Record<string, number>;
  getDocument: (src: Record<string, unknown>) => PdfLoadingTask;
}

let cachedPdfJsPromise: Promise<PdfJsModule> | null = null;

export function loadPdfJs(): Promise<PdfJsModule> {
  if (!cachedPdfJsPromise) {
    cachedPdfJsPromise = (async () => {
      const mod = (await import(/* @vite-ignore */ PDFJS_CDN_MODULE_URL)) as PdfJsModule;
      if (mod?.GlobalWorkerOptions) {
        mod.GlobalWorkerOptions.workerSrc = PDFJS_CDN_WORKER_URL;
      }
      return mod;
    })().catch((err) => {
      cachedPdfJsPromise = null;
      throw err;
    });
  }
  return cachedPdfJsPromise;
}
