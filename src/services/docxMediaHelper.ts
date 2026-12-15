import JSZip from 'jszip';

export interface DecodedMediaAsset {
  dataUrl: string;
  width: number;
  height: number;
  inline: boolean;
  inkRed?: boolean;
  inkColored?: boolean;
  inkColorKey?: string;
  inkUnderline?: boolean;
}

const SYMBOL_LATIN_MAP: Record<number, string> = {
  0x20: ' ',
  0x22: '∀',
  0x24: '∃',
  0x27: '∋',
  0x2a: '∗',
  0x2b: '+',
  0x2d: '−',
  0x2f: '/',
  0x3d: '=',
  0x40: '≅',
  0x41: 'Α',
  0x42: 'Β',
  0x43: 'Χ',
  0x44: 'Δ',
  0x45: 'Ε',
  0x46: 'Φ',
  0x47: 'Γ',
  0x48: 'Η',
  0x49: 'Ι',
  0x4a: 'ϑ',
  0x4b: 'Κ',
  0x4c: 'Λ',
  0x4d: 'Μ',
  0x4e: 'Ν',
  0x4f: 'Ο',
  0x50: 'Π',
  0x51: 'Θ',
  0x52: 'Ρ',
  0x53: 'Σ',
  0x54: 'Τ',
  0x55: 'Υ',
  0x56: 'ς',
  0x57: 'Ω',
  0x58: 'Ξ',
  0x59: 'Ψ',
  0x5a: 'Ζ',
  0x5c: '∴',
  0x5e: '⊥',
  0x60: '‾',
  0x61: 'α',
  0x62: 'β',
  0x63: 'χ',
  0x64: 'δ',
  0x65: 'ε',
  0x66: 'φ',
  0x67: 'γ',
  0x68: 'η',
  0x69: 'ι',
  0x6a: 'φ',
  0x6b: 'κ',
  0x6c: 'λ',
  0x6d: 'μ',
  0x6e: 'ν',
  0x6f: 'ο',
  0x70: 'π',
  0x71: 'θ',
  0x72: 'ρ',
  0x73: 'σ',
  0x74: 'τ',
  0x75: 'υ',
  0x76: 'ϖ',
  0x77: 'ω',
  0x78: 'ξ',
  0x79: 'ψ',
  0x7a: 'ζ',
  0x7e: '∼',
  0xa0: ' ',
  0xa1: 'ϒ',
  0xa2: '′',
  0xa3: '≤',
  0xa4: '⁄',
  0xa5: '∞',
  0xa6: 'ƒ',
  0xa7: '♣',
  0xa8: '♦',
  0xa9: '♥',
  0xaa: '♠',
  0xab: '↔',
  0xac: '←',
  0xad: '↑',
  0xae: '→',
  0xaf: '↓',
  0xb0: '°',
  0xb1: '±',
  0xb2: '″',
  0xb3: '≥',
  0xb4: '×',
  0xb5: '∝',
  0xb6: '∂',
  0xb7: '•',
  0xb8: '÷',
  0xb9: '≠',
  0xba: '≡',
  0xbb: '≈',
  0xbc: '…',
  0xbd: '│',
  0xbe: '─',
  0xbf: '↵',
  0xc0: 'ℵ',
  0xc1: 'ℑ',
  0xc2: 'ℜ',
  0xc3: '℘',
  0xc4: '⊗',
  0xc5: '⊕',
  0xc6: '∅',
  0xc7: '∩',
  0xc8: '∪',
  0xc9: '⊃',
  0xca: '⊇',
  0xcb: '⊄',
  0xcc: '⊂',
  0xcd: '⊆',
  0xce: '∈',
  0xcf: '∉',
  0xd0: '∠',
  0xd1: '∇',
  0xd2: '®',
  0xd3: '©',
  0xd4: '™',
  0xd5: '∏',
  0xd6: '√',
  0xd7: '·',
  0xd8: '¬',
  0xd9: '∧',
  0xda: '∨',
  0xdb: '⇔',
  0xdc: '⇐',
  0xdd: '⇑',
  0xde: '⇒',
  0xdf: '⇓',
  0xe0: '◊',
  0xe1: '⟨',
  0xe2: '®',
  0xe3: '©',
  0xe4: '™',
  0xe5: '∑',
  0xe6: '⎛',
  0xe7: '⎜',
  0xe8: '⎝',
  0xe9: '⎡',
  0xea: '⎢',
  0xeb: '⎣',
  0xec: '⎧',
  0xed: '⎨',
  0xee: '⎩',
  0xef: '⎪',
  0xf1: '⟩',
  0xf2: '∫',
  0xf3: '⌠',
  0xf4: '⎮',
  0xf5: '⌡',
  0xf6: '⎞',
  0xf7: '⎟',
  0xf8: '⎠',
  0xf9: '⎤',
  0xfa: '⎥',
  0xfb: '⎦',
  0xfc: '⎫',
  0xfd: '⎬',
  0xfe: '⎭',
};

const MT_EXTRA_MAP: Record<number, string> = {
  0x20: ' ',
  0x21: '→',
  0x22: '″',
  0x23: '↔',
  0x24: '′',
  0x25: '←',
  0x26: '∠',
  0x27: '′',
  0x2c: ',',
  0x2e: '.',
  0x30: '0',
  0x3a: '∶',
  0x3c: '⟨',
  0x3e: '⟩',
  0x43: '⋯',
  0x44: '⋱',
  0x46: '∍',
  0x49: '∩',
  0x4c: 'ℓ',
  0x4d: '∓',
  0x4f: '∘',
  0x50: '…',
  0x55: '∪',
  0x56: '⋮',
  0x61: '′',
  0x62: '″',
  0x63: '‴',
  0x66: '⌒',
  0x68: 'ℏ',
  0x6c: 'ℓ',
  0x6f: '∘',
  0x70: '…',
  0x76: '⋮',
  0x7b: '{',
  0x7d: '}',
  0xa0: ' ',
};

const CP1252_HIGH_MAP: Record<number, string> = {
  0x85: '…',
  0x91: '‘',
  0x92: '’',
  0x93: '“',
  0x94: '”',
  0x95: '•',
  0x96: '–',
  0x97: '—',
  0x99: '™',
};

function sanitizeControlChars(str: string): string {
  let out = '';
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code === 0x09 || code === 0x0a || code === 0x0d) {
      out += ' ';
    } else if (code >= 0x20 && code !== 0x7f) {
      out += str[i];
    }
  }
  return out;
}

export function mapSymbolFontText(input: string, fontName = '', charSet = 0): string {
  const lowerFont = sanitizeControlChars(fontName).toLowerCase();
  const isMtExtra = lowerFont.includes('mt extra');
  const isSymbolFont =
    charSet === 2 ||
    lowerFont.includes('symbol') ||
    lowerFont.includes('wingding') ||
    lowerFont.includes('webding') ||
    lowerFont.includes('euclid symbol') ||
    lowerFont.includes('euclid math');

  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) {
      if (code === 0x09 || code === 0x0a || code === 0x0d) out += ' ';
      continue;
    }
    if (code >= 0xf020 && code <= 0xf0ff) {
      const low = code & 0xff;
      out += (isMtExtra ? MT_EXTRA_MAP[low] : undefined) ?? SYMBOL_LATIN_MAP[low] ?? input[i];
    } else if (isMtExtra && code >= 0x20 && code <= 0xff) {
      out += MT_EXTRA_MAP[code] ?? SYMBOL_LATIN_MAP[code] ?? input[i];
    } else if (isSymbolFont && code >= 0x20 && code <= 0xff) {
      out += SYMBOL_LATIN_MAP[code] ?? input[i];
    } else {
      out += input[i];
    }
  }
  return out;
}

export function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function escapeXml(str: string): string {
  return sanitizeControlChars(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function colorRefToCss(view: DataView, offset: number): string {
  if (offset + 3 > view.byteLength) return '#000000';
  const r = view.getUint8(offset);
  const g = view.getUint8(offset + 1);
  const b = view.getUint8(offset + 2);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

interface GdiFont {
  kind: 'font';
  height: number;
  italic: boolean;
  bold: boolean;
  underline: boolean;
  faceName: string;
  charSet: number;
  escapement: number;
}

interface GdiPen {
  kind: 'pen';
  style: number; // 5 = NULL
  width: number;
  color: string;
}

interface GdiBrush {
  kind: 'brush';
  style: number; // 1 = NULL/HOLLOW
  color: string;
}

type GdiObject = GdiFont | GdiPen | GdiBrush;

interface GdiTransformState {
  winOrgX: number;
  winOrgY: number;
  winExtX: number;
  winExtY: number;
  hasWinExt: boolean;
  vpOrgX: number;
  vpOrgY: number;
  vpExtX: number;
  vpExtY: number;
  hasVpExt: boolean;
  // Affine 2D XFORM [m11, m12, m21, m22, dx, dy]
  world: [number, number, number, number, number, number];
}

interface GdiStrokeStyle {
  none: boolean;
  color: string;
  width: number;
  dashed: boolean;
}

interface GdiFillStyle {
  none: boolean;
  color: string;
}

type DrawCmd =
  | { type: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: GdiStrokeStyle }
  | { type: 'polyline'; pts: Array<[number, number]>; stroke: GdiStrokeStyle }
  | { type: 'polygon'; pts: Array<[number, number]>; stroke: GdiStrokeStyle; fill: GdiFillStyle }
  | { type: 'polypolygon'; polys: Array<Array<[number, number]>>; stroke: GdiStrokeStyle; fill: GdiFillStyle }
  | { type: 'polybezier'; pts: Array<[number, number]>; stroke: GdiStrokeStyle }
  | { type: 'rect'; x: number; y: number; w: number; h: number; rx?: number; ry?: number; stroke: GdiStrokeStyle; fill: GdiFillStyle }
  | { type: 'ellipse'; cx: number; cy: number; rx: number; ry: number; stroke: GdiStrokeStyle; fill: GdiFillStyle }
  | {
      type: 'text';
      x: number;
      y: number;
      text: string;
      color: string;
      bgColor?: string;
      fontCssFamily: string;
      fontSize: number;
      italic: boolean;
      bold: boolean;
      underline: boolean;
      align: 'left' | 'center' | 'right';
      baseline: 'top' | 'bottom' | 'alphabetic';
      dxAdvances?: number[];
      angleRad: number;
    }
  | {
      type: 'bitmap';
      x: number;
      y: number;
      w: number;
      h: number;
      canvas: HTMLCanvasElement;
    };

function resolveCanvasFontFamily(gdiFaceName: string): string {
  const clean = sanitizeControlChars(gdiFaceName).trim();
  const lower = clean.toLowerCase();
  if (
    !clean ||
    lower.includes('symbol') ||
    lower.includes('mt extra') ||
    lower.includes('wingding') ||
    lower.includes('webding') ||
    lower.includes('euclid')
  ) {
    return '"Cambria Math", "STIX Two Math", "Times New Roman", Times, serif';
  }
  return `"${clean.replace(/"/g, '')}", "Cambria Math", "Times New Roman", serif`;
}

function decodeWin1252String(bytes: Uint8Array, start: number, count: number): string {
  const end = Math.min(bytes.byteLength, start + count);
  let s = '';
  for (let i = start; i < end; i += 1) {
    const b = bytes[i];
    if (b === 0) break;
    if (b >= 0x80 && b <= 0x9f) {
      s += CP1252_HIGH_MAP[b] ?? String.fromCharCode(b);
    } else {
      s += String.fromCharCode(b);
    }
  }
  return s;
}

function decodeUtf16LeString(view: DataView, byteLength: number, start: number, charCount: number): string {
  let s = '';
  for (let i = 0; i < charCount && start + i * 2 + 2 <= byteLength; i += 1) {
    const ch = view.getUint16(start + i * 2, true);
    if (ch === 0) break;
    s += String.fromCharCode(ch);
  }
  return s;
}

/**
 * Decodes an uncompressed Windows DIB (BITMAPINFOHEADER + pixel bits) into an HTMLCanvasElement.
 */
function decodeDibToCanvas(bytes: Uint8Array, dibStart: number, dibSize: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (dibStart < 0 || dibSize < 40 || dibStart + 40 > bytes.byteLength) return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const headerSize = view.getUint32(dibStart, true);
  if (headerSize < 40 || dibStart + headerSize > bytes.byteLength) return null;

  const width = view.getInt32(dibStart + 4, true);
  const rawHeight = view.getInt32(dibStart + 8, true);
  const height = Math.abs(rawHeight);
  const topDown = rawHeight < 0;
  const bpp = view.getUint16(dibStart + 14, true);
  const compression = view.getUint32(dibStart + 16, true);
  const clrUsed = view.getUint32(dibStart + 32, true);

  if (width <= 0 || height <= 0 || width > 4000 || height > 4000) return null;
  if (compression !== 0 && compression !== 3) return null; // BI_RGB or BI_BITFIELDS only

  const paletteCount =
    bpp <= 8 ? (clrUsed > 0 && clrUsed <= 256 ? clrUsed : 1 << bpp) : 0;
  const paletteOffset = dibStart + headerSize;
  const bitfieldsBytes = compression === 3 ? 12 : 0;
  const pixelOffset = paletteOffset + paletteCount * 4 + bitfieldsBytes;
  if (pixelOffset >= bytes.byteLength) return null;

  const rowStride = Math.floor((bpp * width + 31) / 32) * 4;
  if (pixelOffset + rowStride * height > bytes.byteLength + rowStride) return null;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const imgData = ctx.createImageData(width, height);
  const dst = imgData.data;

  for (let y = 0; y < height; y += 1) {
    const srcRow = topDown ? y : height - 1 - y;
    const rowStart = pixelOffset + srcRow * rowStride;
    if (rowStart >= bytes.byteLength) continue;

    for (let x = 0; x < width; x += 1) {
      const dstIdx = (y * width + x) * 4;
      if (bpp === 32) {
        const p = rowStart + x * 4;
        if (p + 3 >= bytes.byteLength) break;
        dst[dstIdx] = bytes[p + 2];
        dst[dstIdx + 1] = bytes[p + 1];
        dst[dstIdx + 2] = bytes[p];
        dst[dstIdx + 3] = bytes[p + 3] === 0 ? 255 : bytes[p + 3];
      } else if (bpp === 24) {
        const p = rowStart + x * 3;
        if (p + 2 >= bytes.byteLength) break;
        dst[dstIdx] = bytes[p + 2];
        dst[dstIdx + 1] = bytes[p + 1];
        dst[dstIdx + 2] = bytes[p];
        dst[dstIdx + 3] = 255;
      } else if (bpp === 8 || bpp === 4 || bpp === 1) {
        let idx = 0;
        if (bpp === 8) {
          if (rowStart + x >= bytes.byteLength) break;
          idx = bytes[rowStart + x];
        } else if (bpp === 4) {
          const bPos = rowStart + (x >> 1);
          if (bPos >= bytes.byteLength) break;
          idx = (x & 1) === 0 ? bytes[bPos] >> 4 : bytes[bPos] & 0x0f;
        } else {
          const bPos = rowStart + (x >> 3);
          if (bPos >= bytes.byteLength) break;
          idx = (bytes[bPos] >> (7 - (x & 7))) & 1;
        }
        const palPos = paletteOffset + idx * 4;
        if (palPos + 2 < bytes.byteLength) {
          dst[dstIdx] = bytes[palPos + 2];
          dst[dstIdx + 1] = bytes[palPos + 1];
          dst[dstIdx + 2] = bytes[palPos];
          dst[dstIdx + 3] = 255;
        }
      } else if (bpp === 16) {
        const p = rowStart + x * 2;
        if (p + 1 >= bytes.byteLength) break;
        const val = view.getUint16(p, true);
        dst[dstIdx] = ((val >> 10) & 0x1f) * 8;
        dst[dstIdx + 1] = ((val >> 5) & 0x1f) * 8;
        dst[dstIdx + 2] = (val & 0x1f) * 8;
        dst[dstIdx + 3] = 255;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function getStockGdiObject(idx: number): GdiObject | null {
  switch (idx) {
    case 0x80000000: // WHITE_BRUSH
      return { kind: 'brush', style: 0, color: '#ffffff' };
    case 0x80000001: // LTGRAY_BRUSH
      return { kind: 'brush', style: 0, color: '#c0c0c0' };
    case 0x80000002: // GRAY_BRUSH
      return { kind: 'brush', style: 0, color: '#808080' };
    case 0x80000003: // DKGRAY_BRUSH
      return { kind: 'brush', style: 0, color: '#404040' };
    case 0x80000004: // BLACK_BRUSH
      return { kind: 'brush', style: 0, color: '#000000' };
    case 0x80000005: // NULL_BRUSH / HOLLOW_BRUSH
      return { kind: 'brush', style: 1, color: '#ffffff' };
    case 0x80000006: // WHITE_PEN
      return { kind: 'pen', style: 0, width: 1, color: '#ffffff' };
    case 0x80000007: // BLACK_PEN
      return { kind: 'pen', style: 0, width: 1, color: '#000000' };
    case 0x80000008: // NULL_PEN
      return { kind: 'pen', style: 5, width: 0, color: '#000000' };
    case 0x8000000a:
    case 0x8000000b:
    case 0x8000000c:
    case 0x8000000d:
    case 0x8000000e:
    case 0x80000011:
      return {
        kind: 'font',
        height: 14,
        bold: false,
        italic: false,
        underline: false,
        faceName: 'Times New Roman',
        charSet: 0,
        escapement: 0,
      };
    default:
      return null;
  }
}

function createCoordinateMapper(t: GdiTransformState): {
  pt: (x: number, y: number) => [number, number];
  scaleX: () => number;
  scaleY: () => number;
} {
  const applyWorld = (lx: number, ly: number): [number, number] => {
    const [m11, m12, m21, m22, dx, dy] = t.world;
    return [lx * m11 + ly * m21 + dx, lx * m12 + ly * m22 + dy];
  };

  const pt = (x: number, y: number): [number, number] => {
    const [wx, wy] = applyWorld(x, y);
    if (t.hasVpExt && t.hasWinExt && t.winExtX !== 0 && t.winExtY !== 0) {
      const sx = t.vpExtX / t.winExtX;
      const sy = t.vpExtY / t.winExtY;
      return [(wx - t.winOrgX) * sx + t.vpOrgX, (wy - t.winOrgY) * sy + t.vpOrgY];
    }
    return [wx, wy];
  };

  const scaleX = () => {
    const worldScale = Math.hypot(t.world[0], t.world[1]) || 1;
    if (t.hasVpExt && t.hasWinExt && t.winExtX !== 0) {
      return Math.abs(t.vpExtX / t.winExtX) * worldScale;
    }
    return worldScale;
  };

  const scaleY = () => {
    const worldScale = Math.hypot(t.world[2], t.world[3]) || 1;
    if (t.hasVpExt && t.hasWinExt && t.winExtY !== 0) {
      return Math.abs(t.vpExtY / t.winExtY) * worldScale;
    }
    return worldScale;
  };

  return { pt, scaleX, scaleY };
}

function renderDrawCommandsToPngDataUrl(
  cmds: DrawCmd[],
  headerBox: { left: number; top: number; right: number; bottom: number } | null,
  preferredW?: number,
  preferredH?: number
): DecodedMediaAsset | null {
  if (cmds.length === 0) return null;

  let measureCtx: CanvasRenderingContext2D | null = null;
  if (typeof document !== 'undefined') {
    const scratch = document.createElement('canvas');
    measureCtx = scratch.getContext('2d');
  }

  // Compute tight bounding box across all draw commands
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const track = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  for (const cmd of cmds) {
    switch (cmd.type) {
      case 'line': {
        const pad = cmd.stroke.none ? 0 : cmd.stroke.width * 0.5;
        track(cmd.x1 - pad, cmd.y1 - pad);
        track(cmd.x1 + pad, cmd.y1 + pad);
        track(cmd.x2 - pad, cmd.y2 - pad);
        track(cmd.x2 + pad, cmd.y2 + pad);
        break;
      }
      case 'polyline':
      case 'polygon':
      case 'polybezier':
        for (const [px, py] of cmd.pts) track(px, py);
        break;
      case 'polypolygon':
        for (const poly of cmd.polys) {
          for (const [px, py] of poly) track(px, py);
        }
        break;
      case 'rect':
      case 'bitmap':
        track(cmd.x, cmd.y);
        track(cmd.x + cmd.w, cmd.y + cmd.h);
        break;
      case 'ellipse':
        track(cmd.cx - cmd.rx, cmd.cy - cmd.ry);
        track(cmd.cx + cmd.rx, cmd.cy + cmd.ry);
        break;
      case 'text': {
        let textW = cmd.text.length * cmd.fontSize * 0.62;
        if (cmd.dxAdvances && cmd.dxAdvances.length > 0) {
          textW = Math.max(
            cmd.fontSize * 0.5,
            cmd.dxAdvances.reduce((s, v) => s + Math.max(0, v), 0)
          );
        } else if (measureCtx) {
          measureCtx.font = `${cmd.italic ? 'italic ' : ''}${cmd.bold ? 'bold ' : ''}${Math.max(6, cmd.fontSize)}px ${cmd.fontCssFamily}`;
          const m = measureCtx.measureText(cmd.text);
          if (m.width > 0) textW = m.width;
        }
        let leftX = cmd.x;
        let rightX = cmd.x + textW;
        if (cmd.align === 'center') {
          leftX = cmd.x - textW / 2;
          rightX = cmd.x + textW / 2;
        } else if (cmd.align === 'right') {
          leftX = cmd.x - textW;
          rightX = cmd.x;
        }
        let topY = cmd.y;
        let botY = cmd.y + cmd.fontSize * 1.1;
        if (cmd.baseline === 'alphabetic') {
          topY = cmd.y - cmd.fontSize * 0.9;
          botY = cmd.y + cmd.fontSize * 0.28;
        } else if (cmd.baseline === 'bottom') {
          topY = cmd.y - cmd.fontSize * 1.1;
          botY = cmd.y;
        }
        track(leftX, topY);
        track(rightX, botY);
        break;
      }
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;

  const drawW = Math.max(1, maxX - minX);
  const drawH = Math.max(1, maxY - minY);

  // Use header bounds when valid and consistent with actual drawn primitives
  let srcX = minX;
  let srcY = minY;
  let srcW = drawW;
  let srcH = drawH;

  if (headerBox) {
    const hLeft = Math.min(headerBox.left, headerBox.right);
    const hRight = Math.max(headerBox.left, headerBox.right);
    const hTop = Math.min(headerBox.top, headerBox.bottom);
    const hBot = Math.max(headerBox.top, headerBox.bottom);
    const hw = hRight - hLeft;
    const hh = hBot - hTop;
    const coversPrimitives =
      hw > 0 &&
      hh > 0 &&
      hLeft <= minX + drawW * 0.12 &&
      hRight >= maxX - drawW * 0.12 &&
      hTop <= minY + drawH * 0.12 &&
      hBot >= maxY - drawH * 0.12 &&
      hw <= drawW * 1.2 &&
      hh <= drawH * 1.2;

    if (coversPrimitives) {
      srcX = Math.min(hLeft, minX);
      srcY = Math.min(hTop, minY);
      srcW = Math.max(hRight, maxX) - srcX;
      srcH = Math.max(hBot, maxY) - srcY;
    }
  }

  const rawW = preferredW || Math.min(620, Math.max(18, srcW));
  const rawH = preferredH || Math.min(440, Math.max(12, (rawW * srcH) / Math.max(1, srcW)));
  // Preserve 1:1 natural Word point-to-pixel height so single-line formulas match body text cleanly
  const displayW = Math.max(12, Math.round(rawW));
  const displayH = Math.max(12, Math.round(rawH));

  // Analyze WMF/EMF ink color and underline for MathType answer detection
  const analyzeInkFlags = (): Pick<
    DecodedMediaAsset,
    'inkRed' | 'inkColored' | 'inkColorKey' | 'inkUnderline'
  > => {
    const inkColors: string[] = [];
    let hasUnderline = false;
    for (const cmd of cmds) {
      if (cmd.type === 'text') {
        if (cmd.text.trim()) inkColors.push(cmd.color.toUpperCase());
        if (cmd.underline) hasUnderline = true;
      } else if (
        (cmd.type === 'line' || cmd.type === 'polyline' || cmd.type === 'polybezier') &&
        !cmd.stroke.none
      ) {
        inkColors.push(cmd.stroke.color.toUpperCase());
      }
    }
    const isBlackOrGray = (hex: string) => {
      const m = /^#([0-9A-F]{6})$/.exec(hex);
      if (!m) return true;
      const r = parseInt(m[1].slice(0, 2), 16);
      const g = parseInt(m[1].slice(2, 4), 16);
      const b = parseInt(m[1].slice(4, 6), 16);
      return r < 88 && g < 88 && b < 88 && Math.max(r, g, b) - Math.min(r, g, b) <= 14;
    };
    const isRedHex = (hex: string) => {
      const m = /^#([0-9A-F]{6})$/.exec(hex);
      if (!m) return false;
      const r = parseInt(m[1].slice(0, 2), 16);
      const g = parseInt(m[1].slice(2, 4), 16);
      const b = parseInt(m[1].slice(4, 6), 16);
      return (r >= 145 && g <= 105 && b <= 105) || (r >= 140 && r - Math.max(g, b) >= 65);
    };
    const nonNeutral = inkColors.filter((c) => !isBlackOrGray(c));
    const allInkNonNeutral = inkColors.length > 0 && nonNeutral.length === inkColors.length;
    const dominantHex = nonNeutral[0] || '';
    const inkColored = allInkNonNeutral && Boolean(dominantHex);
    const inkRed = inkColored && nonNeutral.some(isRedHex);
    return {
      inkRed: inkRed || undefined,
      inkColored: inkColored || undefined,
      inkColorKey: inkColored ? dominantHex.replace('#', '') : undefined,
      inkUnderline: hasUnderline || undefined,
    };
  };

  const inkFlags = analyzeInkFlags();

  const hasTextCmd = cmds.some((c) => c.type === 'text' && c.text.trim().length > 0);
  const inlineHeightThreshold = hasTextCmd ? 135 : 64;

  // If browser Canvas is unavailable (e.g., SSR/Node test), fall back to sanitized SVG
  if (typeof document === 'undefined') {
    const svgParts = cmds
      .map((cmd) => {
        if (cmd.type === 'line' && !cmd.stroke.none) {
          return `<line x1="${cmd.x1.toFixed(2)}" y1="${cmd.y1.toFixed(2)}" x2="${cmd.x2.toFixed(2)}" y2="${cmd.y2.toFixed(2)}" stroke="${cmd.stroke.color}" stroke-width="${cmd.stroke.width.toFixed(2)}" />`;
        }
        if (cmd.type === 'text') {
          return `<text x="${cmd.x.toFixed(2)}" y="${cmd.y.toFixed(2)}" fill="${cmd.color}" font-size="${cmd.fontSize.toFixed(2)}">${escapeXml(cmd.text)}</text>`;
        }
        return '';
      })
      .filter(Boolean);
    const padSrc = Math.max(srcW, srcH) * 0.04;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(srcX - padSrc).toFixed(2)} ${(srcY - padSrc).toFixed(2)} ${(srcW + padSrc * 2).toFixed(2)} ${(srcH + padSrc * 2).toFixed(2)}" width="${displayW}" height="${displayH}">${svgParts.join('')}</svg>`;
    return {
      dataUrl: `data:image/svg+xml;base64,${utf8ToBase64(svg)}`,
      width: displayW,
      height: displayH,
      inline: displayH <= inlineHeightThreshold && displayW <= 420,
      ...inkFlags,
    };
  }

  const dpr = displayH <= 140 ? 9 : displayH <= 240 ? 6 : 4;
  const maxCanvasDim = 3200;
  const effectiveDpr = Math.min(dpr, maxCanvasDim / Math.max(displayW, displayH));
  const canvasW = Math.max(36, Math.round(displayW * effectiveDpr));
  const canvasH = Math.max(36, Math.round(displayH * effectiveDpr));

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const padPx = Math.max(2, Math.round(effectiveDpr * 0.75));
  const availW = Math.max(4, canvasW - padPx * 2);
  const availH = Math.max(4, canvasH - padPx * 2);
  const scale = Math.min(availW / Math.max(0.1, srcW), availH / Math.max(0.1, srcH));
  const offsetX = padPx + (availW - srcW * scale) / 2 - srcX * scale;
  const offsetY = padPx + (availH - srcH * scale) / 2 - srcY * scale;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const tx = (x: number) => x * scale + offsetX;
  const ty = (y: number) => y * scale + offsetY;
  const sw = (w: number) => Math.max(1.25 * effectiveDpr, w * scale * 1.15);

  const applyStroke = (s: GdiStrokeStyle) => {
    if (s.none) return false;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = sw(s.width);
    if (s.dashed) {
      ctx.setLineDash([4 * effectiveDpr, 3 * effectiveDpr]);
    } else {
      ctx.setLineDash([]);
    }
    return true;
  };

  for (const cmd of cmds) {
    switch (cmd.type) {
      case 'bitmap': {
        ctx.drawImage(cmd.canvas, tx(cmd.x), ty(cmd.y), cmd.w * scale, cmd.h * scale);
        break;
      }
      case 'line': {
        if (!applyStroke(cmd.stroke)) break;
        ctx.beginPath();
        ctx.moveTo(tx(cmd.x1), ty(cmd.y1));
        ctx.lineTo(tx(cmd.x2), ty(cmd.y2));
        ctx.stroke();
        break;
      }
      case 'polyline': {
        if (cmd.pts.length < 2 || !applyStroke(cmd.stroke)) break;
        ctx.beginPath();
        ctx.moveTo(tx(cmd.pts[0][0]), ty(cmd.pts[0][1]));
        for (let i = 1; i < cmd.pts.length; i += 1) {
          ctx.lineTo(tx(cmd.pts[i][0]), ty(cmd.pts[i][1]));
        }
        ctx.stroke();
        break;
      }
      case 'polygon': {
        if (cmd.pts.length < 2) break;
        ctx.beginPath();
        ctx.moveTo(tx(cmd.pts[0][0]), ty(cmd.pts[0][1]));
        for (let i = 1; i < cmd.pts.length; i += 1) {
          ctx.lineTo(tx(cmd.pts[i][0]), ty(cmd.pts[i][1]));
        }
        ctx.closePath();
        if (!cmd.fill.none) {
          ctx.fillStyle = cmd.fill.color;
          ctx.fill('evenodd');
        }
        if (applyStroke(cmd.stroke)) ctx.stroke();
        break;
      }
      case 'polypolygon': {
        if (cmd.polys.length === 0) break;
        ctx.beginPath();
        for (const poly of cmd.polys) {
          if (poly.length < 2) continue;
          ctx.moveTo(tx(poly[0][0]), ty(poly[0][1]));
          for (let i = 1; i < poly.length; i += 1) {
            ctx.lineTo(tx(poly[i][0]), ty(poly[i][1]));
          }
          ctx.closePath();
        }
        if (!cmd.fill.none) {
          ctx.fillStyle = cmd.fill.color;
          ctx.fill('evenodd');
        }
        if (applyStroke(cmd.stroke)) ctx.stroke();
        break;
      }
      case 'polybezier': {
        if (cmd.pts.length < 4 || !applyStroke(cmd.stroke)) break;
        ctx.beginPath();
        ctx.moveTo(tx(cmd.pts[0][0]), ty(cmd.pts[0][1]));
        for (let i = 1; i + 2 < cmd.pts.length; i += 3) {
          ctx.bezierCurveTo(
            tx(cmd.pts[i][0]),
            ty(cmd.pts[i][1]),
            tx(cmd.pts[i + 1][0]),
            ty(cmd.pts[i + 1][1]),
            tx(cmd.pts[i + 2][0]),
            ty(cmd.pts[i + 2][1])
          );
        }
        ctx.stroke();
        break;
      }
      case 'rect': {
        const rx = tx(cmd.x);
        const ry = ty(cmd.y);
        const rw = cmd.w * scale;
        const rh = cmd.h * scale;
        ctx.beginPath();
        if (cmd.rx && cmd.ry && typeof ctx.roundRect === 'function') {
          ctx.roundRect(rx, ry, rw, rh, Math.min(cmd.rx * scale, cmd.ry * scale));
        } else {
          ctx.rect(rx, ry, rw, rh);
        }
        if (!cmd.fill.none) {
          ctx.fillStyle = cmd.fill.color;
          ctx.fill();
        }
        if (applyStroke(cmd.stroke)) ctx.stroke();
        break;
      }
      case 'ellipse': {
        ctx.beginPath();
        ctx.ellipse(
          tx(cmd.cx),
          ty(cmd.cy),
          Math.max(0.5, cmd.rx * scale),
          Math.max(0.5, cmd.ry * scale),
          0,
          0,
          Math.PI * 2
        );
        if (!cmd.fill.none) {
          ctx.fillStyle = cmd.fill.color;
          ctx.fill();
        }
        if (applyStroke(cmd.stroke)) ctx.stroke();
        break;
      }
      case 'text': {
        const pxSize = Math.max(4, cmd.fontSize * scale);
        ctx.save();
        ctx.font = `${cmd.italic ? 'italic ' : ''}${cmd.bold ? 'bold ' : ''}${pxSize}px ${cmd.fontCssFamily}`;
        ctx.fillStyle = cmd.color;
        ctx.textAlign = cmd.align;
        ctx.textBaseline = cmd.baseline;

        const baseX = tx(cmd.x);
        const baseY = ty(cmd.y);
        if (cmd.angleRad !== 0) {
          ctx.translate(baseX, baseY);
          ctx.rotate(cmd.angleRad);
        }

        const drawX = cmd.angleRad !== 0 ? 0 : baseX;
        const drawY = cmd.angleRad !== 0 ? 0 : baseY;

        const reinforceStroke = !cmd.bold && pxSize >= 18;
        if (reinforceStroke) {
          ctx.strokeStyle = cmd.color;
          ctx.lineWidth = Math.max(0.45, pxSize * 0.018);
          ctx.lineJoin = 'round';
          ctx.setLineDash([]);
        }

        const drawPiecewiseBracketGlyph = (
          ch: string,
          gx: number,
          gy: number,
          gSize: number,
          align: CanvasTextAlign,
          baseline: CanvasTextBaseline,
          color: string
        ): boolean => {
          if (!'⎧⎨⎩⎪⎫⎬⎭⎡⎢⎣⎤⎥⎦⎛⎜⎝⎞⎟⎠⎮'.includes(ch)) return false;
          const gw = gSize * 0.5;
          let left = gx;
          if (align === 'center') left -= gw / 2;
          else if (align === 'right') left -= gw;
          let top = gy;
          if (baseline === 'alphabetic') top -= gSize * 0.86;
          else if (baseline === 'bottom') top -= gSize;
          const bot = top + gSize;
          const midY = (top + bot) / 2;
          const ext = gSize * 0.06;
          const strokeW = Math.max(1.2, gSize * 0.068);
          const isRight = '⎫⎬⎭⎤⎥⎦⎞⎟⎠'.includes(ch);
          const px = (frac: number) => (isRight ? left + gw * (1 - frac) : left + gw * frac);

          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = strokeW;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.setLineDash([]);
          ctx.beginPath();

          if (ch === '⎪' || ch === '⎢' || ch === '⎥' || ch === '⎜' || ch === '⎟' || ch === '⎮') {
            const sx = ch === '⎜' || ch === '⎟' ? px(0.42) : px(0.5);
            ctx.moveTo(sx, top - ext);
            ctx.lineTo(sx, bot + ext);
          } else if (ch === '⎧' || ch === '⎫') {
            ctx.moveTo(px(0.84), top + gSize * 0.06);
            ctx.quadraticCurveTo(px(0.5), top + gSize * 0.1, px(0.5), top + gSize * 0.42);
            ctx.lineTo(px(0.5), bot + ext);
          } else if (ch === '⎩' || ch === '⎭') {
            ctx.moveTo(px(0.5), top - ext);
            ctx.lineTo(px(0.5), bot - gSize * 0.42);
            ctx.quadraticCurveTo(px(0.5), bot - gSize * 0.1, px(0.84), bot - gSize * 0.06);
          } else if (ch === '⎨' || ch === '⎬') {
            ctx.moveTo(px(0.5), top - ext);
            ctx.lineTo(px(0.5), midY - gSize * 0.16);
            ctx.quadraticCurveTo(px(0.5), midY - gSize * 0.02, px(0.16), midY);
            ctx.quadraticCurveTo(px(0.5), midY + gSize * 0.02, px(0.5), midY + gSize * 0.16);
            ctx.lineTo(px(0.5), bot + ext);
          } else if (ch === '⎡' || ch === '⎤') {
            ctx.moveTo(px(0.85), top + gSize * 0.08);
            ctx.lineTo(px(0.5), top + gSize * 0.08);
            ctx.lineTo(px(0.5), bot + ext);
          } else if (ch === '⎣' || ch === '⎦') {
            ctx.moveTo(px(0.5), top - ext);
            ctx.lineTo(px(0.5), bot - gSize * 0.08);
            ctx.lineTo(px(0.85), bot - gSize * 0.08);
          } else if (ch === '⎛' || ch === '⎞') {
            ctx.moveTo(px(0.82), top + gSize * 0.06);
            ctx.quadraticCurveTo(px(0.42), top + gSize * 0.45, px(0.42), bot + ext);
          } else if (ch === '⎝' || ch === '⎠') {
            ctx.moveTo(px(0.42), top - ext);
            ctx.quadraticCurveTo(px(0.42), bot - gSize * 0.45, px(0.82), bot - gSize * 0.06);
          }

          ctx.stroke();
          ctx.restore();
          return true;
        };

        if (
          cmd.dxAdvances &&
          cmd.dxAdvances.length === cmd.text.length &&
          cmd.align === 'left'
        ) {
          let cursorX = drawX;
          for (let i = 0; i < cmd.text.length; i += 1) {
            const ch = cmd.text[i];
            if (!drawPiecewiseBracketGlyph(ch, cursorX, drawY, pxSize, 'left', cmd.baseline, cmd.color)) {
              ctx.fillText(ch, cursorX, drawY);
              if (reinforceStroke) {
                ctx.strokeText(ch, cursorX, drawY);
              }
            }
            cursorX += cmd.dxAdvances[i] * scale;
          }
        } else if (
          cmd.text.length === 1 &&
          drawPiecewiseBracketGlyph(cmd.text, drawX, drawY, pxSize, cmd.align, cmd.baseline, cmd.color)
        ) {
          // Drawn using crisp vector strokes to avoid missing-glyph gaps on Linux/macOS
        } else {
          ctx.fillText(cmd.text, drawX, drawY);
          if (reinforceStroke) {
            ctx.strokeText(cmd.text, drawX, drawY);
          }
        }

        if (cmd.underline) {
          const textW = ctx.measureText(cmd.text).width;
          const ulY =
            cmd.baseline === 'alphabetic'
              ? drawY + pxSize * 0.14
              : cmd.baseline === 'bottom'
                ? drawY - pxSize * 0.08
                : drawY + pxSize * 0.96;
          let ulStart = drawX;
          if (cmd.align === 'center') ulStart -= textW / 2;
          else if (cmd.align === 'right') ulStart -= textW;
          ctx.beginPath();
          ctx.strokeStyle = cmd.color;
          ctx.lineWidth = Math.max(1, pxSize * 0.065);
          ctx.setLineDash([]);
          ctx.moveTo(ulStart, ulY);
          ctx.lineTo(ulStart + textW, ulY);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
    }
  }

  ctx.restore();

  let outCanvas = canvas;
  let finalW = displayW;
  let finalH = displayH;

  if (canvasW * canvasH <= 12_000_000) {
    try {
      const imgData = ctx.getImageData(0, 0, canvasW, canvasH);
      const data = imgData.data;
      let minPxX = canvasW;
      let minPxY = canvasH;
      let maxPxX = -1;
      let maxPxY = -1;

      for (let py = 0; py < canvasH; py += 1) {
        const rowOff = py * canvasW * 4;
        for (let px = 0; px < canvasW; px += 1) {
          if (data[rowOff + px * 4 + 3] > 8) {
            if (px < minPxX) minPxX = px;
            if (px > maxPxX) maxPxX = px;
            if (py < minPxY) minPxY = py;
            if (py > maxPxY) maxPxY = py;
          }
        }
      }

      if (maxPxX >= minPxX && maxPxY >= minPxY) {
        const microPad = Math.max(2, Math.round(effectiveDpr * 0.5));
        const cropX = Math.max(0, minPxX - microPad);
        const cropY = Math.max(0, minPxY - microPad);
        const cropR = Math.min(canvasW - 1, maxPxX + microPad);
        const cropB = Math.min(canvasH - 1, maxPxY + microPad);
        const cropW = cropR - cropX + 1;
        const cropH = cropB - cropY + 1;

        if (cropW >= 8 && cropH >= 8 && (cropW < canvasW - 4 || cropH < canvasH - 4)) {
          const cropped = document.createElement('canvas');
          cropped.width = cropW;
          cropped.height = cropH;
          const cctx = cropped.getContext('2d');
          if (cctx) {
            cctx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
            outCanvas = cropped;
            finalW = Math.max(10, Math.round(cropW / effectiveDpr));
            finalH = Math.max(10, Math.round(cropH / effectiveDpr));
          }
        }
      }
    } catch {
      // Ignore pixel-read errors and keep uncropped high-DPI canvas
    }
  }

  const pngDataUrl = outCanvas.toDataURL('image/png');
  return {
    dataUrl: pngDataUrl,
    width: finalW,
    height: finalH,
    inline: finalH <= inlineHeightThreshold && finalW <= 420,
    ...inkFlags,
  };
}

/**
 * Converts a Windows Metafile (.wmf) into a crisp raster PNG data URL.
 */
export function convertWmfToPngDataUrl(
  bytes: Uint8Array,
  hintWidthPx?: number,
  hintHeightPx?: number
): DecodedMediaAsset | null {
  if (bytes.byteLength < 18) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  let offset = 0;
  let inch = 1440;
  let bboxW = 0;
  let bboxH = 0;
  let placeableHeaderBox: { left: number; top: number; right: number; bottom: number } | null = null;

  const transform: GdiTransformState = {
    winOrgX: 0,
    winOrgY: 0,
    winExtX: 0,
    winExtY: 0,
    hasWinExt: false,
    vpOrgX: 0,
    vpOrgY: 0,
    vpExtX: 0,
    vpExtY: 0,
    hasVpExt: false,
    world: [1, 0, 0, 1, 0, 0],
  };

  if (bytes.byteLength >= 22 && view.getUint32(0, true) === 0x9ac6cdd7) {
    const left = view.getInt16(6, true);
    const top = view.getInt16(8, true);
    const right = view.getInt16(10, true);
    const bottom = view.getInt16(12, true);
    inch = view.getUint16(14, true) || 1440;
    transform.winOrgX = left;
    transform.winOrgY = top;
    transform.winExtX = right - left;
    transform.winExtY = bottom - top;
    transform.hasWinExt = transform.winExtX !== 0 && transform.winExtY !== 0;
    bboxW = Math.max(1, Math.round((Math.abs(transform.winExtX) / inch) * 96));
    bboxH = Math.max(1, Math.round((Math.abs(transform.winExtY) / inch) * 96));
    if (transform.hasWinExt) {
      placeableHeaderBox = { left, top, right, bottom };
    }
    offset = 22;
  }

  if (offset + 18 > bytes.byteLength) return null;
  const headerSizeWords = view.getUint16(offset + 2, true);
  offset += Math.max(9, headerSizeWords) * 2;

  const objects: Array<GdiObject | null> = [];
  const addObject = (obj: GdiObject) => {
    const emptyIdx = objects.findIndex((o) => o === null);
    if (emptyIdx >= 0) objects[emptyIdx] = obj;
    else objects.push(obj);
  };

  let curX = 0;
  let curY = 0;
  let textColor = '#000000';
  let textAlign = 0;
  let curFont: GdiFont = {
    kind: 'font',
    height: 16,
    italic: false,
    bold: false,
    underline: false,
    faceName: 'Times New Roman',
    charSet: 0,
    escapement: 0,
  };
  let curPen: GdiPen = { kind: 'pen', style: 0, width: 1, color: '#000000' };
  let curBrush: GdiBrush = { kind: 'brush', style: 1, color: '#ffffff' };

  interface WmfSavedDc {
    transform: GdiTransformState;
    curX: number;
    curY: number;
    textColor: string;
    textAlign: number;
    curFont: GdiFont;
    curPen: GdiPen;
    curBrush: GdiBrush;
  }
  const dcStack: WmfSavedDc[] = [];

  const mapper = createCoordinateMapper(transform);
  const cmds: DrawCmd[] = [];

  const getStroke = (): GdiStrokeStyle => ({
    none: curPen.style === 5,
    color: curPen.color,
    width: Math.max(0.5, (curPen.width || 1) * Math.min(mapper.scaleX(), mapper.scaleY())),
    dashed: curPen.style >= 1 && curPen.style <= 4,
  });

  const getFill = (): GdiFillStyle => ({
    none: curBrush.style === 1,
    color: curBrush.color,
  });

  let guard = 0;
  while (offset + 6 <= bytes.byteLength && guard < 20000) {
    guard += 1;
    const rdSizeWords = view.getUint32(offset, true);
    const rdFunc = view.getUint16(offset + 4, true);
    const recBytes = rdSizeWords * 2;
    if (rdSizeWords < 3 || offset + recBytes > bytes.byteLength) break;
    if (rdFunc === 0x0000) break; // META_EOF

    const p = offset + 6;
    const recEnd = offset + recBytes;

    switch (rdFunc) {
      case 0x001e: // META_SAVEDC
        dcStack.push({
          transform: { ...transform, world: [...transform.world] as GdiTransformState['world'] },
          curX,
          curY,
          textColor,
          textAlign,
          curFont: { ...curFont },
          curPen: { ...curPen },
          curBrush: { ...curBrush },
        });
        break;
      case 0x0127: {
        // META_RESTOREDC
        const nSaved = p + 2 <= recEnd ? view.getInt16(p, true) : -1;
        const popCount = nSaved < 0 ? Math.min(dcStack.length, Math.abs(nSaved)) : 1;
        for (let k = 0; k < popCount && dcStack.length > 0; k += 1) {
          const restored = dcStack.pop();
          if (restored && k === popCount - 1) {
            Object.assign(transform, restored.transform);
            curX = restored.curX;
            curY = restored.curY;
            textColor = restored.textColor;
            textAlign = restored.textAlign;
            curFont = restored.curFont;
            curPen = restored.curPen;
            curBrush = restored.curBrush;
          }
        }
        break;
      }
      case 0x020b: // META_SETWINDOWORG
        if (p + 4 <= recEnd) {
          transform.winOrgY = view.getInt16(p, true);
          transform.winOrgX = view.getInt16(p + 2, true);
        }
        break;
      case 0x020c: // META_SETWINDOWEXT
        if (p + 4 <= recEnd) {
          transform.winExtY = view.getInt16(p, true);
          transform.winExtX = view.getInt16(p + 2, true);
          transform.hasWinExt = transform.winExtX !== 0 && transform.winExtY !== 0;
        }
        break;
      case 0x020d: // META_SETVIEWPORTORG
        if (p + 4 <= recEnd) {
          transform.vpOrgY = view.getInt16(p, true);
          transform.vpOrgX = view.getInt16(p + 2, true);
        }
        break;
      case 0x020e: // META_SETVIEWPORTEXT
        if (p + 4 <= recEnd) {
          transform.vpExtY = view.getInt16(p, true);
          transform.vpExtX = view.getInt16(p + 2, true);
          transform.hasVpExt = transform.vpExtX !== 0 && transform.vpExtY !== 0;
        }
        break;
      case 0x020f: // META_OFFSETWINDOWORG
        if (p + 4 <= recEnd) {
          transform.winOrgY += view.getInt16(p, true);
          transform.winOrgX += view.getInt16(p + 2, true);
        }
        break;
      case 0x0211: // META_OFFSETVIEWPORTORG
        if (p + 4 <= recEnd) {
          transform.vpOrgY += view.getInt16(p, true);
          transform.vpOrgX += view.getInt16(p + 2, true);
        }
        break;
      case 0x0410: // META_SCALEWINDOWEXT
        if (p + 8 <= recEnd) {
          const yDen = view.getInt16(p, true) || 1;
          const yNum = view.getInt16(p + 2, true);
          const xDen = view.getInt16(p + 4, true) || 1;
          const xNum = view.getInt16(p + 6, true);
          transform.winExtY = (transform.winExtY * yNum) / yDen;
          transform.winExtX = (transform.winExtX * xNum) / xDen;
        }
        break;
      case 0x0412: // META_SCALEVIEWPORTEXT
        if (p + 8 <= recEnd) {
          const yDen = view.getInt16(p, true) || 1;
          const yNum = view.getInt16(p + 2, true);
          const xDen = view.getInt16(p + 4, true) || 1;
          const xNum = view.getInt16(p + 6, true);
          transform.vpExtY = (transform.vpExtY * yNum) / yDen;
          transform.vpExtX = (transform.vpExtX * xNum) / xDen;
        }
        break;
      case 0x0209: // META_SETTEXTCOLOR
        if (p + 4 <= recEnd) textColor = colorRefToCss(view, p);
        break;
      case 0x012e: // META_SETTEXTALIGN
        if (p + 2 <= recEnd) textAlign = view.getUint16(p, true);
        break;
      case 0x02fa: // META_CREATEPENINDIRECT
        if (p + 10 <= recEnd) {
          const style = view.getUint16(p, true);
          const widthX = Math.abs(view.getInt16(p + 2, true));
          const color = colorRefToCss(view, p + 6);
          addObject({ kind: 'pen', style, width: widthX || 1, color });
        }
        break;
      case 0x02fc: // META_CREATEBRUSHINDIRECT
        if (p + 8 <= recEnd) {
          const style = view.getUint16(p, true);
          const color = colorRefToCss(view, p + 2);
          addObject({ kind: 'brush', style, color });
        }
        break;
      case 0x02fb: // META_CREATEFONTINDIRECT
        if (p + 18 <= recEnd) {
          const lfHeight = Math.abs(view.getInt16(p, true)) || 14;
          const lfEscapement = view.getInt16(p + 4, true);
          const lfWeight = view.getInt16(p + 8, true);
          const lfItalic = bytes[p + 10] !== 0;
          const lfUnderline = bytes[p + 11] !== 0;
          const lfCharSet = bytes[p + 13];
          const faceLen = Math.min(32, recEnd - (p + 18));
          const faceName = sanitizeControlChars(decodeWin1252String(bytes, p + 18, faceLen)) || 'Times New Roman';
          addObject({
            kind: 'font',
            height: lfHeight,
            bold: lfWeight >= 600,
            italic: lfItalic,
            underline: lfUnderline,
            faceName,
            charSet: lfCharSet,
            escapement: lfEscapement,
          });
        }
        break;
      case 0x00f7: // META_CREATEPALETTE
      case 0x01f9: // META_CREATEPATTERNBRUSH
      case 0x06ff: // META_CREATEREGION
        addObject({ kind: 'brush', style: 1, color: '#ffffff' });
        break;
      case 0x012d: // META_SELECTOBJECT
        if (p + 2 <= recEnd) {
          const idx = view.getUint16(p, true);
          const obj = objects[idx];
          if (obj) {
            if (obj.kind === 'font') curFont = obj;
            else if (obj.kind === 'pen') curPen = obj;
            else if (obj.kind === 'brush') curBrush = obj;
          }
        }
        break;
      case 0x01f0: // META_DELETEOBJECT
        if (p + 2 <= recEnd) {
          const idx = view.getUint16(p, true);
          if (idx >= 0 && idx < objects.length) objects[idx] = null;
        }
        break;
      case 0x0214: // META_MOVETO
        if (p + 4 <= recEnd) {
          curY = view.getInt16(p, true);
          curX = view.getInt16(p + 2, true);
        }
        break;
      case 0x0213: // META_LINETO
        if (p + 4 <= recEnd) {
          const ny = view.getInt16(p, true);
          const nx = view.getInt16(p + 2, true);
          const [x1, y1] = mapper.pt(curX, curY);
          const [x2, y2] = mapper.pt(nx, ny);
          cmds.push({ type: 'line', x1, y1, x2, y2, stroke: getStroke() });
          curX = nx;
          curY = ny;
        }
        break;
      case 0x0324: // META_POLYGON
      case 0x0325: // META_POLYLINE
        if (p + 2 <= recEnd) {
          const cnt = view.getInt16(p, true);
          const pts: Array<[number, number]> = [];
          for (let i = 0; i < cnt && p + 2 + (i + 1) * 4 <= recEnd; i += 1) {
            const px = view.getInt16(p + 2 + i * 4, true);
            const py = view.getInt16(p + 2 + i * 4 + 2, true);
            pts.push(mapper.pt(px, py));
          }
          if (pts.length >= 2) {
            if (rdFunc === 0x0324) {
              cmds.push({ type: 'polygon', pts, stroke: getStroke(), fill: getFill() });
            } else {
              cmds.push({ type: 'polyline', pts, stroke: getStroke() });
            }
          }
        }
        break;
      case 0x0538: // META_POLYPOLYGON
        if (p + 2 <= recEnd) {
          const polyCount = view.getUint16(p, true);
          if (polyCount > 0 && p + 2 + polyCount * 2 <= recEnd) {
            const counts: number[] = [];
            for (let k = 0; k < polyCount; k += 1) {
              counts.push(view.getUint16(p + 2 + k * 2, true));
            }
            let ptOff = p + 2 + polyCount * 2;
            const polys: Array<Array<[number, number]>> = [];
            for (const c of counts) {
              const poly: Array<[number, number]> = [];
              for (let i = 0; i < c && ptOff + 4 <= recEnd; i += 1) {
                const px = view.getInt16(ptOff, true);
                const py = view.getInt16(ptOff + 2, true);
                poly.push(mapper.pt(px, py));
                ptOff += 4;
              }
              if (poly.length >= 2) polys.push(poly);
            }
            if (polys.length > 0) {
              cmds.push({ type: 'polypolygon', polys, stroke: getStroke(), fill: getFill() });
            }
          }
        }
        break;
      case 0x041b: // META_RECTANGLE
        if (p + 8 <= recEnd) {
          const bottom = view.getInt16(p, true);
          const right = view.getInt16(p + 2, true);
          const top = view.getInt16(p + 4, true);
          const left = view.getInt16(p + 6, true);
          const [x1, y1] = mapper.pt(left, top);
          const [x2, y2] = mapper.pt(right, bottom);
          cmds.push({
            type: 'rect',
            x: Math.min(x1, x2),
            y: Math.min(y1, y2),
            w: Math.abs(x2 - x1),
            h: Math.abs(y2 - y1),
            stroke: getStroke(),
            fill: getFill(),
          });
        }
        break;
      case 0x061c: // META_ROUNDRECT
        if (p + 12 <= recEnd) {
          const ellH = Math.abs(view.getInt16(p, true)) * mapper.scaleY();
          const ellW = Math.abs(view.getInt16(p + 2, true)) * mapper.scaleX();
          const bottom = view.getInt16(p + 4, true);
          const right = view.getInt16(p + 6, true);
          const top = view.getInt16(p + 8, true);
          const left = view.getInt16(p + 10, true);
          const [x1, y1] = mapper.pt(left, top);
          const [x2, y2] = mapper.pt(right, bottom);
          cmds.push({
            type: 'rect',
            x: Math.min(x1, x2),
            y: Math.min(y1, y2),
            w: Math.abs(x2 - x1),
            h: Math.abs(y2 - y1),
            rx: ellW / 2,
            ry: ellH / 2,
            stroke: getStroke(),
            fill: getFill(),
          });
        }
        break;
      case 0x0418: // META_ELLIPSE
        if (p + 8 <= recEnd) {
          const bottom = view.getInt16(p, true);
          const right = view.getInt16(p + 2, true);
          const top = view.getInt16(p + 4, true);
          const left = view.getInt16(p + 6, true);
          const [x1, y1] = mapper.pt(left, top);
          const [x2, y2] = mapper.pt(right, bottom);
          cmds.push({
            type: 'ellipse',
            cx: (x1 + x2) / 2,
            cy: (y1 + y2) / 2,
            rx: Math.abs(x2 - x1) / 2,
            ry: Math.abs(y2 - y1) / 2,
            stroke: getStroke(),
            fill: getFill(),
          });
        }
        break;
      case 0x0b41: // META_DIBSTRETCHBLT
      case 0x0f43: {
        // META_STRETCHDIB
        const isStretchDib = rdFunc === 0x0f43;
        const headerFields = isStretchDib ? 22 : 20;
        if (p + headerFields + 40 <= recEnd) {
          const destH = view.getInt16(p + (isStretchDib ? 14 : 12), true);
          const destW = view.getInt16(p + (isStretchDib ? 16 : 14), true);
          const destY = view.getInt16(p + (isStretchDib ? 18 : 16), true);
          const destX = view.getInt16(p + (isStretchDib ? 20 : 18), true);
          const dibStart = p + headerFields;
          const dibCanvas = decodeDibToCanvas(bytes, dibStart, recEnd - dibStart);
          if (dibCanvas) {
            const [x1, y1] = mapper.pt(destX, destY);
            const [x2, y2] = mapper.pt(destX + destW, destY + destH);
            cmds.push({
              type: 'bitmap',
              x: Math.min(x1, x2),
              y: Math.min(y1, y2),
              w: Math.max(1, Math.abs(x2 - x1)),
              h: Math.max(1, Math.abs(y2 - y1)),
              canvas: dibCanvas,
            });
          }
        }
        break;
      }
      case 0x0521: // META_TEXTOUT
        if (p + 2 <= recEnd) {
          const len = view.getUint16(p, true);
          const padded = len + (len % 2);
          if (p + 2 + padded + 4 <= recEnd) {
            const rawStr = decodeWin1252String(bytes, p + 2, len);
            const ty = view.getInt16(p + 2 + padded, true);
            const tx = view.getInt16(p + 2 + padded + 2, true);
            const mapped = mapSymbolFontText(rawStr, curFont.faceName, curFont.charSet);
            if (mapped) {
              const [dx, dy] = mapper.pt(tx, ty);
              cmds.push({
                type: 'text',
                x: dx,
                y: dy,
                text: mapped,
                color: textColor,
                fontCssFamily: resolveCanvasFontFamily(curFont.faceName),
                fontSize: Math.max(6, curFont.height * mapper.scaleY()),
                italic: curFont.italic,
                bold: curFont.bold,
                underline: curFont.underline,
                align: (textAlign & 6) === 6 ? 'center' : (textAlign & 2) === 2 ? 'right' : 'left',
                baseline: (textAlign & 24) === 24 ? 'alphabetic' : (textAlign & 8) ? 'bottom' : 'top',
                angleRad: -(curFont.escapement / 10) * (Math.PI / 180),
              });
            }
          }
        }
        break;
      case 0x0a32: // META_EXTTEXTOUT
        if (p + 8 <= recEnd) {
          const ty = view.getInt16(p, true);
          const tx = view.getInt16(p + 2, true);
          const len = view.getUint16(p + 4, true);
          const fwOpts = view.getUint16(p + 6, true);
          const rectOffset = (fwOpts & 0x06) !== 0 ? 8 : 0;
          const strStart = p + 8 + rectOffset;
          if (len > 0 && strStart < recEnd) {
            const availLen = Math.min(len, recEnd - strStart);
            const rawStr = decodeWin1252String(bytes, strStart, availLen);
            const mapped = mapSymbolFontText(rawStr, curFont.faceName, curFont.charSet);
            if (mapped) {
              const paddedLen = availLen + (availLen % 2);
              const dxOff = strStart + paddedLen;
              let dxAdvances: number[] | undefined;
              if (
                mapped.length === rawStr.length &&
                dxOff + len * 2 <= recEnd
              ) {
                const advances: number[] = [];
                let ok = true;
                for (let i = 0; i < len; i += 1) {
                  const adv = view.getInt16(dxOff + i * 2, true) * mapper.scaleX();
                  if (!Number.isFinite(adv) || adv < -curFont.height * 4 || adv > curFont.height * 12) {
                    ok = false;
                    break;
                  }
                  advances.push(adv);
                }
                if (ok) dxAdvances = advances;
              }

              const useCurPos = (textAlign & 1) !== 0;
              const [dx, dy] = mapper.pt(useCurPos ? curX : tx, useCurPos ? curY : ty);
              cmds.push({
                type: 'text',
                x: dx,
                y: dy,
                text: mapped,
                color: textColor,
                fontCssFamily: resolveCanvasFontFamily(curFont.faceName),
                fontSize: Math.max(6, curFont.height * mapper.scaleY()),
                italic: curFont.italic,
                bold: curFont.bold,
                underline: curFont.underline,
                align: (textAlign & 6) === 6 ? 'center' : (textAlign & 2) === 2 ? 'right' : 'left',
                baseline: (textAlign & 24) === 24 ? 'alphabetic' : (textAlign & 8) ? 'bottom' : 'top',
                dxAdvances,
                angleRad: -(curFont.escapement / 10) * (Math.PI / 180),
              });
            }
          }
        }
        break;
      default:
        break;
    }

    offset += recBytes;
  }

  let headerBoxMapped: { left: number; top: number; right: number; bottom: number } | null = null;
  if (placeableHeaderBox) {
    const [hl, ht] = mapper.pt(placeableHeaderBox.left, placeableHeaderBox.top);
    const [hr, hb] = mapper.pt(placeableHeaderBox.right, placeableHeaderBox.bottom);
    headerBoxMapped = { left: hl, top: ht, right: hr, bottom: hb };
  }

  return renderDrawCommandsToPngDataUrl(
    cmds,
    headerBoxMapped,
    hintWidthPx || (bboxW > 0 ? bboxW : undefined),
    hintHeightPx || (bboxH > 0 ? bboxH : undefined)
  );
}

/**
 * Converts a Windows Enhanced Metafile (.emf) into a crisp raster PNG data URL.
 */
export function convertEmfToPngDataUrl(
  bytes: Uint8Array,
  hintWidthPx?: number,
  hintHeightPx?: number
): DecodedMediaAsset | null {
  if (bytes.byteLength < 88) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 1) return null; // EMR_HEADER

  const boundsLeft = view.getInt32(8, true);
  const boundsTop = view.getInt32(12, true);
  const boundsRight = view.getInt32(16, true);
  const boundsBottom = view.getInt32(20, true);

  // rclFrame in 0.01 millimeters -> exact 96dpi pixel estimate
  const frameLeft = view.getInt32(24, true);
  const frameTop = view.getInt32(28, true);
  const frameRight = view.getInt32(32, true);
  const frameBottom = view.getInt32(36, true);
  const frameWpx =
    frameRight > frameLeft ? Math.round(((frameRight - frameLeft) / 2540) * 96) : 0;
  const frameHpx =
    frameBottom > frameTop ? Math.round(((frameBottom - frameTop) / 2540) * 96) : 0;

  const headerSize = view.getUint32(4, true);
  if (headerSize < 80 || headerSize > bytes.byteLength) return null;

  let offset = headerSize;
  const objects = new Map<number, GdiObject>();
  const transform: GdiTransformState = {
    winOrgX: 0,
    winOrgY: 0,
    winExtX: 0,
    winExtY: 0,
    hasWinExt: false,
    vpOrgX: 0,
    vpOrgY: 0,
    vpExtX: 0,
    vpExtY: 0,
    hasVpExt: false,
    world: [1, 0, 0, 1, 0, 0],
  };

  let curX = 0;
  let curY = 0;
  let textColor = '#000000';
  let textAlign = 0;
  let curFont: GdiFont = {
    kind: 'font',
    height: 16,
    italic: false,
    bold: false,
    underline: false,
    faceName: 'Times New Roman',
    charSet: 0,
    escapement: 0,
  };
  let curPen: GdiPen = { kind: 'pen', style: 0, width: 1, color: '#000000' };
  let curBrush: GdiBrush = { kind: 'brush', style: 1, color: '#ffffff' };

  interface EmfSavedDc {
    transform: GdiTransformState;
    curX: number;
    curY: number;
    textColor: string;
    textAlign: number;
    curFont: GdiFont;
    curPen: GdiPen;
    curBrush: GdiBrush;
  }
  const dcStack: EmfSavedDc[] = [];
  const mapper = createCoordinateMapper(transform);
  const cmds: DrawCmd[] = [];

  const getStroke = (): GdiStrokeStyle => ({
    none: curPen.style === 5,
    color: curPen.color,
    width: Math.max(0.5, (curPen.width || 1) * Math.min(mapper.scaleX(), mapper.scaleY())),
    dashed: curPen.style >= 1 && curPen.style <= 4,
  });

  const getFill = (): GdiFillStyle => ({
    none: curBrush.style === 1,
    color: curBrush.color,
  });

  const readPolyPoints = (start: number, cnt: number, is16: boolean, recEnd: number): Array<[number, number]> => {
    const stride = is16 ? 4 : 8;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < cnt && start + (i + 1) * stride <= recEnd; i += 1) {
      const px = is16 ? view.getInt16(start + i * 4, true) : view.getInt32(start + i * 8, true);
      const py = is16 ? view.getInt16(start + i * 4 + 2, true) : view.getInt32(start + i * 8 + 4, true);
      pts.push(mapper.pt(px, py));
    }
    return pts;
  };

  let guard = 0;
  while (offset + 8 <= bytes.byteLength && guard < 20000) {
    guard += 1;
    const iType = view.getUint32(offset, true);
    const nSize = view.getUint32(offset + 4, true);
    if (nSize < 8 || offset + nSize > bytes.byteLength) break;
    if (iType === 14) break; // EMR_EOF

    const p = offset + 8;
    const recEnd = offset + nSize;

    switch (iType) {
      case 9: // EMR_SETWINDOWEXTEX
        if (p + 8 <= recEnd) {
          transform.winExtX = view.getInt32(p, true);
          transform.winExtY = view.getInt32(p + 4, true);
          transform.hasWinExt = transform.winExtX !== 0 && transform.winExtY !== 0;
        }
        break;
      case 10: // EMR_SETWINDOWORGEX
        if (p + 8 <= recEnd) {
          transform.winOrgX = view.getInt32(p, true);
          transform.winOrgY = view.getInt32(p + 4, true);
        }
        break;
      case 11: // EMR_SETVIEWPORTEXTEX
        if (p + 8 <= recEnd) {
          transform.vpExtX = view.getInt32(p, true);
          transform.vpExtY = view.getInt32(p + 4, true);
          transform.hasVpExt = transform.vpExtX !== 0 && transform.vpExtY !== 0;
        }
        break;
      case 12: // EMR_SETVIEWPORTORGEX
        if (p + 8 <= recEnd) {
          transform.vpOrgX = view.getInt32(p, true);
          transform.vpOrgY = view.getInt32(p + 4, true);
        }
        break;
      case 33: // EMR_SAVEDC
        dcStack.push({
          transform: { ...transform, world: [...transform.world] as GdiTransformState['world'] },
          curX,
          curY,
          textColor,
          textAlign,
          curFont: { ...curFont },
          curPen: { ...curPen },
          curBrush: { ...curBrush },
        });
        break;
      case 34: {
        // EMR_RESTOREDC
        const rel = p + 4 <= recEnd ? view.getInt32(p, true) : -1;
        const popCount = rel < 0 ? Math.min(dcStack.length, Math.abs(rel)) : 1;
        for (let k = 0; k < popCount && dcStack.length > 0; k += 1) {
          const restored = dcStack.pop();
          if (restored && k === popCount - 1) {
            Object.assign(transform, restored.transform);
            curX = restored.curX;
            curY = restored.curY;
            textColor = restored.textColor;
            textAlign = restored.textAlign;
            curFont = restored.curFont;
            curPen = restored.curPen;
            curBrush = restored.curBrush;
          }
        }
        break;
      }
      case 35: // EMR_SETWORLDTRANSFORM
        if (p + 24 <= recEnd) {
          transform.world = [
            view.getFloat32(p, true),
            view.getFloat32(p + 4, true),
            view.getFloat32(p + 8, true),
            view.getFloat32(p + 12, true),
            view.getFloat32(p + 16, true),
            view.getFloat32(p + 20, true),
          ];
        }
        break;
      case 36: // EMR_MODIFYWORLDTRANSFORM
        if (p + 28 <= recEnd) {
          const xf: [number, number, number, number, number, number] = [
            view.getFloat32(p, true),
            view.getFloat32(p + 4, true),
            view.getFloat32(p + 8, true),
            view.getFloat32(p + 12, true),
            view.getFloat32(p + 16, true),
            view.getFloat32(p + 20, true),
          ];
          const mode = view.getUint32(p + 24, true);
          if (mode === 1) {
            // MWT_IDENTITY
            transform.world = [1, 0, 0, 1, 0, 0];
          } else if (mode === 2) {
            // MWT_LEFTMULTIPLY: xf * world
            const w = transform.world;
            transform.world = [
              xf[0] * w[0] + xf[1] * w[2],
              xf[0] * w[1] + xf[1] * w[3],
              xf[2] * w[0] + xf[3] * w[2],
              xf[2] * w[1] + xf[3] * w[3],
              xf[4] * w[0] + xf[5] * w[2] + w[4],
              xf[4] * w[1] + xf[5] * w[3] + w[5],
            ];
          } else if (mode === 3) {
            // MWT_RIGHTMULTIPLY: world * xf
            const w = transform.world;
            transform.world = [
              w[0] * xf[0] + w[1] * xf[2],
              w[0] * xf[1] + w[1] * xf[3],
              w[2] * xf[0] + w[3] * xf[2],
              w[2] * xf[1] + w[3] * xf[3],
              w[4] * xf[0] + w[5] * xf[2] + xf[4],
              w[4] * xf[1] + w[5] * xf[3] + xf[5],
            ];
          } else if (mode === 4) {
            // MWT_SET
            transform.world = xf;
          }
        }
        break;
      case 24: // EMR_SETTEXTCOLOR
        if (p + 4 <= recEnd) textColor = colorRefToCss(view, p);
        break;
      case 22: // EMR_SETTEXTALIGN
        if (p + 4 <= recEnd) textAlign = view.getUint32(p, true);
        break;
      case 38: // EMR_CREATEPEN
        if (p + 20 <= recEnd) {
          const ihPen = view.getUint32(p, true);
          const style = view.getUint32(p + 4, true) & 0x0f;
          const width = Math.abs(view.getInt32(p + 8, true)) || 1;
          const color = colorRefToCss(view, p + 16);
          objects.set(ihPen, { kind: 'pen', style, width, color });
        }
        break;
      case 95: // EMR_EXTCREATEPEN (exact MS-EMF offsets: elpPenStyle at p+20, elpWidth at p+24, elpColor at p+32)
        if (p + 40 <= recEnd) {
          const ihPen = view.getUint32(p, true);
          const elpStyle = view.getUint32(p + 20, true);
          const style = elpStyle & 0x0f;
          const width = Math.abs(view.getUint32(p + 24, true)) || 1;
          const color = colorRefToCss(view, p + 32);
          objects.set(ihPen, { kind: 'pen', style, width, color });
        }
        break;
      case 39: // EMR_CREATEBRUSHINDIRECT
        if (p + 16 <= recEnd) {
          const ihBrush = view.getUint32(p, true);
          const style = view.getUint32(p + 4, true);
          const color = colorRefToCss(view, p + 8);
          objects.set(ihBrush, { kind: 'brush', style, color });
        }
        break;
      case 82: // EMR_EXTCREATEFONTINDIRECTW
        if (p + 92 <= recEnd) {
          const ihFont = view.getUint32(p, true);
          const height = Math.abs(view.getInt32(p + 4, true)) || 14;
          const escapement = view.getInt32(p + 12, true);
          const weight = view.getInt32(p + 20, true);
          const italic = bytes[p + 24] !== 0;
          const underline = bytes[p + 25] !== 0;
          const charSet = bytes[p + 27];
          const faceName = sanitizeControlChars(decodeUtf16LeString(view, bytes.byteLength, p + 32, 32)) || 'Times New Roman';
          objects.set(ihFont, {
            kind: 'font',
            height,
            bold: weight >= 600,
            italic,
            underline,
            faceName,
            charSet,
            escapement,
          });
        }
        break;
      case 37: // EMR_SELECTOBJECT
        if (p + 4 <= recEnd) {
          const ih = view.getUint32(p, true);
          const obj = (ih & 0x80000000) !== 0 ? getStockGdiObject(ih) : objects.get(ih);
          if (obj) {
            if (obj.kind === 'font') curFont = obj;
            else if (obj.kind === 'pen') curPen = obj;
            else if (obj.kind === 'brush') curBrush = obj;
          }
        }
        break;
      case 40: // EMR_DELETEOBJECT
        if (p + 4 <= recEnd) {
          objects.delete(view.getUint32(p, true));
        }
        break;
      case 27: // EMR_MOVETOEX
        if (p + 8 <= recEnd) {
          curX = view.getInt32(p, true);
          curY = view.getInt32(p + 4, true);
        }
        break;
      case 54: // EMR_LINETO
        if (p + 8 <= recEnd) {
          const nx = view.getInt32(p, true);
          const ny = view.getInt32(p + 4, true);
          const [x1, y1] = mapper.pt(curX, curY);
          const [x2, y2] = mapper.pt(nx, ny);
          cmds.push({ type: 'line', x1, y1, x2, y2, stroke: getStroke() });
          curX = nx;
          curY = ny;
        }
        break;
      case 2: // EMR_POLYBEZIER
      case 85: {
        // EMR_POLYBEZIER16
        if (p + 20 <= recEnd) {
          const cnt = view.getUint32(p + 16, true);
          const pts = readPolyPoints(p + 20, cnt, iType === 85, recEnd);
          if (pts.length >= 4) {
            cmds.push({ type: 'polybezier', pts, stroke: getStroke() });
          }
        }
        break;
      }
      case 5: // EMR_POLYBEZIERTO
      case 88: {
        // EMR_POLYBEZIERTO16
        if (p + 20 <= recEnd) {
          const cnt = view.getUint32(p + 16, true);
          const startPt = mapper.pt(curX, curY);
          const rest = readPolyPoints(p + 20, cnt, iType === 88, recEnd);
          if (rest.length >= 3) {
            cmds.push({ type: 'polybezier', pts: [startPt, ...rest], stroke: getStroke() });
            const is16 = iType === 88;
            const lastOff = p + 20 + (rest.length - 1) * (is16 ? 4 : 8);
            curX = is16 ? view.getInt16(lastOff, true) : view.getInt32(lastOff, true);
            curY = is16 ? view.getInt16(lastOff + 2, true) : view.getInt32(lastOff + 4, true);
          }
        }
        break;
      }
      case 3: // EMR_POLYGON
      case 4: // EMR_POLYLINE
      case 86: // EMR_POLYGON16
      case 87: // EMR_POLYLINE16
        if (p + 20 <= recEnd) {
          const cnt = view.getUint32(p + 16, true);
          const is16 = iType === 86 || iType === 87;
          const pts = readPolyPoints(p + 20, cnt, is16, recEnd);
          if (pts.length >= 2) {
            if (iType === 3 || iType === 86) {
              cmds.push({ type: 'polygon', pts, stroke: getStroke(), fill: getFill() });
            } else {
              cmds.push({ type: 'polyline', pts, stroke: getStroke() });
            }
          }
        }
        break;
      case 6: // EMR_POLYLINETO
      case 89: {
        // EMR_POLYLINETO16
        if (p + 20 <= recEnd) {
          const cnt = view.getUint32(p + 16, true);
          const is16 = iType === 89;
          const startPt = mapper.pt(curX, curY);
          const rest = readPolyPoints(p + 20, cnt, is16, recEnd);
          if (rest.length >= 1) {
            cmds.push({ type: 'polyline', pts: [startPt, ...rest], stroke: getStroke() });
            const lastOff = p + 20 + (rest.length - 1) * (is16 ? 4 : 8);
            curX = is16 ? view.getInt16(lastOff, true) : view.getInt32(lastOff, true);
            curY = is16 ? view.getInt16(lastOff + 2, true) : view.getInt32(lastOff + 4, true);
          }
        }
        break;
      }
      case 7: // EMR_POLYPOLYLINE
      case 8: // EMR_POLYPOLYGON
      case 90: // EMR_POLYPOLYLINE16
      case 91: {
        // EMR_POLYPOLYGON16
        if (p + 24 <= recEnd) {
          const numPolys = view.getUint32(p + 16, true);
          const is16 = iType === 90 || iType === 91;
          const isPolygon = iType === 8 || iType === 91;
          const countsOff = p + 24;
          if (numPolys > 0 && countsOff + numPolys * 4 <= recEnd) {
            const counts: number[] = [];
            for (let k = 0; k < numPolys; k += 1) {
              counts.push(view.getUint32(countsOff + k * 4, true));
            }
            let ptOff = countsOff + numPolys * 4;
            const stride = is16 ? 4 : 8;
            const polys: Array<Array<[number, number]>> = [];
            for (const c of counts) {
              const poly = readPolyPoints(ptOff, c, is16, recEnd);
              ptOff += c * stride;
              if (poly.length >= 2) {
                if (isPolygon) polys.push(poly);
                else cmds.push({ type: 'polyline', pts: poly, stroke: getStroke() });
              }
            }
            if (isPolygon && polys.length > 0) {
              cmds.push({ type: 'polypolygon', polys, stroke: getStroke(), fill: getFill() });
            }
          }
        }
        break;
      }
      case 43: // EMR_RECTANGLE
        if (p + 16 <= recEnd) {
          const left = view.getInt32(p, true);
          const top = view.getInt32(p + 4, true);
          const right = view.getInt32(p + 8, true);
          const bottom = view.getInt32(p + 12, true);
          const [x1, y1] = mapper.pt(left, top);
          const [x2, y2] = mapper.pt(right, bottom);
          cmds.push({
            type: 'rect',
            x: Math.min(x1, x2),
            y: Math.min(y1, y2),
            w: Math.abs(x2 - x1),
            h: Math.abs(y2 - y1),
            stroke: getStroke(),
            fill: getFill(),
          });
        }
        break;
      case 44: // EMR_ROUNDRECT
        if (p + 24 <= recEnd) {
          const left = view.getInt32(p, true);
          const top = view.getInt32(p + 4, true);
          const right = view.getInt32(p + 8, true);
          const bottom = view.getInt32(p + 12, true);
          const ellW = Math.abs(view.getInt32(p + 16, true)) * mapper.scaleX();
          const ellH = Math.abs(view.getInt32(p + 20, true)) * mapper.scaleY();
          const [x1, y1] = mapper.pt(left, top);
          const [x2, y2] = mapper.pt(right, bottom);
          cmds.push({
            type: 'rect',
            x: Math.min(x1, x2),
            y: Math.min(y1, y2),
            w: Math.abs(x2 - x1),
            h: Math.abs(y2 - y1),
            rx: ellW / 2,
            ry: ellH / 2,
            stroke: getStroke(),
            fill: getFill(),
          });
        }
        break;
      case 42: // EMR_ELLIPSE
        if (p + 16 <= recEnd) {
          const left = view.getInt32(p, true);
          const top = view.getInt32(p + 4, true);
          const right = view.getInt32(p + 8, true);
          const bottom = view.getInt32(p + 12, true);
          const [x1, y1] = mapper.pt(left, top);
          const [x2, y2] = mapper.pt(right, bottom);
          cmds.push({
            type: 'ellipse',
            cx: (x1 + x2) / 2,
            cy: (y1 + y2) / 2,
            rx: Math.abs(x2 - x1) / 2,
            ry: Math.abs(y2 - y1) / 2,
            stroke: getStroke(),
            fill: getFill(),
          });
        }
        break;
      case 76: {
        // EMR_BITBLT
        if (p + 92 <= recEnd) {
          const destX = view.getInt32(p + 16, true);
          const destY = view.getInt32(p + 20, true);
          const destW = view.getInt32(p + 24, true);
          const destH = view.getInt32(p + 28, true);
          const offBmiSrc = view.getUint32(p + 76, true);
          const cbBmiSrc = view.getUint32(p + 80, true);
          const cbBitsSrc = view.getUint32(p + 88, true);
          if (cbBmiSrc >= 40 && cbBitsSrc > 0 && offBmiSrc > 0) {
            const dibStart = offset + offBmiSrc;
            const dibCanvas = decodeDibToCanvas(bytes, dibStart, recEnd - dibStart);
            if (dibCanvas) {
              const [x1, y1] = mapper.pt(destX, destY);
              const [x2, y2] = mapper.pt(destX + destW, destY + destH);
              cmds.push({
                type: 'bitmap',
                x: Math.min(x1, x2),
                y: Math.min(y1, y2),
                w: Math.max(1, Math.abs(x2 - x1)),
                h: Math.max(1, Math.abs(y2 - y1)),
                canvas: dibCanvas,
              });
            }
          }
        }
        break;
      }
      case 81: {
        // EMR_STRETCHDIBITS
        if (p + 72 <= recEnd) {
          const destX = view.getInt32(p + 16, true);
          const destY = view.getInt32(p + 20, true);
          const destW = view.getInt32(p + 64, true);
          const destH = view.getInt32(p + 68, true);
          const offBmiSrc = view.getUint32(p + 40, true);
          const cbBmiSrc = view.getUint32(p + 44, true);
          const cbBitsSrc = view.getUint32(p + 52, true);
          if (cbBmiSrc >= 40 && cbBitsSrc > 0 && offBmiSrc > 0) {
            const dibStart = offset + offBmiSrc;
            const dibCanvas = decodeDibToCanvas(bytes, dibStart, recEnd - dibStart);
            if (dibCanvas) {
              const [x1, y1] = mapper.pt(destX, destY);
              const [x2, y2] = mapper.pt(destX + destW, destY + destH);
              cmds.push({
                type: 'bitmap',
                x: Math.min(x1, x2),
                y: Math.min(y1, y2),
                w: Math.max(1, Math.abs(x2 - x1)),
                h: Math.max(1, Math.abs(y2 - y1)),
                canvas: dibCanvas,
              });
            }
          }
        }
        break;
      }
      case 83: // EMR_EXTTEXTOUTA
      case 84: // EMR_EXTTEXTOUTW
        if (p + 68 <= recEnd) {
          const tx = view.getInt32(p + 28, true);
          const ty = view.getInt32(p + 32, true);
          const nChars = view.getUint32(p + 36, true);
          const offString = view.getUint32(p + 40, true);
          const fOptions = view.getUint32(p + 44, true);
          const offDx = view.getUint32(p + 64, true);
          const strStart = offset + offString;
          // Skip ETO_GLYPH_INDEX (0x10) only if string has non-Unicode glyph IDs
          const isGlyphIdx = (fOptions & 0x10) !== 0;
          if (!isGlyphIdx && nChars > 0 && strStart >= offset && strStart < recEnd) {
            const rawStr =
              iType === 84
                ? decodeUtf16LeString(view, bytes.byteLength, strStart, nChars)
                : decodeWin1252String(bytes, strStart, nChars);
            const mapped = mapSymbolFontText(rawStr, curFont.faceName, curFont.charSet);
            if (mapped) {
              let dxAdvances: number[] | undefined;
              const dxStart = offset + offDx;
              if (
                offDx > 0 &&
                mapped.length === rawStr.length &&
                dxStart >= offset &&
                dxStart + nChars * 4 <= recEnd
              ) {
                const advances: number[] = [];
                let ok = true;
                for (let i = 0; i < nChars; i += 1) {
                  const adv = view.getInt32(dxStart + i * 4, true) * mapper.scaleX();
                  if (!Number.isFinite(adv) || adv < -curFont.height * 4 || adv > curFont.height * 12) {
                    ok = false;
                    break;
                  }
                  advances.push(adv);
                }
                if (ok) dxAdvances = advances;
              }

              const useCurPos = (textAlign & 1) !== 0;
              const [dx, dy] = mapper.pt(useCurPos ? curX : tx, useCurPos ? curY : ty);
              cmds.push({
                type: 'text',
                x: dx,
                y: dy,
                text: mapped,
                color: textColor,
                fontCssFamily: resolveCanvasFontFamily(curFont.faceName),
                fontSize: Math.max(6, curFont.height * mapper.scaleY()),
                italic: curFont.italic,
                bold: curFont.bold,
                underline: curFont.underline,
                align: (textAlign & 6) === 6 ? 'center' : (textAlign & 2) === 2 ? 'right' : 'left',
                baseline: (textAlign & 24) === 24 ? 'alphabetic' : (textAlign & 8) ? 'bottom' : 'top',
                dxAdvances,
                angleRad: -(curFont.escapement / 10) * (Math.PI / 180),
              });
            }
          }
        }
        break;
      default:
        break;
    }

    offset += nSize;
  }

  const hasHeaderBounds = boundsRight > boundsLeft && boundsBottom > boundsTop;
  const emfHeaderBox = hasHeaderBounds
    ? { left: boundsLeft, top: boundsTop, right: boundsRight, bottom: boundsBottom }
    : null;

  const rendered = renderDrawCommandsToPngDataUrl(
    cmds,
    emfHeaderBox,
    hintWidthPx || (frameWpx > 0 ? frameWpx : undefined),
    hintHeightPx || (frameHpx > 0 ? frameHpx : undefined)
  );
  if (rendered) return rendered;

  // Fallback for EMF+ / dual-comment records containing embedded PNG or JPEG payload
  const embedded = extractEmbeddedRasterFromEmf(bytes, hintWidthPx || frameWpx, hintHeightPx || frameHpx);
  return embedded;
}

function extractEmbeddedRasterFromEmf(
  bytes: Uint8Array,
  hintWidthPx?: number,
  hintHeightPx?: number
): DecodedMediaAsset | null {
  // Search for PNG signature: 89 50 4E 47 0D 0A 1A 0A
  for (let i = 0; i + 16 < bytes.byteLength; i += 1) {
    if (
      bytes[i] === 0x89 &&
      bytes[i + 1] === 0x50 &&
      bytes[i + 2] === 0x4e &&
      bytes[i + 3] === 0x47 &&
      bytes[i + 4] === 0x0d &&
      bytes[i + 5] === 0x0a &&
      bytes[i + 6] === 0x1a &&
      bytes[i + 7] === 0x0a
    ) {
      // Find IEND chunk (49 45 4E 44 AE 42 60 82)
      let endIdx = bytes.byteLength;
      for (let j = i + 8; j + 8 <= bytes.byteLength; j += 1) {
        if (
          bytes[j] === 0x49 &&
          bytes[j + 1] === 0x45 &&
          bytes[j + 2] === 0x4e &&
          bytes[j + 3] === 0x44 &&
          bytes[j + 4] === 0xae &&
          bytes[j + 5] === 0x42 &&
          bytes[j + 6] === 0x60 &&
          bytes[j + 7] === 0x82
        ) {
          endIdx = j + 8;
          break;
        }
      }
      const slice = bytes.subarray(i, endIdx);
      const w = Math.max(24, Math.round(hintWidthPx || 220));
      const h = Math.max(16, Math.round(hintHeightPx || 140));
      return {
        dataUrl: `data:image/png;base64,${uint8ToBase64(slice)}`,
        width: w,
        height: h,
        inline: h <= 64 && w <= 420,
      };
    }
  }
  return null;
}

// Legacy aliases preserved for compatibility
export const convertWmfToSvgDataUrl = convertWmfToPngDataUrl;
export const convertEmfToSvgDataUrl = convertEmfToPngDataUrl;

async function compressRasterDataUrl(
  rawDataUrl: string,
  mimeType: string,
  byteSize: number,
  hintWidthPx?: number,
  hintHeightPx?: number
): Promise<DecodedMediaAsset> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const naturalW = img.naturalWidth || hintWidthPx || 240;
      const naturalH = img.naturalHeight || hintHeightPx || 120;
      const displayW = Math.round(hintWidthPx || naturalW);
      const displayH = Math.round(hintHeightPx || naturalH);
      const isInline = displayH <= 64 && displayW <= 420;

      // Keep crisp small images untouched if already compact (and not SVG needing PNG conversion)
      if (
        !mimeType.includes('svg') &&
        byteSize <= 48 * 1024 &&
        naturalW <= 900 &&
        naturalH <= 900
      ) {
        resolve({
          dataUrl: rawDataUrl,
          width: displayW,
          height: displayH,
          inline: isInline,
        });
        return;
      }

      try {
        const maxDim = mimeType.includes('svg') ? 960 : 820;
        const scale = mimeType.includes('svg')
          ? Math.min(2, maxDim / Math.max(naturalW, naturalH))
          : Math.min(1, maxDim / Math.max(naturalW, naturalH));
        const targetW = Math.max(1, Math.round(naturalW * scale));
        const targetH = Math.max(1, Math.round(naturalH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            dataUrl: rawDataUrl,
            width: displayW,
            height: displayH,
            inline: isInline,
          });
          return;
        }
        if (!mimeType.includes('svg') && !mimeType.includes('png')) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetW, targetH);
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outMime =
          mimeType.includes('svg') || (mimeType.includes('png') && byteSize < 180 * 1024)
            ? 'image/png'
            : 'image/jpeg';
        const compressed = canvas.toDataURL(outMime, 0.86);
        resolve({
          dataUrl:
            mimeType.includes('svg') || compressed.length < rawDataUrl.length
              ? compressed
              : rawDataUrl,
          width: displayW,
          height: displayH,
          inline: isInline,
        });
      } catch {
        resolve({
          dataUrl: rawDataUrl,
          width: displayW,
          height: displayH,
          inline: isInline,
        });
      }
    };
    img.onerror = () => {
      resolve({
        dataUrl: rawDataUrl,
        width: Math.round(hintWidthPx || 180),
        height: Math.round(hintHeightPx || 90),
        inline: (hintHeightPx || 90) <= 64,
      });
    };
    img.src = rawDataUrl;
  });
}

export async function decodeWordMediaEntry(
  zip: JSZip,
  targetPath: string,
  hintWidthPx?: number,
  hintHeightPx?: number
): Promise<DecodedMediaAsset | null> {
  const normalizedPath = targetPath.replace(/^\/+/, '');
  const candidatePath = normalizedPath.startsWith('word/')
    ? normalizedPath
    : `word/${normalizedPath.replace(/^\.\.\//, '')}`;

  const entry = zip.file(candidatePath) || zip.file(normalizedPath);
  if (!entry) return null;

  const bytes = await entry.async('uint8array');
  if (!bytes || bytes.byteLength === 0) return null;

  const lower = candidatePath.toLowerCase();

  if (lower.endsWith('.wmf')) {
    return convertWmfToPngDataUrl(bytes, hintWidthPx, hintHeightPx);
  }
  if (lower.endsWith('.emf')) {
    return convertEmfToPngDataUrl(bytes, hintWidthPx, hintHeightPx);
  }
  if (lower.endsWith('.svg')) {
    const svgText = sanitizeControlChars(new TextDecoder('utf-8').decode(bytes));
    const rawSvgDataUrl = `data:image/svg+xml;base64,${utf8ToBase64(svgText)}`;
    return compressRasterDataUrl(rawSvgDataUrl, 'image/svg+xml', bytes.byteLength, hintWidthPx, hintHeightPx);
  }

  let mime = 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) mime = 'image/jpeg';
  else if (lower.endsWith('.gif')) mime = 'image/gif';
  else if (lower.endsWith('.webp')) mime = 'image/webp';
  else if (lower.endsWith('.bmp')) mime = 'image/bmp';

  const rawDataUrl = `data:${mime};base64,${uint8ToBase64(bytes)}`;
  return compressRasterDataUrl(rawDataUrl, mime, bytes.byteLength, hintWidthPx, hintHeightPx);
}

function xmlAttr(el: Element | null, localName: string): string {
  if (!el) return '';
  for (let i = 0; i < el.attributes.length; i += 1) {
    const a = el.attributes[i];
    if (a.localName === localName || a.name === localName || a.name.endsWith(`:${localName}`)) {
      return a.value;
    }
  }
  return '';
}

function xmlChild(el: Element | null, localName: string): Element | null {
  if (!el) return null;
  for (let i = 0; i < el.children.length; i += 1) {
    if (el.children[i].localName === localName) return el.children[i];
  }
  return null;
}

function xmlChildren(el: Element | null, localName: string): Element[] {
  if (!el) return [];
  const out: Element[] = [];
  for (let i = 0; i < el.children.length; i += 1) {
    if (el.children[i].localName === localName) out.push(el.children[i]);
  }
  return out;
}

function parseCssLenToPx(raw: string): number | null {
  const m = raw.trim().match(/^(-?\d+(?:\.\d+)?)(pt|in|cm|mm|px|emu)?$/i);
  if (!m) return null;
  const val = parseFloat(m[1]);
  if (!Number.isFinite(val)) return null;
  const unit = (m[2] || 'pt').toLowerCase();
  if (unit === 'px') return val;
  if (unit === 'pt') return val * (96 / 72);
  if (unit === 'in') return val * 96;
  if (unit === 'cm') return (val / 2.54) * 96;
  if (unit === 'mm') return (val / 25.4) * 96;
  if (unit === 'emu') return val / 9525;
  return val;
}

function parseVmlCssBox(styleStr: string): {
  left: number;
  top: number;
  width: number;
  height: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
} {
  const box = { left: 0, top: 0, width: 0, height: 0, rotation: 0, flipH: false, flipV: false };
  for (const part of styleStr.split(';')) {
    const idx = part.indexOf(':');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim().toLowerCase();
    const val = part.slice(idx + 1).trim();
    if (key === 'left' || key === 'margin-left') {
      const n = parseCssLenToPx(val);
      if (n !== null) box.left = n;
    } else if (key === 'top' || key === 'margin-top') {
      const n = parseCssLenToPx(val);
      if (n !== null) box.top = n;
    } else if (key === 'width') {
      const n = parseCssLenToPx(val);
      if (n !== null) box.width = n;
    } else if (key === 'height') {
      const n = parseCssLenToPx(val);
      if (n !== null) box.height = n;
    } else if (key === 'rotation') {
      const n = parseFloat(val);
      if (Number.isFinite(n)) box.rotation = n;
    } else if (key === 'flip') {
      box.flipH = val.includes('x');
      box.flipV = val.includes('y');
    }
  }
  return box;
}

function normalizeVmlColor(raw: string, fallback: string): string {
  const s = raw.trim();
  if (!s) return fallback;
  const clean = s.split(' ')[0].trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean}`;
  if (/^#[0-9a-fA-F]{3,8}$/.test(clean) || /^[a-zA-Z]+$/.test(clean)) return clean;
  return fallback;
}

function escapeSvgXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function convertVmlPathToSvg(
  pathStr: string,
  sx: number,
  sy: number,
  ox: number,
  oy: number
): string {
  const tokens = pathStr.match(/[a-zA-Z]+|-?\d+(?:\.\d+)?/g);
  if (!tokens) return '';
  const cmds: string[] = [];
  let i = 0;
  let cmd = '';
  const px = (n: number) => ((n - ox) * sx).toFixed(2);
  const py = (n: number) => ((n - oy) * sy).toFixed(2);

  while (i < tokens.length) {
    if (/^[a-zA-Z]+$/.test(tokens[i])) {
      cmd = tokens[i];
      i += 1;
      if (cmd === 'x') cmds.push('Z');
      else if (cmd === 'e') break;
      continue;
    }
    if (cmd === 'm' || cmd === 'l') {
      if (i + 1 < tokens.length) {
        const x = parseFloat(tokens[i]);
        const y = parseFloat(tokens[i + 1]);
        cmds.push(`${cmd === 'm' ? 'M' : 'L'}${px(x)} ${py(y)}`);
        i += 2;
      } else break;
    } else if (cmd === 'c') {
      if (i + 5 < tokens.length) {
        const x1 = parseFloat(tokens[i]);
        const y1 = parseFloat(tokens[i + 1]);
        const x2 = parseFloat(tokens[i + 2]);
        const y2 = parseFloat(tokens[i + 3]);
        const x = parseFloat(tokens[i + 4]);
        const y = parseFloat(tokens[i + 5]);
        cmds.push(`C${px(x1)} ${py(y1)} ${px(x2)} ${py(y2)} ${px(x)} ${py(y)}`);
        i += 6;
      } else break;
    } else {
      i += 1;
    }
  }
  return cmds.join(' ');
}

function extractTextboxPlainText(el: Element): string {
  const parts: string[] = [];
  const walk = (node: Element) => {
    if (node.localName === 'p') {
      let line = '';
      const walkP = (n: Element) => {
        if (n.localName === 't') line += n.textContent || '';
        for (let k = 0; k < n.children.length; k += 1) walkP(n.children[k]);
      };
      walkP(node);
      if (line.trim()) parts.push(line.trim());
      return;
    }
    for (let k = 0; k < node.children.length; k += 1) walk(node.children[k]);
  };
  walk(el);
  return parts.join(' ').trim();
}

/**
 * Renders pure Word vector geometry diagrams (VML <w:pict> shapes or DrawingML <wpg:wgp>/<wps:wsp>)
 * into a crisp SVG data URL when no raster bitmap is present.
 * Returns null if no geometric vector primitives exist (e.g. standalone plain textboxes).
 */
export function renderWordVectorContainerToSvgDataUrl(containerEl: Element): DecodedMediaAsset | null {
  const svgParts: string[] = [];
  let geometryCount = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const trackPt = (x: number, y: number, pad = 2) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x - pad < minX) minX = x - pad;
    if (y - pad < minY) minY = y - pad;
    if (x + pad > maxX) maxX = x + pad;
    if (y + pad > maxY) maxY = y + pad;
  };

  // --- Path A: VML vector shapes (<v:group>, <v:line>, <v:oval>, <v:rect>, <v:polyline>, <v:shape>) ---
  const walkVml = (
    el: Element,
    ox: number,
    oy: number,
    sx: number,
    sy: number
  ) => {
    const tag = el.localName;
    if (tag === 'group') {
      const box = parseVmlCssBox(xmlAttr(el, 'style'));
      const gX = ox + box.left * sx;
      const gY = oy + box.top * sy;
      const gW = (box.width || 200) * sx;
      const gH = (box.height || 160) * sy;
      const coParts = (xmlAttr(el, 'coordorigin') || '0,0').split(',').map((v) => parseFloat(v.trim()) || 0);
      const csParts = (xmlAttr(el, 'coordsize') || `${gW},${gH}`).split(',').map((v) => parseFloat(v.trim()) || 1);
      const nextSx = gW / (csParts[0] || 1);
      const nextSy = gH / (csParts[1] || 1);
      for (let i = 0; i < el.children.length; i += 1) {
        walkVml(el.children[i], gX - (coParts[0] || 0) * nextSx, gY - (coParts[1] || 0) * nextSy, nextSx, nextSy);
      }
      return;
    }

    const isVmlShape =
      tag === 'line' ||
      tag === 'oval' ||
      tag === 'rect' ||
      tag === 'roundrect' ||
      tag === 'polyline' ||
      tag === 'shape';

    if (isVmlShape) {
      const strokedAttr = xmlAttr(el, 'stroked').toLowerCase();
      const filledAttr = xmlAttr(el, 'filled').toLowerCase();
      const strokeEl = xmlChild(el, 'stroke');
      const fillEl = xmlChild(el, 'fill');
      const strokeOn =
        strokedAttr !== 'f' &&
        strokedAttr !== 'false' &&
        xmlAttr(strokeEl, 'on').toLowerCase() !== 'f';
      const fillOn =
        tag !== 'line' &&
        tag !== 'polyline' &&
        filledAttr !== 'f' &&
        filledAttr !== 'false' &&
        xmlAttr(fillEl, 'on').toLowerCase() !== 'f';
      const strokeColor = normalizeVmlColor(xmlAttr(el, 'strokecolor') || xmlAttr(strokeEl, 'color'), '#111827');
      const fillColor = fillOn ? normalizeVmlColor(xmlAttr(el, 'fillcolor') || xmlAttr(fillEl, 'color'), 'none') : 'none';
      const weightPx = parseCssLenToPx(xmlAttr(el, 'strokeweight') || xmlAttr(strokeEl, 'weight') || '0.75pt') ?? 1;
      const dash = (xmlAttr(strokeEl, 'dashstyle') || '').toLowerCase();
      const dashAttr = dash && dash !== 'solid' ? ' stroke-dasharray="5 3"' : '';
      const strokeAttr = strokeOn ? `stroke="${escapeSvgXml(strokeColor)}" stroke-width="${Math.max(0.8, weightPx).toFixed(2)}"${dashAttr}` : 'stroke="none"';
      const fillAttr = `fill="${escapeSvgXml(fillOn ? fillColor : 'none')}"`;

      if (tag === 'line') {
        const f = (xmlAttr(el, 'from') || '0,0').split(',');
        const t = (xmlAttr(el, 'to') || '0,0').split(',');
        const x1 = ox + (parseCssLenToPx(f[0] || '0') ?? (parseFloat(f[0]) || 0)) * sx;
        const y1 = oy + (parseCssLenToPx(f[1] || '0') ?? (parseFloat(f[1]) || 0)) * sy;
        const x2 = ox + (parseCssLenToPx(t[0] || '0') ?? (parseFloat(t[0]) || 0)) * sx;
        const y2 = oy + (parseCssLenToPx(t[1] || '0') ?? (parseFloat(t[1]) || 0)) * sy;
        trackPt(x1, y1, weightPx + 2);
        trackPt(x2, y2, weightPx + 2);
        svgParts.push(`<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" ${strokeAttr} stroke-linecap="round"/>`);
        geometryCount += 1;
        return;
      }

      if (tag === 'polyline') {
        const rawPts = (xmlAttr(el, 'points') || '').trim().split(/[\s,]+/).map((v) => parseCssLenToPx(v) ?? parseFloat(v));
        const pts: string[] = [];
        for (let k = 0; k + 1 < rawPts.length; k += 2) {
          if (!Number.isFinite(rawPts[k]) || !Number.isFinite(rawPts[k + 1])) continue;
          const x = ox + rawPts[k] * sx;
          const y = oy + rawPts[k + 1] * sy;
          trackPt(x, y, weightPx + 2);
          pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
        }
        if (pts.length >= 2) {
          svgParts.push(`<polyline points="${pts.join(' ')}" ${strokeAttr} fill="none" stroke-linejoin="round"/>`);
          geometryCount += 1;
        }
        return;
      }

      const box = parseVmlCssBox(xmlAttr(el, 'style'));
      const x = ox + box.left * sx;
      const y = oy + box.top * sy;
      const w = Math.max(1, box.width * sx);
      const h = Math.max(1, box.height * sy);

      if (tag === 'oval') {
        trackPt(x, y, weightPx + 2);
        trackPt(x + w, y + h, weightPx + 2);
        svgParts.push(`<ellipse cx="${(x + w / 2).toFixed(2)}" cy="${(y + h / 2).toFixed(2)}" rx="${(w / 2).toFixed(2)}" ry="${(h / 2).toFixed(2)}" ${strokeAttr} ${fillAttr}/>`);
        geometryCount += 1;
      } else if (tag === 'rect' || tag === 'roundrect') {
        const tb = xmlChild(el, 'textbox');
        const tbText = tb ? extractTextboxPlainText(tb) : '';
        if (strokeOn || (fillOn && fillColor !== 'none' && fillColor.toLowerCase() !== 'white' && fillColor.toLowerCase() !== '#ffffff')) {
          trackPt(x, y, weightPx + 2);
          trackPt(x + w, y + h, weightPx + 2);
          const rx = tag === 'roundrect' ? Math.min(w, h) * 0.15 : 0;
          svgParts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${rx.toFixed(2)}" ${strokeAttr} ${fillAttr}/>`);
          geometryCount += 1;
        }
        if (tbText && geometryCount > 0) {
          trackPt(x, y, 2);
          trackPt(x + w, y + h, 2);
          svgParts.push(`<text x="${(x + w / 2).toFixed(2)}" y="${(y + h / 2 + 4).toFixed(2)}" font-family="Times New Roman, serif" font-size="13" text-anchor="middle" fill="#111827">${escapeSvgXml(tbText)}</text>`);
        }
      } else if (tag === 'shape') {
        const pathRaw = xmlAttr(el, 'path') || xmlAttr(xmlChild(el, 'path'), 'v');
        const tb = xmlChild(el, 'textbox');
        const tbText = tb ? extractTextboxPlainText(tb) : '';
        if (pathRaw) {
          const coParts = (xmlAttr(el, 'coordorigin') || '0,0').split(',').map((v) => parseFloat(v.trim()) || 0);
          const csParts = (xmlAttr(el, 'coordsize') || '1000,1000').split(',').map((v) => parseFloat(v.trim()) || 1000);
          const psx = w / (csParts[0] || 1000);
          const psy = h / (csParts[1] || 1000);
          const d = convertVmlPathToSvg(pathRaw, psx, psy, coParts[0] || 0, coParts[1] || 0);
          if (d) {
            trackPt(x, y, weightPx + 2);
            trackPt(x + w, y + h, weightPx + 2);
            svgParts.push(`<g transform="translate(${x.toFixed(2)},${y.toFixed(2)})"><path d="${d}" ${strokeAttr} ${fillAttr}/></g>`);
            geometryCount += 1;
          }
        }
        if (tbText && (geometryCount > 0 || strokeOn)) {
          trackPt(x, y, 2);
          trackPt(x + w, y + h, 2);
          svgParts.push(`<text x="${(x + w / 2).toFixed(2)}" y="${(y + h / 2 + 4).toFixed(2)}" font-family="Times New Roman, serif" font-size="13" text-anchor="middle" fill="#111827">${escapeSvgXml(tbText)}</text>`);
        }
      }
      return;
    }

    for (let i = 0; i < el.children.length; i += 1) {
      walkVml(el.children[i], ox, oy, sx, sy);
    }
  };

  // --- Path B: DrawingML vector shapes (<wpg:wgp>, <wpc:wpc>, <wps:wsp>) ---
  const readDmlColor = (parent: Element | null, fallback: string): string => {
    if (!parent) return fallback;
    const solid = xmlChild(parent, 'solidFill');
    if (!solid) return fallback;
    const srgb = xmlChild(solid, 'srgbClr');
    if (srgb) {
      const v = xmlAttr(srgb, 'val');
      if (/^[0-9a-fA-F]{6}$/.test(v)) return `#${v}`;
    }
    return fallback;
  };

  const readXfrm = (el: Element) => {
    const spPr = xmlChild(el, 'spPr') || xmlChild(el, 'grpSpPr');
    const xfrm = xmlChild(spPr, 'xfrm') || xmlChild(el, 'xfrm');
    if (!xfrm) return null;
    const off = xmlChild(xfrm, 'off');
    const ext = xmlChild(xfrm, 'ext');
    const chOff = xmlChild(xfrm, 'chOff');
    const chExt = xmlChild(xfrm, 'chExt');
    const x = (parseFloat(xmlAttr(off, 'x')) || 0) / 9525;
    const y = (parseFloat(xmlAttr(off, 'y')) || 0) / 9525;
    const w = (parseFloat(xmlAttr(ext, 'cx')) || 0) / 9525;
    const h = (parseFloat(xmlAttr(ext, 'cy')) || 0) / 9525;
    const cx = (parseFloat(xmlAttr(chOff, 'x')) || 0) / 9525;
    const cy = (parseFloat(xmlAttr(chOff, 'y')) || 0) / 9525;
    const cw = (parseFloat(xmlAttr(chExt, 'cx')) || 0) / 9525;
    const ch = (parseFloat(xmlAttr(chExt, 'cy')) || 0) / 9525;
    return {
      x,
      y,
      w,
      h,
      cx,
      cy,
      cw,
      ch,
      flipH: xmlAttr(xfrm, 'flipH') === '1',
      flipV: xmlAttr(xfrm, 'flipV') === '1',
    };
  };

  const walkDml = (el: Element, ox: number, oy: number, sx: number, sy: number) => {
    const tag = el.localName;
    if (tag === 'wgp' || tag === 'wpc') {
      const xf = readXfrm(el);
      let nextOx = ox;
      let nextOy = oy;
      let nextSx = sx;
      let nextSy = sy;
      if (xf && xf.w > 0 && xf.h > 0) {
        const gx = ox + xf.x * sx;
        const gy = oy + xf.y * sy;
        const gw = xf.w * sx;
        const gh = xf.h * sy;
        if (xf.cw > 0 && xf.ch > 0) {
          nextSx = gw / xf.cw;
          nextSy = gh / xf.ch;
          nextOx = gx - xf.cx * nextSx;
          nextOy = gy - xf.cy * nextSy;
        } else {
          nextOx = gx;
          nextOy = gy;
        }
      }
      for (let i = 0; i < el.children.length; i += 1) {
        walkDml(el.children[i], nextOx, nextOy, nextSx, nextSy);
      }
      return;
    }

    if (tag === 'wsp') {
      const xf = readXfrm(el);
      const spPr = xmlChild(el, 'spPr');
      if (xf && spPr) {
        const x = ox + xf.x * sx;
        const y = oy + xf.y * sy;
        const w = xf.w * sx;
        const h = xf.h * sy;
        const ln = xmlChild(spPr, 'ln');
        const lnNoFill = Boolean(xmlChild(ln, 'noFill'));
        const lnColor = readDmlColor(ln, '#111827');
        const lnWidthPx = Math.max(0.8, (parseFloat(xmlAttr(ln, 'w')) || 9525) / 9525);
        const lnDash = xmlAttr(xmlChild(ln, 'prstDash'), 'val');
        const dashAttr = lnDash && lnDash !== 'solid' ? ' stroke-dasharray="5 3"' : '';
        const hasNoFill = Boolean(xmlChild(spPr, 'noFill'));
        const fillCol = hasNoFill ? 'none' : readDmlColor(spPr, 'none');
        const strokeAttr = lnNoFill ? 'stroke="none"' : `stroke="${escapeSvgXml(lnColor)}" stroke-width="${lnWidthPx.toFixed(2)}"${dashAttr}`;
        const fillAttr = `fill="${escapeSvgXml(fillCol)}"`;

        const prstGeom = xmlChild(spPr, 'prstGeom');
        const prst = xmlAttr(prstGeom, 'prst');
        const custGeom = xmlChild(spPr, 'custGeom');

        if (prst === 'line' || prst === 'straightConnector1') {
          const x1 = xf.flipH ? x + w : x;
          const y1 = xf.flipV ? y + h : y;
          const x2 = xf.flipH ? x : x + w;
          const y2 = xf.flipV ? y : y + h;
          trackPt(x1, y1, lnWidthPx + 2);
          trackPt(x2, y2, lnWidthPx + 2);
          svgParts.push(`<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" ${strokeAttr} stroke-linecap="round"/>`);
          geometryCount += 1;
        } else if (prst === 'ellipse') {
          trackPt(x, y, lnWidthPx + 2);
          trackPt(x + w, y + h, lnWidthPx + 2);
          svgParts.push(`<ellipse cx="${(x + w / 2).toFixed(2)}" cy="${(y + h / 2).toFixed(2)}" rx="${(w / 2).toFixed(2)}" ry="${(h / 2).toFixed(2)}" ${strokeAttr} ${fillAttr}/>`);
          geometryCount += 1;
        } else if (prst === 'triangle' || prst === 'rtTriangle') {
          trackPt(x, y, lnWidthPx + 2);
          trackPt(x + w, y + h, lnWidthPx + 2);
          const pts =
            prst === 'rtTriangle'
              ? `${x.toFixed(2)},${y.toFixed(2)} ${x.toFixed(2)},${(y + h).toFixed(2)} ${(x + w).toFixed(2)},${(y + h).toFixed(2)}`
              : `${(x + w / 2).toFixed(2)},${y.toFixed(2)} ${x.toFixed(2)},${(y + h).toFixed(2)} ${(x + w).toFixed(2)},${(y + h).toFixed(2)}`;
          svgParts.push(`<polygon points="${pts}" ${strokeAttr} ${fillAttr}/>`);
          geometryCount += 1;
        } else if (prst === 'rect' || prst === 'roundRect') {
          const isDrawnBox = !lnNoFill || (fillCol !== 'none' && fillCol.toLowerCase() !== '#ffffff');
          if (isDrawnBox) {
            trackPt(x, y, lnWidthPx + 2);
            trackPt(x + w, y + h, lnWidthPx + 2);
            const rx = prst === 'roundRect' ? Math.min(w, h) * 0.15 : 0;
            svgParts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${rx.toFixed(2)}" ${strokeAttr} ${fillAttr}/>`);
            geometryCount += 1;
          }
        } else if (custGeom) {
          const pathLst = xmlChild(custGeom, 'pathLst');
          const paths = xmlChildren(pathLst, 'path');
          for (const pEl of paths) {
            const pw = parseFloat(xmlAttr(pEl, 'w')) || w * 9525 || 1;
            const ph = parseFloat(xmlAttr(pEl, 'h')) || h * 9525 || 1;
            const psx = w / pw;
            const psy = h / ph;
            const dParts: string[] = [];
            for (let k = 0; k < pEl.children.length; k += 1) {
              const seg = pEl.children[k];
              if (seg.localName === 'moveTo') {
                const pt = xmlChild(seg, 'pt');
                if (pt) {
                  dParts.push(`M${(x + (parseFloat(xmlAttr(pt, 'x')) || 0) * psx).toFixed(2)} ${(y + (parseFloat(xmlAttr(pt, 'y')) || 0) * psy).toFixed(2)}`);
                }
              } else if (seg.localName === 'lnTo') {
                const pt = xmlChild(seg, 'pt');
                if (pt) {
                  dParts.push(`L${(x + (parseFloat(xmlAttr(pt, 'x')) || 0) * psx).toFixed(2)} ${(y + (parseFloat(xmlAttr(pt, 'y')) || 0) * psy).toFixed(2)}`);
                }
              } else if (seg.localName === 'close') {
                dParts.push('Z');
              }
            }
            if (dParts.length >= 2) {
              trackPt(x, y, lnWidthPx + 2);
              trackPt(x + w, y + h, lnWidthPx + 2);
              svgParts.push(`<path d="${dParts.join(' ')}" ${strokeAttr} ${fillAttr}/>`);
              geometryCount += 1;
            }
          }
        }

        const txbx = xmlChild(el, 'txbx');
        const txbxContent = xmlChild(txbx, 'txbxContent');
        const labelText = txbxContent ? extractTextboxPlainText(txbxContent) : '';
        if (labelText && geometryCount > 0) {
          trackPt(x, y, 2);
          trackPt(x + w, y + h, 2);
          svgParts.push(`<text x="${(x + w / 2).toFixed(2)}" y="${(y + h / 2 + 4).toFixed(2)}" font-family="Times New Roman, serif" font-size="13" text-anchor="middle" fill="#111827">${escapeSvgXml(labelText)}</text>`);
        }
      }
      return;
    }

    for (let i = 0; i < el.children.length; i += 1) {
      walkDml(el.children[i], ox, oy, sx, sy);
    }
  };

  if (containerEl.localName === 'pict') {
    walkVml(containerEl, 0, 0, 1, 1);
  } else {
    walkDml(containerEl, 0, 0, 1, 1);
  }

  if (geometryCount === 0 || !Number.isFinite(minX) || !Number.isFinite(minY)) {
    return null;
  }

  const pad = 6;
  const vbX = minX - pad;
  const vbY = minY - pad;
  const vbW = Math.max(24, maxX - minX + pad * 2);
  const vbH = Math.max(24, maxY - minY + pad * 2);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}" width="${Math.round(vbW)}" height="${Math.round(vbH)}"><rect x="${vbX.toFixed(1)}" y="${vbY.toFixed(1)}" width="${vbW.toFixed(1)}" height="${vbH.toFixed(1)}" fill="#ffffff"/>${svgParts.join('')}</svg>`;

  return {
    dataUrl: `data:image/svg+xml;base64,${utf8ToBase64(svg)}`,
    width: Math.round(vbW),
    height: Math.round(vbH),
    inline: false,
  };
}
