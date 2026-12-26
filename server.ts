import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import dotenv from 'dotenv';
import {
  createConsultation,
  deleteConsultation,
  getAllConsultationsForExport,
  getConsultationById,
  getConsultationsByIds,
  getStoredAdminPasswordHash,
  initDatabase,
  listConsultations,
  saveAdminPasswordHash,
  updateConsultation,
} from './server/db.ts';
import { buildConsultationWorkbook } from './server/excelExport.ts';
import { requireFirebaseAdminAuth } from './server/firebaseIdToken.ts';
import {
  checkLoginRateLimit,
  clearLoginFailures,
  createAdminSession,
  extractBearerToken,
  getEnvAdminPassword,
  hashPassword,
  recordLoginFailure,
  requireAdminAuth,
  revokeAdminSession,
  revokeAllAdminSessions,
  verifyPasswordHash,
  verifyPlainPasswordTimingSafe,
} from './server/auth.ts';
import {
  DEFAULT_PAGE_SIZE,
  sanitizePageParam,
  sanitizePageSizeParam,
} from './src/shared/pagination.ts';
import { sanitizeConsultationData, validateConsultationForSubmit } from './src/shared/validation.ts';

dotenv.config();

initDatabase();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.set('trust proxy', true);
app.disable('x-powered-by');
app.use(express.json({ limit: '4mb' }));

// Baseline security headers (avoid X-Frame-Options so AI Studio iframe preview works)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function parseIdParam(rawId: string): number | null {
  if (!/^\d+$/.test(rawId)) return null;
  const num = Number(rawId);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

function getClientIp(req: express.Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function getAdminMode(): 'env' | 'configured' | 'setup_required' {
  if (getEnvAdminPassword()) return 'env';
  if (getStoredAdminPasswordHash()) return 'configured';
  return 'setup_required';
}

// ---------- Admin Auth Routes ----------

app.get('/api/admin/status', (_req, res) => {
  res.json({ mode: getAdminMode() });
});

app.post('/api/admin/setup', (req, res) => {
  if (getAdminMode() !== 'setup_required') {
    res.status(409).json({ error: '이미 관리자 비밀번호가 설정되어 있습니다.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
  if (password.length < 4 || password.length > 64) {
    res.status(400).json({ error: '비밀번호는 4자 이상 64자 이하로 입력해 주세요.' });
    return;
  }
  const hash = hashPassword(password);
  saveAdminPasswordHash(hash);
  const token = createAdminSession();
  res.status(201).json({ token, mode: 'configured' });
});

app.post('/api/admin/login', (req, res) => {
  const ip = getClientIp(req);
  const limit = checkLoginRateLimit(ip);
  if (!limit.allowed) {
    res.status(429).json({
      error: `로그인 시도가 너무 많습니다. ${limit.retryAfterSec}초 후 다시 시도해 주세요.`,
    });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
  if (!password) {
    res.status(400).json({ error: '비밀번호를 입력해 주세요.' });
    return;
  }

  const envPassword = getEnvAdminPassword();
  let matched = false;

  if (envPassword) {
    matched = verifyPlainPasswordTimingSafe(password, envPassword);
  } else {
    const storedHash = getStoredAdminPasswordHash();
    if (!storedHash) {
      res.status(409).json({ error: '관리자 비밀번호가 아직 설정되지 않았습니다.' });
      return;
    }
    matched = verifyPasswordHash(password, storedHash);
  }

  if (!matched) {
    recordLoginFailure(ip);
    res.status(401).json({ error: '비밀번호가 일치하지 않습니다.' });
    return;
  }

  clearLoginFailures(ip);
  const token = createAdminSession();
  res.json({ token, mode: getAdminMode() });
});

app.post('/api/admin/logout', requireAdminAuth, (req, res) => {
  const token = extractBearerToken(req);
  revokeAdminSession(token);
  res.json({ ok: true });
});

app.get('/api/admin/verify', requireAdminAuth, (_req, res) => {
  res.json({ ok: true, mode: getAdminMode() });
});

app.post('/api/admin/change-password', requireAdminAuth, (req, res) => {
  if (getEnvAdminPassword()) {
    res.status(409).json({
      error: '환경변수(ADMIN_PASSWORD)로 관리되는 비밀번호는 앱 설정(Secrets)에서 변경해 주세요.',
    });
    return;
  }

  const currentPassword =
    typeof req.body?.currentPassword === 'string' ? req.body.currentPassword.trim() : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';

  if (!currentPassword || newPassword.length < 4 || newPassword.length > 64) {
    res.status(400).json({ error: '현재 비밀번호와 새 비밀번호(4자 이상 64자 이하)를 정확히 입력해 주세요.' });
    return;
  }

  const storedHash = getStoredAdminPasswordHash();
  if (!storedHash || !verifyPasswordHash(currentPassword, storedHash)) {
    res.status(401).json({ error: '현재 비밀번호가 일치하지 않습니다.' });
    return;
  }

  saveAdminPasswordHash(hashPassword(newPassword));
  revokeAllAdminSessions();
  const nextToken = createAdminSession();
  res.json({ ok: true, token: nextToken });
});

// ---------- Consultation Chart Routes ----------

// Public: Create new customer consultation chart
app.post('/api/consultations', (req, res) => {
  const validation = validateConsultationForSubmit(req.body, { requireSignature: true });
  if (!validation.valid) {
    res.status(400).json({
      error: '필수 입력 항목을 확인해 주세요.',
      fieldErrors: validation.errors,
    });
    return;
  }
  const record = createConsultation(validation.data);
  res.status(201).json({
    id: record.id,
    createdAt: record.createdAt,
    name: record.data.name,
  });
});

// Admin: List & search consultations across all stored records with 30-item pagination
app.get('/api/consultations', requireAdminAuth, (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q : '';
  const page = sanitizePageParam(req.query.page, 1);
  const pageSize = sanitizePageSizeParam(req.query.pageSize, DEFAULT_PAGE_SIZE);
  const result = listConsultations(query, page, pageSize);
  res.json(result);
});

const MAX_EXPORT_SELECTED_IDS = 1000;

function getSeoulDateStamp(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

// Admin: Export consultation charts (Firestore records) to Excel (.xlsx)
app.post('/api/consultations/export', requireFirebaseAdminAuth, async (req, res) => {
  try {
    const mode = req.body?.mode === 'selected' ? 'selected' : 'all';
    const rawQuery = typeof req.body?.q === 'string' ? req.body.q : '';

    let records;
    if (Array.isArray(req.body?.records)) {
      if (req.body.records.length === 0) {
        res.status(400).json({ error: '내보낼 상담차트 데이터가 없습니다.' });
        return;
      }
      if (req.body.records.length > MAX_EXPORT_SELECTED_IDS) {
        res.status(400).json({
          error: `엑셀 다운로드는 한 번에 최대 ${MAX_EXPORT_SELECTED_IDS}건까지 가능합니다.`,
        });
        return;
      }
      records = req.body.records
        .filter((item: unknown): item is Record<string, unknown> => !!item && typeof item === 'object')
        .map((item: Record<string, unknown>) => {
          const rawData =
            item.data && typeof item.data === 'object'
              ? (item.data as Record<string, unknown>)
              : {};
          const sanitized = sanitizeConsultationData(rawData);
          // Preserve lean signature status markers sent by the Firestore client
          sanitized.consentSignature =
            rawData.consentSignature === 'signed' || sanitized.consentSignature ? 'signed' : '';
          sanitized.paymentSignature =
            rawData.paymentSignature === 'signed' || sanitized.paymentSignature ? 'signed' : '';

          const id = typeof item.id === 'string' ? item.id.slice(0, 128) : String(item.id ?? '');
          const createdAt =
            typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString();
          const updatedAt = typeof item.updatedAt === 'string' ? item.updatedAt : createdAt;

          return { id, createdAt, updatedAt, data: sanitized };
        });
    } else if (mode === 'selected') {
      if (!Array.isArray(req.body?.ids)) {
        res.status(400).json({ error: '선택할 상담차트 목록 형식이 올바르지 않습니다.' });
        return;
      }
      const uniqueIds = Array.from(
        new Set<number>(
          req.body.ids
            .map((v: unknown) => (typeof v === 'number' ? v : Number.NaN))
            .filter((n: number) => Number.isSafeInteger(n) && n > 0)
        )
      );
      if (uniqueIds.length === 0) {
        res.status(400).json({ error: '다운로드할 고객을 1명 이상 선택해 주세요.' });
        return;
      }
      if (uniqueIds.length > MAX_EXPORT_SELECTED_IDS) {
        res.status(400).json({
          error: `선택 다운로드는 한 번에 최대 ${MAX_EXPORT_SELECTED_IDS}건까지 가능합니다.`,
        });
        return;
      }
      records = getConsultationsByIds(uniqueIds);
    } else {
      records = getAllConsultationsForExport(rawQuery);
    }

    if (records.length === 0) {
      res.status(404).json({ error: '내보낼 상담차트 데이터가 없습니다.' });
      return;
    }

    const buffer = await buildConsultationWorkbook(records);
    const dateStamp = getSeoulDateStamp();
    const labelSuffix =
      mode === 'selected'
        ? `선택_${records.length}건`
        : rawQuery.trim()
          ? `검색결과_${records.length}건`
          : `전체_${records.length}건`;
    const koFilename = `닥터포헤어_성신여대점_상담차트_${labelSuffix}_${dateStamp}.xlsx`;
    const asciiFallback = `drforhair_charts_${dateStamp}.xlsx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(koFilename)}`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.send(buffer);
  } catch (err) {
    console.error('Excel export failed:', err);
    res.status(500).json({ error: '엑셀 파일 생성 중 오류가 발생했습니다.' });
  }
});

// Admin: Fetch single consultation record
app.get('/api/consultations/:id', requireAdminAuth, (req, res) => {
  const id = parseIdParam(String(req.params.id ?? ''));
  if (!id) {
    res.status(400).json({ error: '잘못된 상담차트 번호입니다.' });
    return;
  }
  const record = getConsultationById(id);
  if (!record) {
    res.status(404).json({ error: '해당 상담차트를 찾을 수 없습니다.' });
    return;
  }
  res.json({ record });
});

// Admin: Update consultation record
app.put('/api/consultations/:id', requireAdminAuth, (req, res) => {
  const id = parseIdParam(String(req.params.id ?? ''));
  if (!id) {
    res.status(400).json({ error: '잘못된 상담차트 번호입니다.' });
    return;
  }
  const sanitized = sanitizeConsultationData(req.body);
  if (!sanitized.name || !sanitized.phone) {
    res.status(400).json({ error: '성명과 연락처는 비워둘 수 없습니다.' });
    return;
  }
  const updated = updateConsultation(id, sanitized);
  if (!updated) {
    res.status(404).json({ error: '해당 상담차트를 찾을 수 없습니다.' });
    return;
  }
  res.json({ record: updated });
});

// Admin: Delete consultation record
app.delete('/api/consultations/:id', requireAdminAuth, (req, res) => {
  const id = parseIdParam(String(req.params.id ?? ''));
  if (!id) {
    res.status(400).json({ error: '잘못된 상담차트 번호입니다.' });
    return;
  }
  const removed = deleteConsultation(id);
  if (!removed) {
    res.status(404).json({ error: '해당 상담차트를 찾을 수 없습니다.' });
    return;
  }
  res.json({ ok: true });
});

// Unknown API routes return JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: '요청한 API 경로를 찾을 수 없습니다.' });
});

async function startServer(): Promise<void> {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const assetsDir = path.resolve(process.cwd(), 'public', 'assets');
    if (fs.existsSync(assetsDir)) {
      app.use('/assets', express.static(assetsDir));
    }
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dr.FORHAIR 성신여대점 consultation server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
