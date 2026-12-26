import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyChart } from './chartSchema';
import {
  formatConsultationSearchMatch,
  isValidSignatureDataUrl,
  sanitizeConsultationData,
  validateConsultationForSubmit,
} from './validation';

const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('validateConsultationForSubmit rejects missing consent, name, phone, and signature', () => {
  const empty = createEmptyChart('woman');
  const result = validateConsultationForSubmit(empty);
  assert.equal(result.valid, false);
  assert.ok(result.errors.consentAgreed);
  assert.ok(result.errors.name);
  assert.ok(result.errors.phone);
  assert.ok(result.errors.consentSignature);
});

test('validateConsultationForSubmit accepts valid customer intake chart', () => {
  const chart = createEmptyChart('man');
  chart.consentAgreed = true;
  chart.name = '김도현';
  chart.phone = '010-1234-5678';
  chart.consentSignature = SAMPLE_PNG;
  chart.visitPaths = ['블로그', 'SNS'];

  const result = validateConsultationForSubmit(chart);
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.data.visitPaths, ['블로그', 'SNS']);
});

test('sanitizeConsultationData strips unrequested fields and invalid enum choices', () => {
  const raw = {
    gender: 'man',
    name: '  박서준  ',
    phone: '010-5555-7777',
    consentAgreed: true,
    consentSignature: SAMPLE_PNG,
    visitPaths: ['블로그', '임의추가항목', '블로그'],
    maritalStatus: 'yes',
    childbirthStatus: 'yes',
    menstruationStatus: 'regular',
    extraInventedField: 'should-be-dropped',
  };

  const sanitized = sanitizeConsultationData(raw);
  assert.equal(sanitized.name, '박서준');
  assert.deepEqual(sanitized.visitPaths, ['블로그']);
  assert.equal(sanitized.maritalStatus, '');
  assert.equal(sanitized.childbirthStatus, '');
  assert.equal(sanitized.menstruationStatus, '');
  assert.equal('extraInventedField' in sanitized, false);
});

test('isValidSignatureDataUrl allows PNG data URLs and blocks script/external URLs', () => {
  assert.equal(isValidSignatureDataUrl(''), true);
  assert.equal(isValidSignatureDataUrl(SAMPLE_PNG), true);
  assert.equal(isValidSignatureDataUrl('javascript:alert(1)'), false);
  assert.equal(isValidSignatureDataUrl('https://evil.example/sig.png'), false);
  assert.equal(isValidSignatureDataUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
});

test('formatConsultationSearchMatch performs case-insensitive substring matching', () => {
  assert.equal(formatConsultationSearchMatch('김민지', '민'), true);
  assert.equal(formatConsultationSearchMatch('김민지', '박'), false);
  assert.equal(formatConsultationSearchMatch('김민지', ''), true);
  assert.equal(formatConsultationSearchMatch('Amy Park', 'amy'), true);
});
