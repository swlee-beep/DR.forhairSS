import type {
  ConsultationFormData,
  ConsultationRecord,
  ConsultationSummary,
} from './chartSchema.ts';
import { sanitizeConsultationData } from './validation.ts';

export interface ConsultationDocumentFields {
  gender: 'man' | 'woman';
  name: string;
  nameLower: string;
  phone: string;
  birthDate: string;
  consentAgreed: boolean;
  programName: string;
  visitPaths: string[];
  createdAtIso: string;
  updatedAtIso: string;
  data: ConsultationFormData;
}

/**
 * Safely converts Firestore Timestamp-like values, Date objects, or ISO strings
 * to an ISO 8601 timestamp string.
 */
export function toIsoTimestamp(value: unknown, fallback: string = new Date().toISOString()): string {
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (value && typeof value === 'object') {
    const maybeTimestamp = value as { toDate?: () => Date; seconds?: unknown; nanoseconds?: unknown };
    if (typeof maybeTimestamp.toDate === 'function') {
      const date = maybeTimestamp.toDate();
      if (date instanceof Date && !Number.isNaN(date.getTime())) {
        return date.toISOString();
      }
    }
    if (typeof maybeTimestamp.seconds === 'number') {
      const ms =
        maybeTimestamp.seconds * 1000 +
        (typeof maybeTimestamp.nanoseconds === 'number' ? maybeTimestamp.nanoseconds / 1e6 : 0);
      const date = new Date(ms);
      if (!Number.isNaN(date.getTime())) return date.toISOString();
    }
  }
  return fallback;
}

/**
 * Builds the plain data object saved to a Firestore `consultations` document.
 * Caller attaches Firestore `serverTimestamp()` values for `createdAt` / `updatedAt`.
 */
export function buildConsultationDocumentPayload(
  rawData: ConsultationFormData,
  nowIso: string = new Date().toISOString()
): ConsultationDocumentFields {
  const sanitized = sanitizeConsultationData(rawData);
  return {
    gender: sanitized.gender,
    name: sanitized.name,
    nameLower: sanitized.name.toLowerCase(),
    phone: sanitized.phone,
    birthDate: sanitized.birthDate,
    consentAgreed: sanitized.consentAgreed === true,
    programName: sanitized.programName,
    visitPaths: sanitized.visitPaths,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    data: sanitized,
  };
}

/**
 * Maps a raw Firestore document snapshot (`id` + `doc.data()`) into a typed `ConsultationRecord`.
 */
export function mapDocToConsultationRecord(
  id: string,
  rawDoc: Record<string, unknown> | undefined | null
): ConsultationRecord {
  const src = rawDoc && typeof rawDoc === 'object' ? rawDoc : {};
  const nestedData =
    src.data && typeof src.data === 'object' ? (src.data as Record<string, unknown>) : src;
  const sanitized = sanitizeConsultationData({
    ...nestedData,
    // Keep top-level summary fields authoritative when nested field is absent
    gender: nestedData.gender ?? src.gender,
    name: nestedData.name ?? src.name,
    phone: nestedData.phone ?? src.phone,
    birthDate: nestedData.birthDate ?? src.birthDate,
    programName: nestedData.programName ?? src.programName,
    visitPaths: nestedData.visitPaths ?? src.visitPaths,
  });

  const fallbackNow = new Date().toISOString();
  const createdAt = toIsoTimestamp(src.createdAt ?? src.createdAtIso, fallbackNow);
  const updatedAt = toIsoTimestamp(src.updatedAt ?? src.updatedAtIso, createdAt);

  return {
    id,
    createdAt,
    updatedAt,
    data: sanitized,
  };
}

export function toConsultationSummary(record: ConsultationRecord): ConsultationSummary {
  return {
    id: record.id,
    name: record.data.name,
    gender: record.data.gender,
    phone: record.data.phone,
    birthDate: record.data.birthDate,
    consentAgreed: record.data.consentAgreed === true,
    programName: record.data.programName,
    visitPaths: record.data.visitPaths,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function formatShortChartId(id: string): string {
  const trimmed = String(id ?? '').trim();
  if (trimmed.length <= 8) return trimmed;
  return trimmed.slice(0, 6);
}

/**
 * Strips heavy base64 signature PNG strings before sending records to the
 * server-side Excel generator (`서명완료` / `미서명` only needs presence).
 */
export function buildLeanExportRecords(records: ConsultationRecord[]): ConsultationRecord[] {
  return records.map((record) => ({
    ...record,
    data: {
      ...record.data,
      consentSignature: record.data.consentSignature ? 'signed' : '',
      paymentSignature: record.data.paymentSignature ? 'signed' : '',
    },
  }));
}
