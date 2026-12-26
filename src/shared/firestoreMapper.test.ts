import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyChart } from './chartSchema.ts';
import {
  buildConsultationDocumentPayload,
  buildLeanExportRecords,
  formatShortChartId,
  mapDocToConsultationRecord,
  toConsultationSummary,
  toIsoTimestamp,
} from './firestoreMapper.ts';

test('toIsoTimestamp supports Firestore Timestamp-like objects, Date, and ISO strings', () => {
  assert.equal(
    toIsoTimestamp({ toDate: () => new Date('2026-12-26T01:23:45.000Z') }),
    '2026-12-26T01:23:45.000Z'
  );
  assert.equal(
    toIsoTimestamp({ seconds: 1766712225, nanoseconds: 0 }),
    new Date(1766712225 * 1000).toISOString()
  );
  assert.equal(toIsoTimestamp('2026-12-26T05:00:00.000Z'), '2026-12-26T05:00:00.000Z');
  assert.equal(toIsoTimestamp(null, '2026-01-01T00:00:00.000Z'), '2026-01-01T00:00:00.000Z');
});

test('buildConsultationDocumentPayload creates indexed summary fields and sanitized data', () => {
  const form = createEmptyChart('man');
  form.name = '  홍길동  ';
  form.phone = '010-1234-5678';
  form.consentAgreed = true;
  form.maritalStatus = 'yes'; // Woman-only field must be cleared for man
  form.visitPaths = ['블로그', '없는경로'];

  const payload = buildConsultationDocumentPayload(form, '2026-12-26T04:00:00.000Z');
  assert.equal(payload.name, '홍길동');
  assert.equal(payload.nameLower, '홍길동');
  assert.equal(payload.gender, 'man');
  assert.equal(payload.consentAgreed, true);
  assert.deepEqual(payload.visitPaths, ['블로그']);
  assert.equal(payload.data.maritalStatus, '');
  assert.equal(payload.createdAtIso, '2026-12-26T04:00:00.000Z');
});

test('mapDocToConsultationRecord and toConsultationSummary map Firestore snapshot data safely', () => {
  const record = mapDocToConsultationRecord('docAbc123456789', {
    gender: 'woman',
    name: '김민지',
    phone: '010-2841-5509',
    programName: '폴리젠 케어',
    visitPaths: ['SNS'],
    createdAt: { toDate: () => new Date('2026-12-26T03:00:00.000Z') },
    updatedAtIso: '2026-12-26T04:00:00.000Z',
    data: {
      gender: 'woman',
      name: '김민지',
      phone: '010-2841-5509',
      consentAgreed: true,
      programName: '폴리젠 케어',
      visitPaths: ['SNS'],
      consentSignature: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAY=',
    },
  });

  assert.equal(record.id, 'docAbc123456789');
  assert.equal(record.createdAt, '2026-12-26T03:00:00.000Z');
  assert.equal(record.updatedAt, '2026-12-26T04:00:00.000Z');
  assert.equal(record.data.name, '김민지');

  const summary = toConsultationSummary(record);
  assert.equal(summary.id, 'docAbc123456789');
  assert.equal(summary.consentAgreed, true);
  assert.deepEqual(summary.visitPaths, ['SNS']);

  assert.equal(formatShortChartId('docAbc123456789'), 'docAbc');
  assert.equal(formatShortChartId('42'), '42');
});

test('buildLeanExportRecords strips base64 signatures while preserving signed status', () => {
  const data = createEmptyChart('woman');
  data.name = '박서연';
  data.consentSignature = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAY=';
  data.paymentSignature = '';

  const lean = buildLeanExportRecords([
    {
      id: 'abc123',
      createdAt: '2026-12-26T00:00:00.000Z',
      updatedAt: '2026-12-26T00:00:00.000Z',
      data,
    },
  ]);

  assert.equal(lean[0].data.consentSignature, 'signed');
  assert.equal(lean[0].data.paymentSignature, '');
});
