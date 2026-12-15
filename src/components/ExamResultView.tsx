import React, { useEffect, useMemo, useState } from 'react';
import { ExamSubmission, Question, StudentAnswer } from '../types/math';
import { useAuth } from '../contexts/AuthContext';
import { SYSTEM_BRAND_NAME } from '../utils/branding';
import { MathView } from './MathView';
import { QuestionImagesBlock } from './QuestionImagesBlock';
import confetti from 'canvas-confetti';
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  RotateCcw,
  BookOpen,
  AlertTriangle,
  FileText,
  Download,
  Loader2,
  Cloud,
  Lock,
  CheckCircle2,
  XCircle,
  Eye,
  HelpCircle,
} from 'lucide-react';

interface ExamResultViewProps {
  submission: ExamSubmission;
  cloudSyncState?: 'syncing' | 'synced' | 'pending';
  onRetrySync?: () => void;
  onRetake: () => void;
  onGoToTheory: () => void;
}

const formatScore = (val: number): string => {
  if (!Number.isFinite(val)) return '0';
  return Number(val.toFixed(2)).toString().replace('.',',');
};

export const ExamResultView: React.FC<ExamResultViewProps> = ({
  submission,
  cloudSyncState = 'synced',
  onRetrySync,
  onRetake,
  onGoToTheory,
}) => {
  const { getActiveBranding } = useAuth();
  const effectiveBranding =
    submission.teacherBranding || getActiveBranding(submission.studentClass);
  const enrichedSubmission: ExamSubmission = {
    ...submission,
    teacherBranding: effectiveBranding,
  };
  const [exportingFormat, setExportingFormat] = useState<'none' | 'pdf' | 'word'>('none');
  const [exportError, setExportError] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'wrong' | 'partial' | 'essay' | 'unanswered' | 'unknown'>('all');

  const canReviewAnswers = Boolean(
    submission.allowAnswerReview && submission.questionsSnapshot.length > 0
  );

  const handleDownloadResult = async (format: 'pdf' | 'word') => {
    if (exportingFormat !== 'none') return;
    setExportingFormat(format);
    setExportError(null);
    try {
      const exportOptions = { summaryOnly: !canReviewAnswers };
      if (format === 'pdf') {
        await (await import('../services/pdfExportService')).exportExamResultToPdf(enrichedSubmission, effectiveBranding, exportOptions);
      } else {
        await (await import('../services/wordExportService')).exportExamResultToWord(enrichedSubmission, effectiveBranding, exportOptions);
      }
    } catch (err) {
      console.error(`Export result ${format} failed:`, err);
      setExportError(
        format === 'pdf'
          ? 'Không thể tạo file PDF lúc này. Vui lòng thử lại.'
          : 'Không thể tạo file Word lúc này. Vui lòng thử lại.'
      );
    } finally {
      setExportingFormat('none');
    }
  };

  useEffect(() => {
    if (submission.totalScore >= 7.0 && submission.status !== 'locked') {
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch (e) {
        // ignore
      }
    }
  }, [submission]);

  const getRank = (score: number, maxScore: number) => {
    const normalized = maxScore > 0 ? (score / maxScore) * 10 : score;
    if (normalized >= 9.0) return { label: 'Xuất Sắc', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' };
    if (normalized >= 8.0) return { label: 'Giỏi', color: 'text-blue-600 bg-blue-50 border-blue-200' };
    if (normalized >= 6.5) return { label: 'Khá', color: 'text-cyan-600 bg-cyan-50 border-cyan-200' };
    if (normalized >= 5.0) return { label: 'Trung Bình', color: 'text-amber-600 bg-amber-50 border-amber-200' };
    return { label: 'Cần Cố Gắng Thêm', color: 'text-rose-600 bg-rose-50 border-rose-200' };
  };

  const maxScore = submission.maxScore || 10;
  const rank = getRank(submission.totalScore, maxScore);
  const minutes = Math.floor(submission.durationSeconds / 60);
  const seconds = submission.durationSeconds % 60;

  const isQuestionAnswered = (q: Question, ans?: StudentAnswer): boolean => {
    if (!ans) return false;
    if (q.type === 'mcq') return ans.selectedOption !== undefined;
    if (q.type === 'true_false') {
      return Boolean(ans.tfSelections && Object.keys(ans.tfSelections).length > 0);
    }
    if (q.type === 'short_answer') return Boolean((ans.shortAnswerText || '').trim());
    if (q.type === 'essay') return Boolean((ans.essayAnswerText || '').trim());
    return false;
  };

  const reviewItems = useMemo(() => {
    if (!canReviewAnswers) return [];
    const parts716={mcq:0,true_false:0,short_answer:0,essay:0};
    return submission.questionsSnapshot.map((q, idx) => {
      const ans = submission.answers[q.id];
      const qScore = submission.questionScores?.[q.id] || {
        earned: 0,
        max: q.defaultPoints || 0,
      };
      const answered = isQuestionAnswered(q, ans);
      const isFull = qScore.max > 0 ? qScore.earned >= qScore.max : false;
      const isPartial = qScore.earned > 0 && qScore.earned < qScore.max;
      const number716=++parts716[q.type];
      const group716 = !answered ? 'unanswered' : q.type==='essay' ? 'essay' :
        !submission.questionScores?.[q.id] || !(qScore.max>0) ? 'unknown' :
        isFull ? 'correct' : isPartial ? 'partial' : 'wrong';
      return { q, idx, ans, qScore, answered, isFull, isPartial, group716, number716 };
    });
  }, [canReviewAnswers, submission]);
  const filteredReviewItems = reviewFilter==='all'? reviewItems:reviewItems.filter(x=>x.group716===reviewFilter);
  const groups716 = [
    ['all','Tất cả'],['correct','Đúng'],['partial','Đúng một phần'],['wrong','Sai'],
    ['unanswered','Bỏ trống'],['essay','Tự luận đã làm'],['unknown','Thiếu điểm chi tiết']
  ] as const;
  const hasEssay716 = Boolean(submission.partCounts?.essay || submission.essayMaxScore);
  const parts716 = [
    ['I · Trắc nghiệm',submission.mcqScore,submission.mcqMaxScore,submission.partCounts?.mcq],
    ['II · Đúng / Sai',submission.tfScore,submission.tfMaxScore,submission.partCounts?.true_false],
    ['III · Trả lời ngắn',submission.shortScore,submission.shortMaxScore,submission.partCounts?.short_answer],
    ['IV · Tự luận',submission.essayScore,submission.essayMaxScore,submission.partCounts?.essay]
  ] as const;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Banner Result Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-md text-center space-y-5">
        <div className="inline-flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-slate-600">
          <span>KẾT QUẢ KIỂM TRA MÔN TOÁN 9</span>
          <span>•</span>
          <span>MÃ ĐỀ: {submission.examCode}</span>
          <span>•</span>
          <span className="text-blue-700">
            {effectiveBranding.isPersonalized
              ? `${effectiveBranding.displayName}${effectiveBranding.schoolName ? ` (${effectiveBranding.schoolName})` : ''}`
              : SYSTEM_BRAND_NAME}
          </span>
        </div>

        <div style={{background:'linear-gradient(115deg,#102844,#104461)',borderRadius:20,padding:'20px 12px',color:'white'}}>
          <div style={{fontSize:14,fontWeight:600,color:'#bae6fd'}}>{submission.examTitle || 'Bài kiểm tra'} </div>
          <div style={{fontSize:46,fontWeight:800,lineHeight:1.5}}>
            {formatScore(submission.totalScore)} <span style={{color:'#c5dfed',fontSize:22}}>/ {formatScore(maxScore)}</span>
          </div>
          <p style={{fontSize:14,color:'#e1f6fe'}}>{hasEssay716?'Điểm tạm tính · Tự luận chờ giáo viên chấm':submission.status==='locked'?'Bài đã khóa':'Xếp loại · '+rank.label}</p>
        </div>

        {/* Student & Submission Info Badges */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600 pt-2 border-t border-slate-100">
          <div>
            Thí sinh: <strong className="text-slate-900">{submission.studentName}</strong>
          </div>
          <div>•</div>
          <div>
            Lớp: <strong className="text-slate-900">{submission.studentClass}</strong>
          </div>
          <div>•</div>
          <div>
            Số báo danh: <strong className="text-slate-900">{submission.studentId}</strong>
          </div>
          <div>•</div>
          <div className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Thời gian: {minutes}p {seconds}s</span>
          </div>
        </div>

        {/* Status & Anti-cheat Summary */}
        <div className="pt-2">
          {submission.status === 'locked' ? (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-xs flex items-center justify-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
              <span className="font-bold">
                BÀI LÀM ĐÃ BỊ TỰ ĐỘNG KHÓA DO VI PHẠM QUY CHẾ THI ({submission.violationCount} LẦN CHUYỂN TAB)
              </span>
            </div>
          ) : submission.violationCount === 0 ? (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Không có cảnh báo được ghi nhận.</span>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Ghi nhận {submission.violationCount} lần cảnh báo trong phòng thi màn hình.</span>
            </div>
          )}

          {submission.autoSubmittedReason && submission.status !== 'locked' && (
            <div className="mt-2 p-3 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold flex items-center justify-center gap-2">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{submission.autoSubmittedReason}</span>
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-semibold border ${
                cloudSyncState === 'synced'
                  ? 'bg-sky-50 text-sky-800 border-sky-200'
                  : cloudSyncState === 'syncing'
                    ? 'bg-slate-50 text-slate-600 border-slate-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {cloudSyncState === 'syncing' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Cloud className="w-3.5 h-3.5" />
              )}
              <span>
                {cloudSyncState === 'synced'
                  ? 'Đã đồng bộ kết quả lên Cloud cho Giáo viên'
                  : cloudSyncState === 'syncing'
                    ? 'Đang gửi kết quả lên Cloud...'
                    : 'Mạng gián đoạn: tạm lưu & đang tự động đồng bộ lại'}
              </span>
            </span>
            {cloudSyncState === 'pending' && onRetrySync && (
              <button
                type="button"
                onClick={onRetrySync}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Gửi lại ngay</span>
              </button>
            )}
          </div>
        </div>

        {/* Violation Log Detail if any */}
        {submission.violationLogs.length > 0 && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>Biên bản ghi nhận vi phạm chống gian lận:</span>
            </div>
            <div className="space-y-1">
              {submission.violationLogs.map((log, lIdx) => (
                <div key={lIdx} className="text-slate-600 flex items-start gap-2 text-[11px]">
                  <span className="font-mono font-bold text-rose-600">{log.timestamp}:</span>
                  <span>{log.reason}</span>
                </div>
              ))}
            </div>
          </div>
        )}



        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={() => handleDownloadResult('pdf')}
            disabled={exportingFormat !== 'none'}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
          >
            {exportingFormat === 'pdf' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{exportingFormat === 'pdf' ? 'Đang tạo PDF...' : 'Tải kết quả (PDF)'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadResult('word')}
            disabled={exportingFormat !== 'none'}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
          >
            {exportingFormat === 'word' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            <span>{exportingFormat === 'word' ? 'Đang tạo Word...' : 'Tải kết quả Word (.docx)'}</span>
          </button>
          <button
            type="button"
            onClick={onRetake}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>
              {submission.onlineRoomCode ? 'Ôn luyện lại đề phòng thi' : 'Làm đề thi khác'}
            </span>
          </button>
          <button
            type="button"
            onClick={onGoToTheory}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Ôn tập lại kiến thức</span>
          </button>
        </div>

        {exportError && (
          <div className="text-xs text-rose-600 font-semibold">{exportError}</div>
        )}
      </div>

      {/* Detailed Answer Review when Teacher permits vs Security Lock Notice */}
      {canReviewAnswers ? (
        <div className="space-y-4">
          <section className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900">Điểm từng phần</h3>
            {parts716.map(([label,earned,max,count],i)=>{
              if(!count&&!max)return null;
              const waiting=i===3;
              const valid=typeof max==='number'&&max>0&&Number.isFinite(earned);
              return <div key={label}>
                <div style={{display:'flex',alignItems:'center',flexWrap:'wrap',justifyContent:'space-between',gap:5,fontSize:14}}>
                  <span>{label} {count? <small style={{color:'#526580'}}>· {count} câu</small>:null}</span>
                  <b style={{color:waiting?'#92400e':'#075985'}}>{waiting?'Chờ chấm':valid?formatScore(earned):'—'}{max?' / '+formatScore(max):''}</b>
                </div>
                {!waiting&&valid&&<div style={{marginTop:6,height:7,borderRadius:9,background:'#e5eef5',overflow:'hidden'}}>
                  <div style={{height:'100%',background:'#07857d',width:Math.min(100,Math.max(0,100*earned/max))+'%'}}/>
                </div>}
              </div>
            })}
            <h3 className="font-bold text-slate-900">Xem lại bài làm</h3>
            <div className="flex flex-wrap gap-2">
              {groups716.map(([key,label])=>{
                const n=key==='all'?reviewItems.length:reviewItems.filter(x=>x.group716===key).length;
                if(!n&&key!==reviewFilter)return null;
                return <button type="button" aria-pressed={reviewFilter===key} key={key}
                  onClick={()=>setReviewFilter(key)}
                  style={{minHeight:42,borderRadius:12,padding:'7px 12px',fontSize:13,fontWeight:600,cursor:'pointer',
                    background:reviewFilter===key?'#134e84':'#edf3f9',color:reviewFilter===key?'white':'#183652'}}>
                  {label} ({n})
                </button>
              })}
            </div>
          </section>
          {/* Question-by-Question Comparison Cards */}
          {filteredReviewItems.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center text-xs text-slate-500">
              Không có câu hỏi nào thuộc nhóm lọc này.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReviewItems.map(({ q, idx, ans, qScore, answered, isFull, isPartial, group716, number716 }) => {
                const typeLabel =
                  q.type === 'mcq'
                    ? 'Trắc nghiệm 4 lựa chọn'
                    : q.type === 'true_false'
                      ? 'Trắc nghiệm Đúng / Sai'
                      : q.type === 'short_answer'
                        ? 'Trả lời ngắn'
                        : 'Tự luận';

                const badgeClass = ['essay','unknown','unanswered'].includes(group716)?'bg-slate-50 border-slate-200 text-slate-700':isFull
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : isPartial
                    ? 'bg-amber-50 border-amber-200 text-amber-700'
                    : 'bg-rose-50 border-rose-200 text-rose-700';

                return (
                  <div
                    key={q.id}
                    className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-xs space-y-4 overflow-x-auto"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-700 text-white text-xs font-extrabold">
                          Phần {({mcq:'I',true_false:'II',short_answer:'III',essay:'IV'})[q.type]} · Câu {number716}
                        </span>
                        <span className="text-xs font-bold text-slate-600">{typeLabel}</span>
                        {!answered && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold">
                            <HelpCircle className="w-3 h-3" />
                            Chưa làm
                          </span>
                        )}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-extrabold ${badgeClass}`}
                      >
                        {group716!=='correct'&&group716!=='wrong'?null:isFull ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {group716==='unknown'?'Thiếu điểm chi tiết':q.type==='essay'?(answered?'Chờ chấm':'Bỏ trống'):group716==='partial'?'Đúng một phần · '+formatScore(qScore.earned)+'/'+formatScore(qScore.max):formatScore(qScore.earned)+'/'+formatScore(qScore.max)+' điểm'}
                        </span>
                      </span>
                    </div>

                    <div className="text-sm text-slate-900 font-medium leading-relaxed">
                      <MathView text={q.prompt} images={q.images} />
                      <QuestionImagesBlock question={q} compact className="mt-2" />
                    </div>

                    {q.type === 'mcq' && q.options && (
                      <div className="grid grid-cols-1 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = ans?.selectedOption === optIdx;
                          const isCorrect = q.correctOptionIndex === optIdx;
                          const optionBoxClass = isCorrect
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                            : isSelected
                              ? 'bg-rose-50 border-rose-300 text-rose-950'
                              : 'bg-slate-50 border-slate-200 text-slate-700';

                          return (
                            <div
                              key={optIdx}
                              className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm ${optionBoxClass}`}
                            >
                              <div className="min-w-0 flex-1">
                                <MathView text={opt} images={q.images} />
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {isSelected && (
                                  <span
                                    className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                                      isCorrect
                                        ? 'bg-emerald-200/80 text-emerald-900'
                                        : 'bg-rose-200/80 text-rose-900'
                                    }`}
                                  >
                                    Bạn chọn
                                  </span>
                                )}
                                {isCorrect && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Đáp án đúng
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {q.type === 'true_false' && q.tfStatements && (
                      <div className="overflow-x-auto rounded-2xl border border-slate-200">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-100 text-slate-700">
                              <th className="p-2.5 text-left font-bold">Mệnh đề</th>
                              <th className="p-2.5 text-center font-bold w-24">Bạn chọn</th>
                              <th className="p-2.5 text-center font-bold w-24">Đáp án</th>
                              <th className="p-2.5 text-center font-bold w-16">KQ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {q.tfStatements.map((stmt, sIdx) => {
                              const letter = String.fromCharCode(97 + sIdx);
                              const studentVal = ans?.tfSelections?.[stmt.id];
                              const ok = studentVal === stmt.isCorrect;
                              const studentText =
                                studentVal === true
                                  ? 'Đúng'
                                  : studentVal === false
                                    ? 'Sai'
                                    : 'Chưa chọn';
                              return (
                                <tr key={stmt.id} className={ok ? 'bg-emerald-50/60' : 'bg-rose-50/50'}>
                                  <td className="p-2.5 text-slate-800">
                                    <span className="font-bold mr-1">{letter})</span>
                                    <MathView text={stmt.statement} images={q.images} />
                                    {stmt.explanation && (
                                      <div className="mt-1 text-[11px] text-slate-600">
                                        <span className="font-semibold text-blue-800">Giải thích: </span>
                                        <MathView text={stmt.explanation} images={q.images} />
                                      </div>
                                    )}
                                  </td>
                                  <td
                                    className={`p-2.5 text-center font-bold ${
                                      ok ? 'text-emerald-700' : 'text-rose-700'
                                    }`}
                                  >
                                    {studentText}
                                  </td>
                                  <td className="p-2.5 text-center font-extrabold text-slate-900">
                                    {stmt.isCorrect ? 'Đúng' : 'Sai'}
                                  </td>
                                  <td className="p-2.5 text-center">
                                    {ok ? (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                                    ) : (
                                      <XCircle className="w-4 h-4 text-rose-600 mx-auto" />
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {q.type === 'short_answer' && (
                      <div
                        className={`p-3.5 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-3 ${
                          isFull
                            ? 'bg-emerald-50 border-emerald-200'
                            : 'bg-rose-50 border-rose-200'
                        }`}
                      >
                        <div className="space-y-1">
                          <div>
                            Câu trả lời của bạn:{' '}
                            <strong className="font-mono text-slate-900">
                              {ans?.shortAnswerText?.trim() || '(để trống)'}
                            </strong>
                          </div>
                          <div>
                            Đáp án chính xác:{' '}
                            <strong className="font-mono text-emerald-700">
                              {q.shortAnswerKey || '—'}
                            </strong>
                          </div>
                        </div>
                        <span
                          className={`font-extrabold ${
                            isFull ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isFull ? '✓ Chính xác' : '✗ Chưa đúng'}
                        </span>
                      </div>
                    )}

                    {q.type === 'essay' && (
                      <div className="space-y-2.5 text-xs">
                        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                          <div className="font-bold text-slate-700 mb-1">Bài làm của bạn:</div>
                          <div className="whitespace-pre-wrap text-slate-900">
                            {ans?.essayAnswerText?.trim() || '(Chưa nhập nội dung tự luận)'}
                          </div>
                        </div>
                        {q.essaySolution && (
                          <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200">
                            <div className="font-bold text-blue-900 mb-1">
                              Đáp án mẫu &amp; lời giải gợi ý:
                            </div>
                            <div className="text-slate-800">
                              <MathView text={q.essaySolution} images={q.images} />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {q.explanation && (
                      <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200 text-xs text-slate-800 leading-relaxed">
                        <span className="font-extrabold text-sky-900">Lời giải &amp; hướng dẫn: </span>
                        <MathView text={q.explanation} images={q.images} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-blue-700" />
          </div>
          <div className="space-y-1 text-left">
            <h3 className="text-sm font-extrabold text-slate-900">
              Bảo mật kết quả làm bài
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {submission.onlineRoomCode
                ? 'Giáo viên chưa bật quyền xem đáp án cho phòng thi này. Hệ thống chỉ thông báo '
                : 'Hệ thống đã tắt chức năng xem kết quả đúng/sai của từng câu sau khi làm bài và chỉ thông báo '}
              <strong>điểm số đạt được trên tổng số điểm</strong> (
              <strong>
                {formatScore(submission.totalScore)}/{formatScore(maxScore)}
              </strong>
              ).{' '}
              {submission.onlineRoomCode
                ? 'Bạn có thể bấm "Ôn luyện lại đề phòng thi" để tự luyện tập thêm khi link phòng thi còn mở.'
                : 'Bạn có thể bấm "Ôn tập lại kiến thức" hoặc thử sức với đề thi khác.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

