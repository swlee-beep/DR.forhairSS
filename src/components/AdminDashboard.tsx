import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  KeyRound,
  Loader2,
  LogOut,
  Pencil,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AdminStatusResponse,
  ConsultationFormData,
  ConsultationRecord,
} from '../shared/chartSchema.ts';
import {
  buildLeanExportRecords,
  formatShortChartId,
  toConsultationSummary,
} from '../shared/firestoreMapper.ts';
import {
  DEFAULT_PAGE_SIZE,
  computePagination,
  getDisplayRange,
  getVisiblePageTokens,
} from '../shared/pagination.ts';
import {
  formatConsultationSearchMatch,
  formatKoreanDateTime,
} from '../shared/validation.ts';
import {
  deleteConsultationInFirestore,
  getConsultationByIdFromFirestore,
  subscribeConsultations,
  updateConsultationInFirestore,
} from '../lib/consultationsStore.ts';
import { formatKoreanFirestoreError } from '../lib/firestoreError.ts';
import {
  ApiError,
  changeAdminPassword,
  downloadConsultationsExcel,
} from '../utils/api.ts';
import { ConsultationForm } from './ConsultationForm.tsx';
import { PrintChartSheet } from './PrintChartSheet.tsx';

interface AdminDashboardProps {
  token: string;
  adminMode: AdminStatusResponse['mode'];
  onTokenChange: (nextToken: string) => void;
  onLogout: () => void;
  onBackToIntake: () => void;
  onActivePrintRecordChange: (record: ConsultationRecord | null) => void;
}

export function AdminDashboard({
  token,
  adminMode,
  onTokenChange,
  onLogout,
  onBackToIntake,
  onActivePrintRecordChange,
}: AdminDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [allRecords, setAllRecords] = useState<ConsultationRecord[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [listError, setListError] = useState('');
  const [listenerVersion, setListenerVersion] = useState(0);

  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [fallbackRecord, setFallbackRecord] = useState<ConsultationRecord | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState<ConsultationFormData | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<ConsultationRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [isExporting, setIsExporting] = useState(false);
  const selectAllRef = useRef<HTMLInputElement | null>(null);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [isChangingPw, setIsChangingPw] = useState(false);

  // Real-time Firestore listener for all consultation charts
  useEffect(() => {
    setIsLoadingList(true);
    setListError('');
    const unsubscribe = subscribeConsultations(
      (records) => {
        setAllRecords(records);
        setIsLoadingList(false);
        setListError('');
        setSelectedIds((prev) => {
          if (prev.size === 0) return prev;
          const liveIds = new Set(records.map((r) => r.id));
          let changed = false;
          const next = new Set<string>();
          prev.forEach((id) => {
            if (liveIds.has(id)) {
              next.add(id);
            } else {
              changed = true;
            }
          });
          return changed ? next : prev;
        });
      },
      (err) => {
        setIsLoadingList(false);
        setListError(formatKoreanFirestoreError(err));
      }
    );
    return () => unsubscribe();
  }, [listenerVersion]);

  const filteredRecords = useMemo(() => {
    if (!searchQuery.trim()) return allRecords;
    return allRecords.filter((record) =>
      formatConsultationSearchMatch(record.data.name, searchQuery)
    );
  }, [allRecords, searchQuery]);

  const pagination = useMemo(
    () => computePagination(filteredRecords.length, page, DEFAULT_PAGE_SIZE),
    [filteredRecords.length, page]
  );

  useEffect(() => {
    if (pagination.page !== page) {
      setPage(pagination.page);
    }
  }, [pagination.page, page]);

  const items = useMemo(
    () =>
      filteredRecords
        .slice(pagination.offset, pagination.offset + pagination.pageSize)
        .map(toConsultationSummary),
    [filteredRecords, pagination.offset, pagination.pageSize]
  );

  // Derive active detail record from the live Firestore stream (falling back to fetched doc)
  const selectedRecord = useMemo(() => {
    if (!selectedRecordId) return null;
    const liveMatch = allRecords.find((r) => r.id === selectedRecordId);
    if (liveMatch) return liveMatch;
    if (fallbackRecord && fallbackRecord.id === selectedRecordId) return fallbackRecord;
    return null;
  }, [selectedRecordId, allRecords, fallbackRecord]);

  const allOnPageSelected = items.length > 0 && items.every((item) => selectedIds.has(item.id));
  const someOnPageSelected = items.some((item) => selectedIds.has(item.id)) && !allOnPageSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someOnPageSelected;
    }
  }, [someOnPageSelected]);

  useEffect(() => {
    onActivePrintRecordChange(selectedRecord);
    return () => onActivePrintRecordChange(null);
  }, [selectedRecord, onActivePrintRecordChange]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(''), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  async function handleSelectRecord(id: string) {
    setDetailError('');
    setIsEditing(false);
    setEditError('');

    const existing = allRecords.find((r) => r.id === id);
    if (existing) {
      setSelectedRecordId(id);
      setFallbackRecord(existing);
      setEditDraft(existing.data);
      return;
    }

    setIsLoadingDetail(true);
    try {
      const record = await getConsultationByIdFromFirestore(id);
      if (!record) {
        setDetailError('해당 상담차트를 찾을 수 없습니다.');
        return;
      }
      setSelectedRecordId(record.id);
      setFallbackRecord(record);
      setEditDraft(record.data);
    } catch (err) {
      setDetailError(formatKoreanFirestoreError(err));
    } finally {
      setIsLoadingDetail(false);
    }
  }

  async function handleSaveEdit(event: FormEvent) {
    event.preventDefault();
    if (!selectedRecord || !editDraft) return;
    setEditError('');

    if (!editDraft.name.trim() || !editDraft.phone.trim()) {
      setEditError('성명과 연락처는 필수 입력 항목입니다.');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateConsultationInFirestore(
        selectedRecord.id,
        editDraft,
        selectedRecord.createdAt
      );
      setFallbackRecord(updated);
      setEditDraft(updated.data);
      setIsEditing(false);
      setToastMessage('상담차트 수정 내용이 저장되었습니다.');
    } catch (err) {
      setEditError(formatKoreanFirestoreError(err));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const deletedId = deleteTarget.id;
      await deleteConsultationInFirestore(deletedId);
      setSelectedIds((prev) => {
        if (!prev.has(deletedId)) return prev;
        const next = new Set(prev);
        next.delete(deletedId);
        return next;
      });
      setDeleteTarget(null);
      setSelectedRecordId(null);
      setFallbackRecord(null);
      setEditDraft(null);
      setIsEditing(false);
      setToastMessage('상담차트가 삭제되었습니다.');
    } catch (err) {
      setDetailError(formatKoreanFirestoreError(err));
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  }

  function toggleSelectAllOnPage() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        items.forEach((item) => next.delete(item.id));
      } else {
        items.forEach((item) => next.add(item.id));
      }
      return next;
    });
  }

  function toggleSelectRow(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  async function handleExportExcel(mode: 'all' | 'selected') {
    setDetailError('');
    const targetRecords =
      mode === 'selected'
        ? allRecords.filter((record) => selectedIds.has(record.id))
        : filteredRecords;

    if (targetRecords.length === 0) {
      setDetailError(
        mode === 'selected'
          ? '다운로드할 고객을 먼저 선택해 주세요.'
          : '내보낼 상담차트 데이터가 없습니다.'
      );
      return;
    }

    setIsExporting(true);
    try {
      await downloadConsultationsExcel(token, {
        mode,
        q: mode === 'all' ? searchQuery : undefined,
        records: buildLeanExportRecords(targetRecords),
      });
      if (mode === 'selected') {
        setToastMessage(`선택한 고객 ${targetRecords.length}건의 엑셀 파일이 다운로드되었습니다.`);
      } else {
        const label = searchQuery.trim()
          ? `검색 결과 ${targetRecords.length}건`
          : `전체 ${targetRecords.length}건`;
        setToastMessage(`${label}의 엑셀 파일이 다운로드되었습니다.`);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onLogout();
        return;
      }
      setDetailError(
        err instanceof Error ? err.message : '엑셀 파일 다운로드에 실패했습니다.'
      );
    } finally {
      setIsExporting(false);
    }
  }

  async function handlePasswordChange(event: FormEvent) {
    event.preventDefault();
    setPwError('');
    if (!currentPassword.trim() || newPassword.trim().length < 4) {
      setPwError('현재 비밀번호와 새 비밀번호(4자 이상)를 입력해 주세요.');
      return;
    }
    if (newPassword.trim() !== confirmNewPassword.trim()) {
      setPwError('새 비밀번호 확인이 일치하지 않습니다.');
      return;
    }
    setIsChangingPw(true);
    try {
      const res = await changeAdminPassword(token, currentPassword.trim(), newPassword.trim());
      onTokenChange(res.token);
      setShowPasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setToastMessage('관리자 비밀번호가 변경되었습니다.');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : '비밀번호 변경에 실패했습니다.');
    } finally {
      setIsChangingPw(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 no-print">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-6 border-b border-line">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            상담차트 관리
          </h1>
          <p className="mt-1 text-sm text-ink-secondary tabular-nums">
            닥터포헤어 성신여대점 · {searchQuery.trim() ? `전체 검색 결과 ${pagination.totalCount}건` : `전체 ${pagination.totalCount}건`}
            {pagination.totalPages > 1 && ` · ${pagination.page} / ${pagination.totalPages}페이지`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToIntake}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line-strong bg-white text-xs sm:text-sm font-medium text-ink hover:bg-canvas transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            작성 화면
          </button>
          <button
            type="button"
            onClick={() => {
              setPwError('');
              setShowPasswordModal(true);
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line-strong bg-white text-xs sm:text-sm font-medium text-ink hover:bg-canvas transition-colors whitespace-nowrap shrink-0"
          >
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            비밀번호 변경
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line-strong bg-white text-xs sm:text-sm font-medium text-ink-secondary hover:text-brand hover:border-brand/40 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            로그아웃
          </button>
        </div>
      </div>

      {toastMessage && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-clinic-navy/25 bg-clinic-navy-soft px-4 py-3 text-sm font-medium text-clinic-navy"
        >
          {toastMessage}
        </div>
      )}

      {detailError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-brand/40 bg-brand-soft px-4 py-3 text-sm font-medium text-brand-dark"
        >
          {detailError}
        </div>
      )}

      {/* Detail / Edit View */}
      {selectedRecord ? (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-line rounded-xl px-4 py-3.5">
            <button
              type="button"
              onClick={() => {
                setSelectedRecordId(null);
                setFallbackRecord(null);
                setIsEditing(false);
                setEditError('');
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand transition-colors self-start whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              목록으로 돌아가기
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {!isEditing && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditDraft(selectedRecord.data);
                      setEditError('');
                      setIsEditing(true);
                    }}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-line-strong bg-white text-sm font-medium text-ink hover:bg-canvas transition-colors whitespace-nowrap shrink-0"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedRecord)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-line-strong bg-white text-sm font-medium text-brand hover:bg-brand-soft hover:border-brand/40 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    삭제
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-brand text-white text-sm font-semibold hover:bg-brand-dark transition-colors whitespace-nowrap shrink-0"
                  >
                    <Printer className="w-4 h-4" aria-hidden="true" />
                    PDF 저장 / 인쇄
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="text-xs text-ink-muted px-1 tabular-nums" title={selectedRecord.id}>
            차트 번호 #{formatShortChartId(selectedRecord.id)} · 최초 작성: {formatKoreanDateTime(selectedRecord.createdAt)} · 최근 수정: {formatKoreanDateTime(selectedRecord.updatedAt)}
          </div>

          {isEditing && editDraft ? (
            <ConsultationForm
              value={editDraft}
              onChange={setEditDraft}
              onSubmit={handleSaveEdit}
              submitError={editError}
              isSubmitting={isSaving}
              mode="admin"
              onCancel={() => {
                setEditDraft(selectedRecord.data);
                setEditError('');
                setIsEditing(false);
              }}
            />
          ) : (
            <PrintChartSheet record={selectedRecord} />
          )}
        </div>
      ) : (
        /* List & Search View */
        <div className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative w-full lg:max-w-md">
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="고객 이름 검색"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="전체 고객 이름 검색 (일부 글자 입력 가능)"
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-line-strong bg-white text-sm text-ink placeholder:text-ink-muted focus:border-brand transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              {selectedIds.size > 0 && (
                <div className="inline-flex items-center gap-2 mr-1 text-xs sm:text-sm text-ink-secondary tabular-nums whitespace-nowrap">
                  <span>
                    선택 <strong className="font-semibold text-clinic-navy">{selectedIds.size}건</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="text-xs font-medium text-ink-muted hover:text-ink underline underline-offset-2 whitespace-nowrap"
                  >
                    선택 해제
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => handleExportExcel('selected')}
                disabled={selectedIds.size === 0 || isExporting}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line-strong bg-white text-xs sm:text-sm font-semibold text-ink hover:border-clinic-navy hover:text-clinic-navy disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 tabular-nums"
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="w-4 h-4" aria-hidden="true" />
                )}
                {selectedIds.size > 0
                  ? `선택 엑셀 다운로드 (${selectedIds.size}건)`
                  : '선택 엑셀 다운로드'}
              </button>

              <button
                type="button"
                onClick={() => handleExportExcel('all')}
                disabled={pagination.totalCount === 0 || isExporting}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-clinic-navy text-white text-xs sm:text-sm font-semibold hover:bg-clinic-navy/90 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="w-4 h-4" aria-hidden="true" />
                )}
                {searchQuery.trim() ? '검색결과 엑셀 다운로드' : '전체 엑셀 다운로드'}
              </button>
            </div>
          </div>

          <div className="bg-white border border-line rounded-xl overflow-hidden">
            {listError ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-brand">{listError}</p>
                <button
                  type="button"
                  onClick={() => setListenerVersion((v) => v + 1)}
                  className="mt-4 min-h-[40px] px-4 py-2 rounded-lg border border-line-strong text-sm font-medium text-ink hover:bg-canvas"
                >
                  다시 시도
                </button>
              </div>
            ) : isLoadingList ? (
              <div className="p-12 flex items-center justify-center gap-2.5 text-sm text-ink-muted">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                상담 내역을 불러오는 중입니다...
              </div>
            ) : items.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-sm font-semibold text-ink">
                  {searchQuery.trim()
                    ? `'${searchQuery.trim()}' 검색 결과가 없습니다.`
                    : '등록된 고객 상담차트가 없습니다.'}
                </p>
                <p className="mt-1.5 text-xs text-ink-muted">
                  {searchQuery.trim()
                    ? '다른 이름으로 검색하거나 검색어를 지워 전체 목록을 확인하세요.'
                    : '신규 고객이 상담차트를 제출하면 이곳에 최신순으로 표시됩니다.'}
                </p>
                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setPage(1);
                    }}
                    className="mt-4 min-h-[40px] px-4 py-2 rounded-lg border border-line-strong text-sm font-medium text-ink hover:bg-canvas"
                  >
                    전체 목록 보기
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[760px]">
                    <thead>
                      <tr className="border-b border-line bg-canvas/70 text-xs font-semibold text-ink-secondary">
                        <th className="py-3 pl-4 pr-2 w-12">
                          <input
                            ref={selectAllRef}
                            type="checkbox"
                            aria-label="현재 페이지 전체 선택"
                            checked={allOnPageSelected}
                            onChange={toggleSelectAllOnPage}
                            className="w-4 h-4 rounded border-line-strong text-clinic-navy focus:ring-clinic-navy cursor-pointer align-middle"
                          />
                        </th>
                        <th className="py-3 px-4 w-16">번호</th>
                        <th className="py-3 px-4">작성일시</th>
                        <th className="py-3 px-4">고객명</th>
                        <th className="py-3 px-4 w-20">구분</th>
                        <th className="py-3 px-4">연락처</th>
                        <th className="py-3 px-4">방문경로</th>
                        <th className="py-3 px-4">케어 프로그램</th>
                        <th className="py-3 px-4 text-right w-24">관리</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line text-sm">
                      {items.map((item) => {
                        const isChecked = selectedIds.has(item.id);
                        return (
                          <tr
                            key={item.id}
                            className={`transition-colors ${
                              isChecked ? 'bg-clinic-navy-soft/45' : 'hover:bg-canvas/60'
                            }`}
                          >
                            <td className="py-3.5 pl-4 pr-2 w-12">
                              <input
                                type="checkbox"
                                aria-label={`${item.name} 상담차트 선택`}
                                checked={isChecked}
                                onChange={() => toggleSelectRow(item.id)}
                                className="w-4 h-4 rounded border-line-strong text-clinic-navy focus:ring-clinic-navy cursor-pointer align-middle"
                              />
                            </td>
                            <td
                              className="py-3.5 px-4 text-ink-muted tabular-nums font-mono text-xs"
                              title={item.id}
                            >
                              #{formatShortChartId(item.id)}
                            </td>
                            <td className="py-3.5 px-4 text-ink-secondary tabular-nums whitespace-nowrap">
                              {formatKoreanDateTime(item.createdAt)}
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-ink">
                              <button
                                type="button"
                                onClick={() => handleSelectRecord(item.id)}
                                className="hover:text-brand hover:underline underline-offset-2 text-left"
                              >
                                {item.name}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-ink-secondary">
                              {item.gender === 'woman' ? '여성' : '남성'}
                            </td>
                            <td className="py-3.5 px-4 text-ink-secondary tabular-nums whitespace-nowrap">
                              {item.phone}
                            </td>
                            <td className="py-3.5 px-4 text-ink-secondary max-w-[180px] truncate">
                              {item.visitPaths.length > 0 ? item.visitPaths.join(' · ') : '-'}
                            </td>
                            <td className="py-3.5 px-4 text-ink-secondary max-w-[200px] truncate">
                              {item.programName || '-'}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleSelectRecord(item.id)}
                                disabled={isLoadingDetail}
                                className="min-h-[34px] px-3 py-1 rounded-lg border border-line-strong text-xs font-semibold text-ink hover:border-brand hover:text-brand transition-colors whitespace-nowrap"
                              >
                                상세보기
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Bar (30 records per page) */}
                {(() => {
                  const range = getDisplayRange(pagination);
                  const pageTokens = getVisiblePageTokens(pagination.page, pagination.totalPages);
                  return (
                    <nav
                      aria-label="상담차트 페이지 이동"
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 border-t border-line bg-canvas/40"
                    >
                      <p className="text-xs text-ink-secondary tabular-nums">
                        {searchQuery.trim() ? `검색 결과 ${pagination.totalCount}건` : `전체 ${pagination.totalCount}건`} 중{' '}
                        <span className="font-semibold text-ink">
                          {range.start}–{range.end}
                        </span>
                        건 표시 (페이지당 {pagination.pageSize}명)
                      </p>

                      {pagination.totalPages > 1 && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                            disabled={pagination.page <= 1 || isLoadingList}
                            aria-label="이전 페이지"
                            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-line-strong bg-white text-xs font-medium text-ink hover:bg-canvas disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            이전
                          </button>

                          {pageTokens.map((tokenItem, idx) =>
                            tokenItem === 'ellipsis' ? (
                              <span
                                key={`ellipsis-${idx}`}
                                aria-hidden="true"
                                className="px-1.5 text-xs text-ink-muted select-none"
                              >
                                …
                              </span>
                            ) : (
                              <button
                                key={tokenItem}
                                type="button"
                                onClick={() => setPage(tokenItem)}
                                aria-label={`${tokenItem}페이지`}
                                aria-current={tokenItem === pagination.page ? 'page' : undefined}
                                className={`min-w-[36px] min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                                  tokenItem === pagination.page
                                    ? 'bg-brand text-white border border-brand'
                                    : 'bg-white text-ink border border-line-strong hover:bg-canvas'
                                }`}
                              >
                                {tokenItem}
                              </button>
                            )
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setPage((prev) => Math.min(pagination.totalPages, prev + 1))
                            }
                            disabled={pagination.page >= pagination.totalPages || isLoadingList}
                            aria-label="다음 페이지"
                            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-line-strong bg-white text-xs font-medium text-ink hover:bg-canvas disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                          >
                            다음
                            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </nav>
                  );
                })()}
              </>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div className="w-full max-w-sm bg-white border border-line rounded-2xl p-6 space-y-4">
            <h2 id="delete-modal-title" className="text-base font-bold text-ink">
              상담차트를 삭제할까요?
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              <span className="font-semibold text-ink">{deleteTarget.data.name}</span> 님의 상담차트(#{formatShortChartId(deleteTarget.id)})는 삭제 후 복구할 수 없습니다.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="min-h-[42px] px-4 py-2 rounded-lg border border-line-strong text-sm font-medium text-ink hover:bg-canvas"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand text-white text-sm font-semibold hover:bg-brand-dark disabled:opacity-60"
              >
                {isDeleting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                삭제하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pw-modal-title"
        >
          <div className="w-full max-w-md bg-white border border-line rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-line">
              <h2 id="pw-modal-title" className="text-base font-bold text-ink">
                관리자 비밀번호 변경
              </h2>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                aria-label="닫기"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-ink-muted hover:bg-canvas"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {adminMode === 'env' ? (
              <div className="p-6 space-y-4">
                <p className="text-sm text-ink-secondary leading-relaxed">
                  현재 관리자 비밀번호는 서버 환경변수(ADMIN_PASSWORD)로 설정되어 있습니다. 변경하려면 프로젝트 설정의 Secrets 패널에서 값을 수정해 주세요.
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(false)}
                    className="min-h-[42px] px-5 py-2 rounded-lg bg-brand text-white text-sm font-semibold"
                  >
                    확인
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePasswordChange} className="p-6 space-y-4">
                <div>
                  <label htmlFor="pw-current" className="block text-sm font-semibold text-ink mb-1.5">
                    현재 비밀번호
                  </label>
                  <input
                    id="pw-current"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-line-strong text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="pw-new" className="block text-sm font-semibold text-ink mb-1.5">
                    새 비밀번호 (4자 이상)
                  </label>
                  <input
                    id="pw-new"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-line-strong text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="pw-confirm" className="block text-sm font-semibold text-ink mb-1.5">
                    새 비밀번호 확인
                  </label>
                  <input
                    id="pw-confirm"
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-line-strong text-sm"
                  />
                </div>
                {pwError && (
                  <p role="alert" className="text-xs font-medium text-brand bg-brand-soft px-3 py-2 rounded-lg">
                    {pwError}
                  </p>
                )}
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(false)}
                    className="min-h-[42px] px-4 py-2 rounded-lg border border-line-strong text-sm font-medium text-ink hover:bg-canvas"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={isChangingPw}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-brand text-white text-sm font-semibold hover:bg-brand-dark disabled:opacity-60"
                  >
                    {isChangingPw && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    변경 저장
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
