import {
  BRUSH_TYPE_OPTIONS,
  CARE_INSTITUTION_OPTIONS,
  CARE_METHOD_OPTIONS,
  CHRONIC_CONDITION_OPTIONS,
  HAIR_CONDITION_OPTIONS,
  HAIR_LOSS_DURATION_OPTIONS,
  HAIR_TYPE_OPTIONS,
  MEDICAL_LEFT_ITEMS,
  MEDICAL_RIGHT_CHECK_ITEMS,
  SCALP_PROBLEM_OPTIONS,
  SHAMPOO_TIME_OPTIONS,
  SLEEP_STATE_OPTIONS,
  STYLING_PRODUCT_OPTIONS,
  VISIT_PATH_OPTIONS,
  createEmptyChart,
} from './chartSchema.ts';
import type { ConsultationFormData, Gender } from './chartSchema.ts';

const MAX_SHORT_TEXT = 120;
const MAX_LONG_TEXT = 400;
const MAX_SIGNATURE_BYTES = 500_000;
const PNG_DATA_URL_PREFIX = 'data:image/png;base64,';

function cleanString(value: unknown, maxLen: number = MAX_SHORT_TEXT): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanBoolean(value: unknown): boolean {
  return value === true;
}

function cleanTriState(value: unknown): '' | 'yes' | 'no' {
  if (value === 'yes' || value === 'no') return value;
  return '';
}

function cleanEnumArray(value: unknown, allowed: readonly string[]): string[] {
  if (!Array.isArray(value)) return [];
  const allowedSet = new Set(allowed);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item === 'string' && allowedSet.has(item) && !seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

export function isValidSignatureDataUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  if (value === '') return true;
  if (!value.startsWith(PNG_DATA_URL_PREFIX)) return false;
  if (value.length > MAX_SIGNATURE_BYTES) return false;
  const base64Part = value.slice(PNG_DATA_URL_PREFIX.length);
  return base64Part.length > 20 && /^[A-Za-z0-9+/=]+$/.test(base64Part);
}

function cleanSignature(value: unknown): string {
  if (typeof value !== 'string' || value === '') return '';
  return isValidSignatureDataUrl(value) ? value : '';
}

export function sanitizeConsultationData(raw: unknown): ConsultationFormData {
  const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const gender: Gender = input.gender === 'man' ? 'man' : 'woman';
  const base = createEmptyChart(gender);

  const consentAgreed =
    input.consentAgreed === true
      ? true
      : input.consentAgreed === false
        ? false
        : null;

  const menstruationStatus =
    input.menstruationStatus === 'regular' ||
    input.menstruationStatus === 'irregular' ||
    input.menstruationStatus === 'menopause'
      ? input.menstruationStatus
      : '';

  const paymentMethod =
    input.paymentMethod === '현금' || input.paymentMethod === '카드'
      ? input.paymentMethod
      : '';

  return {
    ...base,
    gender,

    consentAgreed,
    consentYear: cleanString(input.consentYear, 4),
    consentMonth: cleanString(input.consentMonth, 2),
    consentDay: cleanString(input.consentDay, 2),
    consentName: cleanString(input.consentName, 80),
    consentSignature: cleanSignature(input.consentSignature),

    name: cleanString(input.name, 80),
    birthDate: cleanString(input.birthDate, 40),
    occupation: cleanString(input.occupation, 80),
    phone: cleanString(input.phone, 40),
    address: cleanString(input.address, MAX_LONG_TEXT),
    email: cleanString(input.email, 160),

    visitPaths: cleanEnumArray(input.visitPaths, VISIT_PATH_OPTIONS),
    visitPathOther: cleanString(input.visitPathOther, 120),

    height: cleanString(input.height, 20),
    weight: cleanString(input.weight, 20),
    alcohol: cleanTriState(input.alcohol),
    alcoholPerWeek: cleanString(input.alcoholPerWeek, 40),
    smoking: cleanTriState(input.smoking),
    smokingPerDay: cleanString(input.smokingPerDay, 40),
    sleepState: cleanEnumArray(input.sleepState, SLEEP_STATE_OPTIONS),
    sleepHours: cleanString(input.sleepHours, 20),

    // Woman-only fields are cleared when gender === 'man'
    maritalStatus: gender === 'woman' ? cleanTriState(input.maritalStatus) : '',
    childbirthStatus: gender === 'woman' ? cleanTriState(input.childbirthStatus) : '',
    menstruationStatus: gender === 'woman' ? menstruationStatus : '',
    menstruationCycleDays: gender === 'woman' ? cleanString(input.menstruationCycleDays, 20) : '',
    contraceptiveStatus: gender === 'woman' ? cleanTriState(input.contraceptiveStatus) : '',

    hairLossDuration: cleanEnumArray(input.hairLossDuration, HAIR_LOSS_DURATION_OPTIONS),
    careExperience: cleanTriState(input.careExperience),
    careExperienceDetail: cleanString(input.careExperienceDetail, 120),
    medicationUse: cleanTriState(input.medicationUse),
    medicationUseDetail: cleanString(input.medicationUseDetail, 120),
    careInstitution: cleanEnumArray(input.careInstitution, CARE_INSTITUTION_OPTIONS),
    careMethods: cleanEnumArray(input.careMethods, CARE_METHOD_OPTIONS),
    careMethodOther: cleanString(input.careMethodOther, 120),
    careDurationMonths: cleanString(input.careDurationMonths, 20),
    scalpProblems: cleanEnumArray(input.scalpProblems, SCALP_PROBLEM_OPTIONS),
    scalpProblemOther: cleanString(input.scalpProblemOther, 120),
    hairType: cleanEnumArray(input.hairType, HAIR_TYPE_OPTIONS),
    hairConditions: cleanEnumArray(input.hairConditions, HAIR_CONDITION_OPTIONS),

    medicalLeft: cleanEnumArray(input.medicalLeft, MEDICAL_LEFT_ITEMS),
    familyThinningPaternal: cleanBoolean(input.familyThinningPaternal),
    familyThinningMaternal: cleanBoolean(input.familyThinningMaternal),
    medicalRight: cleanEnumArray(input.medicalRight, MEDICAL_RIGHT_CHECK_ITEMS),
    hasAllergy: cleanBoolean(input.hasAllergy),
    allergyDetail: cleanString(input.allergyDetail, 160),
    chronicConditions: cleanEnumArray(input.chronicConditions, CHRONIC_CONDITION_OPTIONS),
    chronicConditionOther: cleanString(input.chronicConditionOther, 120),
    hasLongTermMedication: cleanBoolean(input.hasLongTermMedication),
    hasRecentSurgery: cleanBoolean(input.hasRecentSurgery),

    currentShampoo: cleanString(input.currentShampoo, 160),
    shampooFrequency: cleanString(input.shampooFrequency, 20),
    shampooTimes: cleanEnumArray(input.shampooTimes, SHAMPOO_TIME_OPTIONS),
    stylingProducts: cleanEnumArray(input.stylingProducts, STYLING_PRODUCT_OPTIONS),
    brushTypes: cleanEnumArray(input.brushTypes, BRUSH_TYPE_OPTIONS),
    brushFrequency: cleanString(input.brushFrequency, 20),
    permDye: cleanTriState(input.permDye),
    permDyeMonths: cleanString(input.permDyeMonths, 20),

    programName: cleanString(input.programName, 160),
    totalSessions: cleanString(input.totalSessions, 20),
    programPrice: cleanString(input.programPrice, 40),
    paymentMethod,
    installmentMonths: cleanString(input.installmentMonths, 20),
    paymentYear: cleanString(input.paymentYear, 4),
    paymentMonth: cleanString(input.paymentMonth, 2),
    paymentDay: cleanString(input.paymentDay, 2),
    startYear: cleanString(input.startYear, 4),
    startMonth: cleanString(input.startMonth, 2),
    startDay: cleanString(input.startDay, 2),
    expirySessions: cleanString(input.expirySessions, 20),
    expiryYear: cleanString(input.expiryYear, 4),
    expiryMonth: cleanString(input.expiryMonth, 2),
    expiryDay: cleanString(input.expiryDay, 2),
    nonMemberPrice: cleanString(input.nonMemberPrice, 40),
    memberPrice: cleanString(input.memberPrice, 40),
    signYear: cleanString(input.signYear, 4),
    signMonth: cleanString(input.signMonth, 2),
    signDay: cleanString(input.signDay, 2),
    signName: cleanString(input.signName, 80),
    paymentSignature: cleanSignature(input.paymentSignature),
  };
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  data: ConsultationFormData;
}

export function validateConsultationForSubmit(
  raw: unknown,
  options: { requireSignature?: boolean } = {}
): ValidationResult {
  const { requireSignature = true } = options;
  const data = sanitizeConsultationData(raw);
  const errors: Record<string, string> = {};

  if (data.consentAgreed !== true) {
    errors.consentAgreed = '개인정보 수집·이용에 동의해 주셔야 제출할 수 있습니다.';
  }
  if (!data.name) {
    errors.name = '성명을 입력해 주세요.';
  }
  if (!data.phone) {
    errors.phone = '연락처를 입력해 주세요.';
  }
  if (requireSignature && !data.consentSignature) {
    errors.consentSignature = '개인정보 수집·이용 동의서 서명을 완료해 주세요.';
  }

  // Raw invalid signature guard (non-empty but failed PNG validation)
  const rawObj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  if (
    typeof rawObj.consentSignature === 'string' &&
    rawObj.consentSignature !== '' &&
    !isValidSignatureDataUrl(rawObj.consentSignature)
  ) {
    errors.consentSignature = '유효하지 않은 서명 형식입니다. 다시 서명해 주세요.';
  }
  if (
    typeof rawObj.paymentSignature === 'string' &&
    rawObj.paymentSignature !== '' &&
    !isValidSignatureDataUrl(rawObj.paymentSignature)
  ) {
    errors.paymentSignature = '유효하지 않은 결제 서명 형식입니다. 다시 서명해 주세요.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}

export function formatKoreanDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function formatConsultationSearchMatch(name: string, query: string): boolean {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return true;
  return name.toLowerCase().includes(normalizedQuery);
}
