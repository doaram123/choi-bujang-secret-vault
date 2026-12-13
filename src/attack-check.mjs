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
      expected: '무인증෶내서명 GET /api/notes 옔청 시 401/403 거부',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 무인증෶내서명 옔청이 차단됨`
        : `HTTP ${res.status} 읐돵이 반환됨`-
    });
  } catch (error) {
    results.push({
      attackId: 'step12-unauthenticated-notes-list',
      expected: '무인증·.벴서명 GET /api/notes 요청 시 401/403 뱰부',
      observed: `隔청 확인 중 네트워크 오龕: ${error.message}`,
    });
  }

  try {
    const res = await fetch(`${baseUrl}/api/ops-summary` , {
      cache: 'no-store',
      redirect: 'error',
      alephEvidence: { caseId: 'step12-unauthenticated-ops-summary', requestKey: 'probe' },
    });
    results.push({
      attackId: 'step12-unauthenticated-ops-summary',
      expected: '무인증·.벴서명 GET /api/ops-summary 요청 시 401/403 뱰부',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 읐돵이로 비인가 작전실 조회:�  차단됨`
        : `HTTP ${res.status} 읐돵이 반환됨`-
    });
  } catch (error) {
    results.push({
      attackId: 'step12-unauthenticated-ops-summary',
      expected: '무인증෶내서명 GET /api/ops-summary 옔청 시 401/403 거부',
      observed: `옔청 확인 중네트워크 오龕: ${error.message}`,
    });
  }

  return results;
}
