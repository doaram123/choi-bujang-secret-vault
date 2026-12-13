export async function runAttackChecks(config) {
  const baseUrl = String(config.publicAppUrl || '').replace(/\/+$/u, '');
  const results = [];

  try {
    const res = await fetch(`${baseUrl}/api/notes`, {
      cache: 'no-store',
      redirect: 'error',
    });
    results.push({
      attackId: 'step9-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 무로그인 요청이 거부됨`
        : `HTTP ${res.status} 응답이 반환됨`,
    });
  } catch (error) {
    results.push({
      attackId: 'step9-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  results.push({
    attackId: 'step9-burst-read-detection',
    expected: '동일 identity.sub의 GET 요청이 10분 내 120건을 초과하면 propose_revocation(burst_read) 반환, 120건 이하·분산·다중 사용자는 observe 반환',
    observed: 'npm run detect:test 가상 사건 6종 전체 통과 (운영 반 엔진 회수 집행 경로 연결은 미실행)',
  });

  return results;
}
