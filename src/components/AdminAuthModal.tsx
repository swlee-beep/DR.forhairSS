import { useState } from 'react';
import type { FormEvent } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { Loader2, Lock, X } from 'lucide-react';
import { auth } from '../lib/firebase.ts';
import { formatKoreanFirebaseAuthError } from '../lib/authErrors.ts';

interface AdminAuthModalProps {
  onAuthenticated: (user: User) => void;
  onClose: () => void;
}

export function AdminAuthModal({ onAuthenticated, onClose }: AdminAuthModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail) {
      setError('관리자 이메일을 입력해 주세요.');
      return;
    }
    if (!trimmedPassword) {
      setError('비밀번호를 입력해 주세요.');
      return;
    }

    setIsLoading(true);
    try {
      const credential = await signInWithEmailAndPassword(auth, trimmedEmail, trimmedPassword);
      onAuthenticated(credential.user);
    } catch (err) {
      setError(formatKoreanFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-title"
    >
      <div className="w-full max-w-md bg-white border border-line rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-brand" aria-hidden="true" />
            <h2 id="admin-auth-title" className="text-base font-bold text-ink">
              관리자 로그인
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-ink-secondary leading-relaxed">
            고객 상담차트 조회·수정·출력 및 엑셀 다운로드를 이용하려면 등록된 관리자 Firebase 이메일과 비밀번호로 로그인해 주세요.
          </p>

          <div>
            <label htmlFor="admin-email-input" className="block text-sm font-semibold text-ink mb-1.5">
              관리자 이메일
            </label>
            <input
              id="admin-email-input"
              type="email"
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-line-strong text-sm text-ink focus:border-brand transition-colors"
            />
          </div>

          <div>
            <label htmlFor="admin-password-input" className="block text-sm font-semibold text-ink mb-1.5">
              비밀번호
            </label>
            <input
              id="admin-password-input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호 입력"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-line-strong text-sm text-ink focus:border-brand transition-colors"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-brand bg-brand-soft px-3 py-2 rounded-lg leading-relaxed">
              {error}
            </p>
          )}

          <div className="pt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-line-strong text-sm font-medium text-ink hover:bg-canvas transition-colors whitespace-nowrap"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-brand text-white text-sm font-semibold hover:bg-brand-dark disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              로그인
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
