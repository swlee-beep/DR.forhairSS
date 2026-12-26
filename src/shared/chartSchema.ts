export type Gender = 'man' | 'woman';

export const VISIT_PATH_OPTIONS = [
  '간판',
  '인터넷',
  'SNS',
  '전단지',
  '블로그',
  '현수막',
  '소개',
  '기타',
] as const;

export const SLEEP_STATE_OPTIONS = ['규칙', '불규칙', '불면증'] as const;

export const HAIR_LOSS_DURATION_OPTIONS = ['6개월', '3년', '5년', '5년이상'] as const;

export const CARE_INSTITUTION_OPTIONS = ['병원', '센터', '미용실', '기타'] as const;

export const CARE_METHOD_OPTIONS = [
  '수술',
  '주사',
  '한약',
  '관리',
  '약물',
  '가발',
  '기타',
] as const;

export const SCALP_PROBLEM_OPTIONS = [
  '비듬',
  '염증',
  '가려움',
  '악취',
  '홍반',
  '기타',
] as const;

export const HAIR_TYPE_OPTIONS = ['곱슬모', '반곱슬모', '직모'] as const;

export const HAIR_CONDITION_OPTIONS = [
  '건조한 모발',
  '끊어지는 모발',
  '갈라지는 모발',
  '탄력저하 모발',
  '웨이브',
  '백모',
] as const;

export const MEDICAL_LEFT_ITEMS = [
  '가계에 모발이 가는 사람이 있다.',
  '두상에 땀이 많이 나는 편이다.',
  '손발이 항상 차고 아랫배가 냉하다.',
  '손발이 저린 증상이 있다.',
  '편두통이 종종 있다.',
  '어깨가 무겁고 목 부위가 뻐근하다.',
  '스트레스를 자주 받는 편이다.',
  '평소 성격이 예민한 편이다.',
  '우울증, 자궁질환과 관련해 약물 및 치료를 받은 적이 있다.',
  '성격이 급한 편이다.',
  '수면도중 자주 잠에서 깬다.',
] as const;

export const MEDICAL_RIGHT_CHECK_ITEMS = [
  '식후 소화가 잘 안되는 편이다.',
  '인스턴트 식품 및 외식이 잦은 편이다.',
  '식사 시간이 불규칙적이다.',
  '최근 다이어트경험 혹은 관련약물 복용 경험이 있다.',
  '피부가 거칠고 건조한 편이다.',
  '두피에 기름이 많이 끼는 편이다.',
  '두피가 가렵거나 염증이 있다.',
] as const;

export const CHRONIC_CONDITION_OPTIONS = [
  '갑상선',
  '간기능',
  '당뇨병',
  '고혈압',
  '기타',
] as const;

export const SHAMPOO_TIME_OPTIONS = ['아침', '저녁'] as const;

export const STYLING_PRODUCT_OPTIONS = ['젤', '스프레이', '무스', '기타'] as const;

export const BRUSH_TYPE_OPTIONS = [
  '나무재질',
  '플라스틱 재질',
  '알루미늄 재질',
  '돈모재질',
] as const;

export interface ConsultationFormData {
  gender: Gender;

  // 1. 개인정보 수집 , 이용 , 제공 동의서
  consentAgreed: boolean | null;
  consentYear: string;
  consentMonth: string;
  consentDay: string;
  consentName: string;
  consentSignature: string;

  // 2. 기초 인적 사항
  name: string;
  birthDate: string;
  occupation: string;
  phone: string;
  address: string;
  email: string;

  // 3. 방문경로
  visitPaths: string[];
  visitPathOther: string;

  // 4. 생활 건강 사항
  height: string;
  weight: string;
  alcohol: '' | 'yes' | 'no';
  alcoholPerWeek: string;
  smoking: '' | 'yes' | 'no';
  smokingPerDay: string;
  sleepState: string[];
  sleepHours: string;

  // 4-W. 여성 전용 항목 (첨부 PDF 2페이지 Woman 차트 전용)
  maritalStatus: '' | 'yes' | 'no';
  childbirthStatus: '' | 'yes' | 'no';
  menstruationStatus: '' | 'regular' | 'irregular' | 'menopause';
  menstruationCycleDays: string;
  contraceptiveStatus: '' | 'yes' | 'no';

  // 5. 모발 건강 사항
  hairLossDuration: string[];
  careExperience: '' | 'yes' | 'no';
  careExperienceDetail: string;
  medicationUse: '' | 'yes' | 'no';
  medicationUseDetail: string;
  careInstitution: string[];
  careMethods: string[];
  careMethodOther: string;
  careDurationMonths: string;
  scalpProblems: string[];
  scalpProblemOther: string;
  hairType: string[];
  hairConditions: string[];

  // 6. 메디컬 건강 사항
  medicalLeft: string[];
  familyThinningPaternal: boolean;
  familyThinningMaternal: boolean;
  medicalRight: string[];
  hasAllergy: boolean;
  allergyDetail: string;
  chronicConditions: string[];
  chronicConditionOther: string;
  hasLongTermMedication: boolean;
  hasRecentSurgery: boolean;

  // 7. 두피 모발 홈케어 사항
  currentShampoo: string;
  shampooFrequency: string;
  shampooTimes: string[];
  stylingProducts: string[];
  brushTypes: string[];
  brushFrequency: string;
  permDye: '' | 'yes' | 'no';
  permDyeMonths: string;

  // 8. <결제정보>
  programName: string;
  totalSessions: string;
  programPrice: string;
  paymentMethod: '' | '현금' | '카드';
  installmentMonths: string;
  paymentYear: string;
  paymentMonth: string;
  paymentDay: string;
  startYear: string;
  startMonth: string;
  startDay: string;
  expirySessions: string;
  expiryYear: string;
  expiryMonth: string;
  expiryDay: string;
  nonMemberPrice: string;
  memberPrice: string;
  signYear: string;
  signMonth: string;
  signDay: string;
  signName: string;
  paymentSignature: string;
}

export interface ConsultationRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  data: ConsultationFormData;
}

export interface ConsultationSummary {
  id: string;
  name: string;
  gender: Gender;
  phone: string;
  birthDate: string;
  consentAgreed: boolean;
  programName: string;
  visitPaths: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminStatusResponse {
  mode: 'env' | 'configured' | 'setup_required';
}

export interface PaginatedConsultationsResponse {
  items: ConsultationSummary[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}

export function getTodayDateParts(date: Date = new Date()): {
  year: string;
  month: string;
  day: string;
} {
  return {
    year: String(date.getFullYear()).slice(-2),
    month: String(date.getMonth() + 1).padStart(2, '0'),
    day: String(date.getDate()).padStart(2, '0'),
  };
}

export function createEmptyChart(gender: Gender = 'woman', date: Date = new Date()): ConsultationFormData {
  const { year, month, day } = getTodayDateParts(date);
  return {
    gender,

    consentAgreed: null,
    consentYear: year,
    consentMonth: month,
    consentDay: day,
    consentName: '',
    consentSignature: '',

    name: '',
    birthDate: '',
    occupation: '',
    phone: '',
    address: '',
    email: '',

    visitPaths: [],
    visitPathOther: '',

    height: '',
    weight: '',
    alcohol: '',
    alcoholPerWeek: '',
    smoking: '',
    smokingPerDay: '',
    sleepState: [],
    sleepHours: '',

    maritalStatus: '',
    childbirthStatus: '',
    menstruationStatus: '',
    menstruationCycleDays: '',
    contraceptiveStatus: '',

    hairLossDuration: [],
    careExperience: '',
    careExperienceDetail: '',
    medicationUse: '',
    medicationUseDetail: '',
    careInstitution: [],
    careMethods: [],
    careMethodOther: '',
    careDurationMonths: '',
    scalpProblems: [],
    scalpProblemOther: '',
    hairType: [],
    hairConditions: [],

    medicalLeft: [],
    familyThinningPaternal: false,
    familyThinningMaternal: false,
    medicalRight: [],
    hasAllergy: false,
    allergyDetail: '',
    chronicConditions: [],
    chronicConditionOther: '',
    hasLongTermMedication: false,
    hasRecentSurgery: false,

    currentShampoo: '',
    shampooFrequency: '',
    shampooTimes: [],
    stylingProducts: [],
    brushTypes: [],
    brushFrequency: '',
    permDye: '',
    permDyeMonths: '',

    programName: '',
    totalSessions: '',
    programPrice: '',
    paymentMethod: '',
    installmentMonths: '',
    paymentYear: '',
    paymentMonth: '',
    paymentDay: '',
    startYear: '',
    startMonth: '',
    startDay: '',
    expirySessions: '',
    expiryYear: '',
    expiryMonth: '',
    expiryDay: '',
    nonMemberPrice: '',
    memberPrice: '',
    signYear: '',
    signMonth: '',
    signDay: '',
    signName: '',
    paymentSignature: '',
  };
}
