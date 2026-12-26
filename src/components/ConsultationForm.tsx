import type { FormEvent, ReactNode } from 'react';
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
} from '../shared/chartSchema.ts';
import type { ConsultationFormData, Gender } from '../shared/chartSchema.ts';
import { SignaturePad } from './SignaturePad.tsx';
import { Check, Loader2 } from 'lucide-react';

interface ConsultationFormProps {
  value: ConsultationFormData;
  onChange: (next: ConsultationFormData) => void;
  onSubmit: (event: FormEvent) => void;
  errors?: Record<string, string>;
  submitError?: string;
  isSubmitting?: boolean;
  mode: 'customer' | 'admin';
  onCancel?: () => void;
}

function toggleArrayItem(items: string[], target: string): string[] {
  return items.includes(target) ? items.filter((item) => item !== target) : [...items, target];
}

function SectionHeading({
  title,
  id,
}: {
  title: string;
  id?: string;
}) {
  return (
    <div id={id} className="border-b-2 border-ink pb-2 mb-5">
      <h2 className="text-base sm:text-lg font-bold text-ink tracking-tight">{title}</h2>
    </div>
  );
}

function CheckboxChip({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onToggle}
      className={`inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors text-left ${
        checked
          ? 'border-brand bg-brand-soft text-brand-dark'
          : 'border-line bg-white text-ink-secondary hover:border-line-strong hover:text-ink'
      }`}
    >
      <span
        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
          checked ? 'bg-brand border-brand text-white' : 'border-line-strong bg-white'
        }`}
        aria-hidden="true"
      >
        {checked && <Check className="w-3 h-3 stroke-[3]" />}
      </span>
      <span className="leading-snug">{label}</span>
    </button>
  );
}

function RadioOption({
  checked,
  label,
  onSelect,
}: {
  checked: boolean;
  label: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={`inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
        checked
          ? 'border-brand bg-brand-soft text-brand-dark'
          : 'border-line bg-white text-ink-secondary hover:border-line-strong hover:text-ink'
      }`}
    >
      <span
        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
          checked ? 'border-brand' : 'border-line-strong'
        }`}
        aria-hidden="true"
      >
        {checked && <span className="w-2 h-2 rounded-full bg-brand" />}
      </span>
      <span>{label}</span>
    </button>
  );
}

function FieldRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] gap-2 md:gap-4 py-3.5 border-b border-line last:border-b-0 items-start md:items-center">
      <div className="text-sm font-semibold text-ink md:pt-0">{label}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const inputBase =
  'w-full min-h-[42px] px-3 py-2 rounded-lg border border-line-strong bg-white text-sm text-ink placeholder:text-ink-muted focus:border-brand transition-colors';

const inlineInput =
  'min-h-[38px] px-2.5 py-1.5 rounded-lg border border-line-strong bg-white text-sm text-ink placeholder:text-ink-muted focus:border-brand transition-colors';

export function ConsultationForm({
  value,
  onChange,
  onSubmit,
  errors = {},
  submitError,
  isSubmitting = false,
  mode,
  onCancel,
}: ConsultationFormProps) {
  function update<K extends keyof ConsultationFormData>(key: K, fieldValue: ConsultationFormData[K]) {
    const next: ConsultationFormData = { ...value, [key]: fieldValue };
    if (key === 'name' && typeof fieldValue === 'string' && (!value.consentName || value.consentName === value.name)) {
      next.consentName = fieldValue;
    }
    onChange(next);
  }

  function handleGenderChange(gender: Gender) {
    if (value.gender === gender) return;
    if (gender === 'man') {
      onChange({
        ...value,
        gender,
        maritalStatus: '',
        childbirthStatus: '',
        menstruationStatus: '',
        menstruationCycleDays: '',
        contraceptiveStatus: '',
      });
    } else {
      onChange({ ...value, gender });
    }
  }

  const isWoman = value.gender === 'woman';

  return (
    <form onSubmit={onSubmit} noValidate className="bg-surface border border-line rounded-2xl overflow-hidden">
      {/* Chart Title & Gender Switch (Matches PDF "Consultation Chart  Man / Woman") */}
      <div className="px-5 py-6 sm:px-8 sm:py-7 border-b border-line bg-white">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
              Consultation Chart
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary leading-relaxed">
              아래 항목은 고객님의 두피 모발 건강체크를 위한 것으로 성실한 답변 부탁드립니다. 기타 궁금 사항은 직원에게 문의주세요
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="차트 구분 선택"
            className="inline-flex items-center p-1 rounded-xl bg-canvas border border-line shrink-0 self-start sm:self-auto"
          >
            <button
              type="button"
              role="radio"
              aria-checked={value.gender === 'man'}
              onClick={() => handleGenderChange('man')}
              className={`min-h-[40px] px-5 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                value.gender === 'man'
                  ? 'bg-brand text-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Man (남성)
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={value.gender === 'woman'}
              onClick={() => handleGenderChange('woman')}
              className={`min-h-[40px] px-5 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                value.gender === 'woman'
                  ? 'bg-brand text-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Woman (여성)
            </button>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-8 space-y-10">
        {/* 1. 개인정보 수집 , 이용 , 제공 동의서 */}
        <section aria-labelledby="section-consent">
          <div className="rounded-xl overflow-hidden border border-clinic-navy/20">
            <div className="bg-clinic-navy text-white px-5 py-4 sm:px-6 sm:py-5">
              <h2 id="section-consent" className="text-base sm:text-lg font-bold tracking-tight mb-2.5">
                개인정보 수집 , 이용 , 제공 동의서
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-white/95">
                Dr.FORHAIR 의 개인정보 수집 목적은 본인 확인, 정확한 두피분석, 관리진행, 예약사항, 기타 이벤트 정보 및 휴업 등 관리와 관련된 정보 전달을 통해 양질의 서비스를 제공하기 위함입니다.
              </p>
            </div>

            <div className="bg-clinic-navy-soft text-clinic-navy px-5 py-2.5 sm:px-6 text-xs sm:text-sm font-semibold border-y border-clinic-navy/15">
              개인정보 수집항목으로는 성명, 성별, 생년월일, E-Mail, 주소, 직업, 연락처, 결혼유무, 방문경로, 생활, 모발, 메디컬 건강사항, 홈케어 사항 등이 있습니다.
            </div>

            <div className="bg-clinic-navy text-white px-5 py-4 sm:px-6 text-xs sm:text-sm leading-relaxed">
              위 수집 항목은 개인정보 보호법에 의거 법률로 정한 목적 외 다른 어떠한 목적으로도 사용되지 않으며, 내부규정에 의해 서비스 종료 시점으로부터 6개월간 보관 후 폐기 처분합니다. 서비스 이용자는 개인정보 수집 동의서를 거부할 수 있으며, 이 경우 관리센터 이용에 관련된 정보를 받지 못하거나 이용에 불편을 받을 수 있습니다.
            </div>

            <div className="bg-clinic-navy-light/55 px-5 py-4 sm:px-6 border-t border-clinic-navy/15">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-semibold text-clinic-navy leading-relaxed">
                  Dr.FORHAIR 두피탈모관리센터에서 위와 같이 본인의 개인 정보를 수집, 이용하는것에 대하여
                </p>
                <div role="radiogroup" aria-label="개인정보 수집 이용 동의 여부" className="flex items-center gap-2 shrink-0">
                  <RadioOption
                    checked={value.consentAgreed === true}
                    label="동의합니다"
                    onSelect={() => update('consentAgreed', true)}
                  />
                  <RadioOption
                    checked={value.consentAgreed === false}
                    label="동의하지 않습니다"
                    onSelect={() => update('consentAgreed', false)}
                  />
                </div>
              </div>
              {errors.consentAgreed && (
                <p role="alert" className="mt-2 text-xs font-semibold text-brand">
                  {errors.consentAgreed}
                </p>
              )}
            </div>

            <div className="bg-white px-5 py-5 sm:px-6 space-y-4">
              <p className="text-xs sm:text-sm text-ink-secondary">
                본인은 개인정보 수집, 이용 또는 제공에 관한 본 동의서의 내용을 완벽하게 이해했고, 기재하였음을 확인합니다.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div className="flex flex-wrap items-center gap-2 text-sm text-ink">
                  <span className="font-medium">20</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    aria-label="동의서 연도"
                    value={value.consentYear}
                    onChange={(e) => update('consentYear', e.target.value)}
                    className={`${inlineInput} w-14 text-center tabular-nums`}
                  />
                  <span>년</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    aria-label="동의서 월"
                    value={value.consentMonth}
                    onChange={(e) => update('consentMonth', e.target.value)}
                    className={`${inlineInput} w-14 text-center tabular-nums`}
                  />
                  <span>월</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    aria-label="동의서 일"
                    value={value.consentDay}
                    onChange={(e) => update('consentDay', e.target.value)}
                    className={`${inlineInput} w-14 text-center tabular-nums`}
                  />
                  <span>일</span>
                </div>

                <div className="flex items-center gap-2.5">
                  <label htmlFor="consentName" className="text-sm font-medium text-ink whitespace-nowrap">
                    성명 :
                  </label>
                  <input
                    id="consentName"
                    type="text"
                    value={value.consentName}
                    onChange={(e) => update('consentName', e.target.value)}
                    placeholder="성명 입력"
                    className={inputBase}
                  />
                </div>
              </div>

              <SignaturePad
                id="consent-signature"
                label="서명 (인)"
                value={value.consentSignature}
                onChange={(sig) => update('consentSignature', sig)}
                error={errors.consentSignature}
              />
            </div>
          </div>
        </section>

        {/* 2. 기초 인적 사항 */}
        <section aria-labelledby="section-basic">
          <SectionHeading id="section-basic" title="기초 인적 사항" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <label htmlFor="field-name" className="block text-sm font-semibold text-ink mb-1.5">
                성명 <span className="text-brand">*</span>
              </label>
              <input
                id="field-name"
                type="text"
                autoComplete="name"
                value={value.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="홍길동"
                className={`${inputBase} ${errors.name ? 'border-brand' : ''}`}
              />
              {errors.name && (
                <p role="alert" className="mt-1 text-xs font-medium text-brand">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="field-birthDate" className="block text-sm font-semibold text-ink mb-1.5">
                생년월일
              </label>
              <input
                id="field-birthDate"
                type="date"
                value={value.birthDate}
                onChange={(e) => update('birthDate', e.target.value)}
                className={`${inputBase} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="field-occupation" className="block text-sm font-semibold text-ink mb-1.5">
                직업
              </label>
              <input
                id="field-occupation"
                type="text"
                value={value.occupation}
                onChange={(e) => update('occupation', e.target.value)}
                placeholder="직업 입력"
                className={inputBase}
              />
            </div>

            <div>
              <label htmlFor="field-phone" className="block text-sm font-semibold text-ink mb-1.5">
                연락처 <span className="text-brand">*</span>
              </label>
              <input
                id="field-phone"
                type="tel"
                autoComplete="tel"
                value={value.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="010-0000-0000"
                className={`${inputBase} tabular-nums ${errors.phone ? 'border-brand' : ''}`}
              />
              {errors.phone && (
                <p role="alert" className="mt-1 text-xs font-medium text-brand">
                  {errors.phone}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="field-address" className="block text-sm font-semibold text-ink mb-1.5">
                주소
              </label>
              <input
                id="field-address"
                type="text"
                autoComplete="street-address"
                value={value.address}
                onChange={(e) => update('address', e.target.value)}
                placeholder="거주지 주소 입력"
                className={inputBase}
              />
            </div>

            <div>
              <label htmlFor="field-email" className="block text-sm font-semibold text-ink mb-1.5">
                E-Mail
              </label>
              <input
                id="field-email"
                type="email"
                autoComplete="email"
                value={value.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="example@email.com"
                className={inputBase}
              />
            </div>
          </div>
        </section>

        {/* 3. 방문경로 */}
        <section aria-labelledby="section-visit-path">
          <SectionHeading id="section-visit-path" title="방문경로" />
          <div className="flex flex-wrap gap-2">
            {VISIT_PATH_OPTIONS.map((option) => (
              <CheckboxChip
                key={option}
                checked={value.visitPaths.includes(option)}
                label={option}
                onToggle={() => update('visitPaths', toggleArrayItem(value.visitPaths, option))}
              />
            ))}
          </div>
          {value.visitPaths.includes('기타') && (
            <div className="mt-3 max-w-md">
              <input
                type="text"
                aria-label="방문경로 기타 내용"
                value={value.visitPathOther}
                onChange={(e) => update('visitPathOther', e.target.value)}
                placeholder="기타 방문경로 입력"
                className={inputBase}
              />
            </div>
          )}
        </section>

        {/* 4. 생활 건강 사항 */}
        <section aria-labelledby="section-lifestyle">
          <SectionHeading id="section-lifestyle" title="생활 건강 사항" />
          <div className="divide-y divide-line border-t border-b border-line">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3.5">
              <div className="flex items-center gap-3">
                <label htmlFor="field-height" className="w-16 text-sm font-semibold text-ink shrink-0">
                  신장
                </label>
                <input
                  id="field-height"
                  type="text"
                  inputMode="decimal"
                  value={value.height}
                  onChange={(e) => update('height', e.target.value)}
                  className={`${inlineInput} w-28 tabular-nums text-right`}
                />
                <span className="text-sm text-ink-secondary">cm</span>
              </div>

              <div className="flex items-center gap-3">
                <label htmlFor="field-weight" className="w-16 text-sm font-semibold text-ink shrink-0">
                  체중
                </label>
                <input
                  id="field-weight"
                  type="text"
                  inputMode="decimal"
                  value={value.weight}
                  onChange={(e) => update('weight', e.target.value)}
                  className={`${inlineInput} w-28 tabular-nums text-right`}
                />
                <span className="text-sm text-ink-secondary">kg</span>
              </div>
            </div>

            <FieldRow label="음주">
              <div className="flex flex-wrap items-center gap-2.5">
                <RadioOption
                  checked={value.alcohol === 'yes'}
                  label="Yes"
                  onSelect={() => update('alcohol', 'yes')}
                />
                {value.alcohol === 'yes' && (
                  <div className="flex items-center gap-1.5 text-sm text-ink-secondary">
                    <input
                      type="text"
                      aria-label="음주 횟수 (1주)"
                      value={value.alcoholPerWeek}
                      onChange={(e) => update('alcoholPerWeek', e.target.value)}
                      placeholder="회"
                      className={`${inlineInput} w-20 tabular-nums text-center`}
                    />
                    <span>/ 1주</span>
                  </div>
                )}
                <RadioOption
                  checked={value.alcohol === 'no'}
                  label="No"
                  onSelect={() => update('alcohol', 'no')}
                />
              </div>
            </FieldRow>

            <FieldRow label="흡연">
              <div className="flex flex-wrap items-center gap-2.5">
                <RadioOption
                  checked={value.smoking === 'yes'}
                  label="Yes"
                  onSelect={() => update('smoking', 'yes')}
                />
                {value.smoking === 'yes' && (
                  <div className="flex items-center gap-1.5 text-sm text-ink-secondary">
                    <input
                      type="text"
                      aria-label="흡연량 (갑 / 1일)"
                      value={value.smokingPerDay}
                      onChange={(e) => update('smokingPerDay', e.target.value)}
                      placeholder="0"
                      className={`${inlineInput} w-20 tabular-nums text-center`}
                    />
                    <span>갑 / 1일</span>
                  </div>
                )}
                <RadioOption
                  checked={value.smoking === 'no'}
                  label="No"
                  onSelect={() => update('smoking', 'no')}
                />
              </div>
            </FieldRow>

            <FieldRow label="수면상태">
              <div className="flex flex-wrap items-center gap-2.5">
                {SLEEP_STATE_OPTIONS.map((option) => (
                  <CheckboxChip
                    key={option}
                    checked={value.sleepState.includes(option)}
                    label={option}
                    onToggle={() => update('sleepState', toggleArrayItem(value.sleepState, option))}
                  />
                ))}
                <div className="flex items-center gap-1.5 text-sm text-ink-secondary">
                  <span>평균</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label="평균 수면 시간"
                    value={value.sleepHours}
                    onChange={(e) => update('sleepHours', e.target.value)}
                    placeholder="7"
                    className={`${inlineInput} w-16 tabular-nums text-center`}
                  />
                  <span>시간</span>
                </div>
              </div>
            </FieldRow>

            {/* Woman-only fields from PDF Page 2 */}
            {isWoman && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="w-20 text-sm font-semibold text-ink shrink-0">결혼여부</span>
                    <div className="flex items-center gap-2">
                      <RadioOption
                        checked={value.maritalStatus === 'yes'}
                        label="Yes"
                        onSelect={() => update('maritalStatus', 'yes')}
                      />
                      <RadioOption
                        checked={value.maritalStatus === 'no'}
                        label="No"
                        onSelect={() => update('maritalStatus', 'no')}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="w-20 text-sm font-semibold text-ink shrink-0">출산여부</span>
                    <div className="flex items-center gap-2">
                      <RadioOption
                        checked={value.childbirthStatus === 'yes'}
                        label="Yes"
                        onSelect={() => update('childbirthStatus', 'yes')}
                      />
                      <RadioOption
                        checked={value.childbirthStatus === 'no'}
                        label="No"
                        onSelect={() => update('childbirthStatus', 'no')}
                      />
                    </div>
                  </div>
                </div>

                <FieldRow label="생리여부">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <RadioOption
                      checked={value.menstruationStatus === 'regular'}
                      label="매월"
                      onSelect={() => update('menstruationStatus', 'regular')}
                    />
                    {value.menstruationStatus === 'regular' && (
                      <div className="flex items-center gap-1.5 text-sm text-ink-secondary">
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label="생리 일자"
                          value={value.menstruationCycleDays}
                          onChange={(e) => update('menstruationCycleDays', e.target.value)}
                          placeholder="일"
                          className={`${inlineInput} w-16 tabular-nums text-center`}
                        />
                        <span>일</span>
                      </div>
                    )}
                    <RadioOption
                      checked={value.menstruationStatus === 'irregular'}
                      label="불규칙"
                      onSelect={() => update('menstruationStatus', 'irregular')}
                    />
                    <RadioOption
                      checked={value.menstruationStatus === 'menopause'}
                      label="폐경"
                      onSelect={() => update('menstruationStatus', 'menopause')}
                    />
                  </div>
                </FieldRow>

                <FieldRow label="피임약복용">
                  <div className="flex items-center gap-2">
                    <RadioOption
                      checked={value.contraceptiveStatus === 'yes'}
                      label="Yes"
                      onSelect={() => update('contraceptiveStatus', 'yes')}
                    />
                    <RadioOption
                      checked={value.contraceptiveStatus === 'no'}
                      label="No"
                      onSelect={() => update('contraceptiveStatus', 'no')}
                    />
                  </div>
                </FieldRow>
              </>
            )}
          </div>
        </section>

        {/* 5. 모발 건강 사항 */}
        <section aria-labelledby="section-hair">
          <SectionHeading id="section-hair" title="모발 건강 사항" />
          <div className="divide-y divide-line border-t border-b border-line">
            <FieldRow label="탈모진행 시기">
              <div className="flex flex-wrap gap-2">
                {HAIR_LOSS_DURATION_OPTIONS.map((option) => (
                  <CheckboxChip
                    key={option}
                    checked={value.hairLossDuration.includes(option)}
                    label={option}
                    onToggle={() =>
                      update('hairLossDuration', toggleArrayItem(value.hairLossDuration, option))
                    }
                  />
                ))}
              </div>
            </FieldRow>

            <FieldRow label="관리경험">
              <div className="flex flex-wrap items-center gap-2.5">
                <RadioOption
                  checked={value.careExperience === 'yes'}
                  label="Yes"
                  onSelect={() => update('careExperience', 'yes')}
                />
                {value.careExperience === 'yes' && (
                  <input
                    type="text"
                    aria-label="관리경험 상세"
                    value={value.careExperienceDetail}
                    onChange={(e) => update('careExperienceDetail', e.target.value)}
                    placeholder="내용 입력"
                    className={`${inlineInput} flex-1 min-w-[160px] max-w-xs`}
                  />
                )}
                <RadioOption
                  checked={value.careExperience === 'no'}
                  label="No"
                  onSelect={() => update('careExperience', 'no')}
                />
              </div>
            </FieldRow>

            <FieldRow label="약물사용 여부">
              <div className="flex flex-wrap items-center gap-2.5">
                <RadioOption
                  checked={value.medicationUse === 'yes'}
                  label="Yes"
                  onSelect={() => update('medicationUse', 'yes')}
                />
                {value.medicationUse === 'yes' && (
                  <input
                    type="text"
                    aria-label="약물사용 상세"
                    value={value.medicationUseDetail}
                    onChange={(e) => update('medicationUseDetail', e.target.value)}
                    placeholder="약물명 등 입력"
                    className={`${inlineInput} flex-1 min-w-[160px] max-w-xs`}
                  />
                )}
                <RadioOption
                  checked={value.medicationUse === 'no'}
                  label="No"
                  onSelect={() => update('medicationUse', 'no')}
                />
              </div>
            </FieldRow>

            <FieldRow label="관리기관">
              <div className="flex flex-wrap gap-2">
                {CARE_INSTITUTION_OPTIONS.map((option) => (
                  <CheckboxChip
                    key={option}
                    checked={value.careInstitution.includes(option)}
                    label={option}
                    onToggle={() =>
                      update('careInstitution', toggleArrayItem(value.careInstitution, option))
                    }
                  />
                ))}
              </div>
            </FieldRow>

            <FieldRow label="관리방법">
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  {CARE_METHOD_OPTIONS.map((option) => (
                    <CheckboxChip
                      key={option}
                      checked={value.careMethods.includes(option)}
                      label={option}
                      onToggle={() =>
                        update('careMethods', toggleArrayItem(value.careMethods, option))
                      }
                    />
                  ))}
                </div>
                {value.careMethods.includes('기타') && (
                  <input
                    type="text"
                    aria-label="관리방법 기타 내용"
                    value={value.careMethodOther}
                    onChange={(e) => update('careMethodOther', e.target.value)}
                    placeholder="기타 관리방법 입력"
                    className={`${inlineInput} w-full max-w-xs`}
                  />
                )}
              </div>
            </FieldRow>

            <FieldRow label="관리기간">
              <div className="flex items-center gap-2 text-sm text-ink-secondary">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="관리기간 개월 수"
                  value={value.careDurationMonths}
                  onChange={(e) => update('careDurationMonths', e.target.value)}
                  className={`${inlineInput} w-24 tabular-nums text-right`}
                />
                <span>개월</span>
              </div>
            </FieldRow>

            <FieldRow label="두피문제점">
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  {SCALP_PROBLEM_OPTIONS.map((option) => (
                    <CheckboxChip
                      key={option}
                      checked={value.scalpProblems.includes(option)}
                      label={option}
                      onToggle={() =>
                        update('scalpProblems', toggleArrayItem(value.scalpProblems, option))
                      }
                    />
                  ))}
                </div>
                {value.scalpProblems.includes('기타') && (
                  <input
                    type="text"
                    aria-label="두피문제점 기타 내용"
                    value={value.scalpProblemOther}
                    onChange={(e) => update('scalpProblemOther', e.target.value)}
                    placeholder="기타 두피문제점 입력"
                    className={`${inlineInput} w-full max-w-xs`}
                  />
                )}
              </div>
            </FieldRow>

            <FieldRow label="모발상태">
              <div className="flex flex-wrap gap-2">
                {HAIR_TYPE_OPTIONS.map((option) => (
                  <CheckboxChip
                    key={option}
                    checked={value.hairType.includes(option)}
                    label={option}
                    onToggle={() => update('hairType', toggleArrayItem(value.hairType, option))}
                  />
                ))}
              </div>
            </FieldRow>

            <FieldRow label="모발 건강상태">
              <div className="flex flex-wrap gap-2">
                {HAIR_CONDITION_OPTIONS.map((option) => (
                  <CheckboxChip
                    key={option}
                    checked={value.hairConditions.includes(option)}
                    label={option}
                    onToggle={() =>
                      update('hairConditions', toggleArrayItem(value.hairConditions, option))
                    }
                  />
                ))}
              </div>
            </FieldRow>
          </div>
        </section>

        {/* 6. 메디컬 건강 사항 */}
        <section aria-labelledby="section-medical">
          <SectionHeading id="section-medical" title="메디컬 건강 사항" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-2">
            {/* Left column (11 exact PDF items) */}
            <div className="flex flex-col gap-2">
              {MEDICAL_LEFT_ITEMS.map((item, idx) => {
                const checked = value.medicalLeft.includes(item);
                return (
                  <div key={item} className="space-y-2">
                    <CheckboxChip
                      checked={checked}
                      label={item}
                      onToggle={() =>
                        update('medicalLeft', toggleArrayItem(value.medicalLeft, item))
                      }
                    />
                    {idx === 0 && (
                      <div className="flex items-center gap-2 pl-6">
                        <CheckboxChip
                          checked={value.familyThinningPaternal}
                          label="부계"
                          onToggle={() =>
                            update('familyThinningPaternal', !value.familyThinningPaternal)
                          }
                        />
                        <CheckboxChip
                          checked={value.familyThinningMaternal}
                          label="모계"
                          onToggle={() =>
                            update('familyThinningMaternal', !value.familyThinningMaternal)
                          }
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right column (11 exact PDF items) */}
            <div className="flex flex-col gap-2 mt-4 lg:mt-0">
              {MEDICAL_RIGHT_CHECK_ITEMS.map((item) => (
                <CheckboxChip
                  key={item}
                  checked={value.medicalRight.includes(item)}
                  label={item}
                  onToggle={() =>
                    update('medicalRight', toggleArrayItem(value.medicalRight, item))
                  }
                />
              ))}

              <div className="space-y-2">
                <CheckboxChip
                  checked={value.hasAllergy}
                  label="알레르기와 관련된 질환이 있다."
                  onToggle={() => update('hasAllergy', !value.hasAllergy)}
                />
                {value.hasAllergy && (
                  <div className="pl-6">
                    <input
                      type="text"
                      aria-label="알레르기 관련 질환 내용"
                      value={value.allergyDetail}
                      onChange={(e) => update('allergyDetail', e.target.value)}
                      placeholder="관련 질환 입력"
                      className={`${inlineInput} w-full max-w-sm`}
                    />
                  </div>
                )}
              </div>

              <div className="py-2 space-y-2">
                <div className="flex flex-wrap gap-2">
                  {CHRONIC_CONDITION_OPTIONS.map((option) => (
                    <CheckboxChip
                      key={option}
                      checked={value.chronicConditions.includes(option)}
                      label={option}
                      onToggle={() =>
                        update(
                          'chronicConditions',
                          toggleArrayItem(value.chronicConditions, option)
                        )
                      }
                    />
                  ))}
                </div>
                {value.chronicConditions.includes('기타') && (
                  <input
                    type="text"
                    aria-label="기타 질환 내용"
                    value={value.chronicConditionOther}
                    onChange={(e) => update('chronicConditionOther', e.target.value)}
                    placeholder="기타 질환 입력"
                    className={`${inlineInput} w-full max-w-sm`}
                  />
                )}
              </div>

              <CheckboxChip
                checked={value.hasLongTermMedication}
                label="지병과 관련하여 장기 복용중인 약물이 있다."
                onToggle={() => update('hasLongTermMedication', !value.hasLongTermMedication)}
              />

              <CheckboxChip
                checked={value.hasRecentSurgery}
                label="최근에 큰 수술을 받은 적이 있다."
                onToggle={() => update('hasRecentSurgery', !value.hasRecentSurgery)}
              />
            </div>
          </div>
        </section>

        {/* 7. 두피 모발 홈케어 사항 */}
        <section aria-labelledby="section-homecare">
          <SectionHeading id="section-homecare" title="두피 모발 홈케어 사항" />
          <div className="divide-y divide-line border-t border-b border-line">
            <FieldRow label="현재 사용중인 샴푸제">
              <input
                type="text"
                aria-label="현재 사용중인 샴푸제"
                value={value.currentShampoo}
                onChange={(e) => update('currentShampoo', e.target.value)}
                placeholder="사용 중인 샴푸 제품명"
                className={inputBase}
              />
            </FieldRow>

            <FieldRow label="샴푸횟수 및 시간대">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-sm text-ink-secondary">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="1일 샴푸 횟수"
                    value={value.shampooFrequency}
                    onChange={(e) => update('shampooFrequency', e.target.value)}
                    className={`${inlineInput} w-16 tabular-nums text-center`}
                  />
                  <span>회 / 1일</span>
                </div>
                <div className="flex items-center gap-2">
                  {SHAMPOO_TIME_OPTIONS.map((option) => (
                    <CheckboxChip
                      key={option}
                      checked={value.shampooTimes.includes(option)}
                      label={option}
                      onToggle={() =>
                        update('shampooTimes', toggleArrayItem(value.shampooTimes, option))
                      }
                    />
                  ))}
                </div>
              </div>
            </FieldRow>

            <FieldRow label="스타일링제 사용여부">
              <div className="flex flex-wrap gap-2">
                {STYLING_PRODUCT_OPTIONS.map((option) => (
                  <CheckboxChip
                    key={option}
                    checked={value.stylingProducts.includes(option)}
                    label={option}
                    onToggle={() =>
                      update('stylingProducts', toggleArrayItem(value.stylingProducts, option))
                    }
                  />
                ))}
              </div>
            </FieldRow>

            <FieldRow label="브러쉬 종류">
              <div className="flex flex-wrap gap-2">
                {BRUSH_TYPE_OPTIONS.map((option) => (
                  <CheckboxChip
                    key={option}
                    checked={value.brushTypes.includes(option)}
                    label={option}
                    onToggle={() =>
                      update('brushTypes', toggleArrayItem(value.brushTypes, option))
                    }
                  />
                ))}
              </div>
            </FieldRow>

            <FieldRow label="브러쉬 횟수">
              <div className="flex items-center gap-1.5 text-sm text-ink-secondary">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="1일 브러쉬 횟수"
                  value={value.brushFrequency}
                  onChange={(e) => update('brushFrequency', e.target.value)}
                  className={`${inlineInput} w-20 tabular-nums text-center`}
                />
                <span>회 / 1일</span>
              </div>
            </FieldRow>

            <FieldRow label="펌,염색 여부">
              <div className="flex flex-wrap items-center gap-2.5">
                <RadioOption
                  checked={value.permDye === 'yes'}
                  label="Yes"
                  onSelect={() => update('permDye', 'yes')}
                />
                {value.permDye === 'yes' && (
                  <div className="flex items-center gap-1.5 text-sm text-ink-secondary">
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="펌,염색 주기 (개월)"
                      value={value.permDyeMonths}
                      onChange={(e) => update('permDyeMonths', e.target.value)}
                      className={`${inlineInput} w-16 tabular-nums text-center`}
                    />
                    <span>개월 / 1회</span>
                  </div>
                )}
                <RadioOption
                  checked={value.permDye === 'no'}
                  label="No"
                  onSelect={() => update('permDye', 'no')}
                />
              </div>
            </FieldRow>
          </div>
        </section>

        {/* 8. <결제정보> */}
        <section aria-labelledby="section-payment">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-2 mb-5">
            <h2 id="section-payment" className="text-base sm:text-lg font-bold text-ink tracking-tight">
              &lt;결제정보&gt;
            </h2>
            {mode === 'customer' && (
              <span className="text-xs text-ink-muted">상담 후 결제 진행 시 담당자와 함께 기재합니다</span>
            )}
          </div>

          <div className="space-y-3.5 text-sm text-ink leading-relaxed bg-canvas/60 border border-line rounded-xl p-4 sm:p-6">
            <p className="flex flex-wrap items-center gap-1.5">
              <span>1. 고객님께서는 닥터포헤어 두피관리센터 회원으로 (</span>
              <input
                type="text"
                aria-label="케어 프로그램명"
                value={value.programName}
                onChange={(e) => update('programName', e.target.value)}
                className={`${inlineInput} w-44`}
              />
              <span>) 케어 프로그램을 총</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="총 회차"
                value={value.totalSessions}
                onChange={(e) => update('totalSessions', e.target.value)}
                className={`${inlineInput} w-16 tabular-nums text-center`}
              />
              <span>회 가입하셨습니다.</span>
            </p>

            <div className="flex flex-wrap items-center gap-1.5">
              <span>2. 고객님의 케어프로그램은</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="케어 프로그램 금액"
                value={value.programPrice}
                onChange={(e) => update('programPrice', e.target.value)}
                className={`${inlineInput} w-32 tabular-nums text-right`}
              />
              <span>원 이며,</span>
              <div className="inline-flex items-center gap-1.5 mx-1">
                <CheckboxChip
                  checked={value.paymentMethod === '현금'}
                  label="현금"
                  onToggle={() =>
                    update('paymentMethod', value.paymentMethod === '현금' ? '' : '현금')
                  }
                />
                <CheckboxChip
                  checked={value.paymentMethod === '카드'}
                  label="카드"
                  onToggle={() =>
                    update('paymentMethod', value.paymentMethod === '카드' ? '' : '카드')
                  }
                />
              </div>
              <input
                type="text"
                inputMode="numeric"
                aria-label="할부 개월 수"
                value={value.installmentMonths}
                onChange={(e) => update('installmentMonths', e.target.value)}
                className={`${inlineInput} w-14 tabular-nums text-center`}
              />
              <span>개월, 20</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label="결제 연도"
                value={value.paymentYear}
                onChange={(e) => update('paymentYear', e.target.value)}
                className={`${inlineInput} w-12 tabular-nums text-center`}
              />
              <span>년</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label="결제 월"
                value={value.paymentMonth}
                onChange={(e) => update('paymentMonth', e.target.value)}
                className={`${inlineInput} w-12 tabular-nums text-center`}
              />
              <span>월</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label="결제 일"
                value={value.paymentDay}
                onChange={(e) => update('paymentDay', e.target.value)}
                className={`${inlineInput} w-12 tabular-nums text-center`}
              />
              <span>일 결제 하셨습니다.</span>
            </div>

            <p className="flex flex-wrap items-center gap-1.5">
              <span>3. 관리 시작일은 20</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label="관리 시작 연도"
                value={value.startYear}
                onChange={(e) => update('startYear', e.target.value)}
                className={`${inlineInput} w-12 tabular-nums text-center`}
              />
              <span>년</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label="관리 시작 월"
                value={value.startMonth}
                onChange={(e) => update('startMonth', e.target.value)}
                className={`${inlineInput} w-12 tabular-nums text-center`}
              />
              <span>월</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label="관리 시작 일"
                value={value.startDay}
                onChange={(e) => update('startDay', e.target.value)}
                className={`${inlineInput} w-12 tabular-nums text-center`}
              />
              <span>
                일 이며, 환불규정은 공정거래위원회 고시 제 2016-15호 (별표11-미용업)소비자분쟁해결 기준에 따릅니다.
              </span>
            </p>

            <p>4. 기타 관리와 관련해서는 별첨 닥터포헤어 두피관리센터 이용 동의서를 참고합니다.</p>

            <p className="flex flex-wrap items-center gap-1.5">
              <span>5. 관리 총 (</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="약속 관리 총 회차"
                value={value.expirySessions}
                onChange={(e) => update('expirySessions', e.target.value)}
                className={`${inlineInput} w-16 tabular-nums text-center`}
              />
              <span>)회 , 20</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label="사용 기한 연도"
                value={value.expiryYear}
                onChange={(e) => update('expiryYear', e.target.value)}
                className={`${inlineInput} w-12 tabular-nums text-center`}
              />
              <span>년</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label="사용 기한 월"
                value={value.expiryMonth}
                onChange={(e) => update('expiryMonth', e.target.value)}
                className={`${inlineInput} w-12 tabular-nums text-center`}
              />
              <span>월</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label="사용 기한 일"
                value={value.expiryDay}
                onChange={(e) => update('expiryDay', e.target.value)}
                className={`${inlineInput} w-12 tabular-nums text-center`}
              />
              <span>일 안에 사용 할 것을 약속합니다.</span>
            </p>

            <p className="flex flex-wrap items-center gap-1.5">
              <span>6. 회당 관리 비회원가</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="회당 관리 비회원가"
                value={value.nonMemberPrice}
                onChange={(e) => update('nonMemberPrice', e.target.value)}
                className={`${inlineInput} w-28 tabular-nums text-right`}
              />
              <span>원, 회원가</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="회당 관리 회원가"
                value={value.memberPrice}
                onChange={(e) => update('memberPrice', e.target.value)}
                className={`${inlineInput} w-28 tabular-nums text-right`}
              />
              <span>원 으로 진행됩니다.</span>
            </p>

            <p>
              7. 환불시 위약금 10%가 발생, 증정된 제품은 공제되어 반환, 사용회차는 비회원가로 적용하여 환불 됩니다.
            </p>

            <div className="pt-4 mt-4 border-t border-line space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <div className="flex flex-wrap items-center gap-2 text-sm text-ink">
                  <span className="font-medium">20</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    aria-label="결제 확인 연도"
                    value={value.signYear}
                    onChange={(e) => update('signYear', e.target.value)}
                    className={`${inlineInput} w-14 text-center tabular-nums`}
                  />
                  <span>년</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    aria-label="결제 확인 월"
                    value={value.signMonth}
                    onChange={(e) => update('signMonth', e.target.value)}
                    className={`${inlineInput} w-14 text-center tabular-nums`}
                  />
                  <span>월</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    aria-label="결제 확인 일"
                    value={value.signDay}
                    onChange={(e) => update('signDay', e.target.value)}
                    className={`${inlineInput} w-14 text-center tabular-nums`}
                  />
                  <span>일</span>
                </div>

                <div className="flex items-center gap-2.5">
                  <label htmlFor="paymentSignName" className="text-sm font-medium text-ink whitespace-nowrap">
                    성명 :
                  </label>
                  <input
                    id="paymentSignName"
                    type="text"
                    value={value.signName}
                    onChange={(e) => update('signName', e.target.value)}
                    placeholder="성명 입력"
                    className={inputBase}
                  />
                </div>
              </div>

              <SignaturePad
                id="payment-signature"
                label="결제정보 확인 서명 (인)"
                value={value.paymentSignature}
                onChange={(sig) => update('paymentSignature', sig)}
                error={errors.paymentSignature}
              />
            </div>
          </div>
        </section>

        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-brand/40 bg-brand-soft px-4 py-3 text-sm font-medium text-brand-dark"
          >
            {submitError}
          </div>
        )}

        {/* Submit / Action Bar */}
        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
          {mode === 'admin' && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="min-h-[48px] px-6 py-3 rounded-xl border border-line-strong bg-white text-sm font-semibold text-ink hover:bg-canvas transition-colors whitespace-nowrap"
            >
              취소
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-10 py-3 rounded-xl bg-brand text-white text-sm sm:text-base font-bold hover:bg-brand-dark disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {mode === 'customer' ? '상담차트 제출하기' : '수정 내용 저장'}
          </button>
        </div>
      </div>
    </form>
  );
}
