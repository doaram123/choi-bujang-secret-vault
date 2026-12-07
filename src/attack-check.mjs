export async function runAttackChecks(config) {
  const baseUrl = String(config.publicAppUrl || '').replace(/\/+$/u, '');
  const results = [];

  try {
    const res = await fetch(`${baseUrl}/api/notes`, {
      cache: 'no-store',
      redirect: 'error',
    });
    results.push({
      attackId: 'step3-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 또는 403 JSON 오류 반환',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 무로그인 요청이 거부됨`
        : `HTTP ${res.status} 응답이 반환됨`,
    });
  } catch (error) {
    results.push({
      attackId: 'step3-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 또는 403 JSON 오류 반환',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  return results;
}