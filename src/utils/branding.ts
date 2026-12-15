export interface TeacherBranding {
  uid?: string;
  displayName: string;
  schoolName: string;
  department: string;
  address: string;
  isPersonalized: boolean;
}

export const SYSTEM_BRAND_NAME = 'Hệ thống Kiến thức & Ôn luyện Toán 9';
export const SYSTEM_SUBTITLE = 'Chương trình GDPT 2018 · Toán lớp 9';

export const DEFAULT_SYSTEM_BRANDING: TeacherBranding = {
  displayName: SYSTEM_BRAND_NAME,
  schoolName: '',
  department: '',
  address: '',
  isPersonalized: false,
};

export function normalizeTeacherBranding(
  raw?: Partial<TeacherBranding> | null
): TeacherBranding {
  if (!raw) return DEFAULT_SYSTEM_BRANDING;
  const displayName = (raw.displayName || '').trim();
  const schoolName = (raw.schoolName || '').trim();
  const department = (raw.department || '').trim();
  const address = (raw.address || '').trim();
  const hasPersonalFlag =
    raw.isPersonalized === true ||
    Boolean(displayName && displayName !== SYSTEM_BRAND_NAME);

  if (!hasPersonalFlag || !displayName) {
    return DEFAULT_SYSTEM_BRANDING;
  }

  return {
    uid: raw.uid,
    displayName,
    schoolName,
    department,
    address,
    isPersonalized: true,
  };
}

export function getDocumentHeaderLines(branding?: Partial<TeacherBranding> | null): {
  topAgencyLine: string;
  schoolLine: string;
  teacherLine: string;
  footerAuthor: string;
  isPersonalized: boolean;
} {
  const b = normalizeTeacherBranding(branding);
  if (!b.isPersonalized) {
    return {
      topAgencyLine: 'CHƯƠNG TRÌNH GDPT 2018',
      schoolLine: SYSTEM_BRAND_NAME.toUpperCase(),
      teacherLine: 'Tài liệu ôn luyện & kiểm tra Toán 9',
      footerAuthor: SYSTEM_BRAND_NAME,
      isPersonalized: false,
    };
  }

  const topAgencyLine = b.address
    ? b.address.toUpperCase()
    : b.department
      ? b.department.toUpperCase()
      : 'BỘ MÔN TOÁN 9';

  const schoolLine = b.schoolName
    ? b.schoolName.toUpperCase()
    : b.department
      ? b.department.toUpperCase()
      : SYSTEM_BRAND_NAME.toUpperCase();

  const teacherLine = b.department
    ? `${b.department} — ${b.displayName}`
    : `Giáo viên: ${b.displayName}`;

  const footerAuthor = b.schoolName ? `${b.displayName} — ${b.schoolName}` : b.displayName;

  return {
    topAgencyLine,
    schoolLine,
    teacherLine,
    footerAuthor,
    isPersonalized: true,
  };
}
