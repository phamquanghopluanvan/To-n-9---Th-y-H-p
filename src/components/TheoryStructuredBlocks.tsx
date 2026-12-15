import React, { useMemo, useState } from 'react';
import {
  TheoryCalloutBlock,
  TheoryCalloutVariant,
  TheoryMethodChecklist,
  TheoryReferenceTable,
} from '../types/math';
import { MathView } from './MathView';
import {
  AlertCircle,
  BookOpen,
  BookmarkCheck,
  Calculator,
  ChevronDown,
  ChevronUp,
  ListOrdered,
  Search,
  Sparkles,
  Table2,
} from 'lucide-react';

const CALLOUT_META: Record<
  TheoryCalloutVariant,
  {
    wrapper: string;
    headerBorder: string;
    badge: string;
    title: string;
    body: string;
    formulaBox: string;
    defaultLabel: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  definition: {
    wrapper: 'bg-sky-50/55 border border-sky-200/90 rounded-2xl p-4 sm:p-5',
    headerBorder: 'border-b border-sky-200/70 pb-2.5 mb-3',
    badge: 'bg-sky-100 text-sky-900 border border-sky-200/80',
    title: 'text-slate-950',
    body: 'text-slate-700',
    formulaBox: 'bg-white border border-sky-200/80 rounded-xl px-3.5 py-2.5 my-2.5 overflow-x-auto',
    defaultLabel: 'Định nghĩa',
    Icon: BookOpen,
  },
  theorem: {
    wrapper: 'bg-indigo-50/55 border border-indigo-200/90 rounded-2xl p-4 sm:p-5',
    headerBorder: 'border-b border-indigo-200/70 pb-2.5 mb-3',
    badge: 'bg-indigo-100 text-indigo-900 border border-indigo-200/80',
    title: 'text-slate-950',
    body: 'text-slate-700',
    formulaBox: 'bg-white border border-indigo-200/80 rounded-xl px-3.5 py-2.5 my-2.5 overflow-x-auto',
    defaultLabel: 'Định lí',
    Icon: BookmarkCheck,
  },
  property: {
    wrapper: 'bg-emerald-50/55 border border-emerald-200/90 rounded-2xl p-4 sm:p-5',
    headerBorder: 'border-b border-emerald-200/70 pb-2.5 mb-3',
    badge: 'bg-emerald-100 text-emerald-900 border border-emerald-200/80',
    title: 'text-slate-950',
    body: 'text-slate-700',
    formulaBox: 'bg-white border border-emerald-200/80 rounded-xl px-3.5 py-2.5 my-2.5 overflow-x-auto',
    defaultLabel: 'Tính chất',
    Icon: Sparkles,
  },
  note: {
    wrapper: 'bg-amber-50/65 border border-amber-200/90 rounded-2xl p-4 sm:p-5',
    headerBorder: 'border-b border-amber-200/70 pb-2.5 mb-3',
    badge: 'bg-amber-100 text-amber-950 border border-amber-300/70',
    title: 'text-amber-950',
    body: 'text-slate-800',
    formulaBox: 'bg-white border border-amber-200/80 rounded-xl px-3.5 py-2.5 my-2.5 overflow-x-auto',
    defaultLabel: 'Chú ý quan trọng',
    Icon: AlertCircle,
  },
  casio: {
    wrapper: 'bg-slate-900 text-slate-100 border border-slate-700 rounded-2xl p-4 sm:p-5 shadow-xs',
    headerBorder: 'border-b border-slate-700/80 pb-2.5 mb-3',
    badge: 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/30',
    title: 'text-white',
    body: 'text-slate-200',
    formulaBox: 'bg-slate-950/70 border border-slate-700 rounded-xl px-3.5 py-2.5 my-2.5 overflow-x-auto text-cyan-100',
    defaultLabel: 'Casio fx-580VN X',
    Icon: Calculator,
  },
};

const renderKeySequence = (keysStr: string) => {
  const tokens = keysStr.split(/\s+/).filter(Boolean);
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {tokens.map((tok, i) => (
        <kbd
          key={i}
          className="inline-flex items-center justify-center min-w-[24px] px-1.5 py-0.5 rounded-md bg-slate-800 border border-slate-600 text-[11px] font-mono font-bold text-cyan-200 shadow-2xs"
        >
          {tok}
        </kbd>
      ))}
    </span>
  );
};

export const TheoryCalloutCard: React.FC<{
  block: TheoryCalloutBlock;
  compact?: boolean;
}> = ({ block, compact = false }) => {
  const meta = CALLOUT_META[block.variant];
  const Icon = meta.Icon;

  return (
    <div className={`${meta.wrapper} ${compact ? 'p-3.5 sm:p-4' : ''}`}>
      <div className={`flex flex-wrap items-center justify-between gap-2 ${meta.headerBorder}`}>
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-extrabold shrink-0 ${meta.badge}`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{block.badge || meta.defaultLabel}</span>
          </span>
          <h3 className={`text-xs sm:text-sm font-extrabold leading-snug ${meta.title}`}>
            <MathView text={block.title} />
          </h3>
        </div>
      </div>

      {block.content && (
        <div className={`text-xs sm:text-[13px] leading-relaxed whitespace-pre-line ${meta.body}`}>
          <MathView text={block.content} />
        </div>
      )}

      {block.formula && (
        <div className={meta.formulaBox}>
          <MathView math={block.formula} block />
        </div>
      )}

      {block.bulletPoints && block.bulletPoints.length > 0 && (
        <ul
          className={`mt-2.5 space-y-1.5 pl-4 list-disc text-xs sm:text-[13px] leading-relaxed ${meta.body}`}
        >
          {block.bulletPoints.map((bp, idx) => (
            <li key={idx}>
              <MathView text={bp} />
            </li>
          ))}
        </ul>
      )}

      {block.steps && block.steps.length > 0 && (
        <div className="mt-3 space-y-2">
          {block.steps.map((step, idx) => (
            <div
              key={idx}
              className={`flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl px-3 py-2 text-xs ${
                block.variant === 'casio'
                  ? 'bg-slate-800/75 border border-slate-700/80 text-slate-200'
                  : 'bg-white/80 border border-slate-200 text-slate-700'
              }`}
            >
              {step.keys && <div className="shrink-0">{renderKeySequence(step.keys)}</div>}
              <div className="min-w-0 leading-relaxed">
                <MathView text={step.description} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const TheoryReferenceTableCard: React.FC<{
  table: TheoryReferenceTable;
}> = ({ table }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 bg-slate-50/90 border-b border-slate-200 flex items-start gap-2.5">
        <Table2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-extrabold text-slate-950">
            <MathView text={table.title} />
          </h3>
          {table.subtitle && (
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              <MathView text={table.subtitle} />
            </p>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
          <thead>
            <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-900">
              {table.headers.map((header, idx) => (
                <th
                  key={idx}
                  className="px-3.5 py-2.5 font-extrabold whitespace-nowrap border-r last:border-r-0 border-slate-200/80"
                >
                  <MathView text={header} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80">
            {table.rows.map((row, rIdx) => (
              <tr key={rIdx} className="even:bg-slate-50/45 hover:bg-blue-50/30 transition-colors">
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-3.5 py-2.5 align-top leading-relaxed border-r last:border-r-0 border-slate-200/60 ${
                      cIdx === 0 ? 'font-bold text-slate-900 min-w-[130px]' : 'text-slate-700'
                    }`}
                  >
                    <div className="whitespace-pre-line">
                      <MathView text={cell} />
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const TheoryMethodChecklistCard: React.FC<{
  checklist: TheoryMethodChecklist;
}> = ({ checklist }) => {
  const [query, setQuery] = useState('');
  const [expandedAll, setExpandedAll] = useState(checklist.items.length <= 6);
  const [openMap, setOpenMap] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {};
    checklist.items.forEach((it, idx) => {
      if (idx < 3 || checklist.items.length <= 6) initial[it.number] = true;
    });
    return initial;
  });

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return checklist.items;
    return checklist.items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.formula && item.formula.toLowerCase().includes(q)) ||
        item.steps.some((s) => s.toLowerCase().includes(q)) ||
        String(item.number) === q
    );
  }, [checklist.items, query]);

  const handleToggleAll = () => {
    const next = !expandedAll;
    setExpandedAll(next);
    const nextMap: Record<number, boolean> = {};
    checklist.items.forEach((it) => {
      nextMap[it.number] = next;
    });
    setOpenMap(nextMap);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="px-4 sm:px-5 py-4 bg-slate-50/90 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <ListOrdered className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-950">
              <MathView text={checklist.title} />
            </h3>
            {checklist.subtitle && (
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                <MathView text={checklist.subtitle} />
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {checklist.items.length > 5 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Lọc dạng..."
                className="pl-8 pr-3 py-1.5 w-36 sm:w-44 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-400"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleAll}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-[11px] font-bold text-slate-700 cursor-pointer whitespace-nowrap"
          >
            {expandedAll ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Thu gọn</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Mở tất cả</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {filteredItems.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            Không tìm thấy dạng toán phù hợp với từ khóa &ldquo;{query}&rdquo;.
          </div>
        ) : (
          filteredItems.map((item) => {
            const isOpen = Boolean(query.trim()) || Boolean(openMap[item.number]);
            return (
              <div key={item.number} className="p-3.5 sm:px-5 hover:bg-slate-50/50 transition">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMap((prev) => ({ ...prev, [item.number]: !prev[item.number] }))
                  }
                  className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-blue-50 border border-blue-200 text-[11px] font-extrabold text-blue-800 tabular-nums shrink-0">
                      {item.number}
                    </span>
                    <span className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug">
                      <MathView text={item.title} />
                    </span>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>

                {isOpen && (
                  <div className="mt-2.5 pl-8.5 space-y-2">
                    {item.formula && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 overflow-x-auto">
                        <MathView math={item.formula} block />
                      </div>
                    )}
                    <ul className="space-y-1.5 list-disc pl-4 text-xs text-slate-700 leading-relaxed">
                      {item.steps.map((st, sIdx) => (
                        <li key={sIdx}>
                          <MathView text={st} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
