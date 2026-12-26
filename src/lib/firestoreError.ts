import { auth } from './firebase.ts';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const user = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatKoreanFirestoreError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  let detail = raw;
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (typeof parsed.error === 'string') {
      detail = parsed.error;
    }
  } catch {
    // Plain error message
  }

  const lower = detail.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'Firestore 접근 권한이 없습니다. Firebase 콘솔의 보안 규칙(firestore.rules)에서 consultations 컬렉션 권한을 확인해 주세요.';
  }
  if (lower.includes('quota exceeded') || lower.includes('resource-exhausted')) {
    return 'Firestore 일일 사용 한도를 초과했습니다. 한도 초기화(태평양 표준시 자정) 후 다시 시도해 주세요.';
  }
  if (lower.includes('client is offline') || lower.includes('unavailable') || lower.includes('failed to fetch')) {
    return '네트워크 또는 Firestore 서버에 연결할 수 없습니다. 인터넷 연결과 Firebase 설정을 확인해 주세요.';
  }
  if (lower.includes('not-found') || lower.includes('no document to update')) {
    return '해당 상담차트 문서를 Firestore에서 찾을 수 없습니다.';
  }
  return '데이터 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
}
