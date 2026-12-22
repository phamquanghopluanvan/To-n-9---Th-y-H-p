import { MathView } from './MathView';
import React, { useMemo, useState, useEffect } from 'react';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import { ExamSubmission, StudentInfo } from '../types/math';
import { CloudExamRecord, normalizeClassName, useAuth } from '../contexts/AuthContext';
import { lazyWithRetry } from '../utils/lazyWithRetry';
// V06: only teacher statistics require the live question bank on this page.
const BankStat = lazyWithRetry(async () => {
  const { useQuestionBank } = await import('../services/questionBankStore');
  function Count({detail = false}: {detail?: boolean}) {
    const {allQuestions, customQuestions} = useQuestionBank();
    if (detail) return <>{customQuestions.length
      ? `Gồm ${customQuestions.length} câu hỏi giáo viên bổ sung`
      : 'Đủ 4 dạng chuẩn GDPT 2018'}</>;
    return <>{allQuestions.length.toLocaleString('vi-VN')}</>;
  }
  return {default: Count};
});

import { formatVisitCount, getVisitStats, VisitStats } from '../utils/visitCounter';
import {
  ArrowRight,
  BookOpen,
  FileCheck2,
  Gamepad2,
  GraduationCap,
  PenTool,
  ShieldCheck,
  Search,
  Trophy,
  Clock,
  BarChart3,
  Database,
  FileSpreadsheet,
  Eye,
  CalendarCheck2,
} from 'lucide-react';
const quick: Record<string, [string, string[], number, string]> = {
  'chuong-1': ['Cặp số $(2; -1)$ là nghiệm của phương trình nào sau đây?', ['$x + y = 1$', '$2x - y = 3$', '$x - 2y = 0$'], 0, 'Thay $x=2, y=-1$ vào vế trái: $2 + (-1) = 1$, đúng với $x+y=1$.'],
  'chuong-2': ['Nghiệm của bất phương trình $2x - 6 > 0$ là gì?', ['$x > -3$', '$x > 3$', '$x < 3$'], 1, 'Chuyển $-6$ sang vế phải được $2x > 6$, chia hai vế cho $2 > 0$ thu được $x > 3$.'],
  'chuong-3': ['Giá trị của biểu thức $\\sqrt{(-5)^2}$ bằng bao nhiêu?', ['$-5$', '$5$', '$25$'], 1, 'Áp dụng hằng đẳng thức $\\sqrt{A^2} = |A|$, ta có $\\sqrt{(-5)^2} = |-5| = 5$.'],
  'chuong-4': ['Trong tam giác vuông có cạnh huyền $10\\text{ cm}$, cạnh đối của góc $30^\\circ$ dài bao nhiêu?', ['$5\\text{ cm}$', '$5\\sqrt{3}\\text{ cm}$', '$10\\text{ cm}$'], 0, 'Cạnh góc vuông bằng cạnh huyền nhân $\\sin 30^\\circ = 10 \\cdot \\frac{1}{2} = 5\\text{ cm}$.'],
  'chuong-5': ['Đường tròn tâm $O$ bán kính $5\\text{ cm}$ và đường thẳng $d$ cách $O$ một khoảng $5\\text{ cm}$. Vị trí tương đối của $d$ và $(O)$ là gì?', ['Cắt nhau tại 2 điểm', 'Tiếp xúc nhau', 'Không giao nhau'], 1, 'Khi khoảng cách $d = R = 5\\text{ cm}$, đường thẳng là tiếp tuyến của đường tròn.'],
  'chuong-6': ['Đồ thị hàm số $y = -2x^2$ đi qua điểm nào dưới đây?', ['$(1; 2)$', '$(2; -8)$', '$(-1; 2)$'], 1, 'Thay $x=2$ vào hàm số được $y = -2 \\cdot 2^2 = -8$. Với $a < 0$, đồ thị nằm phía dưới trục hoành.'],
  'chuong-7': ['Khảo sát $40$ học sinh, có $10$ bạn đạt điểm giỏi. Tần số tương đối là bao nhiêu?', ['$20\\%$', '$25\\%$', '$40\\%$'], 1, 'Tần số tương đối bằng $f = \\frac{10}{40} \\cdot 100\\% = 25\\%$.'],
  'chuong-8': ['Gieo một xúc xắc cân đối một lần. Xác suất xuất hiện mặt có số chấm chẵn bằng bao nhiêu?', ['$1/6$', '$1/3$', '$1/2$'], 2, 'Có $3$ kết quả thuận lợi ($2, 4, 6$) trong $6$ kết quả đồng khả năng, nên $P = 3/6 = 1/2$.'],
  'chuong-9': ['Tứ giác $ABCD$ nội tiếp đường tròn có $\\widehat{A} = 70^\\circ$. Số đo góc đối $\\widehat{C}$ bằng bao nhiêu?', ['$110^\\circ$', '$70^\\circ$', '$140^\\circ$'], 0, 'Tổng hai góc đối của tứ giác nội tiếp luôn bằng $180^\\circ$, nên $\\widehat{C} = 180^\\circ - 70^\\circ = 110^\\circ$.'],
  'chuong-10': ['Hình trụ có bán kính đáy $r = 3\\text{ cm}$ và chiều cao $h = 5\\text{ cm}$ có thể tích là bao nhiêu?', ['$15\\pi\\text{ cm}^3$', '$30\\pi\\text{ cm}^3$', '$45\\pi\\text{ cm}^3$'], 2, 'Thể tích hình trụ bằng $V = \\pi r^2 h = \\pi \\cdot 3^2 \\cdot 5 = 45\\pi\\text{ cm}^3$.'],
  'hoat-dong-thuc-hanh': ['Để đo chiều cao cột cờ khi biết khoảng cách $12\\text{ m}$ từ chân cột và góc nâng $45^\\circ$, chiều cao cột cờ bằng bao nhiêu?', ['$6\\text{ m}$', '$12\\text{ m}$', '$12\\sqrt{2}\\text{ m}$'], 1, 'Ta có $h = 12 \\cdot \\tan 45^\\circ = 12 \\cdot 1 = 12\\text{ m}$.'],
};

function Challenge({id}: {id:string}) {
  const [picked, pick] = useState<number>();
  const [question, choices, key, reason] = quick[id];
  return <div className="space-y-3 pt-3 text-sm">
    <MathView text={question}/>
    <div className="grid gap-1.5">{choices.map((value,i) =>
      <button key={i} type="button" aria-pressed={picked===i} onClick={()=>pick(i)}
        className={'text-left rounded-lg border p-2.5 cursor-pointer '+(picked!==i ? 'border-slate-200 bg-white hover:border-teal-500' : i===key?'border-teal-700 bg-teal-50':'border-orange-500 bg-orange-50')}>
        {String.fromCharCode(65+i)}. {value}
      </button>)}</div>
    <div aria-live="polite">{picked!==undefined && <><b>{picked===key?'Chính xác! ':'Thử lại nhé. '}</b><MathView text={reason}/></>}</div>
    {picked!==undefined && <button type="button" className="text-teal-800 underline cursor-pointer" onClick={()=>pick(undefined)}>Làm lại</button>}
  </div>
}

const A_STEPS = [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2];

function GraphLab() {
  const [stepIdx, setStepIdx] = useState(5); // Default a = 1
  const a = A_STEPS[stepIdx] ?? 1;
  const uid = React.useId().replace(/[^a-z0-9]/gi, '');
  const ox = 210;
  const oy = 104;
  const sc = 36;
  const points = Array.from({ length: 49 }, (_, i) => {
    const xVal = -3 + (i * 6) / 48;
    const yVal = a * xVal * xVal;
    const sx = ox + xVal * sc;
    const sy = oy - yVal * sc;
    return `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)} ${Math.max(4, Math.min(198, sy)).toFixed(1)}`;
  }).join(' ');
  const aLabel = a === 1 ? '' : a === -1 ? '−' : String(a).replace('-', '−').replace('.', ',');
  const p1y = oy - a * sc;

  return (
    <div className="min-w-0 rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-white">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-teal-200">Parabol y = ax² (Toán 9)</span>
        <span className="font-serif text-lg italic">y = {aLabel}x²</span>
      </div>
      <svg
        viewBox="0 0 420 202"
        className="w-full"
        role="img"
        aria-label={`Parabol y = ${a}x², đỉnh O(0; 0), đi qua (1; ${a}) và (-1; ${a})`}
      >
        <defs>
          <pattern id={uid + 'grid'} width="36" height="36" patternUnits="userSpaceOnUse" x={ox} y={oy}>
            <path d="M36 0H0V36" fill="none" stroke="#92bdce" strokeOpacity=".26" />
          </pattern>
        </defs>
        <rect y="6" width="420" height="190" fill={`url(#${uid}grid)`} />
        <path
          d={`M8 ${oy}H411l-6-4m6 4-6 4M${ox} 195V6l-4 6m4-6 4 6`}
          stroke="#b3ced8"
          fill="none"
        />
        <g fill="#cde3ea" fontSize="12">
          <text x="400" y={oy - 8}>x</text>
          <text x={ox + 9} y="15">y</text>
          {[-3, -2, -1, 0, 1, 2, 3].map((v) => (
            <text key={v} textAnchor="middle" x={ox + v * sc} y={oy + 16}>
              {v}
            </text>
          ))}
          {[-2, -1, 1, 2].map((v) => (
            <text key={v} x={ox - 16} y={oy - v * sc + 4} textAnchor="end">
              {v}
            </text>
          ))}
        </g>
        <path d={points} stroke="#52e2ce" strokeWidth="3.5" fill="none" />
        <line x1={ox - sc} y1={p1y} x2={ox + sc} y2={p1y} stroke="#ffcb75" strokeDasharray="4 4" opacity=".8" />
        <circle cx={ox - sc} cy={p1y} r="4.5" fill="#ffffff" stroke="#132e48" strokeWidth="1.5" />
        <circle cx={ox + sc} cy={p1y} r="4.5" fill="#ffffff" stroke="#132e48" strokeWidth="1.5" />
        <circle cx={ox} cy={oy} r="5.5" fill="#ffbd62" stroke="#132e48" strokeWidth="2" />
        <rect x={ox - 46} width="92" y={a > 0 ? oy + 18 : oy - 42} height="24" rx="8" fill="#ffcf87" />
        <text textAnchor="middle" fontSize="13" fontWeight="700" x={ox} y={a > 0 ? oy + 34 : oy - 26} fill="#142e48">
          A(±1; {String(a).replace('-', '−').replace('.', ',')})
        </text>
      </svg>
      <div className="flex items-center gap-3 text-sm font-semibold">
        <span>a = −2</span>
        <input
          className="min-w-0 flex-1 h-6 accent-teal-300 cursor-pointer"
          aria-label="Hệ số a"
          type="range"
          min="0"
          max={A_STEPS.length - 1}
          value={stepIdx}
          onChange={(e) => setStepIdx(Number(e.target.value))}
        />
        <span>a = 2</span>
        <button
          type="button"
          onClick={() => setStepIdx(5)}
          className="border border-white/30 rounded-lg px-3 py-1.5 cursor-pointer hover:bg-white/10"
        >
          Về a = 1
        </button>
      </div>
      <p className="mt-2 text-xs text-slate-200" aria-live="polite">
        Với a = {String(a).replace('.', ',')} {a > 0 ? '> 0, bề lõm hướng lên trên (O là điểm thấp nhất).' : '< 0, bề lõm hướng xuống dưới (O là điểm cao nhất).'}
      </p>
    </div>
  );
}

const fold=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]/g,'');
const symbols=['{ ax+by', 'ax+b > 0', '√A', 'sin α', '⊙(O; R)', 'y = ax²', 'fᵢ / N', 'P(A)', 'ABCD', 'V = πr²h', '△★'];

const ROMAN_MAP: Record<number, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
  9: 'IX',
  10: 'X',
};

function formatChapterHeader(term: 1 | 2 | 'chuyende', num: number | string): string {
  if (term === 'chuyende') return 'HOẠT ĐỘNG THỰC HÀNH';
  const roman = typeof num === 'number' && ROMAN_MAP[num] ? ROMAN_MAP[num] : String(num);
  return `${term === 1 ? 'HỌC KÌ I' : 'HỌC KÌ II'} - Chương ${roman}`;
}

interface OverviewViewProps {
  studentInfo: StudentInfo;
  submissions: ExamSubmission[];
  visitStats?: VisitStats;
  onOpenLearning: (chapterId?: string, subTab?: 'theory' | 'sgk') => void;
  onOpenAssessment: (subTab?: 'practice' | 'exam', chapterId?: string) => void;
  onOpenGame: () => void;
  onOpenTeacherWorkspace?: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  studentInfo,
  submissions,
  visitStats,
  onOpenLearning,
  onOpenAssessment,
  onOpenGame,
  onOpenTeacherWorkspace,
}) => {
  const {
    user,
    teacherSession,
    isAdmin,
    canAccessTeacherTools,
    managedClasses,
    subscribeCloudSubmissions,
    getActiveBranding,
  } = useAuth();
  const activeBranding = getActiveBranding(studentInfo.className);

  const [cloudSubmissions, setCloudSubmissions] = useState<CloudExamRecord[]>([]);
  const resolvedVisitStats = visitStats ?? getVisitStats();
  const isSystemAdmin = Boolean(user && isAdmin);

  useEffect(() => {
    if (!canAccessTeacherTools) {
      setCloudSubmissions([]);
      return;
    }
    const unsub = subscribeCloudSubmissions(
      (records) => {
        setCloudSubmissions(records);
      },
      () => {
        // Fallback gracefully to local cache count
      }
    );
    return () => unsub();
  }, [canAccessTeacherTools, subscribeCloudSubmissions]);

  const systemSubmissionCount = useMemo(() => {
    const keys = new Set<string>();
    const managedSet = new Set(managedClasses.map(normalizeClassName));

    cloudSubmissions.forEach((rec) => {
      const normKey = rec.id.startsWith('sub_') ? rec.id.slice(4) : rec.id;
      keys.add(normKey);
    });

    submissions.forEach((localSub) => {
      const normCls = normalizeClassName(localSub.studentClass || '');
      if (!isAdmin && (!normCls || !managedSet.has(normCls))) {
        return;
      }
      keys.add(localSub.id);
    });

    return keys.size;
  }, [cloudSubmissions, submissions, isAdmin, managedClasses]);

  const curriculumStats = useMemo(() => {
    const totalLessons = TOAN_9_CHAPTERS.reduce((sum, ch) => sum + ch.lessons.length, 0);
    const totalSgk = TOAN_9_CHAPTERS.reduce(
      (sum, ch) => sum + ch.lessons.reduce((lSum, l) => lSum + l.sgkExercises.length, 0),
      0
    );
    return { totalLessons, totalSgk };
  }, []);

  const recentSubmissions = useMemo(() => {
    return [...submissions]
      .sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')))
      .slice(0, 3);
  }, [submissions]);

  const [filter,setFilter]=useState('all');
  const [query,setQuery]=useState('');
  const q=fold(query);
  const cards=useMemo(() => TOAN_9_CHAPTERS.map((chapter,index)=>{
    const group=chapter.term===1?'hk1':chapter.term===2?'hk2':'special';
    const label=formatChapterHeader(chapter.term,chapter.number);
    const match=fold(label+' '+chapter.title).includes(q)||fold('chuong '+chapter.number)===q;
    const lessons=chapter.lessons.filter(l=>match||(/^bai[0-9]+$/.test(q) ? q==='bai'+l.number : fold('bai '+l.number+' '+l.title).includes(q)));
    return {chapter,index,group,label,lessons};
  }).filter(c=>(filter==='all'||c.group===filter)&&c.lessons.length), [q, filter]);
  return (
    <div className="space-y-7 text-slate-900">
      <section className="grid items-center gap-6 rounded-3xl px-5 py-6 sm:p-8 lg:px-11 lg:grid-cols-[1.12fr_1fr] text-white shadow-sm" style={{background:'radial-gradient(ellipse at 97% 5%,#195168,transparent 62%),linear-gradient(120deg,#0d2344,#123355)'}}>
        <div>
          <div className="flex items-center gap-2 text-teal-200 text-sm font-bold"><GraduationCap size={21}/>{activeBranding.isPersonalized ? activeBranding.displayName : 'Toán 9 · Chương trình GDPT 2018'}</div>
          {activeBranding.isPersonalized && <p className="text-sm text-slate-300 mt-1">{[activeBranding.schoolName,activeBranding.address].filter(Boolean).join(', ')}</p>}
          <h1 className="mt-4 text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.2]">Hệ số a thay đổi,<br/><span className="text-teal-200">parabol đổi chiều ra sao?</span></h1>
          <p className="mt-4 text-slate-200 max-w-md text-[15px] leading-6">Kéo thanh trượt để thay đổi hệ số a của hàm số y = ax². Quan sát hướng bề lõm và tính đối xứng qua trục Oy.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={()=>document.getElementById('t9catalog')?.scrollIntoView({block:'start'})} className="flex items-center gap-2 cursor-pointer rounded-xl bg-teal-200 hover:bg-teal-100 px-5 py-3 text-sm text-slate-950 font-bold">Chọn chương học <ArrowRight size={17}/></button>
            <button type="button" onClick={()=>onOpenAssessment('practice')} className="cursor-pointer rounded-xl border border-white/40 px-5 py-3 font-bold text-sm hover:bg-white/10">Tự luyện</button>
          </div>
        </div>
        <GraphLab/>
      </section>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {icon:BookOpen,title:'Học lý thuyết',note:curriculumStats.totalLessons+' mục học và ôn tập',tone:'bg-blue-100 text-blue-800',go:()=>onOpenLearning(TOAN_9_CHAPTERS[0].id,'theory')},
          {icon:PenTool,title:'Tự luyện',note:canAccessTeacherTools ? <React.Suspense fallback="Theo chương và bài"><BankStat/> câu trong kho</React.Suspense> : 'Theo chương và bài' ,tone:'bg-teal-100 text-teal-800',go:()=>onOpenAssessment('practice')},
          {icon:FileCheck2,title:'Kiểm tra',note:'Tạo đề theo thời gian',tone:'bg-amber-100 text-amber-800',go:()=>onOpenAssessment('exam')},
          {icon:Gamepad2,title:'Trò chơi',note:'4 cách ôn tập',tone:'bg-rose-100 text-rose-800',go:onOpenGame},
        ].map(a=><button type="button" key={a.title} onClick={a.go} className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200 cursor-pointer text-left hover:border-teal-500 hover:shadow-sm">
          <span className={'rounded-xl p-2.5 '+a.tone}><a.icon size={21}/></span>
          <span><b className="block text-sm">{a.title}</b><span className="text-xs text-slate-600">{a.note}</span></span>
        </button>)}
      </div>
      {canAccessTeacherTools && onOpenTeacherWorkspace && (
        <section className="rounded-2xl bg-slate-900 text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{isAdmin ? 'Quản trị viên hệ thống' : 'Tài khoản Giáo viên'}</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-slate-300 font-normal">
                {teacherSession ? `User: ${teacherSession.username}` : user?.email}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
              Không gian Giáo viên đã sẵn sàng
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
              Tập trung toàn bộ công cụ nghiệp vụ: Tạo đề cương PDF/Word, Tạo đề kiểm tra, Ngân hàng
              câu hỏi &amp; Nhập file, Quản lý điểm{isAdmin ? ' và Quản lý quyền Giáo viên' : ''}.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenTeacherWorkspace}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>Mở Không gian Giáo viên</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}


      <section id="t9catalog" className="scroll-mt-24 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div><h2 className="text-2xl font-extrabold tracking-tight">Học theo chương</h2>
            <p className="text-sm text-slate-600 mt-1">10 chương · Hoạt động thực hành · {curriculumStats.totalSgk} bài tập SGK</p></div>
          <label className="flex items-center gap-2 rounded-xl bg-white border border-slate-300 px-3 py-2.5 lg:w-96 focus-within:ring-2 focus-within:ring-teal-600"><Search size={18} className="text-slate-500"/>
            <input type="search" aria-label="Tìm tên chương hoặc bài" className="flex-1 min-w-0 outline-none text-base" placeholder="Tìm bài 12, căn thức, sin, Viète…" value={query} onChange={e=>setQuery(e.target.value)}/>
          </label>
        </div>
        <div className="flex gap-1.5 flex-wrap items-center">
          {[['all','Tất cả'],['hk1','Học kì I'],['hk2','Học kì II'],['special','Thực hành']].map(([id,label])=>
            <button key={id} type="button" aria-pressed={filter===id} onClick={()=>setFilter(id)} className={'cursor-pointer text-sm rounded-full font-semibold px-3 sm:px-4 py-2 '+(filter===id?'bg-slate-900 text-white':'bg-white text-slate-700 border border-slate-200 hover:border-teal-500')}>{label}</button>)}
          <span className="text-sm text-slate-500 sm:ml-auto" role="status">{cards.length} mục</span>
        </div>
        {!cards.length && <div className="rounded-2xl p-6 bg-white text-sm">Không có bài phù hợp trong phạm vi này. <button type="button" onClick={()=>{setFilter('all');setQuery('')}} className="cursor-pointer text-teal-800 underline font-bold">Xóa bộ lọc</button></div>}
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
          {cards.map(({chapter,index,group,label,lessons})=>{
            const color=group==='hk1'?'#2251ab':group==='hk2'?'#096c66':'#915311';
            const tint=group==='hk1'?'#eff5ff':group==='hk2'?'#e5f8f4':'#fff5dc';
            return <article key={chapter.id} className="min-w-0 rounded-2xl bg-white border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
              <div className="p-5 pb-4" style={{background:'linear-gradient(155deg,'+tint+', white)'}}>
                <div className="flex items-center justify-between gap-2" style={{color}}>
                  <span className="font-bold text-xs uppercase tracking-wide">{label}</span>
                  <span aria-hidden="true" className="font-serif italic text-2xl">{symbols[index]}</span>
                </div>
                <h3 className="text-lg font-extrabold leading-6 mt-2 sm:min-h-12">{chapter.title}</h3>
                <p className="mt-2 text-xs text-slate-600">{chapter.lessons.length} mục · {chapter.lessons.reduce((n,l)=>n+l.sgkExercises.length,0)} bài tập SGK</p>
              </div>
              <div className="px-5 pb-5 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-sm font-bold">
                  <button type="button" className="py-2.5 rounded-xl text-white cursor-pointer hover:brightness-110" style={{backgroundColor:color}} onClick={()=>onOpenLearning(chapter.id,'theory')}>Lý thuyết</button>
                  <button type="button" className="py-2.5 rounded-xl cursor-pointer hover:brightness-95" style={{background:tint,color}} onClick={()=>onOpenLearning(chapter.id,'sgk')}>Bài tập SGK</button>
                </div>
                <details key={q} open={!!q} className="text-sm pt-3 border-t border-slate-100">
                  <summary className="cursor-pointer font-semibold">Xem nhanh bài học ({lessons.length})</summary>
                  <div className="pt-3 space-y-3 text-slate-700">
                    <MathView text={chapter.description}/>
                    {lessons.map(l=><details key={l.id} open={!!q&&lessons.length===1} className="p-3 rounded-xl bg-slate-50">
                      <summary className="cursor-pointer font-bold">{typeof l.number==='number'?'Bài '+l.number+'. ':''}{l.title}</summary>
                      <div className="mt-2 overflow-x-auto"><MathView text={l.summary}/></div>
                    </details>)}
                  </div>
                </details>
                {quick[chapter.id] && <details className="text-sm rounded-xl p-3" style={{background:tint}}>
                  <summary className="font-semibold cursor-pointer" style={{color}}>{chapter.id==='chuong-6'?'Thử sức · Đồ thị y = ax²':'Thử sức · 1 câu nhanh'}</summary>
                  <Challenge id={chapter.id}/>
                </details>}
              </div>
            </article>
          })}
        </div>
      </section>
        {canAccessTeacherTools ? (
          <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-900 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-blue-700" />
                  <span>Thống kê hệ thống</span>
                </h3>
                <span className="text-[11px] font-semibold text-amber-700">
                  {isAdmin ? 'Toàn trường' : `${managedClasses.length} lớp`}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                      <Database className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 truncate">
                        Ngân hàng câu hỏi
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        <React.Suspense fallback="Đang tải…"><BankStat detail /></React.Suspense>
                      </div>
                    </div>
                  </div>
                  <div className="text-lg font-extrabold text-slate-950 tabular-nums shrink-0">
                    <React.Suspense fallback="…"><BankStat /></React.Suspense>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 truncate">
                        Lượt học sinh nộp bài
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {isAdmin ? 'Đồng bộ toàn trường' : 'Thuộc các lớp phụ trách'}
                      </div>
                    </div>
                  </div>
                  <div className="text-lg font-extrabold text-emerald-700 tabular-nums shrink-0">
                    {systemSubmissionCount}
                  </div>
                </div>

                {isSystemAdmin && (
                  <>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                          <Eye className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 truncate">
                            Tổng lượt truy cập
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            Tích lũy toàn hệ thống
                          </div>
                        </div>
                      </div>
                      <div className="text-lg font-extrabold text-indigo-700 tabular-nums shrink-0">
                        {formatVisitCount(resolvedVisitStats.totalVisits)}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                          <CalendarCheck2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 truncate">
                            Lượt truy cập hôm nay
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            Phiên truy cập trong ngày
                          </div>
                        </div>
                      </div>
                      <div className="text-lg font-extrabold text-amber-700 tabular-nums shrink-0">
                        {formatVisitCount(resolvedVisitStats.todayVisits)}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {onOpenTeacherWorkspace && (
              <button
                type="button"
                onClick={onOpenTeacherWorkspace}
                className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
              >
                Xem bảng điểm &amp; kho đề
              </button>
            )}
          </div>
        ) : (
          <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-900 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span>Kết quả gần đây</span>
                </h3>
                {studentInfo.className && (
                  <span className="text-[11px] font-semibold text-slate-500">
                    Lớp {studentInfo.className}
                  </span>
                )}
              </div>

              {recentSubmissions.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {recentSubmissions.map((sub) => (
                    <div key={sub.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {sub.examTitle}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 tabular-nums">
                          <span>Mã {sub.examCode}</span>
                          <span aria-hidden="true">·</span>
                          <Clock className="w-3 h-3 inline shrink-0" />
                          <span>{Math.max(1, Math.round(sub.durationSeconds / 60))} phút</span>
                        </div>
                      </div>
                      <div
                        className={`text-sm font-extrabold tabular-nums shrink-0 ${
                          sub.totalScore >= 8
                            ? 'text-blue-700'
                            : sub.totalScore >= 5
                              ? 'text-emerald-700'
                              : 'text-rose-600'
                        }`}
                      >
                        {sub.totalScore.toFixed(1)}đ
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed py-2">
                  Bạn chưa có lượt làm bài kiểm tra nào trên thiết bị này. Hãy thử một đề kiểm tra
                  ngắn để đánh giá mức độ nắm vững kiến thức.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenAssessment('exam')}
              className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
            >
              Làm bài kiểm tra mới
            </button>
          </div>
        )}

    </div>
  );
};
