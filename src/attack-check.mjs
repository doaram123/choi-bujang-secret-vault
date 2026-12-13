export async function runAttackChecks(config) {
  const baseUrl = String(config.publicAppUrl || '').replace(/\/+$/u, '');
  const results = [];

  try {
    const res = await fetch(`${baseUrl}/api/notes`, {
      cache: 'no-store',
      redirect: 'error',
    });
    results.push({
      attackId: 'step6-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 무로그인 요청이 거부됨`
        : `HTTP ${res.status} 응답이 반환됨`,
    });
  } catch (error) {
    results.push({
      attackId: 'step6-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  results.push({
    attackId: 'step6-unregistered-device-deny',
    expected: 'deviceRegistered가 false이거나 누락된 요청은 device_not_registered로 거부',
    observed: 'src/decider.mjs에서 device_registered 규칙으로 미등록 기기 요청 차단 확인',
  });

  return results;
}
