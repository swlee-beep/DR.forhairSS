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
