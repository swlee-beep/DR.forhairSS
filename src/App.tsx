import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { Lock } from 'lucide-react';
import { createEmptyChart } from './shared/chartSchema.ts';
import type {
  ConsultationFormData,
  ConsultationRecord,
} from './shared/chartSchema.ts';
import { validateConsultationForSubmit } from './shared/validation.ts';
import { createConsultationInFirestore } from './lib/consultationsStore.ts';
import { auth } from './lib/firebase.ts';
import { formatKoreanFirestoreError } from './lib/firestoreError.ts';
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

  // Firebase Auth state for admin login
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Record mounted strictly for @media print A4 sheet output
  const [activePrintRecord, setActivePrintRecord] = useState<ConsultationRecord | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAdminUser(user);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  function handleOpenAdmin() {
    if (adminUser) {
      setView('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setShowAuthModal(true);
  }

  function handleAuthenticated(user: User) {
    setAdminUser(user);
    setShowAuthModal(false);
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const handleLogout = useCallback(() => {
    void signOut(auth);
    setAdminUser(null);
    setActivePrintRecord(null);
    setView('intake');
  }, []);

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
      const created = await createConsultationInFirestore(validation.data);
      setCompletedInfo({
        name: created.name,
        createdAt: created.createdAt,
      });
      setView('complete');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(formatKoreanFirestoreError(err));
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
            disabled={!authReady}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-white disabled:opacity-70"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            {view === 'admin' && adminUser ? '관리자 모드' : '관리자'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 no-print">
        {view === 'intake' && (
          <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-6">
            {/* Attached Dr.FORHAIR Clinic Hero Banner with crisp store name typography */}
            <div className="relative rounded-2xl overflow-hidden border border-line bg-[#E8E9EC]">
              <img
                src={BRAND_ASSETS.heroBanner}
                alt="닥터포헤어 성신여대점 - 진짜 두피전문가를 만나세요."
                referrerPolicy="no-referrer"
                className="w-full h-auto block"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 bottom-[6%] top-[73%] w-[39.6%] flex items-center justify-center px-2"
              >
                <span className="text-white font-bold tracking-[0.08em] leading-none text-[clamp(0.8rem,3.3vw,1.95rem)] sm:text-[clamp(1.2rem,2.9vw,1.95rem)] whitespace-nowrap select-none">
                  성신여대점
                </span>
              </div>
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

        {view === 'admin' && adminUser && (
          <AdminDashboard
            adminUser={adminUser}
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

      {/* Admin Firebase Email/Password Login Modal */}
      {showAuthModal && (
        <AdminAuthModal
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
