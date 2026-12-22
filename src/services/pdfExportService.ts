import katex from 'katex';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import {
  Difficulty,
  ExamConfig,
  ExamMatrixDossier,
  ExamSubmission,
  MixedExamVariant,
  Question,
  QuestionImage,
  QuestionScoreDetail,
  QuestionType,
  StudyGuideDocumentData,
} from '../types/math';
import { buildExamQuestions, getExamScopeLabel } from './examGenerator';
import {
  buildAnGiangMatrixReportData,
  computeMatrixSummary,
  DIFFICULTIES,
  DIFFICULTY_META,
  PART_META,
  QUESTION_TYPES,
} from './examMatrixService';
import {
  SYSTEM_BRAND_NAME,
  TeacherBranding,
  getDocumentHeaderLines,
} from '../utils/branding';

const PAGE_WIDTH_PX = 794; // A4 width at 96dpi
const PAGE_HEIGHT_PX = 1123; // A4 height at 96dpi
const PAD_TOP_PX = 36;
const PAD_SIDE_PX = 44;
const PAD_BOTTOM_PX = 50; // Leaves room for page footer
const CONTENT_WIDTH_PX = PAGE_WIDTH_PX - PAD_SIDE_PX * 2;
const MAX_CONTENT_HEIGHT_PX = PAGE_HEIGHT_PX - PAD_TOP_PX - PAD_BOTTOM_PX;

interface PdfBlock {
  html: string;
  pageBreakBefore?: boolean;
  keepWithNext?: boolean;
}

const escapeHtml = (str: string): string =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatScore = (val: number): string => {
  if (!Number.isFinite(val)) return '0';
  return Number(val.toFixed(2)).toString();
};

const formatScoreComma = (val: number): string => {
  if (!Number.isFinite(val)) return '0,0';
  const rounded = Number(val.toFixed(2));
  if (Number.isInteger(rounded)) return `${rounded},0`;
  return rounded.toString().replace('.', ',');
};

const formatPctComma = (val: number): string => {
  if (!Number.isFinite(val)) return '0';
  const rounded = Number(val.toFixed(1));
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toString().replace('.', ',');
};

const getQuestionPointValue = (
  q: Question,
  config: ExamConfig,
  fallbackPoints: number
): number =>
  config.hasVariablePoints && typeof q.defaultPoints === 'number' && Number.isFinite(q.defaultPoints)
    ? q.defaultPoints
    : fallbackPoints;

const sumQuestionsPointValue = (
  list: Question[],
  config: ExamConfig,
  fallbackPoints: number
): number =>
  config.hasVariablePoints
    ? Number(list.reduce((s, q) => s + getQuestionPointValue(q, config, fallbackPoints), 0).toFixed(2))
    : Number((list.length * fallbackPoints).toFixed(2));

const isGroupedEssay4ab = (essayList: Question[], config: ExamConfig): boolean => {
  if (essayList.length !== 5 || !config.hasVariablePoints) return false;
  const p4 = essayList[3]?.defaultPoints;
  const p5 = essayList[4]?.defaultPoints;
  return (
    Math.abs((typeof p4 === 'number' ? p4 : 0) - 0.5) < 0.01 &&
    Math.abs((typeof p5 === 'number' ? p5 : 0) - 0.5) < 0.01
  );
};

const getEssayRowLabel = (idx: number, grouped: boolean): string =>
  grouped ? (idx === 3 ? '4a' : idx === 4 ? '4b' : String(idx + 1)) : String(idx + 1);

const toSafeFileSlug = (str: string): string =>
  str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'Toan9';

const shouldItalicizeEmphasisForPdf = (inner: string): boolean => {
  const trimmed = inner.trim();
  if (!trimmed) return false;
  if (/[:]$/.test(trimmed)) return false;
  if (/^(\d+\.|[a-zA-Z]\)|[A-D]$|\()/.test(trimmed)) return false;
  if (/^(Phần|Chương|Bài|Câu|Ví dụ|Lưu ý|Chú ý|Ghi nhớ|Bước|Mục|Chọn)\b/i.test(trimmed)) {
    return false;
  }
  return trimmed.length <= 36;
};

const formatPlainSegmentToHtml = (plain: string): string => {
  const parts = plain.split(/(\*\*\*[^*\n]+?\*\*\*|\*\*[^*\n]+?\*\*)/g);
  return parts
    .map((part) => {
      if (part.startsWith('***') && part.endsWith('***') && part.length > 6) {
        return `<strong style="font-weight:800;font-style:italic;">${escapeHtml(
          part.slice(3, -3)
        )}</strong>`;
      }
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        const inner = part.slice(2, -2);
        const style = shouldItalicizeEmphasisForPdf(inner)
          ? 'font-weight:800;font-style:italic;'
          : 'font-weight:700;';
        return `<strong style="${style}">${escapeHtml(inner)}</strong>`;
      }
      return escapeHtml(part);
    })
    .join('')
    .replace(/\n/g, '<br/>');
};

/**
 * Renders mixed Vietnamese text + LaTeX delimiters ($...$, $$...$$, \(...\), \[...\]) + [[IMG:id]] into safe HTML
 * using KaTeX while escaping all non-math text.
 */
const renderMathToHtml = (text?: string, images?: QuestionImage[]): string => {
  if (!text) return '';
  const regex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\$[^\$\n\r]+?\$|\\\([\s\S]*?\\\)|\[\[IMG:[^\]\s]+\]\])/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let html = '';

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const plain = text.substring(lastIndex, match.index);
      html += formatPlainSegmentToHtml(plain);
    }

    const raw = match[0];
    if (raw.startsWith('[[IMG:') && raw.endsWith(']]')) {
      const imgId = raw.slice(6, -2).trim();
      const img = images?.find((item) => item.id === imgId);
      if (img?.dataUrl) {
        const imgH = img.height || 18;
        const rawEm = imgH <= 23 ? Math.min(1.15, Math.max(0.88, imgH / 16)) : imgH / 16;
        const inlineEm = `${rawEm.toFixed(2)}em`;
        const verticalPad = imgH >= 43 ? 'margin:4px 2px;padding:2px 0;' : 'margin:0 2px;';
        const imgStyle =
          img.inline !== false
            ? `display:inline-block;vertical-align:middle;height:${inlineEm};width:auto;max-width:100%;${verticalPad}object-fit:contain;`
            : 'display:block;margin:6px auto;max-height:240px;max-width:100%;';
        html += `<img src="${escapeHtml(img.dataUrl)}" alt="${escapeHtml(img.alt || 'Hình ảnh')}" style="${imgStyle}" />`;
      } else {
        html += `<span style="font-size:10px;color:#64748b;">[Hình]</span>`;
      }
      lastIndex = regex.lastIndex;
      continue;
    }

    let expr = '';
    let displayMode = false;

    if ((raw.startsWith('$$') && raw.endsWith('$$')) || (raw.startsWith('\\[') && raw.endsWith('\\]'))) {
      expr = raw.slice(2, -2).trim();
      displayMode = true;
    } else if (raw.startsWith('\\(') && raw.endsWith('\\)')) {
      expr = raw.slice(2, -2).trim();
      displayMode = false;
    } else if (raw.startsWith('$') && raw.endsWith('$')) {
      expr = raw.slice(1, -1).trim();
      displayMode =
        expr.includes('\\begin{cases}') ||
        expr.includes('\\begin{matrix}') ||
        expr.includes('\\begin{aligned}');
    }

    try {
      const rendered = katex.renderToString(expr, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
      html += displayMode
        ? `<div style="text-align:center;margin:6px 0;overflow:hidden;">${rendered}</div>`
        : `<span style="display:inline;vertical-align:baseline;margin:0 1px;">${rendered}</span>`;
    } catch {
      html += `<span style="font-family:monospace;">${escapeHtml(expr)}</span>`;
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    html += formatPlainSegmentToHtml(text.substring(lastIndex));
  }

  return html;
};

const renderStandaloneQuestionImagesHtml = (q: Question): string => {
  const imgs = q.images;
  if (!imgs || imgs.length === 0) return '';
  const combined = [
    q.prompt || '',
    ...(q.options || []),
    ...(q.tfStatements || []).map((s) => `${s.statement || ''} ${s.explanation || ''}`),
    q.explanation || '',
    q.essaySolution || '',
  ].join('\n');
  const standalone = imgs.filter((img) => img?.dataUrl && !combined.includes(`[[IMG:${img.id}]]`));
  if (standalone.length === 0) return '';
  return `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:6px;">${standalone
    .map(
      (img) =>
        `<img src="${escapeHtml(img.dataUrl)}" alt="${escapeHtml(
          img.alt || 'Hình minh họa'
        )}" style="max-height:220px;max-width:100%;border:1px solid #e2e8f0;border-radius:6px;padding:4px;background:#ffffff;object-fit:contain;" />`
    )
    .join('')}</div>`;
};

/**
 * Renders a formula string that may either be raw LaTeX (without $...$) or already delimited with $...$.
 */
const renderRawFormulaToHtml = (formula?: string): string => {
  if (!formula) return '';
  const trimmed = formula.trim();
  if (!trimmed) return '';
  if (/(\$|\\\(|\\\[)/.test(trimmed)) {
    return renderMathToHtml(trimmed);
  }
  try {
    const rendered = katex.renderToString(trimmed, {
      displayMode: false,
      throwOnError: false,
      strict: false,
    });
    return `<span style="display:inline;vertical-align:baseline;margin:0 2px;">${rendered}</span>`;
  } catch {
    return `<span style="font-family:monospace;">${escapeHtml(trimmed)}</span>`;
  }
};

export interface PdfPreviewResult {
  blob: Blob;
  pageImages: string[];
  filename: string;
  pageCount: number;
}

/**
 * Paginates logical HTML blocks onto explicit A4 pages without cutting questions in half,
 * captures each A4 page at 2x scale using html2canvas-pro, and builds a multi-page PDF.
 */
async function renderBlocksToPdfCore(
  blocks: PdfBlock[],
  filename: string,
  footerLeftText: string,
  renderOpts: { fontStyle?: 'sans' | 'times13pt'; saveToFile?: boolean } = {}
): Promise<PdfPreviewResult | undefined> {
  if (typeof document === 'undefined') return undefined;
  const shouldSave = renderOpts.saveToFile !== false;

  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continue even if fonts API rejects
    }
  }

  const useTimes = renderOpts.fontStyle === 'times13pt';
  const resolvedFontFamily = useTimes
    ? "'Times New Roman', Times, 'Liberation Serif', Georgia, serif"
    : "'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif";
  const resolvedFontSize = useTimes ? '15.5px' : '12.5px'; // 13pt readable A4 print proportion

  const host = document.createElement('div');
  host.setAttribute('data-pdf-export-host', 'true');
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.width = `${PAGE_WIDTH_PX}px`;
  host.style.background = '#ffffff';
  host.style.color = '#0f172a';
  host.style.fontFamily = resolvedFontFamily;
  host.style.fontSize = resolvedFontSize;
  host.style.lineHeight = '1.55';
  host.style.zIndex = '-1';
  host.style.pointerEvents = 'none';
  document.body.appendChild(host);

  try {
    // Step 1: Measure every block's exact rendered height at CONTENT_WIDTH_PX
    const measureBox = document.createElement('div');
    measureBox.style.width = `${CONTENT_WIDTH_PX}px`;
    measureBox.style.boxSizing = 'border-box';
    host.appendChild(measureBox);

    const measuredHeights: number[] = [];
    for (const block of blocks) {
      const wrapper = document.createElement('div');
      wrapper.style.display = 'flow-root';
      wrapper.innerHTML = block.html;
      measureBox.appendChild(wrapper);
      const h = Math.ceil(wrapper.getBoundingClientRect().height);
      measuredHeights.push(h);
    }

    host.removeChild(measureBox);

    // Step 2: Pack blocks into A4 pages cleanly (honoring pageBreakBefore & keepWithNext)
    const pages: PdfBlock[][] = [];
    let currentPage: PdfBlock[] = [];
    let currentHeight = 0;

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      const h = measuredHeights[i];
      const nextH = block.keepWithNext && i + 1 < blocks.length ? measuredHeights[i + 1] : 0;

      const mustBreak =
        (block.pageBreakBefore && currentPage.length > 0) ||
        (currentPage.length > 0 && currentHeight + h > MAX_CONTENT_HEIGHT_PX) ||
        (block.keepWithNext &&
          currentPage.length > 0 &&
          currentHeight + h + nextH > MAX_CONTENT_HEIGHT_PX);

      if (mustBreak) {
        pages.push(currentPage);
        currentPage = [];
        currentHeight = 0;
      }

      currentPage.push(block);
      currentHeight += h;
    }

    if (currentPage.length > 0) {
      pages.push(currentPage);
    }

    // Step 3: Render each A4 page and add to jsPDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const totalPages = pages.length;
    let addedFirstPdfPage = false;
    const pageImages: string[] = [];

    for (let pIdx = 0; pIdx < totalPages; pIdx++) {
      const pageEl = document.createElement('div');
      pageEl.style.width = `${PAGE_WIDTH_PX}px`;
      pageEl.style.minHeight = `${PAGE_HEIGHT_PX}px`;
      pageEl.style.boxSizing = 'border-box';
      pageEl.style.position = 'relative';
      pageEl.style.background = '#ffffff';
      pageEl.style.color = '#0f172a';
      pageEl.style.padding = `${PAD_TOP_PX}px ${PAD_SIDE_PX}px ${PAD_BOTTOM_PX}px ${PAD_SIDE_PX}px`;
      pageEl.style.fontFamily = resolvedFontFamily;
      pageEl.style.fontSize = resolvedFontSize;
      pageEl.style.lineHeight = '1.55';

      const contentHtml = pages[pIdx]
        .map((b) => `<div style="display:flow-root;">${b.html}</div>`)
        .join('');

      pageEl.innerHTML = `
        <div>${contentHtml}</div>
        <div style="position:absolute;bottom:16px;left:${PAD_SIDE_PX}px;right:${PAD_SIDE_PX}px;border-top:1px solid #cbd5e1;padding-top:6px;display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#64748b;">
          <span>${escapeHtml(footerLeftText)}</span>
          <span style="font-weight:700;color:#334155;">Trang ${pIdx + 1} / ${totalPages}</span>
        </div>
      `;

      host.appendChild(pageEl);

      // Give layout a single frame to settle KaTeX boxes
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

      const canvas = await html2canvas(pageEl, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        width: PAGE_WIDTH_PX,
        windowWidth: PAGE_WIDTH_PX,
      });

      host.removeChild(pageEl);

      const pageCanvasHeight = Math.round((PAGE_HEIGHT_PX / PAGE_WIDTH_PX) * canvas.width);

      if (canvas.height <= pageCanvasHeight + 24) {
        if (addedFirstPdfPage) pdf.addPage();
        addedFirstPdfPage = true;
        const imgData = canvas.toDataURL('image/jpeg', 0.94);
        if (!shouldSave) pageImages.push(imgData);
        const imgHeightMm = (canvas.height * 210) / canvas.width;
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, Math.min(297, imgHeightMm), undefined, 'FAST');
      } else {
        // Fallback slice if an individual block was taller than 1 full A4 page
        let offsetY = 0;
        while (offsetY < canvas.height) {
          const sliceHeight = Math.min(pageCanvasHeight, canvas.height - offsetY);
          const sliceCanvas = document.createElement('canvas');
          sliceCanvas.width = canvas.width;
          sliceCanvas.height = sliceHeight;
          const ctx = sliceCanvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
            ctx.drawImage(
              canvas,
              0,
              offsetY,
              canvas.width,
              sliceHeight,
              0,
              0,
              canvas.width,
              sliceHeight
            );
          }
          if (addedFirstPdfPage) pdf.addPage();
          addedFirstPdfPage = true;
          const sliceData = sliceCanvas.toDataURL('image/jpeg', 0.94);
          if (!shouldSave) pageImages.push(sliceData);
          const sliceHeightMm = (sliceHeight * 210) / canvas.width;
          pdf.addImage(sliceData, 'JPEG', 0, 0, 210, sliceHeightMm, undefined, 'FAST');
          offsetY += sliceHeight;
        }
      }
    }

    if (shouldSave) {
      pdf.save(filename);
      return undefined;
    }

    const blob = pdf.output('blob');
    return {
      blob,
      pageImages,
      filename,
      pageCount: pageImages.length,
    };
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}

async function renderBlocksToPdf(
  blocks: PdfBlock[],
  filename: string,
  footerLeftText: string,
  renderOpts: { fontStyle?: 'sans' | 'times13pt' } = {}
): Promise<void> {
  await renderBlocksToPdfCore(blocks, filename, footerLeftText, {
    ...renderOpts,
    saveToFile: true,
  });
}

/**
 * Helper to resolve per-question earned/max scores (compatible with legacy submissions).
 */
function resolveQuestionScore(
  submission: ExamSubmission,
  q: Question,
  partFallbackMax: number,
  partCount: number
): QuestionScoreDetail {
  if (submission.questionScores && submission.questionScores[q.id]) {
    return submission.questionScores[q.id];
  }

  const ans = submission.answers[q.id];
  const max =
    partCount > 0 && partFallbackMax > 0
      ? Number((partFallbackMax / partCount).toFixed(2))
      : q.defaultPoints || 0;

  if (q.type === 'mcq') {
    return { earned: ans?.selectedOption === q.correctOptionIndex ? max : 0, max };
  }
  if (q.type === 'true_false') {
    let correctCount = 0;
    if (q.tfStatements && ans?.tfSelections) {
      q.tfStatements.forEach((s) => {
        if (ans.tfSelections?.[s.id] === s.isCorrect) correctCount++;
      });
    }
    const ratio =
      correctCount === 4
        ? 1.0
        : correctCount === 3
        ? 0.5
        : correctCount === 2
        ? 0.25
        : correctCount === 1
        ? 0.1
        : 0;
    return { earned: Number((ratio * max).toFixed(2)), max };
  }
  if (q.type === 'short_answer') {
    const norm = (v: string) => v.trim().toLowerCase().replace(/\s+/g, '').replace(',', '.');
    const isRight =
      Boolean(norm(ans?.shortAnswerText || '')) &&
      norm(ans?.shortAnswerText || '') === norm(q.shortAnswerKey || '');
    return { earned: isRight ? max : 0, max };
  }
  const attempted = (ans?.essayAnswerText || '').trim().length > 20;
  return { earned: attempted ? Number((max * 0.8).toFixed(2)) : 0, max };
}

/**
 * 1. Export Student Exam Result as an official A4 PDF report:
 * Includes personal info, total & per-part component scores, anti-cheat status, and detailed per-question review.
 */
export async function exportExamResultToPdf(
  submission: ExamSubmission,
  fallbackBranding?: TeacherBranding,
  options?: { summaryOnly?: boolean }
): Promise<void> {
  const headerLines = getDocumentHeaderLines(submission.teacherBranding || fallbackBranding);
  const counts =
    submission.questionsSnapshot.length > 0
      ? { mcq: 0, true_false: 0, short_answer: 0, essay: 0 }
      : {
          mcq: submission.partCounts?.mcq || 0,
          true_false: submission.partCounts?.true_false || 0,
          short_answer: submission.partCounts?.short_answer || 0,
          essay: submission.partCounts?.essay || 0,
        };
  const defaultSums = { mcq: 0, true_false: 0, short_answer: 0, essay: 0 };
  submission.questionsSnapshot.forEach((q) => {
    counts[q.type] += 1;
    defaultSums[q.type] += q.defaultPoints || 0;
  });

  const partMax = {
    mcq: submission.mcqMaxScore ?? Number(defaultSums.mcq.toFixed(2)),
    true_false: submission.tfMaxScore ?? Number(defaultSums.true_false.toFixed(2)),
    short_answer: submission.shortMaxScore ?? Number(defaultSums.short_answer.toFixed(2)),
    essay: submission.essayMaxScore ?? Number(defaultSums.essay.toFixed(2)),
  };

  const totalQuestionsCount =
    submission.questionsSnapshot.length > 0
      ? submission.questionsSnapshot.length
      : counts.mcq + counts.true_false + counts.short_answer + counts.essay;

  let correctCount = typeof submission.correctCount === 'number' ? submission.correctCount : 0;
  if (typeof submission.correctCount !== 'number' && submission.questionsSnapshot.length > 0) {
    submission.questionsSnapshot.forEach((q) => {
      const qs = resolveQuestionScore(submission, q, partMax[q.type], counts[q.type]);
      if (qs.max > 0 && qs.earned >= qs.max) correctCount += 1;
    });
  }
  const wrongCount =
    typeof submission.wrongCount === 'number'
      ? submission.wrongCount
      : Math.max(0, totalQuestionsCount - correctCount);

  const maxScore = submission.maxScore || 10;
  const normalized = maxScore > 0 ? (submission.totalScore / maxScore) * 10 : submission.totalScore;
  const rankLabel =
    normalized >= 9.0
      ? 'Xuất Sắc'
      : normalized >= 8.0
      ? 'Giỏi'
      : normalized >= 6.5
      ? 'Khá'
      : normalized >= 5.0
      ? 'Trung Bình'
      : 'Cần Cố Gắng Thêm';

  const mins = Math.floor(submission.durationSeconds / 60);
  const secs = submission.durationSeconds % 60;
  const submittedDate = (() => {
    try {
      return new Date(submission.submittedAt).toLocaleString('vi-VN');
    } catch {
      return submission.submittedAt;
    }
  })();

  const statusHtml =
    submission.status === 'locked'
      ? `<span style="color:#be123c;font-weight:700;">Bị khóa bài do vi phạm quy chế (${submission.violationCount} lần)</span>`
      : submission.violationCount === 0
      ? `<span style="color:#047857;font-weight:700;">Hoàn thành trung thực (0 vi phạm)</span>`
      : `<span style="color:#b45309;font-weight:700;">Hoàn thành (Ghi nhận ${submission.violationCount} lần rời màn hình)</span>`;

  const allowDetailedReview =
    options?.summaryOnly === false ||
    (options?.summaryOnly === undefined && Boolean(submission.allowAnswerReview));
  const isSummaryOnly = Boolean(
    options?.summaryOnly === true ||
      (!allowDetailedReview && (submission.isOnlineExam || submission.onlineRoomCode)) ||
      submission.questionsSnapshot.length === 0
  );
  const hideStudentBreakdown = Boolean(options?.summaryOnly === true);

  const blocks: PdfBlock[] = [];

  // Block 1: Header + Student Personal Information + Score Summary
  blocks.push({
    html: `
      <div style="border-bottom:2px solid #1e3a8a;padding-bottom:10px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
          <div style="text-align:center;flex:1;">
            <div style="font-size:10.5px;font-weight:600;color:#475569;">${escapeHtml(headerLines.topAgencyLine)}</div>
            <div style="font-size:11.5px;font-weight:800;color:#0f172a;">${escapeHtml(headerLines.schoolLine)}</div>
            <div style="font-size:10px;color:#475569;">${escapeHtml(headerLines.teacherLine)}</div>
          </div>
          <div style="text-align:center;flex:1.25;">
            <div style="font-size:13.5px;font-weight:900;color:#1e3a8a;letter-spacing:0.3px;">PHIẾU KẾT QUẢ BÀI KIỂM TRA</div>
            <div style="font-size:11px;font-weight:700;color:#0f172a;margin-top:2px;">Môn: Toán 9</div>
            <div style="display:inline-block;margin-top:4px;padding:2px 10px;border:1.5px solid #1e3a8a;border-radius:6px;font-size:11px;font-weight:800;color:#1e3a8a;">
              MÃ ĐỀ: ${escapeHtml(submission.examCode)}
            </div>
          </div>
        </div>
        <div style="margin-top:8px;text-align:center;">
          <div style="font-size:13px;font-weight:800;color:#0f172a;">${escapeHtml(submission.examTitle)}</div>
          <div style="font-size:11px;color:#475569;margin-top:2px;">Phạm vi: ${escapeHtml(submission.chapterFilterName)}</div>
        </div>
      </div>

      <div style="display:flex;gap:12px;margin-bottom:12px;align-items:stretch;">
        <div style="flex:1.55;border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;background:#f8fafc;font-size:11.5px;">
          <div style="font-size:10.5px;font-weight:800;color:#1e3a8a;text-transform:uppercase;margin-bottom:6px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;">
            Thông tin học sinh
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;row-gap:4px;column-gap:10px;">
            <div>Họ và tên: <strong style="color:#0f172a;">${escapeHtml(submission.studentName)}</strong></div>
            <div>Lớp: <strong style="color:#0f172a;">${escapeHtml(submission.studentClass)}</strong></div>
            <div>Số báo danh: <strong style="color:#0f172a;">${escapeHtml(submission.studentId || '—')}</strong></div>
            <div>Thời gian làm: <strong>${mins} phút ${secs} giây</strong></div>
            <div style="grid-column:span 2;">Thời điểm nộp bài: <strong>${escapeHtml(submittedDate)}</strong></div>
            <div style="grid-column:span 2;">Trạng thái: ${statusHtml}</div>
          </div>
        </div>

        <div style="flex:0.85;border:2px solid #1d4ed8;border-radius:10px;padding:10px 12px;background:#eff6ff;text-align:center;display:flex;flex-direction:column;justify-content:center;">
          <div style="font-size:10px;font-weight:800;color:#1e40af;text-transform:uppercase;">TỔNG ĐIỂM ĐẠT ĐƯỢC</div>
          <div style="font-size:28px;font-weight:900;color:#0f172a;line-height:1.15;margin:4px 0;">
            ${formatScore(submission.totalScore)}<span style="font-size:15px;color:#64748b;font-weight:600;">/${formatScore(maxScore)}</span>
          </div>
          <div style="display:inline-block;margin:0 auto;padding:2px 10px;border-radius:999px;background:#ffffff;border:1px solid #93c5fd;font-size:10.5px;font-weight:800;color:#1d4ed8;">
            Xếp loại: ${escapeHtml(rankLabel)}
          </div>
          ${
            hideStudentBreakdown
              ? ''
              : `<div style="margin-top:6px;font-size:10.5px;color:#0f172a;font-weight:700;">
                  Đúng: <span style="color:#047857;">${correctCount}</span> • Sai: <span style="color:#be123c;">${wrongCount}</span> / ${totalQuestionsCount} câu
                </div>`
          }
        </div>
      </div>

      ${
        hideStudentBreakdown
          ? ''
          : `<table style="width:100%;border-collapse:collapse;margin-bottom:14px;font-size:11px;">
              <thead>
                <tr style="background:#f1f5f9;color:#334155;">
                  <th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">Phần I (MCQ)</th>
                  <th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">Phần II (Đúng/Sai)</th>
                  <th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">Phần III (Trả lời ngắn)</th>
                  <th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">Phần IV (Tự luận)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">
                    <strong style="font-size:12.5px;color:#1d4ed8;">${formatScore(submission.mcqScore)}/${formatScore(partMax.mcq)} đ</strong>
                    <div style="font-size:10px;color:#64748b;">(${counts.mcq} câu)</div>
                  </td>
                  <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">
                    <strong style="font-size:12.5px;color:#1d4ed8;">${formatScore(submission.tfScore)}/${formatScore(partMax.true_false)} đ</strong>
                    <div style="font-size:10px;color:#64748b;">(${counts.true_false} câu)</div>
                  </td>
                  <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">
                    <strong style="font-size:12.5px;color:#1d4ed8;">${formatScore(submission.shortScore)}/${formatScore(partMax.short_answer)} đ</strong>
                    <div style="font-size:10px;color:#64748b;">(${counts.short_answer} câu)</div>
                  </td>
                  <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">
                    <strong style="font-size:12.5px;color:#1d4ed8;">${formatScore(submission.essayScore)}/${formatScore(partMax.essay)} đ</strong>
                    <div style="font-size:10px;color:#64748b;">(${counts.essay} câu)</div>
                  </td>
                </tr>
              </tbody>
            </table>`
      }
    `,
  });

  if (submission.violationLogs && submission.violationLogs.length > 0) {
    const logsHtml = submission.violationLogs
      .map(
        (log) =>
          `<div style="font-size:10.5px;color:#7f1d1d;">• <strong>${escapeHtml(log.timestamp)}:</strong> ${escapeHtml(log.reason)}</div>`
      )
      .join('');
    blocks.push({
      html: `
        <div style="border:1px solid #fda4af;background:#fff1f2;border-radius:8px;padding:8px 10px;margin-bottom:12px;">
          <div style="font-size:11px;font-weight:800;color:#be123c;margin-bottom:3px;">Biên bản ghi nhận vi phạm quy chế thi:</div>
          ${logsHtml}
        </div>
      `,
    });
  }

  if (isSummaryOnly) {
    if (options?.summaryOnly || submission.isOnlineExam || submission.onlineRoomCode) {
      blocks.push({
        html: `
          <div style="border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;padding:10px 14px;font-size:11.5px;color:#1e3a8a;line-height:1.5;">
            <strong>Chế độ bảo mật kết quả bài làm:</strong> Phiếu kết quả chỉ thông báo điểm số đạt được trên tổng số điểm (${formatScore(submission.totalScore)}/${formatScore(maxScore)}). Kết quả đúng/sai và lời giải chi tiết từng câu được ẩn để đảm bảo tính công bằng.
          </div>
        `,
      });
    }
  } else {
    // Section Heading for Question Review
    blocks.push({
      keepWithNext: true,
      html: `
        <div style="font-size:12px;font-weight:800;color:#1e3a8a;text-transform:uppercase;border-left:4px solid #1d4ed8;padding-left:8px;margin:4px 0 10px 0;">
          CHI TIẾT BÀI LÀM VÀ ĐÁP ÁN TỪNG CÂU (${submission.questionsSnapshot.length} CÂU)
        </div>
      `,
    });

    // Individual Question Blocks
    submission.questionsSnapshot.forEach((q, idx) => {
      const ans = submission.answers[q.id];
      const qScore = resolveQuestionScore(submission, q, partMax[q.type], counts[q.type]);
      const isFull = qScore.max > 0 && qScore.earned >= qScore.max;
      const isPartial = qScore.earned > 0 && qScore.earned < qScore.max;

      const badgeBg = isFull ? '#ecfdf5' : isPartial ? '#fffbeb' : '#fff1f2';
      const badgeBorder = isFull ? '#6ee7b7' : isPartial ? '#fcd34d' : '#fda4af';
      const badgeText = isFull ? '#047857' : isPartial ? '#b45309' : '#be123c';

      const typeName =
        q.type === 'mcq'
          ? 'Trắc nghiệm 4 lựa chọn'
          : q.type === 'true_false'
          ? 'Trắc nghiệm Đúng / Sai'
          : q.type === 'short_answer'
          ? 'Trả lời ngắn / Điền số'
          : 'Tự luận';

      let extraBadgePrefix = '';
      if (q.type === 'true_false' && q.tfStatements) {
        const rightCount = q.tfStatements.filter(
          (s) => ans?.tfSelections?.[s.id] === s.isCorrect
        ).length;
        extraBadgePrefix = `Đúng ${rightCount}/${q.tfStatements.length} ý • `;
      }

      let detailBodyHtml = '';

      if (q.type === 'mcq' && q.options) {
        detailBodyHtml = `<div style="margin-top:6px;display:flex;flex-direction:column;gap:4px;">${q.options
          .map((opt, optIdx) => {
            const isSelected = ans?.selectedOption === optIdx;
            const isCorrect = q.correctOptionIndex === optIdx;
            const bg = isCorrect ? '#ecfdf5' : isSelected ? '#fff1f2' : '#f8fafc';
            const border = isCorrect ? '#34d399' : isSelected ? '#fda4af' : '#e2e8f0';
            const tagHtml = [
              isSelected
                ? `<span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:4px;background:${isCorrect ? '#d1fae5' : '#ffe4e6'};color:${isCorrect ? '#065f46' : '#9f1239'};margin-left:6px;">HS chọn</span>`
                : '',
              isCorrect
                ? `<span style="font-size:10px;font-weight:800;color:#047857;margin-left:6px;">✓ Đáp án đúng</span>`
                : '',
            ].join('');

            return `
              <div style="padding:5px 8px;border:1px solid ${border};border-radius:6px;background:${bg};display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px;">
                <div>${renderMathToHtml(opt, q.images)}</div>
                <div style="white-space:nowrap;">${tagHtml}</div>
              </div>
            `;
          })
          .join('')}</div>`;
      } else if (q.type === 'true_false' && q.tfStatements) {
        const rowsHtml = q.tfStatements
          .map((stmt, sIdx) => {
            const letter = String.fromCharCode(97 + sIdx);
            const studentVal = ans?.tfSelections?.[stmt.id];
            const ok = studentVal === stmt.isCorrect;
            const studentLabel =
              studentVal === true ? 'Đúng' : studentVal === false ? 'Sai' : 'Chưa chọn';
            return `
              <tr style="background:${ok ? '#f0fdf4' : '#fff1f2'};">
                <td style="border:1px solid #cbd5e1;padding:5px 7px;"><strong>${letter})</strong> ${renderMathToHtml(stmt.statement, q.images)}</td>
                <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;font-weight:700;color:${ok ? '#047857' : '#be123c'};white-space:nowrap;">${studentLabel}</td>
                <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;font-weight:700;color:#0f172a;white-space:nowrap;">${stmt.isCorrect ? 'Đúng' : 'Sai'}</td>
                <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;font-weight:800;color:${ok ? '#047857' : '#be123c'};">${ok ? '✓' : '✗'}</td>
              </tr>
            `;
          })
          .join('');

        detailBodyHtml = `
          <table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:11px;">
            <thead>
              <tr style="background:#f1f5f9;color:#334155;">
                <th style="border:1px solid #cbd5e1;padding:5px 7px;text-align:left;">Mệnh đề</th>
                <th style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;width:72px;">HS chọn</th>
                <th style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;width:62px;">Đáp án</th>
                <th style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;width:36px;">KQ</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        `;
      } else if (q.type === 'short_answer') {
        detailBodyHtml = `
          <div style="margin-top:6px;padding:7px 10px;border-radius:6px;border:1px solid ${isFull ? '#6ee7b7' : '#fda4af'};background:${isFull ? '#ecfdf5' : '#fff1f2'};font-size:11.5px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div>
              <div>Học sinh trả lời: <strong style="font-family:monospace;">${escapeHtml(ans?.shortAnswerText || '(để trống)')}</strong></div>
              <div>Đáp án chính xác: <strong style="font-family:monospace;color:#047857;">${escapeHtml(q.shortAnswerKey || '')}</strong></div>
            </div>
            <span style="font-weight:800;color:${isFull ? '#047857' : '#be123c'};white-space:nowrap;">
              ${isFull ? '✓ Chính xác' : '✗ Chưa đúng'}
            </span>
          </div>
        `;
      } else if (q.type === 'essay') {
        const rubricHtml =
          q.essayRubric && q.essayRubric.length > 0
            ? `
              <div style="margin-top:6px;padding:7px 10px;border:1px solid #a7f3d0;background:#ecfdf5;border-radius:6px;font-size:11px;">
                <div style="font-weight:800;color:#065f46;margin-bottom:3px;">Barem chấm điểm từng bước:</div>
                ${q.essayRubric
                  .map(
                    (r) => `
                      <div style="display:flex;justify-content:space-between;gap:10px;padding:2px 0;">
                        <div>• ${renderMathToHtml(r.step)}</div>
                        <strong style="color:#047857;white-space:nowrap;">+${formatScore(r.points)}đ</strong>
                      </div>
                    `
                  )
                  .join('')}
              </div>
            `
            : '';

        detailBodyHtml = `
          <div style="margin-top:6px;padding:7px 10px;border:1px solid #cbd5e1;background:#f8fafc;border-radius:6px;font-size:11px;">
            <div style="font-weight:700;color:#334155;margin-bottom:2px;">Bài làm của học sinh:</div>
            <div style="white-space:pre-wrap;color:#0f172a;">${escapeHtml(ans?.essayAnswerText || '(Học sinh không nhập nội dung tự luận)')}</div>
          </div>
          ${
            q.essaySolution
              ? `<div style="margin-top:6px;padding:7px 10px;border:1px solid #bfdbfe;background:#eff6ff;border-radius:6px;font-size:11px;">
                  <div style="font-weight:800;color:#1e3a8a;margin-bottom:2px;">Đáp án mẫu &amp; lời giải chi tiết:</div>
                  <div>${renderMathToHtml(q.essaySolution, q.images)}</div>
                </div>`
              : ''
          }
          ${rubricHtml}
        `;
      }

      const explanationHtml = q.explanation
        ? `
          <div style="margin-top:6px;padding:7px 10px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:6px;font-size:11px;color:#334155;">
            <strong style="color:#1e3a8a;">Lời giải &amp; hướng dẫn:</strong> ${renderMathToHtml(q.explanation, q.images)}
          </div>
        `
        : '';

      blocks.push({
        html: `
          <div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;margin-bottom:10px;background:#ffffff;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #e2e8f0;padding-bottom:5px;margin-bottom:6px;">
              <div style="font-size:11.5px;font-weight:800;color:#0f172a;">
                <span style="display:inline-block;background:#1d4ed8;color:#ffffff;padding:1px 7px;border-radius:5px;margin-right:6px;">Câu ${idx + 1}</span>
                <span>${typeName}</span>
              </div>
              <div style="padding:2px 8px;border-radius:6px;border:1px solid ${badgeBorder};background:${badgeBg};color:${badgeText};font-size:11px;font-weight:800;white-space:nowrap;">
                ${extraBadgePrefix}${formatScore(qScore.earned)}/${formatScore(qScore.max)} điểm
              </div>
            </div>
            <div style="font-size:12px;color:#0f172a;font-weight:500;">${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}</div>
            ${detailBodyHtml}
            ${explanationHtml}
          </div>
        `,
      });
    });
  }

  const filename = `KetQua_${toSafeFileSlug(submission.studentName)}_MaDe_${toSafeFileSlug(submission.examCode)}.pdf`;
  const footerText = `Kết quả Toán 9 • HS: ${submission.studentName} (${submission.studentClass}) • Mã đề ${submission.examCode} • ${headerLines.footerAuthor}`;

  await renderBlocksToPdf(blocks, filename, footerText);
}

/**
 * 2. Export Exam Paper as a print-ready A4 PDF for teachers to administer on paper in class.
 * Optionally appends a clean Teacher Answer Key & Detailed Solutions section starting on a new page.
 */
function buildExamPaperPdfBlocks(
  config: ExamConfig,
  includeAnswerKey: boolean,
  startOnNewPage = false
): PdfBlock[] {
  const questions = buildExamQuestions(config);

  const mcqList = questions.filter((q) => q.type === 'mcq');
  const tfList = questions.filter((q) => q.type === 'true_false');
  const shortList = questions.filter((q) => q.type === 'short_answer');
  const essayList = questions.filter((q) => q.type === 'essay');

  const mcqTotal = sumQuestionsPointValue(mcqList, config, config.mcqPoints);
  const tfTotal = sumQuestionsPointValue(tfList, config, config.tfPoints);
  const shortTotal = sumQuestionsPointValue(shortList, config, config.shortPoints);
  const essayTotal = sumQuestionsPointValue(essayList, config, config.essayPoints);
  const grandTotal = Number((mcqTotal + tfTotal + shortTotal + essayTotal).toFixed(2));

  const scopeLabel = getExamScopeLabel(config);
  const examHeaderLines = getDocumentHeaderLines(config.teacherBranding);
  const blocks: PdfBlock[] = [];

  // Block 1: Classic Official Vietnamese Exam Sheet Header + Student Fill-in Line
  const customAgencyOnly = config.headerAgencyLine?.trim();
  const leftHeaderHtml = customAgencyOnly
    ? `
      <div style="text-align:center;flex:1;">
        <div style="font-size:12px;font-weight:800;color:#0f172a;text-transform:uppercase;">${escapeHtml(customAgencyOnly)}</div>
        <div style="font-weight:700;margin-top:2px;">*</div>
      </div>
    `
    : `
      <div style="text-align:center;flex:1;">
        <div style="font-size:10.5px;font-weight:600;color:#334155;">${escapeHtml(examHeaderLines.topAgencyLine)}</div>
        <div style="font-size:11.5px;font-weight:800;color:#0f172a;">${escapeHtml(examHeaderLines.schoolLine)}</div>
        <div style="width:90px;height:1px;background:#0f172a;margin:3px auto;"></div>
        <div style="font-size:10px;font-style:italic;color:#475569;">${escapeHtml(examHeaderLines.teacherLine)}</div>
      </div>
    `;

  blocks.push({
    pageBreakBefore: startOnNewPage,
    html: `
      <div style="border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;">
          ${leftHeaderHtml}
          <div style="text-align:center;flex:1.35;">
            <div style="font-size:13px;font-weight:900;color:#0f172a;text-transform:uppercase;">${escapeHtml(config.title)}</div>
            <div style="font-size:11.5px;font-weight:700;color:#0f172a;margin-top:2px;">Môn: TOÁN 9</div>
            <div style="font-size:11px;font-style:italic;color:#334155;margin-top:2px;">
              Thời gian làm bài: <strong>${config.durationMinutes} phút</strong> (không kể thời gian phát đề)
            </div>
            <div style="margin-top:5px;">
              <span style="display:inline-block;padding:2px 12px;border:1.5px solid #0f172a;border-radius:4px;font-size:11.5px;font-weight:900;letter-spacing:0.6px;">
                MÃ ĐỀ: ${escapeHtml(config.examCode)}
              </span>
            </div>
          </div>
        </div>

        <div style="margin-top:10px;padding:7px 10px;border:1px solid #94a3b8;border-radius:6px;background:#f8fafc;font-size:11.5px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;">
          <span><strong>Họ và tên thí sinh:</strong> ......................................................................</span>
          <span><strong>Lớp:</strong> ...................</span>
          <span><strong>SBD:</strong> ...................</span>
        </div>

        <div style="margin-top:6px;font-size:10.5px;color:#475569;display:flex;justify-content:space-between;gap:8px;">
          <span><strong>Phạm vi:</strong> ${escapeHtml(scopeLabel)}</span>
          <span><strong>Tổng số câu:</strong> ${questions.length} câu • <strong>Thang điểm:</strong> ${formatScore(grandTotal)} điểm</span>
        </div>
      </div>
    `,
  });

  // PART I: MCQ
  if (mcqList.length > 0) {
    blocks.push({
      keepWithNext: true,
      html: `
        <div style="margin:6px 0 8px 0;">
          <div style="font-size:12px;font-weight:900;color:#0f172a;">
            PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn (${formatScore(mcqTotal)} điểm)
          </div>
          <div style="font-size:11px;font-style:italic;color:#475569;">
            Thí sinh trả lời từ câu 1 đến câu ${mcqList.length}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.
          </div>
        </div>
      `,
    });

    mcqList.forEach((q, idx) => {
      const opts = q.options || [];
      const isCompact = opts.every((o) => o.length <= 36 && !o.includes('\\begin{'));
      const optionsGrid = isCompact
        ? `<div style="display:grid;grid-template-columns:1fr 1fr;column-gap:16px;row-gap:4px;margin-top:5px;padding-left:14px;">
            ${opts.map((o) => `<div style="font-size:12px;">${renderMathToHtml(o, q.images)}</div>`).join('')}
          </div>`
        : `<div style="display:flex;flex-direction:column;gap:4px;margin-top:5px;padding-left:14px;">
            ${opts.map((o) => `<div style="font-size:12px;">${renderMathToHtml(o, q.images)}</div>`).join('')}
          </div>`;

      blocks.push({
        html: `
          <div style="margin-bottom:10px;padding-bottom:6px;border-bottom:1px dashed #e2e8f0;">
            <div style="font-size:12px;color:#0f172a;">
              <strong>Câu ${idx + 1}.</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}
            </div>
            ${optionsGrid}
          </div>
        `,
      });
    });
  }

  // PART II: True / False
  if (tfList.length > 0) {
    blocks.push({
      keepWithNext: true,
      html: `
        <div style="margin:10px 0 8px 0;">
          <div style="font-size:12px;font-weight:900;color:#0f172a;">
            PHẦN II. Câu trắc nghiệm đúng sai (${formatScore(tfTotal)} điểm)
          </div>
          <div style="font-size:11px;font-style:italic;color:#475569;">
            Thí sinh trả lời từ câu 1 đến câu ${tfList.length}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.
          </div>
        </div>
      `,
    });

    tfList.forEach((q, idx) => {
      const statementsHtml = (q.tfStatements || [])
        .map((stmt, sIdx) => {
          const letter = String.fromCharCode(97 + sIdx);
          return `
            <tr>
              <td style="border:1px solid #cbd5e1;padding:5px 8px;font-size:11.5px;">
                <strong>${letter})</strong> ${renderMathToHtml(stmt.statement, q.images)}
              </td>
              <td style="border:1px solid #cbd5e1;padding:5px 8px;text-align:center;width:54px;font-size:11px;">☐ Đ</td>
              <td style="border:1px solid #cbd5e1;padding:5px 8px;text-align:center;width:54px;font-size:11px;">☐ S</td>
            </tr>
          `;
        })
        .join('');

      blocks.push({
        html: `
          <div style="margin-bottom:12px;">
            <div style="font-size:12px;color:#0f172a;margin-bottom:5px;">
              <strong>Câu ${idx + 1}.</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}
            </div>
            <table style="width:100%;border-collapse:collapse;">
              <thead>
                <tr style="background:#f8fafc;font-size:10.5px;color:#334155;">
                  <th style="border:1px solid #cbd5e1;padding:4px 8px;text-align:left;">Mệnh đề</th>
                  <th style="border:1px solid #cbd5e1;padding:4px 8px;text-align:center;">Đúng</th>
                  <th style="border:1px solid #cbd5e1;padding:4px 8px;text-align:center;">Sai</th>
                </tr>
              </thead>
              <tbody>${statementsHtml}</tbody>
            </table>
          </div>
        `,
      });
    });
  }

  // PART III: Short Answer
  if (shortList.length > 0) {
    blocks.push({
      keepWithNext: true,
      html: `
        <div style="margin:10px 0 8px 0;">
          <div style="font-size:12px;font-weight:900;color:#0f172a;">
            PHẦN III. Câu trắc nghiệm trả lời ngắn (${formatScore(shortTotal)} điểm)
          </div>
          <div style="font-size:11px;font-style:italic;color:#475569;">
            Thí sinh trả lời từ câu 1 đến câu ${shortList.length}.
          </div>
        </div>
      `,
    });

    shortList.forEach((q, idx) => {
      blocks.push({
        html: `
          <div style="margin-bottom:10px;padding-bottom:6px;border-bottom:1px dashed #e2e8f0;">
            <div style="font-size:12px;color:#0f172a;">
              <strong>Câu ${idx + 1}.</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}
            </div>
            <div style="margin-top:6px;font-size:11.5px;color:#334155;">
              <strong>Đáp số:</strong> <span style="display:inline-block;min-width:160px;border-bottom:1px dotted #475569;">&nbsp;</span>
            </div>
          </div>
        `,
      });
    });
  }

  // PART IV: Essay (No hints/rubric on student paper!)
  if (essayList.length > 0) {
    const groupedEssay4ab = isGroupedEssay4ab(essayList, config);
    blocks.push({
      keepWithNext: true,
      html: `
        <div style="margin:10px 0 8px 0;">
          <div style="font-size:12px;font-weight:900;color:#0f172a;">
            PHẦN IV. Tự luận (${formatScore(essayTotal)} điểm)
          </div>
          <div style="font-size:11px;font-style:italic;color:#475569;">
            ${
              groupedEssay4ab
                ? 'Thí sinh trình bày lời giải chi tiết từ bài 1 đến bài 4.'
                : `Thí sinh trình bày lời giải chi tiết từ câu 1 đến câu ${essayList.length}.`
            }
          </div>
        </div>
      `,
    });

    essayList.forEach((q, idx) => {
      const qEssayPts = getQuestionPointValue(q, config, config.essayPoints);
      const nextPts =
        groupedEssay4ab && idx === 3
          ? getQuestionPointValue(essayList[4], config, config.essayPoints)
          : 0;
      const bai4Header =
        groupedEssay4ab && idx === 3
          ? `<div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:4px;">Bài 4 (${formatScore(Number((qEssayPts + nextPts).toFixed(2)))} điểm).</div>`
          : '';
      const prefixLabel = groupedEssay4ab
        ? idx === 3
          ? `a) (${formatScore(qEssayPts)} điểm).`
          : idx === 4
          ? `b) (${formatScore(qEssayPts)} điểm).`
          : `Bài ${idx + 1} (${formatScore(qEssayPts)} điểm).`
        : `Câu ${idx + 1} (${formatScore(qEssayPts)} điểm).`;
      blocks.push({
        html: `
          <div style="margin-bottom:${groupedEssay4ab && idx === 3 ? 6 : 12}px;">
            ${bai4Header}
            <div style="font-size:12px;color:#0f172a;${groupedEssay4ab && (idx === 3 || idx === 4) ? 'padding-left:10px;' : ''}">
              <strong>${prefixLabel}</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}
            </div>
          </div>
        `,
      });
    });
  }

  // Exam End Notice
  blocks.push({
    html: `
      <div style="text-align:center;margin-top:16px;padding-top:10px;border-top:1px solid #cbd5e1;">
        <div style="font-size:11.5px;font-weight:800;letter-spacing:1px;color:#0f172a;">-------------- HẾT --------------</div>
        <div style="font-size:10.5px;font-style:italic;color:#475569;margin-top:3px;">
          Thí sinh không được sử dụng tài liệu. Giám thị coi thi không giải thích gì thêm.
        </div>
      </div>
    `,
  });

  // OPTIONAL TEACHER ANSWER KEY & SOLUTIONS APPENDIX (Starts on a fresh A4 page)
  if (includeAnswerKey) {
    const isAnGiangKey = Boolean(config.isAnGiangFormat || config.headerAgencyLine?.trim());

    if (isAnGiangKey) {
      const agencyLine = (
        config.headerAgencyLine?.trim() || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO AN GIANG'
      ).toUpperCase();
      const schoolYear = config.schoolYear?.trim() || '2026-2027';
      const agBorder = 'border:1px solid #334155;';

      blocks.push({
        pageBreakBefore: true,
        keepWithNext: true,
        html: `
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:10px;">
            <div style="text-align:center;flex:0.95;font-size:12.5px;line-height:1.35;">
              <div style="font-weight:800;color:#0f172a;">${escapeHtml(agencyLine)}</div>
              <div style="font-weight:700;">*</div>
            </div>
            <div style="text-align:center;flex:1.15;font-size:12.5px;line-height:1.35;">
              <div style="font-weight:900;color:#0f172a;text-transform:uppercase;">${escapeHtml(config.title)}</div>
              <div style="font-weight:800;color:#0f172a;">Môn Toán. Năm học: ${escapeHtml(schoolYear)}</div>
              <div style="font-weight:800;color:#0f172a;">Thời gian: ${config.durationMinutes} phút</div>
            </div>
          </div>
          <div style="text-align:center;font-size:14px;font-weight:900;color:#0f172a;margin:8px 0 12px 0;">
            ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM
          </div>
        `,
      });

      // PHẦN I: Horizontal answer key table (max 12 questions per row)
      if (mcqList.length > 0) {
        const chunkSize = 12;
        for (let start = 0; start < mcqList.length; start += chunkSize) {
          const slice = mcqList.slice(start, start + chunkSize);
          const colW = (89 / slice.length).toFixed(2);
          const headerCols = slice
            .map((_, idx) => `<th style="${agBorder}padding:4px 2px;text-align:center;font-weight:800;width:${colW}%;">${start + idx + 1}</th>`)
            .join('');
          const ansCols = slice
            .map((q) => {
              const letter = String.fromCharCode(65 + (q.correctOptionIndex ?? 0));
              return `<td style="${agBorder}padding:4px 2px;text-align:center;font-weight:400;">${letter}</td>`;
            })
            .join('');

          blocks.push({
            html: `
              <div style="margin-bottom:12px;">
                ${
                  start === 0
                    ? `<div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:6px;">
                        PHẦN I. (${formatScoreComma(mcqTotal)} điểm) Câu trắc nghiệm nhiều phương án lựa chọn.
                      </div>`
                    : ''
                }
                <table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px;color:#0f172a;">
                  <tbody>
                    <tr>
                      <th style="${agBorder}padding:4px 4px;text-align:center;font-weight:800;width:11%;">Câu</th>
                      ${headerCols}
                    </tr>
                    <tr>
                      <th style="${agBorder}padding:4px 4px;text-align:center;font-weight:800;width:11%;">Đáp án</th>
                      ${ansCols}
                    </tr>
                  </tbody>
                </table>
              </div>
            `,
          });
        }
      }

      // PHẦN II: Horizontal grouped Đúng/Sai table (4 sub-cells per question)
      if (tfList.length > 0) {
        const tfChunkSize = tfList.length <= 4 ? tfList.length : 3;
        for (let start = 0; start < tfList.length; start += tfChunkSize) {
          const slice = tfList.slice(start, start + tfChunkSize);
          const totalSubCols = slice.length * 4;
          const subW = (89 / totalSubCols).toFixed(2);
          const groupHeaders = slice
            .map((_, idx) => `<th colspan="4" style="${agBorder}padding:4px 2px;text-align:center;font-weight:800;">${start + idx + 1}</th>`)
            .join('');
          const subAnsCols = slice
            .flatMap((q) =>
              Array.from({ length: 4 }, (_, sIdx) => {
                const stmt = q.tfStatements?.[sIdx];
                const mark = stmt ? (stmt.isCorrect ? 'Đ' : 'S') : '—';
                return `<td style="${agBorder}padding:4px 2px;text-align:center;width:${subW}%;">${mark}</td>`;
              })
            )
            .join('');

          blocks.push({
            html: `
              <div style="margin-bottom:12px;">
                ${
                  start === 0
                    ? `<div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:6px;">
                        PHẦN II. (${formatScoreComma(tfTotal)} điểm) Câu trắc nghiệm đúng sai.
                      </div>`
                    : ''
                }
                <table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px;color:#0f172a;">
                  <tbody>
                    <tr>
                      <th style="${agBorder}padding:4px 4px;text-align:center;font-weight:800;width:11%;">Câu</th>
                      ${groupHeaders}
                    </tr>
                    <tr>
                      <th style="${agBorder}padding:4px 4px;text-align:center;font-weight:800;width:11%;">Đáp án</th>
                      ${subAnsCols}
                    </tr>
                  </tbody>
                </table>
              </div>
            `,
          });
        }
      }

      // PHẦN III: Horizontal short answer table
      if (shortList.length > 0) {
        const shortChunkSize = 6;
        for (let start = 0; start < shortList.length; start += shortChunkSize) {
          const slice = shortList.slice(start, start + shortChunkSize);
          const colW = (83 / slice.length).toFixed(2);
          const headerCols = slice
            .map((_, idx) => `<th style="${agBorder}padding:4px 4px;text-align:center;font-weight:800;width:${colW}%;">${start + idx + 1}</th>`)
            .join('');
          const ansCols = slice
            .map((q) => `<td style="${agBorder}padding:4px 4px;text-align:center;font-weight:400;">${escapeHtml(q.shortAnswerKey || '')}</td>`)
            .join('');

          blocks.push({
            html: `
              <div style="margin-bottom:12px;">
                ${
                  start === 0
                    ? `<div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:6px;">
                        PHẦN III. (${formatScoreComma(shortTotal)} điểm) Câu trắc nghiệm trả lời ngắn.
                      </div>`
                    : ''
                }
                <table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px;color:#0f172a;">
                  <tbody>
                    <tr>
                      <th style="${agBorder}padding:4px 6px;text-align:left;font-weight:800;width:17%;">Câu</th>
                      ${headerCols}
                    </tr>
                    <tr>
                      <th style="${agBorder}padding:4px 6px;text-align:left;font-weight:800;width:17%;">Đáp án</th>
                      ${ansCols}
                    </tr>
                  </tbody>
                </table>
              </div>
            `,
          });
        }
      }

      // PHẦN IV: Essay Rubric Table (Câu/Bài | Nội dung | Điểm)
      if (essayList.length > 0) {
        const groupedEssay4ab = isGroupedEssay4ab(essayList, config);
        blocks.push({
          keepWithNext: true,
          html: `
            <div style="font-size:12px;font-weight:800;color:#0f172a;margin:4px 0 6px 0;">
              PHẦN IV: (${formatScoreComma(essayTotal)} điểm) Tự luận
            </div>
            <table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px;color:#0f172a;">
              <colgroup>
                <col style="width:10%;" />
                <col style="width:76%;" />
                <col style="width:14%;" />
              </colgroup>
              <thead>
                <tr>
                  <th style="${agBorder}padding:5px 4px;text-align:center;font-weight:800;">${groupedEssay4ab ? 'Bài' : 'Câu'}</th>
                  <th style="${agBorder}padding:5px 8px;text-align:center;font-weight:800;">Nội dung</th>
                  <th style="${agBorder}padding:5px 4px;text-align:center;font-weight:800;">Điểm</th>
                </tr>
              </thead>
            </table>
          `,
        });

        essayList.forEach((q, idx) => {
          const essayLabel = getEssayRowLabel(idx, groupedEssay4ab);
          const steps =
            q.essayRubric && q.essayRubric.length > 0
              ? q.essayRubric
              : [
                  {
                    step: q.essaySolution || q.explanation || 'Trình bày lời giải chi tiết đúng yêu cầu.',
                    points: getQuestionPointValue(q, config, config.essayPoints),
                  },
                ];

          const rowsHtml = steps
            .map((r, rIdx) => {
              const firstCol =
                rIdx === 0
                  ? `<td rowspan="${steps.length}" style="${agBorder}padding:5px 4px;text-align:center;vertical-align:middle;font-weight:400;">${essayLabel}</td>`
                  : '';
              return `
                <tr>
                  ${firstCol}
                  <td style="${agBorder}padding:4px 8px;text-align:left;vertical-align:middle;line-height:1.35;">${renderMathToHtml(r.step)}</td>
                  <td style="${agBorder}padding:4px 4px;text-align:center;vertical-align:middle;">${formatScoreComma(r.points)}</td>
                </tr>
              `;
            })
            .join('');

          blocks.push({
            html: `
              <table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px;color:#0f172a;margin-top:-1px;">
                <colgroup>
                  <col style="width:10%;" />
                  <col style="width:76%;" />
                  <col style="width:14%;" />
                </colgroup>
                <tbody>${rowsHtml}</tbody>
              </table>
            `,
          });
        });
      }

      blocks.push({
        html: `
          <div style="margin-top:12px;font-size:12px;font-style:italic;color:#0f172a;">
            <strong>Chú ý:</strong> Học sinh làm cách khác đúng vẫn được cho điểm.
          </div>
        `,
      });

      // Optional detailed solutions appendix on a fresh page for Parts I-III
      const hasObjectiveExplanations = [...mcqList, ...tfList, ...shortList].some((q) =>
        Boolean(q.explanation?.trim())
      );
      if (hasObjectiveExplanations) {
        blocks.push({
          pageBreakBefore: true,
          keepWithNext: true,
          html: `
            <div style="font-size:12px;font-weight:800;color:#1e3a8a;text-transform:uppercase;border-left:4px solid #1d4ed8;padding-left:8px;margin-bottom:8px;">
              HƯỚNG DẪN GIẢI CHI TIẾT PHẦN TRẮC NGHIỆM (THAM KHẢO)
            </div>
          `,
        });

        const appendObjSol = (list: Question[], prefix: string) => {
          list.forEach((q, idx) => {
            if (!q.explanation?.trim()) return;
            blocks.push({
              html: `
                <div style="margin-bottom:7px;padding:6px 9px;border:1px solid #e2e8f0;border-radius:6px;background:#f8fafc;font-size:11px;">
                  <div style="font-weight:800;color:#1e3a8a;margin-bottom:2px;">${prefix} — Câu ${idx + 1}:</div>
                  <div style="color:#1e293b;">${renderMathToHtml(q.explanation)}</div>
                </div>
              `,
            });
          });
        };

        if (mcqList.length > 0) appendObjSol(mcqList, 'Phần I (MCQ)');
        if (tfList.length > 0) appendObjSol(tfList, 'Phần II (Đúng/Sai)');
        if (shortList.length > 0) appendObjSol(shortList, 'Phần III (Trả lời ngắn)');
      }
    } else {
      blocks.push({
        pageBreakBefore: true,
        keepWithNext: true,
        html: `
          <div style="border-bottom:2px solid #1e3a8a;padding-bottom:8px;margin-bottom:12px;text-align:center;">
            <div style="font-size:14px;font-weight:900;color:#1e3a8a;">
              ĐÁP ÁN &amp; HƯỚNG DẪN CHẤM — MÃ ĐỀ ${escapeHtml(config.examCode)}
            </div>
            <div style="font-size:11px;color:#475569;margin-top:2px;">
              ${escapeHtml(config.title)} • Dành riêng cho Giáo viên chấm bài
            </div>
          </div>
        `,
      });

      // Quick Answer Key Tables
      const keyPartsHtml: string[] = [];

      if (mcqList.length > 0) {
        const cells = mcqList
          .map((q, i) => {
            const letter = String.fromCharCode(65 + (q.correctOptionIndex ?? 0));
            return `<td style="border:1px solid #cbd5e1;padding:4px 6px;text-align:center;"><strong>C${i + 1}:</strong> <span style="color:#047857;font-weight:800;">${letter}</span></td>`;
          });
        const rows: string[] = [];
        for (let i = 0; i < cells.length; i += 6) {
          rows.push(`<tr>${cells.slice(i, i + 6).join('')}</tr>`);
        }
        keyPartsHtml.push(`
          <div style="margin-bottom:10px;">
            <div style="font-size:11.5px;font-weight:800;color:#0f172a;margin-bottom:4px;">Phần I — Trắc nghiệm 4 lựa chọn (${formatScore(config.mcqPoints)}đ/câu):</div>
            <table style="width:100%;border-collapse:collapse;font-size:11px;"><tbody>${rows.join('')}</tbody></table>
          </div>
        `);
      }

      if (tfList.length > 0) {
        const rows = tfList
          .map((q, i) => {
            const summary = (q.tfStatements || [])
              .map((s, sIdx) => `${String.fromCharCode(97 + sIdx)}) <strong>${s.isCorrect ? 'Đúng' : 'Sai'}</strong>`)
              .join(' &nbsp;|&nbsp; ');
            return `
              <tr>
                <td style="border:1px solid #cbd5e1;padding:5px 8px;font-weight:800;width:64px;">Câu ${i + 1}</td>
                <td style="border:1px solid #cbd5e1;padding:5px 8px;">${summary}</td>
              </tr>
            `;
          })
          .join('');
        keyPartsHtml.push(`
          <div style="margin-bottom:10px;">
            <div style="font-size:11.5px;font-weight:800;color:#0f172a;margin-bottom:4px;">Phần II — Trắc nghiệm Đúng / Sai (${formatScore(config.tfPoints)}đ/câu — Quy chuẩn Bộ GD&amp;ĐT: 1 ý 10%, 2 ý 25%, 3 ý 50%, 4 ý 100%):</div>
            <table style="width:100%;border-collapse:collapse;font-size:11px;"><tbody>${rows}</tbody></table>
          </div>
        `);
      }

      if (shortList.length > 0) {
        const rows = shortList
          .map(
            (q, i) => `
              <tr>
                <td style="border:1px solid #cbd5e1;padding:5px 8px;font-weight:800;width:64px;">Câu ${i + 1}</td>
                <td style="border:1px solid #cbd5e1;padding:5px 8px;font-family:monospace;font-weight:800;color:#047857;">${escapeHtml(q.shortAnswerKey || '')}</td>
              </tr>
            `
          )
          .join('');
        keyPartsHtml.push(`
          <div style="margin-bottom:10px;">
            <div style="font-size:11.5px;font-weight:800;color:#0f172a;margin-bottom:4px;">Phần III — Trả lời ngắn (${formatScore(config.shortPoints)}đ/câu):</div>
            <table style="width:100%;border-collapse:collapse;font-size:11px;"><tbody>${rows}</tbody></table>
          </div>
        `);
      }

      if (keyPartsHtml.length > 0) {
        blocks.push({ html: keyPartsHtml.join('') });
      }

      // Detailed Solutions & Essay Rubrics
      blocks.push({
        keepWithNext: true,
        html: `
          <div style="font-size:11.5px;font-weight:800;color:#1e3a8a;text-transform:uppercase;border-left:4px solid #1d4ed8;padding-left:8px;margin:8px 0 8px 0;">
            HƯỚNG DẪN GIẢI CHI TIẾT &amp; BAREM CHẤM TỰ LUẬN
          </div>
        `,
      });

      const appendSolutions = (list: Question[], prefix: string) => {
        list.forEach((q, idx) => {
          const rubricHtml =
            q.type === 'essay' && q.essayRubric && q.essayRubric.length > 0
              ? `<div style="margin-top:4px;padding:5px 8px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:5px;font-size:10.5px;">
                  <strong style="color:#065f46;">Barem chấm điểm:</strong>
                  ${q.essayRubric
                    .map(
                      (r) =>
                        `<div style="display:flex;justify-content:space-between;gap:8px;"><span>• ${renderMathToHtml(r.step)}</span><strong style="color:#047857;">+${formatScore(r.points)}đ</strong></div>`
                    )
                    .join('')}
                </div>`
              : '';

          const solBody =
            q.type === 'essay' && q.essaySolution
              ? `${renderMathToHtml(q.essaySolution)}${q.explanation ? `<div style="margin-top:3px;color:#475569;">${renderMathToHtml(q.explanation)}</div>` : ''}`
              : renderMathToHtml(q.explanation);

          const isGroupedEssay =
            q.type === 'essay' && isGroupedEssay4ab(list, config);
          const itemHeading = isGroupedEssay
            ? `${prefix} — Bài ${getEssayRowLabel(idx, true)}:`
            : `${prefix} — Câu ${idx + 1}:`;
          blocks.push({
            html: `
              <div style="margin-bottom:8px;padding:7px 9px;border:1px solid #e2e8f0;border-radius:6px;background:#f8fafc;font-size:11px;">
                <div style="font-weight:800;color:#1e3a8a;margin-bottom:2px;">${itemHeading}</div>
                <div style="color:#1e293b;">${solBody}</div>
                ${rubricHtml}
              </div>
            `,
          });
        });
      };

      if (mcqList.length > 0) appendSolutions(mcqList, 'Phần I (MCQ)');
      if (tfList.length > 0) appendSolutions(tfList, 'Phần II (Đúng/Sai)');
      if (shortList.length > 0) appendSolutions(shortList, 'Phần III (Trả lời ngắn)');
      if (essayList.length > 0) appendSolutions(essayList, 'Phần IV (Tự luận)');
    }
  }

  return blocks;
}

/**
 * 2. Export Exam Paper as a print-ready A4 PDF for teachers to administer on paper in class.
 * Optionally appends a clean Teacher Answer Key & Detailed Solutions section starting on a new page.
 */
export async function exportExamPaperToPdf(
  config: ExamConfig,
  options: { includeAnswerKey?: boolean } = {}
): Promise<void> {
  const { includeAnswerKey = false } = options;
  const examHeaderLines = getDocumentHeaderLines(config.teacherBranding);
  const blocks = buildExamPaperPdfBlocks(config, includeAnswerKey, false);

  const filename = `DeKiemTra_Toan9_MaDe_${toSafeFileSlug(config.examCode)}${includeAnswerKey ? '_KemDapAn' : ''}.pdf`;
  const footerText = `Đề kiểm tra Toán 9 • Mã đề ${config.examCode} • Thời gian: ${config.durationMinutes} phút • ${examHeaderLines.footerAuthor}`;

  await renderBlocksToPdf(blocks, filename, footerText);
}

export async function generateExamPaperPdfPreview(
  config: ExamConfig,
  options: { includeAnswerKey?: boolean } = {}
): Promise<PdfPreviewResult> {
  const { includeAnswerKey = false } = options;
  const examHeaderLines = getDocumentHeaderLines(config.teacherBranding);
  const blocks = buildExamPaperPdfBlocks(config, includeAnswerKey, false);

  const filename = `DeKiemTra_Toan9_MaDe_${toSafeFileSlug(config.examCode)}${includeAnswerKey ? '_KemDapAn' : ''}.pdf`;
  const footerText = `Đề kiểm tra Toán 9 • Mã đề ${config.examCode} • Thời gian: ${config.durationMinutes} phút • ${examHeaderLines.footerAuthor}`;

  const result = await renderBlocksToPdfCore(blocks, filename, footerText, {
    saveToFile: false,
  });
  if (!result) throw new Error('Không thể khởi tạo bản xem trước PDF.');
  return result;
}

/**
 * 3. Export Teacher Study Guide / Worksheet (Đề cương ôn tập) to print-ready A4 PDF.
 */
function buildStudyGuidePdfBlocksAndMeta(guide: StudyGuideDocumentData): {
  blocks: PdfBlock[];
  filename: string;
  footerText: string;
} {
  const blocks: PdfBlock[] = [];
  const subLetters = ['a', 'b', 'c', 'd'];
  const guideHeaderLines = getDocumentHeaderLines({
    displayName: guide.teacherName,
    schoolName: guide.schoolName,
    department: guide.department || '',
    address: guide.address || '',
    isPersonalized:
      Boolean(guide.teacherName.trim()) && guide.teacherName.trim() !== SYSTEM_BRAND_NAME,
  });

  blocks.push({
    html: `
      <div style="border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;">
          <div style="text-align:center;flex:1;">
            <div style="font-size:10.5px;font-weight:600;color:#334155;">${escapeHtml(guideHeaderLines.topAgencyLine)}</div>
            <div style="font-size:11.5px;font-weight:800;color:#0f172a;">${escapeHtml(guideHeaderLines.schoolLine)}</div>
            <div style="width:90px;height:1px;background:#0f172a;margin:3px auto;"></div>
            <div style="font-size:10px;font-style:italic;color:#475569;">${escapeHtml(guideHeaderLines.teacherLine)}</div>
          </div>
          <div style="text-align:center;flex:1.35;">
            <div style="font-size:13.5px;font-weight:900;color:#1e3a8a;text-transform:uppercase;">${escapeHtml(guide.title)}</div>
            <div style="font-size:11px;font-weight:700;color:#0f172a;margin-top:3px;">Môn: TOÁN 9</div>
            <div style="font-size:10.5px;color:#334155;margin-top:2px;">Phạm vi: <strong>${escapeHtml(guide.scopeLabel)}</strong></div>
          </div>
        </div>
        ${
          guide.assignmentNote
            ? `<div style="margin-top:8px;padding:6px 10px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;font-size:10.5px;color:#1e293b;"><strong>Ghi chú giao bài:</strong> ${escapeHtml(guide.assignmentNote)}</div>`
            : ''
        }
        <div style="margin-top:8px;display:flex;justify-content:space-between;font-size:11px;color:#0f172a;">
          <span>Họ và tên học sinh: ..................................................................</span>
          <span>Lớp: ....................</span>
        </div>
      </div>
    `,
  });

  if (guide.includeTheory && guide.theoryItems.length > 0) {
    blocks.push({
      keepWithNext: true,
      html: `<div style="margin:10px 0 8px 0;padding:6px 10px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;font-size:12px;font-weight:800;color:#1e3a8a;">A. TÓM TẮT KIẾN THỨC &amp; CÔNG THỨC TRỌNG TÂM</div>`,
    });

    guide.theoryItems.forEach((item, idx) => {
      const keyPointsHtml =
        item.keyPoints && item.keyPoints.length > 0
          ? `<div style="margin-top:6px;padding:6px 9px;background:#f8fafc;border-left:3px solid #3b82f6;border-radius:4px;font-size:10.5px;">
              <div style="font-weight:700;color:#1e3a8a;margin-bottom:2px;">Kiến thức cốt lõi:</div>
              ${item.keyPoints.map((kp) => `<div style="margin-top:2px;">• ${renderMathToHtml(kp)}</div>`).join('')}
            </div>`
          : '';

      const formulaRows = item.keyFormulas
        .map(
          (f, fIdx) =>
            `<div style="margin-top:6px;padding:6px 9px;background:#ffffff;border:1px solid #cbd5e1;border-radius:6px;">
              <div style="font-weight:700;color:#1e3a8a;font-size:10.8px;">${fIdx + 1}. ${escapeHtml(f.name)}</div>
              <div style="margin:4px 0;text-align:center;">${renderRawFormulaToHtml(f.formula)}</div>
              ${
                f.note
                  ? `<div style="color:#475569;font-size:10.3px;"><strong>Lưu ý:</strong> ${renderMathToHtml(f.note)}</div>`
                  : ''
              }
            </div>`
        )
        .join('');

      const diagramHtml = item.diagramSvgHtml
        ? `<div style="margin:8px auto 2px auto;max-width:340px;text-align:center;border:1px solid #e2e8f0;border-radius:8px;padding:6px;background:#ffffff;">${item.diagramSvgHtml}</div>`
        : '';

      blocks.push({
        html: `
          <div style="margin-bottom:10px;padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;background:#fcfdff;font-size:11px;line-height:1.55;">
            <div style="font-weight:800;color:#0f172a;font-size:11.5px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;">
              ${idx + 1}. ${escapeHtml(item.lessonTitle)} <span style="font-weight:500;color:#64748b;font-size:10.5px;">(${escapeHtml(item.chapterTitle)})</span>
            </div>
            <div style="color:#334155;margin-top:5px;">${renderMathToHtml(item.summary)}</div>
            ${keyPointsHtml}
            ${formulaRows}
            ${diagramHtml}
          </div>
        `,
      });
    });
  }

  if (guide.sgkExercises.length > 0) {
    blocks.push({
      keepWithNext: true,
      html: `<div style="margin:12px 0 6px 0;padding:5px 10px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;font-size:12px;font-weight:800;color:#166534;">B. BÀI TẬP SÁCH GIÁO KHOA CHỌN LỌC (${guide.sgkExercises.length} bài)</div>`,
    });
    guide.sgkExercises.forEach((ex, i) => {
      blocks.push({
        html: `
          <div style="margin-bottom:8px;font-size:11.5px;line-height:1.6;">
            <div><strong>Bài ${i + 1} (${escapeHtml(ex.number)}):</strong> ${renderMathToHtml(ex.question)}</div>
            ${
              guide.includeAnswers
                ? `<div style="margin-top:4px;padding:6px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:10.5px;color:#1e293b;"><strong>Hướng dẫn giải:</strong><br/>${renderMathToHtml(ex.solution)}</div>`
                : ''
            }
          </div>
        `,
      });
    });
  }

  if (guide.mcqQuestions.length > 0) {
    blocks.push({
      keepWithNext: true,
      html: `<div style="margin:12px 0 6px 0;padding:5px 10px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;font-weight:800;color:#0f172a;">PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (${guide.mcqQuestions.length} câu)</div>`,
    });
    guide.mcqQuestions.forEach((q, idx) => {
      const opts = (q.options || [])
        .map((opt) => `<div style="flex:1 1 46%;min-width:45%;padding:2px 4px;">${renderMathToHtml(opt, q.images)}</div>`)
        .join('');
      const ansKey = ['A', 'B', 'C', 'D'][q.correctOptionIndex ?? 0];
      blocks.push({
        html: `
          <div style="margin-bottom:8px;font-size:11.5px;line-height:1.55;">
            <div><strong>Câu ${idx + 1}.</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}</div>
            <div style="display:flex;flex-wrap:wrap;gap:2px 10px;margin-top:4px;padding-left:10px;">${opts}</div>
            ${
              guide.includeAnswers
                ? `<div style="margin-top:4px;padding:5px 8px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:6px;font-size:10.5px;"><strong>Đáp án: ${ansKey}.</strong> ${renderMathToHtml(q.explanation, q.images)}</div>`
                : ''
            }
          </div>
        `,
      });
    });
  }

  if (guide.tfQuestions.length > 0) {
    blocks.push({
      keepWithNext: true,
      html: `<div style="margin:12px 0 6px 0;padding:5px 10px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;font-weight:800;color:#0f172a;">PHẦN II. TRẮC NGHIỆM ĐÚNG / SAI (${guide.tfQuestions.length} câu)</div>`,
    });
    guide.tfQuestions.forEach((q, idx) => {
      const stmts = (q.tfStatements || [])
        .map(
          (st, si) =>
            `<div style="margin-top:2px;padding-left:12px;"><strong>${subLetters[si]})</strong> ${renderMathToHtml(st.statement, q.images)}${
              guide.includeAnswers ? ` <strong style="color:${st.isCorrect ? '#047857' : '#b91c1c'};">[${st.isCorrect ? 'Đúng' : 'Sai'}]</strong>` : ''
            }</div>`
        )
        .join('');
      blocks.push({
        html: `
          <div style="margin-bottom:8px;font-size:11.5px;line-height:1.55;">
            <div><strong>Câu ${idx + 1}.</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}</div>
            ${stmts}
            ${
              guide.includeAnswers && q.explanation
                ? `<div style="margin-top:4px;padding:5px 8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:10.5px;"><strong>Giải thích:</strong> ${renderMathToHtml(q.explanation, q.images)}</div>`
                : ''
            }
          </div>
        `,
      });
    });
  }

  if (guide.shortQuestions.length > 0) {
    blocks.push({
      keepWithNext: true,
      html: `<div style="margin:12px 0 6px 0;padding:5px 10px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;font-weight:800;color:#0f172a;">PHẦN III. TRẢ LỜI NGẮN (${guide.shortQuestions.length} câu)</div>`,
    });
    guide.shortQuestions.forEach((q, idx) => {
      blocks.push({
        html: `
          <div style="margin-bottom:8px;font-size:11.5px;line-height:1.55;">
            <div><strong>Câu ${idx + 1}.</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}</div>
            ${
              guide.includeAnswers
                ? `<div style="margin-top:4px;padding:5px 8px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:6px;font-size:10.5px;"><strong>Đáp số: ${renderMathToHtml(q.shortAnswerKey || '', q.images)}.</strong> ${renderMathToHtml(q.explanation, q.images)}</div>`
                : `<div style="margin-top:4px;color:#64748b;font-size:10.5px;">Trả lời: ....................................................</div>`
            }
          </div>
        `,
      });
    });
  }

  if (guide.essayQuestions.length > 0) {
    blocks.push({
      keepWithNext: true,
      html: `<div style="margin:12px 0 6px 0;padding:5px 10px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;font-weight:800;color:#0f172a;">PHẦN IV. TỰ LUẬN (${guide.essayQuestions.length} câu)</div>`,
    });
    guide.essayQuestions.forEach((q, idx) => {
      blocks.push({
        html: `
          <div style="margin-bottom:10px;font-size:11.5px;line-height:1.6;">
            <div><strong>Câu ${idx + 1}.</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}</div>
            ${
              guide.includeAnswers
                ? `<div style="margin-top:4px;padding:6px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:10.5px;"><strong>Lời giải chi tiết:</strong><br/>${renderMathToHtml(q.essaySolution || q.explanation, q.images)}</div>`
                : ''
            }
          </div>
        `,
      });
    });
  }

  const filename = `DeCuong_Toan9_${toSafeFileSlug(guide.scopeLabel)}${guide.includeAnswers ? '_KemDapAn' : ''}.pdf`;
  const footerText = `${guide.title} • Toán 9 • ${guideHeaderLines.footerAuthor}`;
  return { blocks, filename, footerText };
}

export async function exportStudyGuideToPdf(guide: StudyGuideDocumentData): Promise<void> {
  const { blocks, filename, footerText } = buildStudyGuidePdfBlocksAndMeta(guide);
  await renderBlocksToPdf(blocks, filename, footerText);
}

export async function generateStudyGuidePdfPreview(
  guide: StudyGuideDocumentData
): Promise<PdfPreviewResult> {
  const { blocks, filename, footerText } = buildStudyGuidePdfBlocksAndMeta(guide);
  const result = await renderBlocksToPdfCore(blocks, filename, footerText, {
    saveToFile: false,
  });
  if (!result) throw new Error('Không thể khởi tạo bản xem trước PDF.');
  return result;
}

/**
 * 4. Export a complete Multi-Variant Mixed Exam Set (e.g., Mã đề 101, 102, 103, 104)
 * with each exam code starting on a fresh A4 page + Master Comparison Answer Key & Detailed Solutions.
 */
export async function exportMixedExamSetToPdf(
  variants: MixedExamVariant[],
  config: ExamConfig,
  options: { includeAnswerKey?: boolean; scopeLabel?: string } = {}
): Promise<void> {
  if (!variants || variants.length === 0) return;

  const { includeAnswerKey = true } = options;
  const scopeLabel = options.scopeLabel || getExamScopeLabel(config);
  const examHeaderLines = getDocumentHeaderLines(config.teacherBranding);
  const blocks: PdfBlock[] = [];

  variants.forEach((variant, vIdx) => {
    const questions = variant.questions;
    const mcqList = questions.filter((q) => q.type === 'mcq');
    const tfList = questions.filter((q) => q.type === 'true_false');
    const shortList = questions.filter((q) => q.type === 'short_answer');
    const essayList = questions.filter((q) => q.type === 'essay');

    const mcqTotal = sumQuestionsPointValue(mcqList, config, config.mcqPoints);
    const tfTotal = sumQuestionsPointValue(tfList, config, config.tfPoints);
    const shortTotal = sumQuestionsPointValue(shortList, config, config.shortPoints);
    const essayTotal = sumQuestionsPointValue(essayList, config, config.essayPoints);
    const grandTotal = Number((mcqTotal + tfTotal + shortTotal + essayTotal).toFixed(2));

    blocks.push({
      pageBreakBefore: vIdx > 0,
      html: `
        <div style="border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;">
            <div style="text-align:center;flex:1;">
              <div style="font-size:10.5px;font-weight:600;color:#334155;">${escapeHtml(examHeaderLines.topAgencyLine)}</div>
              <div style="font-size:11.5px;font-weight:800;color:#0f172a;">${escapeHtml(examHeaderLines.schoolLine)}</div>
              <div style="width:90px;height:1px;background:#0f172a;margin:3px auto;"></div>
              <div style="font-size:10px;font-style:italic;color:#475569;">${escapeHtml(examHeaderLines.teacherLine)}</div>
            </div>
            <div style="text-align:center;flex:1.35;">
              <div style="font-size:13px;font-weight:900;color:#0f172a;text-transform:uppercase;">${escapeHtml(config.title)}</div>
              <div style="font-size:11.5px;font-weight:700;color:#0f172a;margin-top:2px;">Môn: TOÁN 9</div>
              <div style="font-size:11px;font-style:italic;color:#334155;margin-top:2px;">
                Thời gian làm bài: <strong>${config.durationMinutes} phút</strong> (không kể thời gian phát đề)
              </div>
              <div style="margin-top:5px;">
                <span style="display:inline-block;padding:2px 12px;border:1.5px solid #0f172a;border-radius:4px;font-size:11.5px;font-weight:900;letter-spacing:0.6px;">
                  MÃ ĐỀ: ${escapeHtml(variant.examCode)}
                </span>
              </div>
            </div>
          </div>

          <div style="margin-top:10px;padding:7px 10px;border:1px solid #94a3b8;border-radius:6px;background:#f8fafc;font-size:11.5px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;">
            <span><strong>Họ và tên thí sinh:</strong> ......................................................................</span>
            <span><strong>Lớp:</strong> ...................</span>
            <span><strong>SBD:</strong> ...................</span>
          </div>

          <div style="margin-top:6px;font-size:10.5px;color:#475569;display:flex;justify-content:space-between;gap:8px;">
            <span><strong>Nguồn đề:</strong> ${escapeHtml(scopeLabel)}</span>
            <span><strong>Tổng số câu:</strong> ${questions.length} câu • <strong>Thang điểm:</strong> ${formatScore(grandTotal)} điểm</span>
          </div>
        </div>
      `,
    });

    if (mcqList.length > 0) {
      blocks.push({
        keepWithNext: true,
        html: `
          <div style="margin:6px 0 8px 0;">
            <div style="font-size:12px;font-weight:900;color:#0f172a;">
              PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn (${formatScore(mcqTotal)} điểm)
            </div>
            <div style="font-size:11px;font-style:italic;color:#475569;">
              Thí sinh trả lời từ câu 1 đến câu ${mcqList.length}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.
            </div>
          </div>
        `,
      });
      mcqList.forEach((q, idx) => {
        const opts = q.options || [];
        const isCompact = opts.every((o) => o.length <= 36 && !o.includes('\\begin{'));
        const optionsGrid = isCompact
          ? `<div style="display:grid;grid-template-columns:1fr 1fr;column-gap:16px;row-gap:4px;margin-top:5px;padding-left:14px;">
              ${opts.map((o) => `<div style="font-size:12px;">${renderMathToHtml(o, q.images)}</div>`).join('')}
            </div>`
          : `<div style="display:flex;flex-direction:column;gap:4px;margin-top:5px;padding-left:14px;">
              ${opts.map((o) => `<div style="font-size:12px;">${renderMathToHtml(o, q.images)}</div>`).join('')}
            </div>`;
        blocks.push({
          html: `
            <div style="margin-bottom:10px;padding-bottom:6px;border-bottom:1px dashed #e2e8f0;">
              <div style="font-size:12px;color:#0f172a;">
                <strong>Câu ${idx + 1}.</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}
              </div>
              ${optionsGrid}
            </div>
          `,
        });
      });
    }

    if (tfList.length > 0) {
      blocks.push({
        keepWithNext: true,
        html: `
          <div style="margin:10px 0 8px 0;">
            <div style="font-size:12px;font-weight:900;color:#0f172a;">
              PHẦN II. Câu trắc nghiệm đúng sai (${formatScore(tfTotal)} điểm)
            </div>
            <div style="font-size:11px;font-style:italic;color:#475569;">
              Thí sinh trả lời từ câu 1 đến câu ${tfList.length}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.
            </div>
          </div>
        `,
      });
      tfList.forEach((q, idx) => {
        const statementsHtml = (q.tfStatements || [])
          .map((stmt, sIdx) => {
            const letter = String.fromCharCode(97 + sIdx);
            return `
              <tr>
                <td style="border:1px solid #cbd5e1;padding:5px 8px;font-size:11.5px;">
                  <strong>${letter})</strong> ${renderMathToHtml(stmt.statement, q.images)}
                </td>
                <td style="border:1px solid #cbd5e1;padding:5px 8px;text-align:center;width:54px;font-size:11px;">☐ Đ</td>
                <td style="border:1px solid #cbd5e1;padding:5px 8px;text-align:center;width:54px;font-size:11px;">☐ S</td>
              </tr>
            `;
          })
          .join('');
        blocks.push({
          html: `
            <div style="margin-bottom:12px;">
              <div style="font-size:12px;color:#0f172a;margin-bottom:5px;">
                <strong>Câu ${idx + 1}.</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}
              </div>
              <table style="width:100%;border-collapse:collapse;">
                <thead>
                  <tr style="background:#f8fafc;font-size:10.5px;color:#334155;">
                    <th style="border:1px solid #cbd5e1;padding:4px 8px;text-align:left;">Mệnh đề</th>
                    <th style="border:1px solid #cbd5e1;padding:4px 8px;text-align:center;">Đúng</th>
                    <th style="border:1px solid #cbd5e1;padding:4px 8px;text-align:center;">Sai</th>
                  </tr>
                </thead>
                <tbody>${statementsHtml}</tbody>
              </table>
            </div>
          `,
        });
      });
    }

    if (shortList.length > 0) {
      blocks.push({
        keepWithNext: true,
        html: `
          <div style="margin:10px 0 8px 0;">
            <div style="font-size:12px;font-weight:900;color:#0f172a;">
              PHẦN III. Câu trắc nghiệm trả lời ngắn (${formatScore(shortTotal)} điểm)
            </div>
            <div style="font-size:11px;font-style:italic;color:#475569;">
              Thí sinh trả lời từ câu 1 đến câu ${shortList.length}.
            </div>
          </div>
        `,
      });
      shortList.forEach((q, idx) => {
        blocks.push({
          html: `
            <div style="margin-bottom:10px;padding-bottom:6px;border-bottom:1px dashed #e2e8f0;">
              <div style="font-size:12px;color:#0f172a;">
                <strong>Câu ${idx + 1}.</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}
              </div>
              <div style="margin-top:6px;font-size:11.5px;color:#334155;">
                <strong>Đáp số:</strong> <span style="display:inline-block;min-width:160px;border-bottom:1px dotted #475569;">&nbsp;</span>
              </div>
            </div>
          `,
        });
      });
    }

    if (essayList.length > 0) {
      const groupedEssay4ab = isGroupedEssay4ab(essayList, config);
      blocks.push({
        keepWithNext: true,
        html: `
          <div style="margin:10px 0 8px 0;">
            <div style="font-size:12px;font-weight:900;color:#0f172a;">
              PHẦN IV. Tự luận (${formatScore(essayTotal)} điểm)
            </div>
            <div style="font-size:11px;font-style:italic;color:#475569;">
              ${
                groupedEssay4ab
                  ? 'Thí sinh trình bày lời giải chi tiết từ bài 1 đến bài 4.'
                  : `Thí sinh trình bày lời giải chi tiết từ câu 1 đến câu ${essayList.length}.`
              }
            </div>
          </div>
        `,
      });
      essayList.forEach((q, idx) => {
        const qEssayPts = getQuestionPointValue(q, config, config.essayPoints);
        const nextPts =
          groupedEssay4ab && idx === 3
            ? getQuestionPointValue(essayList[4], config, config.essayPoints)
            : 0;
        const bai4Header =
          groupedEssay4ab && idx === 3
            ? `<div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:4px;">Bài 4 (${formatScore(Number((qEssayPts + nextPts).toFixed(2)))} điểm).</div>`
            : '';
        const prefixLabel = groupedEssay4ab
          ? idx === 3
            ? `a) (${formatScore(qEssayPts)} điểm).`
            : idx === 4
            ? `b) (${formatScore(qEssayPts)} điểm).`
            : `Bài ${idx + 1} (${formatScore(qEssayPts)} điểm).`
          : `Câu ${idx + 1} (${formatScore(qEssayPts)} điểm).`;
        blocks.push({
          html: `
            <div style="margin-bottom:${groupedEssay4ab && idx === 3 ? 6 : 12}px;">
              ${bai4Header}
              <div style="font-size:12px;color:#0f172a;${groupedEssay4ab && (idx === 3 || idx === 4) ? 'padding-left:10px;' : ''}">
                <strong>${prefixLabel}</strong> ${renderMathToHtml(q.prompt, q.images)}${renderStandaloneQuestionImagesHtml(q)}
              </div>
            </div>
          `,
        });
      });
    }

    blocks.push({
      html: `
        <div style="text-align:center;margin-top:16px;padding-top:10px;border-top:1px solid #cbd5e1;">
          <div style="font-size:11.5px;font-weight:800;letter-spacing:1px;color:#0f172a;">-------------- HẾT (MÃ ĐỀ ${escapeHtml(variant.examCode)}) --------------</div>
          <div style="font-size:10.5px;font-style:italic;color:#475569;margin-top:3px;">
            Thí sinh không được sử dụng tài liệu. Giám thị coi thi không giải thích gì thêm.
          </div>
        </div>
      `,
    });
  });

  if (includeAnswerKey) {
    blocks.push({
      pageBreakBefore: true,
      keepWithNext: true,
      html: `
        <div style="border-bottom:2px solid #1e3a8a;padding-bottom:8px;margin-bottom:12px;text-align:center;">
          <div style="font-size:14px;font-weight:900;color:#1e3a8a;">
            BẢNG ĐÁP ÁN TỔNG HỢP &amp; HƯỚNG DẪN CHẤM (${variants.length} MÃ ĐỀ)
          </div>
          <div style="font-size:11px;color:#475569;margin-top:2px;">
            ${escapeHtml(config.title)} • Các mã đề: ${variants.map((v) => escapeHtml(v.examCode)).join(', ')}
          </div>
        </div>
      `,
    });

    const firstVariant = variants[0];
    const maxMcq = Math.max(...variants.map((v) => v.mcqCount));
    const maxTf = Math.max(...variants.map((v) => v.tfCount));
    const maxShort = Math.max(...variants.map((v) => v.shortCount));

    // Split variants into chunks of up to 8 columns so tables stay legible on A4
    const chunkSize = 8;
    for (let cStart = 0; cStart < variants.length; cStart += chunkSize) {
      const chunk = variants.slice(cStart, cStart + chunkSize);

      if (maxMcq > 0) {
        const headerCells = chunk
          .map((v) => `<th style="border:1px solid #cbd5e1;padding:4px 6px;background:#eff6ff;color:#1e3a8a;">Mã ${escapeHtml(v.examCode)}</th>`)
          .join('');
        const bodyRows: string[] = [];
        for (let i = 0; i < maxMcq; i += 1) {
          const cells = chunk
            .map((v) => {
              const mcq = v.questions.filter((q) => q.type === 'mcq')[i];
              const letter = mcq ? String.fromCharCode(65 + (mcq.correctOptionIndex ?? 0)) : '—';
              return `<td style="border:1px solid #cbd5e1;padding:4px 6px;text-align:center;font-weight:800;color:#047857;">${letter}</td>`;
            })
            .join('');
          bodyRows.push(`<tr><td style="border:1px solid #cbd5e1;padding:4px 6px;text-align:center;font-weight:700;background:#f8fafc;">Câu ${i + 1}</td>${cells}</tr>`);
        }
        blocks.push({
          html: `
            <div style="margin-bottom:12px;">
              <div style="font-size:11.5px;font-weight:800;color:#0f172a;margin-bottom:4px;">
                PHẦN I — BẢNG ĐÁP ÁN TRẮC NGHIỆM (${formatScore(config.mcqPoints)}đ/câu)
              </div>
              <table style="width:100%;border-collapse:collapse;font-size:11px;">
                <thead><tr><th style="border:1px solid #cbd5e1;padding:4px 6px;background:#f1f5f9;">Câu</th>${headerCells}</tr></thead>
                <tbody>${bodyRows.join('')}</tbody>
              </table>
            </div>
          `,
        });
      }

      if (maxTf > 0) {
        const headerCells = chunk
          .map((v) => `<th style="border:1px solid #cbd5e1;padding:4px 6px;background:#eff6ff;color:#1e3a8a;">Mã ${escapeHtml(v.examCode)}</th>`)
          .join('');
        const bodyRows: string[] = [];
        for (let i = 0; i < maxTf; i += 1) {
          const cells = chunk
            .map((v) => {
              const tfq = v.questions.filter((q) => q.type === 'true_false')[i];
              const summary = tfq?.tfStatements
                ? tfq.tfStatements
                    .map((s, si) => `${String.fromCharCode(97 + si)})${s.isCorrect ? 'Đ' : 'S'}`)
                    .join(' ')
                : '—';
              return `<td style="border:1px solid #cbd5e1;padding:4px 6px;text-align:center;font-weight:700;color:#047857;font-size:10.5px;">${summary}</td>`;
            })
            .join('');
          bodyRows.push(`<tr><td style="border:1px solid #cbd5e1;padding:4px 6px;text-align:center;font-weight:700;background:#f8fafc;">Câu ${i + 1}</td>${cells}</tr>`);
        }
        blocks.push({
          html: `
            <div style="margin-bottom:12px;">
              <div style="font-size:11.5px;font-weight:800;color:#0f172a;margin-bottom:4px;">
                PHẦN II — BẢNG ĐÁP ÁN ĐÚNG / SAI (${formatScore(config.tfPoints)}đ/câu)
              </div>
              <table style="width:100%;border-collapse:collapse;font-size:11px;">
                <thead><tr><th style="border:1px solid #cbd5e1;padding:4px 6px;background:#f1f5f9;">Câu</th>${headerCells}</tr></thead>
                <tbody>${bodyRows.join('')}</tbody>
              </table>
            </div>
          `,
        });
      }

      if (maxShort > 0) {
        const headerCells = chunk
          .map((v) => `<th style="border:1px solid #cbd5e1;padding:4px 6px;background:#eff6ff;color:#1e3a8a;">Mã ${escapeHtml(v.examCode)}</th>`)
          .join('');
        const bodyRows: string[] = [];
        for (let i = 0; i < maxShort; i += 1) {
          const cells = chunk
            .map((v) => {
              const sq = v.questions.filter((q) => q.type === 'short_answer')[i];
              return `<td style="border:1px solid #cbd5e1;padding:4px 6px;text-align:center;font-family:monospace;font-weight:800;color:#047857;">${escapeHtml(sq?.shortAnswerKey || '—')}</td>`;
            })
            .join('');
          bodyRows.push(`<tr><td style="border:1px solid #cbd5e1;padding:4px 6px;text-align:center;font-weight:700;background:#f8fafc;">Câu ${i + 1}</td>${cells}</tr>`);
        }
        blocks.push({
          html: `
            <div style="margin-bottom:12px;">
              <div style="font-size:11.5px;font-weight:800;color:#0f172a;margin-bottom:4px;">
                PHẦN III — BẢNG ĐÁP ÁN TRẢ LỜI NGẮN (${formatScore(config.shortPoints)}đ/câu)
              </div>
              <table style="width:100%;border-collapse:collapse;font-size:11px;">
                <thead><tr><th style="border:1px solid #cbd5e1;padding:4px 6px;background:#f1f5f9;">Câu</th>${headerCells}</tr></thead>
                <tbody>${bodyRows.join('')}</tbody>
              </table>
            </div>
          `,
        });
      }
    }

    // Per-variant detailed answer key & solutions breakdown
    variants.forEach((variant) => {
      blocks.push({
        keepWithNext: true,
        html: `
          <div style="font-size:11.5px;font-weight:800;color:#1e3a8a;text-transform:uppercase;border-left:4px solid #1d4ed8;padding-left:8px;margin:14px 0 6px 0;">
            CHI TIẾT ĐÁP ÁN &amp; LỜI GIẢI — MÃ ĐỀ ${escapeHtml(variant.examCode)}
          </div>
        `,
      });

      const vMcq = variant.questions.filter((q) => q.type === 'mcq');
      const vTf = variant.questions.filter((q) => q.type === 'true_false');
      const vShort = variant.questions.filter((q) => q.type === 'short_answer');
      const vEssay = variant.questions.filter((q) => q.type === 'essay');

      const appendSol = (list: Question[], label: string) => {
        list.forEach((q, idx) => {
          let keyBadge = '';
          if (q.type === 'mcq') {
            keyBadge = ` • Đáp án: ${String.fromCharCode(65 + (q.correctOptionIndex ?? 0))}`;
          } else if (q.type === 'true_false' && q.tfStatements) {
            keyBadge = ` • ${q.tfStatements.map((s, si) => `${String.fromCharCode(97 + si)})${s.isCorrect ? 'Đ' : 'S'}`).join(' ')}`;
          } else if (q.type === 'short_answer') {
            keyBadge = ` • Đáp số: ${q.shortAnswerKey || ''}`;
          }

          const solText =
            q.type === 'essay' && q.essaySolution
              ? `${renderMathToHtml(q.essaySolution, q.images)}${q.explanation ? `<div style="margin-top:3px;color:#475569;">${renderMathToHtml(q.explanation, q.images)}</div>` : ''}`
              : renderMathToHtml(q.explanation || 'Xem đáp án chuẩn.', q.images);

          const isGroupedEssay =
            q.type === 'essay' && isGroupedEssay4ab(list, config);
          const itemHeading = isGroupedEssay
            ? `${label} — Bài ${getEssayRowLabel(idx, true)}`
            : `${label} — Câu ${idx + 1}`;
          blocks.push({
            html: `
              <div style="margin-bottom:6px;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;background:#f8fafc;font-size:10.8px;">
                <div style="font-weight:800;color:#1e3a8a;margin-bottom:2px;">${itemHeading}<span style="color:#047857;">${escapeHtml(keyBadge)}</span></div>
                <div style="color:#1e293b;">${solText}</div>
              </div>
            `,
          });
        });
      };

      if (vMcq.length > 0) appendSol(vMcq, 'Phần I (MCQ)');
      if (vTf.length > 0) appendSol(vTf, 'Phần II (Đúng/Sai)');
      if (vShort.length > 0) appendSol(vShort, 'Phần III (Trả lời ngắn)');
      if (vEssay.length > 0) appendSol(vEssay, 'Phần IV (Tự luận)');
    });

    void firstVariant;
  }

  const codeRangeLabel =
    variants.length === 1
      ? variants[0].examCode
      : `${variants[0].examCode}_${variants[variants.length - 1].examCode}`;
  const filename = `BoDeTron_Toan9_${toSafeFileSlug(codeRangeLabel)}${includeAnswerKey ? '_KemDapAn' : ''}.pdf`;
  const footerText = `${config.title} • Bộ ${variants.length} mã đề • ${examHeaderLines.footerAuthor}`;

  await renderBlocksToPdf(blocks, filename, footerText);
}

/**
 * 5. Export Complete MoET Assessment Dossier to A4 PDF (Times New Roman 13pt style):
 *    1) Ma trận đề kiểm tra 2 chiều
 *    2) Bản đặc tả đề kiểm tra
 *    3) Đề kiểm tra hoàn chỉnh
 *    4) Đáp án & Hướng dẫn chấm chi tiết
 */
export async function exportMatrixDossierToPdf(
  dossier: ExamMatrixDossier,
  options: { includeAnswerKey?: boolean } = {}
): Promise<void> {
  const { includeAnswerKey = true } = options;
  const { config, rows, pointsPerType, assignments, presetLabel } = dossier;
  const levelMode = dossier.levelMode || '4_levels';
  const examHeaderLines = getDocumentHeaderLines(config.teacherBranding);
  const blocks: PdfBlock[] = [];

  if (levelMode === '3_levels') {
    const tfCountMode = dossier.tfCountMode || 'question';
    const isStatementMatrix = tfCountMode === 'statement';
    const report = buildAnGiangMatrixReportData(rows, pointsPerType, assignments, tfCountMode);
    const agencyLine = (
      dossier.headerAgencyLine || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO AN GIANG'
    ).toUpperCase();
    const schoolYear = dossier.schoolYear || '2026-2027';
    const LEVELS_3: Array<'NB' | 'TH' | 'VD'> = ['NB', 'TH', 'VD'];
    const LEVEL_3_LABELS: Record<'NB' | 'TH' | 'VD', string> = {
      NB: 'Biết',
      TH: 'Hiểu',
      VD: 'VD',
    };

    const anGiangHeaderHtml = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:10px;">
        <div style="text-align:center;flex:0.95;font-size:12.5px;line-height:1.35;">
          <div style="font-weight:800;color:#0f172a;">${escapeHtml(agencyLine)}</div>
          <div style="font-weight:700;">*</div>
        </div>
        <div style="text-align:center;flex:1.15;font-size:12.5px;line-height:1.35;">
          <div style="font-weight:900;color:#0f172a;text-transform:uppercase;">${escapeHtml(config.title)}</div>
          <div style="font-weight:800;color:#0f172a;">Môn Toán. Năm học: ${escapeHtml(schoolYear)}</div>
          <div style="font-weight:800;color:#0f172a;">Thời gian: ${config.durationMinutes} phút</div>
        </div>
      </div>
    `;

    const cellBorder = 'border:1px solid #334155;';

    if (isStatementMatrix) {
      // PAGE 1: MA TRẬN ĐỀ KIỂM TRA (19 cols, exact 706px colgroup)
      const finalColGroup = `
        <colgroup>
          <col style="width:22px;" />
          <col style="width:88px;" />
          <col style="width:146px;" />
          ${Array.from({ length: 15 }).map(() => '<col style="width:27px;" />').join('')}
          <col style="width:45px;" />
        </colgroup>
      `;

      const finalBodyHtml = report.chapterGroups
        .map((grp) =>
          grp.units
            .map((unit, uIdx) => {
              const mergedPrefix =
                uIdx === 0
                  ? `
                    <td rowspan="${grp.units.length}" style="${cellBorder}padding:4px 2px;text-align:center;vertical-align:middle;">${grp.orderIndex}</td>
                    <td rowspan="${grp.units.length}" style="${cellBorder}padding:4px 5px;text-align:left;vertical-align:middle;">${escapeHtml(grp.chapterTitle)}</td>
                  `
                  : '';
              const typeCells = QUESTION_TYPES.flatMap((t) =>
                LEVELS_3.map((lvl) => {
                  const c = unit.counts[t][lvl];
                  return `<td style="${cellBorder}padding:4px 1px;text-align:center;">${c > 0 ? c : ''}</td>`;
                })
              ).join('');
              const totCells = LEVELS_3.map((lvl) => {
                const c = unit.totalByLevel[lvl];
                return `<td style="${cellBorder}padding:4px 1px;text-align:center;">${c > 0 ? c : ''}</td>`;
              }).join('');
              return `
                <tr>
                  ${mergedPrefix}
                  <td style="${cellBorder}padding:4px 5px;text-align:left;vertical-align:middle;">${escapeHtml(unit.unitTitle)}</td>
                  ${typeCells}
                  ${totCells}
                  <td style="${cellBorder}padding:4px 2px;text-align:center;">${formatPctComma(unit.unitPointsPct)}</td>
                </tr>
              `;
            })
            .join('')
        )
        .join('');

      const finalFooterCountHtml = `
        <tr style="font-weight:700;">
          <td colspan="3" style="${cellBorder}padding:4px 6px;text-align:center;">Tổng số câu</td>
          ${QUESTION_TYPES.flatMap((t) =>
            LEVELS_3.map((lvl) => {
              const c = report.totalCountByTypeLevel[t][lvl];
              return `<td style="${cellBorder}padding:4px 1px;text-align:center;">${c > 0 ? c : ''}</td>`;
            })
          ).join('')}
          ${LEVELS_3.map((lvl) => `<td style="${cellBorder}padding:4px 1px;text-align:center;">${report.totalCountByLevel[lvl]}</td>`).join('')}
          <td style="${cellBorder}padding:4px 2px;text-align:center;">${report.totalQuestions}</td>
        </tr>
      `;

      const finalFooterScoreHtml = `
        <tr style="font-weight:700;">
          <td colspan="3" style="${cellBorder}padding:4px 6px;text-align:center;">Tổng số điểm</td>
          ${QUESTION_TYPES.map((t) => {
            const pSum = LEVELS_3.reduce((s, lvl) => s + report.totalPointsByTypeLevel[t][lvl], 0);
            return `<td colspan="3" style="${cellBorder}padding:4px 2px;text-align:center;">${formatScoreComma(pSum)}</td>`;
          }).join('')}
          ${LEVELS_3.map((lvl) => `<td style="${cellBorder}padding:4px 1px;text-align:center;font-size:10px;">${formatScoreComma(report.totalPointsByLevel[lvl])}</td>`).join('')}
          <td style="${cellBorder}padding:4px 2px;text-align:center;">${formatScoreComma(report.totalPoints)}</td>
        </tr>
      `;

      const finalFooterPctHtml = `
        <tr style="font-weight:700;">
          <td colspan="3" style="${cellBorder}padding:4px 6px;text-align:center;">Tỉ lệ %</td>
          ${QUESTION_TYPES.map((t) => `<td colspan="3" style="${cellBorder}padding:4px 2px;text-align:center;">${formatPctComma(report.partPointsPct[t])}</td>`).join('')}
          ${LEVELS_3.map((lvl) => `<td style="${cellBorder}padding:4px 1px;text-align:center;">${formatPctComma(report.levelPointsPct[lvl])}</td>`).join('')}
          <td style="${cellBorder}padding:4px 2px;text-align:center;">100</td>
        </tr>
      `;

      const notesHtml =
        dossier.matrixNotes && dossier.matrixNotes.length > 0
          ? `
            <div style="margin-top:10px;font-size:11px;line-height:1.4;color:#0f172a;">
              <div style="font-weight:800;margin-bottom:3px;">Ghi chú:</div>
              ${dossier.matrixNotes
                .map((note) => `<div style="padding-left:14px;margin-bottom:2px;">- ${escapeHtml(note)}</div>`)
                .join('')}
            </div>
          `
          : '';

      blocks.push({
        html: `
          ${anGiangHeaderHtml}
          <div style="text-align:center;font-size:13.5px;font-weight:900;color:#0f172a;margin:8px 0 10px 0;">
            MA TRẬN ĐỀ KIỂM TRA
          </div>
          <table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:10.5px;line-height:1.28;">
            ${finalColGroup}
            <thead>
              <tr>
                <th rowspan="4" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">TT</th>
                <th rowspan="4" style="${cellBorder}padding:4px 4px;text-align:center;font-weight:800;">Chủ đề/Chương</th>
                <th rowspan="4" style="${cellBorder}padding:4px 4px;text-align:center;font-weight:800;">Nội dung/đơn vị kiến thức</th>
                <th colspan="12" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">Mức độ đánh giá</th>
                <th colspan="3" rowspan="3" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">Tổng</th>
                <th rowspan="4" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">Tỉ lệ<br/>%<br/>điểm</th>
              </tr>
              <tr>
                <th colspan="9" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">TNKQ</th>
                <th colspan="3" rowspan="2" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">Tự luận</th>
              </tr>
              <tr>
                <th colspan="3" style="${cellBorder}padding:3px 2px;text-align:center;font-weight:600;font-size:9.8px;">Nhiều lựa chọn</th>
                <th colspan="3" style="${cellBorder}padding:3px 2px;text-align:center;font-weight:600;font-size:9.8px;">Đúng - Sai</th>
                <th colspan="3" style="${cellBorder}padding:3px 2px;text-align:center;font-weight:600;font-size:9.8px;">Trả lời ngắn</th>
              </tr>
              <tr>
                ${Array.from({ length: 5 })
                  .flatMap(() =>
                    LEVELS_3.map(
                      (lvl) =>
                        `<th style="${cellBorder}padding:3px 1px;text-align:center;font-weight:800;font-size:9.4px;white-space:nowrap;">${LEVEL_3_LABELS[lvl]}</th>`
                    )
                  )
                  .join('')}
              </tr>
            </thead>
            <tbody>
              ${finalBodyHtml}
              ${finalFooterCountHtml}
              ${finalFooterScoreHtml}
              ${finalFooterPctHtml}
            </tbody>
          </table>
          ${notesHtml}
        `,
      });
    } else {
    // PAGE 1: MA TRẬN CHUNG (18 cols, exact 706px colgroup)
    const chungColGroup = `
      <colgroup>
        <col style="width:26px;" />
        <col style="width:185px;" />
        ${Array.from({ length: 15 }).map(() => '<col style="width:30px;" />').join('')}
        <col style="width:45px;" />
      </colgroup>
    `;

    const chungBodyHtml = report.chapterGroups
      .map((grp) => {
        const typeCells = QUESTION_TYPES.flatMap((t) =>
          LEVELS_3.map((lvl) => {
            const c = grp.counts[t][lvl];
            return `<td style="${cellBorder}padding:4px 1px;text-align:center;font-weight:${c > 0 ? '700' : '400'};">${c > 0 ? c : ''}</td>`;
          })
        ).join('');
        const totCells = LEVELS_3.map((lvl) => {
          const c = grp.totalByLevel[lvl];
          return `<td style="${cellBorder}padding:4px 1px;text-align:center;font-weight:${c > 0 ? '700' : '400'};">${c > 0 ? c : ''}</td>`;
        }).join('');
        return `
          <tr>
            <td style="${cellBorder}padding:4px 2px;text-align:center;font-weight:700;">${grp.orderIndex}</td>
            <td style="${cellBorder}padding:4px 6px;font-weight:700;text-align:left;">${escapeHtml(grp.chapterTitle)}.</td>
            ${typeCells}
            ${totCells}
            <td style="${cellBorder}padding:4px 2px;text-align:center;font-weight:700;">${formatPctComma(grp.chapterPointsPct)}</td>
          </tr>
        `;
      })
      .join('');

    const chungFooterCountHtml = `
      <tr style="background:#cffafe;font-weight:700;">
        <td colspan="2" style="${cellBorder}padding:4px 6px;text-align:left;">Tổng số câu</td>
        ${QUESTION_TYPES.flatMap((t) =>
          LEVELS_3.map((lvl) => {
            const c = report.totalCountByTypeLevel[t][lvl];
            return `<td style="${cellBorder}padding:4px 1px;text-align:center;">${c > 0 ? c : ''}</td>`;
          })
        ).join('')}
        ${LEVELS_3.map((lvl) => `<td style="${cellBorder}padding:4px 1px;text-align:center;">${report.totalCountByLevel[lvl]}</td>`).join('')}
        <td style="${cellBorder}padding:4px 2px;text-align:center;">${report.totalQuestions}</td>
      </tr>
    `;

    const chungFooterScoreHtml = `
      <tr style="background:#cffafe;font-weight:700;">
        <td colspan="2" style="${cellBorder}padding:4px 6px;text-align:left;">Tổng số điểm</td>
        ${QUESTION_TYPES.flatMap((t) =>
          LEVELS_3.map((lvl) => {
            const p = report.totalPointsByTypeLevel[t][lvl];
            return `<td style="${cellBorder}padding:4px 1px;text-align:center;font-size:10px;">${p > 0 ? formatScore(p) : ''}</td>`;
          })
        ).join('')}
        ${LEVELS_3.map((lvl) => `<td style="${cellBorder}padding:4px 1px;text-align:center;">${formatScore(report.totalPointsByLevel[lvl])}</td>`).join('')}
        <td style="${cellBorder}padding:4px 2px;text-align:center;">${formatScore(report.totalPoints)}</td>
      </tr>
    `;

    const chungFooterPctHtml = `
      <tr style="background:#cffafe;font-weight:800;">
        <td colspan="2" style="${cellBorder}padding:4px 6px;text-align:left;">Tỉ lệ %</td>
        ${QUESTION_TYPES.map((t) => `<td colspan="3" style="${cellBorder}padding:4px 2px;text-align:center;">${formatPctComma(report.partPointsPct[t])}</td>`).join('')}
        ${LEVELS_3.map((lvl) => `<td style="${cellBorder}padding:4px 1px;text-align:center;color:#dc2626;">${formatPctComma(report.levelPointsPct[lvl])}</td>`).join('')}
        <td style="${cellBorder}padding:4px 2px;text-align:center;">100</td>
      </tr>
    `;

    blocks.push({
      html: `
        ${anGiangHeaderHtml}
        <div style="text-align:center;font-size:13.5px;font-weight:900;color:#0f172a;margin:8px 0 10px 0;">
          MA TRẬN CHUNG
        </div>
        <table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:11px;line-height:1.3;">
          ${chungColGroup}
          <thead>
            <tr>
              <th rowspan="4" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">TT</th>
              <th rowspan="4" style="${cellBorder}padding:4px 6px;text-align:center;font-weight:800;">Chương/<br/>chủ đề</th>
              <th colspan="12" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">Mức độ đánh giá</th>
              <th colspan="3" rowspan="3" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">Tổng</th>
              <th rowspan="4" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">Tỉ lệ<br/>%<br/>điểm</th>
            </tr>
            <tr>
              <th colspan="9" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;color:#dc2626;">TNKQ</th>
              <th colspan="3" rowspan="2" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;color:#dc2626;">Tự luận</th>
            </tr>
            <tr>
              <th colspan="3" style="${cellBorder}padding:3px 2px;text-align:center;font-style:italic;font-weight:600;">Nhiều lựa chọn</th>
              <th colspan="3" style="${cellBorder}padding:3px 2px;text-align:center;font-style:italic;font-weight:600;">Đúng - Sai</th>
              <th colspan="3" style="${cellBorder}padding:3px 2px;text-align:center;font-style:italic;font-weight:600;">Trả lời ngắn</th>
            </tr>
            <tr>
              ${Array.from({ length: 5 })
                .flatMap(() =>
                  LEVELS_3.map(
                    (lvl) =>
                      `<th style="${cellBorder}padding:3px 1px;text-align:center;font-weight:800;font-size:10px;white-space:nowrap;">${LEVEL_3_LABELS[lvl]}</th>`
                  )
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            ${chungBodyHtml}
            ${chungFooterCountHtml}
            ${chungFooterScoreHtml}
            ${chungFooterPctHtml}
          </tbody>
        </table>
      `,
    });
    }

    // PAGE 2+: MA TRẬN ĐẶC TẢ (16 cols, exact 706px colgroup, chunked cleanly per chapter so rowspan never breaks across pages)
    const specColGroup = `
      <colgroup>
        <col style="width:26px;" />
        <col style="width:94px;" />
        <col style="width:106px;" />
        <col style="width:168px;" />
        ${Array.from({ length: 12 }).map(() => '<col style="width:26px;" />').join('')}
      </colgroup>
    `;

    blocks.push({
      pageBreakBefore: true,
      keepWithNext: true,
      html: `
        ${anGiangHeaderHtml}
        <div style="text-align:center;font-size:13.5px;font-weight:900;color:#0f172a;margin:8px 0 10px 0;">
          MA TRẬN ĐẶC TẢ
        </div>
        <table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:10.5px;line-height:1.28;">
          ${specColGroup}
          <thead>
            <tr>
              <th rowspan="4" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">TT</th>
              <th rowspan="4" style="${cellBorder}padding:4px 4px;text-align:center;font-weight:800;">Chương/<br/>chủ đề</th>
              <th rowspan="4" style="${cellBorder}padding:4px 4px;text-align:center;font-weight:800;">Nội dung/đơn<br/>vị kiến thức</th>
              <th rowspan="4" style="${cellBorder}padding:4px 4px;text-align:center;font-weight:800;">Yêu cầu cần đạt</th>
              <th colspan="12" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">Số câu hỏi ở các mức độ đánh giá</th>
            </tr>
            <tr>
              <th colspan="9" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">TNKQ</th>
              <th colspan="3" rowspan="2" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:800;">Tự luận</th>
            </tr>
            <tr>
              <th colspan="3" style="${cellBorder}padding:3px 2px;text-align:center;font-style:italic;font-weight:600;font-size:9.8px;">Nhiều lựa chọn</th>
              <th colspan="3" style="${cellBorder}padding:3px 2px;text-align:center;font-style:italic;font-weight:600;font-size:9.8px;">Đúng - Sai</th>
              <th colspan="3" style="${cellBorder}padding:3px 2px;text-align:center;font-style:italic;font-weight:600;font-size:9.8px;">Trả lời ngắn</th>
            </tr>
            <tr>
              ${Array.from({ length: 4 })
                .flatMap(() =>
                  LEVELS_3.map(
                    (lvl) =>
                      `<th style="${cellBorder}padding:3px 1px;text-align:center;font-weight:800;font-size:9.2px;white-space:nowrap;">${LEVEL_3_LABELS[lvl]}</th>`
                  )
                )
                .join('')}
            </tr>
          </thead>
        </table>
      `,
    });

    report.chapterGroups.forEach((grp) => {
      const unitRowsHtml = grp.units
        .map((unit, uIdx) => {
          const mergedPrefix =
            uIdx === 0
              ? `
                <td rowspan="${grp.units.length}" style="${cellBorder}padding:4px 2px;text-align:center;font-weight:700;vertical-align:middle;">${grp.orderIndex}</td>
                <td rowspan="${grp.units.length}" style="${cellBorder}padding:4px 5px;font-weight:700;text-align:left;vertical-align:middle;">${escapeHtml(grp.chapterTitle)}</td>
              `
              : '';
          const lvlCells = QUESTION_TYPES.flatMap((t) =>
            LEVELS_3.map((lvl) => {
              const c = unit.counts[t][lvl];
              return `<td style="${cellBorder}padding:4px 1px;text-align:center;font-weight:${c > 0 ? '700' : '400'};">${c > 0 ? c : ''}</td>`;
            })
          ).join('');
          return `
            <tr>
              ${mergedPrefix}
              <td style="${cellBorder}padding:4px 5px;font-weight:700;text-align:left;vertical-align:middle;">${escapeHtml(unit.unitTitle)}</td>
              <td style="${cellBorder}padding:4px 5px;text-align:left;vertical-align:top;font-size:9.8px;line-height:1.3;">${renderMathToHtml(unit.specObjective)}</td>
              ${lvlCells}
            </tr>
          `;
        })
        .join('');

      blocks.push({
        html: `
          <table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:10.5px;line-height:1.28;margin-top:-1px;">
            ${specColGroup}
            <tbody>${unitRowsHtml}</tbody>
          </table>
        `,
      });
    });

    // Spec Table Footer Rows
    blocks.push({
      html: `
        <table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:10.5px;line-height:1.28;margin-top:-1px;">
          ${specColGroup}
          <tbody>
            <tr style="font-weight:700;">
              <td colspan="4" style="${cellBorder}padding:4px 6px;text-align:center;">Tổng số câu</td>
              ${QUESTION_TYPES.flatMap((t) =>
                LEVELS_3.map((lvl) => {
                  const c = report.totalCountByTypeLevel[t][lvl];
                  return `<td style="${cellBorder}padding:4px 1px;text-align:center;">${c > 0 ? c : ''}</td>`;
                })
              ).join('')}
            </tr>
            <tr style="font-weight:700;">
              <td colspan="4" style="${cellBorder}padding:4px 6px;text-align:center;">Tổng số điểm</td>
              ${QUESTION_TYPES.flatMap((t) =>
                LEVELS_3.map((lvl) => {
                  const p = report.totalPointsByTypeLevel[t][lvl];
                  return `<td style="${cellBorder}padding:4px 1px;text-align:center;font-size:9.5px;">${p > 0 ? formatScore(p) : ''}</td>`;
                })
              ).join('')}
            </tr>
            <tr style="font-weight:800;">
              <td colspan="4" style="${cellBorder}padding:4px 6px;text-align:center;">Tỉ lệ %</td>
              ${QUESTION_TYPES.map((t) => `<td colspan="3" style="${cellBorder}padding:4px 2px;text-align:center;">${formatPctComma(report.partPointsPct[t])}</td>`).join('')}
            </tr>
          </tbody>
        </table>
      `,
    });

    // PHẦN 3 & 4: Đề kiểm tra + Đáp án hướng dẫn chấm
    blocks.push(
      ...buildExamPaperPdfBlocks(
        {
          ...config,
          headerAgencyLine: agencyLine,
          schoolYear,
          isAnGiangFormat: true,
        },
        includeAnswerKey,
        true
      )
    );

    const filename = `HoSoMaTran_AnGiang_Toan9_MaDe_${toSafeFileSlug(config.examCode)}.pdf`;
    const footerText = `${agencyLine} • ${config.title} • Mã đề ${config.examCode}`;

    await renderBlocksToPdf(blocks, filename, footerText, { fontStyle: 'times13pt' });
    return;
  }

  const summary = computeMatrixSummary(rows, pointsPerType);

  const formatCellHtml = (counts: Record<QuestionType, number>): string => {
    const lines: string[] = [];
    QUESTION_TYPES.forEach((t) => {
      const c = Number(counts?.[t] || 0);
      if (c > 0) {
        lines.push(`${PART_META[t].partCode.replace('Phần ', 'P.')}: <strong>${c}</strong>`);
      }
    });
    return lines.length > 0 ? lines.join('<br/>') : '<span style="color:#94a3b8;">—</span>';
  };

  const formatSpecCellHtml = (rowId: string, diff: Difficulty): string => {
    const matched = assignments.filter((a) => a.rowId === rowId && a.difficulty === diff);
    if (matched.length === 0) return '<span style="color:#94a3b8;">—</span>';
    const byType: Record<QuestionType, string[]> = {
      mcq: [],
      true_false: [],
      short_answer: [],
      essay: [],
    };
    matched.forEach((m) => {
      byType[m.type].push(`C${m.questionNumberInPart}`);
    });
    const lines: string[] = [];
    QUESTION_TYPES.forEach((t) => {
      if (byType[t].length > 0) {
        lines.push(`<strong>${PART_META[t].shortLabel}:</strong> ${byType[t].join(', ')}`);
      }
    });
    return lines.join('<br/>');
  };

  // Dossier Top Header + Matrix Section Header
  blocks.push({
    keepWithNext: true,
    html: `
      <div style="border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;">
          <div style="text-align:center;flex:1;">
            <div style="font-size:11px;font-weight:600;color:#334155;">${escapeHtml(examHeaderLines.topAgencyLine)}</div>
            <div style="font-size:12px;font-weight:800;color:#0f172a;">${escapeHtml(examHeaderLines.schoolLine)}</div>
            <div style="width:90px;height:1px;background:#0f172a;margin:3px auto;"></div>
            <div style="font-size:10.5px;font-style:italic;color:#475569;">${escapeHtml(examHeaderLines.teacherLine)}</div>
          </div>
          <div style="text-align:center;flex:1.35;">
            <div style="font-size:13.5px;font-weight:900;color:#1e3a8a;text-transform:uppercase;">HỒ SƠ ĐỀ KIỂM TRA ĐỊNH KÌ</div>
            <div style="font-size:12.5px;font-weight:800;color:#0f172a;margin-top:2px;">${escapeHtml(config.title)}</div>
            <div style="font-size:11px;font-style:italic;color:#334155;margin-top:2px;">
              Môn: Toán 9 • Thời gian: ${config.durationMinutes} phút • Mã đề: ${escapeHtml(config.examCode)}
            </div>
          </div>
        </div>
      </div>
      <div style="margin-bottom:6px;">
        <div style="font-size:13px;font-weight:900;color:#1e3a8a;">PHẦN 1. MA TRẬN ĐỀ KIỂM TRA ĐỊNH KÌ</div>
        <div style="font-size:11px;font-style:italic;color:#334155;margin-top:2px;">
          Cấu trúc: ${escapeHtml(presetLabel)} • Tổng số câu: <strong>${summary.totalQuestions} câu</strong> • Tổng điểm: <strong>${formatScore(summary.totalPoints)} điểm</strong> • Tỉ lệ (NB–TH–VD–VDC): <strong>${summary.byDifficulty.NB.pointsPct}% – ${summary.byDifficulty.TH.pointsPct}% – ${summary.byDifficulty.VD.pointsPct}% – ${summary.byDifficulty.VDC.pointsPct}%</strong>
        </div>
      </div>
    `,
  });

  // Matrix Table Block
  const matrixRowsHtml = rows
    .map((row, idx) => {
      const rs = summary.byRow[row.rowId];
      return `
        <tr>
          <td style="border:1px solid #94a3b8;padding:5px;text-align:center;font-weight:700;">${idx + 1}</td>
          <td style="border:1px solid #94a3b8;padding:5px 7px;font-weight:700;">${escapeHtml(row.topicLabel)}</td>
          ${DIFFICULTIES.map(
            (d) =>
              `<td style="border:1px solid #94a3b8;padding:5px;text-align:center;font-size:11px;">${formatCellHtml(row.levels[d])}</td>`
          ).join('')}
          <td style="border:1px solid #94a3b8;padding:5px;text-align:center;font-weight:700;">${rs?.totalCount || 0}</td>
          <td style="border:1px solid #94a3b8;padding:5px;text-align:center;font-weight:700;color:#047857;">
            ${formatScore(rs?.totalPoints || 0)}đ<br/><span style="font-size:10px;font-weight:600;">(${rs?.pointsPct || 0}%)</span>
          </td>
        </tr>
      `;
    })
    .join('');

  blocks.push({
    html: `
      <table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:8px;">
        <thead>
          <tr style="background:#eff6ff;color:#1e3a8a;">
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:32px;">TT</th>
            <th style="border:1px solid #94a3b8;padding:6px;text-align:left;">Nội dung / Đơn vị kiến thức</th>
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:82px;">Nhận biết<br/>(NB)</th>
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:82px;">Thông hiểu<br/>(TH)</th>
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:82px;">Vận dụng<br/>(VD)</th>
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:82px;">Vận dụng cao<br/>(VDC)</th>
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:54px;">Tổng câu</th>
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:72px;">Tổng điểm</th>
          </tr>
        </thead>
        <tbody>
          ${matrixRowsHtml}
          <tr style="background:#f8fafc;font-weight:700;">
            <td colspan="2" style="border:1px solid #94a3b8;padding:5px 7px;">Tổng số câu</td>
            ${DIFFICULTIES.map(
              (d) =>
                `<td style="border:1px solid #94a3b8;padding:5px;text-align:center;color:#1e3a8a;">${summary.byDifficulty[d].count} câu</td>`
            ).join('')}
            <td style="border:1px solid #94a3b8;padding:5px;text-align:center;">${summary.totalQuestions}</td>
            <td style="border:1px solid #94a3b8;padding:5px;text-align:center;">—</td>
          </tr>
          <tr style="background:#f8fafc;font-weight:700;">
            <td colspan="2" style="border:1px solid #94a3b8;padding:5px 7px;">Tổng số điểm</td>
            ${DIFFICULTIES.map(
              (d) =>
                `<td style="border:1px solid #94a3b8;padding:5px;text-align:center;color:#1e3a8a;">${formatScore(summary.byDifficulty[d].points)}đ</td>`
            ).join('')}
            <td style="border:1px solid #94a3b8;padding:5px;text-align:center;">—</td>
            <td style="border:1px solid #94a3b8;padding:5px;text-align:center;color:#047857;">${formatScore(summary.totalPoints)}đ</td>
          </tr>
          <tr style="background:#eff6ff;font-weight:800;">
            <td colspan="2" style="border:1px solid #94a3b8;padding:5px 7px;">Tỉ lệ % điểm (Chuẩn 40–30–20–10%)</td>
            ${DIFFICULTIES.map(
              (d) =>
                `<td style="border:1px solid #94a3b8;padding:5px;text-align:center;color:#1e3a8a;">${summary.byDifficulty[d].pointsPct}%</td>`
            ).join('')}
            <td style="border:1px solid #94a3b8;padding:5px;text-align:center;">100%</td>
            <td style="border:1px solid #94a3b8;padding:5px;text-align:center;color:#047857;">100%</td>
          </tr>
        </tbody>
      </table>
      <div style="font-size:10.8px;font-style:italic;color:#475569;margin-bottom:10px;">
        Phân bố phần thi: Phần I (MCQ): ${summary.byPart.mcq.count} câu (${formatScore(summary.byPart.mcq.points)}đ) • Phần II (Đúng/Sai): ${summary.byPart.true_false.count} câu (${formatScore(summary.byPart.true_false.points)}đ) • Phần III (Trả lời ngắn): ${summary.byPart.short_answer.count} câu (${formatScore(summary.byPart.short_answer.points)}đ) • Phần IV (Tự luận): ${summary.byPart.essay.count} câu (${formatScore(summary.byPart.essay.points)}đ).
      </div>
    `,
  });

  // PHẦN 2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA
  blocks.push({
    pageBreakBefore: true,
    keepWithNext: true,
    html: `
      <div style="margin-bottom:8px;">
        <div style="font-size:13px;font-weight:900;color:#1e3a8a;">PHẦN 2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA ĐỊNH KÌ</div>
        <div style="font-size:11px;font-style:italic;color:#475569;margin-top:2px;">
          Kí hiệu vị trí câu hỏi trong đề: P.I (Trắc nghiệm), P.II (Đúng/Sai), P.III (Trả lời ngắn), P.IV (Tự luận).
        </div>
      </div>
    `,
  });

  const specRowsHtml = rows
    .map((row, idx) => {
      const objText =
        row.specObjective?.trim() ||
        'Nhận biết, thông hiểu và vận dụng kiến thức trọng tâm giải quyết các bài toán liên quan.';
      return `
        <tr>
          <td style="border:1px solid #94a3b8;padding:5px;text-align:center;font-weight:700;">${idx + 1}</td>
          <td style="border:1px solid #94a3b8;padding:5px 7px;font-weight:700;">${escapeHtml(row.topicLabel)}</td>
          <td style="border:1px solid #94a3b8;padding:5px 7px;font-size:11px;">${renderMathToHtml(objText)}</td>
          ${DIFFICULTIES.map(
            (d) =>
              `<td style="border:1px solid #94a3b8;padding:5px 4px;text-align:center;font-size:10.5px;color:#047857;">${formatSpecCellHtml(row.rowId, d)}</td>`
          ).join('')}
        </tr>
      `;
    })
    .join('');

  blocks.push({
    html: `
      <table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:10px;">
        <thead>
          <tr style="background:#eff6ff;color:#1e3a8a;">
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:30px;">TT</th>
            <th style="border:1px solid #94a3b8;padding:6px;text-align:left;width:165px;">Nội dung / Đơn vị kiến thức</th>
            <th style="border:1px solid #94a3b8;padding:6px;text-align:left;">Yêu cầu cần đạt (Mức độ đánh giá)</th>
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:62px;">NB</th>
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:62px;">TH</th>
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:62px;">VD</th>
            <th style="border:1px solid #94a3b8;padding:6px 4px;width:62px;">VDC</th>
          </tr>
        </thead>
        <tbody>${specRowsHtml}</tbody>
      </table>
    `,
  });

  // PHẦN 3 & 4: Đề kiểm tra + Đáp án hướng dẫn chấm
  blocks.push(...buildExamPaperPdfBlocks(config, includeAnswerKey, true));

  const filename = `HoSoMaTran_Toan9_MaDe_${toSafeFileSlug(config.examCode)}.pdf`;
  const footerText = `Hồ sơ Ma trận & Đề kiểm tra Toán 9 • Mã đề ${config.examCode} • ${examHeaderLines.footerAuthor}`;

  await renderBlocksToPdf(blocks, filename, footerText, { fontStyle: 'times13pt' });
}

/**
 * 5. Export formatted HTML document (e.g. uploaded Word reference exam/study guide)
 * into a clean paginated A4 PDF while rendering any $...$ / $$...$$ KaTeX math and preserving tables & images.
 */
function buildFormattedHtmlPdfBlocksAndMeta(options: {
  title: string;
  subtitle?: string;
  htmlContent: string;
  plainTextFallback?: string;
  branding?: TeacherBranding;
}): { blocks: PdfBlock[]; filename: string; footerText: string } {
  const { title, subtitle, htmlContent, plainTextFallback, branding } = options;
  const headerLines = getDocumentHeaderLines(branding);
  const blocks: PdfBlock[] = [];

  blocks.push({
    html: `
      <div style="border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;">
          <div style="text-align:center;flex:1;">
            <div style="font-size:10.5px;font-weight:600;color:#334155;">${escapeHtml(headerLines.topAgencyLine)}</div>
            <div style="font-size:11.5px;font-weight:800;color:#0f172a;">${escapeHtml(headerLines.schoolLine)}</div>
            <div style="width:90px;height:1px;background:#0f172a;margin:3px auto;"></div>
            <div style="font-size:10px;font-style:italic;color:#475569;">${escapeHtml(headerLines.teacherLine)}</div>
          </div>
          <div style="text-align:center;flex:1.35;">
            <div style="font-size:13.5px;font-weight:900;color:#1e3a8a;text-transform:uppercase;">${escapeHtml(title)}</div>
            <div style="font-size:11px;font-weight:700;color:#0f172a;margin-top:3px;">Môn: TOÁN 9</div>
            ${
              subtitle
                ? `<div style="font-size:10.5px;color:#334155;margin-top:2px;">${escapeHtml(subtitle)}</div>`
                : ''
            }
          </div>
        </div>
      </div>
    `,
  });

  const cleanSourceHtml = htmlContent.trim();
  if (cleanSourceHtml) {
    const parser = new DOMParser();
    const parsedDoc = parser.parseFromString(cleanSourceHtml, 'text/html');
    parsedDoc.querySelectorAll('script, style, iframe, object').forEach((el) => el.remove());

    // Render KaTeX inside text nodes while keeping formatting tags intact
    const walkAndRenderMath = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const val = node.textContent || '';
        if (val.includes('$') || val.includes('\\(') || val.includes('\\[')) {
          const span = parsedDoc.createElement('span');
          span.innerHTML = renderMathToHtml(val);
          node.parentNode?.replaceChild(span, node);
        }
        return;
      }
      Array.from(node.childNodes).forEach(walkAndRenderMath);
    };
    walkAndRenderMath(parsedDoc.body);

    // Style tables and images neatly for A4 printable output
    parsedDoc.querySelectorAll('table').forEach((tbl) => {
      tbl.setAttribute(
        'style',
        'width:100%;border-collapse:collapse;margin:8px 0;font-size:12.5px;'
      );
    });
    parsedDoc.querySelectorAll('td, th').forEach((cell) => {
      cell.setAttribute(
        'style',
        'border:1px solid #64748b;padding:5px 7px;vertical-align:top;'
      );
    });
    parsedDoc.querySelectorAll('img').forEach((img) => {
      img.setAttribute('style', 'max-width:100%;height:auto;margin:6px auto;display:block;');
    });

    const topChildren = Array.from(parsedDoc.body.children);
    if (topChildren.length > 0) {
      topChildren.forEach((child) => {
        const tag = child.tagName.toLowerCase();
        const isHeading = /^h[1-6]$/.test(tag);
        blocks.push({
          keepWithNext: isHeading,
          html: `<div style="margin-bottom:6px;line-height:1.55;font-size:13pt;color:#0f172a;">${child.outerHTML}</div>`,
        });
      });
    } else {
      blocks.push({
        html: `<div style="line-height:1.55;font-size:13pt;color:#0f172a;">${parsedDoc.body.innerHTML}</div>`,
      });
    }
  } else if (plainTextFallback?.trim()) {
    plainTextFallback
      .split(/\n{2,}/)
      .filter((p) => p.trim())
      .forEach((para) => {
        blocks.push({
          html: `<div style="margin-bottom:7px;line-height:1.55;font-size:13pt;color:#0f172a;">${renderMathToHtml(para)}</div>`,
        });
      });
  }

  const filename = `${toSafeFileSlug(title)}.pdf`;
  const footerText = `${title} • ${headerLines.footerAuthor}`;
  return { blocks, filename, footerText };
}

export async function exportFormattedHtmlToPdf(options: {
  title: string;
  subtitle?: string;
  htmlContent: string;
  plainTextFallback?: string;
  branding?: TeacherBranding;
}): Promise<void> {
  const { blocks, filename, footerText } = buildFormattedHtmlPdfBlocksAndMeta(options);
  await renderBlocksToPdf(blocks, filename, footerText, { fontStyle: 'times13pt' });
}

export async function generateFormattedHtmlPdfPreview(options: {
  title: string;
  subtitle?: string;
  htmlContent: string;
  plainTextFallback?: string;
  branding?: TeacherBranding;
}): Promise<PdfPreviewResult> {
  const { blocks, filename, footerText } = buildFormattedHtmlPdfBlocksAndMeta(options);
  const result = await renderBlocksToPdfCore(blocks, filename, footerText, {
    fontStyle: 'times13pt',
    saveToFile: false,
  });
  if (!result) throw new Error('Không thể khởi tạo bản xem trước PDF.');
  return result;
}




