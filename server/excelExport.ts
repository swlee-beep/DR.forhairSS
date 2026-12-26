import ExcelJS from 'exceljs';
import type { ConsultationFormData, ConsultationRecord } from '../src/shared/chartSchema.ts';
import { formatKoreanDateTime } from '../src/shared/validation.ts';

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection by prefixing risky leading characters
 * with an apostrophe so Excel always treats user input as literal text.
 */
export function sanitizeExcelText(value: string): string {
  if (!value) return '';
  return FORMULA_PREFIX_REGEX.test(value) ? `'${value}` : value;
}

function formatTriState(value: '' | 'yes' | 'no', yesExtra: string = ''): string {
  if (value === 'yes') return yesExtra ? `Yes (${yesExtra})` : 'Yes';
  if (value === 'no') return 'No';
  return '';
}

function formatDateParts(year: string, month: string, day: string): string {
  if (!year && !month && !day) return '';
  const yy = year ? `20${year.padStart(2, '0')}` : '20__';
  const mm = month ? month.padStart(2, '0') : '__';
  const dd = day ? day.padStart(2, '0') : '__';
  return `${yy}-${mm}-${dd}`;
}

function formatMenstruation(data: ConsultationFormData): string {
  if (data.gender !== 'woman') return '';
  if (data.menstruationStatus === 'regular') {
    return data.menstruationCycleDays ? `매월 ${data.menstruationCycleDays}일` : '매월';
  }
  if (data.menstruationStatus === 'irregular') return '불규칙';
  if (data.menstruationStatus === 'menopause') return '폐경';
  return '';
}

function formatFamilyThinning(data: ConsultationFormData): string {
  const parts: string[] = [];
  if (data.familyThinningPaternal) parts.push('부계');
  if (data.familyThinningMaternal) parts.push('모계');
  return parts.join(', ');
}

function formatChronicConditions(data: ConsultationFormData): string {
  const items = data.chronicConditions.map((item) =>
    item === '기타' && data.chronicConditionOther
      ? `기타(${data.chronicConditionOther})`
      : item
  );
  return items.join(', ');
}

function formatListWithOther(list: string[], otherValue: string): string {
  return list
    .map((item) => (item === '기타' && otherValue ? `기타(${otherValue})` : item))
    .join(', ');
}

export interface ExcelColumnDef {
  key: string;
  header: string;
  width: number;
  getValue: (record: ConsultationRecord) => string;
}

export const EXPORT_COLUMNS: ExcelColumnDef[] = [
  { key: 'id', header: '차트번호', width: 10, getValue: (r) => String(r.id) },
  { key: 'createdAt', header: '작성일시', width: 18, getValue: (r) => formatKoreanDateTime(r.createdAt) },
  { key: 'updatedAt', header: '최근수정일시', width: 18, getValue: (r) => formatKoreanDateTime(r.updatedAt) },
  { key: 'gender', header: '구분', width: 8, getValue: (r) => (r.data.gender === 'woman' ? '여성' : '남성') },

  // 1. 개인정보 수집·이용·제공 동의서
  {
    key: 'consentAgreed',
    header: '개인정보동의',
    width: 13,
    getValue: (r) =>
      r.data.consentAgreed === true
        ? '동의'
        : r.data.consentAgreed === false
          ? '미동의'
          : '',
  },
  {
    key: 'consentDate',
    header: '동의일자',
    width: 13,
    getValue: (r) => formatDateParts(r.data.consentYear, r.data.consentMonth, r.data.consentDay),
  },
  { key: 'consentName', header: '동의서성명', width: 12, getValue: (r) => r.data.consentName },
  { key: 'consentSigned', header: '동의서명여부', width: 13, getValue: (r) => (r.data.consentSignature ? '서명완료' : '미서명') },

  // 2. 기초 인적 사항
  { key: 'name', header: '성명', width: 12, getValue: (r) => r.data.name },
  { key: 'birthDate', header: '생년월일', width: 13, getValue: (r) => r.data.birthDate },
  { key: 'occupation', header: '직업', width: 14, getValue: (r) => r.data.occupation },
  { key: 'phone', header: '연락처', width: 16, getValue: (r) => r.data.phone },
  { key: 'address', header: '주소', width: 28, getValue: (r) => r.data.address },
  { key: 'email', header: 'E-Mail', width: 24, getValue: (r) => r.data.email },

  // 3. 방문경로
  {
    key: 'visitPaths',
    header: '방문경로',
    width: 22,
    getValue: (r) => formatListWithOther(r.data.visitPaths, r.data.visitPathOther),
  },

  // 4. 생활 건강 사항
  { key: 'height', header: '신장(cm)', width: 10, getValue: (r) => r.data.height },
  { key: 'weight', header: '체중(kg)', width: 10, getValue: (r) => r.data.weight },
  {
    key: 'alcohol',
    header: '음주',
    width: 16,
    getValue: (r) =>
      formatTriState(
        r.data.alcohol,
        r.data.alcoholPerWeek ? `${r.data.alcoholPerWeek} / 1주` : ''
      ),
  },
  {
    key: 'smoking',
    header: '흡연',
    width: 16,
    getValue: (r) =>
      formatTriState(
        r.data.smoking,
        r.data.smokingPerDay ? `${r.data.smokingPerDay}갑 / 1일` : ''
      ),
  },
  {
    key: 'sleepState',
    header: '수면상태',
    width: 20,
    getValue: (r) => {
      const states = r.data.sleepState.join(', ');
      if (r.data.sleepHours) {
        return states ? `${states} (평균 ${r.data.sleepHours}시간)` : `평균 ${r.data.sleepHours}시간`;
      }
      return states;
    },
  },
  // 여성 전용 항목
  {
    key: 'maritalStatus',
    header: '결혼여부(여)',
    width: 12,
    getValue: (r) => (r.data.gender === 'woman' ? formatTriState(r.data.maritalStatus) : ''),
  },
  {
    key: 'childbirthStatus',
    header: '출산여부(여)',
    width: 12,
    getValue: (r) => (r.data.gender === 'woman' ? formatTriState(r.data.childbirthStatus) : ''),
  },
  {
    key: 'menstruationStatus',
    header: '생리여부(여)',
    width: 14,
    getValue: (r) => formatMenstruation(r.data),
  },
  {
    key: 'contraceptiveStatus',
    header: '피임약복용(여)',
    width: 14,
    getValue: (r) => (r.data.gender === 'woman' ? formatTriState(r.data.contraceptiveStatus) : ''),
  },

  // 5. 모발 건강 사항
  { key: 'hairLossDuration', header: '탈모진행시기', width: 16, getValue: (r) => r.data.hairLossDuration.join(', ') },
  {
    key: 'careExperience',
    header: '관리경험',
    width: 20,
    getValue: (r) => formatTriState(r.data.careExperience, r.data.careExperienceDetail),
  },
  {
    key: 'medicationUse',
    header: '약물사용여부',
    width: 22,
    getValue: (r) => formatTriState(r.data.medicationUse, r.data.medicationUseDetail),
  },
  { key: 'careInstitution', header: '관리기관', width: 16, getValue: (r) => r.data.careInstitution.join(', ') },
  {
    key: 'careMethods',
    header: '관리방법',
    width: 22,
    getValue: (r) => formatListWithOther(r.data.careMethods, r.data.careMethodOther),
  },
  { key: 'careDurationMonths', header: '관리기간(개월)', width: 14, getValue: (r) => r.data.careDurationMonths },
  {
    key: 'scalpProblems',
    header: '두피문제점',
    width: 22,
    getValue: (r) => formatListWithOther(r.data.scalpProblems, r.data.scalpProblemOther),
  },
  { key: 'hairType', header: '모발상태', width: 14, getValue: (r) => r.data.hairType.join(', ') },
  { key: 'hairConditions', header: '모발건강상태', width: 24, getValue: (r) => r.data.hairConditions.join(', ') },

  // 6. 메디컬 건강 사항
  { key: 'familyThinning', header: '가계모발가늘어짐', width: 15, getValue: (r) => formatFamilyThinning(r.data) },
  { key: 'medicalLeft', header: '메디컬건강사항(좌)', width: 38, getValue: (r) => r.data.medicalLeft.join(' / ') },
  { key: 'medicalRight', header: '메디컬건강사항(우)', width: 38, getValue: (r) => r.data.medicalRight.join(' / ') },
  {
    key: 'allergy',
    header: '알레르기질환',
    width: 20,
    getValue: (r) =>
      r.data.hasAllergy ? (r.data.allergyDetail ? `있음 (${r.data.allergyDetail})` : '있음') : '',
  },
  { key: 'chronicConditions', header: '지병/기타질환', width: 22, getValue: (r) => formatChronicConditions(r.data) },
  { key: 'longTermMed', header: '장기복용약물', width: 13, getValue: (r) => (r.data.hasLongTermMedication ? '있음' : '') },
  { key: 'recentSurgery', header: '최근큰수술', width: 12, getValue: (r) => (r.data.hasRecentSurgery ? '있음' : '') },

  // 7. 두피 모발 홈케어 사항
  { key: 'currentShampoo', header: '현재사용중샴푸', width: 20, getValue: (r) => r.data.currentShampoo },
  { key: 'shampooFrequency', header: '샴푸횟수(1일)', width: 13, getValue: (r) => r.data.shampooFrequency },
  { key: 'shampooTimes', header: '샴푸시간대', width: 12, getValue: (r) => r.data.shampooTimes.join(', ') },
  { key: 'stylingProducts', header: '스타일링제', width: 16, getValue: (r) => r.data.stylingProducts.join(', ') },
  { key: 'brushTypes', header: '브러쉬종류', width: 18, getValue: (r) => r.data.brushTypes.join(', ') },
  { key: 'brushFrequency', header: '브러쉬횟수(1일)', width: 14, getValue: (r) => r.data.brushFrequency },
  {
    key: 'permDye',
    header: '펌/염색여부',
    width: 18,
    getValue: (r) =>
      formatTriState(
        r.data.permDye,
        r.data.permDyeMonths ? `${r.data.permDyeMonths}개월 / 1회` : ''
      ),
  },

  // 8. <결제정보>
  { key: 'programName', header: '케어프로그램', width: 22, getValue: (r) => r.data.programName },
  { key: 'totalSessions', header: '총회차', width: 10, getValue: (r) => r.data.totalSessions },
  { key: 'programPrice', header: '결제금액', width: 14, getValue: (r) => r.data.programPrice },
  { key: 'paymentMethod', header: '결제수단', width: 10, getValue: (r) => r.data.paymentMethod },
  { key: 'installmentMonths', header: '할부개월', width: 10, getValue: (r) => r.data.installmentMonths },
  {
    key: 'paymentDate',
    header: '결제일',
    width: 13,
    getValue: (r) => formatDateParts(r.data.paymentYear, r.data.paymentMonth, r.data.paymentDay),
  },
  {
    key: 'startDate',
    header: '관리시작일',
    width: 13,
    getValue: (r) => formatDateParts(r.data.startYear, r.data.startMonth, r.data.startDay),
  },
  { key: 'expirySessions', header: '약속회차', width: 10, getValue: (r) => r.data.expirySessions },
  {
    key: 'expiryDate',
    header: '사용기한',
    width: 13,
    getValue: (r) => formatDateParts(r.data.expiryYear, r.data.expiryMonth, r.data.expiryDay),
  },
  { key: 'nonMemberPrice', header: '비회원가', width: 13, getValue: (r) => r.data.nonMemberPrice },
  { key: 'memberPrice', header: '회원가', width: 13, getValue: (r) => r.data.memberPrice },
  {
    key: 'signDate',
    header: '결제확인일',
    width: 13,
    getValue: (r) => formatDateParts(r.data.signYear, r.data.signMonth, r.data.signDay),
  },
  { key: 'signName', header: '결제확인성명', width: 13, getValue: (r) => r.data.signName },
  { key: 'paymentSigned', header: '결제서명여부', width: 13, getValue: (r) => (r.data.paymentSignature ? '서명완료' : '미서명') },
];

export function buildRowValues(record: ConsultationRecord): string[] {
  return EXPORT_COLUMNS.map((col) => sanitizeExcelText(col.getValue(record)));
}

export async function buildConsultationWorkbook(
  records: ConsultationRecord[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Dr.FORHAIR 성신여대점';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('상담차트목록', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = EXPORT_COLUMNS.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width,
    style: { numFmt: '@' }, // keep phone numbers/dates strictly as text
  }));

  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E4486' },
    };
    cell.font = {
      name: '맑은 고딕',
      size: 10,
      bold: true,
      color: { argb: 'FFFFFFFF' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF1E4486' } },
      bottom: { style: 'medium', color: { argb: 'FF163366' } },
      left: { style: 'thin', color: { argb: 'FF3A5FA0' } },
      right: { style: 'thin', color: { argb: 'FF3A5FA0' } },
    };
  });

  records.forEach((record, index) => {
    const row = sheet.addRow(buildRowValues(record));
    row.height = 22;
    const isEven = index % 2 === 1;
    row.eachCell((cell) => {
      if (isEven) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF7F8FA' },
        };
      }
      cell.font = {
        name: '맑은 고딕',
        size: 10,
        color: { argb: 'FF1D2228' },
      };
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FFDFE3E8' } },
        right: { style: 'thin', color: { argb: 'FFECEFF3' } },
      };
      cell.numFmt = '@';
    });
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, records.length + 1), column: EXPORT_COLUMNS.length },
  };

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
