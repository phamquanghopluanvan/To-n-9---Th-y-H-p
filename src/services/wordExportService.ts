import JSZip from 'jszip';
import { resolveBankAssetImage } from './bankAssetImage';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  ImageRun,
  ImportedXmlComponent,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  VerticalMergeType,
  WidthType,
} from 'docx';
import { Math as DocxMath, MathRun, latexToMath } from 'docx/math';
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
  PreservedOleAsset,
  ensureOmmlNamespaces,
  getPreservedOleAsset,
  latexToOmmlXml,
  normalizeOmmlLookupKey,
} from './docxFormulaPreservation';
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

const FONT_FAMILY = 'Times New Roman';
const BASE_SIZE = 26; // 13pt (half-points) — chuẩn văn bản hành chính & đề thi Việt Nam
const SMALL_SIZE = 22; // 11pt
const TINY_SIZE = 20; // 10pt

type ParagraphChild = TextRun | DocxMath | ImageRun;

interface PreparedWordImage {
  id: string;
  type: 'jpg' | 'png' | 'gif' | 'bmp';
  data: Uint8Array;
  width: number;
  height: number;
  inline: boolean;
  oleAsset?: PreservedOleAsset;
}

interface OleCollectorItem {
  marker: string;
  asset: PreservedOleAsset;
}

let activeOleCollector: OleCollectorItem[] | null = null;

function registerOlePlaceholder(asset: PreservedOleAsset): string | null {
  if (!activeOleCollector) return null;
  const idx = activeOleCollector.length + 1;
  const marker = `__MT_OLE_OBJ_${idx}__`;
  activeOleCollector.push({ marker, asset });
  return marker;
}

async function runWithOleDocxExport(
  buildDoc: () => Document | Promise<Document>
): Promise<Blob> {
  const prevCollector = activeOleCollector;
  const collected: OleCollectorItem[] = [];
  activeOleCollector = collected;
  let doc: Document;
  try {
    doc = await buildDoc();
  } finally {
    activeOleCollector = prevCollector;
  }
  return packA4DocumentBlob(doc, collected);
}

const OLE_SHAPETYPE_XML =
  '<v:shapetype id="_x0000_t75" coordsize="21600,21600" o:spt="75" o:preferrelative="t" path="m@4@5l@4@11@9@11@9@5xe" filled="f" stroked="f">' +
  '<v:stroke joinstyle="miter"/>' +
  '<v:formulas>' +
  '<v:f eqn="if lineDrawn pixelLineWidth 0"/>' +
  '<v:f eqn="sum @0 1 0"/>' +
  '<v:f eqn="sum 0 0 @1"/>' +
  '<v:f eqn="prod @2 1 2"/>' +
  '<v:f eqn="prod @3 21600 pixelWidth"/>' +
  '<v:f eqn="prod @3 21600 pixelHeight"/>' +
  '<v:f eqn="sum @0 0 1"/>' +
  '<v:f eqn="prod @6 1 2"/>' +
  '<v:f eqn="prod @7 21600 pixelWidth"/>' +
  '<v:f eqn="sum @8 21600 0"/>' +
  '<v:f eqn="prod @7 21600 pixelHeight"/>' +
  '<v:f eqn="sum @10 21600 0"/>' +
  '</v:formulas>' +
  '<v:path o:extrusionok="f" gradientshapeok="t" o:connecttype="rect"/>' +
  '<o:lock v:ext="edit" aspectratio="t"/>' +
  '</v:shapetype>';

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function packA4DocumentBlob(
  doc: Document,
  oleItems: OleCollectorItem[]
): Promise<Blob> {
  if (!oleItems || oleItems.length === 0) {
    return Packer.toBlob(doc);
  }

  const buffer = await Packer.toArrayBuffer(doc);
  const zip = await JSZip.loadAsync(buffer);
  const docXmlFile = zip.file('word/document.xml');
  const relsXmlFile = zip.file('word/_rels/document.xml.rels');
  const contentTypesFile = zip.file('[Content_Types].xml');

  if (!docXmlFile || !relsXmlFile || !contentTypesFile) {
    return new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
  }

  let docXml = await docXmlFile.async('string');
  let relsXml = await relsXmlFile.async('string');
  let contentTypesXml = await contentTypesFile.async('string');

  let maxRelId = 0;
  const relIdRe = /\bId="rId(\d+)"/gi;
  let relMatch: RegExpExecArray | null;
  while ((relMatch = relIdRe.exec(relsXml)) !== null) {
    const n = Number(relMatch[1]);
    if (n > maxRelId) maxRelId = n;
  }

  const uniqueAssets = new Map<
    string,
    {
      asset: PreservedOleAsset;
      oleRelId: string;
      imgRelId: string;
    }
  >();
  let assetSeq = 0;
  const addedRels: string[] = [];
  const usedExtensions = new Set<string>(['bin']);

  for (const item of oleItems) {
    if (uniqueAssets.has(item.asset.id)) continue;
    assetSeq += 1;
    const oleFilename = `oleObject_${assetSeq}.bin`;
    const previewExt =
      (item.asset.previewExt || 'wmf').toLowerCase().replace(/[^a-z0-9]/g, '') || 'wmf';
    const previewFilename = `olePreview_${assetSeq}.${previewExt}`;
    usedExtensions.add(previewExt);

    zip.file(`word/embeddings/${oleFilename}`, item.asset.binBytes);
    zip.file(`word/media/${previewFilename}`, item.asset.previewBytes);

    maxRelId += 1;
    const oleRelId = `rId${maxRelId}`;
    maxRelId += 1;
    const imgRelId = `rId${maxRelId}`;

    addedRels.push(
      `<Relationship Id="${oleRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/oleObject" Target="embeddings/${oleFilename}"/>`,
      `<Relationship Id="${imgRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${previewFilename}"/>`
    );

    uniqueAssets.set(item.asset.id, {
      asset: item.asset,
      oleRelId,
      imgRelId,
    });
  }

  if (addedRels.length > 0) {
    relsXml = relsXml.replace('</Relationships>', `${addedRels.join('')}</Relationships>`);
    zip.file('word/_rels/document.xml.rels', relsXml);
  }

  const extMimeMap: Record<string, string> = {
    bin: 'application/vnd.openxmlformats-officedocument.oleObject',
    wmf: 'image/x-wmf',
    emf: 'image/x-emf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    bmp: 'image/bmp',
  };
  const addedDefaults: string[] = [];
  for (const ext of usedExtensions) {
    const mime = extMimeMap[ext];
    if (!mime) continue;
    const hasDefault = new RegExp(`<Default\\b[^>]*\\bExtension="${ext}"`, 'i').test(
      contentTypesXml
    );
    if (!hasDefault) {
      addedDefaults.push(`<Default Extension="${ext}" ContentType="${mime}"/>`);
    }
  }
  if (addedDefaults.length > 0) {
    contentTypesXml = contentTypesXml.replace(
      /(<Types\b[^>]*>)/i,
      `$1${addedDefaults.join('')}`
    );
    zip.file('[Content_Types].xml', contentTypesXml);
  }

  docXml = docXml.replace(/<w:document\b([^>]*)>/, (_full, attrs: string) => {
    let nextAttrs = attrs;
    if (!/xmlns:v=/.test(nextAttrs)) {
      nextAttrs += ' xmlns:v="urn:schemas-microsoft-com:vml"';
    }
    if (!/xmlns:o=/.test(nextAttrs)) {
      nextAttrs += ' xmlns:o="urn:schemas-microsoft-com:office:office"';
    }
    return `<w:document${nextAttrs}>`;
  });

  const itemByMarker = new Map<string, OleCollectorItem>();
  oleItems.forEach((it) => itemByMarker.set(it.marker, it));

  let instanceSeq = 0;
  const placeholderRunRe =
    /<w:r>(?:<w:rPr>(?:(?!<\/w:rPr>)[\s\S])*<\/w:rPr>)?<w:t(?:\s+[^>]*)?>(__MT_OLE_OBJ_\d+__)<\/w:t><\/w:r>/g;

  docXml = docXml.replace(placeholderRunRe, (full, marker: string) => {
    const matched = itemByMarker.get(marker);
    if (!matched) return full;
    const entry = uniqueAssets.get(matched.asset.id);
    if (!entry) return full;

    instanceSeq += 1;
    const shapeTypePrefix =
      instanceSeq === 1 && !docXml.includes('id="_x0000_t75"') ? OLE_SHAPETYPE_XML : '';
    const shapeId = `_x0000_i${1024 + instanceSeq}`;
    const objectId = `_${1900000000 + instanceSeq}`;
    const wPt = Number((matched.asset.widthPt || 24).toFixed(2));
    const hPt = Number((matched.asset.heightPt || 14).toFixed(2));
    const dxaOrig = matched.asset.dxaOrig || Math.max(20, Math.round(wPt * 20));
    const dyaOrig = matched.asset.dyaOrig || Math.max(20, Math.round(hPt * 20));
    const progId = escapeXmlAttr(matched.asset.progId || 'Equation.DSMT4');

    return (
      `<w:r>` +
      `<w:object w:dxaOrig="${dxaOrig}" w:dyaOrig="${dyaOrig}">` +
      shapeTypePrefix +
      `<v:shape id="${shapeId}" type="#_x0000_t75" style="width:${wPt}pt;height:${hPt}pt" o:ole="">` +
      `<v:imagedata r:id="${entry.imgRelId}" o:title=""/>` +
      `</v:shape>` +
      `<o:OLEObject Type="Embed" ProgID="${progId}" ShapeID="${shapeId}" DrawAspect="Content" ObjectID="${objectId}" r:id="${entry.oleRelId}"/>` +
      `</w:object>` +
      `</w:r>`
    );
  });

  zip.file('word/document.xml', docXml);
  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

function decodeDataUrlBytes(dataUrl: string): Uint8Array | null {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return null;
  const meta = dataUrl.slice(0, commaIdx);
  const payload = dataUrl.slice(commaIdx + 1);
  if (meta.includes(';base64')) {
    const bin = atob(payload);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }
  return new TextEncoder().encode(decodeURIComponent(payload));
}

async function prepareSingleWordImage(img: QuestionImage): Promise<PreparedWordImage | null> {
  if (img?.dataUrl?.startsWith('/assets/ck1-an-giang-2627/')) {
    img = { ...img, dataUrl: await resolveBankAssetImage(img.dataUrl) };
  }
  const oleAsset = img?.oleAssetId ? getPreservedOleAsset(img.oleAssetId) : undefined;
  const isInline = img?.inline !== false;

  if (!img?.dataUrl || !img.dataUrl.startsWith('data:image/')) {
    if (oleAsset) {
      return {
        id: img.id,
        type: 'png',
        data: new Uint8Array(),
        width: Math.max(10, Math.round((oleAsset.widthPt * 96) / 72)),
        height: Math.max(10, Math.round((oleAsset.heightPt * 96) / 72)),
        inline: isInline,
        oleAsset,
      };
    }
    return null;
  }

  const mimeMatch = /^data:(image\/[^;,\s]+)/i.exec(img.dataUrl);
  const mime = (mimeMatch?.[1] || '').toLowerCase();

  const scaleDisplayDims = (natW: number, natH: number) => {
    const safeW = natW > 0 ? natW : isInline ? 64 : 320;
    const safeH = natH > 0 ? natH : isInline ? 20 : 200;
    const maxW = isInline ? 440 : 480;
    const maxH = isInline ? 220 : 340;
    const scale = Math.min(1, maxW / safeW, maxH / safeH);
    return {
      width: Math.max(10, Math.round(safeW * scale)),
      height: Math.max(10, Math.round(safeH * scale)),
    };
  };

  let directType: 'jpg' | 'png' | 'gif' | 'bmp' | null = null;
  if (mime === 'image/png') directType = 'png';
  else if (mime === 'image/jpeg' || mime === 'image/jpg') directType = 'jpg';
  else if (mime === 'image/gif') directType = 'gif';
  else if (mime === 'image/bmp') directType = 'bmp';

  if (directType && img.width && img.height) {
    const raw = decodeDataUrlBytes(img.dataUrl);
    if (!raw || raw.length === 0) return null;
    const dims = scaleDisplayDims(img.width, img.height);
    return { id: img.id, type: directType, data: raw, width: dims.width, height: dims.height, inline: isInline, oleAsset };
  }

  // Load image in browser (required to measure dimensions or rasterize SVG/WebP to crisp PNG for Word)
  if (typeof document !== 'undefined' && typeof Image !== 'undefined') {
    const loaded = await new Promise<{ w: number; h: number; el: HTMLImageElement } | null>((resolve) => {
      const imageEl = new Image();
      imageEl.onload = () => {
        resolve({
          w: imageEl.naturalWidth || imageEl.width || img.width || 120,
          h: imageEl.naturalHeight || imageEl.height || img.height || 40,
          el: imageEl,
        });
      };
      imageEl.onerror = () => resolve(null);
      imageEl.src = img.dataUrl;
    });

    if (loaded) {
      if (directType) {
        const raw = decodeDataUrlBytes(img.dataUrl);
        if (raw && raw.length > 0) {
          const dims = scaleDisplayDims(loaded.w, loaded.h);
          return { id: img.id, type: directType, data: raw, width: dims.width, height: dims.height, inline: isInline, oleAsset };
        }
      }

      // Rasterize SVG / WebP via 2x canvas -> PNG
      const ratio = Math.min(2, 900 / Math.max(1, loaded.w, loaded.h));
      const cw = Math.max(16, Math.round(loaded.w * ratio));
      const ch = Math.max(16, Math.round(loaded.h * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(loaded.el, 0, 0, cw, ch);
        const pngDataUrl = canvas.toDataURL('image/png');
        const pngBytes = decodeDataUrlBytes(pngDataUrl);
        if (pngBytes && pngBytes.length > 0) {
          const dims = scaleDisplayDims(loaded.w, loaded.h);
          return { id: img.id, type: 'png', data: pngBytes, width: dims.width, height: dims.height, inline: isInline, oleAsset };
        }
      }
    }
  }

  if (directType) {
    const raw = decodeDataUrlBytes(img.dataUrl);
    if (raw && raw.length > 0) {
      const dims = scaleDisplayDims(img.width || 160, img.height || 90);
      return { id: img.id, type: directType, data: raw, width: dims.width, height: dims.height, inline: isInline, oleAsset };
    }
  }

  if (oleAsset) {
    return {
      id: img.id,
      type: 'png',
      data: new Uint8Array(),
      width: Math.max(10, Math.round((oleAsset.widthPt * 96) / 72)),
      height: Math.max(10, Math.round((oleAsset.heightPt * 96) / 72)),
      inline: isInline,
      oleAsset,
    };
  }

  return null;
}

// Local image ids such as figure733 recur across independent questions.
function figureKey735(q:Question, id:string){return JSON.stringify([q.id,id]);}
function solution735(q:Question){
  const body=q.explanation?.trim()||'';
  if(q.type!=='true_false')return body;
  const notes=(q.tfStatements||[]).map((st,i)=>st.explanation?.trim()
    ? String.fromCharCode(97+i)+') '+(st.isCorrect?'Đúng. ':'Sai. ')+st.explanation.trim():'');
  return [body,...notes].filter(Boolean).join('\n');
}
function shortKey735(q:Question):ParagraphChild[]{
  const key=(q.shortAnswerKey||'').trim();
  const frac=/^([+-]?)(\d+)\s*\/\s*(\d+)$/.exec(key);
  if(frac)return [buildDocxMath(frac[1]+'\\frac{'+frac[2]+'}{'+frac[3]+'}')];
  if(/^[+-]?\d+([.,]\d+)?$/.test(key))return [buildDocxMath(key)];
  return parseRichLineToChildren(key||'—',{size:SMALL_SIZE,bold:true},undefined,q.preservedOmmlMap);
}
function lines735(text:string){
  // Preserve TeX row separators, but avoid splitting a block across paragraphs.
  return text.replace(/\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$[^$]+?\$/g,
   part=>part.replace(/\r?\n/g,' ')).split(/\r?\n/);
}
async function prepareWordImagesMap(questions: Question[]): Promise<Map<string, PreparedWordImage>> {
  const map = new Map<string, PreparedWordImage>();
  const seen = new Set<string>();
  const tasks: Array<Promise<void>> = [];

  for (const q of questions) {
    for (const img of q.images || []) {
      if (!img?.id) continue;
      const scoped=figureKey735(q,img.id);
      if(seen.has(scoped))continue;
      seen.add(scoped);
      tasks.push(
        prepareSingleWordImage(img)
          .then((prepared) => {
            if(prepared){map.set(scoped,prepared);if(!map.has(img.id))map.set(img.id,prepared);}
          })
          .catch(() => {})
      );
    }
  }

  await Promise.all(tasks);
  return map;
}

function buildStandaloneImageParagraphs(
  q: Question,
  imageMap?: Map<string, PreparedWordImage>
): Paragraph[] {
  if (!imageMap || !q.images || q.images.length === 0) return [];
  const combined = [
    q.prompt || '',
    ...(q.options || []),
    ...(q.tfStatements || []).map((s) => `${s.statement || ''} ${s.explanation || ''}`),
    q.explanation || '',
    q.essaySolution || '',
  ].join('\n');

  const out: Paragraph[] = [];
  q.images.forEach((img) => {
    if (!img?.id || combined.includes(`[[IMG:${img.id}]]`)) return;
    const prepared = imageMap.get(figureKey735(q,img.id)) || imageMap.get(img.id);
    if (!prepared) return;
    const oleMarker = prepared.oleAsset ? registerOlePlaceholder(prepared.oleAsset) : null;
    if (oleMarker) {
      out.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 60, after: 80 },
          keepNext: true,
          children: [new TextRun({ text: oleMarker })],
        })
      );
      return;
    }
    if (!prepared.data || prepared.data.length === 0) return;
    out.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 60, after: 80 },
        keepNext: true,
        children: [
          new ImageRun({
            type: prepared.type,
            data: prepared.data,
            transformation: { width: prepared.width, height: prepared.height },
          }),
        ],
      })
    );
  });
  return out;
}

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

const triggerBlobDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

/**
 * Normalizes KaTeX-specific shorthand macros into standard LaTeX supported by docx's latexToMath.
 */
function normalizeLatexForWord(expr: string): string {
  let out = expr
    // Strip optional LaTeX row-spacing brackets like \\[4pt] so docx's latexToMath parses cases/aligned cleanly
    .replace(/\\\\\s*\[\s*[\d.]+\s*(?:pt|px|em|mm|cm)\s*\]/g, '\\\\')
    .replace(/\\(?:big|Big|bigg|Bigg)[lrm]?\b/g, '')
    .replace(/\\dfrac\b/g, '\\frac')
    .replace(/\\tfrac\b/g, '\\frac')
    .replace(/\\leqslant\b/g, '\\le')
    .replace(/\\geqslant\b/g, '\\ge')
    .replace(/\\iff\b/g, '\\Leftrightarrow')
    .replace(/\\implies\b/g, '\\Rightarrow')
    .replace(/\\varnothing\b/g, '\\emptyset')
    .replace(/\\setminus\b/g, '\\backslash')
    .replace(/\\mathbb\{R\}/g, 'ℝ')
    .replace(/\\mathbb\{N\}/g, 'ℕ')
    .replace(/\\mathbb\{Z\}/g, 'ℤ')
    .replace(/\\mathbb\{Q\}/g, 'ℚ')
    .replace(/\{,\}/g, ',')
    .replace(/\^\{\\circ\}/g, '°')
    .replace(/\^\\circ\b/g, '°')
    .replace(/\\displaystyle\b/g, '')
    .replace(/\\limits\b/g, '')
    .replace(/\\,/g, ' ')
    .replace(/\\;/g, ' ')
    .replace(/\\:/g, ' ')
    .replace(/\\!/g, '')
    .replace(/\\quad\b/g, ' ')
    .replace(/\\qquad\b/g, '  ')
    .trim();

  // Strip outer $ if accidentally passed into raw formula helper
  if (out.startsWith('$$') && out.endsWith('$$')) {
    out = out.slice(2, -2).trim();
  } else if (out.startsWith('$') && out.endsWith('$')) {
    out = out.slice(1, -1).trim();
  }
  return out;
}

/**
 * Readable Unicode fallback if a rare LaTeX expression fails strict parsing.
 */
function latexToReadableFallback(expr: string): string {
  return expr
    .replace(/\\overrightarrow\{([^}]+)\}/g, '$1\u20D7')
    .replace(/\\vec\{([^}]+)\}/g, '$1\u20D7')
    .replace(/\\widehat\{([^}]+)\}/g, '$1\u0302')
    .replace(/\\overline\{([^}]+)\}/g, '$1\u0304')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\mathbb\{R\}/g, 'ℝ')
    .replace(/\\mathbb\{N\}/g, 'ℕ')
    .replace(/\\mathbb\{Z\}/g, 'ℤ')
    .replace(/\\mathbb\{Q\}/g, 'ℚ')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\mathrm\{([^}]+)\}/g, '$1')
    .replace(/\\le(qslant)?\b/g, '≤')
    .replace(/\\ge(qslant)?\b/g, '≥')
    .replace(/\\ne(q)?\b/g, '≠')
    .replace(/\\pm\b/g, '±')
    .replace(/\\times\b/g, '×')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\circ\b/g, '°')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\in\b/g, '∈')
    .replace(/\\notin\b/g, '∉')
    .replace(/\\subset\b/g, '⊂')
    .replace(/\\cup\b/g, '∪')
    .replace(/\\cap\b/g, '∩')
    .replace(/\\emptyset\b/g, '∅')
    .replace(/\\triangle\b/g, '△')
    .replace(/\\angle\b/g, '∠')
    .replace(/\\perp\b/g, '⊥')
    .replace(/\\parallel\b/g, '∥')
    .replace(/\\Rightarrow\b/g, '⇒')
    .replace(/\\Leftrightarrow\b/g, '⇔')
    .replace(/\\to\b|\\rightarrow\b/g, '→')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\gamma\b/g, 'γ')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\left|\\right/g, '')
    .replace(/[{}]/g, '')
    .trim();
}

function buildDocxMath(
  rawLatex: string,
  ommlMap?: Record<string, string>
): DocxMath {
  const cleaned = normalizeLatexForWord(rawLatex);

  // 1. Prefer verbatim preserved <m:oMath> XML if parsed from an uploaded .docx file
  if (ommlMap) {
    const rawKey = normalizeOmmlLookupKey(rawLatex);
    const cleanedKey = normalizeOmmlLookupKey(cleaned);
    const preserved = ommlMap[rawKey] || ommlMap[cleanedKey];
    if (preserved) {
      try {
        const normalizedXml = ensureOmmlNamespaces(preserved);
        if (normalizedXml.startsWith('<m:oMath')) {
          return ImportedXmlComponent.fromXmlString(normalizedXml) as unknown as DocxMath;
        }
      } catch {
        // Fall through to temml + mathml2omml
      }
    }
  }

  // 2. Primary converter: LaTeX -> MathML (temml) -> Word OMML (<m:oMath>) (mathml2omml)
  for (const candidate of [rawLatex, cleaned]) {
    try {
      const ommlXml = latexToOmmlXml(candidate, false);
      if (ommlXml) {
        return ImportedXmlComponent.fromXmlString(ommlXml) as unknown as DocxMath;
      }
    } catch {
      // Try next candidate or fallback
    }
  }

  // 3. Secondary fallback: docx/math latexToMath
  try {
    const components = latexToMath(cleaned);
    if (components && components.length > 0) {
      return new DocxMath({ children: [...components] });
    }
  } catch {
    // Fallback to readable Unicode math inside an editable Word Equation box
  }
  return new DocxMath({
    children: [new MathRun(latexToReadableFallback(cleaned) || cleaned)],
  });
}

interface TextStyleOpts {
  bold?: boolean;
  italics?: boolean;
  size?: number;
  color?: string;
}

function shouldItalicizeEmphasisForWord(inner: string): boolean {
  const trimmed = inner.trim();
  if (!trimmed) return false;
  if (/[:]$/.test(trimmed)) return false;
  if (/^(\d+\.|[a-zA-Z]\)|[A-D]$|\()/.test(trimmed)) return false;
  if (/^(Phần|Chương|Bài|Câu|Ví dụ|Lưu ý|Chú ý|Ghi nhớ|Bước|Mục|Chọn)\b/i.test(trimmed)) {
    return false;
  }
  return trimmed.length <= 36;
}

/**
 * Converts mixed Vietnamese text + LaTeX ($...$, $$...$$, \(...\), \[...\]) into Paragraph children
 * combining Times New Roman TextRuns, native editable Word Equations (<m:oMath>), and preserved MathType OLE placeholders.
 */
function parseRichLineToChildren(
  line: string,
  style: TextStyleOpts = {},
  imageMap?: Map<string, PreparedWordImage>,
  ommlMap?: Record<string, string>
): ParagraphChild[] {
  if (!line) return [];
  const regex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\$[^\$\n\r]+?\$|\\\([\s\S]*?\\\)|\[\[IMG:[^\]\s]+\]\])/g;
  const children: ParagraphChild[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const makeRun = (text: string, overrides?: { bold?: boolean; italics?: boolean }) =>
    new TextRun({
      text,
      font: FONT_FAMILY,
      size: style.size ?? BASE_SIZE,
      bold: overrides?.bold ?? style.bold,
      italics: overrides?.italics ?? style.italics,
      color: style.color,
    });

  const pushFormattedPlain = (plain: string) => {
    if (!plain) return;
    const parts = plain.split(/(\*\*\*[^*\n]+?\*\*\*|\*\*[^*\n]+?\*\*)/g);
    parts.forEach((part) => {
      if (!part) return;
      if (part.startsWith('***') && part.endsWith('***') && part.length > 6) {
        children.push(makeRun(part.slice(3, -3), { bold: true, italics: true }));
      } else if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        const inner = part.slice(2, -2);
        children.push(
          makeRun(inner, {
            bold: true,
            italics: style.italics ?? shouldItalicizeEmphasisForWord(inner),
          })
        );
      } else {
        children.push(makeRun(part));
      }
    });
  };

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      pushFormattedPlain(line.substring(lastIndex, match.index));
    }

    const raw = match[0];
    if (raw.startsWith('[[IMG:') && raw.endsWith(']]')) {
      const imgId = raw.slice(6, -2).trim();
      const prepared = imageMap?.get(imgId);
      if (prepared) {
        const oleMarker = prepared.oleAsset ? registerOlePlaceholder(prepared.oleAsset) : null;
        if (oleMarker) {
          children.push(new TextRun({ text: oleMarker }));
        } else if (prepared.data && prepared.data.length > 0) {
          children.push(
            new ImageRun({
              type: prepared.type,
              data: prepared.data,
              transformation: { width: prepared.width, height: prepared.height },
            })
          );
        } else {
          children.push(makeRun('[Công thức]'));
        }
      } else {
        children.push(makeRun('[Hình]'));
      }
      lastIndex = regex.lastIndex;
      continue;
    }

    let expr = '';
    if (
      (raw.startsWith('$$') && raw.endsWith('$$')) ||
      (raw.startsWith('\\[') && raw.endsWith('\\]')) ||
      (raw.startsWith('\\(') && raw.endsWith('\\)'))
    ) {
      expr = raw.slice(2, -2).trim();
    } else if (raw.startsWith('$') && raw.endsWith('$')) {
      expr = raw.slice(1, -1).trim();
    }

    if (expr) {
      children.push(buildDocxMath(expr, ommlMap));
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    pushFormattedPlain(line.substring(lastIndex));
  }

  return children;
}

/**
 * Splits multi-line text (containing \n) into one or more clean Paragraphs, optionally with a bold prefix on the first line.
 */
function buildRichParagraphs(
  text: string,
  options: {
    prefixRuns?: TextRun[];
    style?: TextStyleOpts;
    spacingAfter?: number;
    spacingBefore?: number;
    indentLeft?: number;
    keepNext?: boolean;
    imageMap?: Map<string, PreparedWordImage>;
    ommlMap?: Record<string, string>;
  } = {}
): Paragraph[] {
  const lines = lines735(text || '');
  return lines.map((line, idx) => {
    const children: ParagraphChild[] = [];
    if (idx === 0 && options.prefixRuns) {
      children.push(...options.prefixRuns);
    }
    children.push(...parseRichLineToChildren(line, options.style, options.imageMap, options.ommlMap));

    return new Paragraph({
      children,
      keepLines: line.length<360,
      widowControl: true,
      alignment: !(idx===0&&options.prefixRuns?.length) && /^(?:\$\$[^$]+\$\$|\\\[.*\\\])$/.test(line.trim()) ? AlignmentType.CENTER : undefined,
      keepNext: options.keepNext,
      indent: options.indentLeft ? { left: options.indentLeft } : undefined,
      spacing: {
        before: idx === 0 ? options.spacingBefore ?? 0 : 0,
        after: idx === lines.length - 1 ? options.spacingAfter ?? 80 : 40,
        line: 276,
      },
    });
  });
}

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const THIN_GRID_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
  left: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
  right: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
};

function makePageFooter(leftText: string): Footer {
  return new Footer({
    children: [
      new Paragraph({
        border: {
          top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 4 },
        },
        alignment: AlignmentType.RIGHT,
        children: [
          new TextRun({
            text: `${leftText}   |   Trang `,
            font: FONT_FAMILY,
            size: TINY_SIZE,
            color: '64748B',
          }),
          new TextRun({
            children: [PageNumber.CURRENT],
            font: FONT_FAMILY,
            size: TINY_SIZE,
            bold: true,
            color: '334155',
          }),
          new TextRun({
            text: ' / ',
            font: FONT_FAMILY,
            size: TINY_SIZE,
            color: '64748B',
          }),
          new TextRun({
            children: [PageNumber.TOTAL_PAGES],
            font: FONT_FAMILY,
            size: TINY_SIZE,
            bold: true,
            color: '334155',
          }),
        ],
      }),
    ],
  });
}

function createA4Document(
  children: (Paragraph | Table)[],
  footerLeftText: string,
  creatorName?: string
): Document {
  return new Document({
    creator: creatorName || SYSTEM_BRAND_NAME,
    styles: {
      default: {
        document: {
          run: {
            font: FONT_FAMILY,
            size: BASE_SIZE,
            color: '0F172A',
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 210mm
              height: 16838, // A4 297mm
            },
            margin: {
              top: 960,
              bottom: 960,
              left: 1134,
              right: 960,
              footer: 480,
            },
          },
        },
        footers: {
          default: makePageFooter(footerLeftText),
        },
        children,
      },
    ],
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
 * 1. Export Printable & Editable Classroom Exam Paper to Microsoft Word (.docx)
 * Uses native editable Word Equations (<m:oMath>) and Times New Roman 13pt A4 layout.
 */
function buildExamPaperWordChildren(
  config: ExamConfig,
  includeAnswerKey: boolean,
  startOnNewPage = false,
  imageMap?: Map<string, PreparedWordImage>
): (Paragraph | Table)[] {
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
  const children: (Paragraph | Table)[] = [];

  if (startOnNewPage) {
    children.push(
      new Paragraph({
        pageBreakBefore: true,
        spacing: { after: 0 },
        children: [],
      })
    );
  }

  const customAgencyOnly = config.headerAgencyLine?.trim().toUpperCase();

  // Official 2-Column Exam Header Table
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 44, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              children: customAgencyOnly
                ? [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: customAgencyOnly,
                          font: FONT_FAMILY,
                          size: SMALL_SIZE,
                          bold: true,
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: '*',
                          font: FONT_FAMILY,
                          size: SMALL_SIZE,
                          bold: true,
                        }),
                      ],
                    }),
                  ]
                : [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: examHeaderLines.topAgencyLine,
                          font: FONT_FAMILY,
                          size: SMALL_SIZE,
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: examHeaderLines.schoolLine,
                          font: FONT_FAMILY,
                          size: SMALL_SIZE,
                          bold: true,
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 40 },
                      children: [
                        new TextRun({
                          text: examHeaderLines.teacherLine,
                          font: FONT_FAMILY,
                          size: TINY_SIZE,
                          italics: true,
                          color: '475569',
                        }),
                      ],
                    }),
                  ],
            }),
            new TableCell({
              width: { size: 56, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: config.title.toUpperCase(),
                      font: FONT_FAMILY,
                      size: BASE_SIZE,
                      bold: true,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: 'Môn: TOÁN 9',
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: `Thời gian làm bài: ${config.durationMinutes} phút (không kể thời gian phát đề)`,
                      font: FONT_FAMILY,
                      size: TINY_SIZE,
                      italics: true,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 80 },
                  children: [
                    new TextRun({
                      text: `  MÃ ĐỀ: ${config.examCode}  `,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                      color: '1E3A8A',
                      shading: {
                        type: ShadingType.CLEAR,
                        fill: 'EFF6FF',
                        color: 'auto',
                      },
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  // Student Info Box (Editable Paper Line)
  children.push(
    new Paragraph({
      spacing: { before: 140, after: 60 },
      border: {
        top: { style: BorderStyle.SINGLE, size: 6, color: '0F172A', space: 6 },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8', space: 6 },
      },
      children: [
        new TextRun({
          text: 'Họ và tên thí sinh: ',
          font: FONT_FAMILY,
          size: SMALL_SIZE,
          bold: true,
        }),
        new TextRun({
          text: '.......................................................................  ',
          font: FONT_FAMILY,
          size: SMALL_SIZE,
        }),
        new TextRun({
          text: 'Lớp: ',
          font: FONT_FAMILY,
          size: SMALL_SIZE,
          bold: true,
        }),
        new TextRun({
          text: '................  ',
          font: FONT_FAMILY,
          size: SMALL_SIZE,
        }),
        new TextRun({
          text: 'SBD: ',
          font: FONT_FAMILY,
          size: SMALL_SIZE,
          bold: true,
        }),
        new TextRun({
          text: '................',
          font: FONT_FAMILY,
          size: SMALL_SIZE,
        }),
      ],
    })
  );

  // Scope & Total Summary Line
  children.push(
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `Phạm vi: ${scopeLabel}   •   Tổng số câu: ${questions.length} câu   •   Thang điểm: ${formatScore(grandTotal)} điểm`,
          font: FONT_FAMILY,
          size: TINY_SIZE,
          italics: true,
          color: '475569',
        }),
      ],
    })
  );

  // PART I: MCQ
  if (mcqList.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 120, after: 40 },
        children: [
          new TextRun({
            text: `PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn (${formatScore(mcqTotal)} điểm)`,
            font: FONT_FAMILY,
            size: BASE_SIZE,
            bold: true,
            color: '1E3A8A',
          }),
        ],
      }),
      new Paragraph({
        keepNext: true,
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: `Thí sinh trả lời từ câu 1 đến câu ${mcqList.length}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.`,
            font: FONT_FAMILY,
            size: SMALL_SIZE,
            italics: true,
            color: '475569',
          }),
        ],
      })
    );

    mcqList.forEach((q, idx) => {
      const ommlMap = q.preservedOmmlMap;
      children.push(
        ...buildRichParagraphs(q.prompt, {
          prefixRuns: [
            new TextRun({
              text: `Câu ${idx + 1}. `,
              font: FONT_FAMILY,
              size: BASE_SIZE,
              bold: true,
            }),
          ],
          spacingBefore: 80,
          spacingAfter: 60,
          keepNext: true,
          imageMap,
          ommlMap,
        }),
        ...buildStandaloneImageParagraphs(q, imageMap)
      );

      const opts=(q.options||[]).map((o,i)=>String.fromCharCode(65+i)+'. '+o.replace(/^[A-D][.):]\s*/,'').trim());
      const simple=opts.length===4&&opts.every(o=>!/[\r\n]|\\begin|\[\[IMG:|\$\$/.test(o));
      const cols=simple&&opts.every(o=>o.length<=13&&!/\\|\^|_/.test(o))?4:
        simple&&opts.every(o=>o.length<=34)?2:1;
      if(cols===1){
        opts.forEach((o,i)=>children.push(...buildRichParagraphs(o,{
          indentLeft:320,spacingAfter:45,imageMap,ommlMap,keepNext:i<opts.length-1&&opts.every(x=>x.length<120)
        })));
      }else{
        children.push(new Table({
          width:{size:100,type:WidthType.PERCENTAGE},layout:TableLayoutType.FIXED,borders:NO_BORDERS,
          columnWidths:Array(cols).fill(Math.floor(9812/cols)),
          rows:Array.from({length:4/cols},(_,row)=>new TableRow({
            cantSplit:true,
            children:opts.slice(row*cols,(row+1)*cols).map(o=>new TableCell({
              width:{size:100/cols,type:WidthType.PERCENTAGE},verticalAlign:VerticalAlign.CENTER,
              margins:{top:25,bottom:40,left:100,right:60},
              children:buildRichParagraphs('**'+o.slice(0,2)+'**'+o.slice(2),{
                spacingAfter:20,imageMap,ommlMap,keepNext:row<4/cols-1
              })
            }))
          }))
        }));
      }
    });
  }

  // PART II: True / False
  if (tfList.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 180, after: 40 },
        children: [
          new TextRun({
            text: `PHẦN II. Câu trắc nghiệm đúng sai (${formatScore(tfTotal)} điểm)`,
            font: FONT_FAMILY,
            size: BASE_SIZE,
            bold: true,
            color: '1E3A8A',
          }),
        ],
      }),
      new Paragraph({
        keepNext: true,
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: `Thí sinh trả lời từ câu 1 đến câu ${tfList.length}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.`,
            font: FONT_FAMILY,
            size: SMALL_SIZE,
            italics: true,
            color: '475569',
          }),
        ],
      })
    );

    tfList.forEach((q, idx) => {
      const ommlMap = q.preservedOmmlMap;
      children.push(
        ...buildRichParagraphs(q.prompt, {
          prefixRuns: [
            new TextRun({
              text: `Câu ${idx + 1}. `,
              font: FONT_FAMILY,
              size: BASE_SIZE,
              bold: true,
            }),
          ],
          spacingBefore: 100,
          spacingAfter: 60,
          keepNext: true,
          imageMap,
          ommlMap,
        }),
        ...buildStandaloneImageParagraphs(q, imageMap)
      );

      const headerRow = new TableRow({
        cantSplit:true,
        tableHeader: true,
        children: [
          new TableCell({
            width: { size: 78, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' },
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Mệnh đề',
                    font: FONT_FAMILY,
                    size: SMALL_SIZE,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 11, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' },
            margins: { top: 60, bottom: 60, left: 60, right: 60 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'Đúng',
                    font: FONT_FAMILY,
                    size: SMALL_SIZE,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 11, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' },
            margins: { top: 60, bottom: 60, left: 60, right: 60 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'Sai',
                    font: FONT_FAMILY,
                    size: SMALL_SIZE,
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
        ],
      });

      const stmtRows = (q.tfStatements || []).map((stmt, sIdx) => {
        const letter = String.fromCharCode(97 + sIdx);
        return new TableRow({
              cantSplit:true,
          children: [
            new TableCell({
              width: { size: 78, type: WidthType.PERCENTAGE },
              margins: { top: 60, bottom: 60, left: 100, right: 100 },
              children: buildRichParagraphs(stmt.statement, {
                prefixRuns: [
                  new TextRun({
                    text: `${letter}) `,
                    font: FONT_FAMILY,
                    size: BASE_SIZE,
                    bold: true,
                  }),
                ],
                spacingAfter: 20,
                imageMap,
                ommlMap: q.preservedOmmlMap,
              }),
            }),
            new TableCell({
              width: { size: 11, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: '☐', font: FONT_FAMILY, size: BASE_SIZE }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 11, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: '☐', font: FONT_FAMILY, size: BASE_SIZE }),
                  ],
                }),
              ],
            }),
          ],
        });
      });

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          layout: TableLayoutType.FIXED,
          borders: THIN_GRID_BORDERS,
          rows: [headerRow, ...stmtRows],
        }),
        new Paragraph({ spacing: { after: 80 }, children: [] })
      );
    });
  }

  // PART III: Short Answer
  if (shortList.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 180, after: 40 },
        children: [
          new TextRun({
            text: `PHẦN III. Câu trắc nghiệm trả lời ngắn (${formatScore(shortTotal)} điểm)`,
            font: FONT_FAMILY,
            size: BASE_SIZE,
            bold: true,
            color: '1E3A8A',
          }),
        ],
      }),
      new Paragraph({
        keepNext: true,
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: `Thí sinh trả lời từ câu 1 đến câu ${shortList.length}.`,
            font: FONT_FAMILY,
            size: SMALL_SIZE,
            italics: true,
            color: '475569',
          }),
        ],
      })
    );

    shortList.forEach((q, idx) => {
      children.push(
        ...buildRichParagraphs(q.prompt, {
          prefixRuns: [
            new TextRun({
              text: `Câu ${idx + 1}. `,
              font: FONT_FAMILY,
              size: BASE_SIZE,
              bold: true,
            }),
          ],
          spacingBefore: 80,
          spacingAfter: 40,
          keepNext: true,
          imageMap,
          ommlMap: q.preservedOmmlMap,
        }),
        ...buildStandaloneImageParagraphs(q, imageMap),
        new Paragraph({
          indent: { left: 280 },
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: 'Đáp số: ...........................................................',
              font: FONT_FAMILY,
              size: SMALL_SIZE,
              bold: true,
              color: '334155',
            }),
          ],
        })
      );
    });
  }

  // PART IV: Essay (No answer hints on student exam paper)
  if (essayList.length > 0) {
    const groupedEssay4ab = isGroupedEssay4ab(essayList, config);
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 180, after: 40 },
        children: [
          new TextRun({
            text: `PHẦN IV. Tự luận (${formatScore(essayTotal)} điểm)`,
            font: FONT_FAMILY,
            size: BASE_SIZE,
            bold: true,
            color: '1E3A8A',
          }),
        ],
      }),
      new Paragraph({
        keepNext: true,
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: groupedEssay4ab
              ? 'Thí sinh trình bày lời giải chi tiết từ bài 1 đến bài 4.'
              : `Thí sinh trình bày lời giải chi tiết từ câu 1 đến câu ${essayList.length}.`,
            font: FONT_FAMILY,
            size: SMALL_SIZE,
            italics: true,
            color: '475569',
          }),
        ],
      })
    );

    essayList.forEach((q, idx) => {
      const qEssayPts = getQuestionPointValue(q, config, config.essayPoints);
      if (groupedEssay4ab && idx === 3) {
        const nextPts = getQuestionPointValue(essayList[4], config, config.essayPoints);
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 80, after: 30 },
            children: [
              new TextRun({
                text: `Bài 4 (${formatScore(Number((qEssayPts + nextPts).toFixed(2)))} điểm).`,
                font: FONT_FAMILY,
                size: BASE_SIZE,
                bold: true,
              }),
            ],
          })
        );
      }

      const prefixText = groupedEssay4ab
        ? idx === 3
          ? `a) (${formatScore(qEssayPts)} điểm). `
          : idx === 4
          ? `b) (${formatScore(qEssayPts)} điểm). `
          : `Bài ${idx + 1} (${formatScore(qEssayPts)} điểm). `
        : `Câu ${idx + 1} (${formatScore(qEssayPts)} điểm). `;

      children.push(
        ...buildRichParagraphs(q.prompt, {
          prefixRuns: [
            new TextRun({
              text: prefixText,
              font: FONT_FAMILY,
              size: BASE_SIZE,
              bold: true,
            }),
          ],
          spacingBefore: groupedEssay4ab && (idx === 3 || idx === 4) ? 30 : 80,
          spacingAfter: groupedEssay4ab && idx === 3 ? 60 : 120,
          imageMap,
          ommlMap: q.preservedOmmlMap,
        }),
        ...buildStandaloneImageParagraphs(q, imageMap)
      );
    });
  }

  // Closing Exam Banner
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240, after: 40 },
      children: [
        new TextRun({
          text: '---------------- HẾT ----------------',
          font: FONT_FAMILY,
          size: BASE_SIZE,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: 'Thí sinh không được sử dụng tài liệu. Giám thị coi thi không giải thích gì thêm.',
          font: FONT_FAMILY,
          size: SMALL_SIZE,
          italics: true,
          color: '475569',
        }),
      ],
    })
  );

  // Optional Teacher Answer Key & Detailed Solutions on a fresh page
  if (includeAnswerKey) {
    const isAnGiangKey = Boolean(config.isAnGiangFormat || config.headerAgencyLine?.trim());

    if (isAnGiangKey) {
      const agencyLine = (
        config.headerAgencyLine?.trim() || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO AN GIANG'
      ).toUpperCase();
      const schoolYear = config.schoolYear?.trim() || '2026-2027';
      const AG_BORDERS = {
        top: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
        bottom: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
        left: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
        right: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '334155' },
        insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '334155' },
      };

      children.push(
        new Paragraph({
          pageBreakBefore: true,
          spacing: { after: 0 },
          children: [],
        }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          layout: TableLayoutType.FIXED,
          borders: NO_BORDERS,
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  width: { size: 46, type: WidthType.PERCENTAGE },
                  verticalAlign: VerticalAlign.TOP,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: agencyLine,
                          font: FONT_FAMILY,
                          size: SMALL_SIZE,
                          bold: true,
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: '*',
                          font: FONT_FAMILY,
                          size: SMALL_SIZE,
                          bold: true,
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 54, type: WidthType.PERCENTAGE },
                  verticalAlign: VerticalAlign.TOP,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: config.title.toUpperCase(),
                          font: FONT_FAMILY,
                          size: SMALL_SIZE,
                          bold: true,
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: `Môn Toán. Năm học: ${schoolYear}`,
                          font: FONT_FAMILY,
                          size: SMALL_SIZE,
                          bold: true,
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: `Thời gian: ${config.durationMinutes} phút`,
                          font: FONT_FAMILY,
                          size: SMALL_SIZE,
                          bold: true,
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 140, after: 140 },
          children: [
            new TextRun({
              text: 'ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM',
              font: FONT_FAMILY,
              size: BASE_SIZE,
              bold: true,
            }),
          ],
        })
      );

      // PHẦN I: Horizontal answer table
      if (mcqList.length > 0) {
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 80, after: 60 },
            children: [
              new TextRun({
                text: `PHẦN I. (${formatScoreComma(mcqTotal)} điểm) Câu trắc nghiệm nhiều phương án lựa chọn.`,
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                bold: true,
              }),
            ],
          })
        );

        const chunkSize = 12;
        for (let start = 0; start < mcqList.length; start += chunkSize) {
          const slice = mcqList.slice(start, start + chunkSize);
          const colW = Number((89 / slice.length).toFixed(2));

          children.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              layout: TableLayoutType.FIXED,
              borders: AG_BORDERS,
              rows: [
                new TableRow({
                  cantSplit: true,
                  children: [
                    new TableCell({
                      width: { size: 11, type: WidthType.PERCENTAGE },
                      verticalAlign: VerticalAlign.CENTER,
                      margins: { top: 45, bottom: 45, left: 40, right: 40 },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [
                            new TextRun({
                              text: 'Câu',
                              font: FONT_FAMILY,
                              size: SMALL_SIZE,
                              bold: true,
                            }),
                          ],
                        }),
                      ],
                    }),
                    ...slice.map(
                      (_, idx) =>
                        new TableCell({
                          width: { size: colW, type: WidthType.PERCENTAGE },
                          verticalAlign: VerticalAlign.CENTER,
                          margins: { top: 45, bottom: 45, left: 20, right: 20 },
                          children: [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              children: [
                                new TextRun({
                                  text: String(start + idx + 1),
                                  font: FONT_FAMILY,
                                  size: SMALL_SIZE,
                                  bold: true,
                                }),
                              ],
                            }),
                          ],
                        })
                    ),
                  ],
                }),
                new TableRow({
                  cantSplit: true,
                  children: [
                    new TableCell({
                      width: { size: 11, type: WidthType.PERCENTAGE },
                      verticalAlign: VerticalAlign.CENTER,
                      margins: { top: 45, bottom: 45, left: 40, right: 40 },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [
                            new TextRun({
                              text: 'Đáp án',
                              font: FONT_FAMILY,
                              size: SMALL_SIZE,
                              bold: true,
                            }),
                          ],
                        }),
                      ],
                    }),
                    ...slice.map((q) => {
                      const letter = 'ABCD'[q.correctOptionIndex ?? -1] || '—';
                      return new TableCell({
                        width: { size: colW, type: WidthType.PERCENTAGE },
                        verticalAlign: VerticalAlign.CENTER,
                        margins: { top: 45, bottom: 45, left: 20, right: 20 },
                        children: [
                          new Paragraph({
                            alignment: AlignmentType.CENTER,
                            children: [
                              new TextRun({
                                text: letter,
                                font: FONT_FAMILY,
                                size: SMALL_SIZE,
                              }),
                            ],
                          }),
                        ],
                      });
                    }),
                  ],
                }),
              ],
            }),
            new Paragraph({ spacing: { after: 80 }, children: [] })
          );
        }
      }

      // PHẦN II: Horizontal grouped Đúng/Sai table
      if (tfList.length > 0) {
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 100, after: 60 },
            children: [
              new TextRun({
                text: `PHẦN II. (${formatScoreComma(tfTotal)} điểm) Câu trắc nghiệm đúng sai.`,
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                bold: true,
              }),
            ],
          })
        );

        const tfChunkSize = tfList.length <= 4 ? tfList.length : 3;
        for (let start = 0; start < tfList.length; start += tfChunkSize) {
          const slice = tfList.slice(start, start + tfChunkSize);
          const subW = Number((89 / (slice.length * 4)).toFixed(2));

          children.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              layout: TableLayoutType.FIXED,
              borders: AG_BORDERS,
              rows: [
                new TableRow({
                  cantSplit: true,
                  children: [
                    new TableCell({
                      width: { size: 11, type: WidthType.PERCENTAGE },
                      verticalAlign: VerticalAlign.CENTER,
                      margins: { top: 45, bottom: 45, left: 40, right: 40 },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.LEFT,
                          children: [
                            new TextRun({
                              text: 'Câu',
                              font: FONT_FAMILY,
                              size: SMALL_SIZE,
                              bold: true,
                            }),
                          ],
                        }),
                      ],
                    }),
                    ...slice.map(
                      (_, idx) =>
                        new TableCell({
                          width: { size: subW * 4, type: WidthType.PERCENTAGE },
                          columnSpan: 4,
                          verticalAlign: VerticalAlign.CENTER,
                          margins: { top: 45, bottom: 45, left: 20, right: 20 },
                          children: [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              children: [
                                new TextRun({
                                  text: String(start + idx + 1),
                                  font: FONT_FAMILY,
                                  size: SMALL_SIZE,
                                  bold: true,
                                }),
                              ],
                            }),
                          ],
                        })
                    ),
                  ],
                }),
                new TableRow({
                  cantSplit: true,
                  children: [
                    new TableCell({
                      width: { size: 11, type: WidthType.PERCENTAGE },
                      verticalAlign: VerticalAlign.CENTER,
                      margins: { top: 45, bottom: 45, left: 40, right: 40 },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.LEFT,
                          children: [
                            new TextRun({
                              text: 'Đáp án',
                              font: FONT_FAMILY,
                              size: SMALL_SIZE,
                              bold: true,
                            }),
                          ],
                        }),
                      ],
                    }),
                    ...slice.flatMap((q) =>
                      Array.from({ length: 4 }, (_, sIdx) => {
                        const stmt = q.tfStatements?.[sIdx];
                        const mark = stmt ? (stmt.isCorrect ? 'Đ' : 'S') : '—';
                        return new TableCell({
                          width: { size: subW, type: WidthType.PERCENTAGE },
                          verticalAlign: VerticalAlign.CENTER,
                          margins: { top: 45, bottom: 45, left: 15, right: 15 },
                          children: [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              children: [
                                new TextRun({
                                  text: mark,
                                  font: FONT_FAMILY,
                                  size: SMALL_SIZE,
                                }),
                              ],
                            }),
                          ],
                        });
                      })
                    ),
                  ],
                }),
              ],
            }),
            new Paragraph({ spacing: { after: 80 }, children: [] })
          );
        }
      }

      // PHẦN III: Horizontal Short Answer table
      if (shortList.length > 0) {
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 100, after: 60 },
            children: [
              new TextRun({
                text: `PHẦN III. (${formatScoreComma(shortTotal)} điểm) Câu trắc nghiệm trả lời ngắn.`,
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                bold: true,
              }),
            ],
          })
        );

        const shortChunkSize = 6;
        for (let start = 0; start < shortList.length; start += shortChunkSize) {
          const slice = shortList.slice(start, start + shortChunkSize);
          const colW = Number((83 / slice.length).toFixed(2));

          children.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              layout: TableLayoutType.FIXED,
              borders: AG_BORDERS,
              rows: [
                new TableRow({
                  cantSplit: true,
                  children: [
                    new TableCell({
                      width: { size: 17, type: WidthType.PERCENTAGE },
                      verticalAlign: VerticalAlign.CENTER,
                      margins: { top: 45, bottom: 45, left: 60, right: 60 },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.LEFT,
                          children: [
                            new TextRun({
                              text: 'Câu',
                              font: FONT_FAMILY,
                              size: SMALL_SIZE,
                              bold: true,
                            }),
                          ],
                        }),
                      ],
                    }),
                    ...slice.map(
                      (_, idx) =>
                        new TableCell({
                          width: { size: colW, type: WidthType.PERCENTAGE },
                          verticalAlign: VerticalAlign.CENTER,
                          margins: { top: 45, bottom: 45, left: 40, right: 40 },
                          children: [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              children: [
                                new TextRun({
                                  text: String(start + idx + 1),
                                  font: FONT_FAMILY,
                                  size: SMALL_SIZE,
                                  bold: true,
                                }),
                              ],
                            }),
                          ],
                        })
                    ),
                  ],
                }),
                new TableRow({
                  cantSplit: true,
                  children: [
                    new TableCell({
                      width: { size: 17, type: WidthType.PERCENTAGE },
                      verticalAlign: VerticalAlign.CENTER,
                      margins: { top: 45, bottom: 45, left: 60, right: 60 },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.LEFT,
                          children: [
                            new TextRun({
                              text: 'Đáp án',
                              font: FONT_FAMILY,
                              size: SMALL_SIZE,
                              bold: true,
                            }),
                          ],
                        }),
                      ],
                    }),
                    ...slice.map(
                      (q) =>
                        new TableCell({
                          width: { size: colW, type: WidthType.PERCENTAGE },
                          verticalAlign: VerticalAlign.CENTER,
                          margins: { top: 45, bottom: 45, left: 40, right: 40 },
                          children: [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              children: [
                                ...shortKey735(q),
                              ],
                            }),
                          ],
                        })
                    ),
                  ],
                }),
              ],
            }),
            new Paragraph({ spacing: { after: 80 }, children: [] })
          );
        }
      }

      // PHẦN IV: Essay Rubric Table (Câu/Bài | Nội dung | Điểm)
      if (essayList.length > 0) {
        const groupedEssay4ab = isGroupedEssay4ab(essayList, config);
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 100, after: 60 },
            children: [
              new TextRun({
                text: `PHẦN IV: (${formatScoreComma(essayTotal)} điểm) Tự luận`,
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                bold: true,
              }),
            ],
          })
        );

        const essayHeaderRow = new TableRow({
          tableHeader: true,
          cantSplit: true,
          children: [
            { text: groupedEssay4ab ? 'Bài' : 'Câu', w: 10 },
            { text: 'Nội dung', w: 76 },
            { text: 'Điểm', w: 14 },
          ].map(
            (col) =>
              new TableCell({
                width: { size: col.w, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 50, bottom: 50, left: 60, right: 60 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: col.text,
                        font: FONT_FAMILY,
                        size: SMALL_SIZE,
                        bold: true,
                      }),
                    ],
                  }),
                ],
              })
          ),
        });

        const essayRows: TableRow[] = [];
        essayList.forEach((q, idx) => {
          const essayLabel = getEssayRowLabel(idx, groupedEssay4ab);
          const steps =
            q.essayRubric && q.essayRubric.length > 0
              ? q.essayRubric
              : [
                  {
                    step:
                      q.essaySolution ||
                      q.explanation ||
                      'Trình bày lời giải chi tiết đúng yêu cầu.',
                    points: getQuestionPointValue(q, config, config.essayPoints),
                  },
                ];

          steps.forEach((r, rIdx) => {
            essayRows.push(
              new TableRow({
                cantSplit: true,
                children: [
                  new TableCell({
                    width: { size: 10, type: WidthType.PERCENTAGE },
                    verticalMerge:
                      rIdx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
                    verticalAlign: VerticalAlign.CENTER,
                    margins: { top: 45, bottom: 45, left: 40, right: 40 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children:
                          rIdx === 0
                            ? [
                                new TextRun({
                                  text: essayLabel,
                                  font: FONT_FAMILY,
                                  size: SMALL_SIZE,
                                }),
                              ]
                            : [],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 76, type: WidthType.PERCENTAGE },
                    verticalAlign: VerticalAlign.CENTER,
                    margins: { top: 45, bottom: 45, left: 80, right: 80 },
                    children: buildRichParagraphs(r.step, {
                      style: { size: SMALL_SIZE },
                      spacingAfter: 20,
                      imageMap,
                      ommlMap: q.preservedOmmlMap,
                    }),
                  }),
                  new TableCell({
                    width: { size: 14, type: WidthType.PERCENTAGE },
                    verticalAlign: VerticalAlign.CENTER,
                    margins: { top: 45, bottom: 45, left: 40, right: 40 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new TextRun({
                            text: formatScoreComma(r.points),
                            font: FONT_FAMILY,
                            size: SMALL_SIZE,
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              })
            );
          });
        });

        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            borders: AG_BORDERS,
            rows: [essayHeaderRow, ...essayRows],
          })
        );
      }

      children.push(
        new Paragraph({
          spacing: { before: 140, after: 100 },
          children: [
            new TextRun({
              text: 'Chú ý: ',
              font: FONT_FAMILY,
              size: SMALL_SIZE,
              bold: true,
              italics: true,
            }),
            new TextRun({
              text: 'Học sinh làm cách khác đúng vẫn được cho điểm.',
              font: FONT_FAMILY,
              size: SMALL_SIZE,
              italics: true,
            }),
          ],
        })
      );

      const hasObjectiveExplanations = [...mcqList, ...tfList, ...shortList].some((q) =>
        Boolean(solution735(q))
      );
      if (hasObjectiveExplanations) {
        children.push(
          new Paragraph({
            pageBreakBefore: true,
            keepNext: true,
            spacing: { after: 100 },
            children: [
              new TextRun({
                text: 'HƯỚNG DẪN GIẢI CHI TIẾT PHẦN TRẮC NGHIỆM (THAM KHẢO)',
                font: FONT_FAMILY,
                size: BASE_SIZE,
                bold: true,
                color: '1E3A8A',
              }),
            ],
          })
        );

        const appendObjSol = (list: Question[], prefix: string) => {
          list.forEach((q, idx) => {
            if (!solution735(q)) return;
            children.push(
              ...buildRichParagraphs(solution735(q), {
                prefixRuns: [
                  new TextRun({
                    text: `${prefix} — Câu ${idx + 1}: `,
                    font: FONT_FAMILY,
                    size: SMALL_SIZE,
                    bold: true,
                    color: '1E3A8A',
                  }),
                ],
                style: { size: SMALL_SIZE },
                spacingBefore: 50,
                spacingAfter: 50,
                imageMap,
                ommlMap: q.preservedOmmlMap,
              })
            );
          });
        };

        if (mcqList.length > 0) appendObjSol(mcqList, 'Phần I (Trắc nghiệm)');
        if (tfList.length > 0) appendObjSol(tfList, 'Phần II (Đúng/Sai)');
        if (shortList.length > 0) appendObjSol(shortList, 'Phần III (Trả lời ngắn)');
      }
    } else {
      children.push(
        new Paragraph({
          pageBreakBefore: true,
          alignment: AlignmentType.CENTER,
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: `ĐÁP ÁN & HƯỚNG DẪN CHẤM — MÃ ĐỀ ${config.examCode}`,
              font: FONT_FAMILY,
              size: 30,
              bold: true,
              color: '1E3A8A',
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 160 },
          children: [
            new TextRun({
              text: `${config.title} • Tài liệu dành cho Giáo viên`,
              font: FONT_FAMILY,
              size: SMALL_SIZE,
              italics: true,
              color: '475569',
            }),
          ],
        })
      );

      if (mcqList.length > 0) {
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 100, after: 60 },
            children: [
              new TextRun({
                text: `Phần I — Bảng đáp án Trắc nghiệm 4 lựa chọn (${formatScore(config.mcqPoints)}đ/câu):`,
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                bold: true,
              }),
            ],
          })
        );

        const colsPerRow = 6;
        const rows: TableRow[] = [];
        for (let i = 0; i < mcqList.length; i += colsPerRow) {
          const slice = mcqList.slice(i, i + colsPerRow);
          const cells = slice.map((q, offset) => {
            const letter = 'ABCD'[q.correctOptionIndex ?? -1] || '—';
            return new TableCell({
              width: { size: Math.floor(100 / colsPerRow), type: WidthType.PERCENTAGE },
              margins: { top: 50, bottom: 50, left: 60, right: 60 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: `C${i + offset + 1}: `,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                    }),
                    new TextRun({
                      text: letter,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                      color: '047857',
                    }),
                  ],
                }),
              ],
            });
          });
          while (cells.length < colsPerRow) {
            cells.push(
              new TableCell({
                width: { size: Math.floor(100 / colsPerRow), type: WidthType.PERCENTAGE },
                children: [new Paragraph({ children: [] })],
              })
            );
          }
          rows.push(new TableRow({ children: cells }));
        }
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            borders: THIN_GRID_BORDERS,
            rows,
          })
        );
      }

      if (tfList.length > 0) {
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 140, after: 60 },
            children: [
              new TextRun({
                text: `Phần II — Đáp án Trắc nghiệm Đúng / Sai (${formatScore(config.tfPoints)}đ/câu — 1 ý: 10%, 2 ý: 25%, 3 ý: 50%, 4 ý: 100%):`,
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                bold: true,
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            borders: THIN_GRID_BORDERS,
            rows: tfList.map((q, i) => {
              const summary = (q.tfStatements || [])
                .map((s, sIdx) => `${String.fromCharCode(97 + sIdx)}) ${s.isCorrect ? 'Đúng' : 'Sai'}`)
                .join('   |   ');
              return new TableRow({
              cantSplit:true,
                children: [
                  new TableCell({
                    width: { size: 16, type: WidthType.PERCENTAGE },
                    margins: { top: 50, bottom: 50, left: 80, right: 80 },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: `Câu ${i + 1}`,
                            font: FONT_FAMILY,
                            size: SMALL_SIZE,
                            bold: true,
                          }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 84, type: WidthType.PERCENTAGE },
                    margins: { top: 50, bottom: 50, left: 80, right: 80 },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: summary,
                            font: FONT_FAMILY,
                            size: SMALL_SIZE,
                            bold: true,
                            color: '047857',
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              });
            }),
          })
        );
      }

      if (shortList.length > 0) {
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 140, after: 60 },
            children: [
              new TextRun({
                text: `Phần III — Đáp án Trả lời ngắn (${formatScore(config.shortPoints)}đ/câu):`,
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                bold: true,
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            borders: THIN_GRID_BORDERS,
            rows: shortList.map(
              (q, i) =>
                new TableRow({
                  children: [
                    new TableCell({
                      width: { size: 16, type: WidthType.PERCENTAGE },
                      margins: { top: 50, bottom: 50, left: 80, right: 80 },
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: `Câu ${i + 1}`,
                              font: FONT_FAMILY,
                              size: SMALL_SIZE,
                              bold: true,
                            }),
                          ],
                        }),
                      ],
                    }),
                    new TableCell({
                      width: { size: 84, type: WidthType.PERCENTAGE },
                      margins: { top: 50, bottom: 50, left: 80, right: 80 },
                      children: [
                        new Paragraph({
                          children: [
                            ...shortKey735(q),
                          ],
                        }),
                      ],
                    }),
                  ],
                })
            ),
          })
        );
      }

      // Detailed Solutions & Essay Rubrics
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 200, after: 100 },
          children: [
            new TextRun({
              text: 'HƯỚNG DẪN GIẢI CHI TIẾT & BAREM CHẤM TỰ LUẬN',
              font: FONT_FAMILY,
              size: BASE_SIZE,
              bold: true,
              color: '1E3A8A',
            }),
          ],
        })
      );

      const appendDetailedSolutions = (list: Question[], prefix: string) => {
        list.forEach((q, idx) => {
          const bodyText =
            q.type === 'essay' && q.essaySolution
              ? `${q.essaySolution}${q.explanation && q.explanation.trim()!==q.essaySolution.trim() ? `\nGhi chú: ${q.explanation}` : ''}`
              : solution735(q);

          const isGroupedEssay =
            q.type === 'essay' && isGroupedEssay4ab(list, config);
          const itemHeading = isGroupedEssay
            ? `${prefix} — Bài ${getEssayRowLabel(idx, true)}: `
            : `${prefix} — Câu ${idx + 1}: `;
          children.push(
            ...buildRichParagraphs(bodyText, {
              prefixRuns: [
                new TextRun({
                  text: itemHeading,
                  font: FONT_FAMILY,
                  size: SMALL_SIZE,
                  bold: true,
                  color: '1E3A8A',
                }),
              ],
              style: { size: SMALL_SIZE },
              spacingBefore: 95,
              spacingAfter: 65,
              ommlMap:q.preservedOmmlMap,
              imageMap,
            })
          );

          if (q.type === 'essay' && q.essayRubric && q.essayRubric.length > 0) {
            children.push(
              new Paragraph({
                indent: { left: 240 },
                spacing: { after: 40 },
                children: [
                  new TextRun({
                    text: 'Barem chấm điểm từng bước:',
                    font: FONT_FAMILY,
                    size: SMALL_SIZE,
                    bold: true,
                    color: '047857',
                  }),
                ],
              })
            );
            q.essayRubric.forEach((r) => {
              children.push(
                ...buildRichParagraphs(`${r.step} (+${formatScore(r.points)}đ)`, {
                  prefixRuns: [
                    new TextRun({
                      text: '• ',
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                      color: '047857',
                    }),
                  ],
                  style: { size: SMALL_SIZE },
                  indentLeft: 360,
                  spacingAfter: 30,
                  imageMap,
                })
              );
            });
          }
        });
      };

      if (mcqList.length > 0) appendDetailedSolutions(mcqList, 'Phần I (Trắc nghiệm)');
      if (tfList.length > 0) appendDetailedSolutions(tfList, 'Phần II (Đúng/Sai)');
      if (shortList.length > 0) appendDetailedSolutions(shortList, 'Phần III (Trả lời ngắn)');
      if (essayList.length > 0) appendDetailedSolutions(essayList, 'Phần IV (Tự luận)');
    }
  }

  return children;
}

/**
 * 1. Export Printable & Editable Classroom Exam Paper to Microsoft Word (.docx)
 * Uses native editable Word Equations (<m:oMath>) and Times New Roman 13pt A4 layout.
 */
export async function buildExamPaperDocxBlob(
  config: ExamConfig,
  options: { includeAnswerKey?: boolean } = {}
): Promise<Blob> {
  const { includeAnswerKey = false } = options;
  const examHeaderLines = getDocumentHeaderLines(config.teacherBranding);
  const imageMap = await prepareWordImagesMap(buildExamQuestions(config));
  const footerLeft = `Đề kiểm tra Toán 9 • Mã đề ${config.examCode} • ${config.durationMinutes} phút • ${examHeaderLines.footerAuthor}`;

  return runWithOleDocxExport(() => {
    const children = buildExamPaperWordChildren(config, includeAnswerKey, false, imageMap);
    return createA4Document(children, footerLeft, examHeaderLines.footerAuthor);
  });
}

export async function exportExamPaperToWord(
  config: ExamConfig,
  options: { includeAnswerKey?: boolean } = {}
): Promise<void> {
  const { includeAnswerKey = false } = options;
  const blob = await buildExamPaperDocxBlob(config, options);
  const filename = `DeKiemTra_Toan9_MaDe_${toSafeFileSlug(config.examCode)}${includeAnswerKey ? '_KemDapAn' : ''}.docx`;
  triggerBlobDownload(blob, filename);
}

/**
 * 2. Export Student Exam Result Report to editable Microsoft Word (.docx)
 * Includes student personal info, total & component scores, anti-cheat log, and full question-by-question answers.
 */
export async function exportExamResultToWord(
  submission: ExamSubmission,
  fallbackBranding?: TeacherBranding,
  options?: { summaryOnly?: boolean }
): Promise<void> {
  const imageMap = await prepareWordImagesMap(submission.questionsSnapshot || []);
  const resultHeaderLines = getDocumentHeaderLines(
    submission.teacherBranding || fallbackBranding
  );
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

  const statusText =
    submission.status === 'locked'
      ? `Bị khóa bài do vi phạm quy chế (${submission.violationCount} lần)`
      : submission.violationCount === 0
      ? 'Hoàn thành trung thực (0 vi phạm)'
      : `Hoàn thành (Ghi nhận ${submission.violationCount} lần rời màn hình)`;

  const allowDetailedReview =
    options?.summaryOnly === false ||
    (options?.summaryOnly === undefined && Boolean(submission.allowAnswerReview));
  const isSummaryOnly = Boolean(
    options?.summaryOnly === true ||
      (!allowDetailedReview && (submission.isOnlineExam || submission.onlineRoomCode)) ||
      submission.questionsSnapshot.length === 0
  );
  const hideStudentBreakdown = Boolean(options?.summaryOnly === true);

  const footerLeft = `Kết quả Toán 9 • HS: ${submission.studentName} (${submission.studentClass}) • Mã đề ${submission.examCode} • ${resultHeaderLines.footerAuthor}`;
  const blob = await runWithOleDocxExport(() => {
  const children: (Paragraph | Table)[] = [];

  // Header
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 44, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: resultHeaderLines.topAgencyLine,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: resultHeaderLines.schoolLine,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: resultHeaderLines.teacherLine,
                      font: FONT_FAMILY,
                      size: TINY_SIZE,
                      italics: true,
                      color: '475569',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 56, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: 'PHIẾU KẾT QUẢ BÀI KIỂM TRA',
                      font: FONT_FAMILY,
                      size: 28,
                      bold: true,
                      color: '1E3A8A',
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: `Môn: Toán 9 • Mã đề: ${submission.examCode}`,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 100, after: 40 },
      children: [
        new TextRun({
          text: submission.examTitle,
          font: FONT_FAMILY,
          size: BASE_SIZE,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 140 },
      children: [
        new TextRun({
          text: `Phạm vi: ${submission.chapterFilterName}`,
          font: FONT_FAMILY,
          size: TINY_SIZE,
          italics: true,
          color: '475569',
        }),
      ],
    })
  );

  // Student Personal Info & Total Score Table
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      borders: THIN_GRID_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 66, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' },
              margins: { top: 80, bottom: 80, left: 120, right: 120 },
              children: [
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({ text: 'Họ và tên: ', font: FONT_FAMILY, size: SMALL_SIZE }),
                    new TextRun({
                      text: submission.studentName,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                    }),
                    new TextRun({ text: '   •   Lớp: ', font: FONT_FAMILY, size: SMALL_SIZE }),
                    new TextRun({
                      text: submission.studentClass,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({ text: 'Số báo danh: ', font: FONT_FAMILY, size: SMALL_SIZE }),
                    new TextRun({
                      text: submission.studentId || '—',
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                    }),
                    new TextRun({
                      text: `   •   Thời gian làm: ${mins} phút ${secs} giây`,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: `Thời điểm nộp bài: ${submittedDate}`,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                    }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({ text: 'Trạng thái: ', font: FONT_FAMILY, size: SMALL_SIZE }),
                    new TextRun({
                      text: statusText,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                      color:
                        submission.status === 'locked'
                          ? 'BE123C'
                          : submission.violationCount === 0
                          ? '047857'
                          : 'B45309',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 34, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.CENTER,
              shading: { type: ShadingType.CLEAR, fill: 'EFF6FF', color: 'auto' },
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: 'TỔNG ĐIỂM',
                      font: FONT_FAMILY,
                      size: TINY_SIZE,
                      bold: true,
                      color: '1E40AF',
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 40, after: 40 },
                  children: [
                    new TextRun({
                      text: `${formatScore(submission.totalScore)}/${formatScore(maxScore)}`,
                      font: FONT_FAMILY,
                      size: 40,
                      bold: true,
                      color: '0F172A',
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: `Xếp loại: ${rankLabel}`,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                      color: '1D4ED8',
                    }),
                  ],
                }),
                ...(hideStudentBreakdown
                  ? []
                  : [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { before: 40 },
                        children: [
                          new TextRun({
                            text: `Đúng: ${correctCount} • Sai: ${wrongCount} / ${totalQuestionsCount} câu`,
                            font: FONT_FAMILY,
                            size: TINY_SIZE,
                            bold: true,
                            color: '0F172A',
                          }),
                        ],
                      }),
                    ]),
              ],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({ spacing: { after: 100 }, children: [] })
  );

  // 4-Part Component Score Table (hidden for student summaryOnly exports)
  if (!hideStudentBreakdown) {
    const partCols = [
      { title: 'Phần I (MCQ)', earned: submission.mcqScore, max: partMax.mcq, count: counts.mcq },
      {
        title: 'Phần II (Đúng/Sai)',
        earned: submission.tfScore,
        max: partMax.true_false,
        count: counts.true_false,
      },
      {
        title: 'Phần III (Trả lời ngắn)',
        earned: submission.shortScore,
        max: partMax.short_answer,
        count: counts.short_answer,
      },
      {
        title: 'Phần IV (Tự luận)',
        earned: submission.essayScore,
        max: partMax.essay,
        count: counts.essay,
      },
    ];

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        borders: THIN_GRID_BORDERS,
        rows: [
          new TableRow({
            children: partCols.map(
              (col) =>
                new TableCell({
                  width: { size: 25, type: WidthType.PERCENTAGE },
                  shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' },
                  margins: { top: 50, bottom: 50, left: 60, right: 60 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: col.title,
                          font: FONT_FAMILY,
                          size: TINY_SIZE,
                          bold: true,
                        }),
                      ],
                    }),
                  ],
                })
            ),
          }),
          new TableRow({
            children: partCols.map(
              (col) =>
                new TableCell({
                  width: { size: 25, type: WidthType.PERCENTAGE },
                  margins: { top: 60, bottom: 60, left: 60, right: 60 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: `${formatScore(col.earned)}/${formatScore(col.max)} đ`,
                          font: FONT_FAMILY,
                          size: SMALL_SIZE,
                          bold: true,
                          color: '1D4ED8',
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: `(${col.count} câu)`,
                          font: FONT_FAMILY,
                          size: TINY_SIZE,
                          color: '64748B',
                        }),
                      ],
                    }),
                  ],
                })
            ),
          }),
        ],
      })
    );
  }

  // Violation Log if any
  if (submission.violationLogs && submission.violationLogs.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 40 },
        children: [
          new TextRun({
            text: 'Biên bản ghi nhận vi phạm chống gian lận:',
            font: FONT_FAMILY,
            size: SMALL_SIZE,
            bold: true,
            color: 'BE123C',
          }),
        ],
      })
    );
    submission.violationLogs.forEach((log) => {
      children.push(
        new Paragraph({
          indent: { left: 240 },
          spacing: { after: 30 },
          children: [
            new TextRun({
              text: `• ${log.timestamp}: `,
              font: FONT_FAMILY,
              size: TINY_SIZE,
              bold: true,
              color: 'BE123C',
            }),
            new TextRun({
              text: log.reason,
              font: FONT_FAMILY,
              size: TINY_SIZE,
            }),
          ],
        })
      );
    });
  }

  if (isSummaryOnly) {
    if (options?.summaryOnly || submission.isOnlineExam || submission.onlineRoomCode) {
      children.push(
        new Paragraph({
          spacing: { before: 180, after: 80 },
          children: [
            new TextRun({
              text: `Chế độ bảo mật kết quả bài làm: Phiếu kết quả chỉ thông báo điểm số đạt được trên tổng số điểm (${formatScore(submission.totalScore)}/${formatScore(maxScore)}). Kết quả đúng/sai và lời giải chi tiết từng câu được ẩn để đảm bảo tính công bằng.`,
              font: FONT_FAMILY,
              size: SMALL_SIZE,
              italics: true,
              color: '1E3A8A',
            }),
          ],
        })
      );
    }
  } else {
    // Detailed Question-by-Question Review
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 180, after: 100 },
        children: [
          new TextRun({
            text: `CHI TIẾT BÀI LÀM VÀ ĐÁP ÁN TỪNG CÂU (${submission.questionsSnapshot.length} CÂU)`,
            font: FONT_FAMILY,
            size: BASE_SIZE,
            bold: true,
            color: '1E3A8A',
          }),
        ],
      })
    );

    submission.questionsSnapshot.forEach((q, idx) => {
      const ans = submission.answers[q.id];
      const qScore = resolveQuestionScore(submission, q, partMax[q.type], counts[q.type]);
      const isFull = qScore.max > 0 && qScore.earned >= qScore.max;
      const isPartial = qScore.earned > 0 && qScore.earned < qScore.max;
      const scoreColor = isFull ? '047857' : isPartial ? 'B45309' : 'BE123C';

      const typeName =
        q.type === 'mcq'
          ? 'Trắc nghiệm 4 lựa chọn'
          : q.type === 'true_false'
          ? 'Trắc nghiệm Đúng / Sai'
          : q.type === 'short_answer'
          ? 'Trả lời ngắn'
          : 'Tự luận';

      let tfNote = '';
      if (q.type === 'true_false' && q.tfStatements) {
        const rightCount = q.tfStatements.filter(
          (s) => ans?.tfSelections?.[s.id] === s.isCorrect
        ).length;
        tfNote = `Đúng ${rightCount}/${q.tfStatements.length} ý • `;
      }

      // Question header line
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 120, after: 40 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 3 },
          },
          children: [
            new TextRun({
              text: `Câu ${idx + 1} (${typeName})   —   `,
              font: FONT_FAMILY,
              size: SMALL_SIZE,
              bold: true,
              color: '1E3A8A',
            }),
            new TextRun({
              text: `Điểm: ${tfNote}${formatScore(qScore.earned)}/${formatScore(qScore.max)} điểm`,
              font: FONT_FAMILY,
              size: SMALL_SIZE,
              bold: true,
              color: scoreColor,
            }),
          ],
        })
      );

      // Question prompt
      children.push(
        ...buildRichParagraphs(q.prompt, { spacingAfter: 60, keepNext: true, imageMap, ommlMap: q.preservedOmmlMap }),
        ...buildStandaloneImageParagraphs(q, imageMap)
      );

      // Type-specific review details
      if (q.type === 'mcq' && q.options) {
        q.options.forEach((opt, optIdx) => {
          const isSelected = ans?.selectedOption === optIdx;
          const isCorrect = q.correctOptionIndex === optIdx;
          const suffixRuns: TextRun[] = [];
          if (isSelected) {
            suffixRuns.push(
              new TextRun({
                text: '  [HS chọn]',
                font: FONT_FAMILY,
                size: TINY_SIZE,
                bold: true,
                color: isCorrect ? '047857' : 'BE123C',
              })
            );
          }
          if (isCorrect) {
            suffixRuns.push(
              new TextRun({
                text: '  [✓ Đáp án đúng]',
                font: FONT_FAMILY,
                size: TINY_SIZE,
                bold: true,
                color: '047857',
              })
            );
          }

          const lineChildren = [
            ...parseRichLineToChildren(opt, {
              size: SMALL_SIZE,
              bold: isCorrect || isSelected,
              color: isCorrect ? '065F46' : isSelected ? '9F1239' : '0F172A',
            }, imageMap, q.preservedOmmlMap),
            ...suffixRuns,
          ];
          children.push(
            new Paragraph({
              indent: { left: 260 },
              spacing: { after: 35 },
              children: lineChildren,
            })
          );
        });
      } else if (q.type === 'true_false' && q.tfStatements) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            borders: THIN_GRID_BORDERS,
            rows: [
              new TableRow({
                tableHeader: true,
                children: ['Mệnh đề', 'HS chọn', 'Đáp án', 'KQ'].map(
                  (h, hIdx) =>
                    new TableCell({
                      width: {
                        size: hIdx === 0 ? 64 : hIdx === 3 ? 8 : 14,
                        type: WidthType.PERCENTAGE,
                      },
                      shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' },
                      margins: { top: 40, bottom: 40, left: 70, right: 70 },
                      children: [
                        new Paragraph({
                          alignment: hIdx === 0 ? AlignmentType.LEFT : AlignmentType.CENTER,
                          children: [
                            new TextRun({
                              text: h,
                              font: FONT_FAMILY,
                              size: TINY_SIZE,
                              bold: true,
                            }),
                          ],
                        }),
                      ],
                    })
                ),
              }),
              ...q.tfStatements.map((stmt, sIdx) => {
                const letter = String.fromCharCode(97 + sIdx);
                const studentVal = ans?.tfSelections?.[stmt.id];
                const ok = studentVal === stmt.isCorrect;
                const studentStr =
                  studentVal === true ? 'Đúng' : studentVal === false ? 'Sai' : 'Chưa chọn';

                return new TableRow({
                  children: [
                    new TableCell({
                      width: { size: 64, type: WidthType.PERCENTAGE },
                      margins: { top: 40, bottom: 40, left: 70, right: 70 },
                      children: buildRichParagraphs(stmt.statement, {
                        prefixRuns: [
                          new TextRun({
                            text: `${letter}) `,
                            font: FONT_FAMILY,
                            size: SMALL_SIZE,
                            bold: true,
                          }),
                        ],
                        style: { size: SMALL_SIZE },
                        spacingAfter: 20,
                        imageMap,
                        ommlMap: q.preservedOmmlMap,
                      }),
                    }),
                    new TableCell({
                      width: { size: 14, type: WidthType.PERCENTAGE },
                      verticalAlign: VerticalAlign.CENTER,
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [
                            new TextRun({
                              text: studentStr,
                              font: FONT_FAMILY,
                              size: TINY_SIZE,
                              bold: true,
                              color: ok ? '047857' : 'BE123C',
                            }),
                          ],
                        }),
                      ],
                    }),
                    new TableCell({
                      width: { size: 14, type: WidthType.PERCENTAGE },
                      verticalAlign: VerticalAlign.CENTER,
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [
                            new TextRun({
                              text: stmt.isCorrect ? 'Đúng' : 'Sai',
                              font: FONT_FAMILY,
                              size: TINY_SIZE,
                              bold: true,
                            }),
                          ],
                        }),
                      ],
                    }),
                    new TableCell({
                      width: { size: 8, type: WidthType.PERCENTAGE },
                      verticalAlign: VerticalAlign.CENTER,
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [
                            new TextRun({
                              text: ok ? '✓' : '✗',
                              font: FONT_FAMILY,
                              size: SMALL_SIZE,
                              bold: true,
                              color: ok ? '047857' : 'BE123C',
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                });
              }),
            ],
          }),
          new Paragraph({ spacing: { after: 60 }, children: [] })
        );
      } else if (q.type === 'short_answer') {
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { after: 40 },
            children: [
              new TextRun({ text: 'Học sinh trả lời: ', font: FONT_FAMILY, size: SMALL_SIZE }),
              new TextRun({
                text: ans?.shortAnswerText || '(để trống)',
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                bold: true,
                color: isFull ? '047857' : 'BE123C',
              }),
              new TextRun({
                text: '   |   Đáp án đúng: ',
                font: FONT_FAMILY,
                size: SMALL_SIZE,
              }),
              new TextRun({
                text: q.shortAnswerKey || '',
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                bold: true,
                color: '047857',
              }),
            ],
          })
        );
      } else if (q.type === 'essay') {
        children.push(
          ...buildRichParagraphs(
            ans?.essayAnswerText || '(Học sinh không nhập nội dung tự luận)',
            {
              prefixRuns: [
                new TextRun({
                  text: 'Bài làm của học sinh: ',
                  font: FONT_FAMILY,
                  size: SMALL_SIZE,
                  bold: true,
                }),
              ],
              style: { size: SMALL_SIZE },
              indentLeft: 200,
              spacingAfter: 50,
              imageMap,
            }
          )
        );

        if (q.essaySolution) {
          children.push(
            ...buildRichParagraphs(q.essaySolution, {
              prefixRuns: [
                new TextRun({
                  text: 'Đáp án mẫu & lời giải: ',
                  font: FONT_FAMILY,
                  size: SMALL_SIZE,
                  bold: true,
                  color: '1E3A8A',
                }),
              ],
              style: { size: SMALL_SIZE },
              indentLeft: 200,
              spacingAfter: 50,
              imageMap,
            })
          );
        }

        if (q.essayRubric && q.essayRubric.length > 0) {
          children.push(
            new Paragraph({
              indent: { left: 200 },
              spacing: { after: 30 },
              children: [
                new TextRun({
                  text: 'Barem chấm điểm từng bước:',
                  font: FONT_FAMILY,
                  size: SMALL_SIZE,
                  bold: true,
                  color: '047857',
                }),
              ],
            })
          );
          q.essayRubric.forEach((r) => {
            children.push(
              ...buildRichParagraphs(`${r.step} (+${formatScore(r.points)}đ)`, {
                prefixRuns: [
                  new TextRun({
                    text: '• ',
                    font: FONT_FAMILY,
                    size: SMALL_SIZE,
                    bold: true,
                    color: '047857',
                  }),
                ],
                style: { size: SMALL_SIZE },
                indentLeft: 340,
                spacingAfter: 25,
                imageMap,
              })
            );
          });
        }
      }

      if (q.explanation) {
        children.push(
          ...buildRichParagraphs(q.explanation, {
            prefixRuns: [
              new TextRun({
                text: 'Lời giải & hướng dẫn: ',
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                bold: true,
                color: '1E3A8A',
              }),
            ],
            style: { size: SMALL_SIZE, color: '334155' },
            indentLeft: 200,
            spacingAfter: 80,
            imageMap,
            ommlMap: q.preservedOmmlMap,
          })
        );
      }
    });
  }

  return createA4Document(children, footerLeft, resultHeaderLines.footerAuthor);
  });
  const filename = `KetQua_${toSafeFileSlug(submission.studentName)}_MaDe_${toSafeFileSlug(submission.examCode)}.docx`;
  triggerBlobDownload(blob, filename);
}

/**
 * 3. Export Teacher Study Guide / Worksheet (Đề cương ôn tập) to editable Microsoft Word (.docx).
 */
export async function exportStudyGuideToWord(
  guide: StudyGuideDocumentData
): Promise<void> {
  const imageMap = await prepareWordImagesMap([
    ...guide.mcqQuestions,
    ...guide.tfQuestions,
    ...guide.shortQuestions,
    ...guide.essayQuestions,
  ]);
  const guideHeaderLines = getDocumentHeaderLines({
    displayName: guide.teacherName,
    schoolName: guide.schoolName,
    department: guide.department || '',
    address: guide.address || '',
    isPersonalized:
      Boolean(guide.teacherName.trim()) && guide.teacherName.trim() !== SYSTEM_BRAND_NAME,
  });
  const footerLeft = `${guide.title} • Toán 9 • ${guideHeaderLines.footerAuthor}`;
  const blob = await runWithOleDocxExport(() => {
  const children: (Paragraph | Table)[] = [];
  const subLetters = ['a', 'b', 'c', 'd'];

  // Official 2-column header table
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 44, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: guideHeaderLines.topAgencyLine, font: FONT_FAMILY, size: TINY_SIZE })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: guideHeaderLines.schoolLine, font: FONT_FAMILY, size: SMALL_SIZE, bold: true })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: guideHeaderLines.teacherLine, font: FONT_FAMILY, size: TINY_SIZE, italics: true })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 56, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: guide.title.toUpperCase(), font: FONT_FAMILY, size: BASE_SIZE, bold: true, color: '1E3A8A' })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: 'Môn: TOÁN 9', font: FONT_FAMILY, size: SMALL_SIZE, bold: true })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: `Phạm vi: ${guide.scopeLabel}`, font: FONT_FAMILY, size: TINY_SIZE, italics: true })],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  if (guide.assignmentNote) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 80 },
        children: [
          new TextRun({ text: 'Ghi chú giao bài: ', font: FONT_FAMILY, size: SMALL_SIZE, bold: true }),
          new TextRun({ text: guide.assignmentNote, font: FONT_FAMILY, size: SMALL_SIZE, italics: true }),
        ],
      })
    );
  }

  children.push(
    new Paragraph({
      spacing: { before: 80, after: 160 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '0F172A', space: 6 } },
      children: [
        new TextRun({
          text: 'Họ và tên học sinh: ........................................................................   Lớp: ...............',
          font: FONT_FAMILY,
          size: SMALL_SIZE,
        }),
      ],
    })
  );

  const pushSectionTitle = (title: string) => {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 180, after: 100 },
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'EFF6FF' },
        children: [new TextRun({ text: ` ${title}`, font: FONT_FAMILY, size: BASE_SIZE, bold: true, color: '1E3A8A' })],
      })
    );
  };

  const pushFormulaLine = (index: number, name: string, formula: string, note?: string) => {
    const trimmedFormula = (formula || '').trim();
    const formulaChildren: ParagraphChild[] = [
      new TextRun({ text: `${index}. ${name}: `, font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '1E3A8A' }),
    ];
    if (trimmedFormula) {
      if (/(\$|\\\(|\\\[)/.test(trimmedFormula)) {
        formulaChildren.push(...parseRichLineToChildren(trimmedFormula, { size: SMALL_SIZE }));
      } else {
        formulaChildren.push(buildDocxMath(trimmedFormula));
      }
    }
    children.push(
      new Paragraph({
        indent: { left: 240 },
        spacing: { before: 40, after: note && note.trim() ? 20 : 60, line: 276 },
        children: formulaChildren,
      })
    );
    if (note && note.trim()) {
      children.push(
        new Paragraph({
          indent: { left: 420 },
          spacing: { before: 0, after: 55, line: 260 },
          children: [
            new TextRun({ text: 'Lưu ý: ', font: FONT_FAMILY, size: TINY_SIZE, bold: true, italics: true, color: '475569' }),
            ...parseRichLineToChildren(note.trim(), { size: TINY_SIZE, italics: true, color: '475569' }),
          ],
        })
      );
    }
  };

  if (guide.includeTheory && guide.theoryItems.length > 0) {
    pushSectionTitle('A. TÓM TẮT KIẾN THỨC & CÔNG THỨC TRỌNG TÂM');
    guide.theoryItems.forEach((item, idx) => {
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 120, after: 40 },
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 3 } },
          children: [
            new TextRun({ text: `${idx + 1}. ${item.lessonTitle} `, font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '0F172A' }),
            new TextRun({ text: `(${item.chapterTitle})`, font: FONT_FAMILY, size: TINY_SIZE, italics: true, color: '475569' }),
          ],
        })
      );
      children.push(...buildRichParagraphs(item.summary, { style: { size: SMALL_SIZE }, spacingAfter: 50 }));
      if (item.keyPoints && item.keyPoints.length > 0) {
        item.keyPoints.forEach((kp) => {
          children.push(
            ...buildRichParagraphs(kp, {
              prefixRuns: [new TextRun({ text: '• ', font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '1D4ED8' })],
              style: { size: SMALL_SIZE, color: '334155' },
              indentLeft: 200,
              spacingAfter: 30,
            })
          );
        });
      }
      item.keyFormulas.forEach((f, fIdx) => {
        pushFormulaLine(fIdx + 1, f.name, f.formula, f.note);
      });
    });
  }

  if (guide.sgkExercises.length > 0) {
    pushSectionTitle(`B. BÀI TẬP SÁCH GIÁO KHOA CHỌN LỌC (${guide.sgkExercises.length} bài)`);
    guide.sgkExercises.forEach((ex, i) => {
      children.push(
        ...buildRichParagraphs(ex.question, {
          prefixRuns: [new TextRun({ text: `Bài ${i + 1} (${ex.number}): `, font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
          spacingBefore: 80,
          spacingAfter: 60,
        })
      );
      if (guide.includeAnswers) {
        children.push(
          ...buildRichParagraphs(ex.solution, {
            prefixRuns: [new TextRun({ text: 'Hướng dẫn giải: ', font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '047857' })],
            style: { size: SMALL_SIZE },
            indentLeft: 240,
            spacingAfter: 100,
          })
        );
      }
    });
  }

  if (guide.mcqQuestions.length > 0) {
    pushSectionTitle(`PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (${guide.mcqQuestions.length} câu)`);
    guide.mcqQuestions.forEach((q, idx) => {
      const ommlMap = q.preservedOmmlMap;
      children.push(
        ...buildRichParagraphs(q.prompt, {
          prefixRuns: [new TextRun({ text: `Câu ${idx + 1}. `, font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
          spacingBefore: 80,
          spacingAfter: 40,
          keepNext: true,
          imageMap,
          ommlMap,
        }),
        ...buildStandaloneImageParagraphs(q, imageMap)
      );
      const opts = q.options || [];
      const isCompact = opts.length === 4 && opts.every((o) => o.replace(/\$[^$]*\$/g, 'XXXX').length <= 44 && !o.includes('[[IMG:'));
      if (isCompact) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            borders: NO_BORDERS,
            rows: [
              new TableRow({
                children: [0, 1].map(
                  (i) =>
                    new TableCell({
                      width: { size: 50, type: WidthType.PERCENTAGE },
                      margins: { top: 20, bottom: 20, left: 240, right: 80 },
                      children: buildRichParagraphs(opts[i] || '', { spacingAfter: 20, imageMap, ommlMap }),
                    })
                ),
              }),
              new TableRow({
                children: [2, 3].map(
                  (i) =>
                    new TableCell({
                      width: { size: 50, type: WidthType.PERCENTAGE },
                      margins: { top: 20, bottom: 20, left: 240, right: 80 },
                      children: buildRichParagraphs(opts[i] || '', { spacingAfter: 20, imageMap, ommlMap }),
                    })
                ),
              }),
            ],
          })
        );
      } else {
        opts.forEach((opt) => {
          children.push(...buildRichParagraphs(opt, { indentLeft: 240, spacingAfter: 30, imageMap, ommlMap }));
        });
      }
      if (guide.includeAnswers) {
        const ansKey = ['A', 'B', 'C', 'D'][q.correctOptionIndex ?? 0];
        children.push(
          ...buildRichParagraphs(q.explanation || '', {
            prefixRuns: [new TextRun({ text: `Đáp án ${ansKey}. `, font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '047857' })],
            style: { size: SMALL_SIZE },
            indentLeft: 240,
            spacingBefore: 30,
            spacingAfter: 80,
            imageMap,
            ommlMap,
          })
        );
      }
    });
  }

  if (guide.tfQuestions.length > 0) {
    pushSectionTitle(`PHẦN II. TRẮC NGHIỆM ĐÚNG / SAI (${guide.tfQuestions.length} câu)`);
    guide.tfQuestions.forEach((q, idx) => {
      const ommlMap = q.preservedOmmlMap;
      children.push(
        ...buildRichParagraphs(q.prompt, {
          prefixRuns: [new TextRun({ text: `Câu ${idx + 1}. `, font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
          spacingBefore: 80,
          spacingAfter: 40,
          keepNext: true,
          imageMap,
          ommlMap,
        }),
        ...buildStandaloneImageParagraphs(q, imageMap)
      );
      (q.tfStatements || []).forEach((st, si) => {
        const lineChildren: ParagraphChild[] = [
          new TextRun({ text: `${subLetters[si]}) `, font: FONT_FAMILY, size: BASE_SIZE, bold: true }),
          ...parseRichLineToChildren(st.statement, {}, imageMap, ommlMap),
        ];
        if (guide.includeAnswers) {
          lineChildren.push(
            new TextRun({
              text: `  [${st.isCorrect ? 'Đúng' : 'Sai'}]`,
              font: FONT_FAMILY,
              size: SMALL_SIZE,
              bold: true,
              color: st.isCorrect ? '047857' : 'B91C1C',
            })
          );
        }
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { before: 20, after: 35, line: 276 },
            children: lineChildren,
          })
        );
      });
      if (guide.includeAnswers && q.explanation) {
        children.push(
          ...buildRichParagraphs(q.explanation, {
            prefixRuns: [new TextRun({ text: 'Giải thích: ', font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '047857' })],
            style: { size: SMALL_SIZE },
            indentLeft: 240,
            spacingAfter: 80,
            imageMap,
            ommlMap,
          })
        );
      }
    });
  }

  if (guide.shortQuestions.length > 0) {
    pushSectionTitle(`PHẦN III. TRẢ LỜI NGẮN (${guide.shortQuestions.length} câu)`);
    guide.shortQuestions.forEach((q, idx) => {
      const ommlMap = q.preservedOmmlMap;
      children.push(
        ...buildRichParagraphs(q.prompt, {
          prefixRuns: [new TextRun({ text: `Câu ${idx + 1}. `, font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
          spacingBefore: 80,
          spacingAfter: 40,
          imageMap,
          ommlMap,
        }),
        ...buildStandaloneImageParagraphs(q, imageMap)
      );
      if (guide.includeAnswers) {
        children.push(
          ...buildRichParagraphs(q.explanation || '', {
            prefixRuns: [new TextRun({ text: `Đáp số: ${q.shortAnswerKey || ''}. `, font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '047857' })],
            style: { size: SMALL_SIZE },
            indentLeft: 240,
            spacingAfter: 80,
            imageMap,
            ommlMap,
          })
        );
      } else {
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { before: 20, after: 80 },
            children: [
              new TextRun({
                text: 'Trả lời: ............................................................',
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                color: '64748B',
              }),
            ],
          })
        );
      }
    });
  }

  if (guide.essayQuestions.length > 0) {
    pushSectionTitle(`PHẦN IV. TỰ LUẬN (${guide.essayQuestions.length} câu)`);
    guide.essayQuestions.forEach((q, idx) => {
      const ommlMap = q.preservedOmmlMap;
      children.push(
        ...buildRichParagraphs(q.prompt, {
          prefixRuns: [new TextRun({ text: `Câu ${idx + 1}. `, font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
          spacingBefore: 80,
          spacingAfter: 50,
          imageMap,
          ommlMap,
        }),
        ...buildStandaloneImageParagraphs(q, imageMap)
      );
      if (guide.includeAnswers) {
        children.push(
          ...buildRichParagraphs(q.essaySolution || q.explanation || '', {
            prefixRuns: [new TextRun({ text: 'Lời giải chi tiết: ', font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '047857' })],
            style: { size: SMALL_SIZE },
            indentLeft: 240,
            spacingAfter: 100,
            imageMap,
            ommlMap,
          })
        );
      }
    });
  }

  if (guide.includeAnswers && guide.mcqQuestions.length > 0) {
    pushSectionTitle('BẢNG ĐÁP ÁN NHANH — TRẮC NGHIỆM NHIỀU LỰA CHỌN');
    const cols = 10;
    const rows: TableRow[] = [];
    for (let start = 0; start < guide.mcqQuestions.length; start += cols) {
      const slice = guide.mcqQuestions.slice(start, start + cols);
      rows.push(
        new TableRow({
          children: slice.map(
            (_q, offset) =>
              new TableCell({
                width: { size: Math.floor(100 / slice.length), type: WidthType.PERCENTAGE },
                shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
                margins: { top: 40, bottom: 40, left: 40, right: 40 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: `C${start + offset + 1}`, font: FONT_FAMILY, size: TINY_SIZE, bold: true })],
                  }),
                ],
              })
          ),
        }),
        new TableRow({
          children: slice.map(
            (q) =>
              new TableCell({
                width: { size: Math.floor(100 / slice.length), type: WidthType.PERCENTAGE },
                margins: { top: 40, bottom: 40, left: 40, right: 40 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: ['A', 'B', 'C', 'D'][q.correctOptionIndex ?? 0],
                        font: FONT_FAMILY,
                        size: SMALL_SIZE,
                        bold: true,
                        color: '047857',
                      }),
                    ],
                  }),
                ],
              })
          ),
        })
      );
    }
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        borders: THIN_GRID_BORDERS,
        rows,
      })
    );
  }

  return createA4Document(children, footerLeft, guideHeaderLines.footerAuthor);
  });
  const filename = `DeCuong_Toan9_${toSafeFileSlug(guide.scopeLabel)}${guide.includeAnswers ? '_KemDapAn' : ''}.docx`;
  triggerBlobDownload(blob, filename);
}

/**
 * 4. Export a complete Multi-Variant Mixed Exam Set (e.g., Mã đề 101, 102, 103, 104)
 * to editable Microsoft Word (.docx) with native OMML math equations + Master Comparison Answer Keys.
 */
export async function buildMixedExamSetDocxBlob(
  variants: MixedExamVariant[],
  config: ExamConfig,
  options: {
    includeAnswerKey?: boolean;
    scopeLabel?: string;
  } = {}
): Promise<Blob | null> {
  if (!variants || variants.length === 0) return null;

  const { includeAnswerKey = true } = options;
  const examHeaderLines = getDocumentHeaderLines(config.teacherBranding);
  const scopeLabel = options.scopeLabel || getExamScopeLabel(config);
  const allVariantQuestions = variants.flatMap((v) => v.questions);
  const imageMap = await prepareWordImagesMap(allVariantQuestions);
  const footerLeft = `${config.title} • Bộ ${variants.length} mã đề • ${examHeaderLines.footerAuthor}`;

  return runWithOleDocxExport(() => {
  const children: (Paragraph | Table)[] = [];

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

    if (vIdx > 0) {
      children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
    }

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        borders: NO_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 44, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.TOP,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: examHeaderLines.topAgencyLine, font: FONT_FAMILY, size: SMALL_SIZE })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: examHeaderLines.schoolLine, font: FONT_FAMILY, size: SMALL_SIZE, bold: true })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 40 },
                    children: [new TextRun({ text: examHeaderLines.teacherLine, font: FONT_FAMILY, size: TINY_SIZE, italics: true, color: '475569' })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 56, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.TOP,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: config.title.toUpperCase(), font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: 'Môn: TOÁN 9', font: FONT_FAMILY, size: SMALL_SIZE, bold: true })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [new TextRun({ text: `Thời gian làm bài: ${config.durationMinutes} phút (không kể thời gian phát đề)`, font: FONT_FAMILY, size: TINY_SIZE, italics: true })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 80 },
                    children: [
                      new TextRun({
                        text: `  MÃ ĐỀ: ${variant.examCode}  `,
                        font: FONT_FAMILY,
                        size: SMALL_SIZE,
                        bold: true,
                        color: '1E3A8A',
                        shading: { type: ShadingType.CLEAR, fill: 'EFF6FF', color: 'auto' },
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new Paragraph({
        spacing: { before: 120, after: 60 },
        border: {
          top: { style: BorderStyle.SINGLE, size: 6, color: '0F172A', space: 6 },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8', space: 6 },
        },
        children: [
          new TextRun({ text: 'Họ và tên thí sinh: ', font: FONT_FAMILY, size: SMALL_SIZE, bold: true }),
          new TextRun({ text: '.......................................................................  ', font: FONT_FAMILY, size: SMALL_SIZE }),
          new TextRun({ text: 'Lớp: ', font: FONT_FAMILY, size: SMALL_SIZE, bold: true }),
          new TextRun({ text: '................  ', font: FONT_FAMILY, size: SMALL_SIZE }),
          new TextRun({ text: 'SBD: ', font: FONT_FAMILY, size: SMALL_SIZE, bold: true }),
          new TextRun({ text: '................', font: FONT_FAMILY, size: SMALL_SIZE }),
        ],
      }),
      new Paragraph({
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: `Nguồn đề: ${scopeLabel}   •   Tổng số câu: ${questions.length} câu   •   Thang điểm: ${formatScore(grandTotal)} điểm`,
            font: FONT_FAMILY,
            size: TINY_SIZE,
            italics: true,
            color: '475569',
          }),
        ],
      })
    );

    if (mcqList.length > 0) {
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 100, after: 40 },
          children: [new TextRun({ text: `PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn (${formatScore(mcqTotal)} điểm)`, font: FONT_FAMILY, size: BASE_SIZE, bold: true, color: '1E3A8A' })],
        }),
        new Paragraph({
          keepNext: true,
          spacing: { after: 80 },
          children: [new TextRun({ text: `Thí sinh trả lời từ câu 1 đến câu ${mcqList.length}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.`, font: FONT_FAMILY, size: SMALL_SIZE, italics: true, color: '475569' })],
        })
      );
      mcqList.forEach((q, idx) => {
        const ommlMap = q.preservedOmmlMap;
        children.push(
          ...buildRichParagraphs(q.prompt, {
            prefixRuns: [new TextRun({ text: `Câu ${idx + 1}. `, font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
            spacingBefore: 80,
            spacingAfter: 40,
            keepNext: true,
            imageMap,
            ommlMap,
          }),
          ...buildStandaloneImageParagraphs(q, imageMap)
        );
        const opts = q.options || [];
        const isCompact = opts.length === 4 && opts.every((o) => o.length <= 38 && !o.includes('\\begin{') && !o.includes('[[IMG:'));
        if (isCompact) {
          children.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              layout: TableLayoutType.FIXED,
              borders: NO_BORDERS,
              rows: [
                new TableRow({
                  children: [0, 1].map((i) => new TableCell({ width: { size: 50, type: WidthType.PERCENTAGE }, margins: { top: 20, bottom: 20, left: 180, right: 80 }, children: buildRichParagraphs(opts[i] || '', { spacingAfter: 20, imageMap, ommlMap }) })),
                }),
                new TableRow({
                  children: [2, 3].map((i) => new TableCell({ width: { size: 50, type: WidthType.PERCENTAGE }, margins: { top: 20, bottom: 40, left: 180, right: 80 }, children: buildRichParagraphs(opts[i] || '', { spacingAfter: 20, imageMap, ommlMap }) })),
                }),
              ],
            })
          );
        } else {
          opts.forEach((opt) => {
            children.push(...buildRichParagraphs(opt, { indentLeft: 320, spacingAfter: 35, imageMap, ommlMap }));
          });
        }
      });
    }

    if (tfList.length > 0) {
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 160, after: 40 },
          children: [new TextRun({ text: `PHẦN II. Câu trắc nghiệm đúng sai (${formatScore(tfTotal)} điểm)`, font: FONT_FAMILY, size: BASE_SIZE, bold: true, color: '1E3A8A' })],
        }),
        new Paragraph({
          keepNext: true,
          spacing: { after: 80 },
          children: [new TextRun({ text: `Thí sinh trả lời từ câu 1 đến câu ${tfList.length}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.`, font: FONT_FAMILY, size: SMALL_SIZE, italics: true, color: '475569' })],
        })
      );
      tfList.forEach((q, idx) => {
        const ommlMap = q.preservedOmmlMap;
        children.push(
          ...buildRichParagraphs(q.prompt, {
            prefixRuns: [new TextRun({ text: `Câu ${idx + 1}. `, font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
            spacingBefore: 80,
            spacingAfter: 50,
            keepNext: true,
            imageMap,
            ommlMap,
          }),
          ...buildStandaloneImageParagraphs(q, imageMap)
        );
        const headerRow = new TableRow({
          tableHeader: true,
          children: [
            new TableCell({ width: { size: 78, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' }, margins: { top: 50, bottom: 50, left: 90, right: 90 }, children: [new Paragraph({ children: [new TextRun({ text: 'Mệnh đề', font: FONT_FAMILY, size: SMALL_SIZE, bold: true })] })] }),
            new TableCell({ width: { size: 11, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' }, margins: { top: 50, bottom: 50, left: 50, right: 50 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Đúng', font: FONT_FAMILY, size: SMALL_SIZE, bold: true })] })] }),
            new TableCell({ width: { size: 11, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' }, margins: { top: 50, bottom: 50, left: 50, right: 50 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Sai', font: FONT_FAMILY, size: SMALL_SIZE, bold: true })] })] }),
          ],
        });
        const stmtRows = (q.tfStatements || []).map((stmt, sIdx) => new TableRow({
          children: [
            new TableCell({
              width: { size: 78, type: WidthType.PERCENTAGE },
              margins: { top: 50, bottom: 50, left: 90, right: 90 },
              children: buildRichParagraphs(stmt.statement, {
                prefixRuns: [new TextRun({ text: `${String.fromCharCode(97 + sIdx)}) `, font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
                spacingAfter: 20,
                imageMap,
                ommlMap,
              }),
            }),
            new TableCell({ width: { size: 11, type: WidthType.PERCENTAGE }, verticalAlign: VerticalAlign.CENTER, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '☐', font: FONT_FAMILY, size: BASE_SIZE })] })] }),
            new TableCell({ width: { size: 11, type: WidthType.PERCENTAGE }, verticalAlign: VerticalAlign.CENTER, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '☐', font: FONT_FAMILY, size: BASE_SIZE })] })] }),
          ],
        }));
        children.push(
          new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, layout: TableLayoutType.FIXED, borders: THIN_GRID_BORDERS, rows: [headerRow, ...stmtRows] }),
          new Paragraph({ spacing: { after: 60 }, children: [] })
        );
      });
    }

    if (shortList.length > 0) {
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 160, after: 40 },
          children: [new TextRun({ text: `PHẦN III. Câu trắc nghiệm trả lời ngắn (${formatScore(shortTotal)} điểm)`, font: FONT_FAMILY, size: BASE_SIZE, bold: true, color: '1E3A8A' })],
        }),
        new Paragraph({
          keepNext: true,
          spacing: { after: 80 },
          children: [new TextRun({ text: `Thí sinh trả lời từ câu 1 đến câu ${shortList.length}.`, font: FONT_FAMILY, size: SMALL_SIZE, italics: true, color: '475569' })],
        })
      );
      shortList.forEach((q, idx) => {
        children.push(
          ...buildRichParagraphs(q.prompt, {
            prefixRuns: [new TextRun({ text: `Câu ${idx + 1}. `, font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
            spacingBefore: 80,
            spacingAfter: 40,
            keepNext: true,
            imageMap,
            ommlMap: q.preservedOmmlMap,
          }),
          ...buildStandaloneImageParagraphs(q, imageMap),
          new Paragraph({
            indent: { left: 280 },
            spacing: { after: 90 },
            children: [new TextRun({ text: 'Đáp số: ...........................................................', font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '334155' })],
          })
        );
      });
    }

    if (essayList.length > 0) {
      const groupedEssay4ab = isGroupedEssay4ab(essayList, config);
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 160, after: 40 },
          children: [new TextRun({ text: `PHẦN IV. Tự luận (${formatScore(essayTotal)} điểm)`, font: FONT_FAMILY, size: BASE_SIZE, bold: true, color: '1E3A8A' })],
        }),
        new Paragraph({
          keepNext: true,
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: groupedEssay4ab
                ? 'Thí sinh trình bày lời giải chi tiết từ bài 1 đến bài 4.'
                : `Thí sinh trình bày lời giải chi tiết từ câu 1 đến câu ${essayList.length}.`,
              font: FONT_FAMILY,
              size: SMALL_SIZE,
              italics: true,
              color: '475569',
            }),
          ],
        })
      );
      essayList.forEach((q, idx) => {
        const qEssayPts = getQuestionPointValue(q, config, config.essayPoints);
        if (groupedEssay4ab && idx === 3) {
          const nextPts = getQuestionPointValue(essayList[4], config, config.essayPoints);
          children.push(
            new Paragraph({
              keepNext: true,
              spacing: { before: 80, after: 30 },
              children: [
                new TextRun({
                  text: `Bài 4 (${formatScore(Number((qEssayPts + nextPts).toFixed(2)))} điểm).`,
                  font: FONT_FAMILY,
                  size: BASE_SIZE,
                  bold: true,
                }),
              ],
            })
          );
        }
        const prefixText = groupedEssay4ab
          ? idx === 3
            ? `a) (${formatScore(qEssayPts)} điểm). `
            : idx === 4
            ? `b) (${formatScore(qEssayPts)} điểm). `
            : `Bài ${idx + 1} (${formatScore(qEssayPts)} điểm). `
          : `Câu ${idx + 1} (${formatScore(qEssayPts)} điểm). `;
        children.push(
          ...buildRichParagraphs(q.prompt, {
            prefixRuns: [new TextRun({ text: prefixText, font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
            spacingBefore: groupedEssay4ab && (idx === 3 || idx === 4) ? 30 : 80,
            spacingAfter: groupedEssay4ab && idx === 3 ? 60 : 100,
            imageMap,
            ommlMap: q.preservedOmmlMap,
          }),
          ...buildStandaloneImageParagraphs(q, imageMap)
        );
      });
    }

    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 220, after: 30 },
        children: [new TextRun({ text: `---------------- HẾT (MÃ ĐỀ ${variant.examCode}) ----------------`, font: FONT_FAMILY, size: BASE_SIZE, bold: true })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: 'Thí sinh không được sử dụng tài liệu. Giám thị coi thi không giải thích gì thêm.', font: FONT_FAMILY, size: SMALL_SIZE, italics: true, color: '475569' })],
      })
    );
  });

  if (includeAnswerKey) {
    children.push(
      new Paragraph({
        pageBreakBefore: true,
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [new TextRun({ text: `BẢNG ĐÁP ÁN TỔNG HỢP & HƯỚNG DẪN CHẤM (${variants.length} MÃ ĐỀ)`, font: FONT_FAMILY, size: 28, bold: true, color: '1E3A8A' })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 140 },
        children: [new TextRun({ text: `${config.title} • Các mã đề: ${variants.map((v) => v.examCode).join(', ')}`, font: FONT_FAMILY, size: SMALL_SIZE, italics: true, color: '475569' })],
      })
    );

    const maxMcq = Math.max(...variants.map((v) => v.mcqCount));
    const maxTf = Math.max(...variants.map((v) => v.tfCount));
    const maxShort = Math.max(...variants.map((v) => v.shortCount));
    const chunkSize = 8;

    for (let cStart = 0; cStart < variants.length; cStart += chunkSize) {
      const chunk = variants.slice(cStart, cStart + chunkSize);
      const colWidths = Math.floor(86 / chunk.length);

      if (maxMcq > 0) {
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 100, after: 50 },
            children: [new TextRun({ text: `Phần I — Bảng đáp án Trắc nghiệm (${formatScore(config.mcqPoints)}đ/câu):`, font: FONT_FAMILY, size: SMALL_SIZE, bold: true })],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            borders: THIN_GRID_BORDERS,
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({ width: { size: 14, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Câu', font: FONT_FAMILY, size: TINY_SIZE, bold: true })] })] }),
                  ...chunk.map((v) => new TableCell({ width: { size: colWidths, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'EFF6FF', color: 'auto' }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Mã ${v.examCode}`, font: FONT_FAMILY, size: TINY_SIZE, bold: true, color: '1E3A8A' })] })] })),
                ],
              }),
              ...Array.from({ length: maxMcq }, (_, i) => new TableRow({
                children: [
                  new TableCell({ width: { size: 14, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Câu ${i + 1}`, font: FONT_FAMILY, size: TINY_SIZE, bold: true })] })] }),
                  ...chunk.map((v) => {
                    const mcq = v.questions.filter((q) => q.type === 'mcq')[i];
                    const letter = mcq ? String.fromCharCode(65 + (mcq.correctOptionIndex ?? 0)) : '—';
                    return new TableCell({ width: { size: colWidths, type: WidthType.PERCENTAGE }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: letter, font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '047857' })] })] });
                  }),
                ],
              })),
            ],
          })
        );
      }

      if (maxTf > 0) {
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 120, after: 50 },
            children: [new TextRun({ text: `Phần II — Bảng đáp án Đúng / Sai (${formatScore(config.tfPoints)}đ/câu):`, font: FONT_FAMILY, size: SMALL_SIZE, bold: true })],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            borders: THIN_GRID_BORDERS,
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({ width: { size: 14, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Câu', font: FONT_FAMILY, size: TINY_SIZE, bold: true })] })] }),
                  ...chunk.map((v) => new TableCell({ width: { size: colWidths, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'EFF6FF', color: 'auto' }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Mã ${v.examCode}`, font: FONT_FAMILY, size: TINY_SIZE, bold: true, color: '1E3A8A' })] })] })),
                ],
              }),
              ...Array.from({ length: maxTf }, (_, i) => new TableRow({
                children: [
                  new TableCell({ width: { size: 14, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Câu ${i + 1}`, font: FONT_FAMILY, size: TINY_SIZE, bold: true })] })] }),
                  ...chunk.map((v) => {
                    const tfq = v.questions.filter((q) => q.type === 'true_false')[i];
                    const summary = tfq?.tfStatements ? tfq.tfStatements.map((s, si) => `${String.fromCharCode(97 + si)})${s.isCorrect ? 'Đ' : 'S'}`).join(' ') : '—';
                    return new TableCell({ width: { size: colWidths, type: WidthType.PERCENTAGE }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: summary, font: FONT_FAMILY, size: TINY_SIZE, bold: true, color: '047857' })] })] });
                  }),
                ],
              })),
            ],
          })
        );
      }

      if (maxShort > 0) {
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 120, after: 50 },
            children: [new TextRun({ text: `Phần III — Bảng đáp án Trả lời ngắn (${formatScore(config.shortPoints)}đ/câu):`, font: FONT_FAMILY, size: SMALL_SIZE, bold: true })],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            borders: THIN_GRID_BORDERS,
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({ width: { size: 14, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Câu', font: FONT_FAMILY, size: TINY_SIZE, bold: true })] })] }),
                  ...chunk.map((v) => new TableCell({ width: { size: colWidths, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'EFF6FF', color: 'auto' }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Mã ${v.examCode}`, font: FONT_FAMILY, size: TINY_SIZE, bold: true, color: '1E3A8A' })] })] })),
                ],
              }),
              ...Array.from({ length: maxShort }, (_, i) => new TableRow({
                children: [
                  new TableCell({ width: { size: 14, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `Câu ${i + 1}`, font: FONT_FAMILY, size: TINY_SIZE, bold: true })] })] }),
                  ...chunk.map((v) => {
                    const sq = v.questions.filter((q) => q.type === 'short_answer')[i];
                    return new TableCell({ width: { size: colWidths, type: WidthType.PERCENTAGE }, margins: { top: 40, bottom: 40, left: 40, right: 40 }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: sq?.shortAnswerKey || '—', font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '047857' })] })] });
                  }),
                ],
              })),
            ],
          })
        );
      }
    }

    // Per-variant detailed explanations
    variants.forEach((variant) => {
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 180, after: 60 },
          children: [new TextRun({ text: `CHI TIẾT ĐÁP ÁN & LỜI GIẢI — MÃ ĐỀ ${variant.examCode}`, font: FONT_FAMILY, size: BASE_SIZE, bold: true, color: '1E3A8A' })],
        })
      );

      const appendSol = (list: Question[], label: string) => {
        list.forEach((q, idx) => {
          let keyLabel = '';
          if (q.type === 'mcq') keyLabel = ` [Đáp án ${String.fromCharCode(65 + (q.correctOptionIndex ?? 0))}]`;
          else if (q.type === 'true_false' && q.tfStatements) {
            keyLabel = ` [${q.tfStatements.map((s, si) => `${String.fromCharCode(97 + si)})${s.isCorrect ? 'Đ' : 'S'}`).join(' ')}]`;
          } else if (q.type === 'short_answer') {
            keyLabel = ` [Đáp số: ${q.shortAnswerKey || ''}]`;
          }
          const body = q.type === 'essay' && q.essaySolution
            ? `${q.essaySolution}${q.explanation ? `\nGhi chú: ${q.explanation}` : ''}`
            : q.explanation || 'Xem đáp án chuẩn.';
          const isGroupedEssay =
            q.type === 'essay' && isGroupedEssay4ab(list, config);
          const itemHeading = isGroupedEssay
            ? `${label} — Bài ${getEssayRowLabel(idx, true)}`
            : `${label} — Câu ${idx + 1}`;
          children.push(
            ...buildRichParagraphs(body, {
              prefixRuns: [
                new TextRun({ text: itemHeading, font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '1E3A8A' }),
                new TextRun({ text: `${keyLabel}: `, font: FONT_FAMILY, size: SMALL_SIZE, bold: true, color: '047857' }),
              ],
              style: { size: SMALL_SIZE },
              spacingBefore: 40,
              spacingAfter: 50,
              imageMap,
              ommlMap: q.preservedOmmlMap,
            })
          );
        });
      };

      const vMcq = variant.questions.filter((q) => q.type === 'mcq');
      const vTf = variant.questions.filter((q) => q.type === 'true_false');
      const vShort = variant.questions.filter((q) => q.type === 'short_answer');
      const vEssay = variant.questions.filter((q) => q.type === 'essay');
      if (vMcq.length > 0) appendSol(vMcq, 'Phần I (MCQ)');
      if (vTf.length > 0) appendSol(vTf, 'Phần II (Đúng/Sai)');
      if (vShort.length > 0) appendSol(vShort, 'Phần III (Trả lời ngắn)');
      if (vEssay.length > 0) appendSol(vEssay, 'Phần IV (Tự luận)');
    });
  }

  return createA4Document(children, footerLeft, examHeaderLines.footerAuthor);
  });
}

export async function exportMixedExamSetToWord(
  variants: MixedExamVariant[],
  config: ExamConfig,
  options: {
    includeAnswerKey?: boolean;
    scopeLabel?: string;
  } = {}
): Promise<void> {
  if (!variants || variants.length === 0) return;

  const { includeAnswerKey = true } = options;
  const blob = await buildMixedExamSetDocxBlob(variants, config, options);
  if (!blob) return;

  const codeRangeLabel =
    variants.length === 1
      ? variants[0].examCode
      : `${variants[0].examCode}_${variants[variants.length - 1].examCode}`;
  const filename = `BoDeTron_Toan9_${toSafeFileSlug(codeRangeLabel)}${includeAnswerKey ? '_KemDapAn' : ''}.docx`;
  triggerBlobDownload(blob, filename);
}

/**
 * 5. Export Complete MoET Assessment Dossier to Word (.docx, Times New Roman 13pt):
 *    1) Ma trận đề kiểm tra 2 chiều
 *    2) Bản đặc tả đề kiểm tra (kèm Yêu cầu cần đạt & ký hiệu câu hỏi)
 *    3) Đề kiểm tra hoàn chỉnh
 *    4) Đáp án & Hướng dẫn chấm chi tiết
 */
export async function exportMatrixDossierToWord(
  dossier: ExamMatrixDossier,
  options: { includeAnswerKey?: boolean } = {}
): Promise<void> {
  const { includeAnswerKey = true } = options;
  const { config, rows, pointsPerType, assignments, presetLabel } = dossier;
  const levelMode = dossier.levelMode || '4_levels';
  const examHeaderLines = getDocumentHeaderLines(config.teacherBranding);
  const imageMap = await prepareWordImagesMap(buildExamQuestions(config));

  if (levelMode === '3_levels') {
    const tfCountMode = dossier.tfCountMode || 'question';
    const isStatementMatrix = tfCountMode === 'statement';
    const report = buildAnGiangMatrixReportData(rows, pointsPerType, assignments, tfCountMode);
    const agencyLine = (
      dossier.headerAgencyLine || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO AN GIANG'
    ).toUpperCase();
    const schoolYear = dossier.schoolYear || '2026-2027';
    const footerLeft = `${agencyLine} • ${config.title} • Mã đề ${config.examCode}`;
    const blob = await runWithOleDocxExport(() => {
    const children: (Paragraph | Table)[] = [];
    const LEVELS_3: Array<'NB' | 'TH' | 'VD'> = ['NB', 'TH', 'VD'];
    const LEVEL_3_LABELS: Record<'NB' | 'TH' | 'VD', string> = {
      NB: 'Biết',
      TH: 'Hiểu',
      VD: 'VD',
    };

    const AN_GIANG_BORDERS = {
      top: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
      bottom: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
      left: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
      right: { style: BorderStyle.SINGLE, size: 6, color: '1E293B' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '475569' },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '475569' },
    };

    const buildAnGiangHeaderTable = () =>
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        borders: NO_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 46, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.TOP,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: agencyLine,
                        font: FONT_FAMILY,
                        size: SMALL_SIZE,
                        bold: true,
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: '*',
                        font: FONT_FAMILY,
                        size: SMALL_SIZE,
                        bold: true,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 54, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.TOP,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: config.title.toUpperCase(),
                        font: FONT_FAMILY,
                        size: SMALL_SIZE,
                        bold: true,
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: `Môn Toán. Năm học: ${schoolYear}`,
                        font: FONT_FAMILY,
                        size: SMALL_SIZE,
                        bold: true,
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: `Thời gian: ${config.durationMinutes} phút`,
                        font: FONT_FAMILY,
                        size: SMALL_SIZE,
                        bold: true,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      });

    const makeGridCell = (opts: {
      text: string;
      widthPct: number;
      columnSpan?: number;
      rowSpan?: number;
      verticalMerge?: (typeof VerticalMergeType)[keyof typeof VerticalMergeType];
      bold?: boolean;
      italics?: boolean;
      color?: string;
      fill?: string;
      size?: number;
      align?: (typeof AlignmentType)[keyof typeof AlignmentType];
      padH?: number;
      padV?: number;
    }) =>
      new TableCell({
        width: { size: opts.widthPct, type: WidthType.PERCENTAGE },
        columnSpan: opts.columnSpan,
        rowSpan: opts.rowSpan,
        verticalMerge: opts.verticalMerge,
        verticalAlign: VerticalAlign.CENTER,
        shading: opts.fill
          ? { type: ShadingType.CLEAR, fill: opts.fill, color: 'auto' }
          : undefined,
        margins: {
          top: opts.padV ?? 50,
          bottom: opts.padV ?? 50,
          left: opts.padH ?? 24,
          right: opts.padH ?? 24,
        },
        children: [
          new Paragraph({
            alignment: opts.align ?? AlignmentType.CENTER,
            children: opts.text
              ? [
                  new TextRun({
                    text: opts.text,
                    font: FONT_FAMILY,
                    size: opts.size ?? 19,
                    bold: opts.bold,
                    italics: opts.italics,
                    color: opts.color,
                  }),
                ]
              : [],
          }),
        ],
      });

    // =========================================================================
    // PAGE 1: MA TRẬN ĐỀ KIỂM TRA (19 cols for Cuối HK1 statement mode, or 18 cols MA TRẬN CHUNG)
    // =========================================================================
    children.push(
      buildAnGiangHeaderTable(),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 140, after: 140 },
        children: [
          new TextRun({
            text: isStatementMatrix ? 'MA TRẬN ĐỀ KIỂM TRA' : 'MA TRẬN CHUNG',
            font: FONT_FAMILY,
            size: BASE_SIZE,
            bold: true,
          }),
        ],
      })
    );

    if (isStatementMatrix) {
      const F_TT = 4;
      const F_CHAP = 14;
      const F_UNIT = 25;
      const F_NUM = 3.4; // 15 numeric cols = 51%
      const F_PCT = 6; // 4 + 14 + 25 + 51 + 6 = 100%

      const fHeader1 = new TableRow({
        tableHeader: true,
        children: [
          makeGridCell({ text: 'TT', widthPct: F_TT, rowSpan: 4, bold: true, size: 19 }),
          makeGridCell({ text: 'Chủ đề/Chương', widthPct: F_CHAP, rowSpan: 4, bold: true, size: 19 }),
          makeGridCell({ text: 'Nội dung/đơn vị kiến thức', widthPct: F_UNIT, rowSpan: 4, bold: true, size: 19 }),
          makeGridCell({ text: 'Mức độ đánh giá', widthPct: F_NUM * 12, columnSpan: 12, bold: true, size: 19 }),
          makeGridCell({ text: 'Tổng', widthPct: F_NUM * 3, columnSpan: 3, rowSpan: 3, bold: true, size: 19 }),
          makeGridCell({ text: 'Tỉ lệ\n%\nđiểm', widthPct: F_PCT, rowSpan: 4, bold: true, size: 18 }),
        ],
      });

      const fHeader2 = new TableRow({
        tableHeader: true,
        children: [
          makeGridCell({ text: 'TNKQ', widthPct: F_NUM * 9, columnSpan: 9, bold: true, size: 19 }),
          makeGridCell({ text: 'Tự luận', widthPct: F_NUM * 3, columnSpan: 3, rowSpan: 2, bold: true, size: 19 }),
        ],
      });

      const fHeader3 = new TableRow({
        tableHeader: true,
        children: [
          makeGridCell({ text: 'Nhiều lựa chọn', widthPct: F_NUM * 3, columnSpan: 3, size: 17 }),
          makeGridCell({ text: 'Đúng – Sai', widthPct: F_NUM * 3, columnSpan: 3, size: 17 }),
          makeGridCell({ text: 'Trả lời ngắn', widthPct: F_NUM * 3, columnSpan: 3, size: 17 }),
        ],
      });

      const fHeader4 = new TableRow({
        tableHeader: true,
        children: Array.from({ length: 5 }).flatMap(() =>
          LEVELS_3.map((lvl) =>
            makeGridCell({
              text: LEVEL_3_LABELS[lvl],
              widthPct: F_NUM,
              bold: true,
              size: 16,
              padH: 8,
            })
          )
        ),
      });

      const fBodyRows: TableRow[] = [];
      report.chapterGroups.forEach((grp) => {
        grp.units.forEach((unit, uIdx) => {
          fBodyRows.push(
            new TableRow({
              cantSplit: true,
              children: [
                makeGridCell({
                  text: uIdx === 0 ? String(grp.orderIndex) : '',
                  widthPct: F_TT,
                  verticalMerge: uIdx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
                  size: 18,
                }),
                makeGridCell({
                  text: uIdx === 0 ? grp.chapterTitle : '',
                  widthPct: F_CHAP,
                  verticalMerge: uIdx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
                  size: 18,
                  align: AlignmentType.LEFT,
                  padH: 45,
                }),
                makeGridCell({
                  text: unit.unitTitle,
                  widthPct: F_UNIT,
                  size: 18,
                  align: AlignmentType.LEFT,
                  padH: 45,
                }),
                ...QUESTION_TYPES.flatMap((t) =>
                  LEVELS_3.map((lvl) => {
                    const c = unit.counts[t][lvl];
                    return makeGridCell({
                      text: c > 0 ? String(c) : '',
                      widthPct: F_NUM,
                      size: 18,
                      padH: 8,
                    });
                  })
                ),
                ...LEVELS_3.map((lvl) => {
                  const c = unit.totalByLevel[lvl];
                  return makeGridCell({
                    text: c > 0 ? String(c) : '',
                    widthPct: F_NUM,
                    size: 18,
                    padH: 8,
                  });
                }),
                makeGridCell({
                  text: formatPctComma(unit.unitPointsPct),
                  widthPct: F_PCT,
                  size: 18,
                }),
              ],
            })
          );
        });
      });

      const fFooterCount = new TableRow({
        cantSplit: true,
        children: [
          makeGridCell({
            text: 'Tổng số câu',
            widthPct: F_TT + F_CHAP + F_UNIT,
            columnSpan: 3,
            bold: true,
            size: 18,
          }),
          ...QUESTION_TYPES.flatMap((t) =>
            LEVELS_3.map((lvl) => {
              const c = report.totalCountByTypeLevel[t][lvl];
              return makeGridCell({
                text: c > 0 ? String(c) : '',
                widthPct: F_NUM,
                bold: true,
                size: 18,
                padH: 8,
              });
            })
          ),
          ...LEVELS_3.map((lvl) =>
            makeGridCell({
              text: String(report.totalCountByLevel[lvl]),
              widthPct: F_NUM,
              bold: true,
              size: 18,
              padH: 8,
            })
          ),
          makeGridCell({
            text: String(report.totalQuestions),
            widthPct: F_PCT,
            bold: true,
            size: 18,
          }),
        ],
      });

      const fFooterScore = new TableRow({
        cantSplit: true,
        children: [
          makeGridCell({
            text: 'Tổng số điểm',
            widthPct: F_TT + F_CHAP + F_UNIT,
            columnSpan: 3,
            bold: true,
            size: 18,
          }),
          ...QUESTION_TYPES.map((t) => {
            const pSum = LEVELS_3.reduce((s, lvl) => s + report.totalPointsByTypeLevel[t][lvl], 0);
            return makeGridCell({
              text: formatScoreComma(pSum),
              widthPct: F_NUM * 3,
              columnSpan: 3,
              bold: true,
              size: 18,
            });
          }),
          ...LEVELS_3.map((lvl) =>
            makeGridCell({
              text: formatScoreComma(report.totalPointsByLevel[lvl]),
              widthPct: F_NUM,
              bold: true,
              size: 17,
              padH: 6,
            })
          ),
          makeGridCell({
            text: formatScoreComma(report.totalPoints),
            widthPct: F_PCT,
            bold: true,
            size: 18,
          }),
        ],
      });

      const fFooterPct = new TableRow({
        cantSplit: true,
        children: [
          makeGridCell({
            text: 'Tỉ lệ %',
            widthPct: F_TT + F_CHAP + F_UNIT,
            columnSpan: 3,
            bold: true,
            size: 18,
          }),
          ...QUESTION_TYPES.map((t) =>
            makeGridCell({
              text: formatPctComma(report.partPointsPct[t]),
              widthPct: F_NUM * 3,
              columnSpan: 3,
              bold: true,
              size: 18,
            })
          ),
          ...LEVELS_3.map((lvl) =>
            makeGridCell({
              text: formatPctComma(report.levelPointsPct[lvl]),
              widthPct: F_NUM,
              bold: true,
              size: 18,
              padH: 6,
            })
          ),
          makeGridCell({
            text: '100',
            widthPct: F_PCT,
            bold: true,
            size: 18,
          }),
        ],
      });

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          layout: TableLayoutType.FIXED,
          borders: AN_GIANG_BORDERS,
          rows: [
            fHeader1,
            fHeader2,
            fHeader3,
            fHeader4,
            ...fBodyRows,
            fFooterCount,
            fFooterScore,
            fFooterPct,
          ],
        })
      );

      if (dossier.matrixNotes && dossier.matrixNotes.length > 0) {
        children.push(
          new Paragraph({
            spacing: { before: 120, after: 40 },
            children: [
              new TextRun({
                text: 'Ghi chú:',
                font: FONT_FAMILY,
                size: SMALL_SIZE,
                bold: true,
              }),
            ],
          }),
          ...dossier.matrixNotes.map(
            (note) =>
              new Paragraph({
                indent: { left: 260 },
                spacing: { after: 40 },
                children: [
                  new TextRun({
                    text: `- ${note}`,
                    font: FONT_FAMILY,
                    size: SMALL_SIZE,
                  }),
                ],
              })
          )
        );
      }
    } else {
    const AG_W_TT = 4;
    const AG_W_CHAP = 24;
    const AG_W_NUM = 4.4; // 15 numeric cols = 66%
    const AG_W_PCT = 6; // 4 + 24 + 66 + 6 = 100%

    const chungHeaderRow1 = new TableRow({
      tableHeader: true,
      children: [
        makeGridCell({ text: 'TT', widthPct: AG_W_TT, rowSpan: 4, bold: true, size: 20 }),
        makeGridCell({
          text: 'Chương/ chủ đề',
          widthPct: AG_W_CHAP,
          rowSpan: 4,
          bold: true,
          size: 20,
        }),
        makeGridCell({
          text: 'Mức độ đánh giá',
          widthPct: AG_W_NUM * 12,
          columnSpan: 12,
          bold: true,
          size: 20,
        }),
        makeGridCell({
          text: 'Tổng',
          widthPct: AG_W_NUM * 3,
          columnSpan: 3,
          rowSpan: 3,
          bold: true,
          size: 20,
        }),
        makeGridCell({
          text: 'Tỉ lệ %\nđiểm',
          widthPct: AG_W_PCT,
          rowSpan: 4,
          bold: true,
          size: 19,
        }),
      ],
    });

    const chungHeaderRow2 = new TableRow({
      tableHeader: true,
      children: [
        makeGridCell({
          text: 'TNKQ',
          widthPct: AG_W_NUM * 9,
          columnSpan: 9,
          bold: true,
          color: 'DC2626',
          size: 20,
        }),
        makeGridCell({
          text: 'Tự luận',
          widthPct: AG_W_NUM * 3,
          columnSpan: 3,
          rowSpan: 2,
          bold: true,
          color: 'DC2626',
          size: 20,
        }),
      ],
    });

    const chungHeaderRow3 = new TableRow({
      tableHeader: true,
      children: [
        makeGridCell({
          text: 'Nhiều lựa chọn',
          widthPct: AG_W_NUM * 3,
          columnSpan: 3,
          italics: true,
          size: 18,
        }),
        makeGridCell({
          text: 'Đúng - Sai',
          widthPct: AG_W_NUM * 3,
          columnSpan: 3,
          italics: true,
          size: 18,
        }),
        makeGridCell({
          text: 'Trả lời ngắn',
          widthPct: AG_W_NUM * 3,
          columnSpan: 3,
          italics: true,
          size: 18,
        }),
      ],
    });

    const chungHeaderRow4 = new TableRow({
      tableHeader: true,
      children: Array.from({ length: 5 }).flatMap(() =>
        LEVELS_3.map((lvl) =>
          makeGridCell({
            text: LEVEL_3_LABELS[lvl],
            widthPct: AG_W_NUM,
            bold: true,
            size: 17,
            padH: 12,
          })
        )
      ),
    });

    const chungBodyRows = report.chapterGroups.map(
      (grp) =>
        new TableRow({
          cantSplit: true,
          children: [
            makeGridCell({ text: String(grp.orderIndex), widthPct: AG_W_TT, bold: true, size: 19 }),
            makeGridCell({
              text: `${grp.chapterTitle}.`,
              widthPct: AG_W_CHAP,
              bold: true,
              size: 19,
              align: AlignmentType.LEFT,
              padH: 60,
            }),
            ...QUESTION_TYPES.flatMap((t) =>
              LEVELS_3.map((lvl) => {
                const c = grp.counts[t][lvl];
                return makeGridCell({
                  text: c > 0 ? String(c) : '',
                  widthPct: AG_W_NUM,
                  bold: c > 0,
                  size: 19,
                  padH: 14,
                });
              })
            ),
            ...LEVELS_3.map((lvl) => {
              const c = grp.totalByLevel[lvl];
              return makeGridCell({
                text: c > 0 ? String(c) : '',
                widthPct: AG_W_NUM,
                bold: c > 0,
                size: 19,
                padH: 14,
              });
            }),
            makeGridCell({
              text: formatPctComma(grp.chapterPointsPct),
              widthPct: AG_W_PCT,
              bold: true,
              size: 19,
            }),
          ],
        })
    );

    const CYAN_FILL = 'CFFAFE';
    const chungFooterCountRow = new TableRow({
      cantSplit: true,
      children: [
        makeGridCell({
          text: 'Tổng số câu',
          widthPct: AG_W_TT + AG_W_CHAP,
          columnSpan: 2,
          bold: true,
          size: 19,
          align: AlignmentType.LEFT,
          fill: CYAN_FILL,
          padH: 60,
        }),
        ...QUESTION_TYPES.flatMap((t) =>
          LEVELS_3.map((lvl) => {
            const c = report.totalCountByTypeLevel[t][lvl];
            return makeGridCell({
              text: c > 0 ? String(c) : '',
              widthPct: AG_W_NUM,
              bold: true,
              size: 18,
              fill: CYAN_FILL,
              padH: 12,
            });
          })
        ),
        ...LEVELS_3.map((lvl) =>
          makeGridCell({
            text: String(report.totalCountByLevel[lvl]),
            widthPct: AG_W_NUM,
            bold: true,
            size: 18,
            fill: CYAN_FILL,
            padH: 12,
          })
        ),
        makeGridCell({
          text: String(report.totalQuestions),
          widthPct: AG_W_PCT,
          bold: true,
          size: 19,
          fill: CYAN_FILL,
        }),
      ],
    });

    const chungFooterScoreRow = new TableRow({
      cantSplit: true,
      children: [
        makeGridCell({
          text: 'Tổng số điểm',
          widthPct: AG_W_TT + AG_W_CHAP,
          columnSpan: 2,
          bold: true,
          size: 19,
          align: AlignmentType.LEFT,
          fill: CYAN_FILL,
          padH: 60,
        }),
        ...QUESTION_TYPES.flatMap((t) =>
          LEVELS_3.map((lvl) => {
            const pts = report.totalPointsByTypeLevel[t][lvl];
            return makeGridCell({
              text: pts > 0 ? formatScore(pts) : '',
              widthPct: AG_W_NUM,
              bold: true,
              size: 17,
              fill: CYAN_FILL,
              padH: 10,
            });
          })
        ),
        ...LEVELS_3.map((lvl) =>
          makeGridCell({
            text: formatScore(report.totalPointsByLevel[lvl]),
            widthPct: AG_W_NUM,
            bold: true,
            size: 18,
            fill: CYAN_FILL,
            padH: 10,
          })
        ),
        makeGridCell({
          text: formatScore(report.totalPoints),
          widthPct: AG_W_PCT,
          bold: true,
          size: 19,
          fill: CYAN_FILL,
        }),
      ],
    });

    const chungFooterPctRow = new TableRow({
      cantSplit: true,
      children: [
        makeGridCell({
          text: 'Tỉ lệ %',
          widthPct: AG_W_TT + AG_W_CHAP,
          columnSpan: 2,
          bold: true,
          size: 19,
          align: AlignmentType.LEFT,
          fill: CYAN_FILL,
          padH: 60,
        }),
        ...QUESTION_TYPES.map((t) =>
          makeGridCell({
            text: formatPctComma(report.partPointsPct[t]),
            widthPct: AG_W_NUM * 3,
            columnSpan: 3,
            bold: true,
            size: 19,
            fill: CYAN_FILL,
          })
        ),
        ...LEVELS_3.map((lvl) =>
          makeGridCell({
            text: formatPctComma(report.levelPointsPct[lvl]),
            widthPct: AG_W_NUM,
            bold: true,
            color: 'DC2626',
            size: 19,
            fill: CYAN_FILL,
            padH: 12,
          })
        ),
        makeGridCell({
          text: '100',
          widthPct: AG_W_PCT,
          bold: true,
          size: 19,
          fill: CYAN_FILL,
        }),
      ],
    });

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        borders: AN_GIANG_BORDERS,
        rows: [
          chungHeaderRow1,
          chungHeaderRow2,
          chungHeaderRow3,
          chungHeaderRow4,
          ...chungBodyRows,
          chungFooterCountRow,
          chungFooterScoreRow,
          chungFooterPctRow,
        ],
      })
    );
    }

    // =========================================================================
    // PAGE 2: MA TRẬN ĐẶC TẢ (SỞ GD&ĐT AN GIANG — 16 COLUMNS)
    // =========================================================================
    const SPEC_W_TT = 4;
    const SPEC_W_CHAP = 13;
    const SPEC_W_UNIT = 15;
    const SPEC_W_OBJ = 26;
    const SPEC_W_NUM = 3.5; // 12 numeric cols = 42% (4+13+15+26+42 = 100%)

    children.push(
      new Paragraph({
        pageBreakBefore: true,
        spacing: { after: 0 },
        children: [],
      }),
      buildAnGiangHeaderTable(),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 140, after: 140 },
        children: [
          new TextRun({
            text: 'MA TRẬN ĐẶC TẢ',
            font: FONT_FAMILY,
            size: BASE_SIZE,
            bold: true,
          }),
        ],
      })
    );

    const specAgHeader1 = new TableRow({
      tableHeader: true,
      children: [
        makeGridCell({ text: 'TT', widthPct: SPEC_W_TT, rowSpan: 4, bold: true, size: 19 }),
        makeGridCell({
          text: 'Chương/\nchủ đề',
          widthPct: SPEC_W_CHAP,
          rowSpan: 4,
          bold: true,
          size: 19,
        }),
        makeGridCell({
          text: 'Nội dung/đơn\nvị kiến thức',
          widthPct: SPEC_W_UNIT,
          rowSpan: 4,
          bold: true,
          size: 19,
        }),
        makeGridCell({
          text: 'Yêu cầu cần đạt',
          widthPct: SPEC_W_OBJ,
          rowSpan: 4,
          bold: true,
          size: 19,
        }),
        makeGridCell({
          text: 'Số câu hỏi ở các mức độ đánh giá',
          widthPct: SPEC_W_NUM * 12,
          columnSpan: 12,
          bold: true,
          size: 19,
        }),
      ],
    });

    const specAgHeader2 = new TableRow({
      tableHeader: true,
      children: [
        makeGridCell({
          text: 'TNKQ',
          widthPct: SPEC_W_NUM * 9,
          columnSpan: 9,
          bold: true,
          size: 19,
        }),
        makeGridCell({
          text: 'Tự luận',
          widthPct: SPEC_W_NUM * 3,
          columnSpan: 3,
          rowSpan: 2,
          bold: true,
          size: 19,
        }),
      ],
    });

    const specAgHeader3 = new TableRow({
      tableHeader: true,
      children: [
        makeGridCell({
          text: 'Nhiều lựa chọn',
          widthPct: SPEC_W_NUM * 3,
          columnSpan: 3,
          italics: true,
          size: 17,
        }),
        makeGridCell({
          text: 'Đúng - Sai',
          widthPct: SPEC_W_NUM * 3,
          columnSpan: 3,
          italics: true,
          size: 17,
        }),
        makeGridCell({
          text: 'Trả lời ngắn',
          widthPct: SPEC_W_NUM * 3,
          columnSpan: 3,
          italics: true,
          size: 17,
        }),
      ],
    });

    const specAgHeader4 = new TableRow({
      tableHeader: true,
      children: Array.from({ length: 4 }).flatMap(() =>
        LEVELS_3.map((lvl) =>
          makeGridCell({
            text: LEVEL_3_LABELS[lvl],
            widthPct: SPEC_W_NUM,
            bold: true,
            size: 16,
            padH: 8,
          })
        )
      ),
    });

    const specAgBodyRows: TableRow[] = [];
    report.chapterGroups.forEach((grp) => {
      grp.units.forEach((unit, uIdx) => {
        specAgBodyRows.push(
          new TableRow({
            cantSplit: true,
            children: [
              makeGridCell({
                text: uIdx === 0 ? String(grp.orderIndex) : '',
                widthPct: SPEC_W_TT,
                verticalMerge:
                  uIdx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
                bold: true,
                size: 18,
              }),
              makeGridCell({
                text: uIdx === 0 ? grp.chapterTitle : '',
                widthPct: SPEC_W_CHAP,
                verticalMerge:
                  uIdx === 0 ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE,
                bold: true,
                size: 18,
                align: AlignmentType.LEFT,
                padH: 45,
              }),
              makeGridCell({
                text: unit.unitTitle,
                widthPct: SPEC_W_UNIT,
                bold: true,
                size: 18,
                align: AlignmentType.LEFT,
                padH: 45,
              }),
              new TableCell({
                width: { size: SPEC_W_OBJ, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.TOP,
                margins: { top: 45, bottom: 45, left: 50, right: 50 },
                children: buildRichParagraphs(unit.specObjective, {
                  style: { size: 17 },
                  spacingAfter: 20,
                }),
              }),
              ...QUESTION_TYPES.flatMap((t) =>
                LEVELS_3.map((lvl) => {
                  const c = unit.counts[t][lvl];
                  return makeGridCell({
                    text: c > 0 ? String(c) : '',
                    widthPct: SPEC_W_NUM,
                    bold: c > 0,
                    size: 18,
                    padH: 10,
                  });
                })
              ),
            ],
          })
        );
      });
    });

    const specAgFooterCountRow = new TableRow({
      cantSplit: true,
      children: [
        makeGridCell({
          text: 'Tổng số câu',
          widthPct: SPEC_W_TT + SPEC_W_CHAP + SPEC_W_UNIT + SPEC_W_OBJ,
          columnSpan: 4,
          bold: true,
          size: 18,
          align: AlignmentType.CENTER,
        }),
        ...QUESTION_TYPES.flatMap((t) =>
          LEVELS_3.map((lvl) => {
            const c = report.totalCountByTypeLevel[t][lvl];
            return makeGridCell({
              text: c > 0 ? String(c) : '',
              widthPct: SPEC_W_NUM,
              bold: true,
              size: 18,
              padH: 10,
            });
          })
        ),
      ],
    });

    const specAgFooterScoreRow = new TableRow({
      cantSplit: true,
      children: [
        makeGridCell({
          text: 'Tổng số điểm',
          widthPct: SPEC_W_TT + SPEC_W_CHAP + SPEC_W_UNIT + SPEC_W_OBJ,
          columnSpan: 4,
          bold: true,
          size: 18,
          align: AlignmentType.CENTER,
        }),
        ...QUESTION_TYPES.flatMap((t) =>
          LEVELS_3.map((lvl) => {
            const pts = report.totalPointsByTypeLevel[t][lvl];
            return makeGridCell({
              text: pts > 0 ? formatScore(pts) : '',
              widthPct: SPEC_W_NUM,
              bold: true,
              size: 16,
              padH: 8,
            });
          })
        ),
      ],
    });

    const specAgFooterPctRow = new TableRow({
      cantSplit: true,
      children: [
        makeGridCell({
          text: 'Tỉ lệ %',
          widthPct: SPEC_W_TT + SPEC_W_CHAP + SPEC_W_UNIT + SPEC_W_OBJ,
          columnSpan: 4,
          bold: true,
          size: 18,
          align: AlignmentType.CENTER,
        }),
        ...QUESTION_TYPES.map((t) =>
          makeGridCell({
            text: formatPctComma(report.partPointsPct[t]),
            widthPct: SPEC_W_NUM * 3,
            columnSpan: 3,
            bold: true,
            size: 18,
          })
        ),
      ],
    });

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        borders: AN_GIANG_BORDERS,
        rows: [
          specAgHeader1,
          specAgHeader2,
          specAgHeader3,
          specAgHeader4,
          ...specAgBodyRows,
          specAgFooterCountRow,
          specAgFooterScoreRow,
          specAgFooterPctRow,
        ],
      })
    );

    // Đề kiểm tra & Đáp án hướng dẫn chấm (Times New Roman 13pt)
    children.push(
      ...buildExamPaperWordChildren(
        {
          ...config,
          headerAgencyLine: agencyLine,
          schoolYear,
          isAnGiangFormat: true,
        },
        includeAnswerKey,
        true,
        imageMap
      )
    );

    return createA4Document(children, footerLeft, examHeaderLines.footerAuthor);
    });
    triggerBlobDownload(
      blob,
      `HoSoMaTran_AnGiang_Toan9_MaDe_${toSafeFileSlug(config.examCode)}.docx`
    );
    return;
  }

  const footerLeft = `Hồ sơ Ma trận & Đề kiểm tra Toán 9 • Mã đề ${config.examCode} • ${examHeaderLines.footerAuthor}`;
  const blob = await runWithOleDocxExport(() => {
  const children: (Paragraph | Table)[] = [];
  const summary = computeMatrixSummary(rows, pointsPerType);

  const formatCellBreakdown = (
    counts: Record<QuestionType, number>,
    onlyPositive = true
  ): string => {
    const parts: string[] = [];
    QUESTION_TYPES.forEach((t) => {
      const c = Number(counts?.[t] || 0);
      if (!onlyPositive || c > 0) {
        parts.push(`${PART_META[t].partCode.replace('Phần ', 'P.')}: ${c}`);
      }
    });
    return parts.length > 0 ? parts.join('\n') : '—';
  };

  const formatAssignmentRefs = (rowId: string, diff: Difficulty): string => {
    const matched = assignments.filter((a) => a.rowId === rowId && a.difficulty === diff);
    if (matched.length === 0) return '—';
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
        lines.push(`${PART_META[t].shortLabel}: ${byType[t].join(', ')}`);
      }
    });
    return lines.join('\n');
  };

  // Official Header Banner
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 44, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: examHeaderLines.topAgencyLine,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: examHeaderLines.schoolLine,
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 40 },
                  children: [
                    new TextRun({
                      text: examHeaderLines.teacherLine,
                      font: FONT_FAMILY,
                      size: TINY_SIZE,
                      italics: true,
                      color: '475569',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 56, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: 'HỒ SƠ ĐỀ KIỂM TRA ĐỊNH KÌ',
                      font: FONT_FAMILY,
                      size: BASE_SIZE,
                      bold: true,
                      color: '1E3A8A',
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: config.title.toUpperCase(),
                      font: FONT_FAMILY,
                      size: SMALL_SIZE,
                      bold: true,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: `Môn: Toán 9 • Thời gian: ${config.durationMinutes} phút • Mã đề: ${config.examCode}`,
                      font: FONT_FAMILY,
                      size: TINY_SIZE,
                      italics: true,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 140, after: 40 },
      children: [
        new TextRun({
          text: 'PHẦN 1. MA TRẬN ĐỀ KIỂM TRA ĐỊNH KÌ',
          font: FONT_FAMILY,
          size: BASE_SIZE,
          bold: true,
          color: '1E3A8A',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: `Mẫu cấu trúc: ${presetLabel} • Tổng số câu: ${summary.totalQuestions} câu • Tổng điểm: ${formatScore(summary.totalPoints)} điểm • Tỉ lệ nhận thức (NB – TH – VD – VDC): ${summary.byDifficulty.NB.pointsPct}% – ${summary.byDifficulty.TH.pointsPct}% – ${summary.byDifficulty.VD.pointsPct}% – ${summary.byDifficulty.VDC.pointsPct}%`,
          font: FONT_FAMILY,
          size: SMALL_SIZE,
          italics: true,
          color: '334155',
        }),
      ],
    })
  );

  // 2D Matrix Table
  const matrixHeaderRow = new TableRow({
    tableHeader: true,
    children: [
      { text: 'TT', w: 5 },
      { text: 'Nội dung / Đơn vị kiến thức', w: 27 },
      { text: 'Nhận biết (NB)', w: 13 },
      { text: 'Thông hiểu (TH)', w: 13 },
      { text: 'Vận dụng (VD)', w: 13 },
      { text: 'Vận dụng cao (VDC)', w: 13 },
      { text: 'Tổng câu', w: 7 },
      { text: 'Tổng điểm', w: 9 },
    ].map(
      (col) =>
        new TableCell({
          width: { size: col.w, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: 'EFF6FF', color: 'auto' },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 60, bottom: 60, left: 60, right: 60 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: col.text,
                  font: FONT_FAMILY,
                  size: TINY_SIZE,
                  bold: true,
                  color: '1E3A8A',
                }),
              ],
            }),
          ],
        })
    ),
  });

  const matrixBodyRows = rows.map((row, idx) => {
    const rowStat = summary.byRow[row.rowId];
    return new TableRow({
      children: [
        new TableCell({
          width: { size: 5, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 50, bottom: 50, left: 40, right: 40 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: String(idx + 1), font: FONT_FAMILY, size: TINY_SIZE, bold: true })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 27, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 50, bottom: 50, left: 70, right: 70 },
          children: [
            new Paragraph({
              children: [new TextRun({ text: row.topicLabel, font: FONT_FAMILY, size: SMALL_SIZE, bold: true })],
            }),
          ],
        }),
        ...DIFFICULTIES.map((diff) => {
          const textLines = formatCellBreakdown(row.levels[diff]).split('\n');
          return new TableCell({
            width: { size: 13, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 50, bottom: 50, left: 50, right: 50 },
            children: textLines.map(
              (ln) =>
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: ln,
                      font: FONT_FAMILY,
                      size: TINY_SIZE,
                      bold: ln !== '—',
                    }),
                  ],
                })
            ),
          });
        }),
        new TableCell({
          width: { size: 7, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 50, bottom: 50, left: 40, right: 40 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: String(rowStat?.totalCount || 0),
                  font: FONT_FAMILY,
                  size: SMALL_SIZE,
                  bold: true,
                }),
              ],
            }),
          ],
        }),
        new TableCell({
          width: { size: 9, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 50, bottom: 50, left: 40, right: 40 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: `${formatScore(rowStat?.totalPoints || 0)}đ\n(${rowStat?.pointsPct || 0}%)`,
                  font: FONT_FAMILY,
                  size: TINY_SIZE,
                  bold: true,
                  color: '047857',
                }),
              ],
            }),
          ],
        }),
      ],
    });
  });

  const makeSummaryRow = (
    label: string,
    valuesByDiff: Record<Difficulty, string>,
    totalCountText: string,
    totalPointText: string,
    fill = 'F8FAFC'
  ) =>
    new TableRow({
      children: [
        new TableCell({
          width: { size: 32, type: WidthType.PERCENTAGE },
          columnSpan: 2,
          shading: { type: ShadingType.CLEAR, fill, color: 'auto' },
          margins: { top: 50, bottom: 50, left: 70, right: 70 },
          children: [
            new Paragraph({
              children: [new TextRun({ text: label, font: FONT_FAMILY, size: TINY_SIZE, bold: true })],
            }),
          ],
        }),
        ...DIFFICULTIES.map(
          (d) =>
            new TableCell({
              width: { size: 13, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill, color: 'auto' },
              margins: { top: 50, bottom: 50, left: 40, right: 40 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: valuesByDiff[d],
                      font: FONT_FAMILY,
                      size: TINY_SIZE,
                      bold: true,
                      color: '1E3A8A',
                    }),
                  ],
                }),
              ],
            })
        ),
        new TableCell({
          width: { size: 7, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill, color: 'auto' },
          margins: { top: 50, bottom: 50, left: 40, right: 40 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: totalCountText, font: FONT_FAMILY, size: TINY_SIZE, bold: true })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 9, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill, color: 'auto' },
          margins: { top: 50, bottom: 50, left: 40, right: 40 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: totalPointText,
                  font: FONT_FAMILY,
                  size: TINY_SIZE,
                  bold: true,
                  color: '047857',
                }),
              ],
            }),
          ],
        }),
      ],
    });

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      borders: THIN_GRID_BORDERS,
      rows: [
        matrixHeaderRow,
        ...matrixBodyRows,
        makeSummaryRow(
          'Tổng số câu',
          {
            NB: `${summary.byDifficulty.NB.count} câu`,
            TH: `${summary.byDifficulty.TH.count} câu`,
            VD: `${summary.byDifficulty.VD.count} câu`,
            VDC: `${summary.byDifficulty.VDC.count} câu`,
          },
          `${summary.totalQuestions}`,
          '—'
        ),
        makeSummaryRow(
          'Tổng số điểm',
          {
            NB: `${formatScore(summary.byDifficulty.NB.points)}đ`,
            TH: `${formatScore(summary.byDifficulty.TH.points)}đ`,
            VD: `${formatScore(summary.byDifficulty.VD.points)}đ`,
            VDC: `${formatScore(summary.byDifficulty.VDC.points)}đ`,
          },
          '—',
          `${formatScore(summary.totalPoints)}đ`
        ),
        makeSummaryRow(
          'Tỉ lệ % điểm',
          {
            NB: `${summary.byDifficulty.NB.pointsPct}%`,
            TH: `${summary.byDifficulty.TH.pointsPct}%`,
            VD: `${summary.byDifficulty.VD.pointsPct}%`,
            VDC: `${summary.byDifficulty.VDC.pointsPct}%`,
          },
          '100%',
          '100%',
          'EFF6FF'
        ),
      ],
    }),
    new Paragraph({
      spacing: { before: 80, after: 140 },
      children: [
        new TextRun({
          text: `Cấu trúc theo dạng bài: Phần I (MCQ): ${summary.byPart.mcq.count} câu (${formatScore(summary.byPart.mcq.points)}đ) • Phần II (Đúng/Sai): ${summary.byPart.true_false.count} câu (${formatScore(summary.byPart.true_false.points)}đ) • Phần III (Trả lời ngắn): ${summary.byPart.short_answer.count} câu (${formatScore(summary.byPart.short_answer.points)}đ) • Phần IV (Tự luận): ${summary.byPart.essay.count} câu (${formatScore(summary.byPart.essay.points)}đ).`,
          font: FONT_FAMILY,
          size: TINY_SIZE,
          italics: true,
          color: '475569',
        }),
      ],
    })
  );

  // PHẦN 2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA
  children.push(
    new Paragraph({
      pageBreakBefore: true,
      keepNext: true,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: 'PHẦN 2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA ĐỊNH KÌ',
          font: FONT_FAMILY,
          size: BASE_SIZE,
          bold: true,
          color: '1E3A8A',
        }),
      ],
    }),
    new Paragraph({
      keepNext: true,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: 'Kí hiệu vị trí câu hỏi trong đề: P.I (Trắc nghiệm), P.II (Đúng/Sai), P.III (Trả lời ngắn), P.IV (Tự luận).',
          font: FONT_FAMILY,
          size: TINY_SIZE,
          italics: true,
          color: '475569',
        }),
      ],
    })
  );

  const specHeaderRow = new TableRow({
    tableHeader: true,
    children: [
      { text: 'TT', w: 5 },
      { text: 'Nội dung / Đơn vị kiến thức', w: 23 },
      { text: 'Yêu cầu cần đạt (Mức độ đánh giá)', w: 36 },
      { text: 'NB', w: 9 },
      { text: 'TH', w: 9 },
      { text: 'VD', w: 9 },
      { text: 'VDC', w: 9 },
    ].map(
      (col) =>
        new TableCell({
          width: { size: col.w, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: 'EFF6FF', color: 'auto' },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 60, bottom: 60, left: 50, right: 50 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: col.text,
                  font: FONT_FAMILY,
                  size: TINY_SIZE,
                  bold: true,
                  color: '1E3A8A',
                }),
              ],
            }),
          ],
        })
    ),
  });

  const specBodyRows = rows.map((row, idx) => {
    const objectiveText =
      row.specObjective?.trim() ||
      'Nhận biết, thông hiểu và vận dụng kiến thức trọng tâm để giải các bài toán liên quan.';
    return new TableRow({
      children: [
        new TableCell({
          width: { size: 5, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 50, bottom: 50, left: 40, right: 40 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: String(idx + 1), font: FONT_FAMILY, size: TINY_SIZE, bold: true })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 23, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 50, bottom: 50, left: 60, right: 60 },
          children: [
            new Paragraph({
              children: [new TextRun({ text: row.topicLabel, font: FONT_FAMILY, size: SMALL_SIZE, bold: true })],
            }),
          ],
        }),
        new TableCell({
          width: { size: 36, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.TOP,
          margins: { top: 50, bottom: 50, left: 60, right: 60 },
          children: buildRichParagraphs(objectiveText, {
            style: { size: TINY_SIZE },
            spacingAfter: 20,
          }),
        }),
        ...DIFFICULTIES.map((diff) => {
          const refLines = formatAssignmentRefs(row.rowId, diff).split('\n');
          return new TableCell({
            width: { size: 9, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 50, bottom: 50, left: 40, right: 40 },
            children: refLines.map(
              (ln) =>
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: ln,
                      font: FONT_FAMILY,
                      size: TINY_SIZE,
                      bold: ln !== '—',
                      color: ln !== '—' ? '047857' : '94A3B8',
                    }),
                  ],
                })
            ),
          });
        }),
      ],
    });
  });

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      borders: THIN_GRID_BORDERS,
      rows: [specHeaderRow, ...specBodyRows],
    })
  );

  // PHẦN 3 & 4: Đề thi chính thức + Đáp án hướng dẫn chấm (starting cleanly on new page)
  children.push(...buildExamPaperWordChildren(config, includeAnswerKey, true, imageMap));

  return createA4Document(children, footerLeft, examHeaderLines.footerAuthor);
  });
  triggerBlobDownload(
    blob,
    `HoSoMaTran_Toan9_MaDe_${toSafeFileSlug(config.examCode)}.docx`
  );
}

/**
 * 5. Export Markdown/LaTeX formatted reference document content to editable Microsoft Word (.docx)
 * with native editable Word equations (<m:oMath>) and Times New Roman 13pt layout.
 */
export async function exportMarkdownTextToWord(options: {
  title: string;
  subtitle?: string;
  markdownContent: string;
  branding?: TeacherBranding;
}): Promise<void> {
  const { title, subtitle, markdownContent, branding } = options;
  const headerLines = getDocumentHeaderLines(branding);
  const footerLeft = `${title} • ${headerLines.footerAuthor}`;
  const blob = await runWithOleDocxExport(() => {
  const children: (Paragraph | Table)[] = [];

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      layout: TableLayoutType.FIXED,
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 44, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: headerLines.topAgencyLine, font: FONT_FAMILY, size: TINY_SIZE }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: headerLines.schoolLine, font: FONT_FAMILY, size: SMALL_SIZE, bold: true }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: headerLines.teacherLine, font: FONT_FAMILY, size: TINY_SIZE, italics: true }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 56, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: title.toUpperCase(),
                      font: FONT_FAMILY,
                      size: BASE_SIZE,
                      bold: true,
                      color: '1E3A8A',
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: 'Môn: TOÁN 9', font: FONT_FAMILY, size: SMALL_SIZE, bold: true }),
                  ],
                }),
                ...(subtitle
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new TextRun({ text: subtitle, font: FONT_FAMILY, size: TINY_SIZE, italics: true }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
          ],
        }),
      ],
    })
  );

  children.push(
    new Paragraph({
      spacing: { before: 80, after: 120 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '0F172A' } },
      children: [],
    })
  );

  const lines = markdownContent.replace(/\r\n/g, '\n').split('\n');
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      children.push(new Paragraph({ spacing: { after: 60 }, children: [] }));
      continue;
    }
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].trim();
      children.push(
        ...buildRichParagraphs(headingText, {
          style: {
            bold: true,
            size: level <= 2 ? BASE_SIZE : SMALL_SIZE,
            color: '1E3A8A',
          },
          spacingBefore: 120,
          spacingAfter: 60,
        })
      );
      continue;
    }

    children.push(
      ...buildRichParagraphs(line, {
        style: { size: BASE_SIZE },
        spacingAfter: 80,
      })
    );
  }

  return createA4Document(children, footerLeft, headerLines.footerAuthor);
  });
  triggerBlobDownload(blob, `${toSafeFileSlug(title)}.docx`);
}





// V07.3.6 • Work only on the final teacher-reviewed questions.
import {seededRandom as seed736, shuffleArray as permute736} from './storageService';
type Batch736={start:string;count:number;questions:boolean;choices:boolean;statements:boolean};
const parts736:QuestionType[]=['mcq','true_false','short_answer','essay'];
function option736(s:string){return s.replace(/^[A-D][.):]\s*/,'').trim()}
function clean736(s:string){return s.normalize('NFC').trim().replace(/\s+/g,' ')}
function validate736(qs:Question[]){
  if(!qs.length)throw Error('Hãy tạo đề trước khi xuất ZIP.');
  const seen=new Set<string>();
  qs.forEach((q,i)=>{
    const fail=(msg:string)=>{throw Error('Mục '+(i+1)+' · '+msg)};
    if(!q.id||seen.has(q.id)||!parts736.includes(q.type)||!q.prompt?.trim())fail('Kiểm tra mã câu, loại câu và nội dung.');
    seen.add(q.id);
    if(q.type==='mcq'){
      const opts=(q.options||[]).map(s=>clean736(option736(s||'')));
      if(opts.length!==4||opts.includes('')||new Set(opts).size!==4||![0,1,2,3].includes(q.correctOptionIndex??-1))
        fail('Cần 4 phương án khác nhau và một đáp án đúng.');
    }
    if(q.type==='true_false'){
      const a=q.tfStatements||[];
      if(a.length!==4||a.some(s=>!s.statement?.trim()||typeof s.isCorrect!=='boolean')||new Set(a.map(s=>clean736(s.statement))).size!==4)
        fail('Kiểm tra đủ 4 ý khác nhau và đáp án Đúng/Sai.');
    }
    if(q.type==='short_answer'&&!q.shortAnswerKey?.trim())fail('Thiếu đáp số.');
    if(q.type==='essay'&&!(q.essaySolution?.trim()||q.explanation?.trim()||q.essayRubric?.length))fail('Thiếu hướng dẫn chấm tự luận.');
  });
}
function variant736(source:Question[],opt:Batch736,code:string,attempt:number){
  const rng=seed736('V736/'+code+'/'+attempt);
  return parts736.flatMap(t=>{
    const a=source.filter(q=>q.type===t);
    return opt.questions&&t!=='essay'?permute736(a,rng):a;
  }).map((q):Question=>{
    if(q.type==='mcq'&&opt.choices){
      const order=permute736([0,1,2,3],rng);
      return {...q,options:order.map((j,i)=>'ABCD'[i]+'. '+option736(q.options![j])),correctOptionIndex:order.indexOf(q.correctOptionIndex!)};
    }
    if(q.type==='true_false'&&opt.statements)return {...q,tfStatements:permute736(q.tfStatements!,rng)};
    return q;
  });
}
function audit736(source:Question[],out:Question[]){
  const map=new Map(source.map(q=>[q.id,q]));
  for(const item of out){
    const q=map.get(item.id);
    if(!q||q.type!==item.type||q.prompt!==item.prompt)throw Error('Sai danh sách câu.');
    map.delete(item.id);
    if(q.type==='mcq'){
      const a=q.options!.map(option736),b=item.options!.map(option736);
      if(a[q.correctOptionIndex!]!==b[item.correctOptionIndex!]||JSON.stringify(a.sort())!==JSON.stringify(b.sort()))throw Error('Sai ánh xạ đáp án trắc nghiệm.');
    }
    if(q.type==='true_false'){
      const tuple=(s:NonNullable<Question['tfStatements']>[number])=>JSON.stringify([s.statement,s.isCorrect]);
      if(JSON.stringify(q.tfStatements!.map(tuple).sort())!==JSON.stringify(item.tfStatements!.map(tuple).sort()))throw Error('Sai ánh xạ Đúng/Sai.');
    }
    if(q.shortAnswerKey!==item.shortAnswerKey||q.essaySolution!==item.essaySolution)throw Error('Sai đáp án.');
  }
  if(map.size)throw Error('Có câu bị thiếu.');
}
function summary736(config:ExamConfig,variants:{code:string;items:Question[]}[]){
  const children:(Paragraph|Table)[]=[];
  const line=(text:string,title=false)=>new Paragraph({keepNext:title,spacing:{before:title?180:65,after:80},children:[new TextRun({text,font:FONT_FAMILY,size:title?28:24,bold:title,color:title?'153963':'18334D'})]});
  children.push(line('BẢNG ĐÁP ÁN TỔNG HỢP',true),line(config.title+'  •  '+variants.length+' mã đề  •  Dành cho giáo viên'));
  const essays=variants[0].items.filter(q=>q.type==='essay');
  const widths=[1250,1800,6660];
  const row=(values:string[],head=false,alt=false)=>new TableRow({cantSplit:true,tableHeader:head,children:values.map((text,i)=>new TableCell({
    width:{size:widths[i],type:WidthType.DXA},verticalAlign:VerticalAlign.CENTER,
    shading:{type:ShadingType.CLEAR,fill:head?'17476F':alt?'EDF5FB':'FFFFFF',color:'auto'},
    margins:{top:75,bottom:75,left:110,right:90},
    children:[new Paragraph({spacing:{after:0},children:[new TextRun({text,font:FONT_FAMILY,size:23,bold:head||i===0,color:head?'FFFFFF':'14334D'})]})]
  }))});
  const rows=[row(['Mã đề','Phần','Đáp án theo thứ tự câu'],true)];
  variants.forEach(({code,items},index)=>{
    parts736.slice(0,3).forEach((type,k)=>{
      const answers=items.filter(q=>q.type===type).map((q,i)=>{
        if(type==='mcq')return (i+1)+'ABCD'[q.correctOptionIndex!];
        const value=type==='true_false'?q.tfStatements!.map(s=>s.isCorrect?'Đ':'S').join(''):q.shortAnswerKey!.trim();
        return (i+1)+') '+value;
      });
      const size=[10,4,4][k];
      for(let i=0;i<answers.length;i+=size)rows.push(row([code,['I. Chọn','II. Đ/S','III. Ngắn'][k],answers.slice(i,i+size).join('     ')],false,index%2===1));
    });
  });
  if(variants[0].items.some(q=>q.type==='true_false'))children.push(line('Phần II ghi theo thứ tự a, b, c, d. Đ là đúng, S là sai.'));
  if(rows.length>1)children.push(new Table({width:{size:9710,type:WidthType.DXA},columnWidths:widths,layout:TableLayoutType.FIXED,borders:THIN_GRID_BORDERS,rows}));
  if(essays.length){
    children.push(line('IV. Tự luận · Chung cho tất cả mã đề',true));
    essays.forEach((q,i)=>{
      const qEssayPts = getQuestionPointValue(q, config, config.essayPoints);
      children.push(line('Câu '+(i+1)+' ('+formatScore(qEssayPts)+' điểm)',true));
      const solution=q.essaySolution?.trim()||q.explanation?.trim();
      if(solution)children.push(...buildRichParagraphs(solution,{ommlMap:q.preservedOmmlMap}));
      q.essayRubric?.forEach(r=>children.push(...buildRichParagraphs('• '+r.step+' ('+formatScore(r.points)+' điểm)',{ommlMap:q.preservedOmmlMap})));
    });
  }
  return createA4Document(children,'Toán 9 • Đáp án tổng hợp',getDocumentHeaderLines(config.teacherBranding).footerAuthor);
}
export async function exportBatch736(config:ExamConfig,opt:Batch736,status:(s:string)=>void,signal:AbortSignal){
  const source=config.customQuestions||[];
  validate736(source);
  const check=()=>{if(signal.aborted)throw Error('Đã hủy. Không có tệp nào được tải xuống.')};
  if(!/^\d{1,6}$/.test(opt.start)||!Number.isInteger(opt.count)||opt.count<1||opt.count>100||Number(opt.start)+opt.count>1000000)throw Error('Nhập mã đầu từ 1 đến 6 chữ số và số lượng từ 1 đến 100. Mã cuối tối đa 999999.');
  const used=new Set<string>(),variants:{code:string;items:Question[]}[]=[];
  const signatures=new Map(source.map(q=>[q.id,JSON.stringify([q.type,clean736(q.prompt),q.diagramType,q.images?.map(img=>img.dataUrl)])]));
  const identifiers=new Map([...new Set(signatures.values())].map((v,i)=>[v,i]));
  for(let n=0;n<opt.count;n++){
    check();
    const code=String(Number(opt.start)+n).padStart(opt.start.length,'0');
    let ok=false;
    for(let attempt=0;attempt<160;attempt++){
      const items=variant736(source,opt,code,attempt);
      const sig=JSON.stringify(items.map(q=>[identifiers.get(signatures.get(q.id)!),q.options?.map(s=>clean736(option736(s))),q.tfStatements?.map(s=>clean736(s.statement))]));
      if(used.has(sig))continue;
      audit736(source,items);used.add(sig);variants.push({code,items});ok=true;break;
    }
    if(!ok)throw Error('Mới tìm được '+n+' cách sắp xếp khác nhau. Hãy giảm số mã, thêm câu hoặc bật thêm tùy chọn đảo.');
    if(n%5===0)await new Promise(r=>setTimeout(r,0));
  }
  const zip=new JSZip();
  for(const [i,v] of variants.entries()){
    check();status('Đang tạo đề '+v.code+' · '+(i+1)+'/'+variants.length);
    const blob=await buildExamPaperDocxBlob({...config,examCode:v.code,customQuestions:v.items,shuffleQuestions:false,shuffleOptions:false},{includeAnswerKey:false});
    zip.file('Hoc_sinh/De_'+v.code+'.docx',await blob.arrayBuffer());
    await new Promise(r=>setTimeout(r,0));
  }
  check();status('Đang tạo đáp án và đóng gói…');
  const key=await runWithOleDocxExport(()=>summary736(config,variants));
  zip.file('Giao_vien/Dap_an_tong_hop.docx',await key.arrayBuffer());
  const blob=await zip.generateAsync({type:'blob',compression:'STORE'});
  check();triggerBlobDownload(blob,'Toan9_'+variants[0].code+'_'+variants[variants.length-1].code+'.zip');
  status('Đã tạo '+variants.length+' đề và bảng đáp án Word. Chỉ chia sẻ thư mục Hoc_sinh.');
}
