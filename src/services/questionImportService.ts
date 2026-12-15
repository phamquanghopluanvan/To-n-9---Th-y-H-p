import { Question } from '../types/math';
import { normalizeClientAiErrorMessage } from '../utils/aiError';

export interface ImportSourceSummary {
  label: string;
  status: 'ok' | 'error';
  detail: string;
}

export interface ImportProgressEvent {
  currentChunk: number;
  totalChunks: number;
  pageFrom?: number;
  pageTo?: number;
  totalPages?: number;
  sourceLabel?: string;
  extractedCount: number;
  chunkCompleted?: boolean;
  sourceSummaries?: ImportSourceSummary[];
}

export interface ImportQuestionsPayload {
  mode?: 'question_bank' | 'study_guide';
  chapterId: string;
  chapterTitle?: string;
  lessonId?: string;
  lessonTitle?: string;
  uploadedFiles: Array<{
    name: string;
    mimeType: string;
    base64: string;
  }>;
  extractionNote?: string;
  fromPage?: number;
  toPage?: number;
  onProgress?: (progress: ImportProgressEvent) => void;
  onSourceSummaries?: (summaries: ImportSourceSummary[]) => void;
}

export interface ImportQuestionsResult {
  questions: Question[];
  sourceSummaries: ImportSourceSummary[];
  model?: string;
}

export const MAX_PDF_PAGES_PER_RUN = 20;

export function parsePageRangeInputs(
  fromRaw: string,
  toRaw: string
): { fromPage?: number; toPage?: number; error?: string } {
  const fromTrim = fromRaw.trim();
  const toTrim = toRaw.trim();

  let fromPage: number | undefined;
  let toPage: number | undefined;

  if (fromTrim) {
    const num = Number(fromTrim);
    if (!Number.isInteger(num) || num < 1) {
      return { error: '"Từ trang" phải là số nguyên từ 1 trở lên.' };
    }
    fromPage = num;
  }

  if (toTrim) {
    const num = Number(toTrim);
    if (!Number.isInteger(num) || num < 1) {
      return { error: '"Đến trang" phải là số nguyên từ 1 trở lên.' };
    }
    toPage = num;
  }

  if (fromPage !== undefined && toPage !== undefined && fromPage > toPage) {
    return { error: '"Từ trang" không được lớn hơn "Đến trang".' };
  }

  if (
    fromPage !== undefined &&
    toPage !== undefined &&
    toPage - fromPage + 1 > MAX_PDF_PAGES_PER_RUN
  ) {
    return {
      error: `Mỗi lượt chỉ quét tối đa ${MAX_PDF_PAGES_PER_RUN} trang (đang chọn ${toPage - fromPage + 1} trang). Vui lòng chia nhỏ khoảng trang, ví dụ ${fromPage}–${fromPage + MAX_PDF_PAGES_PER_RUN - 1}.`,
    };
  }

  return { fromPage, toPage };
}

export async function extractQuestionsFromSources(
  params: ImportQuestionsPayload
): Promise<ImportQuestionsResult> {
  const response = await fetch('/api/teacher/import-questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: params.mode,
      chapterId: params.chapterId,
      chapterTitle: params.chapterTitle,
      lessonId: params.lessonId,
      lessonTitle: params.lessonTitle,
      uploadedFiles: params.uploadedFiles,
      extractionNote: params.extractionNote,
      fromPage: params.fromPage,
      toPage: params.toPage,
      stream: true,
    }),
  });

  const contentType = (response.headers.get('content-type') || '').toLowerCase();

  if (contentType.includes('application/x-ndjson') && response.body) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalResult: ImportQuestionsResult | null = null;

    const handleLine = (line: string) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      let event: Record<string, unknown>;
      try {
        event = JSON.parse(trimmed) as Record<string, unknown>;
      } catch {
        return;
      }

      if (Array.isArray(event.sourceSummaries)) {
        params.onSourceSummaries?.(event.sourceSummaries as ImportSourceSummary[]);
      }

      if (event.type === 'progress') {
        params.onProgress?.({
          currentChunk: Number(event.currentChunk || 1),
          totalChunks: Number(event.totalChunks || 1),
          pageFrom: typeof event.pageFrom === 'number' ? event.pageFrom : undefined,
          pageTo: typeof event.pageTo === 'number' ? event.pageTo : undefined,
          totalPages: typeof event.totalPages === 'number' ? event.totalPages : undefined,
          sourceLabel: typeof event.sourceLabel === 'string' ? event.sourceLabel : undefined,
          extractedCount: Number(event.extractedCount || 0),
          chunkCompleted: Boolean(event.chunkCompleted),
          sourceSummaries: Array.isArray(event.sourceSummaries)
            ? (event.sourceSummaries as ImportSourceSummary[])
            : undefined,
        });
      } else if (event.type === 'result') {
        finalResult = {
          questions: Array.isArray(event.questions) ? (event.questions as Question[]) : [],
          sourceSummaries: Array.isArray(event.sourceSummaries)
            ? (event.sourceSummaries as ImportSourceSummary[])
            : [],
          model: typeof event.model === 'string' ? event.model : undefined,
        };
      } else if (event.type === 'error') {
        throw new Error(normalizeClientAiErrorMessage(event.error, 503));
      }
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        handleLine(line);
      }
    }

    if (buffer.trim()) {
      handleLine(buffer);
    }

    if (!finalResult) {
      throw new Error(normalizeClientAiErrorMessage(null, 503));
    }

    return finalResult;
  }

  const data = (await response.json().catch(() => ({}))) as {
    questions?: Question[];
    sourceSummaries?: ImportSourceSummary[];
    model?: string;
    error?: string;
  };

  if (Array.isArray(data.sourceSummaries)) {
    params.onSourceSummaries?.(data.sourceSummaries);
  }

  if (!response.ok) {
    throw new Error(normalizeClientAiErrorMessage(data.error, response.status));
  }

  return {
    questions: Array.isArray(data.questions) ? data.questions : [],
    sourceSummaries: Array.isArray(data.sourceSummaries) ? data.sourceSummaries : [],
    model: data.model,
  };
}
