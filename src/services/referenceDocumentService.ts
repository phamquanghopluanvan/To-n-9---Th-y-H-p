import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { ReferenceDocKind, ReferenceExamPeriod } from '../data/referenceLibraryData';

export interface UploadedReferenceDoc {
  id: string;
  ownerId: string;
  ownerName?: string;
  kind: ReferenceDocKind;
  examPeriods: ReferenceExamPeriod[];
  title: string;
  subtitle?: string;
  scopeSummary?: string;
  schoolYear: string;
  durationMinutes: number;
  examCode?: string;
  hasWordFile: boolean;
  wordFileName?: string;
  wordMimeType?: string;
  wordSizeBytes?: number;
  wordChunkCount?: number;
  hasPdfFile: boolean;
  pdfFileName?: string;
  pdfMimeType?: string;
  pdfSizeBytes?: number;
  pdfChunkCount?: number;
  previewHtml?: string;
  plainText?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface ParsedReferenceFileResult {
  fileKind: 'word' | 'pdf';
  pageCount?: number;
  previewHtml: string;
  plainText: string;
}

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB per file (fits well under 60 * 200KB chunks)
const CHUNK_CHAR_SIZE = 200000;
const VALID_PERIODS: ReferenceExamPeriod[] = ['gk1', 'ck1', 'gk2', 'ck2'];

const fileBlobCache = new Map<string, Blob>();

function toMillis(val: unknown): number | undefined {
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === 'object' &&
    'seconds' in val &&
    typeof (val as { seconds: unknown }).seconds === 'number'
  ) {
    return (val as { seconds: number }).seconds * 1000;
  }
  return undefined;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const base64 = res.includes(',') ? res.split(',').pop() || '' : res;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error(`Không thể đọc tệp "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const base64 = res.includes(',') ? res.split(',').pop() || '' : res;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Không thể giải mã tệp PDF.'));
    reader.readAsDataURL(blob);
  });
}

export function triggerDirectBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function parseReferenceDocFileOnServer(
  file: File,
  base64?: string
): Promise<ParsedReferenceFileResult> {
  const b64 = base64 ?? (await fileToBase64(file));
  const response = await fetch('/api/teacher/parse-reference-doc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type,
      base64: b64,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    fileKind?: 'word' | 'pdf';
    pageCount?: number;
    previewHtml?: string;
    plainText?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || 'Không thể phân tích định dạng tệp tải lên.');
  }

  return {
    fileKind: data.fileKind || 'word',
    pageCount: data.pageCount,
    previewHtml: data.previewHtml || '',
    plainText: data.plainText || '',
  };
}

export async function convertPdfBlobToFormattedTextOnServer(
  pdfBlob: Blob,
  fileName: string
): Promise<string> {
  const base64 = await blobToBase64(pdfBlob);
  const response = await fetch('/api/teacher/convert-pdf-for-word', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName,
      base64,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    markdownContent?: string;
  };

  if (!response.ok || !data.markdownContent?.trim()) {
    throw new Error(
      data.error || 'Không thể chuyển đổi nội dung PDF sang định dạng Word.'
    );
  }

  return data.markdownContent.trim();
}

function mapDocSnapshot(id: string, data: Record<string, unknown>): UploadedReferenceDoc {
  const periods: ReferenceExamPeriod[] = Array.isArray(data.examPeriods)
    ? data.examPeriods
        .map((p) => String(p))
        .filter((p): p is ReferenceExamPeriod =>
          VALID_PERIODS.includes(p as ReferenceExamPeriod)
        )
    : ['gk1'];

  return {
    id,
    ownerId: String(data.ownerId || ''),
    ownerName: data.ownerName ? String(data.ownerName) : undefined,
    kind: data.kind === 'exam' ? 'exam' : 'study_guide',
    examPeriods: periods.length > 0 ? periods : ['gk1'],
    title: String(data.title || 'Tài liệu tham khảo'),
    subtitle: data.subtitle ? String(data.subtitle) : undefined,
    scopeSummary: data.scopeSummary ? String(data.scopeSummary) : undefined,
    schoolYear: String(data.schoolYear || '2026-2027'),
    durationMinutes:
      typeof data.durationMinutes === 'number' ? data.durationMinutes : 60,
    examCode: data.examCode ? String(data.examCode) : undefined,
    hasWordFile: Boolean(data.hasWordFile),
    wordFileName: data.wordFileName ? String(data.wordFileName) : undefined,
    wordMimeType: data.wordMimeType ? String(data.wordMimeType) : undefined,
    wordSizeBytes:
      typeof data.wordSizeBytes === 'number' ? data.wordSizeBytes : undefined,
    wordChunkCount:
      typeof data.wordChunkCount === 'number' ? data.wordChunkCount : undefined,
    hasPdfFile: Boolean(data.hasPdfFile),
    pdfFileName: data.pdfFileName ? String(data.pdfFileName) : undefined,
    pdfMimeType: data.pdfMimeType ? String(data.pdfMimeType) : undefined,
    pdfSizeBytes:
      typeof data.pdfSizeBytes === 'number' ? data.pdfSizeBytes : undefined,
    pdfChunkCount:
      typeof data.pdfChunkCount === 'number' ? data.pdfChunkCount : undefined,
    previewHtml: data.previewHtml ? String(data.previewHtml) : undefined,
    plainText: data.plainText ? String(data.plainText) : undefined,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export function subscribeUploadedReferenceDocs(
  onUpdate: (docs: UploadedReferenceDoc[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'referenceDocuments';
  const q = query(
    collection(db, path),
    where('status', '==', 'published'),
    limit(60)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapDocSnapshot(d.id, d.data() as Record<string, unknown>)
      );
      items.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onUpdate(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged by handleFirestoreError; caller notified via onError
      }
    }
  );
}

export interface UploadReferenceDocInput {
  kind: ReferenceDocKind;
  examPeriods: ReferenceExamPeriod[];
  title: string;
  subtitle?: string;
  scopeSummary?: string;
  schoolYear: string;
  durationMinutes: number;
  examCode?: string;
  wordFile?: File | null;
  pdfFile?: File | null;
  ownerName?: string;
}

function splitBase64IntoChunks(base64: string): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < base64.length; i += CHUNK_CHAR_SIZE) {
    chunks.push(base64.slice(i, i + CHUNK_CHAR_SIZE));
  }
  return chunks;
}

export async function uploadAdminReferenceDoc(
  input: UploadReferenceDocInput,
  user: User,
  onProgress?: (message: string) => void
): Promise<UploadedReferenceDoc> {
  if (!user) {
    throw new Error('Vui lòng đăng nhập tài khoản Admin trước khi tải tài liệu lên.');
  }

  const periods = Array.from(
    new Set(input.examPeriods.filter((p) => VALID_PERIODS.includes(p)))
  );
  if (periods.length === 0) {
    throw new Error('Vui lòng đánh dấu ít nhất một kì kiểm tra (Giữa kì 1, Cuối kì 1, Giữa kì 2, Cuối kì 2).');
  }

  if (!input.wordFile && !input.pdfFile) {
    throw new Error('Vui lòng chọn ít nhất một tệp Word (.docx) hoặc PDF (.pdf) để tải lên.');
  }

  if (input.wordFile && input.wordFile.size > MAX_UPLOAD_BYTES) {
    throw new Error('Tệp Word (.docx) vượt quá giới hạn tối đa 8 MB.');
  }
  if (input.pdfFile && input.pdfFile.size > MAX_UPLOAD_BYTES) {
    throw new Error('Tệp PDF (.pdf) vượt quá giới hạn tối đa 8 MB.');
  }

  const docId = `refdoc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  let wordBase64 = '';
  let wordChunks: string[] = [];
  let previewHtml = '';
  let plainText = '';

  if (input.wordFile) {
    onProgress?.('Đang giữ nguyên định dạng và phân tích công thức tệp Word...');
    wordBase64 = await fileToBase64(input.wordFile);
    wordChunks = splitBase64IntoChunks(wordBase64);
    if (wordChunks.length > 60) {
      throw new Error('Tệp Word quá lớn để lưu trữ trên hệ thống.');
    }
    const parsedWord = await parseReferenceDocFileOnServer(input.wordFile, wordBase64);
    previewHtml = parsedWord.previewHtml.slice(0, 245000);
    plainText = parsedWord.plainText.slice(0, 115000);
  }

  let pdfBase64 = '';
  let pdfChunks: string[] = [];

  if (input.pdfFile) {
    onProgress?.('Đang kiểm tra và đóng gói tệp PDF gốc...');
    pdfBase64 = await fileToBase64(input.pdfFile);
    pdfChunks = splitBase64IntoChunks(pdfBase64);
    if (pdfChunks.length > 60) {
      throw new Error('Tệp PDF quá lớn để lưu trữ trên hệ thống.');
    }
    await parseReferenceDocFileOnServer(input.pdfFile, pdfBase64);
  }

  const title = input.title.trim().slice(0, 240);
  const subtitle = (input.subtitle || '').trim().slice(0, 400);
  const scopeSummary = (input.scopeSummary || '').trim().slice(0, 300);
  const schoolYear = (input.schoolYear || '2026-2027').trim().slice(0, 40);
  const durationMinutes = Math.max(
    0,
    Math.min(300, Math.round(Number(input.durationMinutes) || 60))
  );
  const examCode = (input.examCode || '').trim().slice(0, 40);

  const docPayload: Record<string, unknown> = {
    id: docId,
    ownerId: user.uid,
    kind: input.kind,
    examPeriods: periods,
    title,
    schoolYear,
    durationMinutes,
    hasWordFile: Boolean(input.wordFile),
    hasPdfFile: Boolean(input.pdfFile),
    status: 'published',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.ownerName?.trim()) {
    docPayload.ownerName = input.ownerName.trim().slice(0, 100);
  }
  if (subtitle) docPayload.subtitle = subtitle;
  if (scopeSummary) docPayload.scopeSummary = scopeSummary;
  if (examCode) docPayload.examCode = examCode;

  if (input.wordFile) {
    docPayload.wordFileName = input.wordFile.name.slice(0, 240);
    docPayload.wordMimeType = (
      input.wordFile.type ||
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ).slice(0, 160);
    docPayload.wordSizeBytes = input.wordFile.size;
    docPayload.wordChunkCount = wordChunks.length;
  }

  if (input.pdfFile) {
    docPayload.pdfFileName = input.pdfFile.name.slice(0, 240);
    docPayload.pdfMimeType = (input.pdfFile.type || 'application/pdf').slice(0, 160);
    docPayload.pdfSizeBytes = input.pdfFile.size;
    docPayload.pdfChunkCount = pdfChunks.length;
  }

  if (previewHtml) docPayload.previewHtml = previewHtml;
  if (plainText) docPayload.plainText = plainText;

  onProgress?.('Đang lưu tài liệu lên máy chủ...');
  const parentPath = `referenceDocuments/${docId}`;
  try {
    await setDoc(doc(db, 'referenceDocuments', docId), docPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, parentPath);
  }

  const chunkCollectionPath = `referenceDocuments/${docId}/fileChunks`;
  try {
    const allChunks: Array<{ id: string; fileType: 'word' | 'pdf'; chunkIndex: number; data: string }> = [];
    wordChunks.forEach((data, idx) => {
      allChunks.push({
        id: `word_${idx}`,
        fileType: 'word',
        chunkIndex: idx,
        data,
      });
    });
    pdfChunks.forEach((data, idx) => {
      allChunks.push({
        id: `pdf_${idx}`,
        fileType: 'pdf',
        chunkIndex: idx,
        data,
      });
    });

    // Write chunks in small batches to respect Firestore request limits
    for (let i = 0; i < allChunks.length; i += 10) {
      const slice = allChunks.slice(i, i + 10);
      const batch = writeBatch(db);
      slice.forEach((chunk) => {
        batch.set(doc(db, chunkCollectionPath, chunk.id), {
          id: chunk.id,
          docId,
          ownerId: user.uid,
          fileType: chunk.fileType,
          chunkIndex: chunk.chunkIndex,
          data: chunk.data,
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (error) {
    // Clean up parent doc if file chunks failed to persist
    try {
      await deleteDoc(doc(db, 'referenceDocuments', docId));
    } catch {
      // ignore rollback error
    }
    handleFirestoreError(error, OperationType.CREATE, chunkCollectionPath);
  }

  // Pre-warm memory cache
  if (input.wordFile && wordBase64) {
    fileBlobCache.set(
      `${docId}:word`,
      base64ToBlob(
        wordBase64,
        String(docPayload.wordMimeType)
      )
    );
  }
  if (input.pdfFile && pdfBase64) {
    fileBlobCache.set(
      `${docId}:pdf`,
      base64ToBlob(pdfBase64, 'application/pdf')
    );
  }

  return {
    id: docId,
    ownerId: user.uid,
    ownerName: input.ownerName?.trim(),
    kind: input.kind,
    examPeriods: periods,
    title,
    subtitle: subtitle || undefined,
    scopeSummary: scopeSummary || undefined,
    schoolYear,
    durationMinutes,
    examCode: examCode || undefined,
    hasWordFile: Boolean(input.wordFile),
    wordFileName: input.wordFile?.name,
    wordMimeType: docPayload.wordMimeType as string | undefined,
    wordSizeBytes: input.wordFile?.size,
    wordChunkCount: wordChunks.length || undefined,
    hasPdfFile: Boolean(input.pdfFile),
    pdfFileName: input.pdfFile?.name,
    pdfMimeType: docPayload.pdfMimeType as string | undefined,
    pdfSizeBytes: input.pdfFile?.size,
    pdfChunkCount: pdfChunks.length || undefined,
    previewHtml: previewHtml || undefined,
    plainText: plainText || undefined,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export async function fetchReferenceFileBlob(
  docId: string,
  fileType: 'word' | 'pdf',
  mimeType: string
): Promise<Blob> {
  const cacheKey = `${docId}:${fileType}`;
  const cached = fileBlobCache.get(cacheKey);
  if (cached) return cached;

  const chunkPath = `referenceDocuments/${docId}/fileChunks`;
  try {
    const q = query(
      collection(db, chunkPath),
      where('docId', '==', docId),
      where('fileType', '==', fileType),
      orderBy('chunkIndex', 'asc'),
      limit(60)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      throw new Error('Không tìm thấy dữ liệu tệp gốc trên hệ thống.');
    }

    const ordered = snap.docs
      .map((d) => d.data() as { chunkIndex?: number; data?: string })
      .sort((a, b) => (a.chunkIndex || 0) - (b.chunkIndex || 0));

    const combinedBase64 = ordered.map((c) => c.data || '').join('');
    const blob = base64ToBlob(combinedBase64, mimeType);
    fileBlobCache.set(cacheKey, blob);
    return blob;
  } catch (error) {
    // Fallback if composite index on (docId, fileType, chunkIndex) isn't built yet: filter on single-field docId query
    if (
      error instanceof Error &&
      error.message.toLowerCase().includes('index')
    ) {
      try {
        const simpleQ = query(
          collection(db, chunkPath),
          where('docId', '==', docId),
          limit(120)
        );
        const snap = await getDocs(simpleQ);
        const ordered = snap.docs
          .map((d) => d.data() as { fileType?: string; chunkIndex?: number; data?: string })
          .filter((c) => c.fileType === fileType)
          .sort((a, b) => (a.chunkIndex || 0) - (b.chunkIndex || 0));
        if (ordered.length === 0) {
          throw new Error('Không tìm thấy dữ liệu tệp gốc trên hệ thống.');
        }
        const blob = base64ToBlob(ordered.map((c) => c.data || '').join(''), mimeType);
        fileBlobCache.set(cacheKey, blob);
        return blob;
      } catch (fallbackErr) {
        handleFirestoreError(fallbackErr, OperationType.LIST, chunkPath);
      }
    }
    handleFirestoreError(error, OperationType.LIST, chunkPath);
  }
}

export async function deleteUploadedReferenceDoc(docId: string): Promise<void> {
  const chunkPath = `referenceDocuments/${docId}/fileChunks`;
  try {
    const snap = await getDocs(
      query(collection(db, chunkPath), where('docId', '==', docId), limit(120))
    );
    for (let i = 0; i < snap.docs.length; i += 20) {
      const slice = snap.docs.slice(i, i + 20);
      const batch = writeBatch(db);
      slice.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'referenceDocuments', docId));
    fileBlobCache.delete(`${docId}:word`);
    fileBlobCache.delete(`${docId}:pdf`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `referenceDocuments/${docId}`);
  }
}
