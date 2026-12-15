import React, { useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ExamSubmission, ClassStudentPasswordMode, ClassStudentRecord } from '../types/math';
import {
  DEFAULT_STUDENT_PASSWORD,
  batchUpsertClassStudents,
  correctRoster741,
  deleteCustomClassroom,
  downloadClassRosterTemplateExcel,
  getDisplayDefaultPassword,
  normalizeClassCode,
  normalizeStudentCode,
  parseRosterTextRows,
  read742, columns742, labels742, inspect742, download742, type Sheet742,
  removeClassStudent,
  resetStudentPasswordByTeacher,
  upsertClassroom,
  upsertClassStudent,
} from '../services/classroomService';
import {
  School,
  Plus,
  Users,
  UserPlus,
  KeyRound,
  Trash2,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  FileSpreadsheet,
  RotateCcw,
  Calendar,
  Cloud,
  Download,
  Upload,
  Sparkles,
  ShieldCheck,
  X,
} from 'lucide-react';

export const ClassroomManagementPanel: React.FC<{submissions?: ExamSubmission[]; syncWarning?:string; initialClass?:string}> = ({submissions=[],syncWarning,initialClass}) => {
  const {
    classrooms,
    classStudents,
    myTeacherProfile,
    teacherSession,
    user,
    managedClasses,
    updateMyManagedClasses,
    cloudSyncStatus,
    refreshClassroomsAndStudents,
  } = useAuth();

  const [selectedClassId, setSelectedClassId] = useState<string>(() =>
    (initialClass && initialClass !== 'all' ? initialClass : classrooms[0]?.className) || '9A1'
  );

  // Create new class state
  const [newClassName, setNewClassName] = useState('');
  const [newSchoolYear, setNewSchoolYear] = useState('2026-2027');
  const [newClassNote, setNewClassNote] = useState('');
  const [isSavingClass, setIsSavingClass] = useState(false);

  // Add single student state
  const [studentNameInput, setStudentNameInput] = useState('');
  const [studentIdInput, setStudentIdInput] = useState('');
  const [passwordMode, setPasswordMode] = useState<ClassStudentPasswordMode>('123456');
  const [customPasswordInput, setCustomPasswordInput] = useState('');
  const [isSavingStudent, setIsSavingStudent] = useState(false);

  // Batch import state
  const [showBatchImport, setShowBatchImport] = useState(false);
  const [batchText, setBatchText] = useState('');
  const [batchPasswordMode, setBatchPasswordMode] =
    useState<ClassStudentPasswordMode>('123456');
  const [batchCustomPassword, setBatchCustomPassword] = useState('');
  const [batchImportFileName, setBatchImportFileName] = useState<string | null>(null);
  const [isImportingBatch, setIsImportingBatch] = useState(false);

  // Feedback & clipboard state
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [copiedAccounts, setCopiedAccounts] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Reissue / reset forgotten password modal state
  const [resetTarget, setResetTarget] = useState<ClassStudentRecord | null>(null);
  const [resetMode, setResetMode] = useState<ClassStudentPasswordMode>('123456');
  const [resetCustomPw, setResetCustomPw] = useState('');
  const [isResettingPw, setIsResettingPw] = useState(false);

  const selectedClass = useMemo(
    () =>
      classrooms.find((c) => c.className === selectedClassId) ||
      classrooms[0] ||
      null,
    [classrooms, selectedClassId]
  );

  const studentsInSelectedClass = useMemo(() => {
    const cls = selectedClass?.className || selectedClassId;
    return classStudents.filter((s) => s.className === cls);
  }, [classStudents, selectedClass, selectedClassId]);

  const [classQuery,setClassQuery]=useState('');
  const matches741=classrooms.filter(c=>search72(c.className+' '+(c.schoolYear||'')+' '+(c.note||'')).includes(search72(classQuery)));
  const target72 = selectedClass?.className || selectedClassId;
  const current72 = React.useRef(target72);
  current72.current = target72;
  const [batchClass,setBatchClass] = useState('');
  const orderBase = studentsInSelectedClass.reduce((n,s)=>Math.max(n,s.orderNumber||0),studentsInSelectedClass.length);
  const existing72 = useMemo(()=>new Set(studentsInSelectedClass.map(s=>normalizeStudentCode(s.studentId))),[studentsInSelectedClass]);
  const studentCountByClass = useMemo(() => {
    const counts: Record<string, number> = {};
    classStudents.forEach((s) => {
      counts[s.className] = (counts[s.className] || 0) + 1;
    });
    return counts;
  }, [classStudents]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const norm = normalizeClassCode(newClassName);
    if (!norm || norm.length < 2) {
      setFeedback({
        type: 'error',
        text: 'Vui lòng nhập Tên lớp hợp lệ (ví dụ: 9A9, 9B4, 9C1).',
      });
      return;
    }

    if(classrooms.some(c=>normalizeClassCode(c.className)===norm)){setFeedback({type:'error',text:'Lớp này đã có trong danh sách.'});return}
    setIsSavingClass(true);
    try {
      const created = await upsertClassroom({
        className: norm,
        schoolYear: newSchoolYear.trim() || '2026-2027',
        note: newClassNote.trim(),
        teacherName:
          myTeacherProfile?.displayName ||
          teacherSession?.displayName ||
          user?.displayName ||
          'Giáo viên',
      });
      if (!managedClasses.includes(created.className)) {
        await updateMyManagedClasses([...managedClasses, created.className]).catch(() => {
          // Non-fatal if teacher already manages 20 classes
        });
      }
      await refreshClassroomsAndStudents();
      setClassQuery('');setSelectedClassId(created.className);
      setNewClassName('');
      setNewClassNote('');
      setFeedback({
        type: 'success',
        text: `Đã tạo và đồng bộ trực tuyến lớp "${created.className}" lên Firebase Cloud. Học sinh trên mọi thiết bị mở web đều thấy lớp này ngay lập tức.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể tạo lớp mới lúc này.',
      });
    } finally {
      setIsSavingClass(false);
    }
  };

  const handleDeleteClass = async (classId: string) => {
    setFeedback(null);
    const label=classrooms.find(c=>c.id===classId)?.className||classId;
    if(!cloudSyncStatus.studentsSynced||!cloudSyncStatus.classroomsSynced||studentCountByClass[label]){
      setFeedback({type:'error',text:'Chỉ xóa lớp trống sau khi đã đồng bộ danh sách.'});return
    }
    if(!await confirm741('Xóa lớp '+label+' khỏi danh sách?'))return;
    setBusyId(`cls:${classId}`);
    try {
      await deleteCustomClassroom(classId);
      await refreshClassroomsAndStudents();
      if (selectedClassId === classId) {
        setSelectedClassId('9A1');
      }
      setFeedback({ type: 'success', text: `Đã xóa lớp tự tạo "${classId}".` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xóa lớp này.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const targetClass = selectedClass?.className || selectedClassId;
    if (!studentNameInput.trim()) {
      setFeedback({ type: 'error', text: 'Vui lòng nhập Họ và tên học sinh.' });
      return;
    }

    const nextOrder = orderBase + 1;
    const autoSid =
      normalizeStudentCode(studentIdInput) ||
      `${targetClass}_${String(nextOrder).padStart(2, '0')}`;

    if(existing72.has(normalizeStudentCode(autoSid))){
      setFeedback({type:'error',text:'Mã '+autoSid+' đã có trong lớp. Hãy dùng mã khác.'});return;
    }
    setIsSavingStudent(true);
    try {
      const saved = await upsertClassStudent({
        className: targetClass,
        studentId: autoSid,
        fullName: studentNameInput.trim(),
        orderNumber: nextOrder,
        passwordMode,
        customPassword: customPasswordInput.trim() || DEFAULT_STUDENT_PASSWORD,
      });
      await refreshClassroomsAndStudents();
      setStudentNameInput('');
      setStudentIdInput('');
      setCustomPasswordInput('');
      setFeedback({
        type: 'success',
        text: `Đã thêm học sinh ${saved.fullName} (Mã: ${saved.studentId}) vào lớp ${targetClass}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể thêm học sinh.',
      });
    } finally {
      setIsSavingStudent(false);
    }
  };

  const parsedBatchRows = useMemo(() => {
    const targetClass = selectedClass?.className || selectedClassId;
    return parseRosterTextRows(batchText, targetClass, orderBase);
  }, [batchText, selectedClass, selectedClassId, orderBase]);

  const warnings72 = useMemo(()=>{
    const seen = new Set<string>();
    const alerts = new Set<string>();
    if (batchText.trim() && batchClass !== target72) alerts.add('Danh sách này thuộc lớp '+batchClass+'. Hãy quay lại lớp đó hoặc xóa dữ liệu để nhập lại.');
    for (const row of parsedBatchRows) {
      const id = normalizeStudentCode(row.studentId);
      if (seen.has(id)) alerts.add('Trùng mã trong danh sách: '+id);
      if (existing72.has(id)) alerts.add('Mã đã có trong lớp: '+id);
      seen.add(id);
    }
    return Array.from(alerts);
  },[parsedBatchRows,existing72,batchClass,target72,batchText]);
  const handleFillSampleBatch = () => {
    const cls = selectedClass?.className || selectedClassId || '9A1';
    const startIdx = orderBase + 1;
    const samples = [
      `${startIdx}\t${cls}_${String(startIdx).padStart(2, '0')}\tNguyễn Văn An\t123456`,
      `${startIdx + 1}\t${cls}_${String(startIdx + 1).padStart(2, '0')}\tTrần Thị Mai\t123456`,
      `${startIdx + 2}\t${cls}_${String(startIdx + 2).padStart(2, '0')}\tLê Hoàng Long\t123456`,
      `${startIdx + 3}\t${cls}_${String(startIdx + 3).padStart(2, '0')}\tPhạm Quỳnh Như\t123456`,
    ];
    setBatchImportFileName(null);
    setBatchClass(cls);
    setBatchText(samples.join('\n'));
  };

  const handleBatchImport = async () => {
    setFeedback(null);
    const targetClass = selectedClass?.className || selectedClassId;

    if (parsedBatchRows.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Vui lòng dán danh sách hoặc chọn file Excel/CSV theo mẫu (mỗi dòng 1 học sinh).',
      });
      return;
    }

    if (warnings72.length) {setFeedback({type:'error',text:warnings72[0]});return;}
    setIsImportingBatch(true);
    try {
      const itemsToImport: Parameters<typeof batchUpsertClassStudents>[0] = parsedBatchRows.map(
        (row) => ({
          className: targetClass,
          studentId: row.studentId,
          fullName: row.fullName,
          orderNumber: row.orderNumber,
          passwordMode: batchPasswordMode,
          ...(batchPasswordMode === 'custom'
            ? {
                customPassword:
                  row.customPassword || batchCustomPassword.trim() || DEFAULT_STUDENT_PASSWORD,
              }
            : {}),
        })
      );

      const saved = await batchUpsertClassStudents(itemsToImport);
      await refreshClassroomsAndStudents();
      setBatchText('');
      setBatchImportFileName(null);
      setBatchCustomPassword('');
      setShowBatchImport(false);
      setFeedback({
        type: 'success',
        text: `Đã đồng bộ lên Firebase Cloud ${saved.length} học sinh vào lớp ${targetClass} (${
          batchPasswordMode === 'studentId'
            ? 'mật khẩu theo Mã học sinh'
            : batchPasswordMode === 'custom'
              ? 'mật khẩu tùy chỉnh theo mẫu'
              : `mật khẩu mặc định ${DEFAULT_STUDENT_PASSWORD}`
        }).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Lỗi khi nhập danh sách học sinh.',
      });
    } finally {
      setIsImportingBatch(false);
    }
  };

  const handleOpenResetModal = (stu: ClassStudentRecord) => {
    setResetTarget(stu);
    setResetMode(stu.passwordMode === 'studentId' ? 'studentId' : '123456');
    setResetCustomPw('');
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setFeedback(null);
    setIsResettingPw(true);
    setBusyId(resetTarget.id);
    try {
      const updated = await resetStudentPasswordByTeacher({
        student: resetTarget,
        passwordMode: resetMode,
        customPassword: resetCustomPw,
      });
      await refreshClassroomsAndStudents();
      setFeedback({
        type: 'success',
        text: `Đã cấp lại mật khẩu cho ${resetTarget.fullName} (Mã: ${resetTarget.studentId}) thành "${getDisplayDefaultPassword(updated)}".`,
      });
      setResetTarget(null);
      setResetCustomPw('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể cấp lại mật khẩu.',
      });
    } finally {
      setIsResettingPw(false);
      setBusyId(null);
    }
  };

  const handleDeleteStudent = async (stu: ClassStudentRecord) => {
    setFeedback(null);
    if(!await confirm741('Xóa '+stu.fullName+' ('+stu.studentId+') khỏi lớp '+stu.className+'?'))return;
    setBusyId(stu.id);
    try {
      await removeClassStudent(stu.id);
      await refreshClassroomsAndStudents();
      setFeedback({
        type: 'success',
        text: `Đã xóa học sinh ${stu.fullName} khỏi danh sách lớp ${stu.className}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xóa học sinh.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyClassCredentials = async () => {
    if (studentsInSelectedClass.length === 0) return;
    const cls = selectedClass?.className || selectedClassId;
    if(!await confirm741('Sao chép tài khoản cả lớp '+cls+' gồm cả mật khẩu mặc định? Không gửi danh sách này vào nhóm chung.'))return;
    const lines = [
      `DANH SÁCH TÀI KHOẢN HỌC SINH LỚP ${cls} (TOÁN 9 LMS)`,
      ...studentsInSelectedClass.map(
        (s, idx) =>
          `${s.orderNumber ?? idx + 1}. ${s.fullName} | Mã HS: ${s.studentId} | Mật khẩu: ${getDisplayDefaultPassword(s)}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedAccounts(true);
      setTimeout(() => setCopiedAccounts(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Create Class Form */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
        <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <School className="w-5 h-5 text-blue-700" />
              <span>Quản lý Lớp học &amp; Danh sách Học sinh</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Dữ liệu lớp học và danh sách học sinh được đồng bộ trực tuyến qua Firebase Firestore để học sinh trên mọi thiết bị mở web là thấy lớp và đăng nhập ngay.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border shrink-0 ${
              cloudSyncStatus.classroomsSynced && cloudSyncStatus.studentsSynced
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>
              {cloudSyncStatus.classroomsSynced && cloudSyncStatus.studentsSynced
                ? 'Đã đồng bộ Cloud'
                : 'Đang kết nối Cloud...'}
            </span>
          </span>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed font-medium">{feedback.text}</span>
          </div>
        )}

        {/* Create New Class Form */}
        <form
          onSubmit={handleCreateClass}
          className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3"
        >
          <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-blue-700" />
            <span>Tạo lớp học mới</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Tên lớp <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="VD: 9A9, 9B4..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Năm học
              </label>
              <input
                type="text"
                value={newSchoolYear}
                onChange={(e) => setNewSchoolYear(e.target.value)}
                placeholder="2026-2027"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="sm:col-span-2 flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
              <div className="flex-1">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Ghi chú lớp
                </label>
                <input
                  type="text"
                  value={newClassNote}
                  onChange={(e) => setNewClassNote(e.target.value)}
                  placeholder="VD: Khối tự nhiên / Lớp chọn Toán..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                disabled={isSavingClass}
                className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 h-[34px]"
              >
                {isSavingClass ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>Thêm lớp</span>
              </button>
            </div>
          </div>
        </form>

        {/* Class Selector Grid (Default vs Teacher-Created Flag) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-700">
              Danh sách lớp hiện có ({classrooms.length} lớp) — Chọn lớp để quản lý học sinh:
            </span>
            <div className="flex items-center gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300 inline-block" /> Lớp mặc định
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 inline-block" /> Lớp giáo viên tạo
              </span>
            </div>
          </div>

          <label className="block text-sm font-bold">Tìm lớp · {matches741.length}/{classrooms.length}
            <input type="search" value={classQuery} onChange={e=>setClassQuery(e.target.value)} placeholder="Tên lớp, năm học hoặc ghi chú" className="block w-full p-2.5 mt-1 font-normal rounded-xl border border-slate-300"/>
          </label>
          {!matches741.length&&<p className="text-sm">Không tìm thấy lớp. Xóa từ khóa để hiện lại danh sách.</p>}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {matches741.map((cls) => {
              const isSelected = (selectedClass?.className || selectedClassId) === cls.className;
              const count = studentCountByClass[cls.className] || 0;
              return (
                <div
                  key={cls.id}
                  className={`relative rounded-xl border p-2.5 transition ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : cls.isDefault
                        ? 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                        : 'bg-indigo-50/70 text-indigo-950 border-indigo-200 hover:bg-indigo-100/80'
                  }`}
                >
                  <button
                    type="button"
                    disabled={isImportingBatch || isSavingStudent}
                    onClick={() => {setSelectedClassId(cls.className);setFeedback(null);}}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold text-xs">{cls.className}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          isSelected
                            ? 'bg-white/15 text-amber-300'
                            : cls.isDefault
                              ? 'bg-slate-200/80 text-slate-600'
                              : 'bg-indigo-200/80 text-indigo-800'
                        }`}
                      >
                        {cls.isDefault ? 'Mặc định' : 'GV tạo'}
                      </span>
                    </div>
                    <div
                      className={`text-[10px] mt-1 flex items-center gap-1 ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      <Users className="w-3 h-3" />
                      <span>{count} HS</span>
                    </div>
                  </button>

                  {!cls.isDefault && (
                    <button
                      type="button"
                      disabled={busyId === `cls:${cls.id}`}
                      onClick={() => handleDeleteClass(cls.id)}
                      title={`Xóa lớp tự tạo ${cls.className}`}
                      className={`absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center border shadow-xs cursor-pointer ${
                        isSelected
                          ? 'bg-rose-600 text-white border-rose-500'
                          : 'bg-white text-rose-600 border-rose-200 hover:bg-rose-50'
                      }`}
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Class Student Roster Section */}
      {selectedClass && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-700" />
                <span>Danh sách học sinh Lớp {selectedClass.className}</span>
                <span className="text-xs font-bold text-slate-500">
                  ({studentsInSelectedClass.length} học sinh)
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Năm học: {selectedClass.schoolYear || '2026-2027'}
                {selectedClass.note ? ` · ${selectedClass.note}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isImportingBatch} onClick={() => setShowBatchImport((v) => !v)}
                className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{showBatchImport ? 'Đóng nhập nhanh' : 'Nhập Excel / dán danh sách'}</span>
              </button>

              {studentsInSelectedClass.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopyClassCredentials}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  {copiedAccounts ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Đã sao chép tài khoản</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép tài khoản cả lớp</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <ClassCheck72 key={target72} className={target72} submissions={submissions}
            students={studentsInSelectedClass} warning={syncWarning || (!cloudSyncStatus.studentsSynced?'Danh sách lớp chưa đồng bộ xong.':undefined)}/>

          {showBatchImport&&<Import742 key={'import'+target72} cls={target72} students={studentsInSelectedClass}
            busy={isImportingBatch||isSavingStudent} save={async(rows,password)=>{
              if(current72.current!==target72)throw Error('Lớp đang chọn đã thay đổi.');
              setIsImportingBatch(true);
              try{
                await batchUpsertClassStudents(rows.map(r=>({className:target72,studentId:r.studentId,fullName:r.fullName,
                  orderNumber:r.orderNumber,passwordMode:'custom',customPassword:password})));
              }finally{setIsImportingBatch(false)}
            }}/>}

          {/* Batch Import Box */}
          {showBatchImport && (
            <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <span className="text-xs font-extrabold text-indigo-950 block">
                    Hoặc dán danh sách lớp {selectedClass.className} theo mẫu
                  </span>
                  <span className="text-[11px] text-slate-600">
                    Tải mẫu để dùng với mục Nhập Excel phía trên hoặc dán văn bản theo mẫu bên dưới.
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => downloadClassRosterTemplateExcel(selectedClass.className)}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải file mẫu Excel</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleFillSampleBatch}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-bold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Điền mẫu ví dụ</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white/80 rounded-xl border border-indigo-200/80 px-3 py-2">
                <div className="text-[11px] text-slate-600">
                  <strong className="text-slate-800">Định dạng cột:</strong>{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 text-indigo-900 font-mono text-[10px]">
                    STT | Mã HS | Họ và tên | Mật khẩu
                  </code>{' '}
                  hoặc dán danh sách tên từng dòng.
                  {batchImportFileName && (
                    <span className="ml-2 font-bold text-emerald-700">
                      (Đã nạp: {batchImportFileName})
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-600 font-semibold text-[11px]">Mật khẩu:</span>
                  <select
                    value={batchPasswordMode}
                    onChange={(e) =>
                      setBatchPasswordMode(e.target.value as ClassStudentPasswordMode)
                    }
                    className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-bold text-slate-800"
                  >
                    <option value="123456">Mặc định: 123456</option>
                    <option value="studentId">Theo Mã học sinh</option>
                    <option value="custom">Theo cột mật khẩu / tự nhập</option>
                  </select>
                  {batchPasswordMode === 'custom' && (
                    <input
                      type="text"
                      value={batchCustomPassword}
                      onChange={(e) => setBatchCustomPassword(e.target.value)}
                      placeholder="MK chung nếu dòng trống..."
                      className="w-40 px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs"
                    />
                  )}
                </div>
              </div>

              <textarea
                rows={5}
                value={batchText}
                onChange={(e) => {if(!batchText.trim() || !e.target.value.trim()) setBatchClass(target72); setBatchText(e.target.value);}}
                placeholder={`Dán danh sách cả lớp (từ Excel/Word/CSV hoặc gõ từng dòng), ví dụ:\n1\t${selectedClass.className}_01\tNguyễn Văn An\t123456\n2\t${selectedClass.className}_02\tTrần Thị Mai\t123456\nHoặc dán nhanh danh sách họ tên:\nLê Hoàng Long\nPhạm Quỳnh Như`}
                className="w-full p-3 text-xs bg-white border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              />

              {warnings72.length>0 && <div role="alert" className="rounded-xl bg-orange-50 text-orange-900 p-3 text-sm max-h-40 overflow-auto">
                <b>Chưa thể nhập. Kiểm tra mã và lớp trước khi lưu.</b>
                {warnings72.map(m=><p key={m}>{m}</p>)}
              </div>}
              {parsedBatchRows.length > 0 && (
                <div className="bg-white rounded-xl border border-indigo-200 overflow-hidden">
                  <div className="px-3 py-2 bg-indigo-100/60 border-b border-indigo-200 flex items-center justify-between text-[11px] font-bold text-indigo-950">
                    <span>Xem trước danh sách: {parsedBatchRows.length} học sinh</span>
                    <button
                      type="button"
                      onClick={() => {
                        setBatchText('');
                        setBatchImportFileName(null);
                      }}
                      className="text-rose-600 hover:underline font-semibold cursor-pointer"
                    >
                      Xóa trắng ô nhập
                    </button>
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    <table className="w-full text-left text-[11px] border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                          <th className="py-1.5 px-3 text-center w-12">STT</th>
                          <th className="py-1.5 px-3">Mã HS</th>
                          <th className="py-1.5 px-3">Họ và tên</th>
                          <th className="py-1.5 px-3">Mật khẩu sẽ tạo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedBatchRows.map((row, index72) => {
                          const previewPw =
                            batchPasswordMode === 'studentId'
                              ? row.studentId
                              : batchPasswordMode === 'custom'
                                ? row.customPassword ||
                                  batchCustomPassword.trim() ||
                                  DEFAULT_STUDENT_PASSWORD
                                : DEFAULT_STUDENT_PASSWORD;
                          return (
                            <tr key={index72}>
                              <td className="py-1.5 px-3 text-center font-bold text-slate-400 tabular-nums">
                                {row.orderNumber}
                              </td>
                              <td className="py-1.5 px-3 font-mono font-bold text-blue-700">
                                {row.studentId}
                              </td>
                              <td className="py-1.5 px-3 font-semibold text-slate-900">
                                {row.fullName}
                              </td>
                              <td className="py-1.5 px-3 font-mono text-amber-800">{previewPw}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBatchImport(false)}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={isImportingBatch || warnings72.length > 0 || parsedBatchRows.length === 0}
                  onClick={handleBatchImport}
                  className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isImportingBatch ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>
                    Nhập {parsedBatchRows.length > 0 ? `${parsedBatchRows.length} HS ` : ''}vào lớp{' '}
                    {selectedClass.className}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Add Single Student Form */}
          <form
            onSubmit={handleAddStudent}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-slate-50 p-4 rounded-2xl border border-slate-200"
          >
            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Họ và tên học sinh <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={studentNameInput}
                onChange={(e) => setStudentNameInput(e.target.value)}
                placeholder="VD: Nguyễn Minh Khang"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Mã HS / STT (tự tạo nếu trống)
              </label>
              <input
                type="text"
                value={studentIdInput}
                onChange={(e) => setStudentIdInput(e.target.value)}
                placeholder={`VD: ${selectedClass.className}_01`}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Mật khẩu mặc định
              </label>
              <div className="flex gap-1.5">
                <select
                  value={passwordMode}
                  onChange={(e) => setPasswordMode(e.target.value as ClassStudentPasswordMode)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                >
                  <option value="123456">Mặc định: 123456</option>
                  <option value="studentId">Theo Mã HS</option>
                  <option value="custom">Tự nhập mật khẩu</option>
                </select>
                {passwordMode === 'custom' && (
                  <input
                    type="text"
                    value={customPasswordInput}
                    onChange={(e) => setCustomPasswordInput(e.target.value)}
                    placeholder="Mật khẩu..."
                    className="w-28 px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl"
                  />
                )}
              </div>
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={isSavingStudent}
                className="w-full py-2 px-3 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer h-[34px]"
              >
                {isSavingStudent ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UserPlus className="w-3.5 h-3.5" />
                )}
                <span>Thêm HS</span>
              </button>
            </div>
          </form>

          <Roster741 key={'roster'+target72} cls={target72} students={studentsInSelectedClass}
            busy={!!busyId||isSavingStudent||isImportingBatch} reset={handleOpenResetModal} remove={handleDeleteStudent}
            save={async(stu,n,o)=>{
              await correctRoster741(stu,n,o);
              // The existing Firestore subscription updates the roster without a second bulk read.
              if(!cloudSyncStatus.studentsSynced)return 'Đã lưu trên máy chủ. Hãy tải lại danh sách để xem thay đổi.'
              return 'Đã lưu hồ sơ '+stu.studentId+' · '+n+'.';
            }}/>
        </div>
      )}

      {/* Teacher Reissue / Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-300" />
                <span className="text-sm font-extrabold">Cấp lại mật khẩu học sinh</span>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmResetPassword} className="p-5 space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-0.5">
                <div className="font-extrabold text-slate-900">{resetTarget.fullName}</div>
                <div className="text-slate-600">
                  Mã HS: <strong className="font-mono text-blue-700">{resetTarget.studentId}</strong> · Lớp{' '}
                  <strong>{resetTarget.className}</strong>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Chọn mật khẩu mới cấp lại cho học sinh:
                </label>
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                  <input
                    type="radio"
                    name="resetMode"
                    checked={resetMode === '123456'}
                    onChange={() => setResetMode('123456')}
                  />
                  <span>
                    Mật khẩu mặc định: <strong className="font-mono">{DEFAULT_STUDENT_PASSWORD}</strong>
                  </span>
                </label>
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                  <input
                    type="radio"
                    name="resetMode"
                    checked={resetMode === 'studentId'}
                    onChange={() => setResetMode('studentId')}
                  />
                  <span>
                    Theo Mã học sinh: <strong className="font-mono">{resetTarget.studentId}</strong>
                  </span>
                </label>
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs">
                  <input
                    type="radio"
                    name="resetMode"
                    checked={resetMode === 'custom'}
                    onChange={() => setResetMode('custom')}
                  />
                  <span>Nhập mật khẩu mới tùy chỉnh</span>
                </label>

                {resetMode === 'custom' && (
                  <input
                    type="text"
                    value={resetCustomPw}
                    onChange={(e) => setResetCustomPw(e.target.value)}
                    placeholder="Nhập mật khẩu mới cần cấp lại..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                  />
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isResettingPw}
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isResettingPw ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                  <span>{isResettingPw ? 'Đang cấp lại...' : 'Xác nhận cấp lại'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Toán 9 V07.2
const search72 = (s: string) => String(s || '').trim().toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/\s+/g,' ');
const day72 = (s: string) => {
  const t = Date.parse(s);
  return Number.isFinite(t) ? new Date(t + 7*3600000).toISOString().slice(0,10) : '';
};
function ClassCheck72({students, submissions, className, warning}: {
  students: ClassStudentRecord[];
  submissions: ExamSubmission[];
  className: string;
  warning?: string;
}) {
  const [exam,setExam] = useState('');
  const [code,setCode] = useState('');
  const [filter,setFilter] = useState('all');
  const [text,setText] = useState('');
  const [page,setPage] = useState(0);
  const groups = useMemo(()=>{
    const result = new Map<string,{label:string; rows:ExamSubmission[]}>();
    for (const row of submissions) {
      if (normalizeClassCode(row.studentClass)!==normalizeClassCode(className)) continue;
      const date = day72(row.submittedAt);
      if (!date) continue;
      const title = (row.examTitle || '').trim() || 'Đề chưa đặt tên';
      const id = JSON.stringify([date,title]);
      if (!result.has(id)) result.set(id,{label:date.split('-').reverse().join('/')+' · '+title, rows:[]});
      result.get(id)!.rows.push(row);
    }
    return result;
  },[className,submissions]);
  const chosen = groups.get(exam);
  const codes = Array.from(new Set(chosen?.rows.map(r=>r.examCode).filter(Boolean) || [])).sort();
  const selectedCode = codes.includes(code) ? code : '';
  const {roster,exceptions,attempts} = useMemo(()=>{
    const byId = new Map<string,ClassStudentRecord[]>();
    for (const s of students) {
      const id=normalizeStudentCode(s.studentId);
      byId.set(id,[...(byId.get(id)||[]),s]);
    }
    const submitted = new Map<string,ExamSubmission[]>();
    const exceptions: ExamSubmission[] = [];
    const attempts = (chosen?.rows || []).filter(r=>!selectedCode || r.examCode===selectedCode);
    for (const row of attempts) {
      const id = normalizeStudentCode(row.studentId);
      const candidates = byId.get(id);
      if (!id || candidates?.length!==1 || search72(candidates[0].fullName)!==search72(row.studentName)){
        exceptions.push(row); continue;
      }
      submitted.set(id,[...(submitted.get(id)||[]),row]);
    }
    const roster = students.map(s=>{
      const id=normalizeStudentCode(s.studentId);
      const matches=submitted.get(id)||[];
      const check=!id || byId.get(id)!.length>1 || exceptions.some(r=>
        (!!id && normalizeStudentCode(r.studentId)===id) || search72(r.studentName)===search72(s.fullName));
      const status = matches.length?'done':check?'review':'missing';
      return {s,matches,status};
    });
    return {roster,exceptions,attempts};
  },[students,chosen,selectedCode]);
  const labels:Record<string,string> = {all:'Sĩ số',done:'Đã nộp',missing:'Chưa thấy bài',review:'Cần kiểm tra'};
  const shown=roster.filter(({s,status})=>(filter==='all'||filter===status)&&search72(s.studentId+' '+s.fullName).includes(search72(text)));
  const pages=Math.max(1,Math.ceil(shown.length/8)), at=Math.min(page,pages-1);
  const done=roster.filter(r=>r.status==='done').length;
  const reset=()=>{setFilter('all');setPage(0);setText('')};
  const download=()=>{
    if (!chosen || !shown.length) return;
    const cell=(v:string)=>{
      const value=String(v || '').replace(/[\r\n\t]/g,' ');
      return '"'+(/^\s*[=+@-]/.test(value)?"'":'')+value.replace(/"/g,'""')+'"';
    };
    const lines=[['Lớp','Mã HS','Họ và tên','Ngày và bài kiểm tra','Mã đề lọc','Tình trạng','Lượt khớp','Lượt bị khóa','Ghi chú'],
      ...shown.map(({s,matches,status})=>[className,s.studentId,s.fullName,chosen.label,selectedCode||'Tất cả',labels[status],
        String(matches.length),String(matches.filter(m=>m.status==='locked').length),warning|| (exceptions.length?'Còn bài chưa khớp, cần đối chiếu':'')])];
    const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='Doi_chieu_'+className+'_'+day72(chosen.rows[0].submittedAt)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
  };
  return <section className="min-w-0 rounded-2xl border border-slate-200 bg-white overflow-hidden text-slate-900">
    <header className="p-4 sm:p-5 bg-slate-900 text-white">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <h3 className="font-bold text-lg">Đối chiếu bài nộp · {className}</h3>
        <span className="text-xs text-teal-200">{students.length} học sinh</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <select aria-label="Ngày và bài kiểm tra" value={chosen?exam:''} onChange={e=>{setExam(e.target.value);setCode('');reset()}}
          className="min-w-0 max-w-full flex-auto w-64 rounded-xl p-3 text-sm text-slate-900 bg-white">
          <option value="">Chọn ngày và bài kiểm tra</option>
          {Array.from(groups).map(([key,g])=><option key={key} value={key}>{g.label}</option>)}
        </select>
        <select aria-label="Mã đề" disabled={!chosen} value={selectedCode} onChange={e=>{setCode(e.target.value);reset()}}
          className="rounded-xl text-slate-900 p-3 bg-white text-sm max-w-full">
          <option value="">Tất cả mã đề</option>{codes.map(c=><option key={c} value={c}>Mã {c}</option>)}
        </select>
      </div>
      <p className="text-xs text-slate-300 mt-3 leading-relaxed">{groups.size?'Gộp các bài cùng tên và ngày nộp theo giờ Việt Nam. Nếu lớp dùng nhiều mã, hãy giữ Tất cả mã đề để đối chiếu cả lớp.':'Chưa có bài nộp có ngày hợp lệ trong dữ liệu hiện có của lớp.'}</p>
    </header>
    <div className="p-4 sm:p-5 space-y-4">
      {warning && <p className="text-sm bg-amber-50 rounded-xl p-3 text-amber-900" role="status">{warning} Danh sách có thể chưa đầy đủ.</p>}
      {chosen && <>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Object.keys(labels).map((key,i)=><button type="button" key={key} aria-pressed={filter===key} onClick={()=>{reset();setFilter(key)}}
            className={'p-3 rounded-xl text-left border border-transparent '+['bg-slate-100 text-slate-800','bg-teal-50 text-teal-800','bg-orange-50 text-orange-900','bg-blue-50 text-blue-800'][i]+(filter===key?' ring-2 ring-blue-600':'')}>
            <span className="block text-xs font-semibold">{labels[key]}</span>
            <b className="text-2xl block mt-1">{key==='all'?roster.length:roster.filter(r=>r.status===key).length}</b>
          </button>)}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap justify-between text-xs text-slate-600 gap-2"><b>{done}/{students.length} học sinh có bài khớp</b><span>{attempts.length} lượt nộp · {attempts.filter(r=>r.status==='locked').length} lượt bị khóa</span></div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-teal-500" style={{width:100*done/Math.max(students.length,1)+'%'}}/></div>
        </div>
        {exceptions.length>0 && <details className="text-sm text-amber-900 bg-amber-50 rounded-xl p-3">
          <summary className="cursor-pointer font-bold">{exceptions.length} lượt chưa khớp · Xem để đối chiếu</summary>
          <p className="mt-2 text-xs">Thiếu mã, mã không duy nhất hoặc họ tên khác danh sách. Chưa tự gán các lượt này cho học sinh.</p>
          {exceptions.map(r=><p key={r.id} className="mt-2 break-words">{r.studentName} · {r.studentId||'Thiếu mã HS'} · Đề {r.examCode}</p>)}
        </details>}
        <div className="flex flex-wrap items-center gap-2">
          <input type="search" className="rounded-xl p-2.5 border border-slate-200 text-sm flex-1 min-w-0 w-full" placeholder="Tìm họ tên, mã HS…" aria-label="Tìm khi đối chiếu" value={text} onChange={e=>{setText(e.target.value);setPage(0)}}/>
          <button type="button" onClick={download} disabled={!shown.length} className="px-3 py-2.5 bg-blue-700 rounded-xl text-white text-sm font-bold disabled:opacity-50">Tải CSV ({shown.length})</button>
        </div>
        <div className="divide-y divide-slate-100">
          {!shown.length && <p className="text-sm py-3">Không có học sinh phù hợp.</p>}
          {shown.slice(at*8,at*8+8).map(({s,status,matches})=><div key={s.id} className="flex flex-wrap items-center gap-2 justify-between py-3 text-sm">
            <div className="min-w-0"><b className="break-words">{s.fullName}</b><div className="text-xs text-slate-500 mt-1 break-all">{s.studentId}</div></div>
            <span className={'rounded-lg p-2 text-xs font-bold '+(status==='done'?'bg-teal-50 text-teal-800':status==='missing'?'bg-orange-50 text-orange-900':'bg-blue-50 text-blue-800')}>
              {labels[status]}{matches.length>0?' · '+matches.length+' lượt':''}{matches.some(r=>r.status==='locked')?' · Có bài khóa':''}
            </span>
          </div>)}
        </div>
        {pages>1 && <div className="flex items-center justify-center gap-3 text-xs"><button type="button" className="p-2 bg-slate-100 rounded-lg disabled:opacity-40" disabled={at===0} onClick={()=>setPage(at-1)}>Trước</button>{at+1} / {pages}<button type="button" className="p-2 bg-slate-100 rounded-lg disabled:opacity-40" disabled={at+1===pages} onClick={()=>setPage(at+1)}>Sau</button></div>}
        <p className="text-xs leading-relaxed text-slate-500">Dùng danh sách lớp hiện tại. Mỗi em được tính một lần, kể cả khi có bài bị khóa. “Chưa thấy bài” chỉ phản ánh dữ liệu đang có theo bộ lọc. CSV gồm tất cả các trang đã lọc, không kèm mật khẩu.</p>
      </>}
    </div>
  </section>;
}

function Roster741({students,cls,save,reset,remove,busy}:{
 students:ClassStudentRecord[];cls:string;
 save:(s:ClassStudentRecord,n:string,o?:number)=>Promise<string>;
 reset:(s:ClassStudentRecord)=>void;remove:(s:ClassStudentRecord)=>void;busy:boolean
}){
 const [query,setQuery]=useState(''),[filter,setFilter]=useState('all'),[sort,setSort]=useState('order');
 const [page,setPage]=useState(0),[msg,setMsg]=useState('');
 const [edit,setEdit]=useState<ClassStudentRecord|null>(null),[name,setName]=useState(''),[order,setOrder]=useState('');
 const [saving,setSaving]=useState(false),[shown,setShown]=useState('');
 const dialog=React.useRef<HTMLDialogElement>(null);
 const data=useMemo(()=>{
   const names=new Map<string,number>(),numbers=new Map<number,number>();
   students.forEach(s=>{
     const key=search72(s.fullName);names.set(key,(names.get(key)||0)+1);
     if(s.orderNumber)numbers.set(s.orderNumber,(numbers.get(s.orderNumber)||0)+1);
   });
   return students.map(s=>({s,similar:(names.get(search72(s.fullName))||0)>1,
     number:!s.orderNumber||(numbers.get(s.orderNumber)||0)>1,
     text:search72(s.studentId+' '+s.fullName),given:s.fullName.trim().split(/\s+/).pop()||''}));
 },[students]);
 const collator=useMemo(()=>new Intl.Collator('vi',{numeric:true,sensitivity:'accent'}),[]);
 const rows=useMemo(()=>data.filter(r=>(filter==='all'||(filter==='similar'?r.similar:r.number))&&
   search72(query).split(' ').every(x=>r.text.includes(x))).sort((a,b)=>
   (sort==='name'?collator.compare(a.given,b.given)||collator.compare(a.s.fullName,b.s.fullName):
    sort==='id'?0:(a.s.orderNumber||999)-(b.s.orderNumber||999))||collator.compare(a.s.studentId,b.s.studentId)),
   [data,filter,query,sort,collator]);
 const pages=Math.max(1,Math.ceil(rows.length/10)),at=Math.min(page,pages-1);
 function back(){setPage(0);setShown('');setMsg('')}
 function clear(){back();setFilter('all');setQuery('');setSort('order')}
 function csv(){
   const cell=(v:string)=>'"'+(/^[\s]*[=+@-]/.test(v)?"'":'')+v.replace(/"/g,'""')+'"';
   const body=[['Lớp','STT','Mã học sinh','Họ và tên'],...rows.map(({s})=>[cls,String(s.orderNumber||''),s.studentId,s.fullName])];
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob(['\uFEFF'+body.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
   a.download='Danh_sach_'+cls+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
   setMsg('Đã tạo CSV gồm '+rows.length+' học sinh theo bộ lọc, trên tất cả các trang.');
 }
 function begin(s:ClassStudentRecord){
   setEdit(s);setName(s.fullName);setOrder(String(s.orderNumber||''));setMsg('');setShown('');dialog.current?.showModal();
 }
 async function submit(e:React.FormEvent){
   e.preventDefault();if(!edit||saving)return;
   const n=name.normalize('NFC').trim().replace(/\s+/g,' '),o=order?Number(order):undefined;
   if(!n||n.length>100){setMsg('Nhập họ tên từ 1 đến 100 ký tự.');return}
   if(edit.orderNumber&&o===undefined){setMsg('Giữ số cũ hoặc nhập số mới.');return}
   if(o!==undefined&&(!Number.isInteger(o)||o<1||o>500)){setMsg('Số thứ tự từ 1 đến 500.');return}
   if(o&&o!==edit.orderNumber&&students.some(x=>x.id!==edit.id&&x.orderNumber===o)){setMsg('Số thứ tự này đã được sử dụng trong lớp.');return}
   if(n===edit.fullName&&o===(edit.orderNumber||undefined)){setMsg('Chưa có thay đổi.');return}
   setSaving(true);setMsg('');
   try{
     const result=await save(edit,n,o);
     dialog.current?.close();setEdit(null);clear();setQuery(edit.studentId);setMsg(result);
   }catch(err){setMsg(err instanceof Error?err.message:'Chưa lưu được. Hãy kiểm tra kết nối.')}
   finally{setSaving(false)}
 }
 const btn='px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white text-slate-700 hover:bg-blue-50 cursor-pointer disabled:opacity-40';
 const field='p-2.5 border rounded-xl bg-white border-slate-300 text-sm min-w-0 w-full';
 return <section className="space-y-3 text-slate-800">
 <div className="flex flex-wrap gap-2 justify-between items-center"><h3 className="text-lg font-bold">Sổ lớp {cls}</h3>
 <button type="button" className={btn} disabled={!rows.length} onClick={csv}>Tải CSV · {rows.length} HS</button></div>
 <div className="grid grid-cols-3 gap-2">
 {([['all','Sĩ số',data.length],['similar','Tên gần trùng',data.filter(x=>x.similar).length],['number','Thiếu / trùng STT',data.filter(x=>x.number).length]] as const).map(([k,label,num])=>
 <button type="button" key={k} aria-pressed={filter===k} onClick={()=>{back();setFilter(k);setQuery('')}}
 className={'rounded-xl p-3 text-left text-xs font-semibold cursor-pointer '+(filter===k?'bg-blue-800 text-white':'bg-slate-100 text-slate-700')}><span className="block text-2xl font-bold">{num}</span>{label}</button>)}</div>
 <div className="flex gap-2 flex-wrap">
 <input className={field+' flex-1 basis-52'} value={query} type="search" aria-label="Tìm học sinh" placeholder="Tên không dấu hoặc mã học sinh" onChange={e=>{back();setQuery(e.target.value)}}/>
 <select aria-label="Sắp xếp" className={btn} value={sort} onChange={e=>{back();setSort(e.target.value)}}><option value="order">Theo STT</option><option value="name">Theo tên A–Z</option><option value="id">Theo mã HS</option></select>
 <button type="button" className={btn} onClick={clear}>Bỏ lọc</button></div>
 <p className="text-xs text-slate-600">{rows.length}/{students.length} học sinh · CSV chỉ chứa lớp, STT, mã và họ tên. {filter==='similar'?'Tên giống nhau khi bỏ dấu có thể thuộc hai học sinh khác nhau. Hãy đối chiếu mã trước khi sửa.':''}</p>
 {!edit&&<p role="status" className="text-xs text-teal-800">{msg}</p>}
 <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white">
 {rows.slice(at*10,at*10+10).map(({s,similar,number})=>
 <article key={s.id} className="flex gap-2 flex-wrap items-center p-3 text-sm">
 <div className="min-w-0 flex-1 basis-52">
 <div className="font-bold break-words"><span className="text-slate-500 mr-2">{s.orderNumber||'—'}.</span>{s.fullName}</div>
 <div className="text-xs mt-1"><b className="text-blue-800">{s.studentId}</b> · {s.joinedAt?new Date(s.joinedAt).toLocaleDateString('vi-VN'):'—'}
 {similar&&<span className="text-amber-800"> · Tên gần trùng</span>}{number&&<span className="text-amber-800"> · {s.orderNumber?'Trùng STT':'Thiếu STT'}</span>}</div></div>
 <div className="flex flex-wrap items-center gap-1">
 {s.passwordChangedByStudent?<span className="text-xs text-teal-700 px-2">Đã đổi MK</span>:
 <button type="button" className={btn} onClick={()=>setShown(shown===s.id?'':s.id)}>{shown===s.id?'Ẩn · '+getDisplayDefaultPassword(s):'Xem MK'}</button>}
 <button type="button" disabled={busy} className={btn} onClick={()=>begin(s)}>Sửa</button>
 <button type="button" disabled={busy} className={btn} onClick={()=>reset(s)}>Cấp lại MK</button>
 <button type="button" disabled={busy} className={btn+' text-rose-700'} onClick={()=>remove(s)}>Xóa</button>
 </div></article>)}
 {!rows.length&&<p className="p-5 text-sm">{students.length?'Không có kết quả. Thử bỏ lọc.':'Lớp chưa có học sinh.'}</p>}</div>
 {pages>1&&<div className="flex justify-center items-center gap-3 text-sm"><button type="button" className={btn} disabled={!at} onClick={()=>{setPage(at-1);setShown('')}}>Trước</button>Trang {at+1}/{pages}<button type="button" className={btn} disabled={at+1===pages} onClick={()=>{setPage(at+1);setShown('')}}>Sau</button></div>}
 <dialog ref={dialog} onCancel={e=>{if(saving)e.preventDefault()}} onClose={()=>{setEdit(null)}} className="m-auto rounded-2xl p-5 w-full max-w-md bg-white text-slate-800 backdrop:bg-slate-900/50">
 {edit&&<form onSubmit={submit} className="space-y-3 text-sm" noValidate>
 <h3 className="font-bold text-lg">Sửa hồ sơ · {cls} · {edit.studentId}</h3>
 <label className="block">Họ và tên<input className={field} value={name} maxLength={100} disabled={saving} onChange={e=>setName(e.target.value)}/></label>
 <label className="block">Số thứ tự<input className={field} type="number" min={1} max={500} value={order} disabled={saving} onChange={e=>setOrder(e.target.value)}/></label>
 <p className="text-xs text-slate-600">Giữ nguyên mã, mật khẩu và ngày tham gia. Bài đã nộp vẫn ghi tên cũ.</p>
 <p role="alert" className="text-rose-700">{msg}</p>
 <div className="flex justify-end gap-2"><button type="button" disabled={saving} className={btn} onClick={()=>{setMsg('');dialog.current?.close()}}>Hủy</button><button className="rounded-xl px-4 py-2 text-white bg-blue-700" disabled={saving}>{saving?'Đang lưu…':'Lưu thay đổi'}</button></div>
 </form>}</dialog>
 </section>
}

function confirm741(message:string):Promise<boolean>{
  return new Promise(resolve=>{
    const box=document.createElement('dialog');
    box.className='m-auto max-w-sm w-full rounded-2xl p-5 shadow-xl backdrop:bg-slate-900/50';
    const title=document.createElement('p');title.textContent=message;title.className='text-sm font-semibold text-slate-800 mb-5';
    box.setAttribute('aria-label',message);
    box.append(title);
    for(const yes of [false,true]){
      const b=document.createElement('button');b.type='button';b.textContent=yes?'Xác nhận':'Hủy';
      b.className='px-4 py-2 rounded-xl mr-2 cursor-pointer text-sm '+(yes?'bg-blue-700 text-white':'bg-slate-100 text-slate-800');
      b.onclick=()=>box.close(yes?'yes':'no');box.append(b);
    }
    box.onclose=()=>{box.remove();resolve(box.returnValue==='yes')};
    document.body.append(box);box.showModal();
  });
}

function Import742({cls,students,busy,save}:{cls:string;students:ClassStudentRecord[];busy:boolean;
 save:(rows:ReturnType<typeof inspect742>,password:string)=>Promise<void>}){
 const [sheets,setSheets]=useState<Sheet742[]>([]),[page,setPage]=useState(0),[head,setHead]=useState(0);
 const [cols,setCols]=useState<number[]>([]),[filter,setFilter]=useState('all'),[msg,setMsg]=useState('');
 const [filename,setFilename]=useState('');
 const [reading,setReading]=useState(false),[ok,setOk]=useState(false),[pw,setPw]=useState('');
 const [limit,setLimit]=useState(40);
 const sheet=sheets[page];
 const ready=!!sheet&&cols[1]>=0&&cols[2]>=0&&new Set(cols.filter(i=>i>=0)).size===cols.filter(i=>i>=0).length;
 const rows=useMemo(()=>ready?inspect742(sheet,head,cols,cls,students):[],[ready,sheet,head,cols,cls,students]);
 const fresh=rows.filter(r=>r.kind==='new'),bad=rows.filter(r=>r.kind==='bad');
 const visible=rows.filter(r=>filter==='all'||r.kind===filter);
 const signature=JSON.stringify(fresh.map(r=>[r.studentId,r.fullName,r.orderNumber]));
 React.useEffect(()=>{setOk(false)},[signature]);
 function reset(){setMsg('');setFilter('all');setLimit(40);setOk(false)}
 function choose(list:Sheet742[],i:number,h=list[i]?.header||0){
   reset();setPage(i);setHead(h);setCols(columns742(list[i]?.rows[h]||[]));
 }
 async function load(file:File){
   reset();setFilename(file.name);setSheets([]);setReading(true);setPw('');
   try{
     const list=await read742(file);
     if(!list.some(x=>x.rows.length))throw Error('Không có dữ liệu trong tệp.');
     let i=list.findIndex(x=>{const a=columns742(x.rows[x.header]||[]);return a[1]>=0&&a[2]>=0});
     if(i<0)i=list.findIndex(x=>x.rows.length);
     setSheets(list);choose(list,i);
   }catch(e){setMsg(e instanceof Error?e.message:'Không đọc được tệp.')}finally{setReading(false)}
 }
 async function commit(){
   if(!ok||!ready||!fresh.length||busy||pw.trim().length<6||fresh.length>350)return;
   try{
     setMsg('Đang kiểm tra và lưu…');
     await save(fresh,pw.trim());
     reset();setSheets([]);setPw('');setMsg('Đã thêm '+fresh.length+' học sinh vào '+cls+'. Các dòng khác được giữ nguyên.');
   }catch(e){setOk(false);setMsg(e instanceof Error?e.message:'Chưa thể lưu. Hãy đối chiếu lại danh sách.')}
 }
 const input='block mt-1 p-2 bg-white border border-slate-300 rounded-lg w-full min-w-0 text-sm';
 const btn='bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-50';
 return <section className="bg-white rounded-2xl border border-blue-200 p-4 space-y-3 text-sm text-slate-800 min-w-0">
 <h3 className="font-bold text-lg text-blue-950">Nhập Excel · Lớp {cls}</h3>
 <p>Chọn tệp có dòng tiêu đề và mã học sinh. Hỗ trợ .xlsx, .xls, CSV hoặc TXT UTF-8. Tối đa 8 MB.</p>
 <fieldset disabled={reading||busy} className="min-w-0 space-y-3">
 <input aria-label="Chọn tệp danh sách" type="file" accept=".xls,.xlsx,.csv,.txt" className="w-full text-xs file:bg-blue-100 file:rounded-xl file:p-3 file:mr-2 file:font-bold" onChange={e=>{const f=e.target.files?.[0];if(f)load(f);e.target.value=''}}/>
 {sheet&&<>
 <p className="text-xs font-semibold break-all">{filename} · Dòng {head+1}</p>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
 <label>Trang tính<select className={input} value={page} onChange={e=>choose(sheets,+e.target.value)}>{sheets.map((s,i)=><option key={i} value={i}>{s.title}</option>)}</select></label>
 <label>Dòng tiêu đề<select className={input} value={head} onChange={e=>choose(sheets,page,+e.target.value)}>{sheet.rows.slice(0,60).map((r,i)=><option key={i} value={i}>Dòng {i+1}</option>)}</select></label></div>
 <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">{labels742.map((l,i)=><label key={i} className="min-w-0 text-xs font-semibold">{l}
 <select aria-label={l} className={input} value={cols[i]} onChange={e=>{reset();setCols(cols.map((v,j)=>i===j?+e.target.value:v))}}><option value={-1}>{i===1||i===2?'Chọn cột':'Bỏ qua'}</option>
 {sheet.rows[head]?.map((v,j)=><option value={j} key={j}>{j+1}. {v||'Không tên'}</option>)}</select></label>)}</div>
 {!ready?<p className="text-rose-700">Chọn đúng hai cột mã và họ tên. Không dùng một cột cho hai trường.</p>:<>
 {cols[4]<0&&<p className="text-amber-800">Chưa chọn cột Lớp. Mọi dòng được đối chiếu với lớp {cls}.</p>}
 <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
 {([['all','Tất cả',rows.length],['new','Mới',fresh.length],['old','Đã có',rows.length-bad.length-fresh.length],['bad','Cần sửa',bad.length]] as const).map(([k,t,n])=><button key={k} type="button" aria-pressed={filter===k} className={'p-2 rounded-xl font-semibold cursor-pointer '+(filter===k?'bg-blue-800 text-white':'bg-slate-100 text-slate-800')} onClick={()=>{setFilter(k);setLimit(40)}}>{t} · {n}</button>)}</div>
 <div className="max-h-80 overflow-auto border border-slate-200 rounded-xl"><table className="text-left w-full text-xs min-w-[540px]"><thead className="sticky top-0 bg-slate-100"><tr>{['Dòng','STT','Mã HS','Họ và tên','Lớp','Kết quả'].map(l=><th className="p-2" key={l}>{l}</th>)}</tr></thead>
 <tbody>{visible.slice(0,limit).map(r=><tr key={r.line} className="border-t border-slate-100">
 {[r.line,r.stt||r.orderNumber||'—',r.code,r.fullName,r.group||(cols[4]<0?cls:'—')].map((v,i)=><td key={i} className="p-2">{v}</td>)}<td className={'p-2 font-semibold '+(r.kind==='bad'?'text-rose-700':r.kind==='old'?'text-slate-500':'text-emerald-800')}>{r.reason}</td></tr>)}</tbody></table>
 {!visible.length&&<p className="p-3">Không có dòng nào.</p>}</div>
 {visible.length>limit&&<button type="button" className="font-bold text-blue-800" onClick={()=>setLimit(limit+40)}>Xem thêm 40 dòng</button>}
 {!!bad.length&&<button type="button" className="text-rose-800 font-bold underline" onClick={()=>download742(rows,cls)}>Tải Excel cần sửa ({bad.length})</button>}
 {fresh.length>350?<p>Tách danh sách thành từng đợt tối đa 350 học sinh mới.</p>:fresh.length>0&&<>
 <label className="block">Mật khẩu ban đầu cho học sinh mới<input aria-label="Mật khẩu ban đầu" type="password" autoComplete="new-password" placeholder="Tối thiểu 6 ký tự" className={input} value={pw} onChange={e=>{setPw(e.target.value);setOk(false)}}/></label>
 <p className="text-xs">Bỏ qua cột mật khẩu trong tệp. Chỉ cấp mật khẩu chung này cho tài khoản mới. Nhắc học sinh đổi sau khi đăng nhập.</p>
 <label className="block"><input type="checkbox" checked={ok} onChange={e=>setOk(e.target.checked)}/> Tôi đã kiểm tra lớp {cls} và đồng ý thêm toàn bộ {fresh.length} dòng mới, kể cả dòng đang ẩn bởi bộ lọc.</label>
 <button type="button" disabled={!ok||pw.trim().length<6||busy} className={btn} onClick={commit}>Thêm {fresh.length} HS mới vào {cls}</button>
 </>}</>}</>}
 </fieldset><div role="status" className="font-medium break-words">{reading?'Đang đọc tệp…':msg}</div></section>
}
