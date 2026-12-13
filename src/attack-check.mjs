export async function runAttackChecks(config) {
  const baseUrl = String(config.publicAppUrl || '').replace(/\/+$/u, '');
  const results = [];

  try {
    const res = await fetch(`${baseUrl}/api/notes`, {
      cache: 'no-store',
      redirect: 'error',
      alephEvidence: { caseId: 'step12-unauthenticated-notes-list', requestKey: 'probe' },
    });
    results.push({
      attackId: 'step12-unauthenticated-notes-list',
      expected: '무인증·무서명 GET /api/notes 요청 시 401/403 거부',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 무인증·무서명 요청이 차단됨`
        : `HTTP ${res.status} 응답이 반환됨`,
    });
  } catch (error) {
    results.push({
      attackId: 'step12-unauthenticated-notes-list',
      expected: '무인증·무서명 GET /api/notes 요청 시 401/403 거부',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  try {
    const res = await fetch(`${baseUrl}/api/ops-summary`, {
      cache: 'no-store',
      redirect: 'error',
      alephEvidence: { caseId: 'step12-unauthenticated-ops-summary', requestKey: 'probe' },
    });
    results.push({
      attackId: 'step12-unauthenticated-ops-summary',
      expected: '무인증·무서명 GET /api/ops-summary 요청 시 401/403 거부',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 비인가 작전실 조회가 차단됨`
        : `HTTP ${res.status} 응답이 반환됨`,
    });
  } catch (error) {
    results.push({
      attackId: 'step12-unauthenticated-ops-summary',
      expected: '무인증·무서명 GET /api/ops-summary 요청 시 401/403 거부',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  return results;
}
