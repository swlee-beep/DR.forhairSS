import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAdminSession,
  hashPassword,
  isValidAdminSession,
  revokeAdminSession,
  verifyPasswordHash,
  verifyPlainPasswordTimingSafe,
} from './auth';

test('hashPassword and verifyPasswordHash validate matching and non-matching passwords', () => {
  const hash = hashPassword('clinic2026!');
  assert.ok(hash.startsWith('scrypt:'));
  assert.equal(verifyPasswordHash('clinic2026!', hash), true);
  assert.equal(verifyPasswordHash('wrong-pass', hash), false);
  assert.equal(verifyPasswordHash('clinic2026!', 'invalid-format'), false);
});

test('admin session token lifecycle works cleanly', () => {
  const token = createAdminSession();
  assert.equal(isValidAdminSession(token), true);
  assert.equal(isValidAdminSession('unknown-token'), false);
  revokeAdminSession(token);
  assert.equal(isValidAdminSession(token), false);
});

test('verifyPlainPasswordTimingSafe compares exact strings', () => {
  assert.equal(verifyPlainPasswordTimingSafe('secret-pass', 'secret-pass'), true);
  assert.equal(verifyPlainPasswordTimingSafe('secret-pas', 'secret-pass'), false);
});
