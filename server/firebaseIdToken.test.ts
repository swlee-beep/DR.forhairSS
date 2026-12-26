import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { verifyFirebaseIdToken } from './firebaseIdToken.ts';

function createTestRsaPair() {
  return crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
}

function signTestJwt(
  privateKey: string,
  kid: string,
  payload: Record<string, unknown>
): string {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${body}`);
  signer.end();
  const sig = signer.sign(privateKey).toString('base64url');
  return `${header}.${body}.${sig}`;
}

test('verifyFirebaseIdToken accepts valid RS256 token and extracts claims', async () => {
  const { publicKey, privateKey } = createTestRsaPair();
  const nowSec = 1_766_700_000;
  const token = signTestJwt(privateKey, 'test-kid-1', {
    aud: 'drforhair-chart',
    iss: 'https://securetoken.google.com/drforhair-chart',
    sub: 'uid-admin-1',
    email: 'admin@drforhair.example',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });

  const verified = await verifyFirebaseIdToken(token, {
    projectId: 'drforhair-chart',
    certsOverride: { 'test-kid-1': publicKey },
    nowSecOverride: nowSec,
  });

  assert.ok(verified);
  assert.equal(verified.uid, 'uid-admin-1');
  assert.equal(verified.email, 'admin@drforhair.example');
});

test('verifyFirebaseIdToken rejects expired, wrong-project, and tampered tokens', async () => {
  const { publicKey, privateKey } = createTestRsaPair();
  const nowSec = 1_766_700_000;
  const certs = { 'test-kid-1': publicKey };

  // Expired
  const expiredToken = signTestJwt(privateKey, 'test-kid-1', {
    aud: 'drforhair-chart',
    iss: 'https://securetoken.google.com/drforhair-chart',
    sub: 'uid-1',
    iat: nowSec - 4000,
    exp: nowSec - 10,
  });
  assert.equal(
    await verifyFirebaseIdToken(expiredToken, { projectId: 'drforhair-chart', certsOverride: certs, nowSecOverride: nowSec }),
    null
  );

  // Wrong project audience
  const wrongAudToken = signTestJwt(privateKey, 'test-kid-1', {
    aud: 'other-project',
    iss: 'https://securetoken.google.com/drforhair-chart',
    sub: 'uid-1',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });
  assert.equal(
    await verifyFirebaseIdToken(wrongAudToken, { projectId: 'drforhair-chart', certsOverride: certs, nowSecOverride: nowSec }),
    null
  );

  // Tampered payload
  const validToken = signTestJwt(privateKey, 'test-kid-1', {
    aud: 'drforhair-chart',
    iss: 'https://securetoken.google.com/drforhair-chart',
    sub: 'uid-1',
    iat: nowSec - 10,
    exp: nowSec + 3600,
  });
  const [h, , s] = validToken.split('.');
  const forgedPayload = Buffer.from(
    JSON.stringify({
      aud: 'drforhair-chart',
      iss: 'https://securetoken.google.com/drforhair-chart',
      sub: 'uid-attacker',
      iat: nowSec - 10,
      exp: nowSec + 3600,
    })
  ).toString('base64url');
  assert.equal(
    await verifyFirebaseIdToken(`${h}.${forgedPayload}.${s}`, {
      projectId: 'drforhair-chart',
      certsOverride: certs,
      nowSecOverride: nowSec,
    }),
    null
  );
});
