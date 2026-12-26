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
import type { ConsultationRecord } from '../shared/chartSchema.ts';
import { BRAND_ASSETS } from '../utils/brandAssets.ts';

interface PrintChartSheetProps {
  record: ConsultationRecord;
  isPrintOnly?: boolean;
}

function CheckMark({ checked, label }: { checked: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 mr-2 whitespace-nowrap">
      <span
        className={`inline-flex items-center justify-center w-2.5 h-2.5 border text-[7pt] leading-none font-bold ${
          checked ? 'border-clinic-navy bg-clinic-navy text-white' : 'border-[#444]'
        }`}
      >
        {checked ? '✓' : ''}
      </span>
      <span className={checked ? 'font-semibold text-[#111]' : 'text-[#333]'}>{label}</span>
    </span>
  );
}

export function PrintChartSheet({ record, isPrintOnly = false }: PrintChartSheetProps) {
  const { data } = record;
  const isWoman = data.gender === 'woman';

  return (
    <article
      className={`${
        isPrintOnly ? 'print-only' : 'bg-white border border-line rounded-xl p-6 sm:p-8'
      } print-sheet text-[#111]`}
    >
      {/* Top Official Header */}
      <div className="flex items-end justify-between border-b-2 border-[#111] pb-2 mb-2">
        <div>
          <div className="flex items-baseline gap-4">
            <span className="font-display text-xl font-extrabold tracking-tight text-[#111]">
              Consultation Chart
            </span>
            <span className="font-display text-base font-semibold text-[#333]">
              {isWoman ? 'Woman' : 'Man'}
            </span>
          </div>
          <p className="text-[7.5pt] text-[#333] mt-0.5">
            아래 항목은 고객님의 두피 모발 건강체크를 위한 것으로 성실한 답변 부탁드립니다. 기타 궁금 사항은 직원에게 문의주세요
          </p>
        </div>

        <div className="bg-brand px-3.5 py-1.5 rounded flex items-center justify-center shrink-0">
          <img
            src={BRAND_ASSETS.logoStoreWhite}
            alt="Dr.FORHAIR 성신여대점"
            referrerPolicy="no-referrer"
            className="h-4.5 w-auto object-contain"
          />
        </div>
      </div>

      {/* 1. 개인정보 수집 , 이용 , 제공 동의서 */}
      <table className="w-full border-collapse border border-[#1E4486] text-[7.5pt] mb-1.5 print-avoid-break">
        <tbody>
          <tr>
            <td
              rowSpan={5}
              className="w-[74px] bg-clinic-navy text-white font-bold text-center align-middle px-1.5 py-2 border-r border-white/40 leading-snug"
            >
              개인정보
              <br />
              수집 , 이용 ,
              <br />
              제공 동의서
            </td>
            <td className="bg-clinic-navy text-white px-2.5 py-1.5 border-b border-white/25 leading-snug">
              Dr.FORHAIR 의 개인정보 수집 목적은 본인 확인, 정확한 두피분석, 관리진행, 예약사항, 기타 이벤트 정보 및 휴업 등 관리와 관련된 정보 전달을 통해 양질의 서비스를 제공하기 위함입니다.
            </td>
          </tr>
          <tr>
            <td className="bg-clinic-navy-soft text-clinic-navy font-semibold px-2.5 py-1 border-b border-clinic-navy/25">
              개인정보 수집항목으로는 성명, 성별, 생년월일, E-Mail, 주소, 직업, 연락처, 결혼유무, 방문경로, 생활, 모발, 메디컬 건강사항, 홈케어 사항 등이 있습니다.
            </td>
          </tr>
          <tr>
            <td className="bg-clinic-navy text-white px-2.5 py-1.5 leading-snug">
              위 수집 항목은 개인정보 보호법에 의거 법률로 정한 목적 외 다른 어떠한 목적으로도 사용되지 않으며, 내부규정에 의해 서비스 종료 시점으로부터 6개월간 보관 후 폐기 처분합니다. 서비스 이용자는 개인정보 수집 동의서를 거부할 수 있으며, 이 경우 관리센터 이용에 관련된 정보를 받지 못하거나 이용에 불편을 받을 수 있습니다.
            </td>
          </tr>
          <tr>
            <td className="bg-clinic-navy-light/65 text-clinic-navy font-semibold px-2.5 py-1">
              Dr.FORHAIR 두피탈모관리센터에서 위와 같이 본인의 개인 정보를 수집, 이용하는것에 대하여{' '}
              <span className="ml-1">
                <CheckMark checked={data.consentAgreed === true} label="동의합니다" />
                <CheckMark checked={data.consentAgreed === false} label="동의하지 않습니다" />
              </span>
            </td>
          </tr>
          <tr>
            <td className="bg-white px-2.5 py-1.5">
              <div className="mb-1 text-[7.5pt]">
                본인은 개인정보 수집, 이용 또는 제공에 관한 본 동의서의 내용을 완벽하게 이해했고, 기재하였음을 확인합니다.
              </div>
              <div className="flex items-center justify-between gap-2 tabular-nums">
                <span>
                  20{data.consentYear || '__'} 년 {data.consentMonth || '__'} 월 {data.consentDay || '__'} 일
                </span>
                <span className="flex items-center gap-2">
                  <span>성명 : {data.consentName || '____________'}</span>
                  {data.consentSignature ? (
                    <img
                      src={data.consentSignature}
                      alt="개인정보 동의 서명"
                      className="h-7 max-w-[90px] object-contain border-b border-[#888]"
                    />
                  ) : (
                    <span className="text-[#555]">(인)</span>
                  )}
                </span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* 2. 기초 인적 사항 */}
      <table className="w-full border-collapse border-t-2 border-b border-[#111] text-[7.8pt] mb-1.5 print-avoid-break">
        <tbody>
          <tr className="border-b border-dotted border-[#888]">
            <th rowSpan={3} className="w-[82px] text-left font-bold px-1.5 py-1 align-middle leading-snug">
              기초 인적
              <br />
              사항
            </th>
            <td className="w-[56px] font-medium py-1 px-1">성명</td>
            <td className="w-[34%] py-1 px-1 font-semibold">{data.name}</td>
            <td className="w-[62px] font-medium py-1 px-1">생년월일</td>
            <td className="py-1 px-1 tabular-nums">{data.birthDate}</td>
          </tr>
          <tr className="border-b border-dotted border-[#888]">
            <td className="font-medium py-1 px-1">직업</td>
            <td className="py-1 px-1">{data.occupation}</td>
            <td className="font-medium py-1 px-1">연락처</td>
            <td className="py-1 px-1 tabular-nums">{data.phone}</td>
          </tr>
          <tr>
            <td className="font-medium py-1 px-1">주소</td>
            <td className="py-1 px-1">{data.address}</td>
            <td className="font-medium py-1 px-1">E-Mail</td>
            <td className="py-1 px-1">{data.email}</td>
          </tr>
        </tbody>
      </table>

      {/* 3. 방문경로 */}
      <table className="w-full border-collapse border-b border-[#111] text-[7.8pt] mb-1.5 print-avoid-break">
        <tbody>
          <tr>
            <th className="w-[82px] text-left font-bold px-1.5 py-1.5">방문경로</th>
            <td className="py-1.5 px-1">
              {VISIT_PATH_OPTIONS.map((opt) => (
                <CheckMark
                  key={opt}
                  checked={data.visitPaths.includes(opt)}
                  label={opt === '기타' && data.visitPathOther ? `기타 ( ${data.visitPathOther} )` : opt}
                />
              ))}
            </td>
          </tr>
        </tbody>
      </table>

      {/* 4. 생활 건강 사항 */}
      <table className="w-full border-collapse border-b border-[#111] text-[7.8pt] mb-1.5 print-avoid-break">
        <tbody>
          <tr className="border-b border-dotted border-[#888]">
            <th rowSpan={isWoman ? 5 : 3} className="w-[82px] text-left font-bold px-1.5 py-1 align-middle leading-snug">
              생활 건강
              <br />
              사항
            </th>
            <td className="w-[62px] py-1 px-1 font-medium">신장</td>
            <td className="w-[34%] py-1 px-1 tabular-nums">{data.height || '      '} cm</td>
            <td className="w-[62px] py-1 px-1 font-medium">체중</td>
            <td className="py-1 px-1 tabular-nums">{data.weight || '      '} kg</td>
          </tr>
          <tr className="border-b border-dotted border-[#888]">
            <td className="py-1 px-1 font-medium">음주</td>
            <td className="py-1 px-1">
              <CheckMark
                checked={data.alcohol === 'yes'}
                label={`Yes( ${data.alcoholPerWeek || '   '} ) / 1주`}
              />
              <CheckMark checked={data.alcohol === 'no'} label="No" />
            </td>
            <td className="py-1 px-1 font-medium">흡연</td>
            <td className="py-1 px-1">
              <CheckMark
                checked={data.smoking === 'yes'}
                label={`Yes( ${data.smokingPerDay || '   '} )갑 / 1일`}
              />
              <CheckMark checked={data.smoking === 'no'} label="No" />
            </td>
          </tr>
          <tr className={isWoman ? 'border-b border-dotted border-[#888]' : ''}>
            <td className="py-1 px-1 font-medium">수면상태</td>
            <td colSpan={3} className="py-1 px-1">
              <CheckMark checked={data.sleepState.includes('규칙')} label="규칙" />
              <CheckMark
                checked={data.sleepState.includes('불규칙')}
                label={`불규칙 / 평균 ( ${data.sleepHours || '   '} ) 시간`}
              />
              <CheckMark checked={data.sleepState.includes('불면증')} label="불면증" />
            </td>
          </tr>
          {isWoman && (
            <>
              <tr className="border-b border-dotted border-[#888]">
                <td className="py-1 px-1 font-medium">결혼여부</td>
                <td className="py-1 px-1">
                  <CheckMark checked={data.maritalStatus === 'yes'} label="Yes" />
                  <CheckMark checked={data.maritalStatus === 'no'} label="No" />
                </td>
                <td className="py-1 px-1 font-medium">출산여부</td>
                <td className="py-1 px-1">
                  <CheckMark checked={data.childbirthStatus === 'yes'} label="Yes" />
                  <CheckMark checked={data.childbirthStatus === 'no'} label="No" />
                </td>
              </tr>
              <tr>
                <td className="py-1 px-1 font-medium">생리여부</td>
                <td className="py-1 px-1">
                  <CheckMark
                    checked={data.menstruationStatus === 'regular'}
                    label={`매월 ( ${data.menstruationCycleDays || '  '} )일`}
                  />
                  <CheckMark checked={data.menstruationStatus === 'irregular'} label="불규칙" />
                  <CheckMark checked={data.menstruationStatus === 'menopause'} label="폐경" />
                </td>
                <td className="py-1 px-1 font-medium">피임약복용</td>
                <td className="py-1 px-1">
                  <CheckMark checked={data.contraceptiveStatus === 'yes'} label="Yes" />
                  <CheckMark checked={data.contraceptiveStatus === 'no'} label="No" />
                </td>
              </tr>
            </>
          )}
        </tbody>
      </table>

      {/* 5. 모발 건강 사항 */}
      <table className="w-full border-collapse border-b border-[#111] text-[7.6pt] mb-1.5 print-avoid-break">
        <tbody>
          <tr className="border-b border-dotted border-[#888]">
            <th rowSpan={5} className="w-[82px] text-left font-bold px-1.5 py-1 align-middle leading-snug">
              모발 건강
              <br />
              사항
            </th>
            <td className="w-[70px] py-1 px-1 font-medium">탈모진행 시기</td>
            <td className="w-[38%] py-1 px-1">
              {HAIR_LOSS_DURATION_OPTIONS.map((opt) => (
                <CheckMark key={opt} checked={data.hairLossDuration.includes(opt)} label={opt} />
              ))}
            </td>
            <td className="w-[54px] py-1 px-1 font-medium">관리경험</td>
            <td className="py-1 px-1">
              <CheckMark
                checked={data.careExperience === 'yes'}
                label={`Yes( ${data.careExperienceDetail || '      '} )`}
              />
              <CheckMark checked={data.careExperience === 'no'} label="No" />
            </td>
          </tr>
          <tr className="border-b border-dotted border-[#888]">
            <td className="py-1 px-1 font-medium">약물사용 여부</td>
            <td className="py-1 px-1">
              <CheckMark
                checked={data.medicationUse === 'yes'}
                label={`Yes( ${data.medicationUseDetail || '      '} )`}
              />
              <CheckMark checked={data.medicationUse === 'no'} label="No" />
            </td>
            <td className="py-1 px-1 font-medium">관리기관</td>
            <td className="py-1 px-1">
              {CARE_INSTITUTION_OPTIONS.map((opt) => (
                <CheckMark key={opt} checked={data.careInstitution.includes(opt)} label={opt} />
              ))}
            </td>
          </tr>
          <tr className="border-b border-dotted border-[#888]">
            <td className="py-1 px-1 font-medium">관리방법</td>
            <td className="py-1 px-1">
              {CARE_METHOD_OPTIONS.map((opt) => (
                <CheckMark
                  key={opt}
                  checked={data.careMethods.includes(opt)}
                  label={opt === '기타' && data.careMethodOther ? `기타(${data.careMethodOther})` : opt}
                />
              ))}
            </td>
            <td className="py-1 px-1 font-medium">관리기간</td>
            <td className="py-1 px-1 tabular-nums">( {data.careDurationMonths || '   '} ) 개월</td>
          </tr>
          <tr className="border-b border-dotted border-[#888]">
            <td className="py-1 px-1 font-medium">두피문제점</td>
            <td className="py-1 px-1">
              {SCALP_PROBLEM_OPTIONS.map((opt) => (
                <CheckMark
                  key={opt}
                  checked={data.scalpProblems.includes(opt)}
                  label={opt === '기타' && data.scalpProblemOther ? `기타(${data.scalpProblemOther})` : opt}
                />
              ))}
            </td>
            <td className="py-1 px-1 font-medium">모발상태</td>
            <td className="py-1 px-1">
              {HAIR_TYPE_OPTIONS.map((opt) => (
                <CheckMark key={opt} checked={data.hairType.includes(opt)} label={opt} />
              ))}
            </td>
          </tr>
          <tr>
            <td className="py-1 px-1 font-medium">모발 건강상태</td>
            <td colSpan={3} className="py-1 px-1">
              {HAIR_CONDITION_OPTIONS.map((opt) => (
                <CheckMark key={opt} checked={data.hairConditions.includes(opt)} label={opt} />
              ))}
            </td>
          </tr>
        </tbody>
      </table>

      {/* 6. 메디컬 건강 사항 */}
      <table className="w-full border-collapse border-b border-[#111] text-[7.4pt] mb-1.5 print-avoid-break">
        <tbody>
          <tr>
            <th className="w-[82px] text-left font-bold px-1.5 py-1 align-middle leading-snug">
              메디컬 건강
              <br />
              사항
            </th>
            <td className="w-[44%] py-1 px-1 align-top">
              {MEDICAL_LEFT_ITEMS.map((item, idx) => (
                <div key={item} className="py-[1.5px]">
                  <CheckMark checked={data.medicalLeft.includes(item)} label={item} />
                  {idx === 0 && (
                    <>
                      <CheckMark checked={data.familyThinningPaternal} label="부계" />
                      <CheckMark checked={data.familyThinningMaternal} label="모계" />
                    </>
                  )}
                </div>
              ))}
            </td>
            <td className="py-1 px-1 align-top">
              {MEDICAL_RIGHT_CHECK_ITEMS.map((item) => (
                <div key={item} className="py-[1.5px]">
                  <CheckMark checked={data.medicalRight.includes(item)} label={item} />
                </div>
              ))}
              <div className="py-[1.5px]">
                <CheckMark
                  checked={data.hasAllergy}
                  label={`알레르기와 관련된 질환이 있다.( ${data.allergyDetail || '      '} )`}
                />
              </div>
              <div className="py-[1.5px]">
                {CHRONIC_CONDITION_OPTIONS.map((opt) => (
                  <CheckMark
                    key={opt}
                    checked={data.chronicConditions.includes(opt)}
                    label={
                      opt === '기타' && data.chronicConditionOther
                        ? `기타(${data.chronicConditionOther})`
                        : opt
                    }
                  />
                ))}
              </div>
              <div className="py-[1.5px]">
                <CheckMark
                  checked={data.hasLongTermMedication}
                  label="지병과 관련하여 장기 복용중인 약물이 있다."
                />
              </div>
              <div className="py-[1.5px]">
                <CheckMark
                  checked={data.hasRecentSurgery}
                  label="최근에 큰 수술을 받은 적이 있다."
                />
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* 7. 두피 모발 홈케어 사항 */}
      <table className="w-full border-collapse border-b-2 border-[#111] text-[7.6pt] mb-2 print-avoid-break">
        <tbody>
          <tr className="border-b border-dotted border-[#888]">
            <th rowSpan={3} className="w-[82px] text-left font-bold px-1.5 py-1 align-middle leading-snug">
              두피 모발
              <br />
              홈케어 사항
            </th>
            <td className="w-[78px] py-1 px-1 font-medium leading-snug">
              현재 사용중인
              <br />
              샴푸제
            </td>
            <td className="w-[33%] py-1 px-1">{data.currentShampoo}</td>
            <td className="w-[74px] py-1 px-1 font-medium leading-snug">
              샴푸횟수 및
              <br />
              시간대
            </td>
            <td className="py-1 px-1 tabular-nums">
              ( {data.shampooFrequency || '  '} ) 회 / 1일{' '}
              {SHAMPOO_TIME_OPTIONS.map((opt) => (
                <CheckMark key={opt} checked={data.shampooTimes.includes(opt)} label={opt} />
              ))}
            </td>
          </tr>
          <tr className="border-b border-dotted border-[#888]">
            <td className="py-1 px-1 font-medium">스타일링제 사용여부</td>
            <td className="py-1 px-1">
              {STYLING_PRODUCT_OPTIONS.map((opt) => (
                <CheckMark key={opt} checked={data.stylingProducts.includes(opt)} label={opt} />
              ))}
            </td>
            <td className="py-1 px-1 font-medium">브러쉬 종류</td>
            <td className="py-1 px-1">
              {BRUSH_TYPE_OPTIONS.map((opt) => (
                <CheckMark key={opt} checked={data.brushTypes.includes(opt)} label={opt} />
              ))}
            </td>
          </tr>
          <tr>
            <td className="py-1 px-1 font-medium">브러쉬 횟수</td>
            <td className="py-1 px-1 tabular-nums">( {data.brushFrequency || '  '} ) 회 / 1일</td>
            <td className="py-1 px-1 font-medium">펌,염색 여부</td>
            <td className="py-1 px-1 tabular-nums">
              <CheckMark
                checked={data.permDye === 'yes'}
                label={`Yes ( ${data.permDyeMonths || '  '} )개월 / 1회`}
              />
              <CheckMark checked={data.permDye === 'no'} label="No" />
            </td>
          </tr>
        </tbody>
      </table>

      {/* 8. <결제정보> */}
      <div className="text-[7.5pt] leading-[1.55] space-y-0.5 print-avoid-break">
        <div className="font-bold text-[8pt] mb-1">&lt;결제정보&gt;</div>
        <p>
          1. 고객님께서는 닥터포헤어 두피관리센터 회원으로 ( <span className="font-semibold">{data.programName || '            '}</span> ) 케어 프로그램을 총{' '}
          <span className="font-semibold tabular-nums">{data.totalSessions || '    '}</span> 회 가입하셨습니다.
        </p>
        <p>
          2. 고객님의 케어프로그램은 <span className="font-semibold tabular-nums">{data.programPrice || '          '}</span> 원 이며,{' '}
          <CheckMark checked={data.paymentMethod === '현금'} label="현금" />
          <CheckMark checked={data.paymentMethod === '카드'} label="카드" />
          <span className="tabular-nums">
            {data.installmentMonths || '   '} 개월, 20{data.paymentYear || '__'} 년 {data.paymentMonth || '__'} 월 {data.paymentDay || '__'} 일 결제 하셨습니다.
          </span>
        </p>
        <p>
          3. 관리 시작일은{' '}
          <span className="tabular-nums">
            20{data.startYear || '__'} 년 {data.startMonth || '__'} 월 {data.startDay || '__'} 일
          </span>{' '}
          이며, 환불규정은 공정거래위원회 고시 제 2016-15호 (별표11-미용업)소비자분쟁해결 기준에 따릅니다.
        </p>
        <p>4. 기타 관리와 관련해서는 별첨 닥터포헤어 두피관리센터 이용 동의서를 참고합니다.</p>
        <p className="tabular-nums">
          5. 관리 총 ( {data.expirySessions || '   '} )회 , 20{data.expiryYear || '__'} 년 {data.expiryMonth || '__'} 월 {data.expiryDay || '__'} 일 안에 사용 할 것을 약속합니다.
        </p>
        <p className="tabular-nums">
          6. 회당 관리 비회원가 <span className="font-semibold">{data.nonMemberPrice || '          '}</span> 원, 회원가{' '}
          <span className="font-semibold">{data.memberPrice || '          '}</span> 원 으로 진행됩니다.
        </p>
        <p>7. 환불시 위약금 10%가 발생, 증정된 제품은 공제되어 반환, 사용회차는 비회원가로 적용하여 환불 됩니다.</p>

        <div className="flex items-center justify-end gap-8 pt-2 tabular-nums">
          <span>
            20{data.signYear || '__'} 년 {data.signMonth || '__'} 월 {data.signDay || '__'} 일
          </span>
          <span className="inline-flex items-center gap-2">
            <span>성명 : {data.signName || '____________'}</span>
            {data.paymentSignature ? (
              <img
                src={data.paymentSignature}
                alt="결제정보 확인 서명"
                className="h-7 max-w-[90px] object-contain border-b border-[#888]"
              />
            ) : (
              <span>(인)</span>
            )}
          </span>
        </div>
      </div>
    </article>
  );
}
