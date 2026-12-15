import temml from 'temml';
import { mml2omml } from 'mathml2omml';

export interface PreservedOleAsset {
  id: string;
  progId: string;
  binBytes: Uint8Array;
  previewBytes: Uint8Array;
  previewExt: string;
  widthPt: number;
  heightPt: number;
  dxaOrig?: string;
  dyaOrig?: string;
}

const oleAssetRegistry = new Map<string, PreservedOleAsset>();
const oleFingerprintIndex = new Map<string, string>();
let oleSeqCounter = 0;

function computeBytesFingerprint(bytes: Uint8Array): string {
  const len = bytes.byteLength;
  if (len === 0) return '0';
  let hash = 2166136261;
  const step = Math.max(1, Math.floor(len / 64));
  for (let i = 0; i < len; i += step) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 16777619);
  }
  hash ^= bytes[len - 1];
  return `${len}_${hash >>> 0}`;
}

export function registerPreservedOleAsset(params: {
  progId?: string;
  binBytes: Uint8Array;
  previewBytes: Uint8Array;
  previewExt: string;
  widthPt: number;
  heightPt: number;
  dxaOrig?: string;
  dyaOrig?: string;
}): string {
  const binFp = computeBytesFingerprint(params.binBytes);
  const imgFp = computeBytesFingerprint(params.previewBytes);
  const wPt = Number(Math.max(6, params.widthPt || 24).toFixed(2));
  const hPt = Number(Math.max(6, params.heightPt || 14).toFixed(2));
  const progId = (params.progId || 'Equation.DSMT4').trim() || 'Equation.DSMT4';
  const ext = (params.previewExt || 'wmf').toLowerCase().replace(/^\./, '');
  const fpKey = `${progId}|${binFp}|${imgFp}|${ext}|${wPt}x${hPt}`;

  const existingId = oleFingerprintIndex.get(fpKey);
  if (existingId && oleAssetRegistry.has(existingId)) {
    return existingId;
  }

  oleSeqCounter += 1;
  const id = `ole_${Date.now()}_${oleSeqCounter}`;
  oleAssetRegistry.set(id, {
    id,
    progId,
    binBytes: params.binBytes,
    previewBytes: params.previewBytes,
    previewExt: ext,
    widthPt: wPt,
    heightPt: hPt,
    dxaOrig: params.dxaOrig,
    dyaOrig: params.dyaOrig,
  });
  oleFingerprintIndex.set(fpKey, id);
  return id;
}

export function getPreservedOleAsset(id?: string): PreservedOleAsset | undefined {
  if (!id) return undefined;
  return oleAssetRegistry.get(id);
}

export function normalizeOmmlLookupKey(latex: string): string {
  return (latex || '').replace(/\s+/g, '').trim();
}

/**
 * Ensures an <m:oMath> XML fragment declares the required Word OOXML math/wordprocessing namespaces
 * and wraps standalone <m:oMathPara> if needed so it can be embedded inside any <w:p>.
 */
export function ensureOmmlNamespaces(rawXml: string): string {
  let xml = (rawXml || '').trim();
  if (!xml) return '';

  // Unwrap <m:oMathPara> into its <m:oMath> when embedding inline inside a paragraph
  if (/^<(?:m:)?oMathPara\b/i.test(xml)) {
    const innerMatch = xml.match(/<(?:m:)?oMath\b[\s\S]*<\/(?:m:)?oMath>/i);
    if (innerMatch) {
      xml = innerMatch[0];
    }
  }

  // Ensure m: namespace prefix if root tag was serialized without prefix
  if (/^<oMath\b/i.test(xml)) {
    xml = xml
      .replace(/^<oMath\b/, '<m:oMath')
      .replace(/<\/oMath>$/, '</m:oMath>');
  }

  if (!/^<m:oMath\b/i.test(xml)) return '';

  // Strip invalid attributes sometimes emitted by mathml2omml
  xml = xml.replace(/<m:sty\s+m:val="undefined"\s*\/>/g, '');
  xml = xml.replace(/<w:rPr\s*\/>\s*<w:rPr>/g, '<w:rPr>');

  const openTagEnd = xml.indexOf('>');
  if (openTagEnd === -1) return '';
  let openTag = xml.slice(0, openTagEnd);
  const rest = xml.slice(openTagEnd);

  if (!/xmlns:m=/.test(openTag)) {
    openTag += ' xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"';
  }
  if (!/xmlns:w=/.test(openTag)) {
    openTag += ' xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  }
  return `${openTag}${rest}`;
}

/**
 * Finds a balanced <tagName ...>...</tagName> span starting at startIdx.
 */
function findBalancedTagEnd(xml: string, startIdx: number, tagName: string): number {
  const openToken = `<${tagName}`;
  const closeToken = `</${tagName}>`;
  let depth = 0;
  let pos = startIdx;

  while (pos < xml.length) {
    const nextOpen = xml.indexOf(openToken, pos);
    const nextClose = xml.indexOf(closeToken, pos);
    if (nextClose === -1) return -1;

    if (nextOpen !== -1 && nextOpen < nextClose) {
      const charAfter = xml[nextOpen + openToken.length];
      if (charAfter === '>' || charAfter === ' ' || charAfter === '\t' || charAfter === '/') {
        const gtIdx = xml.indexOf('>', nextOpen);
        if (gtIdx === -1) return -1;
        if (xml[gtIdx - 1] !== '/') {
          depth += 1;
        }
        pos = gtIdx + 1;
        continue;
      }
      pos = nextOpen + openToken.length;
      continue;
    }

    depth -= 1;
    const endPos = nextClose + closeToken.length;
    if (depth <= 0) return endPos;
    pos = endPos;
  }
  return -1;
}

/**
 * Post-processes mathml2omml output so stretchy system braces ({ / [),
 * wide angle hats (\widehat), and Word OMML attributes render cleanly in Microsoft Word.
 */
function polishTemmlOmml(rawOmml: string): string {
  let out = ensureOmmlNamespaces(rawOmml);
  if (!out) return '';

  // 1. Convert Temml's <m:groupChr><m:groupChrPr><m:chr m:val="ˆ" m:pos="top"/></m:groupChrPr>
  //    into Word's native <m:acc><m:accPr><m:chr m:val="̂"/></m:accPr> for wide angle hats
  out = out.replace(
    /<m:groupChr>\s*<m:groupChrPr>\s*<m:chr\s+m:val="[ˆ\u02C6\u0302^]"\s*(?:m:pos="top"\s*)?\/>\s*<\/m:groupChrPr>([\s\S]*?)<\/m:groupChr>/g,
    '<m:acc><m:accPr><m:chr m:val="&#x0302;"/></m:accPr>$1</m:acc>'
  );

  // Native stretching arrow for vectors; keep the expression as editable math.
  out = out.replace(
    /<m:groupChrPr><m:chr m:val="→" m:pos="top"\s*\/><\/m:groupChrPr>/g,
    '<m:groupChrPr><m:chr m:val="→"/><m:pos m:val="top"/><m:vertJc m:val="bot"/></m:groupChrPr>'
  );
  out = out.replace(
    /<m:limUpp><m:e>(<m:r><m:t[^>]*>[^<]+<\/m:t><\/m:r>)<\/m:e><m:lim><m:r><m:t[^>]*>→<\/m:t><\/m:r><\/m:lim><\/m:limUpp>/g,
    '<m:acc><m:accPr><m:chr m:val="&#x20D7;"/></m:accPr><m:e>$1</m:e></m:acc>'
  );

  // 2. Wrap fenced matrices (<m:r><m:t>{</m:t></m:r><m:m>...</m:m><m:r><m:t>}</m:t></m:r>)
  //    in Word's stretchy delimiter <m:d><m:dPr><m:begChr .../><m:endChr .../></m:dPr><m:e>...</m:e></m:d>
  const openFenceRegex = /<m:r><m:t(?:\s+[^>]*)?>([{\[(|])<\/m:t><\/m:r>(?=<m:m\b)/g;
  let searchFrom = 0;
  while (searchFrom < out.length) {
    openFenceRegex.lastIndex = searchFrom;
    const m = openFenceRegex.exec(out);
    if (!m) break;

    const begChr = m[1];
    const matrixStart = m.index + m[0].length;
    const matrixEnd = findBalancedTagEnd(out, matrixStart, 'm:m');
    if (matrixEnd === -1) {
      searchFrom = matrixStart;
      continue;
    }

    const matrixXml = out.slice(matrixStart, matrixEnd);
    let endChr = '';
    let afterEnd = matrixEnd;

    const trailingCloseMatch = /^<m:r><m:t(?:\s+[^>]*)?>([}\])|]?)<\/m:t><\/m:r>/.exec(
      out.slice(matrixEnd)
    );
    if (trailingCloseMatch) {
      endChr = trailingCloseMatch[1] || '';
      afterEnd = matrixEnd + trailingCloseMatch[0].length;
    }

    const escBeg = begChr === '{' ? '{' : begChr;
    const escEnd = endChr === '}' ? '}' : endChr;
    const delimiterXml =
      `<m:d><m:dPr><m:begChr m:val="${escBeg}"/><m:endChr m:val="${escEnd}"/></m:dPr>` +
      `<m:e>${matrixXml}</m:e></m:d>`;

    out = out.slice(0, m.index) + delimiterXml + out.slice(afterEnd);
    searchFrom = m.index + delimiterXml.length;
  }

  // Remove empty trailing <m:r><m:t xml:space="preserve"></m:t></m:r>
  out = out.replace(/<m:r><m:t(?:\s+[^>]*)?><\/m:t><\/m:r>/g, '');

  return out;
}

function normalizeLatexForTemml(rawLatex: string): string {
  let expr = (rawLatex || '').trim();
  if (
    (expr.startsWith('$$') && expr.endsWith('$$')) ||
    (expr.startsWith('\\[') && expr.endsWith('\\]')) ||
    (expr.startsWith('\\(') && expr.endsWith('\\)'))
  ) {
    expr = expr.slice(2, -2).trim();
  } else if (expr.startsWith('$') && expr.endsWith('$')) {
    expr = expr.slice(1, -1).trim();
  }
  return expr
    .replace(/\\iff\b/g, '\\Leftrightarrow')
    .replace(/\\implies\b/g, '\\Rightarrow')
    .replace(/\{,\}/g, ',');
}

/**
 * Converts LaTeX into a native Word Equation (<m:oMath>) XML string using temml + mathml2omml.
 * Returns null if conversion fails so caller can fall back safely.
 */
export function latexToOmmlXml(rawLatex: string, displayMode = false): string | null {
  const cleaned = normalizeLatexForTemml(rawLatex);
  if (!cleaned) return null;

  try {
    const mathml = temml.renderToString(cleaned, {
      xml: true,
      displayMode:
        displayMode ||
        cleaned.includes('\\begin{cases}') ||
        cleaned.includes('\\begin{aligned}') ||
        cleaned.includes('\\begin{matrix}'),
      throwOnError: false,
      strict: false,
    });
    if (!mathml || mathml.includes('tml-error')) {
      return null;
    }
    const rawOmml = mml2omml(mathml);
    const polished = polishTemmlOmml(rawOmml);
    if (!polished || !/^<m:oMath\b/i.test(polished)) {
      return null;
    }
    return polished;
  } catch {
    return null;
  }
}
