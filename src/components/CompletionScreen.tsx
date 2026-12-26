import { CheckCircle2, RotateCcw } from 'lucide-react';
import { formatKoreanDateTime } from '../shared/validation.ts';

interface CompletionScreenProps {
  customerName: string;
  submittedAt: string;
  onReset: () => void;
}

export function CompletionScreen({
  customerName,
  submittedAt,
  onReset,
}: CompletionScreenProps) {
  return (
    <section className="max-w-xl mx-auto px-4 py-12 sm:py-20">
      <div className="bg-surface border border-line rounded-2xl p-8 sm:p-10 text-center">
        <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-brand-soft flex items-center justify-center text-brand">
          <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
        </div>

        <h2 className="text-2xl font-bold text-ink tracking-tight" style={{ textWrap: 'balance' }}>
          상담차트가 정상적으로 접수되었습니다
        </h2>

        <p className="mt-3 text-sm sm:text-base text-ink-secondary leading-relaxed">
          <span className="font-semibold text-ink">{customerName}</span> 님의 두피·모발 건강 상담차트가 안전하게 저장되었습니다.
          잠시만 기다려 주시면 담당 두피전문가가 안내해 드리겠습니다.
        </p>

        <div className="mt-6 py-3 px-4 rounded-xl bg-canvas text-xs text-ink-muted tabular-nums">
          접수 일시: {formatKoreanDateTime(submittedAt)} · 닥터포헤어 성신여대점
        </div>

        <button
          type="button"
          onClick={onReset}
          className="mt-8 w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-dark transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          다음 고객 작성하기
        </button>
      </div>
    </section>
  );
}
