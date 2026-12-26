import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const DEFAULT_FIREBASE_PROJECT_ID = 'drforhair-chart';
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: Record<string, string> = {};
let cacheExpiresAt = 0;

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  exp: number;
  iat: number;
  aud: string;
  iss: string;
}

function getFirebaseProjectId(): string {
  const envId = process.env.FIREBASE_PROJECT_ID?.trim();
  return envId || DEFAULT_FIREBASE_PROJECT_ID;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const raw = Buffer.from(segment, 'base64url').toString('utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (Object.keys(cachedCerts).length > 0 && now < cacheExpiresAt) {
    return cachedCerts;
  }

  const response = await fetch(GOOGLE_CERTS_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch Firebase public certificates (${response.status})`);
  }

  const certs = (await response.json()) as Record<string, string>;
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000;

  cachedCerts = certs;
  cacheExpiresAt = now + Math.max(ttlMs, 60_000);
  return cachedCerts;
}

/**
 * Cryptographically verifies a Firebase Auth ID token against public x509 certs.
 * Accepts optional `certsOverride` and `nowSecOverride` for deterministic unit testing.
 */
export async function verifyFirebaseIdToken(
  token: string,
  options: {
    projectId?: string;
    certsOverride?: Record<string, string>;
    nowSecOverride?: number;
  } = {}
): Promise<VerifiedFirebaseToken | null> {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: unknown; kid?: unknown }>(headerB64);
  if (!header || header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }

  const payload = decodeBase64UrlJson<Record<string, unknown>>(payloadB64);
  if (!payload) return null;

  const projectId = options.projectId || getFirebaseProjectId();
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  const nowSec = options.nowSecOverride ?? Math.floor(Date.now() / 1000);

  const aud = typeof payload.aud === 'string' ? payload.aud : '';
  const iss = typeof payload.iss === 'string' ? payload.iss : '';
  const sub = typeof payload.sub === 'string' ? payload.sub : '';
  const exp = typeof payload.exp === 'number' ? payload.exp : 0;
  const iat = typeof payload.iat === 'number' ? payload.iat : 0;

  if (aud !== projectId) return null;
  if (iss !== expectedIssuer) return null;
  if (!sub || sub.length > 128) return null;
  if (exp <= nowSec) return null;
  if (iat > nowSec + 60) return null;

  const certs = options.certsOverride ?? (await fetchGooglePublicCerts());
  const certPem = certs[header.kid];
  if (!certPem) return null;

  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const signatureBuffer = Buffer.from(signatureB64, 'base64url');
    const valid = verifier.verify(certPem, signatureBuffer);
    if (!valid) return null;

    return {
      uid: sub,
      email: typeof payload.email === 'string' ? payload.email : '',
      exp,
      iat,
      aud,
      iss,
    };
  } catch {
    return null;
  }
}

function extractBearer(req: Request): string {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

export async function requireFirebaseAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: '관리자 인증이 필요합니다. 다시 로그인해 주세요.' });
    return;
  }
  try {
    const verified = await verifyFirebaseIdToken(token);
    if (!verified) {
      res.status(401).json({ error: '유효하지 않거나 만료된 로그인 토큰입니다. 다시 로그인해 주세요.' });
      return;
    }
    next();
  } catch (err) {
    console.error('Firebase token verification error:', err);
    res.status(500).json({ error: '관리자 인증을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
  }
}
