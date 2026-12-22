import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
} from '@google/genai';
import type {
  GenerateContentParameters,
  GenerateContentResponse,
  LiveServerMessage,
} from '@google/genai';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveServerPort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const cliPort = Number(process.argv[portFlagIdx + 1]);
    if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
  }
  const envPort = Number(process.env.PORT);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}

const PORT = resolveServerPort();
const isProduction = process.env.NODE_ENV === 'production';

// Allowed free-tier models (strictly honoring user's choice to decline paid API key setup)
const ALLOWED_CHAT_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
]);

const TUTOR_SYSTEM_INSTRUCTION = `Bạn là Trợ lý Gia sư Toán 9, đồng hành cùng Hệ thống Kiến thức và Ôn luyện Toán 9 của Thầy Phạm Quang Hợp (Trường THCS & THPT Bình Sơn, An Giang).
Nguyên tắc trả lời:
1. Giải thích ngắn gọn, rõ ràng, chuẩn xác theo chương trình môn Toán 9 - Kết nối tri thức với cuộc sống (Phương trình và hệ hai phương trình bậc nhất hai ẩn, Phương trình và bất phương trình bậc nhất một ẩn, Căn bậc hai và căn bậc ba, Hệ thức lượng trong tam giác vuông, Đường tròn, Hàm số y = ax² và Phương trình bậc hai một ẩn, Tần số và tần số tương đối, Xác suất của biến cố, Đường tròn ngoại tiếp và nội tiếp, Hình trụ - Hình nón - Hình cầu).
2. Luôn trình bày công thức toán học bằng cú pháp LaTeX chuẩn để hiển thị sắc nét bằng KaTeX:
   - Công thức trong dòng đặt trong $...$ (ví dụ: $x^2 - 5x + 6 = 0$, $\\sqrt{x - 1}$).
   - Các bước biến đổi quan trọng, phân số lớn, hệ phương trình đặt trên dòng riêng trong $$...$$ (ví dụ dùng \\begin{aligned}...\\end{aligned} hoặc \\begin{cases}...\\end{cases}).
   - Tuyệt đối không đặt công thức LaTeX bên trong dấu nháy ngược (\`...\`) hay khối mã \`\`\`latex.
3. Trình bày mạch lạc bằng tiêu đề ngắn, các bước đánh số (1., 2., 3.) và nêu rõ công thức áp dụng cùng lưu ý sai lầm thường gặp.`;

function createGenAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Thiếu cấu hình GEMINI_API_KEY trên máy chủ.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

const FRIENDLY_BUSY_VI_MSG =
  'Hệ thống AI đang bận, vui lòng đợi vài giây rồi thử lại nhé!';

const sleepMs = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isTransientOrOverloadError(err: unknown): boolean {
  if (!err) return false;
  const errObj = err as {
    status?: number;
    statusCode?: number;
    code?: number | string;
    message?: string;
  };
  const status = Number(errObj.status || errObj.statusCode || errObj.code || 0);
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('unavailable') ||
    msg.includes('resource_exhausted') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('rate limit') ||
    msg.includes('quota') ||
    msg.includes('temporarily') ||
    msg.includes('timeout') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed') ||
    msg.includes('internal error')
  );
}

function buildFriendlyGeminiError(
  err: unknown,
  customBusyMsg = FRIENDLY_BUSY_VI_MSG
): { status: number; message: string } {
  if (isTransientOrOverloadError(err)) {
    return { status: 503, message: customBusyMsg };
  }
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();

  if (
    lower.includes('gemini_api_key') ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('api key not valid') ||
    lower.includes('403') ||
    lower.includes('401')
  ) {
    return {
      status: 503,
      message:
        'Dịch vụ AI chưa sẵn sàng cấu hình khóa truy cập. Vui lòng kiểm tra GEMINI_API_KEY trong Settings > Secrets.',
    };
  }

  // Strip raw JSON / English SDK messages so students and teachers never see technical payloads
  const trimmed = raw.trim();
  const hasTechnicalEnglishMarker =
    !trimmed ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[') ||
    lower.includes('"error"') ||
    lower.includes('"status":') ||
    lower.includes('"code":') ||
    lower.includes('googleapis') ||
    lower.includes('generatecontent') ||
    lower.includes('unavailable') ||
    lower.includes('resource_exhausted') ||
    lower.includes('deadline_exceeded') ||
    lower.includes('permission_denied') ||
    lower.includes('invalid_argument') ||
    lower.includes('rate limit') ||
    lower.includes('econn') ||
    lower.includes('socket') ||
    lower.includes('syntaxerror') ||
    lower.includes('unexpected token') ||
    lower.includes('failed to fetch');

  if (hasTechnicalEnglishMarker) {
    return {
      status: 503,
      message: customBusyMsg,
    };
  }

  return { status: 500, message: trimmed };
}

async function generateContentWithRetryAndFallback(params: {
  ai: GoogleGenAI;
  primaryModel: string;
  fallbackModel?: string;
  buildRequest: (model: string) => GenerateContentParameters;
  hasUsableOutput?: (response: GenerateContentResponse) => boolean;
  routeLabel: string;
}): Promise<{ response: GenerateContentResponse; modelUsed: string }> {
  const {
    ai,
    primaryModel,
    fallbackModel,
    buildRequest,
    hasUsableOutput,
    routeLabel,
  } = params;

  const thirdModel =
    fallbackModel && fallbackModel !== primaryModel ? fallbackModel : primaryModel;

  // Initial try + max 2 retries (retry 1 on primary, retry 2 on lighter fallback model)
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: primaryModel, delayMs: 0 },
    { model: primaryModel, delayMs: 700 },
    { model: thirdModel, delayMs: 1000 },
  ];

  let lastError: unknown = null;

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    if (attempt.delayMs > 0) {
      await sleepMs(attempt.delayMs);
    }
    try {
      const response = await ai.models.generateContent(buildRequest(attempt.model));
      if (!hasUsableOutput || hasUsableOutput(response)) {
        return { response, modelUsed: attempt.model };
      }
      lastError = new Error('Empty model response');
      console.warn(
        `[${routeLabel}] Attempt ${i + 1} (${attempt.model}) returned empty usable output.`
      );
    } catch (err) {
      lastError = err;
      console.warn(
        `[${routeLabel}] Attempt ${i + 1} (${attempt.model}) failed:`,
        err instanceof Error ? err.message : err
      );
      if (!isTransientOrOverloadError(err)) {
        throw err;
      }
    }
  }

  throw lastError || new Error(FRIENDLY_BUSY_VI_MSG);
}

// =============================================================================
// Local File Importer & AI Question Extractor
// =============================================================================

const MAX_IMPORT_SOURCES = 6;
const MAX_DOWNLOAD_BYTES = 12 * 1024 * 1024; // 12 MB cap per document
const MAX_PDF_PAGES_PER_RUN = 20;

interface ExtractedSourcePayload {
  title: string;
  textContent?: string;
  inlineData?: { data: string; mimeType: string };
  rawPdfBuffer?: Buffer;
}

interface PdfChunkSlice {
  pageFrom: number;
  pageTo: number;
  totalPages: number;
  base64: string;
}

interface PdfChunkingResult {
  totalPages: number;
  startPage: number;
  effectiveEnd: number;
  cappedByMaxPages: boolean;
  outOfRange: boolean;
  chunks: PdfChunkSlice[];
}

async function splitPdfIntoPageChunks(
  pdfBuffer: Buffer,
  options: { fromPage?: number; toPage?: number; maxPagesPerRun?: number } = {}
): Promise<PdfChunkingResult> {
  const maxPages = options.maxPagesPerRun ?? MAX_PDF_PAGES_PER_RUN;
  let srcDoc: PDFDocument;
  try {
    srcDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
  } catch {
    throw new Error('Không thể phân tích cấu trúc trang của tệp PDF này (tệp có thể bị hỏng hoặc khóa mật khẩu).');
  }

  const totalPages = srcDoc.getPageCount();
  if (totalPages <= 0) {
    throw new Error('Tệp PDF không có trang nào để bóc tách.');
  }

  const hasFrom = typeof options.fromPage === 'number' && Number.isFinite(options.fromPage);
  const hasTo = typeof options.toPage === 'number' && Number.isFinite(options.toPage);

  if (hasFrom && (options.fromPage as number) > totalPages) {
    return {
      totalPages,
      startPage: options.fromPage as number,
      effectiveEnd: options.fromPage as number,
      cappedByMaxPages: false,
      outOfRange: true,
      chunks: [],
    };
  }

  const startPage = hasFrom ? Math.max(1, Math.floor(options.fromPage as number)) : 1;
  const requestedEnd = hasTo
    ? Math.min(totalPages, Math.max(startPage, Math.floor(options.toPage as number)))
    : totalPages;
  const effectiveEnd = Math.min(requestedEnd, startPage + maxPages - 1);
  const cappedByMaxPages = requestedEnd > effectiveEnd;
  const selectedSpan = effectiveEnd - startPage + 1;

  // Use 2 pages per chunk (or 3 when total selected span is exactly 3) for complete formula/answer extraction
  const chunkSize = selectedSpan === 3 ? 3 : 2;
  const chunks: PdfChunkSlice[] = [];

  if (startPage === 1 && effectiveEnd === totalPages && totalPages <= chunkSize) {
    chunks.push({
      pageFrom: 1,
      pageTo: totalPages,
      totalPages,
      base64: pdfBuffer.toString('base64'),
    });
    return {
      totalPages,
      startPage,
      effectiveEnd,
      cappedByMaxPages,
      outOfRange: false,
      chunks,
    };
  }

  for (let p = startPage; p <= effectiveEnd; p += chunkSize) {
    const chunkEnd = Math.min(effectiveEnd, p + chunkSize - 1);
    const chunkDoc = await PDFDocument.create();
    const pageIndices: number[] = [];
    for (let idx = p; idx <= chunkEnd; idx++) {
      pageIndices.push(idx - 1);
    }
    const copiedPages = await chunkDoc.copyPages(srcDoc, pageIndices);
    copiedPages.forEach((page) => chunkDoc.addPage(page));
    const chunkBytes = await chunkDoc.save();
    chunks.push({
      pageFrom: p,
      pageTo: chunkEnd,
      totalPages,
      base64: Buffer.from(chunkBytes).toString('base64'),
    });
  }

  return {
    totalPages,
    startPage,
    effectiveEnd,
    cappedByMaxPages,
    outOfRange: false,
    chunks,
  };
}

interface SimpleXmlNode {
  localName: string;
  attrs: Record<string, string>;
  children: SimpleXmlNode[];
  text: string;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function parseSimpleXml(xml: string): SimpleXmlNode {
  const root: SimpleXmlNode = { localName: 'root', attrs: {}, children: [], text: '' };
  const stack: SimpleXmlNode[] = [root];
  const tokenRegex = /<([^>]+)>|([^<]+)/g;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(xml)) !== null) {
    if (match[2]) {
      const parent = stack[stack.length - 1];
      if (parent) {
        parent.text += decodeXmlEntities(match[2]);
      }
      continue;
    }

    const tagContent = match[1].trim();
    if (!tagContent || tagContent.startsWith('?') || tagContent.startsWith('!')) {
      continue;
    }

    if (tagContent.startsWith('/')) {
      if (stack.length > 1) stack.pop();
      continue;
    }

    const selfClosing = tagContent.endsWith('/');
    const body = selfClosing ? tagContent.slice(0, -1).trim() : tagContent;
    const spaceIdx = body.search(/[\s\r\n]/);
    const fullName = spaceIdx === -1 ? body : body.slice(0, spaceIdx);
    const localName = fullName.includes(':') ? fullName.split(':').pop() || fullName : fullName;

    const attrs: Record<string, string> = {};
    if (spaceIdx !== -1) {
      const attrPart = body.slice(spaceIdx + 1);
      const attrRegex = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
      let am: RegExpExecArray | null;
      while ((am = attrRegex.exec(attrPart)) !== null) {
        const key = am[1].includes(':') ? am[1].split(':').pop() || am[1] : am[1];
        attrs[key] = decodeXmlEntities(am[2] ?? am[3] ?? '');
      }
    }

    const node: SimpleXmlNode = { localName, attrs, children: [], text: '' };
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) {
      stack.push(node);
    }
  }

  return root;
}

function xmlChild(node: SimpleXmlNode | undefined, localName: string): SimpleXmlNode | undefined {
  return node?.children.find((c) => c.localName === localName);
}

function xmlChildren(node: SimpleXmlNode | undefined, localName: string): SimpleXmlNode[] {
  return node?.children.filter((c) => c.localName === localName) || [];
}

function xmlFirstDesc(node: SimpleXmlNode | undefined, localName: string): SimpleXmlNode | undefined {
  if (!node) return undefined;
  for (const ch of node.children) {
    if (ch.localName === localName) return ch;
    const found = xmlFirstDesc(ch, localName);
    if (found) return found;
  }
  return undefined;
}

const SERVER_UNICODE_MATH_MAP: Record<string, string> = {
  '≤': '\\le ',
  '≥': '\\ge ',
  '≠': '\\ne ',
  '±': '\\pm ',
  '×': '\\times ',
  '·': '\\cdot ',
  '÷': '\\div ',
  '∞': '\\infty ',
  '∈': '\\in ',
  '∉': '\\notin ',
  '⊂': '\\subset ',
  '⊆': '\\subseteq ',
  '∪': '\\cup ',
  '∩': '\\cap ',
  '∅': '\\emptyset ',
  '∀': '\\forall ',
  '∃': '\\exists ',
  '⇒': '\\Rightarrow ',
  '⇔': '\\Leftrightarrow ',
  '→': '\\to ',
  '≈': '\\approx ',
  '⊥': '\\perp ',
  '∥': '\\parallel ',
  '△': '\\triangle ',
  '°': '^\\circ ',
  'ℝ': '\\mathbb{R}',
  'ℤ': '\\mathbb{Z}',
  'ℕ': '\\mathbb{N}',
  'ℚ': '\\mathbb{Q}',
  'π': '\\pi ',
  'α': '\\alpha ',
  'β': '\\beta ',
  'γ': '\\gamma ',
  'Δ': '\\Delta ',
  '−': '-',
};

function mapServerMathSymbols(s: string): string {
  let out = s;
  for (const [k, v] of Object.entries(SERVER_UNICODE_MATH_MAP)) {
    if (out.includes(k)) out = out.split(k).join(v);
  }
  return out;
}

function serverOmmlChildrenToLatex(node: SimpleXmlNode | undefined): string {
  if (!node) return '';
  return node.children.map((ch) => serverOmmlNodeToLatex(ch)).join('');
}

function serverOmmlNodeToLatex(node: SimpleXmlNode): string {
  const n = node.localName;
  if (
    n === 'rPr' || n === 'ctrlPr' || n === 'fPr' || n === 'dPr' || n === 'radPr' ||
    n === 'naryPr' || n === 'accPr' || n === 'groupChrPr' || n === 'barPr' ||
    n === 'mPr' || n === 'sSupPr' || n === 'sSubPr' || n === 'sSubSupPr'
  ) {
    return '';
  }
  if (n === 'oMathPara') {
    const maths = xmlChildren(node, 'oMath');
    return maths.length > 0 ? maths.map((m) => serverOmmlNodeToLatex(m)).join(' ') : serverOmmlChildrenToLatex(node);
  }
  if (n === 'oMath') return serverOmmlChildrenToLatex(node);
  if (n === 'r') {
    return xmlChildren(node, 't')
      .map((t) => mapServerMathSymbols(t.text))
      .join('');
  }
  if (n === 't') return mapServerMathSymbols(node.text);
  if (n === 'f') {
    const num = serverOmmlChildrenToLatex(xmlChild(node, 'num')).trim();
    const den = serverOmmlChildrenToLatex(xmlChild(node, 'den')).trim();
    return `\\frac{${num}}{${den}}`;
  }
  if (n === 'rad') {
    const deg = serverOmmlChildrenToLatex(xmlChild(node, 'deg')).trim();
    const base = serverOmmlChildrenToLatex(xmlChild(node, 'e')).trim();
    const degHide = xmlChild(xmlChild(node, 'radPr'), 'degHide');
    if (deg && degHide?.attrs.val !== '1') return `\\sqrt[${deg}]{${base}}`;
    return `\\sqrt{${base}}`;
  }
  if (n === 'sSup') {
    const base = serverOmmlChildrenToLatex(xmlChild(node, 'e')).trim();
    const sup = serverOmmlChildrenToLatex(xmlChild(node, 'sup')).trim();
    return `${base}^{${sup}}`;
  }
  if (n === 'sSub') {
    const base = serverOmmlChildrenToLatex(xmlChild(node, 'e')).trim();
    const sub = serverOmmlChildrenToLatex(xmlChild(node, 'sub')).trim();
    return `${base}_{${sub}}`;
  }
  if (n === 'sSubSup') {
    const base = serverOmmlChildrenToLatex(xmlChild(node, 'e')).trim();
    const sub = serverOmmlChildrenToLatex(xmlChild(node, 'sub')).trim();
    const sup = serverOmmlChildrenToLatex(xmlChild(node, 'sup')).trim();
    return `${base}_{${sub}}^{${sup}}`;
  }
  if (n === 'd') {
    const dPr = xmlChild(node, 'dPr');
    const begEl = xmlChild(dPr, 'begChr');
    const endEl = xmlChild(dPr, 'endChr');
    const beg = begEl ? begEl.attrs.val ?? '' : '(';
    const end = endEl ? endEl.attrs.val ?? '' : ')';
    const items = xmlChildren(node, 'e').map((e) => serverOmmlChildrenToLatex(e).trim());
    const open = beg === '{' ? '\\{' : beg || '.';
    const close = end === '}' ? '\\}' : end || '.';
    if (open === '\\{' && close === '.' && items.length === 1 && items[0].includes('\\\\')) {
      return `\\begin{cases} ${items[0]} \\end{cases}`;
    }
    return `\\left${open}${items.join(', ')}\\right${close}`;
  }
  if (n === 'acc') {
    const chr = xmlChild(xmlChild(node, 'accPr'), 'chr')?.attrs.val || '';
    const base = serverOmmlChildrenToLatex(xmlChild(node, 'e')).trim();
    if (chr === '⃗' || chr === '→' || chr === '\u20D7') return `\\overrightarrow{${base}}`;
    if (chr === '^' || chr === '̂') return `\\widehat{${base}}`;
    return `\\overline{${base}}`;
  }
  if (n === 'groupChr') {
    const chr = xmlChild(xmlChild(node, 'groupChrPr'), 'chr')?.attrs.val || '';
    const base = serverOmmlChildrenToLatex(xmlChild(node, 'e')).trim();
    if (chr === '→' || chr === '⃗') return `\\overrightarrow{${base}}`;
    if (chr === '←') return `\\overleftarrow{${base}}`;
    return `\\overline{${base}}`;
  }
  if (n === 'bar') return `\\overline{${serverOmmlChildrenToLatex(xmlChild(node, 'e')).trim()}}`;
  if (n === 'nary') {
    const chr = xmlChild(xmlChild(node, 'naryPr'), 'chr')?.attrs.val || '∑';
    const op = chr === '∫' ? '\\int' : chr === '∏' ? '\\prod' : '\\sum';
    const sub = serverOmmlChildrenToLatex(xmlChild(node, 'sub')).trim();
    const sup = serverOmmlChildrenToLatex(xmlChild(node, 'sup')).trim();
    const e = serverOmmlChildrenToLatex(xmlChild(node, 'e')).trim();
    return `${op}${sub ? `_{${sub}}` : ''}${sup ? `^{${sup}}` : ''} ${e}`.trim();
  }
  if (n === 'func') {
    return `${serverOmmlChildrenToLatex(xmlChild(node, 'fName')).trim()}(${serverOmmlChildrenToLatex(xmlChild(node, 'e')).trim()})`;
  }
  if (n === 'm') {
    const rows = xmlChildren(node, 'mr').map((mr) =>
      xmlChildren(mr, 'e').map((e) => serverOmmlChildrenToLatex(e).trim()).join(' & ')
    );
    return `\\begin{matrix} ${rows.join(' \\\\ ')} \\end{matrix}`;
  }
  if (n === 'eqArr') {
    const rows = xmlChildren(node, 'e').map((e) => serverOmmlChildrenToLatex(e).trim()).filter(Boolean);
    return rows.join(' \\\\ ');
  }
  return serverOmmlChildrenToLatex(node);
}

function escapeServerHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function serverWordParagraphToText(pNode: SimpleXmlNode): string {
  let out = '';
  const walk = (node: SimpleXmlNode) => {
    for (const ch of node.children) {
      if (ch.localName === 'oMathPara' || ch.localName === 'oMath') {
        const tex = serverOmmlNodeToLatex(ch).trim();
        if (tex) out += `$${tex}$`;
        continue;
      }
      if (ch.localName === 'r') {
        const rPr = xmlChild(ch, 'rPr');
        const vertAlign = xmlChild(rPr, 'vertAlign')?.attrs.val || '';
        const isBold = Boolean(xmlChild(rPr, 'b')) && xmlChild(rPr, 'b')?.attrs.val !== '0';
        const isUnder = Boolean(xmlChild(rPr, 'u')) && xmlChild(rPr, 'u')?.attrs.val !== 'none';
        const colorVal = (xmlChild(rPr, 'color')?.attrs.val || '').toUpperCase();
        const hasColor = Boolean(colorVal && colorVal !== 'AUTO' && colorVal !== '000000');

        let runTxt = '';
        for (const rChild of ch.children) {
          if (rChild.localName === 't') runTxt += rChild.text;
          else if (rChild.localName === 'tab') runTxt += ' ';
          else if (rChild.localName === 'br') runTxt += '\n';
        }
        if (!runTxt) continue;

        if (vertAlign === 'superscript') {
          runTxt = `$^{${runTxt.trim()}}$`;
        } else if (vertAlign === 'subscript') {
          runTxt = `$_{${runTxt.trim()}}$`;
        } else {
          runTxt = escapeServerHtml(runTxt);
          if (hasColor) runTxt = `<span style="color:#${colorVal}">${runTxt}</span>`;
          if (isUnder) runTxt = `<u>${runTxt}</u>`;
          if (isBold) runTxt = `<strong>${runTxt}</strong>`;
        }
        out += runTxt;
        continue;
      }
      if (ch.localName === 'hyperlink' || ch.localName === 'ins' || ch.localName === 'smartTag') {
        walk(ch);
      }
    }
  };
  walk(pNode);
  return out.replace(/\$\$+/g, (m) => (m.length > 2 ? ' ' : m)).trim();
}

async function extractDocxRichTextWithMath(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const docEntry = zip.file('word/document.xml');
  if (!docEntry) return '';
  const xmlStr = await docEntry.async('string');
  const root = parseSimpleXml(xmlStr);
  const body = xmlFirstDesc(root, 'body');
  if (!body) return '';

  const lines: string[] = [];
  for (const child of body.children) {
    if (child.localName === 'p') {
      const line = serverWordParagraphToText(child);
      if (line) lines.push(line);
    } else if (child.localName === 'tbl') {
      for (const tr of xmlChildren(child, 'tr')) {
        const cells = xmlChildren(tr, 'tc')
          .map((tc) => xmlChildren(tc, 'p').map(serverWordParagraphToText).filter(Boolean).join(' '))
          .filter(Boolean);
        if (cells.length > 0) lines.push(cells.join(' | '));
      }
    }
  }
  return lines.join('\n').trim();
}

async function decodeBufferToPayload(
  buffer: Buffer,
  mimeHint: string,
  title: string
): Promise<ExtractedSourcePayload> {
  const lowerTitle = title.toLowerCase();
  const lowerMime = mimeHint.toLowerCase();
  const isPdf =
    lowerMime.includes('application/pdf') ||
    lowerTitle.endsWith('.pdf') ||
    buffer.subarray(0, 5).toString('ascii') === '%PDF-';

  if (isPdf) {
    return {
      title,
      rawPdfBuffer: buffer,
      inlineData: {
        data: buffer.toString('base64'),
        mimeType: 'application/pdf',
      },
    };
  }

  const isDocx =
    lowerMime.includes('wordprocessingml.document') ||
    lowerTitle.endsWith('.docx') ||
    (buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04);

  if (isDocx) {
    try {
      // First extract directly from word/document.xml so OMML equations (<m:oMath>) and superscripts are never lost
      const ommlRichText = await extractDocxRichTextWithMath(buffer).catch(() => '');
      if (ommlRichText && ommlRichText.length >= 20) {
        return {
          title,
          textContent: ommlRichText.slice(0, 120000),
        };
      }

      // Preserve bold/underline/color HTML cues so Gemini can recognize marked correct answers in Word files
      const htmlResult = await mammoth.convertToHtml({ buffer });
      const htmlText = (htmlResult.value || '')
        .replace(/<\/(p|li|tr|h[1-6]|div)>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<t[dh][^>]*>/gi, ' | ')
        .replace(/<(?!\/?(strong|b|u|em|sub|sup|span)\b)[^>]+>/gi, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

      if (htmlText) {
        return {
          title,
          textContent: htmlText.slice(0, 120000),
        };
      }

      const rawResult = await mammoth.extractRawText({ buffer });
      const text = (rawResult.value || '').trim();
      if (!text) {
        throw new Error('Không đọc được văn bản từ tệp Word (.docx).');
      }
      return {
        title,
        textContent: text.slice(0, 120000),
      };
    } catch {
      throw new Error(
        `Tệp "${title}" không đọc được định dạng Word (.docx). Hãy kiểm tra tệp có bị hỏng hoặc lưu dưới dạng .docx / .pdf.`
      );
    }
  }

  if (
    lowerMime.startsWith('image/png') ||
    lowerMime.startsWith('image/jpeg') ||
    lowerMime.startsWith('image/webp') ||
    /\.(png|jpe?g|webp)$/i.test(lowerTitle)
  ) {
    const mimeType = lowerMime.includes('png') || lowerTitle.endsWith('.png')
      ? 'image/png'
      : lowerMime.includes('webp') || lowerTitle.endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg';
    return {
      title,
      inlineData: {
        data: buffer.toString('base64'),
        mimeType,
      },
    };
  }

  // Plain text / CSV / Markdown
  const text = buffer.toString('utf8').replace(/^\uFEFF/, '').trim();
  if (!text) {
    throw new Error(`Tệp "${title}" không có nội dung văn bản.`);
  }
  return {
    title,
    textContent: text.slice(0, 60000),
  };
}

const QUESTION_EXTRACTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      description:
        'Danh sách ĐẦY ĐỦ TẤT CẢ các câu hỏi trích xuất tuần tự từ trang đầu tiên đến trang cuối cùng của tài liệu. Không dừng lại ở 1-2 câu ví dụ.',
      items: {
        type: Type.OBJECT,
        properties: {
          questionNumber: {
            type: Type.STRING,
            description: 'Số thứ tự câu hỏi gốc trong tài liệu (ví dụ: "Câu 1", "Câu 2", "Bài 1").',
          },
          type: {
            type: Type.STRING,
            enum: ['mcq', 'true_false', 'short_answer', 'essay'],
            description: 'Dạng câu hỏi: mcq, true_false, short_answer hoặc essay.',
          },
          difficulty: {
            type: Type.STRING,
            enum: ['NB', 'TH', 'VD', 'VDC'],
            description: 'Mức độ nhận thức: NB, TH, VD hoặc VDC.',
          },
          prompt: {
            type: Type.STRING,
            description:
              'Nội dung đề bài đầy đủ của câu hỏi (bao gồm dữ kiện từ bảng biểu hoặc mô tả số liệu hình vẽ nếu có), công thức bọc trong $...$ hoặc $$...$$.',
          },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Đủ 4 phương án A, B, C, D cho câu mcq theo dạng "A. ...", "B. ...", "C. ...", "D. ...".',
          },
          answerSource: {
            type: Type.STRING,
            enum: ['marked_in_doc', 'answer_table_end', 'ai_solved'],
            description:
              'marked_in_doc (có gạch chân/in đậm/tô màu/khoanh tròn), answer_table_end (tra từ bảng đáp án/hướng dẫn giải cuối file), hoặc ai_solved (chưa có đáp án sẵn nên AI tự giải nháp để chọn).',
          },
          explanation: {
            type: Type.STRING,
            description:
              'Giải nháp từng bước và kiểm tra chéo đáp án (nêu rõ nếu đối chiếu từ gạch chân/in đậm/tô đỏ/bảng đáp án cuối file, hoặc trình bày lời giải chi tiết để chứng minh đáp án đúng về mặt toán học).',
          },
          correctOptionIndex: {
            type: Type.INTEGER,
            description:
              'Chỉ số nguyên 0, 1, 2 hoặc 3 tương ứng A, B, C, D cho câu mcq; bắt buộc khớp 100% với kết quả đã kiểm tra trong explanation.',
          },
          tfStatements: {
            type: Type.ARRAY,
            description: 'Đúng 4 mệnh đề cho câu true_false.',
            items: {
              type: Type.OBJECT,
              properties: {
                statement: { type: Type.STRING },
                explanation: { type: Type.STRING },
                isCorrect: { type: Type.BOOLEAN },
              },
              required: ['statement', 'isCorrect'],
            },
          },
          shortAnswerKey: {
            type: Type.STRING,
            description: 'Đáp số ngắn gọn chuẩn xác cho câu short_answer (ví dụ "12", "-3/4", "4.5").',
          },
          essaySolution: {
            type: Type.STRING,
            description: 'Lời giải tự luận đầy đủ từng bước cho câu essay.',
          },
        },
        required: ['type', 'difficulty', 'prompt', 'explanation'],
      },
    },
  },
  required: ['questions'],
};

function parseExtractedQuestionsJson(rawJsonText: string): Array<Record<string, unknown>> {
  const cleaned = rawJsonText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as { questions?: unknown };
    if (Array.isArray(parsed?.questions)) {
      return parsed.questions.filter(
        (q): q is Record<string, unknown> => Boolean(q && typeof q === 'object')
      );
    }
  } catch {
    // Fall through to truncated-array recovery below
  }

  // Recover complete question objects if output approached token cap and cut off mid-item
  const questionsKeyIdx = cleaned.indexOf('"questions"');
  const arrayStart = questionsKeyIdx >= 0 ? cleaned.indexOf('[', questionsKeyIdx) : cleaned.indexOf('[');
  if (arrayStart < 0) {
    throw new Error('Dữ liệu JSON AI trả về không đúng định dạng danh sách câu hỏi.');
  }

  const recovered: Array<Record<string, unknown>> = [];
  let inString = false;
  let escaped = false;
  let depth = 0;
  let objectStart = -1;

  for (let i = arrayStart + 1; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === '{') {
      if (depth === 0) objectStart = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && objectStart >= 0) {
        const candidateSlice = cleaned.slice(objectStart, i + 1);
        try {
          const obj = JSON.parse(candidateSlice) as Record<string, unknown>;
          if (obj && typeof obj === 'object' && typeof obj.prompt === 'string') {
            recovered.push(obj);
          }
        } catch {
          // ignore incomplete object
        }
        objectStart = -1;
      }
    }
  }

  if (recovered.length === 0) {
    throw new Error('Không phân tích được danh sách câu hỏi từ phản hồi AI.');
  }
  return recovered;
}

const QUESTION_EXTRACTOR_SYSTEM_INSTRUCTION = `Bạn là chuyên gia biên soạn, thị giác tài liệu và số hóa đề thi Toán 9 THCS chuẩn chương trình GDPT 2018 (bộ sách Kết nối tri thức với cuộc sống).
Nhiệm vụ: Đọc trực tiếp từng trang tài liệu (bao gồm PDF đa phương thức với công thức, hình vẽ, bảng biểu) và trích xuất ĐẦY ĐỦ TOÀN BỘ các câu hỏi Toán học thành JSON chuẩn.

QUY TẮC BẮT BUỘC:
1. QUÉT TOÀN BỘ TỪ TRANG ĐẦU ĐẾN TRANG CUỐI:
   - Phải đọc tuần tự hết mọi trang từ trang 1 đến trang cuối cùng của tài liệu.
   - Trích xuất TOÀN BỘ các câu hỏi có trong tài liệu (tối đa 40 câu), tuyệt đối KHÔNG tự ý dừng lại ở 1–2 câu ví dụ hay tóm tắt bỏ sót các câu ở giữa hoặc các trang sau.
2. ĐỌC CHÍNH XÁC CÔNG THỨC, BẢNG BIỂU, HÌNH VẼ:
   - Đọc trực tiếp bằng thị giác mọi biểu thức toán, phân số, căn thức, phương trình, hệ phương trình, bảng tần số/tần số tương đối, số liệu trên đồ thị/hình vẽ và chuyển chuẩn sang KaTeX ($...$ inline, $$...$$ block).
3. KIỂM TRA CHÉO ĐÁP ÁN 2 LỚP:
   - Lớp 1 (Đáp án có sẵn): Quan sát kỹ phương án được gạch chân, in đậm, tô đỏ/tô màu, khoanh tròn, đánh dấu *, hoặc tra cứu Bảng đáp án / Hướng dẫn giải ở cuối tài liệu theo đúng số câu. Nếu tài liệu có đáp án gốc, BẮT BUỘC chọn đúng đáp án đó.
   - Lớp 2 (Tự giải nháp khi chưa có đáp án): Nếu đề chưa đánh dấu đáp án và không có bảng đáp án cuối file, BẮT BUỘC tự giải nháp cẩn thận từng bước trong trường "explanation" TRƯỚC rồi mới chốt chỉ số correctOptionIndex (0=A, 1=B, 2=C, 3=D), isCorrect hay shortAnswerKey khớp 100% với lời giải. Tuyệt đối không mặc định chọn A (0).
4. PHÂN LOẠI ĐÚNG 4 DẠNG CÂU HỎI:
   - "mcq": Trắc nghiệm 4 phương án A, B, C, D ("A. ...", "B. ...", "C. ...", "D. ...") và "correctOptionIndex" (0..3).
   - "true_false": Trắc nghiệm Đúng/Sai gồm ĐÚNG 4 mệnh đề trong "tfStatements". Tôn trọng đáp án đúng/sai theo tài liệu hoặc tính toán toán học chuẩn xác.
   - "short_answer": Câu hỏi trả lời ngắn / điền số với "shortAnswerKey" (ví dụ "12", "-3/4", "4.5").
   - "essay": Câu hỏi tự luận với "essaySolution" giải chi tiết từng bước.
5. Mức độ nhận thức "difficulty": Chọn "NB", "TH", "VD" hoặc "VDC".`;

const STUDY_GUIDE_EXTRACTOR_SYSTEM_INSTRUCTION = `Bạn là chuyên gia thị giác tài liệu và số hóa Đề cương ôn tập Toán 9 THCS chuẩn chương trình GDPT 2018.
Nhiệm vụ: Quét ĐẦY ĐỦ từ trang đầu tiên đến trang cuối cùng của Đề cương (đọc trực tiếp PDF đa phương thức gồm công thức, hình vẽ, bảng biểu, chữ gạch chân/in đậm/tô màu) và bóc tách TOÀN BỘ từng câu hỏi kèm đáp án chính xác thành JSON để giáo viên rút đề & trộn nhiều mã đề.

QUY TẮC BẮT BUỘC:
1. TRÍCH XUẤT ĐẦY ĐỦ 100% CÂU HỎI (KHÔNG DỪNG SỚM):
   - Quét liên tục từ trang 1 đến trang cuối cùng của toàn bộ tài liệu đính kèm.
   - Trích xuất TOÀN BỘ mọi câu hỏi tìm thấy (tối đa 80 câu mỗi lượt), tuyệt đối KHÔNG tự ý dừng lại ở 1–2 câu ví dụ đầu tiên.
   - Giữ nguyên nội dung câu hỏi, số liệu và dữ kiện hình vẽ/bảng biểu từ đề cương gốc.
2. KIỂM TRA CHÉO ĐÁP ÁN CHÍNH XÁC TUYỆT ĐỐI:
   - Bước A (Tìm đáp án trong đề cương): Kiểm tra kỹ các dấu hiệu trực quan trên trang như gạch chân, in đậm, tô màu đỏ/xanh, khoanh tròn, hoặc tra cứu Bảng đáp án / Phần lời giải ở cuối đề cương theo đúng số thứ tự câu. Nếu đề cương đã có đáp án thì lấy đúng 100% đáp án đó.
   - Bước B (Giải nháp kiểm chứng): Nếu câu hỏi chưa có đáp án sẵn (hoặc chưa đánh dấu), BẮT BUỘC tự giải nháp cẩn thận từng bước trong trường "explanation" TRƯỚC, kiểm tra kỹ phép tính rồi mới gán "correctOptionIndex" (0=A, 1=B, 2=C, 3=D), "tfStatements[].isCorrect" hay "shortAnswerKey" khớp hoàn toàn với kết quả tính toán. Tuyệt đối không đoán bừa hoặc mặc định gán 0.
3. PHÂN LOẠI ĐÚNG 4 DẠNG CÂU HỎI:
   - "mcq": Đủ 4 phương án trong "options" ("A. ...", "B. ...", "C. ...", "D. ...") và "correctOptionIndex" là số nguyên 0..3.
   - "true_false": Đúng 4 mệnh đề trong "tfStatements" (KHÔNG ghi tiền tố a), b), c), d) vào đầu statement để hệ thống tự đánh nhãn khi trộn mã đề).
   - "short_answer": BẮT BUỘC có "shortAnswerKey" là đáp số ngắn gọn chuẩn xác.
   - "essay": BẮT BUỘC có "essaySolution" trình bày lời giải chi tiết từng bước.
4. CÔNG THỨC TOÁN HỌC KATEX: Mọi biểu thức, phân số, căn thức, phương trình, hệ phương trình, góc, đường tròn phải bọc bằng $...$ hoặc $$...$$.
5. MỨC ĐỘ NHẬN THỨC "difficulty": Chọn "NB", "TH", "VD" hoặc "VDC".`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // 1. Multi-turn Gemini Chatbot + Optional Google Search Grounding
  app.post('/api/gemini/chat', async (req, res) => {
    try {
      const { history, message, model, useSearch } = req.body as {
        history?: Array<{ role: 'user' | 'model'; text: string }>;
        message?: string;
        model?: string;
        useSearch?: boolean;
      };

      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Vui lòng nhập nội dung câu hỏi.' });
        return;
      }

      const selectedModel =
        useSearch
          ? 'gemini-4-hydrogen'
          : model && ALLOWED_CHAT_MODELS.has(model)
            ? model
            : 'gemini-4-hydrogen';

      const ai = createGenAIClient();

      const sanitizedHistory = Array.isArray(history)
        ? history
            .filter(
              (m) =>
                m &&
                (m.role === 'user' || m.role === 'model') &&
                typeof m.text === 'string' &&
                m.text.trim().length > 0
            )
            .slice(-20)
            .map((m) => ({
              role: m.role,
              parts: [{ text: m.text }],
            }))
        : [];

      const contents = [
        ...sanitizedHistory,
        { role: 'user' as const, parts: [{ text: message.trim() }] },
      ];

      const { response, modelUsed } = await generateContentWithRetryAndFallback({
        ai,
        primaryModel: selectedModel,
        fallbackModel:
          selectedModel === 'gemini-3.1-flash-lite'
            ? 'gemini-4-hydrogen'
            : 'gemini-3.1-flash-lite',
        routeLabel: 'gemini/chat',
        buildRequest: (modelName) => {
          const reqConfig: Record<string, unknown> = {
            systemInstruction: TUTOR_SYSTEM_INSTRUCTION,
          };
          if (useSearch && modelName === 'gemini-4-hydrogen') {
            reqConfig.tools = [{ googleSearch: {} }];
          }
          return {
            model: modelName,
            contents,
            config: reqConfig,
          };
        },
        hasUsableOutput: (r) => Boolean((r.text || '').trim()),
      });

      const text = response.text || 'Xin lỗi, tôi chưa tạo được câu trả lời phù hợp.';

      // Extract grounded web search sources if present
      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources: Array<{ title: string; uri: string }> = [];
      const seenUris = new Set<string>();

      for (const chunk of rawChunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (uri && !seenUris.has(uri)) {
          seenUris.add(uri);
          sources.push({
            title: title || uri,
            uri,
          });
        }
      }

      res.json({
        text,
        model: modelUsed,
        sources,
      });
    } catch (err) {
      console.error('Gemini chat error:', err);
      const friendly = buildFriendlyGeminiError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  // 2. Generate & Edit Math Images (using free-tier gemini-3.1-flash-lite-image)
  app.post('/api/gemini/image', async (req, res) => {
    try {
      const { prompt, imageBase64, mimeType, aspectRatio } = req.body as {
        prompt?: string;
        imageBase64?: string;
        mimeType?: string;
        aspectRatio?: string;
      };

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Vui lòng nhập mô tả hình ảnh cần tạo hoặc chỉnh sửa.' });
        return;
      }

      const validRatios = new Set(['1:1', '3:4', '4:3', '9:16', '16:9']);
      const ratio = aspectRatio && validRatios.has(aspectRatio) ? aspectRatio : '4:3';

      const ai = createGenAIClient();

      const parts: Array<
        | { text: string }
        | { inlineData: { data: string; mimeType: string } }
      > = [];

      if (imageBase64 && typeof imageBase64 === 'string' && imageBase64.length > 0) {
        parts.push({
          inlineData: {
            data: imageBase64,
            mimeType: mimeType || 'image/png',
          },
        });
      }

      parts.push({
        text: prompt.trim(),
      });

      const { response, modelUsed } = await generateContentWithRetryAndFallback({
        ai,
        primaryModel: 'gemini-3.1-flash-lite-image',
        routeLabel: 'gemini/image',
        buildRequest: (modelName) => ({
          model: modelName,
          contents: { parts },
          config: {
            imageConfig: {
              aspectRatio: ratio,
            },
          },
        }),
        hasUsableOutput: (r) =>
          Boolean(
            r.candidates?.[0]?.content?.parts?.some((p) => Boolean(p.inlineData?.data))
          ),
      });

      let imageDataUrl: string | null = null;
      let captionText = '';

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data && !imageDataUrl) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
        } else if (part.text) {
          captionText += part.text;
        }
      }

      if (!imageDataUrl) {
        res.status(422).json({
          error:
            captionText ||
            'Hệ thống AI chưa trả về được hình ảnh. Vui lòng thử diễn đạt mô tả chi tiết hơn nhé!',
        });
        return;
      }

      res.json({
        imageUrl: imageDataUrl,
        caption: captionText.trim(),
        model: modelUsed,
      });
    } catch (err) {
      console.error('Gemini image error:', err);
      const friendly = buildFriendlyGeminiError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  // 2.5. Teacher Automatic Question Bank Importer (Local Files -> Gemini AI JSON)
  app.post('/api/teacher/import-questions', async (req, res) => {
    const sourceSummaries: Array<{
      label: string;
      status: 'ok' | 'error';
      detail: string;
    }> = [];
    try {
      const {
        chapterId,
        chapterTitle,
        lessonId,
        lessonTitle,
        uploadedFiles,
        extractionNote,
        mode,
        fromPage,
        toPage,
        stream,
      } = req.body as {
        chapterId?: string;
        chapterTitle?: string;
        lessonId?: string;
        lessonTitle?: string;
        uploadedFiles?: Array<{
          name: string;
          mimeType: string;
          base64: string;
        }>;
        extractionNote?: string;
        mode?: 'question_bank' | 'study_guide';
        fromPage?: number | string | null;
        toPage?: number | string | null;
        stream?: boolean;
      };

      const parsedFrom =
        fromPage !== undefined && fromPage !== null && String(fromPage).trim() !== ''
          ? Number(fromPage)
          : undefined;
      const parsedTo =
        toPage !== undefined && toPage !== null && String(toPage).trim() !== ''
          ? Number(toPage)
          : undefined;

      if (parsedFrom !== undefined && (!Number.isFinite(parsedFrom) || parsedFrom < 1)) {
        res.status(400).json({ error: 'Số trang bắt đầu ("Từ trang") phải là số nguyên từ 1 trở lên.' });
        return;
      }
      if (parsedTo !== undefined && (!Number.isFinite(parsedTo) || parsedTo < 1)) {
        res.status(400).json({ error: 'Số trang kết thúc ("Đến trang") phải là số nguyên từ 1 trở lên.' });
        return;
      }
      if (
        parsedFrom !== undefined &&
        parsedTo !== undefined &&
        Math.floor(parsedFrom) > Math.floor(parsedTo)
      ) {
        res.status(400).json({ error: '"Từ trang" không được lớn hơn "Đến trang".' });
        return;
      }

      const safeFromPage = parsedFrom !== undefined ? Math.floor(parsedFrom) : undefined;
      const safeToPage = parsedTo !== undefined ? Math.floor(parsedTo) : undefined;
      const wantsStream = Boolean(stream);
      const isStudyGuideMode = mode === 'study_guide';
      const safeChapterId =
        typeof chapterId === 'string' && chapterId.trim()
          ? chapterId.trim().slice(0, 64)
          : isStudyGuideMode
            ? 'de-cuong'
            : 'chuong-1';
      const safeChapterTitle =
        typeof chapterTitle === 'string' && chapterTitle.trim()
          ? chapterTitle.trim().slice(0, 160)
          : isStudyGuideMode
            ? 'Đề cương ôn tập'
            : '';
      const safeLessonId =
        typeof lessonId === 'string' && lessonId.trim() && lessonId !== 'all'
          ? lessonId.trim().slice(0, 64)
          : undefined;
      const safeLessonTitle =
        typeof lessonTitle === 'string' ? lessonTitle.trim().slice(0, 160) : '';

      const rawUploadsAll = Array.isArray(uploadedFiles)
        ? uploadedFiles.filter(
            (f) =>
              f &&
              typeof f.name === 'string' &&
              typeof f.base64 === 'string' &&
              f.base64.length > 0
          )
        : [];

      if (rawUploadsAll.length === 0) {
        res.status(400).json({
          error:
            'Vui lòng chọn tải lên ít nhất 1 tệp từ máy (.pdf, .docx, .txt hoặc ảnh chụp đề).',
        });
        return;
      }

      if (rawUploadsAll.length > MAX_IMPORT_SOURCES) {
        res.status(400).json({
          error: `Mỗi lượt chỉ hỗ trợ tối đa ${MAX_IMPORT_SOURCES} tệp tài liệu tải lên.`,
        });
        return;
      }

      const rawUploads = rawUploadsAll.slice(0, MAX_IMPORT_SOURCES);
      const payloads: ExtractedSourcePayload[] = [];

      // Decode locally uploaded files
      for (const file of rawUploads) {
        const safeName = file.name.trim().slice(0, 180) || 'tai-lieu';
        try {
          const cleanedBase64 = file.base64.includes(',')
            ? file.base64.split(',').pop() || ''
            : file.base64;
          const buffer = Buffer.from(cleanedBase64, 'base64');
          if (buffer.byteLength === 0) {
            throw new Error('Tệp rỗng.');
          }
          if (buffer.byteLength > MAX_DOWNLOAD_BYTES) {
            throw new Error('Tệp vượt quá dung lượng tối đa 12 MB.');
          }
          const payload = await decodeBufferToPayload(buffer, file.mimeType || '', safeName);
          payloads.push(payload);
          sourceSummaries.push({
            label: safeName,
            status: 'ok',
            detail: payload.inlineData
              ? payload.inlineData.mimeType === 'application/pdf'
                ? 'Đã nạp PDF đa phương thức (đọc trực tiếp công thức, hình vẽ, bảng biểu)'
                : `Đã nạp tệp (${payload.inlineData.mimeType})`
              : `Đã tách văn bản (${payload.textContent?.length || 0} ký tự)`,
          });
        } catch (err) {
          sourceSummaries.push({
            label: safeName,
            status: 'error',
            detail: err instanceof Error ? err.message : 'Không thể đọc tệp tải lên.',
          });
        }
      }

      if (payloads.length === 0) {
        res.status(422).json({
          error:
            'Không thể đọc được nội dung từ các tệp đã tải lên. Vui lòng kiểm tra định dạng tệp (PDF, Word .docx, TXT hoặc ảnh PNG/JPG).',
          sourceSummaries,
        });
        return;
      }

      // Build extraction units (split every PDF into 2-3 page chunks via pdf-lib)
      interface ExtractionUnit {
        unitLabel: string;
        sourceTitle: string;
        pageFrom?: number;
        pageTo?: number;
        totalPages?: number;
        payloads: ExtractedSourcePayload[];
      }

      const units: ExtractionUnit[] = [];
      const nonPdfPayloads: ExtractedSourcePayload[] = [];
      let pdfOutOfRangeMessage: string | null = null;

      for (let pIdx = 0; pIdx < payloads.length; pIdx++) {
        const p = payloads[pIdx];
        if (p.rawPdfBuffer) {
          const splitResult = await splitPdfIntoPageChunks(p.rawPdfBuffer, {
            fromPage: safeFromPage,
            toPage: safeToPage,
            maxPagesPerRun: MAX_PDF_PAGES_PER_RUN,
          });

          const summaryIdx = sourceSummaries.findIndex(
            (s) => s.status === 'ok' && s.label === p.title
          );

          if (splitResult.outOfRange) {
            const msg = `Tệp "${p.title}" chỉ có ${splitResult.totalPages} trang (khoảng trang Từ trang ${safeFromPage} vượt quá số trang của tệp).`;
            pdfOutOfRangeMessage = msg;
            if (summaryIdx >= 0) {
              sourceSummaries[summaryIdx] = {
                ...sourceSummaries[summaryIdx],
                status: 'error',
                detail: msg,
              };
            }
            continue;
          }

          if (summaryIdx >= 0) {
            const capNote = splitResult.cappedByMaxPages
              ? ` • Giới hạn tối đa ${MAX_PDF_PAGES_PER_RUN} trang/lượt (tách tiếp từ trang ${splitResult.effectiveEnd + 1})`
              : '';
            sourceSummaries[summaryIdx] = {
              ...sourceSummaries[summaryIdx],
              detail: `PDF ${splitResult.totalPages} trang — quét trang ${splitResult.startPage}–${splitResult.effectiveEnd} (${splitResult.chunks.length} cụm trang)${capNote}`,
            };
          }

          for (const chunk of splitResult.chunks) {
            units.push({
              unitLabel: `${p.title} (trang ${chunk.pageFrom}–${chunk.pageTo}/${chunk.totalPages})`,
              sourceTitle: p.title,
              pageFrom: chunk.pageFrom,
              pageTo: chunk.pageTo,
              totalPages: chunk.totalPages,
              payloads: [
                {
                  title: `${p.title} — Trang ${chunk.pageFrom}–${chunk.pageTo}`,
                  inlineData: {
                    data: chunk.base64,
                    mimeType: 'application/pdf',
                  },
                },
              ],
            });
          }
        } else {
          nonPdfPayloads.push(p);
        }
      }

      if (nonPdfPayloads.length > 0) {
        units.push({
          unitLabel: nonPdfPayloads.map((p) => p.title).join(', ').slice(0, 140),
          sourceTitle: nonPdfPayloads.map((p) => p.title).join(', ').slice(0, 240),
          payloads: nonPdfPayloads,
        });
      }

      if (units.length === 0) {
        res.status(422).json({
          error:
            pdfOutOfRangeMessage ||
            'Không có trang PDF hoặc nội dung hợp lệ nào trong khoảng trang đã chọn.',
          sourceSummaries,
        });
        return;
      }

      const sendStreamEvent = (payload: Record<string, unknown>) => {
        if (!wantsStream || res.writableEnded || req.destroyed) return;
        res.write(`${JSON.stringify(payload)}\n`);
      };

      if (wantsStream) {
        res.status(200);
        res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders?.();
      }

      try {
        const ai = createGenAIClient();
        const optionLabels = ['A', 'B', 'C', 'D'];
        const validTypes = new Set(['mcq', 'true_false', 'short_answer', 'essay']);
        const validDiffs = new Set(['NB', 'TH', 'VD', 'VDC']);
        const nowTs = Date.now();
        const collectedQuestions: Array<Record<string, unknown>> = [];
        const seenPromptFingerprints = new Set<string>();
        let lastModelUsed = 'gemini-4-hydrogen';

        const normalizeFingerprint = (text: string) =>
          text
            .toLowerCase()
            .replace(/[\s\r\n]+/g, ' ')
            .replace(/^(câu|bài)\s*\d+\s*[:.)-]?\s*/i, '')
            .trim()
            .slice(0, 140);

        for (let uIdx = 0; uIdx < units.length; uIdx++) {
          const unit = units[uIdx];
          if (req.destroyed) break;

          sendStreamEvent({
            type: 'progress',
            currentChunk: uIdx + 1,
            totalChunks: units.length,
            pageFrom: unit.pageFrom,
            pageTo: unit.pageTo,
            totalPages: unit.totalPages,
            sourceLabel: unit.sourceTitle,
            extractedCount: collectedQuestions.length,
            sourceSummaries,
          });

          const parts: Array<
            | { text: string }
            | { inlineData: { data: string; mimeType: string } }
          > = [];

          unit.payloads.forEach((p, idx) => {
            if (p.textContent) {
              parts.push({
                text: `\n--- TÀI LIỆU ${idx + 1}: ${p.title} ---\n${p.textContent}`,
              });
            } else if (p.inlineData) {
              parts.push({
                text: `\n--- TÀI LIỆU ĐÍNH KÈM ĐA PHƯƠNG THỨC ${idx + 1}: ${p.title} (${p.inlineData.mimeType}) ---`,
              });
              parts.push({ inlineData: p.inlineData });
            }
          });

          const isPdfChunk = typeof unit.pageFrom === 'number' && typeof unit.pageTo === 'number';
          const contextLines = isStudyGuideMode
            ? [
                `CHẾ ĐỘ: BÓC TÁCH TRỌN BỘ ĐỀ CƯƠNG ÔN TẬP.`,
                `- Chủ đề / Phạm vi gắn nhãn: ${safeChapterTitle || 'Đề cương ôn tập Toán 9'}`,
              ]
            : [
                `NGỮ CẢNH CHƯƠNG TRÌNH TOÁN 9 ĐÍCH:`,
                `- Chương: ${safeChapterTitle || safeChapterId}`,
                safeLessonTitle ? `- Bài học cụ thể: ${safeLessonTitle}` : `- Phạm vi: Cả chương`,
              ];

          if (extractionNote && typeof extractionNote === 'string' && extractionNote.trim()) {
            contextLines.push(`- Yêu cầu bổ sung của giáo viên: ${extractionNote.trim().slice(0, 500)}`);
          }

          if (isPdfChunk) {
            contextLines.push(
              `YÊU CẦU BẮT BUỘC CHO CỤM TRANG NÀY: Đây là cụm trang ${unit.pageFrom}–${unit.pageTo} (trên tổng số ${unit.totalPages} trang của tệp "${unit.sourceTitle}"). Hãy đọc trực tiếp từng trang trong cụm PDF đính kèm phía trên và trích xuất TOÀN BỘ MỌI CÂU HỎI xuất hiện trên các trang ${unit.pageFrom}–${unit.pageTo} (không bỏ sót bất kỳ câu nào, tuyệt đối không dừng lại ở 1–2 câu ví dụ). Nếu trên trang chỉ là bảng đáp án rời hoặc trang bìa không có đề câu hỏi đầy đủ thì trả về mảng rỗng "questions": []. Kiểm tra chéo kỹ đáp án theo dấu gạch chân/in đậm/tô đỏ hoặc tự giải nháp cẩn thận trong "explanation" trước khi chốt đáp án.`
            );
          } else {
            contextLines.push(
              isStudyGuideMode
                ? `YÊU CẦU BẮT BUỘC: Hãy quét TOÀN BỘ nội dung tài liệu phía trên từ đầu đến cuối và trích xuất TẤT CẢ các câu hỏi có trong tài liệu (tối đa 80 câu). Tuyệt đối KHÔNG tự ý dừng lại ở 1–2 câu ví dụ. Kiểm tra chéo kỹ đáp án theo dấu hiệu gạch chân/in đậm/tô đỏ/bảng đáp án hoặc tự giải nháp cẩn thận trong "explanation" trước khi chốt đáp án.`
                : `YÊU CẦU BẮT BUỘC: Hãy quét TOÀN BỘ nội dung tài liệu phía trên và trích xuất TẤT CẢ các câu hỏi Toán học có trong tài liệu (tối đa 40 câu). Tuyệt đối KHÔNG dừng lại ở 1–2 câu ví dụ. Kiểm tra chéo kỹ đáp án theo tài liệu hoặc tự giải nháp cẩn thận trong "explanation" trước khi chốt đáp án.`
            );
          }

          parts.push({ text: contextLines.join('\n') });

          const { response, modelUsed } = await generateContentWithRetryAndFallback({
            ai,
            primaryModel: 'gemini-4-hydrogen',
            fallbackModel: 'gemini-3.1-flash-lite',
            routeLabel: isPdfChunk
              ? `teacher/import-questions[p${unit.pageFrom}-${unit.pageTo}]`
              : 'teacher/import-questions',
            buildRequest: (modelName) => {
              const config: Record<string, unknown> = {
                systemInstruction: isStudyGuideMode
                  ? STUDY_GUIDE_EXTRACTOR_SYSTEM_INSTRUCTION
                  : QUESTION_EXTRACTOR_SYSTEM_INSTRUCTION,
                responseMimeType: 'application/json',
                responseSchema: QUESTION_EXTRACTION_SCHEMA,
                maxOutputTokens: 16384,
              };
              if (modelName === 'gemini-4-hydrogen') {
                config.thinkingConfig = { thinkingLevel: ThinkingLevel.MEDIUM };
              }
              return {
                model: modelName,
                contents: { parts },
                config,
              };
            },
            hasUsableOutput: (r) => Boolean((r.text || '').trim()),
          });

          lastModelUsed = modelUsed;
          const rawJsonText = (response.text || '').trim();
          if (!rawJsonText) continue;

          let rawQuestions: Array<Record<string, unknown>> = [];
          try {
            rawQuestions = parseExtractedQuestionsJson(rawJsonText);
          } catch (parseErr) {
            console.warn(
              `[teacher/import-questions] Parse warning on ${unit.unitLabel}:`,
              parseErr instanceof Error ? parseErr.message : parseErr
            );
            rawQuestions = [];
          }

          const unitSliceCap = isPdfChunk ? 40 : isStudyGuideMode ? 80 : 40;
          for (const item of rawQuestions.slice(0, unitSliceCap)) {
            const type = validTypes.has(String(item.type))
              ? (String(item.type) as 'mcq' | 'true_false' | 'short_answer' | 'essay')
              : 'mcq';
            const difficulty = validDiffs.has(String(item.difficulty))
              ? (String(item.difficulty) as 'NB' | 'TH' | 'VD' | 'VDC')
              : 'TH';
            const prompt = String(item.prompt || '').trim();
            if (!prompt) continue;

            const fp = normalizeFingerprint(prompt);
            if (fp.length >= 18 && seenPromptFingerprints.has(fp)) {
              continue;
            }
            if (fp.length >= 18) {
              seenPromptFingerprints.add(fp);
            }

            const explanation =
              String(item.explanation || item.essaySolution || 'Xem hướng dẫn giải chi tiết.').trim();

            const defaultPoints =
              type === 'mcq' ? 0.25 : type === 'true_false' ? 1.0 : type === 'short_answer' ? 0.5 : 2.0;

            const base: Record<string, unknown> = {
              id: `draft_${nowTs}_${collectedQuestions.length + 1}`,
              chapterId: safeChapterId,
              chapterTitle: safeChapterTitle || undefined,
              lessonId: safeLessonId,
              type,
              difficulty,
              prompt,
              explanation,
              defaultPoints,
              sourceTitle: unit.sourceTitle,
              isCustom: true,
            };

            if (type === 'mcq') {
              const rawOpts = Array.isArray(item.options) ? item.options.slice(0, 4) : [];
              while (rawOpts.length < 4) rawOpts.push('Phương án khác');
              base.options = rawOpts.map((opt, optIdx) => {
                const body = String(opt || '')
                  .replace(/^[A-D][.):]\s*/i, '')
                  .trim();
                return `${optionLabels[optIdx]}. ${body || '...'}`;
              });
              const rawIdx = item.correctOptionIndex;
              let resolvedIdx = Number(rawIdx);
              if (!Number.isInteger(resolvedIdx) || resolvedIdx < 0 || resolvedIdx > 3) {
                const letterIdx = optionLabels.indexOf(String(rawIdx || '').trim().toUpperCase());
                if (letterIdx >= 0) {
                  resolvedIdx = letterIdx;
                } else {
                  const expMatch = explanation.match(
                    /(?:đáp án(?:\s+đúng)?(?:\s+là)?|chọn(?:\s+đáp án)?)\s*[:.]?\s*([A-D])\b/i
                  );
                  resolvedIdx = expMatch ? optionLabels.indexOf(expMatch[1].toUpperCase()) : 0;
                }
              }
              base.correctOptionIndex =
                Number.isInteger(resolvedIdx) && resolvedIdx >= 0 && resolvedIdx <= 3
                  ? resolvedIdx
                  : 0;
            } else if (type === 'true_false') {
              const rawStmts = Array.isArray(item.tfStatements)
                ? item.tfStatements.slice(0, 4)
                : [];
              const statements = rawStmts.map((st, sIdx) => {
                const rec = (st && typeof st === 'object' ? st : {}) as Record<string, unknown>;
                const cleanedStmt = String(rec.statement || `Mệnh đề ${sIdx + 1}`)
                  .replace(/^[a-d][.):]\s*/i, '')
                  .trim();
                return {
                  id: `s${sIdx + 1}`,
                  statement: cleanedStmt || `Mệnh đề ${sIdx + 1}`,
                  isCorrect: Boolean(rec.isCorrect),
                  explanation:
                    typeof rec.explanation === 'string' && rec.explanation.trim()
                      ? rec.explanation.trim()
                      : undefined,
                };
              });
              while (statements.length < 4) {
                statements.push({
                  id: `s${statements.length + 1}`,
                  statement: `Mệnh đề bổ sung ${statements.length + 1}`,
                  isCorrect: statements.filter((s) => s.isCorrect).length < 2,
                  explanation: undefined,
                });
              }
              base.tfStatements = statements;
            } else if (type === 'short_answer') {
              base.shortAnswerKey = String(item.shortAnswerKey || '').trim() || '0';
            } else if (type === 'essay') {
              base.essaySolution = String(item.essaySolution || explanation).trim();
            }

            collectedQuestions.push(base);
          }

          sendStreamEvent({
            type: 'progress',
            currentChunk: uIdx + 1,
            totalChunks: units.length,
            pageFrom: unit.pageFrom,
            pageTo: unit.pageTo,
            totalPages: unit.totalPages,
            sourceLabel: unit.sourceTitle,
            extractedCount: collectedQuestions.length,
            chunkCompleted: true,
            sourceSummaries,
          });
        }

        if (wantsStream) {
          sendStreamEvent({
            type: 'result',
            questions: collectedQuestions,
            sourceSummaries,
            model: lastModelUsed,
          });
          res.end();
        } else {
          res.json({
            questions: collectedQuestions,
            sourceSummaries,
            model: lastModelUsed,
          });
        }
      } catch (streamErr) {
        console.error('Teacher import questions stream/chunk error:', streamErr);
        const friendly = buildFriendlyGeminiError(streamErr);
        if (wantsStream) {
          sendStreamEvent({
            type: 'error',
            error: friendly.message,
            sourceSummaries,
          });
          res.end();
        } else {
          res.status(friendly.status).json({ error: friendly.message, sourceSummaries });
        }
      }
    } catch (err) {
      console.error('Teacher import questions error:', err);
      const friendly = buildFriendlyGeminiError(err);
      if (!res.headersSent) {
        res.status(friendly.status).json({ error: friendly.message, sourceSummaries });
      } else if (!res.writableEnded) {
        res.write(`${JSON.stringify({ type: 'error', error: friendly.message, sourceSummaries })}\n`);
        res.end();
      }
    }
  });

  // 2.6. Generate Similar Textbook Exercise (Gemini AI -> KaTeX JSON)
  const SIMILAR_EXERCISE_SYSTEM_INSTRUCTION = `Bạn là Giáo viên Toán THCS giàu kinh nghiệm, biên soạn bài tập tương tự bám sát chương trình Toán 9 GDPT 2018.
Nhiệm vụ: Dựa trên bài tập SGK gốc và tên bài học, hãy tạo ra ĐÚNG 1 bài tập Toán 9 hoàn toàn mới:
1. Giữ nguyên dạng toán, kiến thức trọng tâm và cấu trúc tương đương bài gốc (nếu bài gốc có các ý a, b, c thì bài mới có cấu trúc tương xứng hợp lý).
2. Mức độ:
   - Nếu chế độ là "same" (Cùng mức độ): giữ nguyên độ khó tương đương bài gốc, thay đổi số liệu, biểu thức, phương trình hoặc bối cảnh thực tế sao cho số liệu đẹp và kết quả gọn.
   - Nếu chế độ là "harder" (Nâng cao hơn): nâng độ khó lên 1 bậc (thêm bước suy luận trung gian, kết hợp điều kiện ràng buộc, tham số m hoặc bài toán thực tế có chiều sâu hơn nhưng vẫn đúng phạm vi kiến thức bài học).
3. Không trùng lặp: Nếu danh sách các bài tập đã sinh trước đó được cung cấp, BẮT BUỘC thay đổi hoàn toàn số liệu và tình huống, tuyệt đối không lặp lại đề đã có.
4. Định dạng toán học KaTeX:
   - Mọi công thức, biến số, biểu thức toán phải bọc trong $...$ (nội dòng) hoặc $$...$$ (công thức khối / hệ phương trình \\begin{cases}...\\end{cases} / nhiều dòng \\begin{aligned}...\\end{aligned}).
   - Tuyệt đối không đặt công thức trong dấu nháy ngược (\`...\`) hay khối mã \`\`\`latex.
5. Quy tắc ngắt dòng rõ ràng (BẮT BUỘC):
   - Trong đề bài (problem): câu dẫn mở đầu ở dòng riêng, mỗi ý a), b), c)... (hoặc 1., 2....) PHẢI xuống dòng riêng bằng ký tự \\n, KHÔNG viết gộp các ý trên cùng một dòng.
   - Trong lời giải (solution): mỗi ý a), b), c) bắt đầu trên một dòng riêng; mỗi bước giải (Bước 1:, Bước 2:...) và từng phép biến đổi quan trọng PHẢI tách dòng bằng \\n; dòng kết luận (Vậy..., Kết luận:...) PHẢI đứng trên một dòng riêng ở cuối mỗi ý/bài.
   - Kiểm tra cẩn thận từng phép tính để đáp số và lập luận chính xác 100%.`;

  const SIMILAR_EXERCISE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      problem: {
        type: Type.STRING,
        description:
          'Nội dung đề bài tập mới hoàn chỉnh (không ghi tiền tố "Bài tập tương tự:"), tách dòng rõ ràng bằng \\n cho từng ý a), b), c), chuẩn công thức KaTeX $...$ / $$...$$.',
      },
      hint: {
        type: Type.STRING,
        description: 'Gợi ý ngắn gọn phương pháp giải (1-2 câu), chuẩn công thức KaTeX.',
      },
      solution: {
        type: Type.STRING,
        description:
          'Lời giải chi tiết từng bước rõ ràng, tách dòng riêng bằng \\n cho từng ý a), b), c), từng bước giải và dòng kết luận (Vậy...), chuẩn KaTeX.',
      },
      difficultyLabel: {
        type: Type.STRING,
        description: 'Nhãn mức độ của bài mới: Nhận biết, Thông hiểu, Vận dụng hoặc Vận dụng cao.',
      },
    },
    required: ['problem', 'solution', 'difficultyLabel'],
  };

  function formatReadableMathText(raw: string): string {
    if (!raw) return '';
    const normalized = raw.replace(/\r\n/g, '\n').trim();
    // Split around math expressions so we only add line breaks in prose segments
    const mathRegex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\$[^\$\n\r]+?\$|\\\([\s\S]*?\\\))/g;
    const segments: Array<{ isMath: boolean; text: string }> = [];
    let lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = mathRegex.exec(normalized)) !== null) {
      if (m.index > lastIndex) {
        segments.push({ isMath: false, text: normalized.slice(lastIndex, m.index) });
      }
      segments.push({ isMath: true, text: m[0] });
      lastIndex = mathRegex.lastIndex;
    }
    if (lastIndex < normalized.length) {
      segments.push({ isMath: false, text: normalized.slice(lastIndex) });
    }

    const processed = segments
      .map((seg, idx) => {
        if (seg.isMath) return seg.text;
        let t = seg.text;
        const prevEndsWithMath = idx > 0 && segments[idx - 1].isMath;
        if (prevEndsWithMath) {
          t = t.replace(/^\s+([a-d]\)\s)/i, '\n$1');
          t = t.replace(/^\s+(Bước\s+\d+[:.]|Vậy[\s,:]|Kết luận[:\s])/i, '\n$1');
        }
        t = t
          .replace(/([:.?!;])\s+([a-d]\)\s)/gi, '$1\n$2')
          .replace(/([.?!])\s+(Bước\s+\d+[:.])/gi, '$1\n$2')
          .replace(/([.?!])\s+(Vậy\b|Kết luận[:\s])/gi, '$1\n$2');
        return t;
      })
      .join('');

    return processed.replace(/\n{3,}/g, '\n\n').trim();
  }

  app.post('/api/gemini/similar-exercise', async (req, res) => {
    try {
      const {
        exerciseNumber,
        question,
        lessonTitle,
        chapterTitle,
        difficulty,
        levelMode,
        previousProblems,
      } = req.body as {
        exerciseNumber?: string;
        question?: string;
        lessonTitle?: string;
        chapterTitle?: string;
        difficulty?: string;
        levelMode?: 'same' | 'harder';
        previousProblems?: string[];
      };

      if (!question || typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'Thiếu nội dung bài tập SGK gốc.' });
        return;
      }

      const safeQuestion = question.trim().slice(0, 4000);
      const safeExerciseNumber =
        typeof exerciseNumber === 'string' ? exerciseNumber.trim().slice(0, 80) : 'Bài tập SGK';
      const safeLessonTitle =
        typeof lessonTitle === 'string' ? lessonTitle.trim().slice(0, 240) : 'Toán 9';
      const safeChapterTitle =
        typeof chapterTitle === 'string' ? chapterTitle.trim().slice(0, 240) : '';
      const safeLevelMode: 'same' | 'harder' = levelMode === 'harder' ? 'harder' : 'same';

      const difficultyNames: Record<string, string> = {
        NB: 'Nhận biết',
        TH: 'Thông hiểu',
        VD: 'Vận dụng',
        VDC: 'Vận dụng cao',
      };
      const safeDiffCode =
        typeof difficulty === 'string' && difficultyNames[difficulty] ? difficulty : 'TH';
      const baseDifficultyName = difficultyNames[safeDiffCode];

      const safePrevious = Array.isArray(previousProblems)
        ? previousProblems
            .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
            .map((p) => p.trim().slice(0, 1200))
            .slice(-5)
        : [];

      const promptLines = [
        `Chương: ${safeChapterTitle || 'Chương trình Toán 9'}`,
        `Bài học: ${safeLessonTitle}`,
        `Bài tập SGK gốc (${safeExerciseNumber} — Mức độ gốc: ${baseDifficultyName}):`,
        safeQuestion,
        '',
        `Chế độ yêu cầu: ${
          safeLevelMode === 'harder'
            ? 'harder — Tạo 1 bài tập NÂNG CAO HƠN 1 bậc so với bài gốc nhưng vẫn bám sát kiến thức bài học trên.'
            : 'same — Tạo 1 bài tập CÙNG MỨC ĐỘ và cùng dạng toán với bài gốc, thay đổi hoàn toàn số liệu/tình huống.'
        }`,
        'Lưu ý trình bày: Phải tách dòng riêng (\\n) cho từng ý a), b), c), từng bước giải và dòng kết luận (Vậy...).',
      ];

      if (safePrevious.length > 0) {
        promptLines.push(
          '',
          'CÁC ĐỀ BÀI ĐÃ SINH TRƯỚC ĐÓ (TUYỆT ĐỐI KHÔNG TRÙNG LẶP SỐ LIỆU HOẶC TÌNH HUỐNG):'
        );
        safePrevious.forEach((prev, idx) => {
          promptLines.push(`- Đề đã sinh #${idx + 1}: ${prev}`);
        });
      }

      const ai = createGenAIClient();
      const contents = promptLines.join('\n');

      const { response, modelUsed } = await generateContentWithRetryAndFallback({
        ai,
        primaryModel: 'gemini-4-hydrogen',
        fallbackModel: 'gemini-3.1-flash-lite',
        routeLabel: 'gemini/similar-exercise',
        buildRequest: (modelName) => ({
          model: modelName,
          contents,
          config: {
            systemInstruction: SIMILAR_EXERCISE_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: SIMILAR_EXERCISE_SCHEMA,
          },
        }),
        hasUsableOutput: (r) => Boolean((r.text || '').trim()),
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        res.status(503).json({
          error: 'Hệ thống AI đang bận, em vui lòng đợi vài giây rồi bấm Thử lại nhé!',
        });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        const cleaned = rawText
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```$/i, '')
          .trim();
        parsed = JSON.parse(cleaned) as Record<string, unknown>;
      }

      const rawProblem = typeof parsed.problem === 'string' ? parsed.problem.trim() : '';
      const rawSolution = typeof parsed.solution === 'string' ? parsed.solution.trim() : '';
      const rawHint = typeof parsed.hint === 'string' ? parsed.hint.trim() : '';
      const problem = formatReadableMathText(rawProblem);
      const solution = formatReadableMathText(rawSolution);
      const hint = formatReadableMathText(rawHint);
      const difficultyLabel =
        typeof parsed.difficultyLabel === 'string' && parsed.difficultyLabel.trim()
          ? parsed.difficultyLabel.trim()
          : safeLevelMode === 'harder'
            ? 'Nâng cao hơn'
            : baseDifficultyName;

      if (!problem || !solution) {
        res.status(422).json({
          error: 'Dữ liệu bài tập tương tự chưa đầy đủ. Em vui lòng bấm Thử lại nhé!',
        });
        return;
      }

      res.json({
        problem,
        hint,
        solution,
        difficultyLabel,
        levelMode: safeLevelMode,
        model: modelUsed,
      });
    } catch (err) {
      console.error('Generate similar exercise error:', err);
      const friendly = buildFriendlyGeminiError(
        err,
        'Hệ thống AI đang bận, em vui lòng đợi vài giây rồi bấm Thử lại nhé!'
      );
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  // 2.7. Generate Missing Matrix Questions by exact (Chapter/Lesson, Difficulty, Type) slots
  const MATRIX_GENERATION_SCHEMA = {
    type: Type.OBJECT,
    properties: {
      questions: {
        type: Type.ARRAY,
        description:
          'Danh sách ĐẦY ĐỦ số câu hỏi theo đúng từng ô slotIndex được yêu cầu trong ma trận.',
        items: {
          type: Type.OBJECT,
          properties: {
            slotIndex: {
              type: Type.INTEGER,
              description: 'Chỉ số nguyên slotIndex tương ứng với yêu cầu đầu vào (0, 1, 2...).',
            },
            type: {
              type: Type.STRING,
              enum: ['mcq', 'true_false', 'short_answer', 'essay'],
            },
            difficulty: {
              type: Type.STRING,
              enum: ['NB', 'TH', 'VD', 'VDC'],
            },
            prompt: {
              type: Type.STRING,
              description:
                'Nội dung đề bài hoàn chỉnh, rõ ràng, công thức KaTeX bọc trong $...$ hoặc $$...$$, ngắt dòng \\n giữa các ý.',
            },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Đúng 4 phương án "A. ...", "B. ...", "C. ...", "D. ..." nếu là mcq.',
            },
            explanation: {
              type: Type.STRING,
              description:
                'Lời giải chi tiết từng bước rõ ràng (tách dòng \\n), thực hiện giải trước để kiểm chứng đáp án chính xác 100%.',
            },
            correctOptionIndex: {
              type: Type.INTEGER,
              description: 'Chỉ số 0..3 tương ứng A..D (chỉ dùng cho mcq).',
            },
            tfStatements: {
              type: Type.ARRAY,
              description: 'Đúng 4 mệnh đề cho câu true_false (ưu tiên cân bằng 2 Đúng – 2 Sai).',
              items: {
                type: Type.OBJECT,
                properties: {
                  statement: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  isCorrect: { type: Type.BOOLEAN },
                },
                required: ['statement', 'isCorrect'],
              },
            },
            shortAnswerKey: {
              type: Type.STRING,
              description: 'Đáp số ngắn gọn (số nguyên, thập phân hoặc phân số tối giản) cho short_answer.',
            },
            essaySolution: {
              type: Type.STRING,
              description: 'Lời giải tự luận đầy đủ từng bước cho essay.',
            },
            essayRubric: {
              type: Type.ARRAY,
              description: 'Barem chấm điểm từng bước cho essay (tổng điểm bước = 1.0).',
              items: {
                type: Type.OBJECT,
                properties: {
                  step: { type: Type.STRING },
                  points: { type: Type.NUMBER },
                },
                required: ['step', 'points'],
              },
            },
          },
          required: ['slotIndex', 'type', 'difficulty', 'prompt', 'explanation'],
        },
      },
    },
    required: ['questions'],
  };

  app.post('/api/teacher/generate-matrix-questions', async (req, res) => {
    try {
      const { slots } = req.body as {
        slots?: Array<{
          slotKey?: string;
          rowId?: string;
          chapterId?: string;
          chapterTitle?: string;
          lessonId?: string;
          lessonTitle?: string;
          difficulty?: string;
          type?: string;
          count?: number;
        }>;
      };

      if (!Array.isArray(slots) || slots.length === 0) {
        res.status(400).json({ error: 'Thiếu danh sách ô ma trận cần bù câu hỏi.' });
        return;
      }

      const validTypes = new Set(['mcq', 'true_false', 'short_answer', 'essay']);
      const validDiffs = new Set(['NB', 'TH', 'VD', 'VDC']);
      const typeNames: Record<string, string> = {
        mcq: 'Trắc nghiệm 4 lựa chọn (mcq)',
        true_false: 'Trắc nghiệm Đúng/Sai 4 mệnh đề (true_false)',
        short_answer: 'Trả lời ngắn điền đáp số (short_answer)',
        essay: 'Tự luận có lời giải & barem (essay)',
      };
      const diffNames: Record<string, string> = {
        NB: 'Nhận biết (NB)',
        TH: 'Thông hiểu (TH)',
        VD: 'Vận dụng (VD)',
        VDC: 'Vận dụng cao (VDC)',
      };

      interface NormalizedMatrixSlot {
        slotIndex: number;
        slotKey: string;
        rowId: string;
        chapterId: string;
        chapterTitle: string;
        lessonId?: string;
        lessonTitle?: string;
        difficulty: 'NB' | 'TH' | 'VD' | 'VDC';
        type: 'mcq' | 'true_false' | 'short_answer' | 'essay';
        count: number;
      }

      const normalizedSlots: NormalizedMatrixSlot[] = [];
      let totalRequested = 0;

      for (const raw of slots.slice(0, 12)) {
        const type = validTypes.has(String(raw?.type))
          ? (String(raw.type) as NormalizedMatrixSlot['type'])
          : 'mcq';
        const difficulty = validDiffs.has(String(raw?.difficulty))
          ? (String(raw.difficulty) as NormalizedMatrixSlot['difficulty'])
          : 'TH';
        const chapterId = String(raw?.chapterId || 'chuong-1').trim().slice(0, 64);
        const chapterTitle = String(raw?.chapterTitle || chapterId).trim().slice(0, 180);
        const lessonId =
          raw?.lessonId && raw.lessonId !== 'all'
            ? String(raw.lessonId).trim().slice(0, 64)
            : undefined;
        const lessonTitle = raw?.lessonTitle ? String(raw.lessonTitle).trim().slice(0, 180) : undefined;
        const count = Math.max(1, Math.min(5, Math.round(Number(raw?.count) || 1)));

        if (totalRequested + count > 15) {
          const remaining = 15 - totalRequested;
          if (remaining <= 0) break;
          normalizedSlots.push({
            slotIndex: normalizedSlots.length,
            slotKey: String(raw?.slotKey || `${raw?.rowId || 'row'}|${difficulty}|${type}`).slice(0, 140),
            rowId: String(raw?.rowId || '').slice(0, 100),
            chapterId,
            chapterTitle,
            lessonId,
            lessonTitle,
            difficulty,
            type,
            count: remaining,
          });
          totalRequested += remaining;
          break;
        }

        normalizedSlots.push({
          slotIndex: normalizedSlots.length,
          slotKey: String(raw?.slotKey || `${raw?.rowId || 'row'}|${difficulty}|${type}`).slice(0, 140),
          rowId: String(raw?.rowId || '').slice(0, 100),
          chapterId,
          chapterTitle,
          lessonId,
          lessonTitle,
          difficulty,
          type,
          count,
        });
        totalRequested += count;
      }

      if (normalizedSlots.length === 0 || totalRequested === 0) {
        res.status(400).json({ error: 'Không có yêu cầu bù câu hỏi hợp lệ.' });
        return;
      }

      const ai = createGenAIClient();
      const slotSpecsText = normalizedSlots
        .map(
          (s) =>
            `- slotIndex ${s.slotIndex}: Số lượng = ${s.count} câu | Chủ đề: ${s.chapterTitle}${
              s.lessonTitle ? ` — ${s.lessonTitle}` : ''
            } | Dạng: ${typeNames[s.type]} | Mức độ: ${diffNames[s.difficulty]}`
        )
        .join('\n');

      const systemInstruction = `Bạn là Chuyên gia biên soạn đề thi Toán 9 THCS chuẩn chương trình GDPT 2018 (bộ Kết nối tri thức với cuộc sống).
Nhiệm vụ: Sinh CHÍNH XÁC tổng số ${totalRequested} câu hỏi Toán 9 mới hoàn toàn theo từng slotIndex dưới đây.

QUY TẮC BẮT BUỘC:
1. ĐÚNG SỐ LƯỢNG, ĐÚNG DẠNG, ĐÚNG MỨC ĐỘ, ĐÚNG CHỦ ĐỀ cho từng slotIndex:
   - Không gộp hoặc thiếu câu cho bất kỳ slotIndex nào.
   - Mức độ NB: nhận biết công thức, khái niệm trực tiếp.
   - Mức độ TH: thông hiểu, biến đổi 1–2 bước cơ bản.
   - Mức độ VD: vận dụng tính toán tổng hợp hoặc bài toán thực tế.
   - Mức độ VDC: vận dụng cao, biện luận tham số, bất đẳng thức hoặc mô hình hóa thực tế sâu sắc.
2. CHÍNH XÁC TOÁN HỌC 100%:
   - Luôn giải nháp từng bước trong trường "explanation" TRƯỚC, kiểm chứng số liệu đẹp và kết quả chuẩn, rồi mới chốt đáp án (correctOptionIndex 0..3 cho mcq, 4 mệnh đề isCorrect cho true_false, shortAnswerKey gọn gàng cho short_answer, essaySolution + essayRubric cho essay).
3. ĐỊNH DẠNG KATEX & NGẮT DÒNG:
   - Mọi công thức toán bọc chuẩn trong $...$ hoặc $$...$$, tuyệt đối không dùng backtick (\`...\`).
   - Dùng ký tự xuống dòng \\n để tách các ý a), b), c) và từng bước giải rõ ràng.`;

      const userPrompt = `Hãy biên soạn đầy đủ ${totalRequested} câu hỏi theo danh sách slot ma trận sau:\n${slotSpecsText}\n\nTrả về JSON đúng schema với trường slotIndex khớp từng dòng yêu cầu.`;

      const { response, modelUsed } = await generateContentWithRetryAndFallback({
        ai,
        primaryModel: 'gemini-4-hydrogen',
        fallbackModel: 'gemini-3.1-flash-lite',
        routeLabel: 'teacher/generate-matrix-questions',
        buildRequest: (modelName) => {
          const config: Record<string, unknown> = {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: MATRIX_GENERATION_SCHEMA,
            maxOutputTokens: 16384,
          };
          if (modelName === 'gemini-4-hydrogen') {
            config.thinkingConfig = { thinkingLevel: ThinkingLevel.MEDIUM };
          }
          return {
            model: modelName,
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            config,
          };
        },
        hasUsableOutput: (r) => Boolean((r.text || '').trim()),
      });

      const rawJsonText = (response.text || '').trim();
      const rawItems = parseExtractedQuestionsJson(rawJsonText);
      const optionLabels = ['A', 'B', 'C', 'D'];
      const nowTs = Date.now();

      const generatedItems: Array<{
        rowId: string;
        slotKey: string;
        question: Record<string, unknown>;
      }> = [];

      // Distribute parsed items onto slots strictly matching slotIndex first, or matching slot needing capacity
      const remainingPerSlot = normalizedSlots.map((s) => s.count);

      rawItems.forEach((item, idx) => {
        const prompt = formatReadableMathText(String(item.prompt || '').trim());
        if (!prompt) return;

        let targetSlot = normalizedSlots.find(
          (s) => s.slotIndex === Number(item.slotIndex) && remainingPerSlot[s.slotIndex] > 0
        );
        if (!targetSlot) {
          targetSlot = normalizedSlots.find(
            (s) =>
              s.type === item.type &&
              s.difficulty === item.difficulty &&
              remainingPerSlot[s.slotIndex] > 0
          );
        }
        if (!targetSlot) {
          targetSlot = normalizedSlots.find((s) => remainingPerSlot[s.slotIndex] > 0);
        }
        if (!targetSlot) return;

        remainingPerSlot[targetSlot.slotIndex]--;

        const type = targetSlot.type;
        const difficulty = targetSlot.difficulty;
        const explanation = formatReadableMathText(
          String(item.explanation || item.essaySolution || 'Xem hướng dẫn giải chi tiết.').trim()
        );
        const defaultPoints =
          type === 'mcq' ? 0.25 : type === 'true_false' ? 1.0 : type === 'short_answer' ? 0.5 : 1.0;

        const qObj: Record<string, unknown> = {
          id: `matrix_ai_${nowTs}_${idx + 1}`,
          chapterId: targetSlot.chapterId,
          chapterTitle: targetSlot.chapterTitle,
          ...(targetSlot.lessonId ? { lessonId: targetSlot.lessonId } : {}),
          type,
          difficulty,
          prompt,
          explanation,
          defaultPoints,
          sourceTitle: 'Sinh tự động bằng AI theo Ma trận',
          isCustom: true,
        };

        if (type === 'mcq') {
          const rawOpts = Array.isArray(item.options) ? item.options.slice(0, 4) : [];
          while (rawOpts.length < 4) rawOpts.push('Phương án khác');
          qObj.options = rawOpts.map((opt, optIdx) => {
            const body = String(opt || '')
              .replace(/^[A-D][.):]\s*/i, '')
              .trim();
            return `${optionLabels[optIdx]}. ${body || '...'}`;
          });
          const resolvedIdx = Number(item.correctOptionIndex);
          qObj.correctOptionIndex =
            Number.isInteger(resolvedIdx) && resolvedIdx >= 0 && resolvedIdx <= 3 ? resolvedIdx : 0;
        } else if (type === 'true_false') {
          const rawStmts = Array.isArray(item.tfStatements) ? item.tfStatements.slice(0, 4) : [];
          const statements = rawStmts.map((st, sIdx) => {
            const rec = (st && typeof st === 'object' ? st : {}) as Record<string, unknown>;
            const cleanedStmt = String(rec.statement || `Mệnh đề ${sIdx + 1}`)
              .replace(/^[a-d][.):]\s*/i, '')
              .trim();
            return {
              id: `s${sIdx + 1}`,
              statement: cleanedStmt || `Mệnh đề ${sIdx + 1}`,
              isCorrect: Boolean(rec.isCorrect),
              explanation:
                typeof rec.explanation === 'string' && rec.explanation.trim()
                  ? rec.explanation.trim()
                  : undefined,
            };
          });
          while (statements.length < 4) {
            statements.push({
              id: `s${statements.length + 1}`,
              statement: `Mệnh đề bổ sung ${statements.length + 1}`,
              isCorrect: statements.filter((s) => s.isCorrect).length < 2,
              explanation: undefined,
            });
          }
          qObj.tfStatements = statements;
        } else if (type === 'short_answer') {
          qObj.shortAnswerKey = String(item.shortAnswerKey || '').trim() || '0';
        } else if (type === 'essay') {
          qObj.essaySolution = formatReadableMathText(String(item.essaySolution || explanation).trim());
          if (Array.isArray(item.essayRubric) && item.essayRubric.length > 0) {
            qObj.essayRubric = item.essayRubric
              .filter((r): r is { step?: unknown; points?: unknown } => Boolean(r && typeof r === 'object'))
              .slice(0, 6)
              .map((r) => ({
                step: String(r.step || 'Bước giải').trim(),
                points: Math.max(0.1, Number(r.points) || 0.25),
              }));
          }
        }

        generatedItems.push({
          rowId: targetSlot.rowId,
          slotKey: targetSlot.slotKey,
          question: qObj,
        });
      });

      if (generatedItems.length === 0) {
        res.status(422).json({
          error: 'AI chưa sinh được câu hỏi phù hợp theo ma trận. Vui lòng thử lại.',
        });
        return;
      }

      res.json({
        items: generatedItems,
        model: modelUsed,
      });
    } catch (err) {
      console.error('Generate matrix questions error:', err);
      const friendly = buildFriendlyGeminiError(
        err,
        'Hệ thống AI đang bận, vui lòng đợi vài giây rồi bấm Bù câu bằng AI lại nhé!'
      );
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  // =========================================================================
  // Admin Reference Library Parser & Format Preserver
  // =========================================================================
  function unescapeXmlEntities(str: string): string {
    return str
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, '&');
  }

  function escapeXmlEntities(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function mapMathSymbolsToLatex(raw: string): string {
    return raw
      .replace(/≤/g, ' \\le ')
      .replace(/≥/g, ' \\ge ')
      .replace(/≠/g, ' \\ne ')
      .replace(/∈/g, ' \\in ')
      .replace(/∉/g, ' \\notin ')
      .replace(/⊂/g, ' \\subset ')
      .replace(/∪/g, ' \\cup ')
      .replace(/∩/g, ' \\cap ')
      .replace(/∅/g, ' \\emptyset ')
      .replace(/∀/g, ' \\forall ')
      .replace(/∃/g, ' \\exists ')
      .replace(/⇒/g, ' \\Rightarrow ')
      .replace(/⇔/g, ' \\Leftrightarrow ')
      .replace(/→/g, ' \\to ')
      .replace(/±/g, ' \\pm ')
      .replace(/×/g, ' \\times ')
      .replace(/·/g, ' \\cdot ')
      .replace(/∞/g, ' \\infty ')
      .replace(/°/g, '^{\\circ}')
      .replace(/π/g, ' \\pi ')
      .replace(/α/g, ' \\alpha ')
      .replace(/β/g, ' \\beta ')
      .replace(/γ/g, ' \\gamma ')
      .replace(/Δ/g, ' \\Delta ')
      .replace(/ℝ/g, ' \\mathbb{R} ')
      .replace(/ℕ/g, ' \\mathbb{N} ')
      .replace(/ℤ/g, ' \\mathbb{Z} ');
  }

  function extractXmlTagBlocks(xml: string, tagName: string): string[] {
    const results: string[] = [];
    const openToken = `<${tagName}`;
    const closeToken = `</${tagName}>`;
    let cursor = 0;

    while (cursor < xml.length) {
      const start = xml.indexOf(openToken, cursor);
      if (start === -1) break;
      const nextChar = xml[start + openToken.length];
      if (nextChar !== '>' && nextChar !== ' ' && nextChar !== '/') {
        cursor = start + openToken.length;
        continue;
      }
      const tagOpenEnd = xml.indexOf('>', start);
      if (tagOpenEnd === -1) break;
      if (xml[tagOpenEnd - 1] === '/') {
        results.push(xml.slice(start, tagOpenEnd + 1));
        cursor = tagOpenEnd + 1;
        continue;
      }

      let depth = 1;
      let scan = tagOpenEnd + 1;
      while (depth > 0 && scan < xml.length) {
        const nextOpen = xml.indexOf(openToken, scan);
        const nextClose = xml.indexOf(closeToken, scan);
        if (nextClose === -1) {
          scan = xml.length;
          break;
        }
        if (
          nextOpen !== -1 &&
          nextOpen < nextClose &&
          (xml[nextOpen + openToken.length] === '>' ||
            xml[nextOpen + openToken.length] === ' ')
        ) {
          const innerTagEnd = xml.indexOf('>', nextOpen);
          if (innerTagEnd !== -1 && xml[innerTagEnd - 1] !== '/') {
            depth += 1;
          }
          scan = (innerTagEnd !== -1 ? innerTagEnd : nextOpen) + 1;
        } else {
          depth -= 1;
          scan = nextClose + closeToken.length;
        }
      }
      results.push(xml.slice(start, scan));
      cursor = scan;
    }
    return results;
  }

  function extractFirstChildContent(xml: string, tagName: string): string {
    const blocks = extractXmlTagBlocks(xml, tagName);
    if (blocks.length === 0) return '';
    const first = blocks[0];
    const start = first.indexOf('>');
    const end = first.lastIndexOf(`</${tagName}>`);
    if (start === -1 || end <= start) return '';
    return first.slice(start + 1, end);
  }

  function convertOmmlNodeToLatex(ommlXml: string): string {
    let out = '';
    let idx = 0;

    while (idx < ommlXml.length) {
      const lt = ommlXml.indexOf('<', idx);
      if (lt === -1) break;
      if (lt > idx) {
        idx = lt;
      }
      const gt = ommlXml.indexOf('>', lt);
      if (gt === -1) break;

      const fullTag = ommlXml.slice(lt + 1, gt).trim();
      if (fullTag.startsWith('/') || fullTag.startsWith('?') || fullTag.startsWith('!')) {
        idx = gt + 1;
        continue;
      }
      const tagName = fullTag.split(/[\s/]/)[0];
      const selfClosing = fullTag.endsWith('/');

      if (selfClosing) {
        idx = gt + 1;
        continue;
      }

      const closeTag = `</${tagName}>`;
      const openBlocks = extractXmlTagBlocks(ommlXml.slice(lt), tagName);
      const block = openBlocks[0] || '';
      const inner = block
        ? block.slice(block.indexOf('>') + 1, Math.max(0, block.lastIndexOf(closeTag)))
        : '';
      const stepEnd = block ? lt + block.length : gt + 1;

      if (tagName === 'm:t' || tagName === 'w:t') {
        const textVal = mapMathSymbolsToLatex(unescapeXmlEntities(inner));
        out += textVal;
      } else if (tagName === 'm:f') {
        const num = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:num')).trim();
        const den = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:den')).trim();
        out += `\\dfrac{${num}}{${den}}`;
      } else if (tagName === 'm:sSup') {
        const base = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:e')).trim();
        const sup = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:sup')).trim();
        out += `${base}^{${sup}}`;
      } else if (tagName === 'm:sSub') {
        const base = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:e')).trim();
        const sub = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:sub')).trim();
        out += `${base}_{${sub}}`;
      } else if (tagName === 'm:sSubSup') {
        const base = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:e')).trim();
        const sub = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:sub')).trim();
        const sup = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:sup')).trim();
        out += `${base}_{${sub}}^{${sup}}`;
      } else if (tagName === 'm:rad') {
        const deg = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:deg')).trim();
        const body = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:e')).trim();
        out += deg ? `\\sqrt[${deg}]{${body}}` : `\\sqrt{${body}}`;
      } else if (tagName === 'm:d') {
        const begMatch = inner.match(/<m:begChr[^>]*m:val="([^"]*)"/);
        const endMatch = inner.match(/<m:endChr[^>]*m:val="([^"]*)"/);
        const begChr = begMatch ? unescapeXmlEntities(begMatch[1]) : '(';
        const endChr = endMatch ? unescapeXmlEntities(endMatch[1]) : ')';
        const elements = extractXmlTagBlocks(inner, 'm:e').map((eBlock) => {
          const s = eBlock.indexOf('>');
          const e = eBlock.lastIndexOf('</m:e>');
          return convertOmmlNodeToLatex(s !== -1 && e > s ? eBlock.slice(s + 1, e) : '').trim();
        });
        const leftDelim = begChr === '{' ? '\\{' : begChr || '.';
        const rightDelim = endChr === '}' ? '\\}' : endChr || '.';
        out += `\\left${leftDelim}${elements.join('; ')}\\right${rightDelim}`;
      } else if (tagName === 'm:acc') {
        const chrMatch = inner.match(/<m:chr[^>]*m:val="([^"]*)"/);
        const chr = chrMatch ? unescapeXmlEntities(chrMatch[1]) : '';
        const body = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:e')).trim();
        if (chr.includes('\u20d7') || chr.includes('→')) {
          out += `\\overrightarrow{${body}}`;
        } else if (chr.includes('\u0302') || chr.includes('^')) {
          out += `\\widehat{${body}}`;
        } else {
          out += `\\overline{${body}}`;
        }
      } else if (tagName === 'm:nary') {
        const chrMatch = inner.match(/<m:chr[^>]*m:val="([^"]*)"/);
        const chr = chrMatch ? unescapeXmlEntities(chrMatch[1]) : '∑';
        const op = chr.includes('∫') ? '\\int' : chr.includes('∏') ? '\\prod' : '\\sum';
        const sub = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:sub')).trim();
        const sup = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:sup')).trim();
        const body = convertOmmlNodeToLatex(extractFirstChildContent(inner, 'm:e')).trim();
        out += `${op}${sub ? `_{${sub}}` : ''}${sup ? `^{${sup}}` : ''} ${body}`;
      } else if (tagName === 'm:m') {
        const rows = extractXmlTagBlocks(inner, 'm:mr').map((rowXml) => {
          const cells = extractXmlTagBlocks(rowXml, 'm:e').map((cXml) => {
            const s = cXml.indexOf('>');
            const e = cXml.lastIndexOf('</m:e>');
            return convertOmmlNodeToLatex(s !== -1 && e > s ? cXml.slice(s + 1, e) : '').trim();
          });
          return cells.join(' & ');
        });
        out += `\\begin{matrix}${rows.join(' \\\\ ')}\\end{matrix}`;
      } else if (!tagName.endsWith('Pr')) {
        out += convertOmmlNodeToLatex(inner);
      }

      idx = stepEnd;
    }

    return out;
  }

  async function preprocessDocxWithOmmlLatex(buffer: Buffer): Promise<Buffer> {
    try {
      const zip = await JSZip.loadAsync(buffer);
      const docFile = zip.file('word/document.xml');
      if (!docFile) return buffer;
      let xml = await docFile.async('string');

      if (!xml.includes('<m:oMath')) return buffer;

      const replaceOmmlBlocks = (sourceXml: string, tagName: string, isBlock: boolean): string => {
        const blocks = extractXmlTagBlocks(sourceXml, tagName);
        let updated = sourceXml;
        for (const blk of blocks) {
          if (!updated.includes(blk)) continue;
          const start = blk.indexOf('>');
          const end = blk.lastIndexOf(`</${tagName}>`);
          const inner = start !== -1 && end > start ? blk.slice(start + 1, end) : '';
          const latex = convertOmmlNodeToLatex(inner).replace(/\s+/g, ' ').trim();
          const wrapped = latex
            ? isBlock
              ? `$$${latex}$$`
              : `$${latex}$`
            : '';
          const replacement = wrapped
            ? `<w:r><w:t xml:space="preserve"> ${escapeXmlEntities(wrapped)} </w:t></w:r>`
            : '';
          updated = updated.replace(blk, replacement);
        }
        return updated;
      };

      xml = replaceOmmlBlocks(xml, 'm:oMathPara', true);
      xml = replaceOmmlBlocks(xml, 'm:oMath', false);
      zip.file('word/document.xml', xml);
      return await zip.generateAsync({ type: 'nodebuffer' });
    } catch {
      return buffer;
    }
  }

  app.post('/api/teacher/parse-reference-doc', async (req, res) => {
    try {
      const { fileName, mimeType, base64 } = (req.body || {}) as {
        fileName?: string;
        mimeType?: string;
        base64?: string;
      };

      if (!base64 || typeof base64 !== 'string') {
        res.status(400).json({ error: 'Thiếu dữ liệu tệp tải lên.' });
        return;
      }

      const buffer = Buffer.from(base64, 'base64');
      if (buffer.length > 10 * 1024 * 1024) {
        res.status(400).json({ error: 'Dung lượng tệp vượt quá giới hạn 10 MB.' });
        return;
      }

      const lowerName = String(fileName || '').toLowerCase();
      const lowerMime = String(mimeType || '').toLowerCase();
      const isPdf =
        lowerMime.includes('application/pdf') ||
        lowerName.endsWith('.pdf') ||
        buffer.subarray(0, 5).toString('ascii') === '%PDF-';

      if (isPdf) {
        let pageCount = 0;
        try {
          const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
          pageCount = pdfDoc.getPageCount();
        } catch {
          res.status(400).json({
            error: 'Không đọc được cấu trúc tệp PDF. Hãy kiểm tra tệp có bị hỏng hoặc đặt mật khẩu.',
          });
          return;
        }
        res.json({
          fileKind: 'pdf',
          pageCount,
          previewHtml: '',
          plainText: '',
        });
        return;
      }

      const isDocx =
        lowerMime.includes('wordprocessingml.document') ||
        lowerName.endsWith('.docx') ||
        (buffer.length >= 4 &&
          buffer[0] === 0x50 &&
          buffer[1] === 0x4b &&
          buffer[2] === 0x03 &&
          buffer[3] === 0x04);

      if (!isDocx) {
        res.status(400).json({
          error: 'Chỉ hỗ trợ tải lên tệp Word (.docx) hoặc PDF (.pdf) để giữ nguyên định dạng.',
        });
        return;
      }

      const patchedBuffer = await preprocessDocxWithOmmlLatex(buffer);
      const htmlRes = await mammoth.convertToHtml({ buffer: patchedBuffer });
      const rawRes = await mammoth.extractRawText({ buffer: patchedBuffer });

      const previewHtml = (htmlRes.value || '').trim().slice(0, 245000);
      const plainText = (rawRes.value || '').trim().slice(0, 115000);

      res.json({
        fileKind: 'word',
        previewHtml,
        plainText,
      });
    } catch (err) {
      console.error('Parse reference doc error:', err);
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Không thể đọc định dạng tài liệu tải lên.',
      });
    }
  });

  app.post('/api/teacher/convert-pdf-for-word', async (req, res) => {
    try {
      const { fileName, base64 } = (req.body || {}) as {
        fileName?: string;
        base64?: string;
      };

      if (!base64 || typeof base64 !== 'string') {
        res.status(400).json({ error: 'Thiếu dữ liệu PDF để chuyển sang Word.' });
        return;
      }

      const buffer = Buffer.from(base64, 'base64');
      const chunking = await splitPdfIntoPageChunks(buffer, {
        fromPage: 1,
        toPage: 12,
        maxPagesPerRun: 12,
      });

      if (chunking.chunks.length === 0) {
        res.status(400).json({ error: 'Tệp PDF không có trang nào.' });
        return;
      }

      const ai = createGenAIClient();
      const transcribedSections: string[] = [];

      for (const chunk of chunking.chunks) {
        const { response } = await generateContentWithRetryAndFallback({
          ai,
          primaryModel: 'gemini-4-hydrogen',
          fallbackModel: 'gemini-3.1-flash-lite',
          routeLabel: `teacher/convert-pdf-for-word[p${chunk.pageFrom}-${chunk.pageTo}]`,
          buildRequest: (model) => ({
            model,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text:
                      `Hãy chuyển nguyên văn nội dung các trang ${chunk.pageFrom}–${chunk.pageTo} của tài liệu "${fileName || 'Tai lieu Toan 10'}" thành văn bản Markdown chuẩn xác, giữ nguyên cấu trúc tiêu đề, bảng biểu, thứ tự câu hỏi, các phương án A, B, C, D, các ý a), b), c), d) và lời giải/đáp án (nếu có). Mọi công thức toán học phải bọc bằng $...$ hoặc $$...$$ để xuất ra Word giữ nguyên công thức.`,
                  },
                  {
                    inlineData: {
                      mimeType: 'application/pdf',
                      data: chunk.base64,
                    },
                  },
                ],
              },
            ],
            config: {
              temperature: 0.1,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          }),
          hasUsableOutput: (r) => Boolean(r.text?.trim()),
        });

        if (response.text?.trim()) {
          transcribedSections.push(response.text.trim());
        }
      }

      res.json({
        markdownContent: transcribedSections.join('\n\n'),
        totalPages: chunking.totalPages,
        convertedPages: chunking.effectiveEnd,
      });
    } catch (err) {
      console.error('Convert PDF for Word error:', err);
      const friendly = buildFriendlyGeminiError(
        err,
        'Hệ thống đang bận khi chuyển PDF sang Word, vui lòng thử lại sau vài giây.'
      );
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  // Create HTTP server so we can attach WebSocket server for Live API
  const server = http.createServer(app);

  // 3. Real-Time Voice Conversations via Gemini Live API (gemini-3.8-live)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    try {
      const pathname = new URL(
        request.url || '/',
        `http://${request.headers.host || 'localhost'}`
      ).pathname;
      if (pathname === '/api/gemini/live') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      } else {
        socket.destroy();
      }
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', async (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let closed = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (!closed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      const ai = createGenAIClient();
      liveSession = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Zephyr' },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction:
            'Bạn là gia sư giọng nói môn Toán 9 của Hệ thống Kiến thức và Ôn luyện Toán 9 (Thầy Phạm Quang Hợp). Trả lời bằng tiếng Việt tự nhiên, ngắn gọn, thân thiện, dễ nghe, không đọc ký hiệu LaTeX thô mà đọc thành lời toán học tự nhiên (ví dụ: đọc "x bình phương cộng 2x" thay vì "x^2 + 2x").',
        },
        callbacks: {
          onopen: () => {
            safeSend({ status: 'connected' });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              safeSend({ inputTranscript: content.inputTranscription.text });
            }
            if (content?.outputTranscription?.text) {
              safeSend({ outputTranscript: content.outputTranscription.text });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend({ audio: part.inlineData.data });
              }
            }
            if (content?.interrupted) {
              safeSend({ interrupted: true });
            }
            if (content?.turnComplete) {
              safeSend({ turnComplete: true });
            }
          },
          onerror: (err) => {
            console.error('Gemini Live error:', err);
            safeSend({ error: 'Kết nối giọng nói Gemini Live gặp sự cố.' });
          },
          onclose: () => {
            safeSend({ status: 'closed' });
          },
        },
      });
    } catch (err) {
      console.error('Failed to connect Gemini Live:', err);
      const friendly = buildFriendlyGeminiError(
        err,
        'Hệ thống AI giọng nói đang bận, vui lòng đợi vài giây rồi thử lại nhé!'
      );
      safeSend({ error: friendly.message });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!liveSession || closed) return;
      try {
        const parsed = JSON.parse(raw.toString()) as {
          audio?: string;
          text?: string;
        };
        if (parsed.audio) {
          liveSession.sendRealtimeInput({
            audio: {
              data: parsed.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (parsed.text) {
          liveSession.sendRealtimeInput({ text: parsed.text });
        }
      } catch (err) {
        console.error('Live WS message parse error:', err);
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        liveSession?.close();
      } catch {
        // ignore
      }
    });
  });

  // Vite dev middleware or static dist serving
  if (!isProduction) {
    app.use((req, res, next) => {
      if (
        req.path === '/' ||
        req.path === '/index.html' ||
        req.path.startsWith('/src/')
      ) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
      next();
    });
    const disableHmr = process.env.DISABLE_HMR === 'true';
    if (disableHmr) {
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  if (typeof document === 'undefined') return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.parentNode?.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return \`\${pathname}?\${queryToInject}\${search ? '&' + search.slice(1) : ''}\${hash || ''}\`;
}
export class ErrorOverlay {}
`);
      });
    }

    const vitePromise = (async () => {
      const { createServer: createViteServer } = await import('vite');
      return createViteServer({
        server: {
          middlewareMode: true,
          hmr: !disableHmr,
          ws: disableHmr ? false : undefined,
        },
        appType: 'spa',
      });
    })();

    vitePromise.catch((err) => {
      console.error('Fatal Vite initialization error:', err);
      process.exit(1);
    });

    app.use((req, res, next) => {
      vitePromise
        .then((vite) => {
          vite.middlewares(req, res, next);
        })
        .catch(next);
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
