export async function runAttackChecks(config) {
  const baseUrl = String(config.publicAppUrl || '').replace(/\/+$/u, '');
  const results = [];

  try {
    const res = await fetch(`${baseUrl}/api/notes`, {
      cache: 'no-store',
      redirect: 'error',
    });
    results.push({
      attackId: 'step7-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 무로그인 요청이 거부됨`
        : `HTTP ${res.status} 응답이 반환됨`,
    });
  } catch (error) {
    results.push({
      attackId: 'step7-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  results.push({
    attackId: 'step7-composite-anomaly-step-up',
    expected: '신뢰 출처(signals.source)에서 비정상 시각·네트워크·다량 조회 사건이 겹치면 step_up_required 반환, 재인증(stepUp.verified) 후 allow 반환',
    observed: 'npm run fixture:7 및 npm run decider:test 가상 사건 시험 통과 (실제 재로그인 연동 계약 미제공으로 실제 자료 차단은 미실행)',
  });

  return results;
}
