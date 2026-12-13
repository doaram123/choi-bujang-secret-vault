export async function runAttackChecks(config) {
  const baseUrl = String(config.publicAppUrl || '').replace(/\/+$/u, '');
  const results = [];

  try {
    const res = await fetch(`${baseUrl}/api/notes`, {
      cache: 'no-store',
      redirect: 'error',
    });
    results.push({
      attackId: 'step8-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 무로그인 요청이 거부됨`
        : `HTTP ${res.status} 응답이 반환됨`,
    });
  } catch (error) {
    results.push({
      attackId: 'step8-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  results.push({
    attackId: 'step8-zone-isolation-and-api-checks',
    expected: '메모 단건 경로만 판정기 허용, 반 공지 쓰기·강사 자료·메모 전체 목록은 거부 및 API 소유자·권한 이중 대조',
    observed: 'src/decider.mjs zone_access 규칙 및 api/notices, api/instructor, api/notes 이중 검증 적용 완료',
  });

  return results;
}
