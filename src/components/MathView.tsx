import React, { useMemo } from 'react';
import katex from 'katex';
import type { QuestionImage } from '../types/math';

// Bound the cache: repeated questions and clock ticks reuse typeset markup.
const formulas = new Map<string, string>();
function typeset(source: string, display: boolean) {
  const key = (display ? 'D' : 'I') + source;
  const cached = formulas.get(key);
  if (cached !== undefined) return cached;
  const html = katex.renderToString(source, {
    displayMode: display, strict: false, throwOnError: false, trust: false,
  });
  if (html.length <= 32000) {
    if (formulas.size >= 240) formulas.delete(formulas.keys().next().value!);
    formulas.set(key, html);
  }
  return html;
}

interface MathViewProps {
  math?: string;
  text?: string;
  block?: boolean;
  className?: string;
  images?: QuestionImage[];
}

interface MathToken {
  type: 'text' | 'inline-math' | 'block-math' | 'image';
  content: string;
  hasMultilineEnv?: boolean;
}

interface CompactSubItem {
  label: string;
  body: string;
}

interface SubItemGridLayout {
  before: string;
  items: CompactSubItem[];
  after: string;
}

function tokenizeMathText(input: string): MathToken[] {
  if (!input) return [];

  // Matches $$...$$, \[...\], $...$, \(...\), and [[IMG:id]]
  const regex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\$[^\$\n\r]+?\$|\\\([\s\S]*?\\\)|\[\[IMG:[^\]\s]+\]\])/g;
  const result: MathToken[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      result.push({
        type: 'text',
        content: input.substring(lastIndex, match.index),
      });
    }

    const raw = match[0];
    if (raw.startsWith('[[IMG:') && raw.endsWith(']]')) {
      result.push({
        type: 'image',
        content: raw.slice(6, -2).trim(),
      });
    } else if (raw.startsWith('$$') && raw.endsWith('$$')) {
      result.push({
        type: 'block-math',
        content: raw.slice(2, -2).trim(),
      });
    } else if (raw.startsWith('\\[') && raw.endsWith('\\]')) {
      result.push({
        type: 'block-math',
        content: raw.slice(2, -2).trim(),
      });
    } else if (raw.startsWith('\\(') && raw.endsWith('\\)')) {
      const mathContent = raw.slice(2, -2).trim();
      result.push({
        type: 'inline-math',
        content: mathContent,
        hasMultilineEnv:
          mathContent.includes('\\begin{cases}') ||
          mathContent.includes('\\begin{matrix}') ||
          mathContent.includes('\\begin{aligned}'),
      });
    } else if (raw.startsWith('$') && raw.endsWith('$')) {
      const mathContent = raw.slice(1, -1).trim();
      result.push({
        type: 'inline-math',
        content: mathContent,
        hasMultilineEnv:
          mathContent.includes('\\begin{cases}') ||
          mathContent.includes('\\begin{matrix}') ||
          mathContent.includes('\\begin{aligned}'),
      });
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    result.push({
      type: 'text',
      content: input.substring(lastIndex),
    });
  }

  return result;
}

function isCompactMathSubItem(body: string): boolean {
  if (!body || body.includes('$$') || body.includes('\\[')) return false;
  if (body.length > 180) return false;

  const strippedMath = body
    .replace(/\$[^\$\n\r]+?\$/g, ' ')
    .replace(/\\\([\s\S]*?\\\)/g, ' ')
    .replace(/\[\[IMG:[^\]\s]+\]\]/g, ' ')
    .replace(/[;.,:\s]+/g, ' ')
    .trim();

  if (!strippedMath) return true;
  const words = strippedMath.split(/\s+/).filter(Boolean);
  return words.length <= 2 && strippedMath.length <= 20;
}

function extractCompactSubItemLayout(input: string): SubItemGridLayout | null {
  if (!input || !input.includes('\n')) return null;

  const lines = input.split('\n');
  let startIdx = -1;
  let endIdx = -1;
  const items: CompactSubItem[] = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    const match = /^([a-h])\)\s+(.+)$/.exec(trimmed);
    const expectedChar = String.fromCharCode(97 + items.length);

    if (match && match[1] === expectedChar && isCompactMathSubItem(match[2].trim())) {
      if (startIdx === -1) startIdx = i;
      endIdx = i;
      items.push({
        label: match[1],
        body: match[2].trim(),
      });
    } else if (items.length > 0) {
      break;
    }
  }

  if (items.length < 2) return null;

  return {
    before: lines.slice(0, startIdx).join('\n').trimEnd(),
    items,
    after: lines.slice(endIdx + 1).join('\n').trimStart(),
  };
}

function shouldItalicizeEmphasis(inner: string): boolean {
  const trimmed = inner.trim();
  if (!trimmed) return false;
  if (/[:]$/.test(trimmed)) return false;
  if (/^(\d+\.|[a-zA-Z]\)|[A-D]$|\()/.test(trimmed)) return false;
  if (/^(Phần|Chương|Bài|Câu|Ví dụ|Lưu ý|Chú ý|Ghi nhớ|Bước|Mục|Chọn)\b/i.test(trimmed)) {
    return false;
  }
  return trimmed.length <= 36;
}

function renderFormattedTextSegment(text: string, keyPrefix: string): React.ReactNode {
  const parts = text.split(/(\*\*\*[^*\n]+?\*\*\*|\*\*[^*\n]+?\*\*)/g);
  return parts.map((part, pIdx) => {
    if (part.startsWith('***') && part.endsWith('***') && part.length > 6) {
      return (
        <strong key={`${keyPrefix}-bi-${pIdx}`} className="font-extrabold italic text-inherit">
          {part.slice(3, -3)}
        </strong>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const inner = part.slice(2, -2);
      const italicClass = shouldItalicizeEmphasis(inner) ? 'font-extrabold italic' : 'font-bold';
      return (
        <strong key={`${keyPrefix}-b-${pIdx}`} className={`${italicClass} text-inherit`}>
          {inner}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${pIdx}`}>{part}</React.Fragment>;
  });
}

const InlineTokensRenderer: React.FC<{ tokens: MathToken[]; images?: QuestionImage[] }> = ({
  tokens,
  images,
}) => (
  <>
    {tokens.map((token, idx) => {
      if (token.type === 'image') {
        const img = images?.find((item) => item.id === token.content);
        if (!img?.dataUrl) {
          return (
            <span
              key={idx}
              className="inline-block px-1.5 py-0.5 mx-0.5 rounded bg-slate-100 border border-slate-200 text-slate-500 text-[11px]"
            >
              [Hình ảnh]
            </span>
          );
        }
        const imgH = img.height || 18;
        const inlineHeightClass =
          img.inline === false
            ? 'block my-2 max-h-80 max-w-full w-auto h-auto rounded-xl border border-slate-200 bg-white p-1.5 object-contain'
            : imgH <= 14
              ? 'inline-block align-middle h-[0.88em] w-auto max-w-full mx-0.5 object-contain'
              : imgH <= 16
                ? 'inline-block align-middle h-[1.0em] w-auto max-w-full mx-0.5 object-contain'
                : imgH <= 18
                  ? 'inline-block align-middle h-[1.08em] w-auto max-w-full mx-0.5 object-contain'
                  : imgH <= 23
                    ? 'inline-block align-middle h-[1.15em] w-auto max-w-full mx-0.5 object-contain'
                    : imgH <= 28
                      ? 'inline-block align-middle h-[1.5em] w-auto max-w-full mx-0.5 object-contain'
                      : imgH <= 34
                        ? 'inline-block align-middle h-[1.9em] w-auto max-w-full mx-0.5 object-contain'
                        : imgH <= 42
                          ? 'inline-block align-middle h-[2.4em] w-auto max-w-full mx-0.5 object-contain'
                          : imgH <= 52
                            ? 'inline-block align-middle h-[3.0em] w-auto max-w-full mx-0.5 my-1 py-0.5 object-contain'
                            : imgH <= 64
                              ? 'inline-block align-middle h-[3.75em] w-auto max-w-full mx-0.5 my-1 py-0.5 object-contain'
                              : imgH <= 78
                                ? 'inline-block align-middle h-[4.5em] w-auto max-w-full mx-0.5 my-1 py-0.5 object-contain'
                                : imgH <= 94
                                  ? 'inline-block align-middle h-[5.5em] w-auto max-w-full mx-0.5 my-1 py-0.5 object-contain'
                                  : imgH <= 112
                                    ? 'inline-block align-middle h-[6.5em] w-auto max-w-full mx-0.5 my-1 py-0.5 object-contain'
                                    : imgH <= 136
                                      ? 'inline-block align-middle h-[8.0em] w-auto max-w-full mx-0.5 my-1 py-0.5 object-contain'
                                      : 'inline-block align-middle h-auto max-h-[18rem] w-auto max-w-full mx-0.5 my-1 py-0.5 object-contain';
        return (
          <img
            key={idx}
            src={img.dataUrl}
            alt={img.alt || 'Công thức / hình ảnh'}
            className={inlineHeightClass}
          />
        );
      }

      if (token.type === 'text') {
        if (token.content.includes('\n')) {
          const lines = token.content.split('\n');
          return (
            <React.Fragment key={idx}>
              {lines.map((line, lIdx) => (
                <React.Fragment key={lIdx}>
                  {renderFormattedTextSegment(line, `${idx}-${lIdx}`)}
                  {lIdx < lines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </React.Fragment>
          );
        }
        return <span key={idx}>{renderFormattedTextSegment(token.content, `${idx}`)}</span>;
      }

      const isBlock = token.type === 'block-math';
      try {
        const html = typeset(token.content, isBlock);

        const containerClass = isBlock
          ? 'katex-block block text-center my-2.5 max-w-full overflow-x-auto py-1 px-2'
          : token.hasMultilineEnv
            ? 'katex-inline katex-inline-cases inline-flex items-center align-middle mx-0.5'
            : 'katex-inline inline align-baseline mx-0.5';

        return (
          <span
            key={idx}
            className={`katex-container ${containerClass}`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } catch {
        return (
          <span
            key={idx}
            className="font-mono text-indigo-700 bg-indigo-50/70 px-1 py-0.5 rounded text-xs inline mx-0.5"
          >
            {token.content}
          </span>
        );
      }
    })}
  </>
);

/**
 * MathView renders mathematical expressions using KaTeX with full responsive mobile support.
 * It safely parses mixed text with $...$, $$...$$, \(...\), \[...\], and [[IMG:id]],
 * preserves inline alignment for \begin{cases} systems, and lays out compact a), b), c), d)
 * sub-items in a clean responsive two-column grid.
 */
export const MathView = React.memo(function MathView({
  math,
  text,
  block = false,
  className = '',
  images,
}: MathViewProps) {
  const subItemLayout = useMemo(() => {
    if (math || !text) return null;
    return extractCompactSubItemLayout(text);
  }, [math, text]);

  const tokens = useMemo(() => {
    if (math || !text || subItemLayout) return [];
    return tokenizeMathText(text);
  }, [math, text, subItemLayout]);

  // Split only paired bold markers that surround math; leave formulas intact.
  if (!math && text && !subItemLayout && /\*\*[^*\n]*\$[^*\n]*\*\*/.test(text) &&
      !tokens.some(t => t.type !== 'text' && t.content.includes('**'))) {
    return <span className={`max-w-full leading-relaxed break-words ${className}`}>
      {text.split(/(\*\*[^*\n]*\$[^*\n]*\*\*)/g).map((part, i) => i % 2
        ? <strong key={i}><InlineTokensRenderer tokens={tokenizeMathText(part.slice(2,-2))} images={images} /></strong>
        : <InlineTokensRenderer key={i} tokens={tokenizeMathText(part)} images={images} />)}
    </span>;
  }

  // Direct formula rendering
  if (math) {
    const isBlock =
      block ||
      math.includes('\\begin{cases}') ||
      math.includes('\\begin{aligned}') ||
      math.includes('\\begin{matrix}') ||
      math.includes('\\sum');
    try {
      const html = typeset(math, isBlock);
      return isBlock ? (
        <span
          className={`katex-block block text-center my-2.5 px-2 overflow-x-auto max-w-full ${className}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <span
          className={`katex-inline inline align-baseline mx-0.5 ${className}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } catch {
      return (
        <span className={`font-mono text-indigo-700 bg-indigo-50/60 px-1 py-0.5 rounded text-xs ${className}`}>
          {math}
        </span>
      );
    }
  }

  if (!text) return null;

  if (subItemLayout) {
    const beforeTokens = subItemLayout.before ? tokenizeMathText(subItemLayout.before) : [];
    const afterTokens = subItemLayout.after ? tokenizeMathText(subItemLayout.after) : [];

    return (
      <span className={`block max-w-full leading-relaxed break-words whitespace-normal ${className}`}>
        {beforeTokens.length > 0 && (
          <span className="block whitespace-pre-line">
            <InlineTokensRenderer tokens={beforeTokens} images={images} />
          </span>
        )}
        <span className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 mt-3 mb-1 whitespace-normal">
          {subItemLayout.items.map((item) => {
            const cleanedBody = item.body.replace(/(\$|\\\))\s*[;.]\s*$/, '$1').trim();
            const itemTokens = tokenizeMathText(cleanedBody);
            return (
              <span
                key={item.label}
                className="inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-slate-50/90 border border-slate-200/90 text-slate-800 overflow-x-auto"
              >
                <span className="font-bold text-slate-900 shrink-0 select-none">
                  {item.label})
                </span>
                <span className="inline-flex items-center flex-wrap gap-x-1 min-w-0 leading-relaxed">
                  <InlineTokensRenderer tokens={itemTokens} images={images} />
                </span>
              </span>
            );
          })}
        </span>
        {afterTokens.length > 0 && (
          <span className="block mt-2.5 whitespace-pre-line">
            <InlineTokensRenderer tokens={afterTokens} images={images} />
          </span>
        )}
      </span>
    );
  }

  return (
    <span className={`inline max-w-full leading-relaxed break-words ${className}`}>
      <InlineTokensRenderer tokens={tokens} images={images} />
    </span>
  );
});
