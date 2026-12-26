export function formatKoreanFirebaseAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
      ? error.code
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return '이메일 또는 비밀번호가 일치하지 않습니다.';
    case 'auth/invalid-email':
      return '올바른 이메일 주소를 입력해 주세요.';
    case 'auth/user-disabled':
      return '비활성화된 관리자 계정입니다. Firebase 콘솔에서 계정 상태를 확인해 주세요.';
    case 'auth/too-many-requests':
      return '로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    case 'auth/operation-not-allowed':
      return 'Firebase 콘솔(Authentication → Sign-in method)에서 이메일/비밀번호 로그인을 먼저 활성화해 주세요.';
    case 'auth/network-request-failed':
      return '네트워크 오류가 발생했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.';
    case 'auth/weak-password':
      return '새 비밀번호는 6자 이상으로 설정해 주세요.';
    case 'auth/requires-recent-login':
      return '보안을 위해 다시 로그인한 후 비밀번호를 변경해 주세요.';
    default:
      return '인증 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
  }
}
