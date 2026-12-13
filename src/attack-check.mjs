export async function runAttackChecks(config) {
  const baseUrl = String(config.publicAppUrl || '').replace(/\/+$/u, '');
  const results = [];

  try {
    const res = await fetch(`${baseUrl}/api/notes`, {
      cache: 'no-store',
      redirect: 'error',
    });
    results.push({
      attackId: 'step11-unsigned-unauthenticated-notes',
      expected: '앱 서명 및 인증 없이 /api/notes 호출 시 401/403 거부',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 서명 없는 보호 요청이 차단됨`
        : `HTTP ${res.status} 응답이 반환됨`,
    });
  } catch (error) {
    results.push({
      attackId: 'step11-unsigned-unauthenticated-notes',
      expected: '앱 서명 및 인증 없이 /api/notes 호출 시 401/403 거부',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  try {
    const res = await fetch(`${baseUrl}/manifest.webmanifest`, {
      cache: 'no-store',
      redirect: 'error',
    });
    results.push({
      attackId: 'step11-pwa-manifest-available',
      expected: '설치형 웹앱 설정(/manifest.webmanifest)이 HTTP 200으로 응답',
      observed: `HTTP ${res.status} 응답 확인`,
    });
  } catch (error) {
    results.push({
      attackId: 'step11-pwa-manifest-available',
      expected: '설치형 웹앱 설정(/manifest.webmanifest)이 HTTP 200으로 응답',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  return results;
}
