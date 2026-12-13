export async function runAttackChecks(config) {
  const baseUrl = String(config.publicAppUrl || '').replace(/\/+$/u, '');
  const results = [];

  try {
    const res = await fetch(`${baseUrl}/api/notes`, {
      cache: 'no-store',
      redirect: 'error',
    });
    results.push({
      attackId: 'step10-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 무로그인 요청이 거부됨`
        : `HTTP ${res.status} 응답이 반환됨`,
    });
  } catch (error) {
    results.push({
      attackId: 'step10-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  try {
    const res = await fetch(`${baseUrl}/api/notes/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ noteId: '22222222-2222-4222-8222-222222222201' }),
      cache: 'no-store',
      redirect: 'error',
    });
    results.push({
      attackId: 'step10-unauthenticated-restore-route',
      expected: '로그인 토큰 없이 POST /api/notes/restore 호출 시 401/403 거부',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 미인증 복원 요청이 차단됨`
        : `HTTP ${res.status} 응답이 반환됨`,
    });
  } catch (error) {
    results.push({
      attackId: 'step10-unauthenticated-restore-route',
      expected: '로그인 토큰 없이 POST /api/notes/restore 호출 시 401/403 거부',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  return results;
}
