import type { TeacherBranding } from '../utils/branding';

export type { TeacherBranding };
export type UserRole = 'admin' | 'teacher' | 'student';

export const DEFAULT_CLASS_LIST = [
  '9A1',
  '9A2',
  '9A3',
  '9A4',
  '9A5',
  '9A6',
  '9A7',
  '9A8',
  '9B1',
  '9B2',
  '9B3',
] as const;

export interface StudentInfo {
  fullName: string;
  className: string;
  studentId: string;
  studentDocId?: string;
  registeredAt?: string;
  verified?: boolean;
  isGuest?: boolean;
}

export type ClassStudentPasswordMode = '123456' | 'studentId' | 'custom';

export interface ClassroomRecord {
  id: string;
  className: string;
  schoolYear?: string;
  note?: string;
  isDefault: boolean;
  ownerId?: string;
  teacherName?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface ClassStudentRecord {
  id: string;
  className: string;
  studentId: string;
  fullName: string;
  orderNumber?: number;
  passwordHash: string;
  passwordMode: ClassStudentPasswordMode;
  passwordChangedByStudent?: boolean;
  localPasswordPreview?: string;
  joinedAt: string;
  ownerId?: string;
}

export interface CurrentStudentSession {
  fullName: string;
  className: string;
  studentId: string;
  studentDocId?: string;
  verified: boolean;
  isGuest?: boolean;
  loggedInAt: string;
  joinedAt?: string;
}

export type TeacherPasswordMode = '123456' | 'username' | 'custom';

export interface TeacherAccountRecord {
  id: string;
  username: string;
  displayName: string;
  schoolName?: string;
  department?: string;
  workplaceAddress?: string;
  managedClasses: string[];
  passwordHash: string;
  passwordMode: TeacherPasswordMode;
  passwordChangedByTeacher: boolean;
  localPasswordPreview?: string;
  status: 'active' | 'disabled';
  createdBy: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface TeacherAccountSession {
  id: string;
  username: string;
  displayName: string;
  schoolName?: string;
  department?: string;
  workplaceAddress?: string;
  managedClasses: string[];
  loggedInAt: string;
}

export interface GameScoreRecord {
  id: string;
  ownerId: string;
  playerName: string;
  className?: string;
  studentId?: string;
  modeLabel?: string;
  playedAt?: string;
  score: number;
  maxCombo: number;
  levelReached: number;
  accuracy: number;
}

export type QuestionType = 'mcq' | 'true_false' | 'short_answer' | 'essay';
export type Difficulty = 'NB' | 'TH' | 'VD' | 'VDC'; // Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao

export interface TrueFalseStatement {
  id: string;
  statement: string;
  isCorrect: boolean;
  explanation?: string;
  difficulty?: Difficulty;
}

export interface RubricItem {
  step: string;
  points: number;
}

export interface QuestionImage {
  id: string;
  dataUrl: string;
  alt?: string;
  width?: number;
  height?: number;
  inline?: boolean;
  oleAssetId?: string;
}

export interface Question {
  id: string;
  ownerId?: string;
  chapterId: string;
  lessonId?: string;
  chapterTitle?: string;
  type: QuestionType;
  difficulty: Difficulty;
  prompt: string;
  
  // MCQ options
  options?: string[]; // 4 options A, B, C, D
  correctOptionIndex?: number; // 0 for A, 1 for B, 2 for C, 3 for D

  // True/False statements (4 sub-items: a, b, c, d)
  tfStatements?: TrueFalseStatement[];

  // Short Answer
  shortAnswerKey?: string; // e.g. "12", "-3/4", "5.5"
  shortAnswerTolerance?: number; // numeric tolerance if applicable

  // Essay / Tự luận
  essaySolution?: string;
  essayRubric?: RubricItem[];

  explanation: string;
  defaultPoints: number;
  diagramType?: DiagramType;
  images?: QuestionImage[];
  preservedOmmlMap?: Record<string, string>;

  // Optional metadata for review / sample term exams (e.g. 'giua-hk1')
  examType?: 'giua-hk1' | 'cuoi-hk1' | 'giua-hk2' | 'cuoi-hk2' | string;
  isReviewExam?: boolean;
  isRealLife?: boolean;

  // Optional metadata for teacher-imported questions stored in Firestore
  sourceTitle?: string;
  sourceQuestionNumber?: string;
  /** Mức độ và điểm của từng ý trong câu ghép (Đ/S, tự luận a–b). */
  assessmentParts?: { label: string; difficulty: Difficulty; points: number }[];
  sourceUrl?: string;
  isCustom?: boolean;
  createdAtMs?: number;
}

export type DiagramType =
  | 'parabola'
  | 'triangle_trig'
  | 'inequality_region'
  | 'vector_rules'
  | 'conics'
  | 'boxplot'
  | 'number_line'
  | 'linear_programming'
  | 'unit_circle'
  | 'tower_height'
  | 'square_vector'
  | 'parallelogram_vector'
  | 'triangle_vector'
  | 'equilateral_vector'
  | 'vector_plane'
  | 'ball_trajectory'
  | 'sign_chart'
  | 'line_plane'
  | 'circle_plane'
  | 'satellite_parabola'
  | 'tree_diagram';

export interface LessonExerciseTypeExample {
  title: string;
  problem: string;
  solution: string;
  diagramType?: DiagramType;
}

export interface LessonExerciseType {
  id: string;
  title: string;
  method: string[];
  examples: LessonExerciseTypeExample[];
}

export type TheoryCalloutVariant = 'definition' | 'theorem' | 'property' | 'note' | 'casio';

export interface TheoryCalloutBlock {
  variant: TheoryCalloutVariant;
  badge?: string;
  title: string;
  content: string;
  formula?: string;
  bulletPoints?: string[];
  steps?: { keys?: string; description: string }[];
}

export interface TheoryReferenceTable {
  id: string;
  title: string;
  subtitle?: string;
  headers: string[];
  rows: string[][];
}

export interface TheoryMethodItem {
  number: number;
  title: string;
  formula?: string;
  steps: string[];
}

export interface TheoryMethodChecklist {
  title: string;
  subtitle?: string;
  items: TheoryMethodItem[];
}

export interface LessonTheory {
  id: string;
  number: number | string;
  title: string;
  summary: string;
  diagramType?: DiagramType;
  proTips?: string[]; // Mẹo giải nhanh & chú ý phương pháp
  commonMistakes?: string[]; // Sai lầm học sinh thường gặp
  keyFormulas: {
    name: string;
    formula: string;
    note: string;
  }[];
  calloutBlocks?: TheoryCalloutBlock[];
  referenceTables?: TheoryReferenceTable[];
  methodChecklists?: TheoryMethodChecklist[];
  theorySections: {
    title: string;
    content: string;
    bulletPoints: string[];
    sampleExample?: {
      problem: string;
      solution: string;
    };
  }[];
  exerciseTypes?: LessonExerciseType[]; // Phân loại và phương pháp giải các dạng bài tập
  sgkExercises: {
    number: string;
    question: string;
    hint?: string;
    solution: string;
    difficulty: Difficulty;
    diagramType?: DiagramType;
  }[];
}

export interface Chapter {
  id: string;
  number: number | string;
  title: string;
  term: 1 | 2 | 'chuyende';
  termLabel: string;
  description: string;
  badgeColor: string;
  lessons: LessonTheory[];
}

export type ExamMatrixPresetId =
  | 'ag_final_1'
  | 'ag_midterm_1'
  | 'midterm_1'
  | 'final_1'
  | 'midterm_2'
  | 'final_2'
  | 'custom';

export type MatrixLevelMode = '3_levels' | '4_levels';
export type MatrixTfCountMode = 'question' | 'statement';

export type MatrixCellCounts = Record<QuestionType, number>;

export interface ExamMatrixRow {
  rowId: string;
  chapterId: string;
  lessonId?: string; // 'all' or specific lessonId
  lessonIds?: string[]; // Optional multi-lesson scope for combined knowledge units
  topicLabel: string;
  topicGroupId?: string;
  topicGroupTitle?: string;
  unitLabel?: string;
  specObjective?: string;
  levels: Record<Difficulty, MatrixCellCounts>;
  cellPoints?: Partial<Record<Difficulty, Partial<MatrixCellCounts>>>;
  essayOrder?: number;
}

export interface MatrixShortageItem {
  rowId: string;
  chapterId: string;
  chapterTitle: string;
  lessonId?: string;
  lessonTitle?: string;
  topicLabel: string;
  difficulty: Difficulty;
  type: QuestionType;
  requested: number;
  available: number;
  missing: number;
}

export interface MatrixQuestionAssignment {
  rowId: string;
  topicLabel: string;
  chapterId: string;
  lessonId?: string;
  difficulty: Difficulty;
  type: QuestionType;
  questionId: string;
  questionNumberInPart: number;
}

export interface ExamMatrixDossier {
  presetId: ExamMatrixPresetId;
  presetLabel: string;
  levelMode?: MatrixLevelMode;
  tfCountMode?: MatrixTfCountMode;
  headerAgencyLine?: string;
  schoolYear?: string;
  matrixNotes?: string[];
  rows: ExamMatrixRow[];
  pointsPerType: Record<QuestionType, number>;
  config: ExamConfig;
  assignments: MatrixQuestionAssignment[];
  isManual?: boolean;
}

export interface ExamConfig {
  title: string;
  chapterFilter: string; // 'all', 'matrix', 'de-cuong' or chapterId
  lessonFilter?: string; // 'all' or lessonId
  lessonTitle?: string;
  mcqCount: number;
  mcqPoints: number;
  tfCount: number;
  tfPoints: number;
  shortCount: number;
  shortPoints: number;
  essayCount: number;
  essayPoints: number;
  durationMinutes: number;
  examCode: string;
  maxViolations: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  antiCheatEnabled?: boolean;
  allowAnswerReview?: boolean;
  onlineRoomCode?: string;
  onlineParticipantId?: string;
  headerAgencyLine?: string;
  schoolYear?: string;
  isAnGiangFormat?: boolean;
  hasVariablePoints?: boolean;
  teacherBranding?: TeacherBranding;
  customQuestions?: Question[];
}

export interface MixedExamVariant {
  examCode: string;
  questions: Question[];
  mcqCount: number;
  tfCount: number;
  shortCount: number;
  essayCount: number;
  totalScore: number;
}

export interface MixedExamRoomDraft {
  config: ExamConfig;
  sourceQuestions: Question[];
  variantCodes: string[];
  sourceLabel?: string;
}

export type ExamRoomStartMode = 'scheduled' | 'manual';
export type ExamRoomStatus = 'waiting' | 'active' | 'ended';
export type ExamRoomParticipantStatus = 'waiting' | 'in_progress' | 'submitted' | 'locked';

export interface SavedExamTemplate {
  id: string;
  ownerId: string;
  title: string;
  chapterFilter: string;
  lessonFilter?: string;
  lessonTitle?: string;
  examCode: string;
  durationMinutes: number;
  mcqCount: number;
  mcqPoints: number;
  tfCount: number;
  tfPoints: number;
  shortCount: number;
  shortPoints: number;
  essayCount: number;
  essayPoints: number;
  maxViolations: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface OnlineExamRoom {
  roomCode: string;
  ownerId: string;
  title: string;
  teacherName: string;
  schoolName: string;
  department: string;
  teacherAddress: string;
  targetClasses: string[];
  durationMinutes: number;
  startMode: ExamRoomStartMode;
  roomStatus: ExamRoomStatus;
  openAtMs: number;
  closeAtMs: number;
  startedAtMs: number;
  antiCheatEnabled: boolean;
  maxViolations: number;
  allowAnswerReview?: boolean;
  chapterFilter: string;
  lessonFilter?: string;
  lessonTitle?: string;
  examCode: string;
  variantCodes?: string[];
  hasCustomSource?: boolean;
  mcqCount: number;
  mcqPoints: number;
  tfCount: number;
  tfPoints: number;
  shortCount: number;
  shortPoints: number;
  essayCount: number;
  essayPoints: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface ExamRoomParticipant {
  participantId: string;
  roomCode: string;
  teacherUid: string;
  ownerUid: string;
  clientKey: string;
  studentName: string;
  studentClass: string;
  studentCode?: string;
  assignedVariantCode?: string;
  status: ExamRoomParticipantStatus;
  answeredCount: number;
  totalQuestions: number;
  violationCount: number;
  totalScore: number;
  maxScore: number;
  mcqScore: number;
  tfScore: number;
  shortScore: number;
  essayScore: number;
  durationSeconds: number;
  joinedAtMs: number;
  startedAtMs: number;
  submittedAtMs: number;
  updatedAtMs?: number;
}

export interface StudentAnswer {
  questionId: string;
  type: QuestionType;
  selectedOption?: number; // for mcq
  tfSelections?: Record<string, boolean>; // for true_false { "s1": true, "s2": false }
  shortAnswerText?: string; // for short_answer
  essayAnswerText?: string; // for essay
}

export interface ViolationLog {
  timestamp: string;
  reason: string;
}

export interface QuestionScoreDetail {
  earned: number;
  max: number;
}

export interface ExamSubmission {
  id: string;
  studentName: string;
  studentClass: string;
  studentId: string;
  examCode: string;
  examTitle: string;
  chapterFilterName: string;
  submittedAt: string;
  durationSeconds: number;
  maxScore: number;
  totalScore: number;
  mcqScore: number;
  tfScore: number;
  shortScore: number;
  essayScore: number;
  mcqMaxScore?: number;
  tfMaxScore?: number;
  shortMaxScore?: number;
  essayMaxScore?: number;
  partCounts?: {
    mcq: number;
    true_false: number;
    short_answer: number;
    essay: number;
  };
  questionScores?: Record<string, QuestionScoreDetail>;
  correctCount?: number;
  wrongCount?: number;
  violationCount: number;
  violationLogs: ViolationLog[];
  status: 'completed' | 'locked';
  answers: Record<string, StudentAnswer>;
  questionsSnapshot: Question[];
  teacherBranding?: TeacherBranding;
  isOnlineExam?: boolean;
  onlineRoomCode?: string;
  allowAnswerReview?: boolean;
  autoSubmittedReason?: string;
}

export interface SavedOnlineExamDraft {
  roomCode: string;
  participantId: string;
  studentInfo: StudentInfo;
  config: ExamConfig;
  questions: Question[];
  answers: Record<string, StudentAnswer>;
  flagged: Record<string, boolean>;
  currentIndex: number;
  violationCount: number;
  violationLogs: ViolationLog[];
  startedAtMs: number;
  durationSeconds: number;
  roomCloseAtMs?: number;
  updatedAtMs: number;
}

export interface StudyGuideTheoryItem {
  chapterTitle: string;
  lessonTitle: string;
  summary: string;
  keyFormulas: { name: string; formula: string; note: string }[];
  keyPoints?: string[];
  diagramType?: DiagramType;
  diagramSvgHtml?: string;
}

export interface StudyGuideSgkItem {
  chapterTitle: string;
  lessonTitle: string;
  number: string;
  question: string;
  solution: string;
  difficulty: Difficulty;
  diagramType?: DiagramType;
}

export interface StudyGuideDocumentData {
  title: string;
  scopeLabel: string;
  schoolName: string;
  department?: string;
  teacherName: string;
  address?: string;
  assignmentNote: string;
  includeTheory: boolean;
  includeAnswers: boolean;
  theoryItems: StudyGuideTheoryItem[];
  sgkExercises: StudyGuideSgkItem[];
  mcqQuestions: Question[];
  tfQuestions: Question[];
  shortQuestions: Question[];
  essayQuestions: Question[];
}

