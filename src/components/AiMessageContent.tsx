import React, { useMemo, useState } from 'react';
import katex from 'katex';
import { Copy, Check } from 'lucide-react';

export type MathZoomLevel = 'sm' | 'md' | 'lg' | 'xl';

interface AiMessageContentProps {
  text: string;
  variant?: 'assistant' | 'user';
  zoom?: MathZoomLevel;
}

const ZOOM_SCALE_CLASS: Record<MathZoomLevel, string> = {
  sm: 'ai-zoom-sm text-[13px]',
  md: 'ai-zoom-md text-[14px]',
  lg: 'ai-zoom-lg text-[15px]',
  xl: 'ai-zoom-xl text-[16.5px]',
};

/**
 * Normalizes common LLM LaTeX quirks before parsing so KaTeX renders sharply:
 * - Unwraps accidental backtick-wrapped math like `$x^2$` or `$$...$$`
 * - Converts ```latex / ```math fenced blocks to display math
 * - Wraps bare \begin{aligned}...\end{aligned}, \begin{cases}...\end{cases}, etc.
 * - Maps align/align* to aligned (supported cleanly by KaTeX displayMode)
 */
function normalizeLatexInput(raw: string): string {
  if (!raw) return '';
  let s = raw.replace(/\r\n/g, '\n');

  // 1. Convert ```latex or ```math fenced blocks directly into $$...$$
  s = s.replace(/```(?:latex|tex|math)\s*\n([\s\S]*?)```/gi, (_, body: string) => {
    const trimmed = body.trim();
    if (trimmed.startsWith('$$') || trimmed.startsWith('\\[')) return `\n${trimmed}\n`;
    return `\n$$\n${trimmed}\n$$\n`;
  });

  // 2. Unwrap accidental inline-code wrapped math like `$x^2 + 1$` or `\(x+1\)`
  s = s.replace(/`(\$\$[\s\S]*?\$\$|\$[^`\n]+?\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))`/g, '$1');

  // 3. Normalize \[ ... \] into $$ ... $$ on clean block boundaries
  s = s.replace(/\\\[([\s\S]*?)\\\]/g, (_, inner: string) => `\n$$\n${inner.trim()}\n$$\n`);

  // 4. Protect already-delimited math blocks before wrapping bare environments
  const preserved: string[] = [];
  const placeholder = (i: number) => `@@MATH_HOLD_${i}@@`;

  s = s.replace(/\$\$[\s\S]*?\$\$/g, (match) => {
    preserved.push(match);
    return placeholder(preserved.length - 1);
  });

  // 5. Wrap bare top-level LaTeX environments in $$...$$
  const bareEnvRegex =
    /\\begin\{(aligned|align\*?|cases|gather\*?|equation\*?|pmatrix|bmatrix|vmatrix|array)\}[\s\S]*?\\end\{\1\}/g;
  s = s.replace(bareEnvRegex, (match) => `\n$$\n${match}\n$$\n`);

  // 6. Restore preserved math blocks
  s = s.replace(/@@MATH_HOLD_(\d+)@@/g, (_, idx) => preserved[Number(idx)] ?? '');

  return s;
}

/**
 * Cleans a LaTeX expression for KaTeX (e.g. align* -> aligned, equation* -> inner)
 */
function sanitizeKatexFormula(formula: string): string {
  let clean = formula.trim();
  // Map align / align* / eqnarray* -> aligned
  clean = clean
    .replace(/\\begin\{align\*?\}/g, '\\begin{aligned}')
    .replace(/\\end\{align\*?\}/g, '\\end{aligned}')
    .replace(/\\begin\{eqnarray\*?\}/g, '\\begin{aligned}')
    .replace(/\\end\{eqnarray\*?\}/g, '\\end{aligned}')
    .replace(/\\begin\{gather\*?\}/g, '\\begin{gathered}')
    .replace(/\\end\{gather\*?\}/g, '\\end{gathered}')
    .replace(/\\begin\{equation\*?\}/g, '')
    .replace(/\\end\{equation\*?\}/g, '')
    .trim();
  return clean;
}

function renderKatexHtml(formula: string, displayMode: boolean): string | null {
  try {
    return katex.renderToString(sanitizeKatexFormula(formula), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      macros: {
        '\\R': '\\mathbb{R}',
        '\\N': '\\mathbb{N}',
        '\\Z': '\\mathbb{Z}',
        '\\Q': '\\mathbb{Q}',
      },
    });
  } catch {
    return null;
  }
}

const DisplayFormulaBlock: React.FC<{
  formula: string;
  variant: 'assistant' | 'user';
}> = ({ formula, variant }) => {
  const [copied, setCopied] = useState(false);
  const html = useMemo(() => renderKatexHtml(formula, true), [formula]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(formula.trim()).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  if (variant === 'user') {
    return html ? (
      <div
        className="ai-math-display my-2 px-3 py-2 rounded-xl bg-white/12 overflow-x-auto text-center text-white"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    ) : (
      <pre className="my-2 px-3 py-2 rounded-xl bg-white/12 font-mono text-xs overflow-x-auto text-white">
        {formula}
      </pre>
    );
  }

  return (
    <div className="group relative my-2.5 rounded-xl bg-slate-50/95 border border-slate-200/90 px-4 py-3 transition-colors hover:border-blue-300/80">
      {html ? (
        <div
          className="ai-math-display overflow-x-auto py-0.5 text-center text-slate-950"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className="font-mono text-xs text-slate-800 overflow-x-auto">{formula}</pre>
      )}
      <button
        type="button"
        onClick={handleCopy}
        className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute top-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/95 border border-slate-200 text-[10px] font-semibold text-slate-600 hover:text-blue-700 hover:border-blue-300 shadow-2xs transition cursor-pointer"
        title="Sao chép mã LaTeX"
      >
        {copied ? (
          <>
            <Check className="w-3 h-3 text-emerald-600" />
            <span className="text-emerald-700">Đã chép</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" />
            <span>LaTeX</span>
          </>
        )}
      </button>
    </div>
  );
};

/**
 * Renders inline text containing $...$, \(...\), **bold**, *italic*, and `code`
 */
const InlineRichMath: React.FC<{
  text: string;
  variant: 'assistant' | 'user';
}> = ({ text, variant }) => {
  const nodes = useMemo(() => {
    // Tokenize inline math first so markdown symbols (*, _, `) inside LaTeX are never touched
    const mathRegex = /(\$[^\$\n\r]+?\$|\\\([\s\S]*?\\\))/g;
    const segments: Array<{ kind: 'text' | 'math'; value: string }> = [];
    let last = 0;
    let m: RegExpExecArray | null;

    while ((m = mathRegex.exec(text)) !== null) {
      if (m.index > last) {
        segments.push({ kind: 'text', value: text.slice(last, m.index) });
      }
      const raw = m[0];
      const inner = raw.startsWith('\\(') ? raw.slice(2, -2) : raw.slice(1, -1);
      segments.push({ kind: 'math', value: inner.trim() });
      last = mathRegex.lastIndex;
    }
    if (last < text.length) {
      segments.push({ kind: 'text', value: text.slice(last) });
    }
    return segments;
  }, [text]);

  const renderMarkdownInline = (str: string, keyPrefix: string) => {
    // Parse **bold**, `code`, and *italic* safely
    const tokenRegex = /(\*\*[^*\n]+?\*\*|`[^`\n]+?`|\*[^*\n]+?\*)/g;
    const parts: React.ReactNode[] = [];
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    let partIndex = 0;

    while ((match = tokenRegex.exec(str)) !== null) {
      if (match.index > lastIdx) {
        parts.push(
          <React.Fragment key={`${keyPrefix}-t-${partIndex++}`}>
            {str.slice(lastIdx, match.index)}
          </React.Fragment>
        );
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong
            key={`${keyPrefix}-b-${partIndex++}`}
            className={variant === 'user' ? 'font-bold text-white' : 'font-bold text-slate-950'}
          >
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code
            key={`${keyPrefix}-c-${partIndex++}`}
            className={
              variant === 'user'
                ? 'font-mono text-[0.9em] px-1.5 py-0.5 rounded bg-white/15 text-white'
                : 'font-mono text-[0.9em] px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200/80 text-slate-900'
            }
          >
            {token.slice(1, -1)}
          </code>
        );
      } else if (token.startsWith('*') && token.endsWith('*')) {
        parts.push(
          <em key={`${keyPrefix}-i-${partIndex++}`} className="italic">
            {token.slice(1, -1)}
          </em>
        );
      }
      lastIdx = tokenRegex.lastIndex;
    }

    if (lastIdx < str.length) {
      parts.push(
        <React.Fragment key={`${keyPrefix}-end`}>{str.slice(lastIdx)}</React.Fragment>
      );
    }
    return parts;
  };

  return (
    <>
      {nodes.map((seg, idx) => {
        if (seg.kind === 'text') {
          return <React.Fragment key={idx}>{renderMarkdownInline(seg.value, `s${idx}`)}</React.Fragment>;
        }
        const needsDisplay =
          seg.value.includes('\\begin{cases}') ||
          seg.value.includes('\\begin{aligned}') ||
          seg.value.includes('\\begin{matrix}') ||
          seg.value.includes('\\begin{pmatrix}');

        if (needsDisplay) {
          return <DisplayFormulaBlock key={idx} formula={seg.value} variant={variant} />;
        }

        const html = renderKatexHtml(seg.value, false);
        if (!html) {
          return (
            <span
              key={idx}
              className={
                variant === 'user'
                  ? 'font-mono text-xs bg-white/15 px-1 rounded'
                  : 'font-mono text-xs text-blue-800 bg-blue-50 px-1 rounded'
              }
            >
              {seg.value}
            </span>
          );
        }

        return (
          <span
            key={idx}
            className={`ai-math-inline katex-inline inline align-baseline px-0.5 ${
              variant === 'user' ? 'text-white' : 'text-slate-950'
            }`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </>
  );
};

type ParsedBlock =
  | { type: 'math'; content: string }
  | { type: 'code'; lang: string; content: string }
  | { type: 'heading'; level: number; content: string }
  | { type: 'hr' }
  | { type: 'quote'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: Array<{ num: string; text: string }> }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'paragraph'; lines: string[] };

function parseBlocks(rawText: string): ParsedBlock[] {
  const text = normalizeLatexInput(rawText);
  const lines = text.split('\n');
  const blocks: ParsedBlock[] = [];
  let i = 0;

  const isTableSeparator = (line: string) =>
    /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line);

  const splitTableRow = (line: string) =>
    line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Fenced code block ```...```
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, content: codeLines.join('\n') });
      continue;
    }

    // 2. Display math block $$...$$ (single line or multi-line)
    if (trimmed.startsWith('$$')) {
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        blocks.push({ type: 'math', content: trimmed.slice(2, -2).trim() });
        i++;
        continue;
      }
      const mathLines: string[] = [];
      const afterOpen = trimmed.slice(2).trim();
      if (afterOpen) mathLines.push(afterOpen);
      i++;
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (cur.endsWith('$$')) {
          const beforeClose = cur.slice(0, -2).trim();
          if (beforeClose) mathLines.push(beforeClose);
          i++;
          break;
        }
        mathLines.push(lines[i]);
        i++;
      }
      blocks.push({ type: 'math', content: mathLines.join('\n').trim() });
      continue;
    }

    // 3. Inline single-line containing $$...$$ mixed with text -> split cleanly
    if (trimmed.includes('$$')) {
      const parts = trimmed.split(/(\$\$[\s\S]*?\$\$)/g);
      for (const p of parts) {
        const pt = p.trim();
        if (!pt) continue;
        if (pt.startsWith('$$') && pt.endsWith('$$') && pt.length > 4) {
          blocks.push({ type: 'math', content: pt.slice(2, -2).trim() });
        } else {
          blocks.push({ type: 'paragraph', lines: [pt] });
        }
      }
      i++;
      continue;
    }

    // 4. Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // 5. Headings (# .. ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        content: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    // 6. Markdown Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // 7. Blockquote
    if (trimmed.startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'quote', lines: qLines });
      continue;
    }

    // 8. Unordered list (- , * , • )
    if (/^([-*•])\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^([-*•])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([-*•])\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // 9. Ordered list (1. , 2) )
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: Array<{ num: string; text: string }> = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^(\d+)[.)]\s+(.*)$/);
        if (m) items.push({ num: m[1], text: m[2] });
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // 10. Regular paragraph (accumulate consecutive plain lines)
    const pLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith('```') ||
        cur.startsWith('$$') ||
        cur.includes('$$') ||
        /^#{1,4}\s+/.test(cur) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(cur) ||
        cur.startsWith('>') ||
        /^([-*•])\s+/.test(cur) ||
        /^\d+[.)]\s+/.test(cur) ||
        (cur.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      pLines.push(lines[i]);
      i++;
    }
    if (pLines.length > 0) {
      blocks.push({ type: 'paragraph', lines: pLines });
    }
  }

  return blocks;
}

export const AiMessageContent: React.FC<AiMessageContentProps> = ({
  text,
  variant = 'assistant',
  zoom = 'md',
}) => {
  const blocks = useMemo(() => parseBlocks(text), [text]);

  return (
    <div className={`ai-math-prose space-y-2 leading-[1.75] break-words ${ZOOM_SCALE_CLASS[zoom]}`}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'math':
            return <DisplayFormulaBlock key={idx} formula={block.content} variant={variant} />;

          case 'code':
            return (
              <pre
                key={idx}
                className={
                  variant === 'user'
                    ? 'my-2 p-3 rounded-xl bg-white/12 font-mono text-xs overflow-x-auto text-white'
                    : 'my-2 p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto'
                }
              >
                <code>{block.content}</code>
              </pre>
            );

          case 'heading': {
            const sizeClass =
              block.level === 1
                ? 'text-[1.12em] font-extrabold'
                : block.level === 2
                  ? 'text-[1.06em] font-bold'
                  : 'text-[1.02em] font-bold';
            return (
              <div
                key={idx}
                className={`${sizeClass} pt-1.5 first:pt-0 tracking-tight ${
                  variant === 'user' ? 'text-white' : 'text-slate-950'
                }`}
              >
                <InlineRichMath text={block.content} variant={variant} />
              </div>
            );
          }

          case 'hr':
            return (
              <hr
                key={idx}
                className={
                  variant === 'user'
                    ? 'border-white/20 my-2.5'
                    : 'border-slate-200/90 my-3'
                }
              />
            );

          case 'quote':
            return (
              <div
                key={idx}
                className={
                  variant === 'user'
                    ? 'rounded-xl bg-white/12 px-3.5 py-2.5 my-2 space-y-1 text-white/95'
                    : 'rounded-xl bg-blue-50/55 border border-blue-200/80 px-3.5 py-2.5 my-2 space-y-1 text-slate-800'
                }
              >
                {block.lines.map((l, lIdx) => (
                  <p key={lIdx}>
                    <InlineRichMath text={l} variant={variant} />
                  </p>
                ))}
              </div>
            );

          case 'ul':
            return (
              <ul key={idx} className="space-y-1.5 pl-4 list-disc marker:text-blue-500">
                {block.items.map((item, iIdx) => (
                  <li key={iIdx} className="pl-1">
                    <InlineRichMath text={item} variant={variant} />
                  </li>
                ))}
              </ul>
            );

          case 'ol':
            return (
              <ol key={idx} className="space-y-2 my-1.5">
                {block.items.map((item, iIdx) => (
                  <li key={iIdx} className="flex items-baseline gap-2">
                    <span
                      className={`font-bold tabular-nums shrink-0 ${
                        variant === 'user' ? 'text-blue-100' : 'text-blue-700'
                      }`}
                    >
                      {item.num}.
                    </span>
                    <div className="min-w-0 flex-1">
                      <InlineRichMath text={item.text} variant={variant} />
                    </div>
                  </li>
                ))}
              </ol>
            );

          case 'table':
            return (
              <div
                key={idx}
                className="my-2.5 overflow-x-auto rounded-xl border border-slate-200 bg-white"
              >
                <table className="w-full text-left border-collapse text-[0.92em] tabular-nums">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      {block.headers.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap"
                        >
                          <InlineRichMath text={h} variant="assistant" />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/70">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3 py-2 text-slate-800">
                            <InlineRichMath text={cell} variant="assistant" />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case 'paragraph':
            return (
              <p key={idx} className="leading-[1.75]">
                {block.lines.map((l, lIdx) => (
                  <React.Fragment key={lIdx}>
                    <InlineRichMath text={l} variant={variant} />
                    {lIdx < block.lines.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </p>
            );
        }
      })}
    </div>
  );
};
