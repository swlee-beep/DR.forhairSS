import { useCallback, useState } from 'react';
import type { FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { createEmptyChart } from './shared/chartSchema.ts';
import type {
  AdminStatusResponse,
  ConsultationFormData,
  ConsultationRecord,
} from './shared/chartSchema.ts';
import { validateConsultationForSubmit } from './shared/validation.ts';
import { ApiError, fetchAdminStatus, logoutAdmin, submitConsultation } from './utils/api.ts';
import { BRAND_ASSETS } from './utils/brandAssets.ts';
import { AdminAuthModal } from './components/AdminAuthModal.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { CompletionScreen } from './components/CompletionScreen.tsx';
import { ConsultationForm } from './components/ConsultationForm.tsx';
import { PrintChartSheet } from './components/PrintChartSheet.tsx';

type AppView = 'intake' | 'complete' | 'admin';

export default function App() {
  const [view, setView] = useState<AppView>('intake');
  const [formData, setFormData] = useState<ConsultationFormData>(() => createEmptyChart('woman'));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [completedInfo, setCompletedInfo] = useState<{
    name: string;
    createdAt: string;
  } | null>(null);

  // Admin state (token strictly in React memory, never localStorage)
  const [adminToken, setAdminToken] = useState<string>('');
  const [adminMode, setAdminMode] = useState<AdminStatusResponse['mode']>('configured');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isCheckingAdmin, setIsCheckingAdmin] = useState(false);

  // Record mounted strictly for @media print A4 sheet output
  const [activePrintRecord, setActivePrintRecord] = useState<ConsultationRecord | null>(null);

  async function handleOpenAdmin() {
    if (adminToken) {
      setView('admin');
      return;
    }
    setIsCheckingAdmin(true);
    try {
      const status = await fetchAdminStatus();
      setAdminMode(status.mode);
      setShowAuthModal(true);
    } catch {
      setAdminMode('configured');
      setShowAuthModal(true);
    } finally {
      setIsCheckingAdmin(false);
    }
  }

  function handleAuthenticated(token: string, nextMode: AdminStatusResponse['mode']) {
    setAdminToken(token);
    setAdminMode(nextMode);
    setShowAuthModal(false);
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const handleLogout = useCallback(() => {
    if (adminToken) {
      logoutAdmin(adminToken);
    }
    setAdminToken('');
    setActivePrintRecord(null);
    setView('intake');
  }, [adminToken]);

  async function handleCustomerSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitError('');

    const validation = validateConsultationForSubmit(formData, { requireSignature: true });
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setSubmitError('필수 입력 항목(개인정보 동의, 성명, 연락처, 서명)을 확인해 주세요.');
      const firstErrorKey = Object.keys(validation.errors)[0];
      if (firstErrorKey === 'consentAgreed' || firstErrorKey === 'consentSignature') {
        document.getElementById('section-consent')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (firstErrorKey === 'name' || firstErrorKey === 'phone') {
        document.getElementById('section-basic')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const created = await submitConsultation(validation.data);
      setCompletedInfo({
        name: created.name,
        createdAt: created.createdAt,
      });
      setView('complete');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
        setSubmitError(err.message);
      } else {
        setSubmitError(
          err instanceof Error ? err.message : '저장 중 오류가 발생했습니다. 다시 시도해 주세요.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleResetForNextCustomer() {
    setFormData(createEmptyChart('woman'));
    setFieldErrors({});
    setSubmitError('');
    setCompletedInfo(null);
    setView('intake');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Global Brand Masthead (Hidden when printing) */}
      <header className="sticky top-0 z-30 bg-brand text-white border-b border-brand-dark/30 no-print">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              if (view === 'admin') setView('intake');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="h-full flex items-center overflow-hidden shrink-0 focus-visible:outline-white"
            aria-label="닥터포헤어 성신여대점 상담차트 홈"
          >
            <img
              src={BRAND_ASSETS.logoStoreWhite}
              alt="Dr.FORHAIR 성신여대점"
              referrerPolicy="no-referrer"
              className="h-6 sm:h-7 w-auto object-contain"
            />
          </button>

          <button
            type="button"
            onClick={handleOpenAdmin}
            disabled={isCheckingAdmin}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-white"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            {view === 'admin' ? '관리자 모드' : '관리자'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 no-print">
        {view === 'intake' && (
          <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-6">
            {/* Attached Dr.FORHAIR Clinic Hero Banner */}
            <div className="rounded-2xl overflow-hidden border border-line bg-[#E8E9EC]">
              <img
                src={BRAND_ASSETS.heroBanner}
                alt="닥터포헤어 - 진짜 두피전문가를 만나세요."
                referrerPolicy="no-referrer"
                className="w-full h-auto block"
              />
            </div>

            <ConsultationForm
              value={formData}
              onChange={(next) => {
                setFormData(next);
                if (Object.keys(fieldErrors).length > 0) {
                  setFieldErrors({});
                }
              }}
              onSubmit={handleCustomerSubmit}
              errors={fieldErrors}
              submitError={submitError}
              isSubmitting={isSubmitting}
              mode="customer"
            />
          </div>
        )}

        {view === 'complete' && completedInfo && (
          <CompletionScreen
            customerName={completedInfo.name}
            submittedAt={completedInfo.createdAt}
            onReset={handleResetForNextCustomer}
          />
        )}

        {view === 'admin' && adminToken && (
          <AdminDashboard
            token={adminToken}
            adminMode={adminMode}
            onTokenChange={setAdminToken}
            onLogout={handleLogout}
            onBackToIntake={() => setView('intake')}
            onActivePrintRecordChange={setActivePrintRecord}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="py-6 px-4 text-center text-xs text-ink-muted no-print">
        닥터포헤어(Dr.FORHAIR) 성신여대점 두피모발관리센터
      </footer>

      {/* Admin Password Login / Setup Modal */}
      {showAuthModal && (
        <AdminAuthModal
          mode={adminMode}
          onAuthenticated={handleAuthenticated}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {/* Dedicated A4 Print-Only Consultation Chart Sheet */}
      {activePrintRecord && (
        <PrintChartSheet record={activePrintRecord} isPrintOnly />
      )}
    </div>
  );
}
