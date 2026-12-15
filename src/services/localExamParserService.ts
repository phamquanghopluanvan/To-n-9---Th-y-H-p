import JSZip from 'jszip';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Difficulty, Question, QuestionImage, QuestionType, TrueFalseStatement } from '../types/math';
import {
  decodeWordMediaEntry,
  mapSymbolFontText,
  renderWordVectorContainerToSvgDataUrl,
} from './docxMediaHelper';
import {
  ensureOmmlNamespaces,
  normalizeOmmlLookupKey,
  registerPreservedOleAsset,
} from './docxFormulaPreservation';

if (typeof pdfjsWorker === 'string' && pdfjsWorker) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
}

export interface LocalRunStyle {
  start: number;
  end: number;
  underline: boolean;
  bold: boolean;
  red: boolean;
  colored: boolean;
  colorKey: string;
  highlight: boolean;
}

export interface ParsedLine {
  text: string;
  runs: LocalRunStyle[];
  images?: QuestionImage[];
  preservedOmmlMap?: Record<string, string>;
  isTableRow?: boolean;
  tableCells?: string[];
  isMatrixRow?: boolean;
}

export interface LocalSourceSummary {
  label: string;
  status: 'ok' | 'error';
  detail: string;
}

export interface LocalParseResult {
  questions: Question[];
  detectedAnswerCount: number;
  missingAnswerCount: number;
  fileSummaries: LocalSourceSummary[];
  durationMs: number;
}

interface AnswerKeyBundle {
  mcqByNumber: Map<number, number>; // 0..3
  tfByNumber: Map<number, boolean[]>; // length 4
  shortByNumber: Map<number, string>;
  essayByNumber: Map<number, string>;
  mcqOrdered: Array<{ qNum: number; value: number }>;
  tfOrdered: Array<{ qNum: number; value: boolean[] }>;
  shortOrdered: Array<{ qNum: number; value: string }>;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const UNICODE_MATH_MAP: Record<string, string> = {
  '≤': '\\le ',
  '≥': '\\ge ',
  '≠': '\\ne ',
  '±': '\\pm ',
  '∓': '\\mp ',
  '×': '\\times ',
  '·': '\\cdot ',
  '÷': '\\div ',
  '∞': '\\infty ',
  '∈': '\\in ',
  '∉': '\\notin ',
  '⊂': '\\subset ',
  '⊆': '\\subseteq ',
  '⊃': '\\supset ',
  '⊇': '\\supseteq ',
  '∪': '\\cup ',
  '∩': '\\cap ',
  '∅': '\\emptyset ',
  '∀': '\\forall ',
  '∃': '\\exists ',
  '⇒': '\\Rightarrow ',
  '⇔': '\\Leftrightarrow ',
  '⇐': '\\Leftarrow ',
  '→': '\\to ',
  '←': '\\leftarrow ',
  '↔': '\\leftrightarrow ',
  '≈': '\\approx ',
  '≅': '\\cong ',
  '∼': '\\sim ',
  '≡': '\\equiv ',
  '⊥': '\\perp ',
  '∥': '\\parallel ',
  '∠': '\\angle ',
  '∡': '\\angle ',
  '△': '\\triangle ',
  '°': '^\\circ ',
  'ℝ': '\\mathbb{R}',
  'ℤ': '\\mathbb{Z}',
  'ℕ': '\\mathbb{N}',
  'ℚ': '\\mathbb{Q}',
  'ℂ': '\\mathbb{C}',
  'ℓ': '\\ell ',
  'π': '\\pi ',
  'α': '\\alpha ',
  'β': '\\beta ',
  'γ': '\\gamma ',
  'δ': '\\delta ',
  'Δ': '\\Delta ',
  'θ': '\\theta ',
  'λ': '\\lambda ',
  'μ': '\\mu ',
  'φ': '\\varphi ',
  'ω': '\\omega ',
  'Ω': '\\Omega ',
  '∑': '\\sum ',
  '∏': '\\prod ',
  '∫': '\\int ',
  '√': '\\sqrt',
  '−': '-',
  '–': '-',
};

function normalizeFullwidthBrackets(input: string): string {
  return input
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/［/g, '[')
    .replace(/］/g, ']')
    .replace(/｛/g, '{')
    .replace(/｝/g, '}')
    .replace(/｜/g, '|');
}

function replaceUnicodeMathSymbols(input: string): string {
  let out = normalizeFullwidthBrackets(mapSymbolFontText(input));
  for (const [sym, tex] of Object.entries(UNICODE_MATH_MAP)) {
    if (out.includes(sym)) {
      out = out.split(sym).join(tex);
    }
  }
  return out;
}

function escapeLiteralOmmlText(raw: string): string {
  const mapped = replaceUnicodeMathSymbols(raw);
  return mapped
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\$/g, '\\$')
    .replace(/([A-Za-z0-9']+)\u0302/g, '\\widehat{$1}');
}

function getAttr(el: Element | null, localName: string): string {
  if (!el) return '';
  for (let i = 0; i < el.attributes.length; i += 1) {
    const attr = el.attributes[i];
    if (attr.localName === localName || attr.name === localName || attr.name.endsWith(`:${localName}`)) {
      return attr.value;
    }
  }
  return '';
}

function findDirectChild(el: Element | null, localName: string): Element | null {
  if (!el) return null;
  for (let i = 0; i < el.children.length; i += 1) {
    const child = el.children[i];
    if (child.localName === localName) return child;
  }
  return null;
}

function findDirectChildren(el: Element | null, localName: string): Element[] {
  if (!el) return [];
  const list: Element[] = [];
  for (let i = 0; i < el.children.length; i += 1) {
    const child = el.children[i];
    if (child.localName === localName) list.push(child);
  }
  return list;
}

function findFirstDescendant(el: Element | null, localName: string): Element | null {
  if (!el) return null;
  for (let i = 0; i < el.children.length; i += 1) {
    const child = el.children[i];
    if (child.localName === localName) return child;
    const deeper = findFirstDescendant(child, localName);
    if (deeper) return deeper;
  }
  return null;
}

function findAllDescendants(
  el: Element | null,
  localName: string,
  stopAt?: Set<string>
): Element[] {
  if (!el) return [];
  const out: Element[] = [];
  const walk = (curr: Element) => {
    for (let i = 0; i < curr.children.length; i += 1) {
      const ch = curr.children[i];
      if (stopAt?.has(ch.localName)) continue;
      if (ch.localName === localName) out.push(ch);
      walk(ch);
    }
  };
  walk(el);
  return out;
}

function isRedHexColor(hex: string): boolean {
  const clean = hex.replace('#', '').trim().toUpperCase();
  if (!/^[0-9A-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r >= 145 && g <= 105 && b <= 105) || (r >= 140 && r - Math.max(g, b) >= 65);
}

function isMeaningfulColorHex(hex: string): boolean {
  const clean = hex.replace('#', '').trim().toUpperCase();
  if (!clean || clean === 'AUTO' || !/^[0-9A-F]{6}$/.test(clean)) {
    return false;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Ignore black and dark neutral grays commonly exported by Word/PDF converters
  if (r < 88 && g < 88 && b < 88 && Math.max(r, g, b) - Math.min(r, g, b) <= 14) {
    return false;
  }
  return true;
}

function isMeaningfulThemeColor(themeColor: string): boolean {
  const t = themeColor.trim().toLowerCase();
  return (
    t === 'accent1' ||
    t === 'accent2' ||
    t === 'accent3' ||
    t === 'accent4' ||
    t === 'accent5' ||
    t === 'accent6' ||
    t === 'hyperlink' ||
    t === 'followedhyperlink'
  );
}

function normalizeDocText(input: string): string {
  return normalizeFullwidthBrackets(
    input.replace(/\u00a0/g, ' ').replace(/[\u200b-\u200d\ufeff]/g, '')
  );
}

function postProcessOmmlLatex(tex: string): string {
  return tex
    .replace(/\\hat\{([A-Za-z0-9']{2,})\}/g, '\\widehat{$1}')
    .replace(/\\widehat\{\}\s*([A-Za-z0-9']{1,4})/g, '\\widehat{$1}');
}

function unwrapOmmlStructure(el: Element | null, targetName: 'm' | 'eqArr'): Element | null {
  if (!el) return null;
  let curr: Element | null = el;
  for (let depth = 0; depth < 6 && curr; depth += 1) {
    const direct = findDirectChild(curr, targetName);
    if (direct) return direct;
    const wrapper: Element | null =
      findDirectChild(curr, 'box') ||
      findDirectChild(curr, 'borderBox') ||
      findDirectChild(curr, 'phant') ||
      findDirectChild(curr, 'e');
    if (!wrapper) break;
    curr = wrapper;
  }
  return null;
}

function ommlChildrenToLatex(el: Element | null): string {
  if (!el) return '';
  let result = '';
  for (let i = 0; i < el.children.length; i += 1) {
    const child = el.children[i];
    const part = ommlNodeToLatex(child);
    if ((child.localName === 'eqArr' || child.localName === 'm') && part) {
      const trimmedPrev = result.replace(/\s+$/, '');
      if (trimmedPrev.endsWith('\\{')) {
        result = trimmedPrev.slice(0, -2);
        const asCases = part
          .replace(/^\\begin\{(?:aligned|matrix)\}/, '\\begin{cases}')
          .replace(/\\end\{(?:aligned|matrix)\}$/, '\\end{cases}');
        result += asCases;
        continue;
      }
      if (trimmedPrev.endsWith('[') && !trimmedPrev.includes(']')) {
        result = trimmedPrev.slice(0, -1);
        result += `\\left[ ${part} \\right.`;
        continue;
      }
    }
    result += part;
  }
  return result;
}

function ommlNodeToLatex(node: Element): string {
  const name = node.localName;

  if (name === 'rPr' || name === 'ctrlPr' || name === 'fPr' || name === 'dPr' || name === 'radPr' || name === 'naryPr' || name === 'accPr' || name === 'groupChrPr' || name === 'barPr' || name === 'mPr' || name === 'sSupPr' || name === 'sSubPr' || name === 'sSubSupPr') {
    return '';
  }

  if (name === 'oMathPara') {
    const maths = findDirectChildren(node, 'oMath');
    const raw = maths.length > 0 ? maths.map((m) => ommlNodeToLatex(m)).join(' ') : ommlChildrenToLatex(node);
    return postProcessOmmlLatex(raw);
  }

  if (name === 'oMath') {
    return postProcessOmmlLatex(ommlChildrenToLatex(node));
  }

  if (name === 'r') {
    const rFontsEl = findFirstDescendant(node, 'rFonts');
    const fontName = getAttr(rFontsEl, 'ascii') || getAttr(rFontsEl, 'hAnsi') || '';
    let text = '';
    for (let i = 0; i < node.children.length; i += 1) {
      const ch = node.children[i];
      if (ch.localName === 't') {
        const raw = mapSymbolFontText(ch.textContent || '', fontName);
        text += escapeLiteralOmmlText(raw);
      } else if (ch.localName === 'sym') {
        const symFont = getAttr(ch, 'font') || fontName;
        const code = parseInt(getAttr(ch, 'char'), 16);
        if (!Number.isNaN(code)) {
          text += escapeLiteralOmmlText(mapSymbolFontText(String.fromCharCode(code), symFont));
        }
      }
    }
    return text;
  }

  if (name === 't') {
    return escapeLiteralOmmlText(node.textContent || '');
  }

  if (name === 'f') {
    const num = ommlChildrenToLatex(findDirectChild(node, 'num')).trim() || ' ';
    const den = ommlChildrenToLatex(findDirectChild(node, 'den')).trim() || ' ';
    const fPr = findDirectChild(node, 'fPr');
    const typeEl = findDirectChild(fPr, 'type');
    const fType = getAttr(typeEl, 'val');
    if (fType === 'noBar') {
      return `\\binom{${num}}{${den}}`;
    }
    return `\\frac{${num}}{${den}}`;
  }

  if (name === 'rad') {
    const radPr = findDirectChild(node, 'radPr');
    const degHide = getAttr(findDirectChild(radPr, 'degHide'), 'val');
    const deg = degHide === '1' ? '' : ommlChildrenToLatex(findDirectChild(node, 'deg')).trim();
    const base = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    if (deg) return `\\sqrt[${deg}]{${base}}`;
    return `\\sqrt{${base}}`;
  }

  if (name === 'sSup') {
    const base = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    const sup = ommlChildrenToLatex(findDirectChild(node, 'sup')).trim();
    return `{${base}}^{${sup}}`;
  }

  if (name === 'sSub') {
    const base = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    const sub = ommlChildrenToLatex(findDirectChild(node, 'sub')).trim();
    return `{${base}}_{${sub}}`;
  }

  if (name === 'sSubSup') {
    const base = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    const sub = ommlChildrenToLatex(findDirectChild(node, 'sub')).trim();
    const sup = ommlChildrenToLatex(findDirectChild(node, 'sup')).trim();
    return `{${base}}_{${sub}}^{${sup}}`;
  }

  if (name === 'sPre') {
    const base = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    const sub = ommlChildrenToLatex(findDirectChild(node, 'sub')).trim();
    const sup = ommlChildrenToLatex(findDirectChild(node, 'sup')).trim();
    return `{}_{${sub}}^{${sup}}{${base}}`;
  }

  if (name === 'd') {
    const dPr = findDirectChild(node, 'dPr');
    const begChrAttr = findDirectChild(dPr, 'begChr');
    const begChrRaw = begChrAttr ? getAttr(begChrAttr, 'val').trim() : '(';
    const begChr = normalizeFullwidthBrackets(begChrRaw);
    const endChrAttr = findDirectChild(dPr, 'endChr');
    const endChrRaw = endChrAttr ? getAttr(endChrAttr, 'val').trim() : ')';
    const endChr = normalizeFullwidthBrackets(endChrRaw);
    const sepChrAttr = findDirectChild(dPr, 'sepChr');
    const sepChr = sepChrAttr ? getAttr(sepChrAttr, 'val') || '; ' : ', ';

    const parts = findDirectChildren(node, 'e').map((eEl) => {
      const mEl = unwrapOmmlStructure(eEl, 'm');
      if (mEl && begChr === '{' && !endChr) {
        const rows = findDirectChildren(mEl, 'mr').map((mr) =>
          findDirectChildren(mr, 'e')
            .map((cell) => ommlChildrenToLatex(cell).trim())
            .join(' & ')
        );
        return `\\begin{cases} ${rows.join(' \\\\[4pt] ')} \\end{cases}`;
      }
      const eqArrEl = unwrapOmmlStructure(eEl, 'eqArr');
      if (eqArrEl && begChr === '{' && !endChr) {
        const rows = findDirectChildren(eqArrEl, 'e').map((row) => ommlChildrenToLatex(row).trim());
        return `\\begin{cases} ${rows.join(' \\\\[4pt] ')} \\end{cases}`;
      }
      if (mEl && begChr === '[' && !endChr) {
        const rows = findDirectChildren(mEl, 'mr').map((mr) =>
          findDirectChildren(mr, 'e')
            .map((cell) => ommlChildrenToLatex(cell).trim())
            .join(' & ')
        );
        return `\\left[ \\begin{aligned} ${rows.join(' \\\\[4pt] ')} \\end{aligned} \\right.`;
      }
      if (eqArrEl && begChr === '[' && !endChr) {
        const rows = findDirectChildren(eqArrEl, 'e').map((row) => ommlChildrenToLatex(row).trim());
        return `\\left[ \\begin{aligned} ${rows.join(' \\\\[4pt] ')} \\end{aligned} \\right.`;
      }
      return ommlChildrenToLatex(eEl).trim();
    });

    const joined = parts.join(sepChr);
    if (joined.startsWith('\\begin{cases}') || joined.startsWith('\\left[ \\begin{aligned}')) {
      return joined;
    }

    if (begChr === '{' && !endChr && joined.startsWith('\\begin{aligned}') && joined.endsWith('\\end{aligned}')) {
      return joined
        .replace(/^\\begin\{aligned\}/, '\\begin{cases}')
        .replace(/\\end\{aligned\}$/, '\\end{cases}');
    }

    const mapLeft = (c: string) => {
      if (!c) return '.';
      if (c === '{') return '\\{';
      if (c === '|') return '|';
      if (c === '‖') return '\\|';
      return c;
    };
    const mapRight = (c: string) => {
      if (!c) return '.';
      if (c === '}') return '\\}';
      if (c === '|') return '|';
      if (c === '‖') return '\\|';
      return c;
    };

    const hasTallMath = /\\(?:frac|dfrac|tfrac|sqrt|sum|int|prod|bigcup|bigcap|binom|begin\{)/.test(joined);
    if (!hasTallMath && begChr && endChr) {
      const plainLeft = begChr === '{' ? '\\{' : begChr === '‖' ? '\\|' : begChr;
      const plainRight = endChr === '}' ? '\\}' : endChr === '‖' ? '\\|' : endChr;
      return `${plainLeft}${joined}${plainRight}`;
    }

    return `\\left${mapLeft(begChr)} ${joined} \\right${mapRight(endChr)}`;
  }

  if (name === 'nary') {
    const naryPr = findDirectChild(node, 'naryPr');
    const chr = getAttr(findDirectChild(naryPr, 'chr'), 'val') || '∑';
    const sub = ommlChildrenToLatex(findDirectChild(node, 'sub')).trim();
    const sup = ommlChildrenToLatex(findDirectChild(node, 'sup')).trim();
    const body = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    let op = '\\sum';
    if (chr === '∫') op = '\\int';
    else if (chr === '∏') op = '\\prod';
    else if (chr === '⋃') op = '\\bigcup';
    else if (chr === '⋂') op = '\\bigcap';
    return `${op}${sub ? `_{${sub}}` : ''}${sup ? `^{${sup}}` : ''} ${body}`;
  }

  if (name === 'func') {
    const fName = ommlChildrenToLatex(findDirectChild(node, 'fName')).trim();
    const body = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    const knownFuncs = ['sin', 'cos', 'tan', 'cot', 'log', 'ln', 'lim', 'max', 'min', 'sup', 'inf'];
    const cleanFn = fName.replace(/\\/g, '').trim();
    const texFn = knownFuncs.includes(cleanFn) ? `\\${cleanFn}` : fName;
    return `${texFn} ${body}`;
  }

  if (name === 'limLow') {
    const base = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    const lim = ommlChildrenToLatex(findDirectChild(node, 'lim')).trim();
    if (base.replace(/\\/g, '') === 'lim') {
      return `\\lim_{${lim}}`;
    }
    return `\\underset{${lim}}{${base}}`;
  }

  if (name === 'limUpp') {
    const base = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    const lim = ommlChildrenToLatex(findDirectChild(node, 'lim')).trim();
    return `\\overset{${lim}}{${base}}`;
  }

  if (name === 'acc') {
    const accPr = findDirectChild(node, 'accPr');
    const chr = getAttr(findDirectChild(accPr, 'chr'), 'val').trim();
    const base = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    if (chr === '\u20D7' || chr === '→' || chr === '⃗' || chr === '⇀') {
      return base.length > 1 ? `\\overrightarrow{${base}}` : `\\vec{${base}}`;
    }
    if (
      chr === '' ||
      chr === '^' ||
      chr === '\u0302' ||
      chr === '\u02C6' ||
      chr === '\u2227' ||
      chr === '\u2303' ||
      chr === '∠' ||
      chr === '∡'
    ) {
      return `\\widehat{${base}}`;
    }
    if (chr === '⌒' || chr === '⏜' || chr === '⌢') {
      return `\\overset{\\frown}{${base}}`;
    }
    return `\\overline{${base}}`;
  }

  if (name === 'groupChr') {
    const gcPr = findDirectChild(node, 'groupChrPr');
    const chr = getAttr(findDirectChild(gcPr, 'chr'), 'val').trim();
    const pos = getAttr(findDirectChild(gcPr, 'pos'), 'val') || '';
    const base = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    if (chr === '\u20D7' || chr === '→' || chr === '⃗' || chr === '⇀') {
      return base.length > 1 ? `\\overrightarrow{${base}}` : `\\vec{${base}}`;
    }
    if (chr === '^' || chr === '\u0302' || chr === '\u02C6' || chr === '\u2227' || chr === '\u2303') {
      return `\\widehat{${base}}`;
    }
    if (chr === '⌒' || chr === '⏜' || chr === '⌢') {
      return `\\overset{\\frown}{${base}}`;
    }
    if (chr === '⏞' || (chr === '‾' && pos === 'top')) {
      return `\\overbrace{${base}}`;
    }
    if (chr === '⏟' || pos === 'bot') {
      return `\\underbrace{${base}}`;
    }
    return base;
  }

  if (name === 'bar') {
    const base = ommlChildrenToLatex(findDirectChild(node, 'e')).trim();
    return `\\overline{${base}}`;
  }

  if (name === 'box' || name === 'borderBox' || name === 'phant' || name === 'e') {
    return ommlChildrenToLatex(node);
  }

  if (name === 'm') {
    const rows = findDirectChildren(node, 'mr').map((mr) =>
      findDirectChildren(mr, 'e')
        .map((cell) => ommlChildrenToLatex(cell).trim())
        .join(' & ')
    );
    return `\\begin{matrix} ${rows.join(' \\\\[4pt] ')} \\end{matrix}`;
  }

  if (name === 'eqArr') {
    const rows = findDirectChildren(node, 'e').map((row) => ommlChildrenToLatex(row).trim());
    return `\\begin{aligned} ${rows.join(' \\\\[4pt] ')} \\end{aligned}`;
  }

  return ommlChildrenToLatex(node);
}

function parseDimensionFromShapeStyle(styleAttr: string): { widthPx?: number; heightPx?: number } {
  if (!styleAttr) return {};
  const toPx = (valStr: string, unit: string): number => {
    const num = parseFloat(valStr);
    if (!Number.isFinite(num) || num <= 0) return 0;
    const u = unit.toLowerCase();
    if (u === 'pt') return Math.round(num * 1.333);
    if (u === 'in') return Math.round(num * 96);
    if (u === 'cm') return Math.round(num * 37.8);
    if (u === 'mm') return Math.round(num * 3.78);
    return Math.round(num);
  };
  const wM = styleAttr.match(/width\s*:\s*([0-9.]+)\s*(pt|px|in|cm|mm)?/i);
  const hM = styleAttr.match(/height\s*:\s*([0-9.]+)\s*(pt|px|in|cm|mm)?/i);
  return {
    widthPx: wM ? toPx(wM[1], wM[2] || 'pt') : undefined,
    heightPx: hM ? toPx(hM[1], hM[2] || 'pt') : undefined,
  };
}

function parsePtDimensionFromShapeStyle(styleAttr: string): { widthPt?: number; heightPt?: number } {
  if (!styleAttr) return {};
  const toPt = (valStr: string, unit: string): number => {
    const num = parseFloat(valStr);
    if (!Number.isFinite(num) || num <= 0) return 0;
    const u = unit.toLowerCase();
    if (u === 'pt') return Number(num.toFixed(2));
    if (u === 'in') return Number((num * 72).toFixed(2));
    if (u === 'cm') return Number((num * 28.3465).toFixed(2));
    if (u === 'mm') return Number((num * 2.83465).toFixed(2));
    if (u === 'px') return Number((num * 0.75).toFixed(2));
    return Number(num.toFixed(2));
  };
  const wM = styleAttr.match(/width\s*:\s*([0-9.]+)\s*(pt|px|in|cm|mm)?/i);
  const hM = styleAttr.match(/height\s*:\s*([0-9.]+)\s*(pt|px|in|cm|mm)?/i);
  return {
    widthPt: wM ? toPt(wM[1], wM[2] || 'pt') : undefined,
    heightPt: hM ? toPt(hM[1], hM[2] || 'pt') : undefined,
  };
}

interface DecodedImageResult {
  image: QuestionImage;
  inkStyle: RunStyleFlags;
}

type RelImageResolver = (
  relId: string,
  hintWidthPx?: number,
  hintHeightPx?: number
) => Promise<DecodedImageResult | null>;

type RelRawBytesResolver = (relId: string) => Promise<{ bytes: Uint8Array; ext: string } | null>;

type RunStyleFlags = Omit<LocalRunStyle, 'start' | 'end'>;

interface WordStyleDef {
  underline?: boolean;
  bold?: boolean;
  red?: boolean;
  colored?: boolean;
  colorKey?: string;
  highlight?: boolean;
}

interface WordNumLevelDef {
  numFmt: string;
  lvlText: string;
  start: number;
}

interface WordNumberingCtx {
  abstractLevels: Map<string, Map<number, WordNumLevelDef>>;
  numToAbstract: Map<string, string>;
  styleNumPrMap: Map<string, { numId: string; ilvl: number }>;
  counters: Map<string, Map<number, number>>;
}

function toRoman(num: number, upper: boolean): string {
  const table: Array<[number, string]> = [
    [1000, 'm'],
    [900, 'cm'],
    [500, 'd'],
    [400, 'cd'],
    [100, 'c'],
    [90, 'xc'],
    [50, 'l'],
    [40, 'xl'],
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let n = Math.max(1, num);
  let out = '';
  for (const [val, sym] of table) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return upper ? out.toUpperCase() : out;
}

function formatNumCounter(value: number, numFmt: string): string {
  const fmt = numFmt.toLowerCase();
  if (fmt === 'lowerletter') {
    const idx = Math.max(0, value - 1) % 26;
    return String.fromCharCode(97 + idx);
  }
  if (fmt === 'upperletter') {
    const idx = Math.max(0, value - 1) % 26;
    return String.fromCharCode(65 + idx);
  }
  if (fmt === 'lowerroman') return toRoman(value, false);
  if (fmt === 'upperroman') return toRoman(value, true);
  return String(value);
}

async function loadWordNumbering(
  zip: JSZip,
  styleNumPrMap: Map<string, { numId: string; ilvl: number }>
): Promise<WordNumberingCtx | undefined> {
  const numFile = zip.file('word/numbering.xml');
  if (!numFile) return undefined;
  try {
    const xml = await numFile.async('string');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const abstractLevels = new Map<string, Map<number, WordNumLevelDef>>();
    const numToAbstract = new Map<string, string>();

    const absEls = doc.getElementsByTagNameNS('*', 'abstractNum');
    for (let i = 0; i < absEls.length; i += 1) {
      const absEl = absEls[i];
      const absId = getAttr(absEl, 'abstractNumId');
      if (!absId) continue;
      const lvlMap = new Map<number, WordNumLevelDef>();
      const lvls = findDirectChildren(absEl, 'lvl');
      for (const lvl of lvls) {
        const ilvl = parseInt(getAttr(lvl, 'ilvl') || '0', 10);
        const numFmt = getAttr(findDirectChild(lvl, 'numFmt'), 'val') || 'decimal';
        const lvlText = getAttr(findDirectChild(lvl, 'lvlText'), 'val') || '%1.';
        const startRaw = parseInt(getAttr(findDirectChild(lvl, 'start'), 'val') || '1', 10);
        lvlMap.set(Number.isFinite(ilvl) ? ilvl : 0, {
          numFmt,
          lvlText,
          start: Number.isFinite(startRaw) ? startRaw : 1,
        });
      }
      abstractLevels.set(absId, lvlMap);
    }

    const numEls = doc.getElementsByTagNameNS('*', 'num');
    for (let i = 0; i < numEls.length; i += 1) {
      const nEl = numEls[i];
      const numId = getAttr(nEl, 'numId');
      const absRef = getAttr(findDirectChild(nEl, 'abstractNumId'), 'val');
      if (numId && absRef) {
        numToAbstract.set(numId, absRef);
      }
    }

    return {
      abstractLevels,
      numToAbstract,
      styleNumPrMap,
      counters: new Map(),
    };
  } catch {
    return undefined;
  }
}

function resolveParagraphNumberPrefix(
  pPr: Element | null,
  pStyleId: string,
  extractedText: string,
  ctx?: WordNumberingCtx
): string {
  if (!ctx || !extractedText.trim()) return '';
  if (
    /^(?:\*{0,2}\s*)?(?:câu|bài(?:\s+(?:tập|toán))?|phần|part|question)\s+\d+/i.test(
      extractedText
    ) ||
    /^(?:[*#]?[A-Da-d]\s*[)./]|[*#]?\d{1,3}\s*[.)])\s*\S/.test(extractedText)
  ) {
    return '';
  }

  const directNumPr = findDirectChild(pPr, 'numPr');
  let numId = getAttr(findDirectChild(directNumPr, 'numId'), 'val');
  let ilvlStr = getAttr(findDirectChild(directNumPr, 'ilvl'), 'val');

  if (!numId && pStyleId) {
    const inherited = ctx.styleNumPrMap.get(pStyleId);
    if (inherited) {
      numId = inherited.numId;
      if (!ilvlStr) ilvlStr = String(inherited.ilvl);
    }
  }

  if (!numId || numId === '0') return '';
  const absId = ctx.numToAbstract.get(numId);
  if (!absId) return '';
  const lvlMap = ctx.abstractLevels.get(absId);
  if (!lvlMap) return '';

  const ilvl = Math.max(0, parseInt(ilvlStr || '0', 10) || 0);
  const lvlDef = lvlMap.get(ilvl);
  if (!lvlDef) return '';
  const fmt = lvlDef.numFmt.toLowerCase();
  if (fmt === 'bullet' || fmt === 'none') return '';

  let numCounter = ctx.counters.get(numId);
  if (!numCounter) {
    numCounter = new Map<number, number>();
    ctx.counters.set(numId, numCounter);
  }

  // Reset deeper levels when a shallower level increments
  for (const existingLvl of Array.from(numCounter.keys())) {
    if (existingLvl > ilvl) {
      numCounter.delete(existingLvl);
    }
  }

  const prev = numCounter.get(ilvl);
  const nextVal = prev === undefined ? lvlDef.start : prev + 1;
  numCounter.set(ilvl, nextVal);

  let rendered = lvlDef.lvlText || '%1.';
  rendered = rendered.replace(/%(\d+)/g, (_, dStr) => {
    const refLvl = Math.max(0, parseInt(dStr, 10) - 1);
    const refDef = lvlMap.get(refLvl) || lvlDef;
    const refVal = numCounter?.get(refLvl) ?? refDef.start;
    return formatNumCounter(refVal, refDef.numFmt);
  });

  const clean = rendered.trim();
  if (!clean) return '';
  return `${clean} `;
}

function isMeaningfulShdElement(shdEl: Element | null): boolean {
  if (!shdEl) return false;
  const shdFill = getAttr(shdEl, 'fill').toUpperCase();
  const themeFill = getAttr(shdEl, 'themeFill').toLowerCase();
  const val = getAttr(shdEl, 'val').toLowerCase();
  if (val === 'nil' || val === 'clear') {
    if (
      shdFill &&
      shdFill !== 'AUTO' &&
      shdFill !== 'FFFFFF' &&
      shdFill !== 'F8FAFC'
    ) {
      return true;
    }
    if (
      themeFill &&
      themeFill !== 'background1' &&
      themeFill !== 'lt1' &&
      themeFill !== 'none'
    ) {
      return true;
    }
    return false;
  }
  return (
    (shdFill !== '' &&
      shdFill !== 'AUTO' &&
      shdFill !== 'FFFFFF' &&
      shdFill !== 'F8FAFC') ||
    (themeFill !== '' &&
      themeFill !== 'background1' &&
      themeFill !== 'lt1' &&
      themeFill !== 'none')
  );
}

function readRPrFlags(
  rPr: Element | null,
  styleMap?: Map<string, WordStyleDef>
): {
  style: RunStyleFlags;
  fontName: string;
  vertAlign: 'superscript' | 'subscript' | '';
} {
  const rStyleEl = findDirectChild(rPr, 'rStyle');
  const rStyleId = getAttr(rStyleEl, 'val');
  const baseDef = rStyleId && styleMap ? styleMap.get(rStyleId) : undefined;

  const uEl = findDirectChild(rPr, 'u');
  const uVal = getAttr(uEl, 'val').toLowerCase();
  const underline = uEl
    ? uVal !== 'none' && uVal !== 'false' && uVal !== '0'
    : Boolean(baseDef?.underline);

  const bEl = findDirectChild(rPr, 'b');
  const bCsEl = findDirectChild(rPr, 'bCs');
  const bVal = getAttr(bEl || bCsEl, 'val').toLowerCase();
  const bold = (bEl || bCsEl)
    ? bVal !== '0' && bVal !== 'false'
    : Boolean(baseDef?.bold);

  const colorEl = findDirectChild(rPr, 'color');
  const colorVal = getAttr(colorEl, 'val').toUpperCase();
  const themeColor = getAttr(colorEl, 'themeColor').toLowerCase();
  const hasHexColor = isMeaningfulColorHex(colorVal);
  const hasThemeAccent = !hasHexColor && isMeaningfulThemeColor(themeColor);
  const red = colorEl
    ? isRedHexColor(colorVal)
    : Boolean(baseDef?.red);
  const colored = colorEl
    ? hasHexColor || hasThemeAccent
    : Boolean(baseDef?.colored);
  const colorKey = hasHexColor
    ? colorVal
    : hasThemeAccent
      ? `THEME:${themeColor}`
      : !colorEl && baseDef?.colorKey
        ? baseDef.colorKey
        : '';

  const hlEl = findDirectChild(rPr, 'highlight');
  const hlVal = getAttr(hlEl, 'val').toLowerCase();
  const shdEl = findDirectChild(rPr, 'shd');
  const highlight =
    (Boolean(hlEl) && hlVal !== '' && hlVal !== 'none') ||
    isMeaningfulShdElement(shdEl) ||
    Boolean(baseDef?.highlight);

  const rFontsEl = findDirectChild(rPr, 'rFonts');
  const fontName =
    getAttr(rFontsEl, 'ascii') ||
    getAttr(rFontsEl, 'hAnsi') ||
    getAttr(rFontsEl, 'cs') ||
    '';

  const vaEl = findDirectChild(rPr, 'vertAlign');
  const vaVal = getAttr(vaEl, 'val').toLowerCase();
  const vertAlign =
    vaVal === 'superscript' ? 'superscript' : vaVal === 'subscript' ? 'subscript' : '';

  return {
    style: {
      underline,
      bold,
      red,
      colored,
      colorKey,
      highlight,
    },
    fontName,
    vertAlign,
  };
}

function mergeRunStyles(a: RunStyleFlags, b: RunStyleFlags): RunStyleFlags {
  return {
    underline: a.underline || b.underline,
    bold: a.bold || b.bold,
    red: a.red || b.red,
    colored: a.colored || b.colored,
    colorKey: a.colorKey || b.colorKey,
    highlight: a.highlight || b.highlight,
  };
}

async function extractParagraphLine(
  pEl: Element,
  resolveRelImage?: RelImageResolver,
  styleMap?: Map<string, WordStyleDef>,
  numberingCtx?: WordNumberingCtx,
  resolveRelRawBytes?: RelRawBytesResolver
): Promise<ParsedLine> {
  let text = '';
  const runs: LocalRunStyle[] = [];
  const lineImages: QuestionImage[] = [];
  const lineOmmlMap: Record<string, string> = {};

  const appendStyledText = (chunk: string, style: RunStyleFlags) => {
    if (!chunk) return;
    const start = text.length;
    text += chunk;
    const end = text.length;
    runs.push({ start, end, ...style });
  };

  // Paragraph-level shading, named paragraph style, and <w:pPr><w:rPr> run formatting
  const pPr = findDirectChild(pEl, 'pPr');
  const pStyleId = getAttr(findDirectChild(pPr, 'pStyle'), 'val');
  const pStyleDef = pStyleId && styleMap ? styleMap.get(pStyleId) : undefined;
  const pShdEl = findDirectChild(pPr, 'shd');
  const paraHighlight = isMeaningfulShdElement(pShdEl);
  const pRPrEl = findDirectChild(pPr, 'rPr');
  const pRPrMeta = pRPrEl ? readRPrFlags(pRPrEl, styleMap) : null;

  const baseParaStyle: RunStyleFlags = {
    underline: Boolean(pStyleDef?.underline || pRPrMeta?.style.underline),
    bold: Boolean(pRPrMeta?.style.bold),
    red: Boolean(pStyleDef?.red || pRPrMeta?.style.red),
    colored: Boolean(pStyleDef?.colored || pRPrMeta?.style.colored),
    colorKey: pRPrMeta?.style.colorKey || pStyleDef?.colorKey || '',
    highlight: paraHighlight || Boolean(pStyleDef?.highlight || pRPrMeta?.style.highlight),
  };

  const readRunMeta = (rEl: Element) => {
    const rPr = findDirectChild(rEl, 'rPr');
    const meta = readRPrFlags(rPr, styleMap);
    return {
      ...meta,
      style: mergeRunStyles(meta.style, baseParaStyle),
    };
  };

  const readOmmlStyle = (ommlEl: Element, inheritedStyle: RunStyleFlags): RunStyleFlags => {
    let acc = { ...inheritedStyle };
    const rPrEls = findAllDescendants(ommlEl, 'rPr');
    for (const rPr of rPrEls) {
      const meta = readRPrFlags(rPr, styleMap);
      acc = mergeRunStyles(acc, meta.style);
    }
    return acc;
  };

  const handleMediaContainer = async (containerEl: Element, inheritedStyle: RunStyleFlags) => {
    if (!resolveRelImage) return;

    const skipNestedContainers = new Set(['txbxContent', 'Fallback']);
    const beforeContainerImgs = lineImages.length;

    // 1. Modern Word drawing (<a:blip r:embed="rId..."/>) + <wp:extent cx="..." cy="..."/>
    const blips = findAllDescendants(containerEl, 'blip', skipNestedContainers);
    if (blips.length > 0) {
      const extentEl = findFirstDescendant(containerEl, 'extent');
      const cx = parseInt(getAttr(extentEl, 'cx'), 10);
      const cy = parseInt(getAttr(extentEl, 'cy'), 10);
      const hintW = Number.isFinite(cx) && cx > 0 ? Math.round(cx / 9525) : undefined;
      const hintH = Number.isFinite(cy) && cy > 0 ? Math.round(cy / 9525) : undefined;

      for (const blip of blips) {
        const relId = getAttr(blip, 'embed') || getAttr(blip, 'link');
        if (!relId) continue;
        const resolved = await resolveRelImage(relId, hintW, hintH);
        if (resolved) {
          lineImages.push(resolved.image);
          const mergedStyle = mergeRunStyles(inheritedStyle, resolved.inkStyle);
          const needsSpace = text.length > 0 && !/\s$/.test(text);
          appendStyledText(`${needsSpace ? ' ' : ''}[[IMG:${resolved.image.id}]] `, mergedStyle);
        }
      }
    }

    // 2. Legacy VML <w:pict> / <w:object> (<v:imagedata r:id="rId..."/> or <v:fill r:id="rId..."/>)
    const imageDatas = findAllDescendants(containerEl, 'imagedata', skipNestedContainers);
    const imageFills = findAllDescendants(containerEl, 'fill', skipNestedContainers).filter(
      (f) => Boolean(getAttr(f, 'id') || getAttr(f, 'relid'))
    );
    const oleObjEl =
      containerEl.localName === 'object' ? findFirstDescendant(containerEl, 'OLEObject') : null;
    const oleRelId = oleObjEl ? getAttr(oleObjEl, 'id') : '';
    const oleProgId = oleObjEl ? getAttr(oleObjEl, 'ProgID') || 'Equation.DSMT4' : '';

    for (const imd of [...imageDatas, ...imageFills]) {
      const relId = getAttr(imd, 'id') || getAttr(imd, 'relid');
      if (!relId) continue;
      const shapeEl = findFirstDescendant(containerEl, 'shape') || imd.parentElement;
      const shapeStyle = getAttr(shapeEl, 'style');
      const dims = parseDimensionFromShapeStyle(shapeStyle);
      const dimsPt = parsePtDimensionFromShapeStyle(shapeStyle);
      let resolved = await resolveRelImage(relId, dims.widthPx, dims.heightPx);
      let oleAssetId: string | undefined;

      if (containerEl.localName === 'object' && oleRelId && resolveRelRawBytes) {
        try {
          const [binAsset, previewAsset] = await Promise.all([
            resolveRelRawBytes(oleRelId),
            resolveRelRawBytes(relId),
          ]);
          if (binAsset && previewAsset) {
            oleAssetId = registerPreservedOleAsset({
              progId: oleProgId,
              binBytes: binAsset.bytes,
              previewBytes: previewAsset.bytes,
              previewExt: previewAsset.ext || 'wmf',
              widthPt:
                dimsPt.widthPt ||
                Math.max(8, ((resolved?.image.width || dims.widthPx || 24) * 0.75)),
              heightPt:
                dimsPt.heightPt ||
                Math.max(8, ((resolved?.image.height || dims.heightPx || 16) * 0.75)),
              dxaOrig: getAttr(containerEl, 'dxaOrig') || undefined,
              dyaOrig: getAttr(containerEl, 'dyaOrig') || undefined,
            });
          }
        } catch {
          // Ignore OLE binary preservation errors; PNG preview fallback remains intact
        }
      }

      if (!resolved && oleAssetId) {
        resolved = {
          image: {
            id: `docole_${oleAssetId}`,
            dataUrl: '',
            width: dims.widthPx || Math.round((dimsPt.widthPt || 24) * (96 / 72)),
            height: dims.heightPx || Math.round((dimsPt.heightPt || 14) * (96 / 72)),
            inline: true,
            oleAssetId,
          },
          inkStyle: inheritedStyle,
        };
      } else if (resolved && containerEl.localName === 'object') {
        resolved.image.inline = true;
        if (oleAssetId) {
          resolved.image.oleAssetId = oleAssetId;
        }
      }

      if (resolved) {
        lineImages.push(resolved.image);
        const mergedStyle = mergeRunStyles(inheritedStyle, resolved.inkStyle);
        const needsSpace = text.length > 0 && !/\s$/.test(text);
        appendStyledText(`${needsSpace ? ' ' : ''}[[IMG:${resolved.image.id}]] `, mergedStyle);
      }
    }

    // 2b. Pure Word vector geometry diagrams (VML shapes or DrawingML wpg:wgp/wps:wsp without bitmap)
    let renderedVectorDiagram = false;
    if (lineImages.length === beforeContainerImgs && containerEl.localName !== 'object') {
      const vectorAsset = renderWordVectorContainerToSvgDataUrl(containerEl);
      if (vectorAsset) {
        renderedVectorDiagram = true;
        const vecImg: QuestionImage = {
          id: `docvec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          dataUrl: vectorAsset.dataUrl,
          width: vectorAsset.width,
          height: vectorAsset.height,
          inline: false,
        };
        lineImages.push(vecImg);
        const needsSpace = text.length > 0 && !/\s$/.test(text);
        appendStyledText(`${needsSpace ? ' ' : ''}[[IMG:${vecImg.id}]] `, inheritedStyle);
      }
    }

    // 3. Extract floating textbox content (<w:txbxContent>) onto separate lines preserving runs
    // (If a vector geometry diagram already absorbed its point labels, only emit textboxes containing question/figure text)
    const txbxList = findAllDescendants(containerEl, 'txbxContent');
    for (const txbx of txbxList) {
      const ps = findDirectChildren(txbx, 'p');
      for (const p of ps) {
        const subLine = await extractParagraphLine(p, resolveRelImage, styleMap, undefined, resolveRelRawBytes);
        if (renderedVectorDiagram && subLine.text.trim().length <= 12 && !/(?:câu|bài|hình)/i.test(subLine.text)) {
          continue;
        }
        if (subLine.text) {
          if (text.length > 0 && !text.endsWith('\n')) {
            appendStyledText('\n', baseParaStyle);
          }
          const baseOffset = text.length;
          text += subLine.text;
          for (const sr of subLine.runs) {
            runs.push({
              ...sr,
              start: sr.start + baseOffset,
              end: sr.end + baseOffset,
            });
          }
          appendStyledText('\n', baseParaStyle);
        }
        if (subLine.images?.length) {
          lineImages.push(...subLine.images);
        }
        if (subLine.preservedOmmlMap) {
          Object.assign(lineOmmlMap, subLine.preservedOmmlMap);
        }
      }
    }
  };

  const walkNode = async (node: Element, inheritedStyle: RunStyleFlags = baseParaStyle) => {
    const name = node.localName;
    if (name === 'pPr' || name === 'rPr') return;

    if (name === 'AlternateContent') {
      const choice = findDirectChild(node, 'Choice');
      const fallback = findDirectChild(node, 'Fallback');
      const beforeLen = text.length;
      const beforeRunCount = runs.length;
      const beforeImgs = lineImages.length;
      const choiceHasOmml = Boolean(
        choice && (findFirstDescendant(choice, 'oMath') || findFirstDescendant(choice, 'oMathPara'))
      );
      if (choice) {
        for (let i = 0; i < choice.children.length; i += 1) {
          await walkNode(choice.children[i], inheritedStyle);
        }
      }
      const fallbackHasMedia = Boolean(
        fallback &&
          (findFirstDescendant(fallback, 'imagedata') ||
            findFirstDescendant(fallback, 'blip') ||
            findFirstDescendant(fallback, 'group') ||
            findFirstDescendant(fallback, 'oval') ||
            findFirstDescendant(fallback, 'shape'))
      );
      if (
        fallback &&
        ((text.length === beforeLen && lineImages.length === beforeImgs) ||
          (lineImages.length === beforeImgs && fallbackHasMedia && !choiceHasOmml))
      ) {
        // Roll back pure shape-label fragments from Choice so Fallback's flattened diagram isn't cluttered
        if (lineImages.length === beforeImgs && fallbackHasMedia && !choiceHasOmml) {
          text = text.slice(0, beforeLen);
          runs.length = beforeRunCount;
        }
        for (let i = 0; i < fallback.children.length; i += 1) {
          await walkNode(fallback.children[i], inheritedStyle);
        }
      }
      return;
    }

    if (name === 'oMathPara' || name === 'oMath') {
      const tex = normalizeDocText(ommlNodeToLatex(node)).replace(/\s+/g, ' ').trim();
      if (tex) {
        const ommlStyle = readOmmlStyle(node, inheritedStyle);
        const needsLeadSpace = text.length > 0 && !/[\s(\[{=+\-*/]$/.test(text);
        appendStyledText(`${needsLeadSpace ? ' ' : ''}$${tex}$ `, ommlStyle);
        try {
          if (typeof XMLSerializer !== 'undefined') {
            const rawSerialized = new XMLSerializer().serializeToString(node);
            const normalizedXml = ensureOmmlNamespaces(rawSerialized);
            if (normalizedXml) {
              lineOmmlMap[normalizeOmmlLookupKey(tex)] = normalizedXml;
            }
          }
        } catch {
          // Ignore serializer edge cases; temml+mathml2omml handles export conversion cleanly
        }
      }
      return;
    }

    if (name === 'drawing' || name === 'pict' || name === 'object') {
      await handleMediaContainer(node, inheritedStyle);
      return;
    }

    if (name === 'r') {
      const { style, fontName, vertAlign } = readRunMeta(node);
      let chunk = '';

      const flushChunk = () => {
        if (!chunk) return;
        const mapped = normalizeDocText(mapSymbolFontText(chunk, fontName));
        if (vertAlign === 'superscript') {
          const clean = mapped.trim();
          if (clean) {
            if (text.endsWith('$ ') || text.endsWith('$')) {
              const trimLen = text.endsWith('$ ') ? 2 : 1;
              text = `${text.slice(0, -trimLen)}^{${clean}}$ `;
            } else {
              appendStyledText(`$^{${clean}}$`, style);
            }
          }
        } else if (vertAlign === 'subscript') {
          const clean = mapped.trim();
          if (clean) {
            if (text.endsWith('$ ') || text.endsWith('$')) {
              const trimLen = text.endsWith('$ ') ? 2 : 1;
              text = `${text.slice(0, -trimLen)}_{${clean}}$ `;
            } else {
              appendStyledText(`$_{${clean}}$`, style);
            }
          }
        } else {
          appendStyledText(mapped, style);
        }
        chunk = '';
      };

      for (let i = 0; i < node.children.length; i += 1) {
        const ch = node.children[i];
        if (ch.localName === 't' || ch.localName === 'delText') {
          chunk += ch.textContent || '';
        } else if (ch.localName === 'tab') {
          chunk += '   ';
        } else if (ch.localName === 'br' || ch.localName === 'cr') {
          chunk += '\n';
        } else if (ch.localName === 'sym') {
          const symFont = getAttr(ch, 'font') || fontName;
          const charCode = parseInt(getAttr(ch, 'char'), 16);
          if (!Number.isNaN(charCode)) {
            chunk += mapSymbolFontText(String.fromCharCode(charCode), symFont);
          }
        } else if (
          ch.localName === 'drawing' ||
          ch.localName === 'pict' ||
          ch.localName === 'object' ||
          ch.localName === 'AlternateContent'
        ) {
          flushChunk();
          await walkNode(ch, style);
        }
      }
      flushChunk();
      return;
    }

    for (let i = 0; i < node.children.length; i += 1) {
      await walkNode(node.children[i], inheritedStyle);
    }
  };

  await walkNode(pEl, baseParaStyle);

  // Merge consecutive $a$$^{2}$ into $a^{2}$ cleanly
  text = text.replace(/\$\$\s*\^(\{[^}]+\})\$/g, '^$1$').replace(/\$\$\s*_(\{[^}]+\})\$/g, '_$1$');

  const trimmedEnd = text.replace(/[ \t]+$/g, '');
  const leadingSpaces = trimmedEnd.length - trimmedEnd.replace(/^[ \t]+/g, '').length;
  let finalText = trimmedEnd.slice(leadingSpaces);
  let shiftedRuns = runs
    .map((r) => ({
      ...r,
      start: Math.max(0, r.start - leadingSpaces),
      end: Math.min(finalText.length, r.end - leadingSpaces),
    }))
    .filter((r) => r.end > r.start);

  const numPrefix = resolveParagraphNumberPrefix(pPr, pStyleId, finalText, numberingCtx);
  if (numPrefix) {
    finalText = `${numPrefix}${finalText}`;
    shiftedRuns = shiftedRuns.map((r) => ({
      ...r,
      start: r.start + numPrefix.length,
      end: r.end + numPrefix.length,
    }));
  }

  return {
    text: finalText,
    runs: shiftedRuns,
    images: lineImages.length > 0 ? lineImages : undefined,
    preservedOmmlMap: Object.keys(lineOmmlMap).length > 0 ? lineOmmlMap : undefined,
  };
}

function splitLinesPreservingRuns(line: ParsedLine): ParsedLine[] {
  if (!line.text.includes('\n')) return [line];
  const parts = line.text.split('\n');
  const out: ParsedLine[] = [];
  let cursor = 0;
  for (const part of parts) {
    const start = cursor;
    const end = start + part.length;
    const trimmedStart = part.length - part.trimStart().length;
    const trimmed = part.trim();
    const localRuns = line.runs
      .filter((r) => r.end > start + trimmedStart && r.start < end)
      .map((r) => ({
        ...r,
        start: Math.max(0, r.start - start - trimmedStart),
        end: Math.min(trimmed.length, r.end - start - trimmedStart),
      }))
      .filter((r) => r.end > r.start);

    const lineImgs =
      line.images && trimmed
        ? line.images.filter((img) => trimmed.includes(`[[IMG:${img.id}]]`))
        : undefined;

    out.push({
      text: trimmed,
      runs: localRuns,
      images: lineImgs && lineImgs.length > 0 ? lineImgs : undefined,
      preservedOmmlMap:
        line.preservedOmmlMap && trimmed.includes('$') ? line.preservedOmmlMap : undefined,
    });
    cursor = end + 1;
  }
  return out;
}

export async function parseDocxToLines(arrayBuffer: ArrayBuffer): Promise<ParsedLine[]> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('Tệp Word (.docx) không hợp lệ hoặc bị hỏng cấu trúc.');
  }

  // Load named styles from word/styles.xml (including pPr/rPr, numPr, & basedOn inheritance)
  const styleMap = new Map<string, WordStyleDef>();
  const styleNumPrMap = new Map<string, { numId: string; ilvl: number }>();
  const stylesFile = zip.file('word/styles.xml');
  if (stylesFile) {
    try {
      const stylesXml = await stylesFile.async('string');
      const stylesDoc = new DOMParser().parseFromString(stylesXml, 'application/xml');
      const styleEls = stylesDoc.getElementsByTagNameNS('*', 'style');
      const basedOnMap = new Map<string, string>();
      for (let i = 0; i < styleEls.length; i += 1) {
        const sEl = styleEls[i];
        const sId = getAttr(sEl, 'styleId');
        if (!sId) continue;
        const basedOnEl = findDirectChild(sEl, 'basedOn');
        const parentId = getAttr(basedOnEl, 'val');
        if (parentId) basedOnMap.set(sId, parentId);

        const rPr = findDirectChild(sEl, 'rPr');
        const pPr = findDirectChild(sEl, 'pPr');
        const pRPr = findDirectChild(pPr, 'rPr');
        const pShd = findDirectChild(pPr, 'shd');
        const pNumPr = findDirectChild(pPr, 'numPr');
        const sNumId = getAttr(findDirectChild(pNumPr, 'numId'), 'val');
        if (sNumId) {
          const sIlvl = parseInt(getAttr(findDirectChild(pNumPr, 'ilvl'), 'val') || '0', 10);
          styleNumPrMap.set(sId, { numId: sNumId, ilvl: Number.isFinite(sIlvl) ? sIlvl : 0 });
        }
        let def: WordStyleDef = {};
        if (pRPr) {
          def = { ...readRPrFlags(pRPr).style };
        }
        if (rPr) {
          const rFlags = readRPrFlags(rPr).style;
          def = {
            underline: Boolean(def.underline || rFlags.underline),
            bold: Boolean(def.bold || rFlags.bold),
            red: Boolean(def.red || rFlags.red),
            colored: Boolean(def.colored || rFlags.colored),
            colorKey: rFlags.colorKey || def.colorKey || '',
            highlight: Boolean(def.highlight || rFlags.highlight),
          };
        }
        if (isMeaningfulShdElement(pShd)) {
          def.highlight = true;
        }
        styleMap.set(sId, def);
      }
      // Resolve 1-level basedOn inheritance
      for (const [sId, parentId] of basedOnMap.entries()) {
        const curr = styleMap.get(sId);
        const parent = styleMap.get(parentId);
        if (curr && parent) {
          styleMap.set(sId, {
            underline: Boolean(curr.underline || parent.underline),
            bold: Boolean(curr.bold || parent.bold),
            red: Boolean(curr.red || parent.red),
            colored: Boolean(curr.colored || parent.colored),
            colorKey: curr.colorKey || parent.colorKey || '',
            highlight: Boolean(curr.highlight || parent.highlight),
          });
        }
        if (!styleNumPrMap.has(sId) && styleNumPrMap.has(parentId)) {
          styleNumPrMap.set(sId, styleNumPrMap.get(parentId)!);
        }
      }
    } catch {
      // Ignore malformed optional styles.xml
    }
  }

  const numberingCtx = await loadWordNumbering(zip, styleNumPrMap);

  // Load relationships (rId -> target path) for embedded images & MathType WMF/PNG files
  const relMap = new Map<string, string>();
  const relsFile = zip.file('word/_rels/document.xml.rels');
  if (relsFile) {
    const relsXml = await relsFile.async('string');
    const relsDoc = new DOMParser().parseFromString(relsXml, 'application/xml');
    const relEls = relsDoc.getElementsByTagName('Relationship');
    for (let i = 0; i < relEls.length; i += 1) {
      const el = relEls[i];
      const id = el.getAttribute('Id') || '';
      const target = el.getAttribute('Target') || '';
      if (id && target) {
        relMap.set(id, target);
      }
    }
  }

  const assetCache = new Map<
    string,
    {
      dataUrl: string;
      width: number;
      height: number;
      inline: boolean;
      inkStyle: RunStyleFlags;
    }
  >();
  let imageSeq = 0;

  const resolveRelImage: RelImageResolver = async (relId, hintWidthPx, hintHeightPx) => {
    const target = relMap.get(relId);
    if (!target) return null;
    if (
      target.toLowerCase().startsWith('http://') ||
      target.toLowerCase().startsWith('https://')
    ) {
      return null;
    }

    const cacheKey = `${target}::${hintWidthPx || ''}x${hintHeightPx || ''}`;
    let cached = assetCache.get(cacheKey);
    if (!cached) {
      const decoded = await decodeWordMediaEntry(zip, target, hintWidthPx, hintHeightPx);
      if (!decoded) return null;
      cached = {
        dataUrl: decoded.dataUrl,
        width: decoded.width,
        height: decoded.height,
        inline: decoded.inline,
        inkStyle: {
          underline: Boolean(decoded.inkUnderline),
          bold: false,
          red: Boolean(decoded.inkRed),
          colored: Boolean(decoded.inkColored),
          colorKey: decoded.inkColorKey || '',
          highlight: false,
        },
      };
      assetCache.set(cacheKey, cached);
    }

    imageSeq += 1;
    return {
      image: {
        id: `docimg_${imageSeq}`,
        dataUrl: cached.dataUrl,
        width: cached.width,
        height: cached.height,
        inline: cached.inline,
      },
      inkStyle: cached.inkStyle,
    };
  };

  const resolveRelRawBytes: RelRawBytesResolver = async (relId) => {
    const target = relMap.get(relId);
    if (!target) return null;
    if (
      target.toLowerCase().startsWith('http://') ||
      target.toLowerCase().startsWith('https://')
    ) {
      return null;
    }
    const normalizedPath = target.replace(/^\/+/, '');
    const candidatePath = normalizedPath.startsWith('word/')
      ? normalizedPath
      : `word/${normalizedPath.replace(/^\.\.\//, '')}`;
    const entry = zip.file(candidatePath) || zip.file(normalizedPath);
    if (!entry) return null;
    const bytes = await entry.async('uint8array');
    if (!bytes || bytes.byteLength === 0) return null;
    const extMatch = /\.([a-z0-9]+)$/i.exec(candidatePath);
    return {
      bytes,
      ext: (extMatch?.[1] || 'bin').toLowerCase(),
    };
  };

  const xmlText = await docFile.async('string');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
  const parseErr = xmlDoc.getElementsByTagName('parsererror');
  if (parseErr.length > 0) {
    throw new Error('Không thể đọc nội dung XML của tệp Word (.docx).');
  }

  const body =
    xmlDoc.getElementsByTagName('w:body')[0] ||
    xmlDoc.getElementsByTagName('body')[0] ||
    xmlDoc.documentElement;

  // Unwrap <w:sdt>/<w:sdtContent>, <w:ins>, <w:smartTag> blocks
  const collectBlockElements = (rootEl: Element): Element[] => {
    const out: Element[] = [];
    for (let i = 0; i < rootEl.children.length; i += 1) {
      const ch = rootEl.children[i];
      if (ch.localName === 'p' || ch.localName === 'tbl') {
        out.push(ch);
      } else if (
        ch.localName === 'sdt' ||
        ch.localName === 'sdtContent' ||
        ch.localName === 'ins' ||
        ch.localName === 'smartTag'
      ) {
        out.push(...collectBlockElements(ch));
      }
    }
    return out;
  };

    const joinParsedLinesWithSpace = (parts: ParsedLine[]): ParsedLine => {
    let text = '';
    const runs: LocalRunStyle[] = [];
    const images: QuestionImage[] = [];
    const ommlMap: Record<string, string> = {};
    for (const part of parts) {
      if (!part.text && !part.images?.length) continue;
      if (text && part.text && !/\s$/.test(text)) text += ' ';
      const baseOffset = text.length;
      text += part.text;
      for (const r of part.runs) {
        runs.push({ ...r, start: r.start + baseOffset, end: r.end + baseOffset });
      }
      if (part.images?.length) images.push(...part.images);
      if (part.preservedOmmlMap) Object.assign(ommlMap, part.preservedOmmlMap);
    }
    return {
      text: text.trim(),
      runs,
      images: images.length > 0 ? images : undefined,
      preservedOmmlMap: Object.keys(ommlMap).length > 0 ? ommlMap : undefined,
    };
  };

  const lines: ParsedLine[] = [];
  const blockElements = collectBlockElements(body);
  let seenExamHeaderOrQuestion = false;
  let seenAnswerSectionOrEnd = false;

  for (const child of blockElements) {
    if (child.localName === 'p') {
      const line = await extractParagraphLine(
        child,
        resolveRelImage,
        styleMap,
        numberingCtx,
        resolveRelRawBytes
      );
      for (const sub of splitLinesPreservingRuns(line)) {
        if (sub.text || (sub.images && sub.images.length > 0)) {
          if (
            isExamStartHeader(sub.text) ||
            /^(?:\*{0,2}\s*)?(?:câu|bài(?:\s+(?:tập|toán))?|question)\s+\d+\s*[:.]/i.test(sub.text)
          ) {
            seenExamHeaderOrQuestion = true;
          }
          if (
            seenExamHeaderOrQuestion &&
            !isMatrixOrSpecHeading(sub.text) &&
            (isAnswerSectionHeader(sub.text) || isHetMarker(sub.text))
          ) {
            seenAnswerSectionOrEnd = true;
          }
          lines.push(sub);
        }
      }
    } else if (child.localName === 'tbl') {
      const rows = findDirectChildren(child, 'tr');
      const tableTextRows: string[][] = [];
      const expandedTableRows: string[][] = [];
      const prevExpandedTexts: string[] = [];
      const rowCellLines: ParsedLine[][] = [];

      for (const tr of rows) {
        const cells = findDirectChildren(tr, 'tc');
        const cellTexts: string[] = [];
        const expandedRow: string[] = [];
        const cellParsedList: ParsedLine[] = [];
        let gridCol = 0;

        for (const tc of cells) {
          const tcPr = findDirectChild(tc, 'tcPr');
          const tcHighlighted = isMeaningfulShdElement(findDirectChild(tcPr, 'shd'));
          const gridSpanRaw = parseInt(getAttr(findDirectChild(tcPr, 'gridSpan'), 'val') || '1', 10);
          const gridSpan = Number.isFinite(gridSpanRaw) && gridSpanRaw > 1 ? Math.min(gridSpanRaw, 24) : 1;
          const vMergeEl = findDirectChild(tcPr, 'vMerge');
          const vMergeVal = vMergeEl ? getAttr(vMergeEl, 'val').toLowerCase() : null;
          const isVMergeCont = Boolean(vMergeEl) && vMergeVal !== 'restart';

          const ps = findDirectChildren(tc, 'p');
          const cellSubLines: ParsedLine[] = [];

          for (const p of ps) {
            const pLine = await extractParagraphLine(
              p,
              resolveRelImage,
              styleMap,
              numberingCtx,
              resolveRelRawBytes
            );
            for (const sub of splitLinesPreservingRuns(pLine)) {
              if (sub.text || (sub.images && sub.images.length > 0)) {
                if (tcHighlighted) {
                  sub.runs =
                    sub.runs.length > 0
                      ? sub.runs.map((r) => ({ ...r, highlight: true }))
                      : [
                          {
                            start: 0,
                            end: sub.text.length,
                            underline: false,
                            bold: false,
                            red: false,
                            colored: false,
                            colorKey: '',
                            highlight: true,
                          },
                        ];
                }
                cellSubLines.push(sub);
              }
            }
          }

          const combinedCellText = cellSubLines.map((s) => s.text).join(' ').trim();
          cellTexts.push(combinedCellText);

          // Expand horizontal gridSpan and inherit vertically merged label (e.g. "Câu 1")
          const resolvedExpandedText =
            !combinedCellText && isVMergeCont && prevExpandedTexts[gridCol]
              ? prevExpandedTexts[gridCol]
              : combinedCellText;
          for (let sp = 0; sp < gridSpan; sp += 1) {
            expandedRow.push(resolvedExpandedText);
            prevExpandedTexts[gridCol + sp] = resolvedExpandedText;
          }
          gridCol += gridSpan;

          // If a cell starts with an option label ("A.") followed by image/formula paragraph(s) inside
          // the same cell (without nested questions), merge into one unified option line.
          const hasQuestionStart = /(?:câu|bài|question)\s+\d+\s*[:.]/i.test(combinedCellText);
          const startsWithOptionLabel =
            cellSubLines.length > 0 && /^[*#]?[A-D][.)](?:\s|$)/i.test(cellSubLines[0].text);
          if (!hasQuestionStart && startsWithOptionLabel && cellSubLines.length >= 2) {
            cellParsedList.push(joinParsedLinesWithSpace(cellSubLines));
          } else {
            cellParsedList.push(...cellSubLines);
          }
        }

        if (cellTexts.some(Boolean)) {
          tableTextRows.push(cellTexts);
          expandedTableRows.push(expandedRow);
        }
        if (cellParsedList.length > 0) {
          rowCellLines.push(cellParsedList);
        }
      }

      const isMatrix = isMatrixOrSpecTable(tableTextRows);
      if (isMatrix) {
        for (const rowCells of expandedTableRows) {
          lines.push({
            text: rowCells.join(' | '),
            runs: [],
            isMatrixRow: true,
          });
        }
        continue;
      }

      const flatText = tableTextRows.flat().join(' ');
      const nonEmptyCells = tableTextRows
        .flat()
        .map((c) => c.trim())
        .filter(Boolean);
      const sortedLens = nonEmptyCells.map((c) => c.length).sort((a, b) => a - b);
      const medianCellLen =
        sortedLens.length > 0 ? sortedLens[Math.floor(sortedLens.length / 2)] : 0;
      const hasTfStatementCells = tableTextRows.some((r) =>
        r.some(
          (c) =>
            /^\s*[*#]?[a-d][.)]\s*\S{2,}/i.test(c) &&
            !/^\s*[*#]?[a-d][.)]\s*(?:đúng|sai|đ|s)\s*$/i.test(c)
        )
      );
      const hasAnswerKeywordsOrTokens =
        /(?:câu|đáp\s*(?:án|số)|ý\s*\/\s*câu|mệnh\s*đề|\b[A-D]\b)/i.test(flatText) ||
        /(?:^|[\s,;|/.\-:(])(?:đúng|sai|đ|s)(?=$|[\s,;|/.\-:)])/i.test(flatText);
      const hasLongQuestionPrompt = /(?:câu|bài)\s+\d+\s*[:.]\s*\S{18,}/i.test(flatText);
      const hasMcqOptionsRow = /\bA[.)]\s*\S{2,}.*\bB[.)]\s*\S{2,}/i.test(flatText);
      const hasCompactAnswerMatrixRows =
        expandedTableRows.length >= 2 &&
        medianCellLen <= 28 &&
        !hasTfStatementCells &&
        !hasMcqOptionsRow &&
        !hasLongQuestionPrompt &&
        hasAnswerKeywordsOrTokens;
      const looksLikeAnswerTable =
        expandedTableRows.length >= 2 &&
        !hasTfStatementCells &&
        !hasMcqOptionsRow &&
        !hasLongQuestionPrompt &&
        (seenAnswerSectionOrEnd || (!flatText.includes('[[IMG:') && hasCompactAnswerMatrixRows));

      if (looksLikeAnswerTable) {
        for (const rowCells of expandedTableRows) {
          lines.push({
            text: rowCells.join(' | '),
            runs: [],
            isTableRow: true,
            tableCells: rowCells,
          });
        }
      } else {
        // Detect True/False header columns (e.g. | Mệnh đề | Đúng | Sai |)
        let tfDungCol = -1;
        let tfSaiCol = -1;
        for (let rIdx = 0; rIdx < Math.min(2, tableTextRows.length); rIdx += 1) {
          const rCells = tableTextRows[rIdx];
          const dIdx = rCells.findIndex((c) => /^(?:đúng|đ)$/i.test(c.trim()));
          const sIdx = rCells.findIndex((c) => /^(?:sai|s)$/i.test(c.trim()));
          if (dIdx >= 0 && sIdx >= 0 && dIdx !== sIdx) {
            tfDungCol = dIdx;
            tfSaiCol = sIdx;
            break;
          }
        }

        // Handle 2-row option tables where row r has ["A.", "B.", "C.", "D."] and row r+1 has the option images/formulas
        for (let rIdx = 0; rIdx < rowCellLines.length; rIdx += 1) {
          const currRow = rowCellLines[rIdx];
          const rawTextRow = tableTextRows[rIdx] || [];
          const nextRow = rowCellLines[rIdx + 1];

          // Skip pure True/False table header rows like ["Mệnh đề", "Đúng", "Sai"]
          if (
            tfDungCol >= 0 &&
            tfSaiCol >= 0 &&
            rawTextRow.some((c) => /^(?:đúng|đ)$/i.test(c.trim())) &&
            rawTextRow.some((c) => /^(?:sai|s)$/i.test(c.trim())) &&
            !rawTextRow.some((c) => /(?:câu|bài)\s+\d+|^[a-d][).]/i.test(c.trim()))
          ) {
            continue;
          }

          const isLabelOnlyRow =
            currRow.length >= 2 &&
            currRow.length <= 4 &&
            currRow.every((c) => /^[*#]?[A-D][.)]$/i.test(c.text.trim()));
          if (isLabelOnlyRow && nextRow && nextRow.length === currRow.length) {
            for (let c = 0; c < currRow.length; c += 1) {
              lines.push(joinParsedLinesWithSpace([currRow[c], nextRow[c]]));
            }
            rIdx += 1;
            continue;
          }

          // Strip empty/checkbox Đúng/Sai cells and convert checked Đúng/Sai columns into (Đúng)/(Sai) tags
          const isCheckMark = (s: string) => /^[xX✓✔☑]$|^(?:đúng|sai|đ|s)$/i.test(s.trim());
          const isUncheckedMarker = (s: string) =>
            /^(?:☐|□|o|đúng|sai|đ|s)$/i.test(s.trim());
          let rowTfTag = '';
          if (tfDungCol >= 0 && tfSaiCol >= 0) {
            const dVal = (rawTextRow[tfDungCol] || '').trim();
            const sVal = (rawTextRow[tfSaiCol] || '').trim();
            if (isCheckMark(dVal) && (!sVal || sVal === '☐' || sVal === '□')) {
              rowTfTag = ' (Đúng)';
            } else if (isCheckMark(sVal) && (!dVal || dVal === '☐' || dVal === '□')) {
              rowTfTag = ' (Sai)';
            }
          }

          const filteredRow = currRow.filter((cellLine) => {
            const ct = cellLine.text.trim();
            if (tfDungCol >= 0 && (isCheckMark(ct) || isUncheckedMarker(ct))) {
              return false;
            }
            if (/^(?:☐|□)\s*(?:đúng|sai)?$/i.test(ct)) return false;
            return true;
          });

          // Handle adjacent label + value cells in the same row: ["A.", "[[IMG:5]]"] or ["a)", "[[IMG:5]]"]
          const emittedForRow: ParsedLine[] = [];
          for (let c = 0; c < filteredRow.length; c += 1) {
            const cellLine = filteredRow[c];
            const nextCell = filteredRow[c + 1];
            if (
              /^[*#]?[A-Da-d][.)]$/i.test(cellLine.text.trim()) &&
              nextCell &&
              !/^[*#]?[A-Da-d][.)]/i.test(nextCell.text.trim()) &&
              !/(?:câu|bài)\s+\d+/i.test(nextCell.text)
            ) {
              emittedForRow.push(joinParsedLinesWithSpace([cellLine, nextCell]));
              c += 1;
            } else {
              emittedForRow.push(cellLine);
            }
          }

          if (rowTfTag && emittedForRow.length > 0) {
            const last = emittedForRow[emittedForRow.length - 1];
            last.text = `${last.text}${rowTfTag}`;
          }
          lines.push(...emittedForRow);
        }
      }
    }
  }

  return lines;
}

function multiplyMatrix(a: number[], b: number[]): number[] {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

function pdfImageObjToDataUrl(imgObj: unknown): QuestionImage | null {
  if (!imgObj || typeof imgObj !== 'object') return null;
  const obj = imgObj as {
    width?: number;
    height?: number;
    data?: Uint8ClampedArray | Uint8Array;
    kind?: number;
    bitmap?: ImageBitmap;
  };
  const width = Number(obj.width || obj.bitmap?.width || 0);
  const height = Number(obj.height || obj.bitmap?.height || 0);
  if (width < 16 || height < 12) return null; // skip tiny 1px spacer/line artifacts

  const maxDim = 820;
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW;
  outCanvas.height = targetH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;
  outCtx.fillStyle = '#ffffff';
  outCtx.fillRect(0, 0, targetW, targetH);

  if (obj.bitmap) {
    outCtx.drawImage(obj.bitmap, 0, 0, targetW, targetH);
  } else if (obj.data && obj.data.length > 0) {
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = width;
    srcCanvas.height = height;
    const srcCtx = srcCanvas.getContext('2d');
    if (!srcCtx) return null;

    const rgba = new Uint8ClampedArray(width * height * 4);
    const totalPixels = width * height;
    if (obj.data.length === totalPixels * 4) {
      rgba.set(obj.data);
    } else if (obj.data.length === totalPixels * 3) {
      for (let i = 0, j = 0; i < totalPixels; i += 1, j += 3) {
        rgba[i * 4] = obj.data[j];
        rgba[i * 4 + 1] = obj.data[j + 1];
        rgba[i * 4 + 2] = obj.data[j + 2];
        rgba[i * 4 + 3] = 255;
      }
    } else if (obj.data.length === totalPixels) {
      for (let i = 0; i < totalPixels; i += 1) {
        const g = obj.data[i];
        rgba[i * 4] = g;
        rgba[i * 4 + 1] = g;
        rgba[i * 4 + 2] = g;
        rgba[i * 4 + 3] = 255;
      }
    } else {
      return null;
    }

    srcCtx.putImageData(new ImageData(rgba, width, height), 0, 0);
    outCtx.drawImage(srcCanvas, 0, 0, targetW, targetH);
  } else {
    return null;
  }

  const dataUrl =
    targetW * targetH < 180000
      ? outCanvas.toDataURL('image/png')
      : outCanvas.toDataURL('image/jpeg', 0.85);

  return {
    id: `pdfimg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    dataUrl,
    width: targetW,
    height: targetH,
    inline: targetH <= 56 && targetW <= 380,
  };
}

export async function parsePdfToLinesLocally(
  arrayBuffer: ArrayBuffer,
  fromPage?: number,
  toPage?: number
): Promise<ParsedLine[]> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    useSystemFonts: true,
  });
  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;
  const start = Math.max(1, fromPage ?? 1);
  const end = Math.min(totalPages, toPage ?? totalPages);
  const lines: ParsedLine[] = [];
  let totalNonSpaceChars = 0;
  let pdfImgSeq = 0;

  try {
    for (let pageNum = start; pageNum <= end; pageNum += 1) {
      const page = await pdfDoc.getPage(pageNum);
      const content = await page.getTextContent();

      type PositionedItem = { str: string; x: number; y: number; fontHeight: number };
      const textItems: PositionedItem[] = [];

      for (const rawItem of content.items) {
        if (!('str' in rawItem) || typeof rawItem.str !== 'string') continue;
        const text = mapSymbolFontText(rawItem.str);
        if (!text) continue;
        const transform = Array.isArray(rawItem.transform) ? rawItem.transform : [1, 0, 0, 1, 0, 0];
        const fontHeight = Math.max(
          6,
          Math.hypot(Number(transform[2] || 0), Number(transform[3] || 0)) || Number(rawItem.height || 11)
        );
        textItems.push({
          str: text,
          x: Number(transform[4] || 0),
          y: Number(transform[5] || 0),
          fontHeight,
        });
      }

      // Check for embedded images on this PDF page via operator list
      type PdfPositionedImage = { y: number; x: number; image: QuestionImage };
      const pageImages: PdfPositionedImage[] = [];
      try {
        const opList = await page.getOperatorList();
        const OPS = pdfjsLib.OPS;
        const hasPaintImage = opList.fnArray.some(
          (fn) => fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject
        );
        if (hasPaintImage) {
          // Render at lightweight scale so page.objs resolves all image buffers cleanly
          const vp = page.getViewport({ scale: 0.5 });
          const renderCanvas = document.createElement('canvas');
          renderCanvas.width = Math.max(1, Math.round(vp.width));
          renderCanvas.height = Math.max(1, Math.round(vp.height));
          const rCtx = renderCanvas.getContext('2d');
          if (rCtx) {
            await page.render({ canvasContext: rCtx, viewport: vp, canvas: renderCanvas }).promise;
          }

          let ctm = [1, 0, 0, 1, 0, 0];
          const stack: number[][] = [];
          for (let i = 0; i < opList.fnArray.length; i += 1) {
            const fn = opList.fnArray[i];
            const args = opList.argsArray[i];
            if (fn === OPS.save) {
              stack.push([...ctm]);
            } else if (fn === OPS.restore) {
              ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
            } else if (fn === OPS.transform && Array.isArray(args) && args.length >= 6) {
              ctm = multiplyMatrix(ctm, args.map(Number));
            } else if (fn === OPS.paintImageXObject && Array.isArray(args) && typeof args[0] === 'string') {
              const objName = args[0];
              try {
                const rawImg = page.objs.has(objName)
                  ? page.objs.get(objName)
                  : page.commonObjs.has(objName)
                    ? page.commonObjs.get(objName)
                    : null;
                const converted = pdfImageObjToDataUrl(rawImg);
                if (converted) {
                  pdfImgSeq += 1;
                  converted.id = `pdfimg_${pdfImgSeq}`;
                  // Bottom-top Y in PDF space: top of image is roughly ctm[5] + Math.abs(ctm[3])
                  const imgTopY = ctm[5] + Math.max(0, ctm[3]);
                  pageImages.push({ x: ctm[4], y: imgTopY, image: converted });
                }
              } catch {
                // skip inaccessible image object
              }
            }
          }
        }
      } catch {
        // Proceed cleanly with text even if PDF image extraction hits an unsupported XObject
      }

      // Group text items by visual baseline row (allowing slight vertical shift for superscripts/subscripts)
      textItems.sort((a, b) => {
        if (Math.abs(a.y - b.y) > 4.5) return b.y - a.y;
        return a.x - b.x;
      });

      const groupedRows: Array<{ y: number; items: PositionedItem[] }> = [];
      for (const item of textItems) {
        const lastRow = groupedRows[groupedRows.length - 1];
        if (!lastRow || Math.abs(lastRow.y - item.y) > 4.5) {
          groupedRows.push({ y: item.y, items: [item] });
        } else {
          lastRow.items.push(item);
        }
      }

      const rowEntries: Array<{ y: number; line: ParsedLine }> = [];
      for (const row of groupedRows) {
        row.items.sort((a, b) => a.x - b.x);
        const medianHeight =
          row.items.reduce((acc, it) => acc + it.fontHeight, 0) / Math.max(1, row.items.length);

        let rowText = '';
        let prevX = -Infinity;
        for (const item of row.items) {
          const isSuper =
            item.fontHeight < medianHeight * 0.78 &&
            item.y - row.y > 2.0 &&
            /^[0-9a-zA-Z+\-()nkm]+$/.test(item.str.trim());

          if (isSuper && rowText.length > 0) {
            rowText += `$^{${item.str.trim()}}$`;
          } else {
            if (prevX > -Infinity && item.x - prevX > 18 && !rowText.endsWith(' ')) {
              rowText += '   ';
            } else if (rowText && !rowText.endsWith(' ') && !item.str.startsWith(' ')) {
              rowText += ' ';
            }
            rowText += item.str;
          }
          prevX = item.x + item.str.length * Math.max(3.5, item.fontHeight * 0.45);
        }

        const cleaned = rowText.trim();
        if (cleaned) {
          totalNonSpaceChars += cleaned.replace(/\s+/g, '').length;
          rowEntries.push({ y: row.y, line: { text: cleaned, runs: [] } });
        }
      }

      // Merge PDF page images into vertical position order
      for (const pImg of pageImages) {
        rowEntries.push({
          y: pImg.y,
          line: {
            text: `[[IMG:${pImg.image.id}]]`,
            runs: [],
            images: [pImg.image],
          },
        });
      }

      rowEntries.sort((a, b) => b.y - a.y);
      for (const entry of rowEntries) {
        lines.push(entry.line);
      }
    }
  } finally {
    await pdfDoc.cleanup();
  }

  if (totalNonSpaceChars < 60 && lines.every((l) => !l.images?.length)) {
    throw new Error(
      'Tệp PDF này là bản scan/ảnh không có lớp chữ. Để không chờ AI, vui lòng dùng tệp Word (.docx), hoặc chuyển sang tab "Bóc tách AI (Ảnh/Scan)".'
    );
  }

  return lines;
}

export function parsePlainTextToLines(rawText: string): ParsedLine[] {
  return normalizeDocText(String(rawText || ''))
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => ({ text: line.trim(), runs: [] }))
    .filter((l) => l.text.length > 0);
}

function isMatrixOrSpecHeading(lineText: string): boolean {
  const clean = lineText.replace(/[*#_=\-[\]]/g, '').trim();
  if (!clean || clean.length > 160) return false;
  return /^(?:(?:phần|mục|[IVX]+|[A-D]|\d+)\s*[.):\-]?\s*)?(?:khung\s+)?(?:ma\s+trận(?:\s+.*)?|bản\s+đặc\s+tả(?:\s+.*)?|bảng\s+đặc\s+tả(?:\s+.*)?|đặc\s+tả\s+đề(?:\s+.*)?)$/i.test(
    clean
  );
}

function isMatrixOrSpecTable(tableTextRows: string[][]): boolean {
  if (tableTextRows.length === 0) return false;
  const headerBlob = tableTextRows
    .slice(0, Math.min(4, tableTextRows.length))
    .flat()
    .join(' ')
    .replace(/\s+/g, ' ')
    .toLowerCase();

  let matrixCueHits = 0;
  if (/nhận\s*biết/.test(headerBlob)) matrixCueHits += 1;
  if (/thông\s*hiểu/.test(headerBlob)) matrixCueHits += 1;
  if (/vận\s*dụng/.test(headerBlob)) matrixCueHits += 1;
  if (/mức\s*độ\s*(?:đánh\s*giá|nhận\s*thức)|năng\s*lực\s*toán/.test(headerBlob)) matrixCueHits += 2;
  if (/yêu\s*cầu\s*cần\s*đạt|đơn\s*vị\s*kiến\s*thức|chủ\s*đề\s*\/\s*chương/.test(headerBlob)) {
    matrixCueHits += 2;
  }
  if (/tỉ\s*lệ\s*%?\s*điểm|tổng\s*(?:số\s*)?câu|nội\s*dung\s*\/\s*đơn\s*vị/.test(headerBlob)) {
    matrixCueHits += 1;
  }
  if (/\bnb\b/.test(headerBlob) && /\bth\b/.test(headerBlob) && /\bvd\b/.test(headerBlob)) {
    matrixCueHits += 2;
  }
  return matrixCueHits >= 2;
}

function isExamStartHeader(lineText: string): boolean {
  const clean = lineText.replace(/[*#_=\-[\]]/g, '').trim();
  if (!clean || clean.length > 140) return false;
  if (/ma\s+trận|đặc\s+tả/i.test(clean)) return false;
  return /^(?:(?:phần|mục|[IVX]+|[A-D]|\d+)\s*[.):\-]?\s*)?(?:đề\s+(?:kiểm\s+tra|thi(?:\s+chính\s+thức|\s+thử)?)|nội\s+dung\s+đề\s+(?:kiểm\s+tra|thi))\b/i.test(
    clean
  );
}

function isHetMarker(lineText: string): boolean {
  const clean = lineText.trim();
  if (!clean || clean.length > 48) return false;
  return (
    /^[-_*=~•.\s]{2,}hết(?:\s+đề(?:\s+thi)?)?[-_*=~•.\s!]*$/i.test(clean) ||
    /^[-_*=~•\s]*---\s*hết\s*---[-_*=~•\s]*$/i.test(clean) ||
    /^hết\.?!?$/i.test(clean)
  );
}

function detectSectionHint(lineText: string): QuestionType | null {
  const norm = lineText.replace(/\*/g, '').trim().toLowerCase();
  if (!norm || norm.length > 180 || norm.includes('[[img:')) return null;
  if (isAnswerSectionHeader(lineText) || isMatrixOrSpecHeading(lineText)) return null;
  if (/^(?:câu|bài(?:\s+(?:tập|toán))?|question)\s+\d+/i.test(norm)) return null;

  // Always check explicit Vietnamese section type keywords BEFORE Roman/Arabic part numbers
  // so "PHẦN II. TỰ LUẬN" or "PHẦN III. TỰ LUẬN" is never misclassified by part number alone.
  if (
    /\btự\s+luận\b/.test(norm) &&
    (/^(?:phần|part|chương|[ivx]+\s*[.)]|[a-d]\s*[.)]|tự\s+luận)/.test(norm) ||
      /\(\s*\d+(?:[.,]\d+)?\s*(?:đ|điểm)\s*\)/.test(norm) ||
      norm.length <= 55)
  ) {
    return 'essay';
  }
  if (/đúng\s*(?:[-–/,&]|hoặc)?\s*sai/.test(norm) || /chọn\s+đúng\s+hoặc\s+sai/.test(norm)) {
    return 'true_false';
  }
  if (/trả\s+lời\s+ngắn|điền\s+(?:khuyết|đáp\s+(?:án|số))/.test(norm)) {
    return 'short_answer';
  }
  if (
    /trắc\s+nghiệm(?:\s+nhiều\s+(?:phương\s+án\s+)?lựa\s+chọn|\s+khách\s+quan|\s+4\s+lựa\s+chọn)?/.test(
      norm
    ) ||
    /nhiều\s+(?:phương\s+án\s+)?lựa\s+chọn/.test(norm)
  ) {
    return 'mcq';
  }

  // Fallback to bare "Phần I / II / III / IV" only when no explicit type keyword was given
  if (/^(?:phần|part)\s*(?:i|1)\b/.test(norm)) return 'mcq';
  if (/^(?:phần|part)\s*(?:ii|2)\b/.test(norm)) return 'true_false';
  if (/^(?:phần|part)\s*(?:iii|3)\b/.test(norm)) return 'short_answer';
  if (/^(?:phần|part)\s*(?:iv|4)\b/.test(norm)) return 'essay';

  return null;
}

function isAnswerSectionHeader(lineText: string): boolean {
  const clean = lineText.replace(/[*#_=\-[\]]/g, '').trim();
  if (!clean || clean.length > 160) return false;
  if (/ma\s+trận|đặc\s+tả/i.test(clean)) return false;
  if (/đáp\s+án\s*[:.]\s*[A-D]\b/i.test(clean)) return false;
  return /^(?:(?:phần|mục|chương)?\s*(?:[IVX]+|[A-D]|\d+)\s*[.):\-]?\s*)?(?:(?:bảng\s+)?đáp\s+án(?:\s*[-–—:,/&+]\s*.*|\s+(?:đề|chi\s+tiết|tham\s+khảo|trắc\s+nghiệm|đúng|sai|tự\s+luận|trả\s+lời\s+ngắn|mã\s+đề|và|&|với|của|phần|biểu\s+điểm|thang\s+điểm|hướng\s+dẫn|chấm).*|$)|(?:thang\s+điểm|biểu\s+điểm|hướng\s+dẫn\s+chấm)(?:\s*[-–—:,/&+]\s*.*|\s+.*|$))$/i.test(
    clean
  );
}

function parseHeaderQNum(rawCell: string): number | null {
  const clean = rawCell.replace(/\*/g, '').trim();
  const m = clean.match(/^(?:câu|bài)?\s*(\d{1,3})\s*(?:[.:)]|\([^)]{1,18}\))?$/i);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return n >= 1 && n <= 300 ? n : null;
}

function parseMcqLetterCell(rawCell: string, allowLowercase = false): number | null {
  const clean = rawCell
    .replace(/\*/g, '')
    .replace(/\([^)]{1,18}\)/g, '')
    .trim();
  const m = allowLowercase
    ? clean.match(/^(?:đáp\s+án\s*[:.]?\s*)?\(?([A-Da-d])\)?[.):]?$/i)
    : clean.match(/^(?:ĐÁP\s+ÁN\s*[:.]?\s*)?\(?([A-D])\)?[.):]?$/);
  if (!m) return null;
  return m[1].toUpperCase().charCodeAt(0) - 65;
}

function parseTfFlagToken(raw: string): boolean | null {
  const norm = raw.replace(/\*/g, '').trim().toLowerCase();
  if (/^(?:đ|đúng|true|t)$/.test(norm)) return true;
  if (/^(?:s|sai|false|f)$/.test(norm)) return false;
  return null;
}

function extractFourTfFlagsFromText(raw: string): boolean[] | null {
  const cleanRaw = raw.replace(/\*/g, '').trim();
  // Priority 1: labeled a..d tokens like "a) Đúng b) Sai c) Đ d) S" or "a-Đ, b-S, c-Đ, d-S" or "1a) Đ"
  const labeledMatches = [
    ...cleanRaw.matchAll(
      /(?:^|[\s,;|/])(?:\d{1,3})?([a-d])\s*[).:\-\s]\s*(đúng|sai|đ|s)(?=$|[\s,;|/.)])/gi
    ),
  ];
  if (labeledMatches.length >= 4) {
    const byStmt = new Map<string, boolean>();
    for (const m of labeledMatches) {
      const f = parseTfFlagToken(m[2]);
      if (f !== null) byStmt.set(m[1].toLowerCase(), f);
    }
    if (byStmt.has('a') && byStmt.has('b') && byStmt.has('c') && byStmt.has('d')) {
      return [byStmt.get('a')!, byStmt.get('b')!, byStmt.get('c')!, byStmt.get('d')!];
    }
  }

  // Priority 2: ordered 4 tokens of Đúng/Sai/Đ/S separated cleanly (note: no JS \b around Vietnamese Đ!)
  const orderedMatches = [
    ...cleanRaw.matchAll(/(?:^|[\s,;|/.\-:(])(đúng|sai|đ|s)(?=$|[\s,;|/.\-:)])/gi),
  ];
  if (orderedMatches.length === 4) {
    const flags = orderedMatches
      .map((m) => parseTfFlagToken(m[1]))
      .filter((v): v is boolean => v !== null);
    if (flags.length === 4) return flags;
  }

  // Priority 3: glued 4-letter sequence like "ĐSSĐ"
  const compact = cleanRaw.replace(/[\s\-–|,;.]+/g, '').toUpperCase();
  if (/^[ĐS]{4}$/.test(compact)) {
    return compact.split('').map((ch) => ch === 'Đ');
  }
  return null;
}

function parseAnswerKeyLines(lines: ParsedLine[]): AnswerKeyBundle {
  const mcqByNumber = new Map<number, number>();
  const tfByNumber = new Map<number, boolean[]>();
  const shortByNumber = new Map<number, string>();
  const essayByNumber = new Map<number, string>();
  const mcqOrdered: Array<{ qNum: number; value: number }> = [];
  const tfOrdered: Array<{ qNum: number; value: boolean[] }> = [];
  const shortOrdered: Array<{ qNum: number; value: string }> = [];

  const recordMcq = (qNum: number, idx: number) => {
    if (!mcqByNumber.has(qNum)) mcqOrdered.push({ qNum, value: idx });
    mcqByNumber.set(qNum, idx);
  };
  const recordTf = (qNum: number, flags: boolean[]) => {
    if (!tfByNumber.has(qNum)) tfOrdered.push({ qNum, value: flags });
    tfByNumber.set(qNum, flags);
  };
  const recordShort = (qNum: number, val: string) => {
    if (!shortByNumber.has(qNum)) shortOrdered.push({ qNum, value: val });
    shortByNumber.set(qNum, val);
  };

  let subSection: QuestionType | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (isMatrixOrSpecHeading(line.text) || line.isMatrixRow) {
      continue;
    }

    if (isAnswerSectionHeader(line.text)) {
      const low = line.text.toLowerCase();
      if (/đúng\s*(?:[-–/,&]|hoặc)?\s*sai/.test(low)) subSection = 'true_false';
      else if (/trả\s+lời\s+ngắn|điền\s+(?:khuyết|đáp)/.test(low)) subSection = 'short_answer';
      else if (/tự\s+luận/.test(low)) subSection = 'essay';
      else if (/trắc\s+nghiệm/.test(low)) subSection = 'mcq';
      else subSection = null;
      continue;
    }

    const sec = detectSectionHint(line.text);
    if (sec) {
      subSection = sec;
      continue;
    }

    if (line.isTableRow && line.tableCells && line.tableCells.length >= 2) {
      const cells = line.tableCells.map((c) => c.trim());

      // Check if this table row itself acts as a part header (e.g. merged row "PHẦN II. ĐÚNG / SAI")
      const nonEmptyRowCells = cells.filter(Boolean);
      if (nonEmptyRowCells.length > 0 && nonEmptyRowCells.every((c) => c === nonEmptyRowCells[0])) {
        const rowHint = detectSectionHint(nonEmptyRowCells[0]);
        if (rowHint) {
          subSection = rowHint;
          continue;
        }
        if (isAnswerSectionHeader(nonEmptyRowCells[0])) {
          const low = nonEmptyRowCells[0].toLowerCase();
          if (/đúng\s*(?:[-–/,&]|hoặc)?\s*sai/.test(low)) subSection = 'true_false';
          else if (/trả\s+lời\s+ngắn|điền/.test(low)) subSection = 'short_answer';
          else if (/tự\s+luận/.test(low)) subSection = 'essay';
          continue;
        }
      }

      // Pattern A2: GDPT 2018 Grouped Horizontal True/False table (after gridSpan expansion):
      // Row i:   | Câu | 1 | 1 | 1 | 1 | 2 | 2 | 2 | 2 |
      // Row i+1 (optional): | Ý | a | b | c | d | a | b | c | d |
      // Row ans: | Đáp án | Đ | S | Đ | S | S | Đ | Đ | S |
      const groupedRuns: Array<{ qNum: number; cols: number[] }> = [];
      for (let cIdx = 0; cIdx < cells.length; cIdx += 1) {
        const qNum = parseHeaderQNum(cells[cIdx]);
        if (qNum === null) continue;
        // Skip first column if col 0 is just a question label while col 1+ also has same or different numbers?
        // Grouped TF requires consecutive duplicates of the SAME qNum across >=2 columns (usually 4)
        const cols = [cIdx];
        while (cIdx + 1 < cells.length && parseHeaderQNum(cells[cIdx + 1]) === qNum) {
          cIdx += 1;
          cols.push(cIdx);
        }
        if (cols.length >= 3) {
          groupedRuns.push({ qNum, cols });
        }
      }
      if (groupedRuns.length >= 1) {
        const row1 = lines[i + 1];
        const row2 = lines[i + 2];
        const row1IsSubLetter =
          row1?.isTableRow &&
          row1.tableCells &&
          row1.tableCells.filter((c) => /^[a-d][.):]?$/i.test(c.trim())).length >= 4;
        const ansRow = row1IsSubLetter ? row2 : row1;
        const subRow = row1IsSubLetter ? row1 : undefined;
        if (ansRow?.isTableRow && ansRow.tableCells) {
          let matchedTf = false;
          for (const grp of groupedRuns) {
            const flags: Array<boolean | null> = [null, null, null, null];
            grp.cols.forEach((colIdx, pos) => {
              const flag = parseTfFlagToken(ansRow.tableCells?.[colIdx] || '');
              if (flag === null) return;
              const subLet = subRow?.tableCells?.[colIdx]?.trim().match(/^([a-d])[.):]?$/i)?.[1]?.toLowerCase();
              const slot = subLet ? subLet.charCodeAt(0) - 97 : pos;
              if (slot >= 0 && slot < 4) flags[slot] = flag;
            });
            const resolvedCount = flags.filter((f) => f !== null).length;
            if (resolvedCount >= 2) {
              recordTf(
                grp.qNum,
                flags.map((f) => f ?? false)
              );
              matchedTf = true;
            }
          }
          if (matchedTf) {
            i += row1IsSubLetter ? 2 : 1;
            continue;
          }
        }
      }

      const headerNumCols: Array<{ idx: number; qNum: number }> = [];
      for (let cIdx = 0; cIdx < cells.length; cIdx += 1) {
        const qNum = parseHeaderQNum(cells[cIdx]);
        if (qNum !== null) {
          // Avoid treating col 0 of a data row like | 1 | A | as a horizontal header unless col 1+ also has numbers
          headerNumCols.push({ idx: cIdx, qNum });
        }
      }

      // Pattern A1: Vertical True/False answer matrix:
      // Row i:   | Câu / Ý | Câu 1 | Câu 2 | ...
      // Row i+1: | a)      | Đ     | S     | (a..d may sit in col 0 OR col 1)
      if (headerNumCols.length >= 1 && lines[i + 1]?.isTableRow && lines[i + 1].tableCells) {
        const nextCells = lines[i + 1].tableCells!;
        const letterColIdx = /^[a-d][.):]?$/i.test((nextCells[0] || '').trim())
          ? 0
          : /^[a-d][.):]?$/i.test((nextCells[1] || '').trim())
            ? 1
            : -1;
        if (letterColIdx >= 0) {
          const validHeaderCols = headerNumCols.filter((h) => h.idx > letterColIdx);
          if (validHeaderCols.length >= 1) {
            const tfColMap = new Map<number, Map<number, boolean>>();
            let consumedRows = 0;
            for (let rOff = 1; rOff <= 4; rOff += 1) {
              const rowLine = lines[i + rOff];
              if (!rowLine?.isTableRow || !rowLine.tableCells) break;
              const stmtM = (rowLine.tableCells[letterColIdx] || '').trim().match(/^([a-d])[.):]?$/i);
              if (!stmtM) break;
              const stmtIdx = stmtM[1].toLowerCase().charCodeAt(0) - 97;
              consumedRows += 1;
              for (const { idx, qNum } of validHeaderCols) {
                const flag = parseTfFlagToken(rowLine.tableCells[idx] || '');
                if (flag !== null) {
                  let qMap = tfColMap.get(qNum);
                  if (!qMap) {
                    qMap = new Map<number, boolean>();
                    tfColMap.set(qNum, qMap);
                  }
                  qMap.set(stmtIdx, flag);
                }
              }
            }
            if (consumedRows >= 2 && tfColMap.size > 0) {
              for (const [qNum, qMap] of tfColMap.entries()) {
                if (qMap.size >= 2) {
                  recordTf(qNum, [0, 1, 2, 3].map((k) => qMap.get(k) ?? false));
                }
              }
              i += consumedRows;
              continue;
            }
          }
        }
      }

      // Pattern B: Horizontal 2-row table: Row i has question numbers, Row i+1 (or more) has answers
      const nextLine = lines[i + 1];
      if (headerNumCols.length >= 2 && nextLine?.isTableRow && nextLine.tableCells) {
        const nextCells = nextLine.tableCells.map((c) => c.trim());
        // If header row has numbers starting at col 0 while answer row has a label in col 0 ("Đáp án"), compute offset
        const colOffset =
          headerNumCols[0].idx === 0 &&
          /^(?:đáp\s*(?:án|số)|đ\/a|kết\s*quả|mã(?:\s*đề)?(?:\s*\d+)?)$/i.test(nextCells[0] || '') &&
          nextCells.length >= cells.length + 1
            ? 1
            : 0;
        const allowLower = /^(?:đáp\s*(?:án|số)|đ\/a|mã\s*đề)/i.test(nextCells[0] || '') || subSection === 'mcq';

        let matchedRow = false;
        for (const { idx, qNum } of headerNumCols) {
          const targetIdx = idx + colOffset;
          if (targetIdx >= nextCells.length) continue;
          const ansCellRaw = nextCells[targetIdx] || '';
          const letterIdx = parseMcqLetterCell(ansCellRaw, allowLower);
          if (letterIdx !== null && subSection !== 'short_answer') {
            recordMcq(qNum, letterIdx);
            matchedRow = true;
          } else {
            const tfFlags = extractFourTfFlagsFromText(ansCellRaw);
            if (tfFlags) {
              recordTf(qNum, tfFlags);
              matchedRow = true;
            } else if (
              ansCellRaw &&
              !/^(?:đáp\s*(?:án|số)|câu|ý|mệnh\s*đề|mã\s*đề.*)$/i.test(ansCellRaw) &&
              (subSection === 'short_answer' ||
                (subSection !== 'essay' && /^-?\d+(?:[.,/]\d+)?$/.test(ansCellRaw.replace(/\s+/g, ''))))
            ) {
              recordShort(qNum, ansCellRaw);
              matchedRow = true;
            }
          }
        }
        if (matchedRow) {
          i += 1;
          continue;
        }
      }

      // Pattern C1: 4-row vertical-merged single-question TF block:
      // | Câu 1 | a) | Đúng | (with vMerge carrying "Câu 1" across rows i..i+3)
      const col0Q = parseHeaderQNum(cells[0]);
      if (col0Q !== null && cells.length >= 3 && /^[a-d][.):]?$/i.test(cells[1])) {
        const tfBlockMap = new Map<number, boolean>();
        let rOff = 0;
        while (rOff < 4 && lines[i + rOff]?.isTableRow && lines[i + rOff].tableCells) {
          const rCells = lines[i + rOff].tableCells!.map((c) => c.trim());
          const rQ = parseHeaderQNum(rCells[0]);
          if (rOff > 0 && rQ !== null && rQ !== col0Q) break;
          const sM = (rCells[1] || '').match(/^([a-d])[.):]?$/i);
          if (!sM) break;
          const sIdx = sM[1].toLowerCase().charCodeAt(0) - 97;
          let flag = parseTfFlagToken(rCells[2] || '');
          if (flag === null && rCells.length >= 4) {
            // Handle | Câu 1 | a) | Đúng (x) | Sai () |
            const c2 = (rCells[2] || '').trim();
            const c3 = (rCells[3] || '').trim();
            if (/^[xX✓✔☑]$/.test(c2) && !c3) flag = true;
            else if (/^[xX✓✔☑]$/.test(c3) && !c2) flag = false;
          }
          if (flag !== null) tfBlockMap.set(sIdx, flag);
          rOff += 1;
        }
        if (tfBlockMap.size >= 2) {
          recordTf(col0Q, [0, 1, 2, 3].map((k) => tfBlockMap.get(k) ?? false));
          i += Math.max(0, rOff - 1);
          continue;
        }
      }

      // Pattern C2: True/False row: ["Câu 2", "Đúng", "Sai", "Sai", "Đúng"] or ["Câu 2", "a) Đ b) S c) Đ d) S"]
      if (col0Q !== null) {
        const restCells = cells.slice(1).join(' ');
        const tfCellFlags = extractFourTfFlagsFromText(restCells);
        if (tfCellFlags) {
          recordTf(col0Q, tfCellFlags);
          continue;
        }
      }

      // Pattern D: Pair cells in the same row (supports 2-col, 3-col like | STT | Câu 1 | A |, or 4/6/8-col | Câu 1 | A | Câu 2 | B |)
      let rowHadPair = false;
      for (let cIdx = 0; cIdx + 1 < cells.length; cIdx += 1) {
        const qNum = parseHeaderQNum(cells[cIdx]);
        if (qNum === null) continue;
        const aCell = cells[cIdx + 1].trim();
        const letterIdx = parseMcqLetterCell(aCell, false);
        const tfPairFlags = extractFourTfFlagsFromText(aCell);
        if (letterIdx !== null && subSection !== 'short_answer') {
          recordMcq(qNum, letterIdx);
          rowHadPair = true;
          cIdx += 1;
        } else if (tfPairFlags) {
          recordTf(qNum, tfPairFlags);
          rowHadPair = true;
          cIdx += 1;
        } else if (
          aCell &&
          parseHeaderQNum(aCell) === null &&
          (subSection === 'short_answer' ||
            (subSection !== 'essay' && /^-?\d+(?:[.,/]\d+)?$/.test(aCell.replace(/\s+/g, ''))))
        ) {
          recordShort(qNum, aCell);
          rowHadPair = true;
          cIdx += 1;
        } else if (subSection === 'essay' && aCell && cIdx === 0) {
          const ptsCell = cells[cells.length - 1] || '';
          const essayText =
            cells.length >= 3 && /\d+(?:[.,]\d+)?/.test(ptsCell)
              ? `${cells.slice(1, -1).filter(Boolean).join(' ')} (${ptsCell}đ)`.trim()
              : cells.slice(1).filter(Boolean).join(' ').trim();
          if (essayText) {
            const prev = essayByNumber.get(qNum);
            essayByNumber.set(qNum, prev ? `${prev}\n${essayText}` : essayText);
            rowHadPair = true;
          }
          break;
        }
      }
      if (rowHadPair) continue;
    }

    const tfFullMatch = line.text.match(
      /^(?:câu\s*)?(\d{1,3})\s*[.:)\-]?\s*(?:a\s*[).:-]?\s*(đúng|sai|đ|s)[\s,;|/-]+b\s*[).:-]?\s*(đúng|sai|đ|s)[\s,;|/-]+c\s*[).:-]?\s*(đúng|sai|đ|s)[\s,;|/-]+d\s*[).:-]?\s*(đúng|sai|đ|s))/i
    );
    if (tfFullMatch) {
      const qNum = parseInt(tfFullMatch[1], 10);
      const flags = [tfFullMatch[2], tfFullMatch[3], tfFullMatch[4], tfFullMatch[5]].map((t) =>
        /^đ/i.test(t.trim())
      );
      recordTf(qNum, flags);
      continue;
    }

    const tfCompactMatch = line.text.match(
      /^(?:câu\s*)?(\d{1,3})\s*[.:)\-|]?\s*(đúng|sai|đ|s)\s*[-–/, |;]+\s*(đúng|sai|đ|s)\s*[-–/, |;]+\s*(đúng|sai|đ|s)\s*[-–/, |;]+\s*(đúng|sai|đ|s)\s*$/i
    );
    if (tfCompactMatch) {
      const qNum = parseInt(tfCompactMatch[1], 10);
      const flags = [tfCompactMatch[2], tfCompactMatch[3], tfCompactMatch[4], tfCompactMatch[5]].map(
        (t) => /^đ/i.test(t.trim())
      );
      recordTf(qNum, flags);
      continue;
    }

    // Match explicit uppercase A-D pairs so "1. d)" statement text never falsely matches as D
    const mcqPairs = [
      ...line.text.matchAll(
        /(?:^|[\s,;|])(?:[Cc][ÂâAa][Uu]\s*)?(\d{1,3})\s*(?:[.:)\-/]\s*|\s*)([A-D])(?=$|[\s,;|.)])/g
      ),
    ];
    if (mcqPairs.length > 0 && (subSection === null || subSection === 'mcq')) {
      for (const m of mcqPairs) {
        const qNum = parseInt(m[1], 10);
        const optIdx = m[2].toUpperCase().charCodeAt(0) - 65;
        if (qNum >= 1 && qNum <= 300 && optIdx >= 0 && optIdx <= 3) {
          recordMcq(qNum, optIdx);
        }
      }
      continue;
    }

    const shortMatch = line.text.match(/^(?:câu|bài)?\s*(\d{1,3})\s*[.:)\-]\s*(.+)$/i);
    if (shortMatch && subSection === 'short_answer') {
      recordShort(parseInt(shortMatch[1], 10), shortMatch[2].trim());
    } else if (shortMatch && subSection === 'essay') {
      const qN = parseInt(shortMatch[1], 10);
      const prev = essayByNumber.get(qN);
      const txt = shortMatch[2].trim();
      essayByNumber.set(qN, prev ? `${prev}\n${txt}` : txt);
    }
  }

  return {
    mcqByNumber,
    tfByNumber,
    shortByNumber,
    essayByNumber,
    mcqOrdered,
    tfOrdered,
    shortOrdered,
  };
}

function getRunFlagsInSpan(
  runs: LocalRunStyle[],
  start: number,
  end: number
): {
  underline: boolean;
  bold: boolean;
  red: boolean;
  colored: boolean;
  colorKey: string;
  highlight: boolean;
} {
  let underline = false;
  let bold = false;
  let red = false;
  let colored = false;
  let colorKey = '';
  let highlight = false;

  for (const r of runs) {
    if (r.end <= start || r.start >= end) continue;
    if (r.underline) underline = true;
    if (r.bold) bold = true;
    if (r.red) red = true;
    if (r.colored) {
      colored = true;
      if (!colorKey) colorKey = r.colorKey;
    }
    if (r.highlight) highlight = true;
  }
  return { underline, bold, red, colored, colorKey, highlight };
}

interface ExtractedOptionCandidate {
  letter: string;
  index: number;
  body: string;
  explicitStarOrHash: boolean;
  underline: boolean;
  red: boolean;
  highlight: boolean;
  colored: boolean;
  colorKey: string;
  bodyColored: boolean;
  bodyColorKey: string;
  bold: boolean;
  labelBold: boolean;
  bodyBold: boolean;
}

/**
 * Computes character ranges occupied by $...$, $$...$$, and [[IMG:...]] so option letter matching
 * never falsely triggers inside LaTeX math expressions or image markers.
 */
function getProtectedSpans(raw: string): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  const regex = /(\$\$[\s\S]*?\$\$|\$[^$\n\r]+?\$|\[\[IMG:[^\]\s]+\]\])/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(raw)) !== null) {
    spans.push([m.index, m.index + m[0].length]);
  }
  return spans;
}

function isInsideSpans(pos: number, spans: Array<[number, number]>): boolean {
  for (const [s, e] of spans) {
    if (pos >= s && pos < e) return true;
  }
  return false;
}

function findMcqOptionMatches(raw: string, existingOptionCount: number): Array<{
  fullStart: number;
  tokenOffset: number;
  bodyStart: number;
  starOrHash: boolean;
  letter: string;
}> {
  const spans = getProtectedSpans(raw);
  const candidates = [
    ...raw.matchAll(
      /(?:^|(?:\s+|;\s*|(?<=\]\]|\$)\s*))([*#]?)\s*([A-D])\s*([.)])(?=\s|$|\$|\[\[IMG:|[0-9\-+\u2212√π({[\u0080-\uffff])/g
    ),
  ];

  const accepted: Array<{
    fullStart: number;
    tokenOffset: number;
    bodyStart: number;
    starOrHash: boolean;
    letter: string;
  }> = [];

  for (let i = 0; i < candidates.length; i += 1) {
    const m = candidates[i];
    const fullStart = m.index ?? 0;
    const leadingWs = m[0].length - m[0].trimStart().length;
    const tokenOffset = fullStart + leadingWs;
    if (isInsideSpans(tokenOffset, spans)) continue;

    const letter = m[2].toUpperCase();
    const expectedNextIdx = existingOptionCount + accepted.length;
    const letterIdx = letter.charCodeAt(0) - 65;

    const prefixBefore = raw.slice(0, fullStart + leadingWs);
    const isGeometryPointRef =
      /(?:^|\s)(?:điểm|tại|góc|đỉnh|cạnh|tia|tâm|hình|câu|ý|mục|phần|đoạn(?:\s+thẳng)?|đường(?:\s+thẳng)?)\s+$/i.test(
        prefixBefore
      );
    if (isGeometryPointRef && !m[1]) continue;

    const hasStrongSeparator =
      fullStart === 0 ||
      /(?:\s{2,}|\t|;\s*|:\s+|\[\[IMG:[^\]\s]+\]\]\s*|\$\s*)$/.test(prefixBefore);

    // Also allow 'A.' after single space when followed sequentially by B and C on the same line
    // (avoiding an earlier spurious A. if another A. appears closer to B.)
    const firstBIdx = candidates.findIndex((c, j) => j > i && c[2].toUpperCase() === 'B');
    const hasCloserABeforeB =
      firstBIdx > i &&
      candidates.some((c, j) => j > i && j < firstBIdx && c[2].toUpperCase() === 'A');
    const hasFollowingBC =
      letter === 'A' &&
      existingOptionCount === 0 &&
      !hasCloserABeforeB &&
      firstBIdx > i &&
      candidates.some((c, j) => j > firstBIdx && c[2].toUpperCase() === 'C');

    // Allow single-space separator when options appear sequentially (e.g. A. 1 B. 2 C. 3 D. 4)
    const isSequentialNext = letterIdx === expectedNextIdx && letterIdx > 0;
    if (!hasStrongSeparator && !isSequentialNext && !hasFollowingBC) continue;

    accepted.push({
      fullStart,
      tokenOffset,
      bodyStart: fullStart + m[0].length,
      starOrHash: Boolean(m[1]),
      letter,
    });
  }

  return accepted;
}

function extractMcqOptionsFromBlock(blockLines: ParsedLine[]): {
  promptLines: string[];
  options: ExtractedOptionCandidate[];
  inlineAnswerIndex: number | null;
  explanationLines: string[];
} {
  const promptLines: string[] = [];
  const explanationLines: string[] = [];
  const options: ExtractedOptionCandidate[] = [];
  let inlineAnswerIndex: number | null = null;
  let inExplanation = false;

  for (const line of blockLines) {
    const raw = line.text;

    const ansLineMatch = raw.match(
      /^(?:\*{0,2})\s*(?:đáp\s+án(?:\s+đúng)?|chọn(?:\s+đáp\s+án)?)\s*[:.]?\s*([A-D])\b(.*)$/i
    );
    if (ansLineMatch && options.length >= 2) {
      inlineAnswerIndex = ansLineMatch[1].toUpperCase().charCodeAt(0) - 65;
      const tail = ansLineMatch[2].replace(/^[.):\s-]+/, '').trim();
      if (tail) explanationLines.push(tail);
      inExplanation = true;
      continue;
    }

    if (/^(?:\*{0,2})\s*(?:lời\s+giải|hướng\s+dẫn(?:\s+giải)?|giải\s+thích)\s*[:.]/i.test(raw)) {
      inExplanation = true;
      explanationLines.push(
        raw
          .replace(/^(?:\*{0,2})\s*(?:lời\s+giải|hướng\s+dẫn(?:\s+giải)?|giải\s+thích)\s*[:.]\s*/i, '')
          .trim()
      );
      continue;
    }

    if (inExplanation) {
      explanationLines.push(raw);
      continue;
    }

    const matches = findMcqOptionMatches(raw, options.length);

    if (matches.length === 0) {
      if (options.length === 0) {
        promptLines.push(raw);
      } else {
        const lastOpt = options[options.length - 1];
        if (options.length >= 4 && lastOpt.body.trim().length > 0 && /^hình\s+\d+\s*$/i.test(raw.trim())) {
          continue;
        }
        lastOpt.body = `${lastOpt.body} ${raw}`.trim();
        const contFlags = getRunFlagsInSpan(line.runs, 0, raw.length);
        if (contFlags.underline) lastOpt.underline = true;
        if (contFlags.red) lastOpt.red = true;
        if (contFlags.highlight) lastOpt.highlight = true;
        if (contFlags.colored) {
          lastOpt.colored = true;
          lastOpt.bodyColored = true;
          if (!lastOpt.colorKey) lastOpt.colorKey = contFlags.colorKey;
          if (!lastOpt.bodyColorKey) lastOpt.bodyColorKey = contFlags.colorKey;
        }
        if (contFlags.bold) {
          lastOpt.bold = true;
          lastOpt.bodyBold = true;
        }
      }
      continue;
    }

    const firstMatchStart = matches[0].fullStart;
    const prefixText = raw.slice(0, firstMatchStart).trim();
    if (prefixText && options.length === 0) {
      promptLines.push(prefixText);
    }

    for (let mIdx = 0; mIdx < matches.length; mIdx += 1) {
      const m = matches[mIdx];
      const optIdx = m.letter.charCodeAt(0) - 65;
      const bodyEnd =
        mIdx + 1 < matches.length ? matches[mIdx + 1].fullStart : raw.length;
      const body = raw
        .slice(m.bodyStart, bodyEnd)
        .replace(/^[.):\s]+/, '')
        .replace(/\s*[;]\s*$/, '')
        .trim();

      const labelEnd = Math.min(m.bodyStart + 1, raw.length);
      const labelFlags = getRunFlagsInSpan(line.runs, m.tokenOffset, labelEnd);
      const onlyBodyFlags = getRunFlagsInSpan(line.runs, m.bodyStart, bodyEnd);
      const fullFlags = getRunFlagsInSpan(line.runs, m.tokenOffset, bodyEnd);

      options.push({
        letter: m.letter,
        index: optIdx,
        body,
        explicitStarOrHash: m.starOrHash,
        underline: labelFlags.underline || fullFlags.underline,
        red: labelFlags.red || fullFlags.red,
        highlight: labelFlags.highlight || fullFlags.highlight,
        colored: labelFlags.colored || fullFlags.colored,
        colorKey: labelFlags.colorKey || fullFlags.colorKey,
        bodyColored: onlyBodyFlags.colored,
        bodyColorKey: onlyBodyFlags.colorKey,
        bold: labelFlags.bold || onlyBodyFlags.bold,
        labelBold: labelFlags.bold,
        bodyBold: onlyBodyFlags.bold,
      });
    }
  }

  // If spurious earlier matches led to >4 options whose tail is a clean A,B,C,D sequence,
  // shift the extra prefix items back to promptLines so A..D align properly.
  if (options.length > 4) {
    const tail4 = options.slice(-4);
    if (tail4.map((o) => o.index).join(',') === '0,1,2,3') {
      const extra = options.splice(0, options.length - 4);
      for (const ex of extra) {
        promptLines.push(`${ex.letter}. ${ex.body}`.trim());
      }
    }
  }

  return { promptLines, options, inlineAnswerIndex, explanationLines };
}

function resolveMcqCorrectIndex(
  options: ExtractedOptionCandidate[],
  inlineAnswerIndex: number | null,
  keyFromTable?: number
): { correctIndex: number; detected: boolean } {
  const starred = options.findIndex((o) => o.explicitStarOrHash);
  if (starred >= 0) return { correctIndex: starred, detected: true };

  if (inlineAnswerIndex !== null && inlineAnswerIndex >= 0 && inlineAnswerIndex < options.length) {
    return { correctIndex: inlineAnswerIndex, detected: true };
  }

  // Ground-truth answer key table at end of file always takes precedence over formatting heuristics
  if (keyFromTable !== undefined && keyFromTable >= 0 && keyFromTable < options.length) {
    return { correctIndex: keyFromTable, detected: true };
  }

  const redOpts = options.filter((o) => o.red);
  if (redOpts.length === 1) {
    return { correctIndex: options.indexOf(redOpts[0]), detected: true };
  }

  const hlOpts = options.filter((o) => o.highlight);
  if (hlOpts.length === 1) {
    return { correctIndex: options.indexOf(hlOpts[0]), detected: true };
  }

  const ulOpts = options.filter((o) => o.underline);
  if (ulOpts.length === 1) {
    return { correctIndex: options.indexOf(ulOpts[0]), detected: true };
  }

  const coloredOpts = options.filter((o) => o.colored);
  if (coloredOpts.length === 1) {
    return { correctIndex: options.indexOf(coloredOpts[0]), detected: true };
  }

  // Handle cases where 3 options share one color (or uncolored) and 1 option has a distinct colorKey
  // (checking both combined colorKey and bodyColorKey so colored A./B./C./D. labels never shadow colored formulas)
  if (options.length >= 3) {
    for (const useBody of [false, true]) {
      const colorCounts = new Map<string, number[]>();
      options.forEach((o, i) => {
        const isCol = useBody ? o.bodyColored : o.colored;
        const cKey = useBody ? o.bodyColorKey : o.colorKey;
        const k = isCol ? cKey || 'COLORED' : 'DEFAULT';
        const arr = colorCounts.get(k) || [];
        arr.push(i);
        colorCounts.set(k, arr);
      });
      if (colorCounts.size === 2) {
        for (const [k, indices] of colorCounts.entries()) {
          if (k !== 'DEFAULT' && indices.length === 1) {
            return { correctIndex: indices[0], detected: true };
          }
        }
      }
    }
  }

  const boldOpts = options.filter((o) => o.bold);
  if (boldOpts.length === 1) {
    return { correctIndex: options.indexOf(boldOpts[0]), detected: true };
  }

  // If all labels (A., B., C., D.) are bold, check if exactly 1 option has a bold body
  const bodyBoldOpts = options.filter((o) => o.bodyBold);
  if (bodyBoldOpts.length === 1) {
    return { correctIndex: options.indexOf(bodyBoldOpts[0]), detected: true };
  }

  return { correctIndex: 0, detected: false };
}

function findTrueFalseStatementMatches(
  raw: string,
  existingCount: number,
  allowUppercaseLabels: boolean
): Array<{
  fullStart: number;
  tokenOffset: number;
  bodyStart: number;
  letter: string;
}> {
  const tfSpans = getProtectedSpans(raw);
  const regex = allowUppercaseLabels
    ? /(?:^|(?:\s+|;\s*|(?<=\]\]|\$)\s*))([*#]?)\s*([a-dA-D])\s*([)./:])(?=\s|$|\$|\[\[IMG:|[a-zA-Z0-9\-+\u2212√π({[\u0080-\uffff])/g
    : /(?:^|(?:\s+|;\s*|(?<=\]\]|\$)\s*))([*#]?)\s*([a-d])\s*([).])(?=\s|$|\$|\[\[IMG:|[a-zA-Z0-9\-+\u2212√π({[\u0080-\uffff])/g;
  const candidates = [...raw.matchAll(regex)];
  const accepted: Array<{
    fullStart: number;
    tokenOffset: number;
    bodyStart: number;
    letter: string;
  }> = [];

  for (let i = 0; i < candidates.length; i += 1) {
    const m = candidates[i];
    const fullStart = m.index ?? 0;
    const leadingWs = m[0].length - m[0].trimStart().length;
    const tokenOffset = fullStart + leadingWs;
    if (isInsideSpans(tokenOffset, tfSpans)) continue;

    const letter = m[2].toLowerCase();
    const letterIdx = letter.charCodeAt(0) - 97;
    const expectedNextIdx = existingCount + accepted.length;
    const prefixBefore = raw.slice(0, tokenOffset);

    if (
      /(?:^|\s)(?:điểm|tại|góc|đỉnh|cạnh|tia|tâm|hình|câu|ý|mục|phần|đoạn(?:\s+thẳng)?|đường(?:\s+thẳng)?)\s+$/i.test(
        prefixBefore
      ) &&
      !m[1]
    ) {
      continue;
    }

    // Require strong separator, sequential a->b->c->d progression, or "a)" in a true_false section
    const hasStrongSeparator =
      fullStart === 0 ||
      /(?:\s{2,}|\t|;\s*|:\s+|\[\[IMG:[^\]\s]+\]\]\s*|\$\s*)$/.test(prefixBefore);
    const firstBIdx = candidates.findIndex((c, j) => j > i && c[2].toLowerCase() === 'b');
    const hasFollowingBC =
      letter === 'a' &&
      existingCount === 0 &&
      firstBIdx > i &&
      candidates.some((c, j) => j > firstBIdx && c[2].toLowerCase() === 'c');
    const isSequentialNext = letterIdx === expectedNextIdx && letterIdx > 0;
    const isTfFirstA =
      allowUppercaseLabels &&
      letter === 'a' &&
      existingCount === 0 &&
      accepted.length === 0 &&
      /(?:^|[.?!:)]\s+)$/.test(prefixBefore);

    if (!hasStrongSeparator && !isSequentialNext && !hasFollowingBC && !isTfFirstA) continue;

    accepted.push({
      fullStart,
      tokenOffset,
      bodyStart: fullStart + m[0].length,
      letter,
    });
  }

  return accepted;
}

function extractTrueFalseFromBlock(
  blockLines: ParsedLine[],
  keyFromTable?: boolean[],
  sectionHint: QuestionType | null = null
): {
  promptLines: string[];
  statements: TrueFalseStatement[];
  explanationLines: string[];
  detected: boolean;
} {
  const promptLines: string[] = [];
  const explanationLines: string[] = [];
  const rawStmts: Array<{
    letter: string;
    text: string;
    markedTrue?: boolean;
    styledMark?: boolean;
  }> = [];
  let inExplanation = false;
  const allowUppercaseLabels = sectionHint === 'true_false';

  for (const line of blockLines) {
    const raw = line.text;
    if (/^(?:\*{0,2})\s*(?:lời\s+giải|hướng\s+dẫn|giải\s+thích)\s*[:.]/i.test(raw)) {
      inExplanation = true;
      explanationLines.push(
        raw.replace(/^(?:\*{0,2})\s*(?:lời\s+giải|hướng\s+dẫn|giải\s+thích)\s*[:.]\s*/i, '').trim()
      );
      continue;
    }
    if (inExplanation) {
      explanationLines.push(raw);
      continue;
    }

    const matches = findTrueFalseStatementMatches(raw, rawStmts.length, allowUppercaseLabels);
    if (matches.length === 0) {
      if (rawStmts.length === 0) {
        promptLines.push(raw);
      } else {
        const lastStmt = rawStmts[rawStmts.length - 1];
        if (rawStmts.length >= 4 && lastStmt.text.trim().length > 0 && /^hình\s+\d+\s*$/i.test(raw.trim())) {
          continue;
        }
        lastStmt.text = `${lastStmt.text} ${raw}`.trim();
        const contFlags = getRunFlagsInSpan(line.runs, 0, raw.length);
        if (contFlags.red || contFlags.underline || contFlags.highlight) {
          lastStmt.styledMark = true;
        }
      }
      continue;
    }

    const firstStart = matches[0].fullStart;
    const pre = raw.slice(0, firstStart).trim();
    if (pre && rawStmts.length === 0) promptLines.push(pre);

    for (let mIdx = 0; mIdx < matches.length; mIdx += 1) {
      const m = matches[mIdx];
      const bodyEnd =
        mIdx + 1 < matches.length ? matches[mIdx + 1].fullStart : raw.length;
      let stmtText = raw.slice(m.bodyStart, bodyEnd).replace(/^[.):/\s]+/, '').trim();
      let markedTrue: boolean | undefined;

      const tagMatch = stmtText.match(
        /(?:\s*(?:\(|\[|->|—|-|:)\s*(đúng|sai|đ|s)\s*(?:\)|\])?\s*)$/i
      );
      if (tagMatch) {
        markedTrue = /^đ/i.test(tagMatch[1].trim());
        stmtText = stmtText.slice(0, tagMatch.index).trim();
      }

      const flags = getRunFlagsInSpan(line.runs, m.tokenOffset, bodyEnd);
      const styledMark = flags.red || flags.underline || flags.highlight;

      rawStmts.push({
        letter: m.letter,
        text: stmtText.replace(/\s*[;.]\s*$/, '').trim(),
        markedTrue,
        styledMark,
      });
    }
  }

  let detectedAny = Boolean(keyFromTable && keyFromTable.length > 0);
  const statements: TrueFalseStatement[] = rawStmts.slice(0, 4).map((st, idx) => {
    let isCorrect = idx % 2 === 0;
    if (keyFromTable && typeof keyFromTable[idx] === 'boolean') {
      isCorrect = keyFromTable[idx];
      detectedAny = true;
    } else if (st.markedTrue !== undefined) {
      isCorrect = st.markedTrue;
      detectedAny = true;
    } else if (st.styledMark) {
      isCorrect = true;
      detectedAny = true;
    }
    return {
      id: `s${idx + 1}`,
      statement: st.text || `Mệnh đề ${String.fromCharCode(97 + idx)}`,
      isCorrect,
    };
  });

  return { promptLines, statements, explanationLines, detected: detectedAny };
}

function finalizeBlockImagesAndPrompt(
  rawPrompt: string,
  blockImages: QuestionImage[],
  referencedTexts: string[]
): { cleanedPrompt: string; images?: QuestionImage[] } {
  if (blockImages.length === 0) {
    return { cleanedPrompt: rawPrompt, images: undefined };
  }

  const deduped = new Map<string, QuestionImage>();
  for (const img of blockImages) {
    if (!deduped.has(img.id)) deduped.set(img.id, img);
  }
  const uniqueImages = Array.from(deduped.values());

  // If a standalone (non-inline) diagram image sits alone on a line in promptLines,
  // remove its [[IMG:...]] marker from prompt text so it renders neatly as a figure below the prompt.
  const otherTextBlob = referencedTexts.join('\n');
  let cleanedPrompt = rawPrompt;
  for (const img of uniqueImages) {
    const token = `[[IMG:${img.id}]]`;
    const isReferencedInOptionsOrExpl = otherTextBlob.includes(token);
    if (!img.inline && !isReferencedInOptionsOrExpl) {
      // Remove standalone token line or trailing token from prompt
      cleanedPrompt = cleanedPrompt
        .split('\n')
        .map((l) => l.replace(token, '').trim())
        .filter(Boolean)
        .join('\n');
    }
  }

  return {
    cleanedPrompt: cleanedPrompt.trim() || rawPrompt.trim(),
    images: uniqueImages,
  };
}

function sliceParsedLine(line: ParsedLine, sliceStart: number, sliceEnd: number): ParsedLine {
  const rawSlice = line.text.slice(sliceStart, sliceEnd);
  const leadingWs = rawSlice.length - rawSlice.trimStart().length;
  const trimmed = rawSlice.trim();
  const absStart = sliceStart + leadingWs;
  const absEnd = absStart + trimmed.length;

  const shiftedRuns = line.runs
    .filter((r) => r.end > absStart && r.start < absEnd)
    .map((r) => ({
      ...r,
      start: Math.max(0, r.start - absStart),
      end: Math.min(trimmed.length, r.end - absStart),
    }))
    .filter((r) => r.end > r.start);

  const sliceImgs =
    line.images && trimmed
      ? line.images.filter((img) => trimmed.includes(`[[IMG:${img.id}]]`))
      : undefined;

  return {
    text: trimmed,
    runs: shiftedRuns,
    images: sliceImgs && sliceImgs.length > 0 ? sliceImgs : undefined,
  };
}

/**
 * Splits any line where a new "Câu X:" / "Câu X." header appears mid-line—even directly
 * concatenated after preceding letters/digits/images like "Hình 2Câu 4:" or "Hình 2Câu 12:".
 */
function splitEmbeddedQuestionBoundaries(lines: ParsedLine[]): ParsedLine[] {
  const out: ParsedLine[] = [];
  const headerFinder =
    /(\*{0,2}(?:câu|bài(?:\s+(?:tập|toán))?|question)\s+\d{1,3}\*{0,2}(?:\s*\([^()\n]{1,28}\))?\s*[:.)])/gi;
  const refPrefixGuard =
    /(?:^|\s)(?:ở|tại|trong|từ|như|của|xem|theo|làm|giải|với|và|hay|hoặc|đến|tới|cho|giữa|sang|qua|tương\s+tự|giống|câu)\s+$/i;

  for (const line of lines) {
    if (line.isTableRow || line.isMatrixRow || !line.text) {
      out.push(line);
      continue;
    }

    const spans = getProtectedSpans(line.text);
    const splitPoints: number[] = [];
    headerFinder.lastIndex = 0;
    let m: RegExpExecArray | null;

    while ((m = headerFinder.exec(line.text)) !== null) {
      const idx = m.index;
      if (idx === 0) continue;
      if (isInsideSpans(idx, spans)) continue;

      const prefix = line.text.slice(0, idx);
      const headerToken = m[0].trimEnd();
      const afterEnd = idx + m[0].length;
      const nextChar = line.text[afterEnd] ?? '';

      // If delimiter is ')' (not ':' or '.'), require preceding space/token so "(câu 1)" isn't split
      const prevChar = line.text[idx - 1];
      const precededBySpace = /\s/.test(prevChar);
      const precededByToken = /(?:\]\]|\$)$/.test(prefix);
      if (headerToken.endsWith(')') && !precededBySpace && !precededByToken) {
        continue;
      }

      // Skip decimal-like or mid-abbreviation dot followed immediately by a digit (e.g. "câu 4.5")
      if (headerToken.endsWith('.') && /\d/.test(nextChar)) {
        continue;
      }

      // Guard Vietnamese cross-references and lowercase mid-sentence mentions like "... câu 1. Các ..."
      const rawWord = headerToken.replace(/^\*+/, '');
      const isLowercaseRefDot = precededBySpace && /^[cbq]/.test(rawWord) && !headerToken.endsWith(':');
      if (isLowercaseRefDot) {
        continue;
      }
      if (precededBySpace && refPrefixGuard.test(prefix)) {
        continue;
      }

      splitPoints.push(idx);
    }

    if (splitPoints.length === 0) {
      out.push(line);
      continue;
    }

    let cursor = 0;
    for (const pt of splitPoints) {
      const piece = sliceParsedLine(line, cursor, pt);
      if (piece.text || (piece.images && piece.images.length > 0)) {
        out.push(piece);
      }
      cursor = pt;
    }
    const tail = sliceParsedLine(line, cursor, line.text.length);
    if (tail.text || (tail.images && tail.images.length > 0)) {
      out.push(tail);
    }
  }

  return out;
}

export function parseLinesToQuestions(
  rawLines: ParsedLine[],
  sourceTitle = 'Đề kiểm tra tải lên'
): {
  questions: Question[];
  detectedAnswerCount: number;
  missingAnswerCount: number;
} {
  const splitLines = splitEmbeddedQuestionBoundaries(rawLines);

  // 1. Filter out leading Matrix / Specification (Ma trận / Bản đặc tả) sections & tables
  //    while preserving the entire real exam paper + trailing answer key.
  const lines: ParsedLine[] = [];
  let inMatrixOrSpec = false;
  for (let i = 0; i < splitLines.length; i += 1) {
    const l = splitLines[i];
    if (l.isMatrixRow || isMatrixOrSpecHeading(l.text)) {
      inMatrixOrSpec = true;
      continue;
    }
    if (inMatrixOrSpec) {
      const lookaheadText = splitLines
        .slice(i, Math.min(splitLines.length, i + 4))
        .map((x) => x.text)
        .join(' ');
      const startsRealExam =
        isExamStartHeader(l.text) ||
        detectSectionHint(l.text) !== null ||
        (/^(?:\*{0,2}\s*)?(?:câu|bài(?:\s+(?:tập|toán))?|question)\s+\d+\s*[:.]/i.test(l.text) &&
          (/\bA[.)]/.test(lookaheadText) || /\ba\)/.test(lookaheadText) || lookaheadText.length > 45));
      if (!startsRealExam) {
        continue;
      }
      inMatrixOrSpec = false;
    }
    lines.push(l);
  }

  // 2. Bottom-up scan from end of file to locate the trailing Answer Key / Grading Guide
  //    AND cut questionScanEndIdx cleanly before any trailing answer key or "--- HẾT ---" marker.
  const questionHeaderRe = /^(?:\*{0,2}\s*)?(?:câu|bài(?:\s+(?:tập|toán))?|question)\s*\d{1,3}\*{0,2}\s*[.:)\-]/i;
  const compactKeyLineRe =
    /^(?:\s*(?:câu\s*)?\d{1,3}\s*[.:)\-/]?\s*(?:[A-D]|đúng|sai|[ĐS])(?:\s*[,;|/\-]\s*(?:đúng|sai|[ĐS])){0,3}[\s,;|]*)+$/i;
  const answerNoteLineRe = /^(?:\*{0,2}\s*)?(?:chú\s+ý|ghi\s+chú|hướng\s+dẫn)\s*:/i;

  let totalQuestionCues = 0;
  for (const l of lines) {
    if (!l.isTableRow && questionHeaderRe.test(l.text)) {
      totalQuestionCues += 1;
    }
  }

  // Find last exam "--- HẾT ---" marker (excluding a trailing file-end marker if nothing lies below it)
  let hetMarkerIdx = -1;
  let cuesBeforeIdx = 0;
  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i].isTableRow && questionHeaderRe.test(lines[i].text)) {
      cuesBeforeIdx += 1;
    }
    if (isHetMarker(lines[i].text) && cuesBeforeIdx >= Math.min(2, totalQuestionCues)) {
      const belowNonEmpty = lines.slice(i + 1).filter((x) => x.text.trim().length > 0);
      if (belowNonEmpty.length >= 2) {
        hetMarkerIdx = i;
        break;
      }
    }
  }

  // Walk bottom-up across contiguous trailing answer structures (tables, compact keys, answer section headers)
  let bottomUpBoundaryIdx = lines.length;
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const l = lines[i];
    const t = l.text.trim();
    if (!t && !l.images?.length) {
      bottomUpBoundaryIdx = i;
      continue;
    }
    if (
      l.isTableRow ||
      isAnswerSectionHeader(t) ||
      isHetMarker(t) ||
      compactKeyLineRe.test(t) ||
      answerNoteLineRe.test(t) ||
      (detectSectionHint(t) !== null && bottomUpBoundaryIdx < lines.length)
    ) {
      bottomUpBoundaryIdx = i;
      continue;
    }
    // Also allow essay rubric text lines that sit AFTER an explicit answer header found earlier
    // (we refine via explicit bottom-up header scan right below)
    break;
  }

  // Also scan bottom-up for explicit Answer Section Headers (handling multi-part keys like Đáp án P.I -> P.II -> P.IV)
  let bottomUpHeaderIdx = -1;
  const searchFloor = hetMarkerIdx >= 0 ? hetMarkerIdx : 0;
  let cuesAboveI = 0;
  const questionCuesPrefix: number[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    questionCuesPrefix.push(cuesAboveI);
    if (!lines[i].isTableRow && questionHeaderRe.test(lines[i].text)) {
      cuesAboveI += 1;
    }
  }

  for (let i = lines.length - 1; i >= searchFloor; i -= 1) {
    const t = lines[i].text.trim();
    if (isAnswerSectionHeader(t) && questionCuesPrefix[i] >= Math.min(2, totalQuestionCues)) {
      bottomUpHeaderIdx = i;
    }
  }

  let questionScanEndIdx = lines.length;
  if (hetMarkerIdx >= 0) {
    questionScanEndIdx = hetMarkerIdx;
  }
  if (bottomUpHeaderIdx >= 0 && bottomUpHeaderIdx < questionScanEndIdx) {
    questionScanEndIdx = bottomUpHeaderIdx;
  }
  if (bottomUpBoundaryIdx < questionScanEndIdx) {
    const candidateTail = lines.slice(bottomUpBoundaryIdx, questionScanEndIdx);
    const parsedTail = parseAnswerKeyLines(candidateTail);
    const tailHits =
      parsedTail.mcqByNumber.size +
      parsedTail.tfByNumber.size +
      parsedTail.shortByNumber.size;
    if (tailHits >= 1) {
      questionScanEndIdx = bottomUpBoundaryIdx;
    }
  }

  // Only inspect answer tables & lines from questionScanEndIdx onward (NEVER top-of-file matrix tables!)
  const trailingLines =
    questionScanEndIdx < lines.length
      ? lines.slice(questionScanEndIdx)
      : [];

  const answerBundle = parseAnswerKeyLines(trailingLines);

  interface RawBlock {
    questionNum: number;
    headerText: string;
    sectionHint: QuestionType | null;
    lines: ParsedLine[];
  }

  const blocks: RawBlock[] = [];
  let currentSectionHint: QuestionType | null = null;
  let currentBlock: RawBlock | null = null;
  let pendingSectionImages: ParsedLine[] = [];
  let lastEssayNumber = 0;

  for (let i = 0; i < questionScanEndIdx; i += 1) {
    const line = lines[i];
    if (!line.text && !line.images?.length) continue;
    if (isHetMarker(line.text)) {
      break;
    }

    const secHint = detectSectionHint(line.text);
    if (secHint) {
      if (currentBlock) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      currentSectionHint = secHint;
      lastEssayNumber = 0;
      if (line.images && line.images.length > 0) {
        pendingSectionImages.push({
          text: line.images.map((im) => `[[IMG:${im.id}]]`).join(' '),
          runs: [],
          images: line.images,
        });
      }
      continue;
    }

    const qHeaderMatch = line.text.match(
      /^(?:\*{0,2}\s*)?(?:câu|bài(?:\s+(?:tập|toán))?|question)\s*(\d{1,3})\*{0,2}\s*(?:[.:)\-]\s*(.*)|(\([^()\n]{1,28}\)\s*[.:)\-]?\s*.*)|(?:\s+(.*)|$))/i
    );
    const numberedEssayMatch =
      !qHeaderMatch && currentSectionHint === 'essay'
        ? line.text.match(/^(?:\*{0,2}\s*)?(\d{1,2})\s*[.)]\s+(.+)$/)
        : null;
    const acceptNumberedEssay = Boolean(
      numberedEssayMatch &&
        (currentBlock === null ||
          (parseInt(numberedEssayMatch[1], 10) === lastEssayNumber + 1 &&
            (numberedEssayMatch[2].trim().length >= 10 ||
              /\(\s*\d+(?:[.,]\d+)?\s*(?:đ|điểm)\s*\)/i.test(numberedEssayMatch[2]))))
    );

    if (qHeaderMatch || acceptNumberedEssay) {
      if (currentBlock) {
        blocks.push(currentBlock);
      }
      const mObj = (qHeaderMatch || numberedEssayMatch)!;
      const qNum = parseInt(mObj[1], 10);
      if (currentSectionHint === 'essay') {
        lastEssayNumber = qNum;
      }
      const restText = qHeaderMatch
        ? (qHeaderMatch[2] ?? qHeaderMatch[3] ?? qHeaderMatch[4] ?? '').trim()
        : (numberedEssayMatch?.[2] ?? '').trim();
      const headerPrefixLen = line.text.length - restText.length;
      const shiftedRuns = line.runs
        .filter((r) => r.end > headerPrefixLen)
        .map((r) => ({
          ...r,
          start: Math.max(0, r.start - headerPrefixLen),
          end: Math.max(0, r.end - headerPrefixLen),
        }))
        .filter((r) => r.end > r.start);

      const firstLineImages =
        line.images && restText
          ? line.images.filter((img) => restText.includes(`[[IMG:${img.id}]]`))
          : line.images;

      const blockInitLines: ParsedLine[] = [];
      if (restText || (firstLineImages && firstLineImages.length > 0)) {
        blockInitLines.push({
          text: restText,
          runs: shiftedRuns,
          images: firstLineImages,
          preservedOmmlMap: line.preservedOmmlMap,
        });
      }
      if (pendingSectionImages.length > 0) {
        blockInitLines.push(...pendingSectionImages);
        pendingSectionImages = [];
      }

      currentBlock = {
        questionNum: qNum,
        headerText: line.text.slice(0, headerPrefixLen).trim(),
        sectionHint: currentSectionHint,
        lines: blockInitLines,
      };
      continue;
    }

    if (currentBlock) {
      currentBlock.lines.push(line);
    } else if (currentSectionHint && line.images && line.images.length > 0) {
      pendingSectionImages.push(line);
    }
  }

  if (currentBlock) {
    blocks.push(currentBlock);
  }

  const questions: Question[] = [];
  let detectedAnswerCount = 0;
  let missingAnswerCount = 0;
  const nowSeed = Date.now();
  let mcqOrdinal = 0;
  let tfOrdinal = 0;
  let shortOrdinal = 0;

  const isLikelyMcqBlock = (b: RawBlock) =>
    b.sectionHint !== 'true_false' &&
    b.sectionHint !== 'short_answer' &&
    b.sectionHint !== 'essay' &&
    extractMcqOptionsFromBlock(b.lines).options.length >= 2;
  const isLikelyTfBlock = (b: RawBlock) =>
    !isLikelyMcqBlock(b) &&
    b.sectionHint !== 'essay' &&
    b.sectionHint !== 'short_answer' &&
    (b.sectionHint === 'true_false' ||
      b.lines.some((l) => /^\s*[*#]?[a-d][.)]\s+\S/i.test(l.text)));
  const isLikelyShortBlock = (b: RawBlock) =>
    b.sectionHint === 'short_answer';

  const anyExactMcqHit = blocks.some(
    (b) => isLikelyMcqBlock(b) && answerBundle.mcqByNumber.has(b.questionNum)
  );
  const anyExactTfHit = blocks.some(
    (b) => isLikelyTfBlock(b) && answerBundle.tfByNumber.has(b.questionNum)
  );
  const anyExactShortHit = blocks.some(
    (b) => isLikelyShortBlock(b) && answerBundle.shortByNumber.has(b.questionNum)
  );

  blocks.forEach((blk, idx) => {
    const baseId = `local_${nowSeed}_${idx + 1}`;
    const qNum = blk.questionNum;
    const blockImages = blk.lines.flatMap((l) => l.images || []);
    const blockOmmlMap: Record<string, string> = {};
    for (const l of blk.lines) {
      if (l.preservedOmmlMap) {
        Object.assign(blockOmmlMap, l.preservedOmmlMap);
      }
    }
    const preservedOmmlMap = Object.keys(blockOmmlMap).length > 0 ? blockOmmlMap : undefined;

    const mcqParsed = extractMcqOptionsFromBlock(blk.lines);
    const hasFourOrTwoMcqOptions =
      mcqParsed.options.length >= 2 &&
      mcqParsed.options[0]?.letter === 'A' &&
      (blk.sectionHint === null || blk.sectionHint === 'mcq');

    if (hasFourOrTwoMcqOptions) {
      const normalizedOptions = [0, 1, 2, 3].map((optIdx) => {
        const found = mcqParsed.options.find((o) => o.index === optIdx) || mcqParsed.options[optIdx];
        const body = (found?.body || '').trim();
        return `${OPTION_LETTERS[optIdx]}. ${body || '...'}`;
      });

      const tableMcqKey =
        answerBundle.mcqByNumber.get(qNum) ??
        (!anyExactMcqHit ? answerBundle.mcqOrdered[mcqOrdinal]?.value : undefined);
      mcqOrdinal += 1;

      const { correctIndex, detected } = resolveMcqCorrectIndex(
        mcqParsed.options,
        mcqParsed.inlineAnswerIndex,
        tableMcqKey
      );

      if (detected) detectedAnswerCount += 1;
      else missingAnswerCount += 1;

      const explanation =
        mcqParsed.explanationLines.join('\n').trim() ||
        `Đáp án đúng: ${OPTION_LETTERS[correctIndex]}.`;
      const { cleanedPrompt, images } = finalizeBlockImagesAndPrompt(
        mcqParsed.promptLines.join('\n').trim() || `Câu ${qNum}`,
        blockImages,
        [...normalizedOptions, explanation]
      );

      questions.push({
        id: baseId,
        chapterId: 'de-cuong',
        chapterTitle: sourceTitle,
        type: 'mcq',
        difficulty: 'TH' as Difficulty,
        prompt: cleanedPrompt,
        options: normalizedOptions,
        correctOptionIndex: correctIndex,
        explanation,
        defaultPoints: 0.25,
        images,
        preservedOmmlMap,
        sourceTitle,
        isCustom: true,
      });
      return;
    }

    const tfTableKey =
      answerBundle.tfByNumber.get(qNum) ??
      (!anyExactTfHit ? answerBundle.tfOrdered[tfOrdinal]?.value : undefined);
    const tfParsed = extractTrueFalseFromBlock(blk.lines, tfTableKey, blk.sectionHint);
    const essayVerbRe =
      /^(?:tính|rút\s+gọn|chứng\s+minh|tìm|giải|vẽ|viết|lập|so\s+sánh|xác\s+định|chỉ\s+ra|biểu\s+diễn|quy\s+đồng)\b/i;
    const essayImperativeCount = tfParsed.statements.filter((s) =>
      essayVerbRe.test(s.statement.replace(/^\d+[.)]\s*/, '').trim())
    ).length;
    const hasEssayCues =
      /^bài\b/i.test(blk.headerText) ||
      /\(\s*\d+(?:[.,]\d+)?\s*(?:đ|điểm)\s*\)/i.test(blk.lines[0]?.text || '') ||
      essayImperativeCount >= 2;

    const shouldBeTrueFalse =
      blk.sectionHint !== 'essay' &&
      blk.sectionHint !== 'short_answer' &&
      ((blk.sectionHint === 'true_false' && tfParsed.statements.length >= 2) ||
        (tfParsed.detected && tfParsed.statements.length >= 2) ||
        (tfParsed.statements.length >= 3 && !hasEssayCues));

    if (shouldBeTrueFalse) {
      tfOrdinal += 1;
      while (tfParsed.statements.length < 4) {
        const nextIdx = tfParsed.statements.length;
        tfParsed.statements.push({
          id: `s${nextIdx + 1}`,
          statement: `Mệnh đề ${String.fromCharCode(97 + nextIdx)}`,
          isCorrect: false,
        });
      }
      if (tfParsed.detected) detectedAnswerCount += 1;
      else missingAnswerCount += 1;

      const explanation =
        tfParsed.explanationLines.join('\n').trim() ||
        tfParsed.statements
          .map((s, sIdx) => `${String.fromCharCode(97 + sIdx)}) ${s.isCorrect ? 'Đúng' : 'Sai'}`)
          .join(' • ');

      const { cleanedPrompt, images } = finalizeBlockImagesAndPrompt(
        tfParsed.promptLines.join('\n').trim() || `Câu ${qNum}`,
        blockImages,
        [...tfParsed.statements.map((s) => s.statement), explanation]
      );

      questions.push({
        id: baseId,
        chapterId: 'de-cuong',
        chapterTitle: sourceTitle,
        type: 'true_false',
        difficulty: 'VD' as Difficulty,
        prompt: cleanedPrompt,
        tfStatements: tfParsed.statements,
        explanation,
        defaultPoints: 1.0,
        images,
        preservedOmmlMap,
        sourceTitle,
        isCustom: true,
      });
      return;
    }

    const promptLines: string[] = [];
    const solutionLines: string[] = [];
    let inlineShortKey = '';
    let inSolution = false;

    for (const l of blk.lines) {
      const shortLineM = l.text.match(
        /^(?:\*{0,2})\s*(?:đáp\s+(?:án|số)|kết\s+quả|kq)\s*[:.]\s*(.+)$/i
      );
      if (shortLineM && blk.sectionHint !== 'essay') {
        const val = shortLineM[1].trim();
        if (val.length <= 40 && !inSolution) {
          inlineShortKey = val;
        } else {
          solutionLines.push(val);
        }
        continue;
      }

      if (/^(?:\*{0,2})\s*(?:lời\s+giải|hướng\s+dẫn(?:\s+giải)?|giải\s+thích)\s*[:.]/i.test(l.text)) {
        inSolution = true;
        const tail = l.text
          .replace(/^(?:\*{0,2})\s*(?:lời\s+giải|hướng\s+dẫn(?:\s+giải)?|giải\s+thích)\s*[:.]\s*/i, '')
          .trim();
        if (tail) solutionLines.push(tail);
        continue;
      }

      if (inSolution) solutionLines.push(l.text);
      else promptLines.push(l.text);
    }

    const tableShortKey =
      answerBundle.shortByNumber.get(qNum) ||
      (!anyExactShortHit ? answerBundle.shortOrdered[shortOrdinal]?.value || '' : '');
    const resolvedShortKey = inlineShortKey || tableShortKey;

    if (blk.sectionHint === 'short_answer' || (blk.sectionHint !== 'essay' && resolvedShortKey)) {
      shortOrdinal += 1;
      if (resolvedShortKey) detectedAnswerCount += 1;
      else missingAnswerCount += 1;

      const explanation =
        solutionLines.join('\n').trim() ||
        (resolvedShortKey ? `Đáp số: ${resolvedShortKey}` : '');

      const { cleanedPrompt, images } = finalizeBlockImagesAndPrompt(
        promptLines.join('\n').trim() || `Câu ${qNum}`,
        blockImages,
        [explanation]
      );

      questions.push({
        id: baseId,
        chapterId: 'de-cuong',
        chapterTitle: sourceTitle,
        type: 'short_answer',
        difficulty: 'VD' as Difficulty,
        prompt: cleanedPrompt,
        shortAnswerKey: resolvedShortKey || '0',
        shortAnswerTolerance: 0.01,
        explanation,
        defaultPoints: 0.5,
        images,
        preservedOmmlMap,
        sourceTitle,
        isCustom: true,
      });
      return;
    }

    const tableEssaySol = answerBundle.essayByNumber.get(qNum) || '';
    const fullSol = [...solutionLines, tableEssaySol].filter(Boolean).join('\n').trim();
    detectedAnswerCount += 1;

    const { cleanedPrompt, images } = finalizeBlockImagesAndPrompt(
      promptLines.join('\n').trim() || `Bài ${qNum}`,
      blockImages,
      [fullSol]
    );

    questions.push({
      id: baseId,
      chapterId: 'de-cuong',
      chapterTitle: sourceTitle,
      type: 'essay',
      difficulty: 'VD' as Difficulty,
      prompt: cleanedPrompt,
      essaySolution: fullSol,
      explanation: fullSol || 'Tự luận theo đề tải lên.',
      defaultPoints: 1.0,
      images,
      preservedOmmlMap,
      sourceTitle,
      isCustom: true,
    });
  });

  return { questions, detectedAnswerCount, missingAnswerCount };
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function decodeBase64Utf8(base64: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

export async function parseExamSourcesLocally(params: {
  sourceTitle: string;
  uploadedFiles: Array<{ name: string; mimeType: string; base64: string }>;
  pastedText?: string;
  fromPage?: number;
  toPage?: number;
}): Promise<LocalParseResult> {
  const startMs = performance.now();
  const allQuestions: Question[] = [];
  const fileSummaries: LocalSourceSummary[] = [];
  let totalDetected = 0;
  let totalMissing = 0;

  for (const file of params.uploadedFiles) {
    const lower = file.name.toLowerCase();
    try {
      let lines: ParsedLine[] = [];

      if (lower.endsWith('.docx') || file.mimeType.includes('wordprocessingml.document')) {
        const buffer = base64ToArrayBuffer(file.base64);
        lines = await parseDocxToLines(buffer);
      } else if (lower.endsWith('.pdf') || file.mimeType === 'application/pdf') {
        const buffer = base64ToArrayBuffer(file.base64);
        lines = await parsePdfToLinesLocally(buffer, params.fromPage, params.toPage);
      } else if (
        lower.endsWith('.txt') ||
        lower.endsWith('.md') ||
        file.mimeType.startsWith('text/')
      ) {
        const txt = decodeBase64Utf8(file.base64);
        lines = parsePlainTextToLines(txt);
      } else if (
        lower.endsWith('.png') ||
        lower.endsWith('.jpg') ||
        lower.endsWith('.jpeg') ||
        lower.endsWith('.webp') ||
        file.mimeType.startsWith('image/')
      ) {
        throw new Error(
          'Ảnh chụp không có văn bản thuần nên không thể đọc offline. Vui lòng chuyển sang tab "Bóc tách AI (Ảnh/Scan)".'
        );
      } else {
        throw new Error(
          `Định dạng tệp "${file.name}" chưa hỗ trợ trộn nhanh offline. Vui lòng dùng .docx, .txt hoặc PDF có lớp chữ.`
        );
      }

      const parsed = parseLinesToQuestions(lines, params.sourceTitle || file.name);
      if (parsed.questions.length === 0) {
        throw new Error(
          'Không nhận diện được cấu trúc "Câu 1: ... A. ... B. ... C. ... D. ..." trong tệp. Hãy kiểm tra định dạng đề hoặc dùng tab "Bóc tách AI (Ảnh/Scan)".'
        );
      }

      allQuestions.push(...parsed.questions);
      totalDetected += parsed.detectedAnswerCount;
      totalMissing += parsed.missingAnswerCount;
      const imgCount = parsed.questions.reduce((s, q) => s + (q.images?.length || 0), 0);
      fileSummaries.push({
        label: file.name,
        status: 'ok',
        detail: `Tách nhanh ${parsed.questions.length} câu (nhận diện đáp án ${parsed.detectedAnswerCount}/${parsed.questions.length} câu${imgCount > 0 ? `, giữ ${imgCount} hình/công thức ảnh` : ''}, 0 AI).`,
      });
    } catch (err) {
      fileSummaries.push({
        label: file.name,
        status: 'error',
        detail: err instanceof Error ? err.message : 'Lỗi đọc tệp cục bộ.',
      });
    }
  }

  const trimmedPasted = (params.pastedText || '').trim();
  if (trimmedPasted) {
    const pastedLines = parsePlainTextToLines(trimmedPasted);
    const parsed = parseLinesToQuestions(pastedLines, params.sourceTitle || 'Văn bản dán trực tiếp');
    if (parsed.questions.length === 0) {
      fileSummaries.push({
        label: 'Nội dung dán trực tiếp',
        status: 'error',
        detail:
          'Không tìm thấy câu hỏi dạng "Câu 1: ... A. ... B. ... C. ... D. ..." trong đoạn văn bản đã dán.',
      });
    } else {
      allQuestions.push(...parsed.questions);
      totalDetected += parsed.detectedAnswerCount;
      totalMissing += parsed.missingAnswerCount;
      fileSummaries.push({
        label: 'Nội dung dán trực tiếp',
        status: 'ok',
        detail: `Tách nhanh ${parsed.questions.length} câu (nhận diện đáp án ${parsed.detectedAnswerCount}/${parsed.questions.length} câu).`,
      });
    }
  }

  return {
    questions: allQuestions,
    detectedAnswerCount: totalDetected,
    missingAnswerCount: totalMissing,
    fileSummaries,
    durationMs: Math.max(1, Math.round(performance.now() - startMs)),
  };
}
