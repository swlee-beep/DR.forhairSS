import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createEmptyChart } from '../src/shared/chartSchema.ts';
import type {
  ConsultationFormData,
  ConsultationRecord,
  PaginatedConsultationsResponse,
} from '../src/shared/chartSchema.ts';
import { DEFAULT_PAGE_SIZE, computePagination } from '../src/shared/pagination.ts';
import { sanitizeConsultationData } from '../src/shared/validation.ts';

const defaultDbPath = path.resolve(process.cwd(), 'data', 'drforhair.db');
const dbPath =
  process.env.SQLITE_DB_PATH && process.env.SQLITE_DB_PATH.trim().length > 0
    ? path.resolve(process.env.SQLITE_DB_PATH.trim())
    : defaultDbPath;

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);

export function initDatabase(): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS consultations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gender TEXT NOT NULL CHECK(gender IN ('man', 'woman')),
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      birth_date TEXT NOT NULL DEFAULT '',
      consent_agreed INTEGER NOT NULL DEFAULT 0,
      program_name TEXT NOT NULL DEFAULT '',
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_consultations_name ON consultations(name);
    CREATE INDEX IF NOT EXISTS idx_consultations_created_at ON consultations(created_at DESC);

    CREATE TABLE IF NOT EXISTS admin_config (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      password_hash TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  seedInitialSamplesIfNeeded();
}

function seedInitialSamplesIfNeeded(): void {
  const row = db.prepare(`SELECT value FROM app_meta WHERE key = ?`).get('seeded_v1');
  if (row) return;

  const sample1 = createEmptyChart('woman', new Date('2026-12-24T14:20:00+09:00'));
  sample1.consentAgreed = true;
  sample1.consentName = '김민지';
  sample1.name = '김민지';
  sample1.birthDate = '1994-05-18';
  sample1.occupation = '디자이너';
  sample1.phone = '010-2841-5509';
  sample1.address = '서울시 성북구 동소문로 123';
  sample1.email = 'minji.kim@example.com';
  sample1.visitPaths = ['블로그', 'SNS'];
  sample1.height = '163';
  sample1.weight = '52';
  sample1.alcohol = 'yes';
  sample1.alcoholPerWeek = '1회';
  sample1.smoking = 'no';
  sample1.sleepState = ['불규칙'];
  sample1.sleepHours = '6';
  sample1.maritalStatus = 'no';
  sample1.childbirthStatus = 'no';
  sample1.menstruationStatus = 'regular';
  sample1.menstruationCycleDays = '28';
  sample1.contraceptiveStatus = 'no';
  sample1.hairLossDuration = ['6개월'];
  sample1.careExperience = 'no';
  sample1.medicationUse = 'no';
  sample1.scalpProblems = ['가려움', '비듬'];
  sample1.hairType = ['반곱슬모'];
  sample1.hairConditions = ['건조한 모발', '탄력저하 모발'];
  sample1.medicalLeft = ['스트레스를 자주 받는 편이다.', '어깨가 무겁고 목 부위가 뻐근하다.'];
  sample1.medicalRight = ['두피에 기름이 많이 끼는 편이다.', '식사 시간이 불규칙적이다.'];
  sample1.currentShampoo = '닥터포헤어 폴리젠';
  sample1.shampooFrequency = '1';
  sample1.shampooTimes = ['저녁'];
  sample1.brushTypes = ['플라스틱 재질'];
  sample1.brushFrequency = '3';
  sample1.permDye = 'yes';
  sample1.permDyeMonths = '4';
  sample1.programName = '폴리젠 집중 두피케어';
  sample1.totalSessions = '10';
  sample1.programPrice = '1,200,000';
  sample1.paymentMethod = '카드';
  sample1.installmentMonths = '3';
  sample1.paymentYear = '26';
  sample1.paymentMonth = '12';
  sample1.paymentDay = '24';
  sample1.startYear = '26';
  sample1.startMonth = '12';
  sample1.startDay = '24';
  sample1.expirySessions = '10';
  sample1.expiryYear = '27';
  sample1.expiryMonth = '06';
  sample1.expiryDay = '24';
  sample1.nonMemberPrice = '150,000';
  sample1.memberPrice = '120,000';
  sample1.signYear = '26';
  sample1.signMonth = '12';
  sample1.signDay = '24';
  sample1.signName = '김민지';

  const sample2 = createEmptyChart('man', new Date('2026-12-25T11:05:00+09:00'));
  sample2.consentAgreed = true;
  sample2.consentName = '박준호';
  sample2.name = '박준호';
  sample2.birthDate = '1989-11-02';
  sample2.occupation = '회사원';
  sample2.phone = '010-7312-9044';
  sample2.address = '서울시 성북구 보문로 45';
  sample2.email = 'junho.park@example.com';
  sample2.visitPaths = ['간판', '소개'];
  sample2.height = '178';
  sample2.weight = '74';
  sample2.alcohol = 'yes';
  sample2.alcoholPerWeek = '2회';
  sample2.smoking = 'no';
  sample2.sleepState = ['규칙'];
  sample2.sleepHours = '7';
  sample2.hairLossDuration = ['3년'];
  sample2.careExperience = 'yes';
  sample2.careExperienceDetail = '두피 스케일링 관리';
  sample2.medicationUse = 'yes';
  sample2.medicationUseDetail = '피나스테리드 계열 복용';
  sample2.careInstitution = ['병원', '센터'];
  sample2.careMethods = ['약물', '관리'];
  sample2.careDurationMonths = '12';
  sample2.scalpProblems = ['염증', '홍반', '가려움'];
  sample2.hairType = ['직모'];
  sample2.hairConditions = ['탄력저하 모발'];
  sample2.medicalLeft = ['가계에 모발이 가는 사람이 있다.', '두상에 땀이 많이 나는 편이다.'];
  sample2.familyThinningPaternal = true;
  sample2.medicalRight = ['두피가 가렵거나 염증이 있다.', '인스턴트 식품 및 외식이 잦은 편이다.'];
  sample2.currentShampoo = '약산성 기능성 샴푸';
  sample2.shampooFrequency = '1';
  sample2.shampooTimes = ['저녁'];
  sample2.stylingProducts = ['스프레이'];
  sample2.brushTypes = ['나무재질'];
  sample2.brushFrequency = '1';
  sample2.permDye = 'no';

  insertSampleRecord(sample1, '2026-12-24T05:20:00.000Z');
  insertSampleRecord(sample2, '2026-12-25T02:05:00.000Z');

  db.prepare(`INSERT INTO app_meta (key, value) VALUES (?, ?)`).run('seeded_v1', '1');
}

function insertSampleRecord(data: ConsultationFormData, createdAt: string): void {
  db.prepare(`
    INSERT INTO consultations (
      gender, name, phone, birth_date, consent_agreed, program_name, payload_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.gender,
    data.name,
    data.phone,
    data.birthDate,
    data.consentAgreed ? 1 : 0,
    data.programName,
    JSON.stringify(data),
    createdAt,
    createdAt
  );
}

function rowToRecord(row: Record<string, unknown>): ConsultationRecord {
  let parsed: unknown = {};
  try {
    parsed = JSON.parse(String(row.payload_json ?? '{}'));
  } catch {
    parsed = {};
  }
  const sanitized = sanitizeConsultationData(parsed);
  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    data: sanitized,
  };
}

export function listConsultations(
  searchQuery: string = '',
  requestedPage: number = 1,
  pageSize: number = DEFAULT_PAGE_SIZE
): PaginatedConsultationsResponse {
  const trimmed = searchQuery.trim();
  const likePattern = `%${trimmed}%`;

  // Always count and filter across ALL stored records in SQLite (never current page only)
  const countRow = trimmed
    ? db
        .prepare(`SELECT COUNT(*) AS total FROM consultations WHERE name LIKE ?`)
        .get(likePattern)
    : db.prepare(`SELECT COUNT(*) AS total FROM consultations`).get();

  const totalCount = Number(countRow?.total ?? 0);
  const pagination = computePagination(totalCount, requestedPage, pageSize);

  const rows = trimmed
    ? db
        .prepare(
          `SELECT id, gender, name, phone, birth_date, consent_agreed, program_name, payload_json, created_at, updated_at
           FROM consultations
           WHERE name LIKE ?
           ORDER BY created_at DESC, id DESC
           LIMIT ? OFFSET ?`
        )
        .all(likePattern, pagination.pageSize, pagination.offset)
    : db
        .prepare(
          `SELECT id, gender, name, phone, birth_date, consent_agreed, program_name, payload_json, created_at, updated_at
           FROM consultations
           ORDER BY created_at DESC, id DESC
           LIMIT ? OFFSET ?`
        )
        .all(pagination.pageSize, pagination.offset);

  const items = rows.map((row) => {
    let visitPaths: string[] = [];
    try {
      const parsed = JSON.parse(String(row.payload_json ?? '{}')) as { visitPaths?: unknown };
      if (Array.isArray(parsed.visitPaths)) {
        visitPaths = parsed.visitPaths.filter((v): v is string => typeof v === 'string');
      }
    } catch {
      visitPaths = [];
    }
    return {
      id: String(row.id),
      name: String(row.name),
      gender: (row.gender === 'man' ? 'man' : 'woman') as 'man' | 'woman',
      phone: String(row.phone),
      birthDate: String(row.birth_date ?? ''),
      consentAgreed: Number(row.consent_agreed) === 1,
      programName: String(row.program_name ?? ''),
      visitPaths,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  });

  return {
    items,
    pagination: {
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalCount: pagination.totalCount,
      totalPages: pagination.totalPages,
    },
  };
}

export function getConsultationById(id: number): ConsultationRecord | null {
  const row = db
    .prepare(
      `SELECT id, payload_json, created_at, updated_at
       FROM consultations
       WHERE id = ?`
    )
    .get(id);
  if (!row) return null;
  return rowToRecord(row);
}

export function getAllConsultationsForExport(searchQuery: string = ''): ConsultationRecord[] {
  const trimmed = searchQuery.trim();
  const rows = trimmed
    ? db
        .prepare(
          `SELECT id, payload_json, created_at, updated_at
           FROM consultations
           WHERE name LIKE ?
           ORDER BY created_at DESC, id DESC`
        )
        .all(`%${trimmed}%`)
    : db
        .prepare(
          `SELECT id, payload_json, created_at, updated_at
           FROM consultations
           ORDER BY created_at DESC, id DESC`
        )
        .all();
  return rows.map((row) => rowToRecord(row));
}

export function getConsultationsByIds(ids: number[]): ConsultationRecord[] {
  const uniqueIds = Array.from(
    new Set(ids.filter((id) => Number.isSafeInteger(id) && id > 0))
  );
  if (uniqueIds.length === 0) return [];
  const placeholders = uniqueIds.map(() => '?').join(', ');
  const rows = db
    .prepare(
      `SELECT id, payload_json, created_at, updated_at
       FROM consultations
       WHERE id IN (${placeholders})
       ORDER BY created_at DESC, id DESC`
    )
    .all(...uniqueIds);
  return rows.map((row) => rowToRecord(row));
}

export function createConsultation(data: ConsultationFormData): ConsultationRecord {
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO consultations (
        gender, name, phone, birth_date, consent_agreed, program_name, payload_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.gender,
      data.name,
      data.phone,
      data.birthDate,
      data.consentAgreed ? 1 : 0,
      data.programName,
      JSON.stringify(data),
      now,
      now
    );

  const newId = String(result.lastInsertRowid);
  return {
    id: newId,
    createdAt: now,
    updatedAt: now,
    data,
  };
}

export function updateConsultation(id: number, data: ConsultationFormData): ConsultationRecord | null {
  const existing = db.prepare(`SELECT created_at FROM consultations WHERE id = ?`).get(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE consultations
     SET gender = ?, name = ?, phone = ?, birth_date = ?, consent_agreed = ?, program_name = ?, payload_json = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    data.gender,
    data.name,
    data.phone,
    data.birthDate,
    data.consentAgreed ? 1 : 0,
    data.programName,
    JSON.stringify(data),
    now,
    id
  );

  return {
    id: String(id),
    createdAt: String(existing.created_at),
    updatedAt: now,
    data,
  };
}

export function deleteConsultation(id: number): boolean {
  const result = db.prepare(`DELETE FROM consultations WHERE id = ?`).run(id);
  return Number(result.changes) > 0;
}

export function getStoredAdminPasswordHash(): string | null {
  const row = db.prepare(`SELECT password_hash FROM admin_config WHERE id = 1`).get();
  if (!row || typeof row.password_hash !== 'string') return null;
  return row.password_hash;
}

export function saveAdminPasswordHash(hash: string): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO admin_config (id, password_hash, updated_at)
     VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET password_hash = excluded.password_hash, updated_at = excluded.updated_at`
  ).run(hash, now);
}
