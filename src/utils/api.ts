import type {
  AdminStatusResponse,
  ConsultationFormData,
  ConsultationRecord,
  PaginatedConsultationsResponse,
} from '../shared/chartSchema.ts';
import { DEFAULT_PAGE_SIZE } from '../shared/pagination.ts';

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      typeof payload.error === 'string' ? payload.error : '요청 처리 중 오류가 발생했습니다.',
      response.status,
      payload.fieldErrors
    );
  }
  return payload as T;
}

function authHeader(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

export async function submitConsultation(
  data: ConsultationFormData
): Promise<{ id: number; createdAt: string; name: string }> {
  return requestJson('/api/consultations', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function fetchAdminStatus(): Promise<AdminStatusResponse> {
  return requestJson('/api/admin/status');
}

export async function setupAdminPassword(
  password: string
): Promise<{ token: string; mode: 'configured' }> {
  return requestJson('/api/admin/setup', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export async function loginAdmin(
  password: string
): Promise<{ token: string; mode: AdminStatusResponse['mode'] }> {
  return requestJson('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export async function logoutAdmin(token: string): Promise<void> {
  await requestJson('/api/admin/logout', {
    method: 'POST',
    headers: authHeader(token),
  }).catch(() => {});
}

export async function changeAdminPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true; token: string }> {
  return requestJson('/api/admin/change-password', {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function fetchConsultations(
  token: string,
  query: string = '',
  page: number = 1,
  pageSize: number = DEFAULT_PAGE_SIZE
): Promise<PaginatedConsultationsResponse> {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  return requestJson<PaginatedConsultationsResponse>(`/api/consultations?${params.toString()}`, {
    headers: authHeader(token),
  });
}

export async function fetchConsultationDetail(
  token: string,
  id: number
): Promise<ConsultationRecord> {
  const result = await requestJson<{ record: ConsultationRecord }>(`/api/consultations/${id}`, {
    headers: authHeader(token),
  });
  return result.record;
}

export async function updateConsultationRecord(
  token: string,
  id: number,
  data: ConsultationFormData
): Promise<ConsultationRecord> {
  const result = await requestJson<{ record: ConsultationRecord }>(`/api/consultations/${id}`, {
    method: 'PUT',
    headers: authHeader(token),
    body: JSON.stringify(data),
  });
  return result.record;
}

export async function deleteConsultationRecord(token: string, id: number): Promise<void> {
  await requestJson(`/api/consultations/${id}`, {
    method: 'DELETE',
    headers: authHeader(token),
  });
}

function parseDownloadFilename(contentDisposition: string | null): string {
  const fallback = '닥터포헤어_성신여대점_상담차트.xlsx';
  if (!contentDisposition) return fallback;

  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition);
  if (utf8Match && utf8Match[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      // fall through to ascii filename
    }
  }

  const asciiMatch = /filename="([^"]+)"/i.exec(contentDisposition);
  if (asciiMatch && asciiMatch[1]) {
    return asciiMatch[1].trim();
  }
  return fallback;
}

export async function downloadConsultationsExcel(
  token: string,
  options: { mode: 'all' | 'selected'; records?: ConsultationRecord[]; q?: string }
): Promise<{ filename: string }> {
  const response = await fetch('/api/consultations/export', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader(token),
    },
    body: JSON.stringify(options),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new ApiError(
      typeof payload.error === 'string'
        ? payload.error
        : '엑셀 파일을 다운로드하지 못했습니다.',
      response.status
    );
  }

  const filename = parseDownloadFilename(response.headers.get('Content-Disposition'));
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
  return { filename };
}
