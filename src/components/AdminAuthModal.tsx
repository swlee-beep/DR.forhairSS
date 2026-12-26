import { useState } from 'react';
import type { FormEvent } from 'react';
import { Loader2, Lock, X } from 'lucide-react';
import type { AdminStatusResponse } from '../shared/chartSchema.ts';
import { ApiError, loginAdmin, setupAdminPassword } from '../utils/api.ts';

interface AdminAuthModalProps {
  mode: AdminStatusResponse['mode'];
  onAuthenticated: (token: string, nextMode: AdminStatusResponse['mode']) => void;
  onClose: () => void;
}

export function AdminAuthModal({
  mode,
  onAuthenticated,
  onClose,
}: AdminAuthModalProps) {
  const isSetup = mode === 'setup_required';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');

    const trimmed = password.trim();
    if (!trimmed) {
      setError('비밀번호를 입력해 주세요.');
      return;
    }

    if (isSetup) {
      if (trimmed.length < 4) {
        setError('비밀번호는 4자 이상으로 설정해 주세요.');
        return;
      }
      if (trimmed !== confirmPassword.trim()) {
        setError('비밀번호 확인이 일치하지 않습니다.');
        return;
      }
    }

    setIsLoading(true);
    try {
      const res = isSetup ? await setupAdminPassword(trimmed) : await loginAdmin(trimmed);
      onAuthenticated(res.token, res.mode);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('서버와 통신하지 못했습니다. 잠시 후 다시 시도해 주세요.');
      }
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
              {isSetup ? '초기 관리자 비밀번호 설정' : '관리자 로그인'}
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
            {isSetup
              ? '아직 관리자 비밀번호가 등록되지 않았습니다. 닥터포헤어 성신여대점 상담차트를 조회·관리할 비밀번호(4자 이상)를 직접 설정해 주세요.'
              : '고객 상담차트 조회·수정·출력 기능을 이용하려면 관리자 비밀번호를 입력해 주세요.'}
          </p>

          <div>
            <label htmlFor="admin-password-input" className="block text-sm font-semibold text-ink mb-1.5">
              {isSetup ? '새 관리자 비밀번호' : '비밀번호'}
            </label>
            <input
              id="admin-password-input"
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSetup ? '4자 이상 입력' : '비밀번호 입력'}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-line-strong text-sm text-ink focus:border-brand transition-colors"
            />
          </div>

          {isSetup && (
            <div>
              <label
                htmlFor="admin-password-confirm"
                className="block text-sm font-semibold text-ink mb-1.5"
              >
                비밀번호 확인
              </label>
              <input
                id="admin-password-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="동일한 비밀번호 다시 입력"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-line-strong text-sm text-ink focus:border-brand transition-colors"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-medium text-brand bg-brand-soft px-3 py-2 rounded-lg">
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
              {isSetup ? '설정하고 입장' : '로그인'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
