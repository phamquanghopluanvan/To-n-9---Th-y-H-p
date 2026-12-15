import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Globe,
  Layers,
  ShieldCheck,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import { ExamConfig, MixedExamRoomDraft, Question } from '../types/math';
import {
  buildVariantFromSourcePool,
  generateVariantCodeList,
} from '../services/examMixerService';

interface StudyGuideOnlineExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  studyGuideTitle: string;
  scopeLabel: string;
  guideQuestions: Question[];
  reserveScopeQuestions: Question[];
  onConfirmPush: (draft: MixedExamRoomDraft) => void;
}

const MAX_ROOM_SOURCE_QUESTIONS = 80;

function roundPoints(val: number): number {
  return Math.round(Math.max(0, Math.min(10, val)) * 100) / 100;
}

export const StudyGuideOnlineExamModal: React.FC<StudyGuideOnlineExamModalProps> = ({
  isOpen,
  onClose,
  studyGuideTitle,
  scopeLabel,
  guideQuestions,
  reserveScopeQuestions,
  onConfirmPush,
}) => {
  const [examTitle, setExamTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [variantCount, setVariantCount] = useState(8);
  const [startCode, setStartCode] = useState('101');
  const [maxViolations, setMaxViolations] = useState(3);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [includeReserveQuestions, setIncludeReserveQuestions] = useState(false);

  const [mcqCount, setMcqCount] = useState(0);
  const [mcqPoints, setMcqPoints] = useState(0.5);
  const [tfCount, setTfCount] = useState(0);
  const [tfPoints, setTfPoints] = useState(1);
  const [shortCount, setShortCount] = useState(0);
  const [shortPoints, setShortPoints] = useState(0.5);
  const [essayCount, setEssayCount] = useState(0);
  const [essayPoints, setEssayPoints] = useState(1);
  const [formError, setFormError] = useState<string | null>(null);

  // Deduplicated pools grouped by type (guide questions strictly ordered before reserve questions)
  const groupedPools = useMemo(() => {
    const seen = new Set<string>();
    const guideByType: Record<Question['type'], Question[]> = {
      mcq: [],
      true_false: [],
      short_answer: [],
      essay: [],
    };
    guideQuestions.forEach((q) => {
      if (seen.has(q.id)) return;
      seen.add(q.id);
      guideByType[q.type].push(q);
    });

    const reserveByType: Record<Question['type'], Question[]> = {
      mcq: [],
      true_false: [],
      short_answer: [],
      essay: [],
    };
    reserveScopeQuestions.forEach((q) => {
      if (seen.has(q.id)) return;
      seen.add(q.id);
      reserveByType[q.type].push(q);
    });

    return { guideByType, reserveByType };
  }, [guideQuestions, reserveScopeQuestions]);

  // Initialize sensible defaults whenever the modal opens
  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    const shouldUseReserveDefault =
      guideQuestions.length === 0 && reserveScopeQuestions.length > 0;
    setIncludeReserveQuestions(shouldUseReserveDefault);

    const gMcq = groupedPools.guideByType.mcq.length;
    const gTf = groupedPools.guideByType.true_false.length;
    const gShort = groupedPools.guideByType.short_answer.length;
    const gEssay = groupedPools.guideByType.essay.length;

    const rMcq = shouldUseReserveDefault ? groupedPools.reserveByType.mcq.length : 0;
    const rTf = shouldUseReserveDefault ? groupedPools.reserveByType.true_false.length : 0;
    const rShort = shouldUseReserveDefault ? groupedPools.reserveByType.short_answer.length : 0;
    const rEssay = shouldUseReserveDefault ? groupedPools.reserveByType.essay.length : 0;

    const initMcq = Math.min(60, gMcq + rMcq);
    const initTf = Math.min(30, gTf + rTf);
    const initShort = Math.min(30, gShort + rShort);
    const initEssay = Math.min(20, gEssay + rEssay);

    // If the study guide already contains a very large number of questions, propose a balanced quiz subset
    // while keeping user free to increase back up to max available
    const rawTotal = initMcq + initTf + initShort + initEssay;
    const defaultMcq = initMcq > 16 ? 12 : initMcq;
    const defaultTf = initTf > 4 ? 4 : initTf;
    const defaultShort = initShort > 6 ? 4 : initShort;
    const defaultEssay = initEssay > 2 ? 2 : initEssay;

    setMcqCount(defaultMcq);
    setTfCount(defaultTf);
    setShortCount(defaultShort);
    setEssayCount(defaultEssay);

    // Compute clean default points totaling ~10
    const nextTotalSelected = defaultMcq + defaultTf + defaultShort + defaultEssay;
    setDurationMinutes(nextTotalSelected > 0 && nextTotalSelected <= 10 ? 20 : 45);
    setMcqPoints(defaultMcq > 0 ? 0.25 : 0.5);
    setTfPoints(1);
    setShortPoints(0.5);
    setEssayPoints(1);

    const cleanTitle = (studyGuideTitle || 'Đề cương ôn tập Toán 9').trim();
    setExamTitle(
      cleanTitle.toLowerCase().startsWith('ôn tập')
        ? cleanTitle.slice(0, 180)
        : `Ôn tập online: ${cleanTitle}`.slice(0, 180)
    );
    setVariantCount(rawTotal > 12 ? 8 : 6);
    setStartCode('101');
    setMaxViolations(3);
    setShuffleQuestions(true);
    setShuffleOptions(true);
  }, [isOpen, guideQuestions.length, reserveScopeQuestions.length, groupedPools, studyGuideTitle]);

  // Combined available candidates per type depending on includeReserveQuestions toggle
  const availableByType = useMemo(() => {
    const merge = (type: Question['type']) =>
      includeReserveQuestions
        ? [...groupedPools.guideByType[type], ...groupedPools.reserveByType[type]]
        : [...groupedPools.guideByType[type]];

    return {
      mcq: merge('mcq'),
      true_false: merge('true_false'),
      short_answer: merge('short_answer'),
      essay: merge('essay'),
    };
  }, [groupedPools, includeReserveQuestions]);

  // Clamp counts when toggle changes
  useEffect(() => {
    setMcqCount((c) => Math.min(c, Math.min(60, availableByType.mcq.length)));
    setTfCount((c) => Math.min(c, Math.min(30, availableByType.true_false.length)));
    setShortCount((c) => Math.min(c, Math.min(30, availableByType.short_answer.length)));
    setEssayCount((c) => Math.min(c, Math.min(20, availableByType.essay.length)));
  }, [availableByType]);

  // Pack up to 80 source questions for Firestore examData/source:
  // 1) Guarantee requested counts first (so requested distribution is always satisfied)
  // 2) Fill remaining slots round-robin across surplus questions of active types first, then remaining types
  const packedSourceResult = useMemo(() => {
    const requested: Record<Question['type'], number> = {
      mcq: Math.min(mcqCount, availableByType.mcq.length),
      true_false: Math.min(tfCount, availableByType.true_false.length),
      short_answer: Math.min(shortCount, availableByType.short_answer.length),
      essay: Math.min(essayCount, availableByType.essay.length),
    };

    const chosenByType: Record<Question['type'], Question[]> = {
      mcq: [],
      true_false: [],
      short_answer: [],
      essay: [],
    };
    const nextIdx: Record<Question['type'], number> = {
      mcq: 0,
      true_false: 0,
      short_answer: 0,
      essay: 0,
    };

    const typesOrder: Question['type'][] = ['mcq', 'true_false', 'short_answer', 'essay'];
    let totalPacked = 0;

    // Pass 1: guaranteed requested counts
    typesOrder.forEach((t) => {
      const need = requested[t];
      const pool = availableByType[t];
      const take = Math.min(need, pool.length, Math.max(0, MAX_ROOM_SOURCE_QUESTIONS - totalPacked));
      for (let i = 0; i < take; i++) {
        chosenByType[t].push(pool[i]);
        nextIdx[t] = i + 1;
        totalPacked++;
      }
    });

    // Pass 2: surplus round-robin (active types with requested[t] > 0 first)
    const activeTypes = typesOrder.filter((t) => requested[t] > 0);
    const passiveTypes = typesOrder.filter((t) => requested[t] === 0);

    const fillRoundRobin = (order: Question['type'][]) => {
      let addedInPass = true;
      while (totalPacked < MAX_ROOM_SOURCE_QUESTIONS && addedInPass) {
        addedInPass = false;
        for (const t of order) {
          if (totalPacked >= MAX_ROOM_SOURCE_QUESTIONS) break;
          const pool = availableByType[t];
          if (nextIdx[t] < pool.length) {
            chosenByType[t].push(pool[nextIdx[t]]);
            nextIdx[t]++;
            totalPacked++;
            addedInPass = true;
          }
        }
      }
    };

    fillRoundRobin(activeTypes);
    fillRoundRobin(passiveTypes);

    const sourceQuestions = [
      ...chosenByType.mcq,
      ...chosenByType.true_false,
      ...chosenByType.short_answer,
      ...chosenByType.essay,
    ];

    const surplusByType = {
      mcq: Math.max(0, chosenByType.mcq.length - requested.mcq),
      true_false: Math.max(0, chosenByType.true_false.length - requested.true_false),
      short_answer: Math.max(0, chosenByType.short_answer.length - requested.short_answer),
      essay: Math.max(0, chosenByType.essay.length - requested.essay),
    };

    const totalSurplus =
      surplusByType.mcq +
      surplusByType.true_false +
      surplusByType.short_answer +
      surplusByType.essay;

    return {
      sourceQuestions,
      chosenByType,
      surplusByType,
      totalSurplus,
    };
  }, [availableByType, mcqCount, tfCount, shortCount, essayCount]);

  const totalSelectedCount = mcqCount + tfCount + shortCount + essayCount;
  const totalMaxScore = useMemo(
    () =>
      roundPoints(
        mcqCount * mcqPoints +
          tfCount * tfPoints +
          shortCount * shortPoints +
          essayCount * essayPoints
      ),
    [mcqCount, mcqPoints, tfCount, tfPoints, shortCount, shortPoints, essayCount, essayPoints]
  );

  const resolvedVariantCodes = useMemo(
    () => generateVariantCodeList(Math.max(1, Math.min(20, variantCount)), startCode),
    [variantCount, startCode]
  );

  if (!isOpen) return null;

  const handleAutoBalance10Points = () => {
    const activeParts: Array<{
      key: Question['type'];
      count: number;
      weight: number;
    }> = [];
    if (mcqCount > 0) activeParts.push({ key: 'mcq', count: mcqCount, weight: 1 });
    if (tfCount > 0) activeParts.push({ key: 'true_false', count: tfCount, weight: 2.5 });
    if (shortCount > 0) activeParts.push({ key: 'short_answer', count: shortCount, weight: 1.5 });
    if (essayCount > 0) activeParts.push({ key: 'essay', count: essayCount, weight: 3 });

    if (activeParts.length === 0) return;

    const totalWeight = activeParts.reduce((s, p) => s + p.count * p.weight, 0);
    if (totalWeight <= 0) return;

    const unit = 10 / totalWeight;
    const rawPerQuestion: Record<Question['type'], number> = {
      mcq: mcqCount > 0 ? Math.max(0.05, Math.round(unit * 1 * 20) / 20) : 0,
      true_false: tfCount > 0 ? Math.max(0.05, Math.round(unit * 2.5 * 20) / 20) : 0,
      short_answer: shortCount > 0 ? Math.max(0.05, Math.round(unit * 1.5 * 20) / 20) : 0,
      essay: essayCount > 0 ? Math.max(0.05, Math.round(unit * 3 * 20) / 20) : 0,
    };

    // Adjust last active part so total is exact 10.00
    const order: Question['type'][] = ['essay', 'short_answer', 'true_false', 'mcq'];
    const countsMap: Record<Question['type'], number> = {
      mcq: mcqCount,
      true_false: tfCount,
      short_answer: shortCount,
      essay: essayCount,
    };
    const lastActive = order.find((k) => countsMap[k] > 0);
    if (lastActive) {
      const sumOthers = order
        .filter((k) => k !== lastActive && countsMap[k] > 0)
        .reduce((acc, k) => acc + countsMap[k] * rawPerQuestion[k], 0);
      const remaining = Math.max(0.05, 10 - sumOthers);
      rawPerQuestion[lastActive] = roundPoints(remaining / countsMap[lastActive]);
    }

    if (mcqCount > 0) setMcqPoints(rawPerQuestion.mcq);
    if (tfCount > 0) setTfPoints(rawPerQuestion.true_false);
    if (shortCount > 0) setShortPoints(rawPerQuestion.short_answer);
    if (essayCount > 0) setEssayPoints(rawPerQuestion.essay);
  };

  const handleApplyQuickPreset = (mode: 'all' | '15m' | 'auto_grade') => {
    if (mode === 'all') {
      let budget = MAX_ROOM_SOURCE_QUESTIONS;
      const nextMcq = Math.min(60, availableByType.mcq.length, budget);
      budget -= nextMcq;
      const nextTf = Math.min(30, availableByType.true_false.length, budget);
      budget -= nextTf;
      const nextShort = Math.min(30, availableByType.short_answer.length, budget);
      budget -= nextShort;
      const nextEssay = Math.min(20, availableByType.essay.length, budget);
      setMcqCount(nextMcq);
      setTfCount(nextTf);
      setShortCount(nextShort);
      setEssayCount(nextEssay);
      setDurationMinutes(nextMcq + nextTf + nextShort + nextEssay <= 12 ? 25 : 45);
      return;
    }

    if (mode === '15m') {
      setMcqCount(Math.min(8, availableByType.mcq.length));
      setTfCount(Math.min(2, availableByType.true_false.length));
      setShortCount(Math.min(2, availableByType.short_answer.length));
      setEssayCount(0);
      setDurationMinutes(15);
      return;
    }

    // auto_grade: skip essay so 100% auto-graded
    setMcqCount(Math.min(12, availableByType.mcq.length));
    setTfCount(Math.min(4, availableByType.true_false.length));
    setShortCount(Math.min(4, availableByType.short_answer.length));
    setEssayCount(0);
    setDurationMinutes(35);
  };

  const handleConfirm = () => {
    setFormError(null);
    if (totalSelectedCount === 0) {
      setFormError('Vui lòng chọn ít nhất 1 câu hỏi cho bài thi ôn tập.');
      return;
    }
    if (totalSelectedCount > MAX_ROOM_SOURCE_QUESTIONS) {
      setFormError(
        `Phòng thi từ đề cương hỗ trợ tối đa ${MAX_ROOM_SOURCE_QUESTIONS} câu mỗi đề. Vui lòng giảm bớt số lượng câu hỏi.`
      );
      return;
    }
    if (packedSourceResult.sourceQuestions.length === 0) {
      setFormError('Không có câu hỏi khả dụng trong nguồn đề cương đã chọn.');
      return;
    }

    const config: ExamConfig = {
      title: examTitle.trim() || `Ôn tập: ${studyGuideTitle}`.slice(0, 180),
      chapterFilter: 'de-cuong',
      lessonFilter: 'all',
      lessonTitle: scopeLabel.slice(0, 160),
      mcqCount,
      mcqPoints,
      tfCount,
      tfPoints,
      shortCount,
      shortPoints,
      essayCount,
      essayPoints,
      durationMinutes: Math.max(1, Math.min(180, Math.round(durationMinutes) || 45)),
      examCode: resolvedVariantCodes[0] || '101',
      maxViolations: Math.max(0, Math.min(20, Math.round(maxViolations) || 0)),
      shuffleQuestions,
      shuffleOptions,
    };

    const testBuild = buildVariantFromSourcePool(packedSourceResult.sourceQuestions, config);
    if (testBuild.length === 0) {
      setFormError('Không thể dựng bộ đề thi hợp lệ từ các câu hỏi đã chọn.');
      return;
    }

    onConfirmPush({
      config,
      sourceQuestions: packedSourceResult.sourceQuestions,
      variantCodes: resolvedVariantCodes,
      sourceLabel: `Đề cương ôn tập (${scopeLabel})`,
    });
  };

  const typeRows: Array<{
    type: Question['type'];
    label: string;
    subtitle: string;
    avail: number;
    maxAllowed: number;
    count: number;
    setCount: (v: number) => void;
    points: number;
    setPoints: (v: number) => void;
    surplus: number;
  }> = [
    {
      type: 'mcq',
      label: 'Phần I · Trắc nghiệm (MCQ)',
      subtitle: '4 lựa chọn A, B, C, D — chấm tự động',
      avail: availableByType.mcq.length,
      maxAllowed: Math.min(60, availableByType.mcq.length),
      count: mcqCount,
      setCount: setMcqCount,
      points: mcqPoints,
      setPoints: setMcqPoints,
      surplus: packedSourceResult.surplusByType.mcq,
    },
    {
      type: 'true_false',
      label: 'Phần II · Đúng / Sai',
      subtitle: 'Mỗi câu 4 ý a, b, c, d — chấm tự động theo bậc 0,1 → 1,0 điểm',
      avail: availableByType.true_false.length,
      maxAllowed: Math.min(30, availableByType.true_false.length),
      count: tfCount,
      setCount: setTfCount,
      points: tfPoints,
      setPoints: setTfPoints,
      surplus: packedSourceResult.surplusByType.true_false,
    },
    {
      type: 'short_answer',
      label: 'Phần III · Trả lời ngắn',
      subtitle: 'Học sinh nhập đáp án số — chấm tự động',
      avail: availableByType.short_answer.length,
      maxAllowed: Math.min(30, availableByType.short_answer.length),
      count: shortCount,
      setCount: setShortCount,
      points: shortPoints,
      setPoints: setShortPoints,
      surplus: packedSourceResult.surplusByType.short_answer,
    },
    {
      type: 'essay',
      label: 'Phần IV · Tự luận',
      subtitle: 'Học sinh gõ bài làm / tham khảo đáp án',
      avail: availableByType.essay.length,
      maxAllowed: Math.min(20, availableByType.essay.length),
      count: essayCount,
      setCount: setEssayCount,
      points: essayPoints,
      setPoints: setEssayPoints,
      surplus: packedSourceResult.surplusByType.essay,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="study-guide-online-modal-title"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold text-amber-200 mb-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>Tổ chức phòng thi Online từ Đề cương</span>
            </div>
            <h2
              id="study-guide-online-modal-title"
              className="text-base sm:text-lg font-extrabold truncate"
            >
              Mở phòng ôn tập Online từ đề cương này
            </h2>
            <p className="text-xs text-blue-100/90 mt-0.5 truncate">
              Phạm vi: {scopeLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/75 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Source Pool Info + Reserve Toggle */}
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                <Layers className="w-4 h-4 text-indigo-700 shrink-0" />
                <span>
                  Nguồn câu hỏi đề cương: {guideQuestions.length} câu đang hiển thị
                  {reserveScopeQuestions.length > 0
                    ? ` (+${reserveScopeQuestions.length} câu dự phòng cùng phạm vi)`
                    : ''}
                </span>
              </div>
              <span className="text-[11px] font-bold text-indigo-700 bg-white border border-indigo-200 px-2.5 py-0.5 rounded-lg tabular-nums">
                Kho phòng thi: {packedSourceResult.sourceQuestions.length}/{MAX_ROOM_SOURCE_QUESTIONS} câu
              </span>
            </div>

            {reserveScopeQuestions.length > 0 && (
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer select-none bg-white/85 rounded-xl border border-indigo-200/80 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={includeReserveQuestions}
                  onChange={(e) => setIncludeReserveQuestions(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-500 cursor-pointer shrink-0"
                />
                <span className="leading-snug">
                  <strong className="font-bold text-slate-900">
                    Bổ sung thêm câu dự phòng cùng chương/bài từ Ngân hàng câu hỏi
                  </strong>
                  <span className="block text-[11px] text-slate-500 mt-0.5">
                    Giúp tăng số lượng câu dư để mỗi học sinh / mỗi mã đề nhận tập câu hỏi khác nhau khi làm bài (tối đa {MAX_ROOM_SOURCE_QUESTIONS} câu nguồn).
                  </span>
                </span>
              </label>
            )}
          </div>

          {/* Room Title & Basic Timing */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Tên bài ôn tập / phòng thi
              </label>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="VD: Ôn tập giữa kì I Toán 9"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>Thời gian (phút)</span>
              </label>
              <input
                type="number"
                min={1}
                max={180}
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(Math.max(1, Math.min(180, Number(e.target.value) || 45)))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 tabular-nums"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
                <span>Cảnh báo thoát tab</span>
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={maxViolations}
                onChange={(e) =>
                  setMaxViolations(Math.max(0, Math.min(20, Number(e.target.value) || 0)))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 tabular-nums"
                title="Đặt 0 nếu cho phép ôn tập tự do không giới hạn chuyển tab"
              />
            </div>
          </div>

          {/* Question Counts Selection */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  Tùy chọn số câu mỗi dạng cho mỗi học sinh
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Nếu đề cương nhiều câu, chọn số câu vừa sức mỗi lượt làm — các câu hỏi dư sẽ tự động xoay vòng đổi đề!
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleApplyQuickPreset('15m')}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition cursor-pointer"
                >
                  Đề nhanh 15p
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyQuickPreset('auto_grade')}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 text-[11px] font-bold transition cursor-pointer"
                >
                  100% Chấm tự động
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyQuickPreset('all')}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition cursor-pointer"
                >
                  Chọn tối đa
                </button>
                <button
                  type="button"
                  onClick={handleAutoBalance10Points}
                  disabled={totalSelectedCount === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-800 text-[11px] font-bold transition cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Chia thang 10đ</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {typeRows.map((row) => (
                <div
                  key={row.type}
                  className={`rounded-2xl border p-3.5 space-y-2.5 transition ${
                    row.avail === 0
                      ? 'bg-slate-50 border-slate-200 opacity-70'
                      : row.count > 0
                        ? 'bg-white border-blue-200 shadow-2xs'
                        : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">{row.label}</div>
                      <div className="text-[11px] text-slate-500">{row.subtitle}</div>
                    </div>
                    <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums shrink-0">
                      Có {row.avail} câu
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Số câu / đề
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={row.maxAllowed}
                        disabled={row.avail === 0}
                        value={row.count}
                        onChange={(e) => {
                          const v = Math.max(
                            0,
                            Math.min(row.maxAllowed, Math.round(Number(e.target.value) || 0))
                          );
                          row.setCount(v);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs font-extrabold text-slate-900 tabular-nums disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Điểm / câu
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step={0.05}
                        disabled={row.avail === 0}
                        value={row.points}
                        onChange={(e) =>
                          row.setPoints(
                            roundPoints(Math.max(0, Math.min(10, Number(e.target.value) || 0)))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 tabular-nums disabled:bg-slate-100"
                      />
                    </div>
                  </div>

                  {row.surplus > 0 && row.count > 0 && (
                    <div className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
                      <Shuffle className="w-3 h-3 shrink-0" />
                      <span>Dư {row.surplus} câu — tự động đổi câu giữa các mã đề</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Shuffling & Variant Codes */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Shuffle className="w-4 h-4 text-blue-700" />
                <span>Cấu hình trộn mã đề &amp; xoay vòng câu hỏi dư</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-600">
                Mã đề: {resolvedVariantCodes.slice(0, 4).join(', ')}
                {resolvedVariantCodes.length > 4
                  ? `, ... (${resolvedVariantCodes.length} mã)`
                  : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Số mã đề sinh ngẫu nhiên (1–20 mã)
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={variantCount}
                  onChange={(e) =>
                    setVariantCount(
                      Math.max(1, Math.min(20, Math.round(Number(e.target.value) || 1)))
                    )
                  }
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Mã đề bắt đầu
                </label>
                <input
                  type="text"
                  value={startCode}
                  onChange={(e) => setStartCode(e.target.value.slice(0, 12))}
                  placeholder="101"
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer select-none bg-white rounded-xl border border-slate-200 px-3 py-2">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-500 cursor-pointer shrink-0"
                />
                <span>
                  <strong className="font-bold text-slate-900">
                    Đổi câu hỏi dư &amp; đảo thứ tự câu
                  </strong>
                  <span className="block text-[11px] text-slate-500">
                    Mỗi mã đề rút ngẫu nhiên bộ câu khác nhau nếu có câu dư
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer select-none bg-white rounded-xl border border-slate-200 px-3 py-2">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-500 cursor-pointer shrink-0"
                />
                <span>
                  <strong className="font-bold text-slate-900">
                    Đảo đáp án A/B/C/D &amp; các ý Đúng/Sai
                  </strong>
                  <span className="block text-[11px] text-slate-500">
                    Tự động xáo trộn phương án và đồng bộ đáp án đúng
                  </span>
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer Summary + Actions */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-700 space-y-0.5">
            <div className="font-extrabold text-slate-900 tabular-nums">
              Mỗi học sinh làm: {totalSelectedCount} câu · Thang {totalMaxScore} điểm ·{' '}
              {durationMinutes} phút
            </div>
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                {packedSourceResult.totalSurplus > 0
                  ? `Có ${packedSourceResult.totalSurplus} câu dư sẽ thay đổi câu hỏi giữa ${resolvedVariantCodes.length} mã đề.`
                  : `Đảo thứ tự câu hỏi và đáp án trên ${resolvedVariantCodes.length} mã đề.`}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={totalSelectedCount === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>Chuyển sang mở phòng thi Online</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
