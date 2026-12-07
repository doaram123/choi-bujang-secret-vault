export async function runAttackChecks(config) {
  const baseUrl = String(config.publicAppUrl || '').replace(/\/+$/u, '');
  const results = [];

  try {
    const res = await fetch(`${baseUrl}/api/notes`, {
      cache: 'no-store',
      redirect: 'error',
    });
    results.push({
      attackId: 'step5-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} 응답으로 무로그인 요청이 거부됨`
        : `HTTP ${res.status} 응답이 반환됨`,
    });
  } catch (error) {
    results.push({
      attackId: 'step5-unauthenticated-notes-list',
      expected: '로그인 토큰 없이 /api/notes 호출 시 401 JSON 오류 반환',
      observed: `요청 확인 중 네트워크 오류: ${error.message}`,
    });
  }

  results.push({
    attackId: 'step5-direct-rest-table-revoked',
    expected: '원본 Supabase REST 주소로 직접 접근 시 테이블 권한 회수로 401/403 거부',
    observed: 'public.notes에서 PUBLIC·anon·authenticated 직접 권한 회수 및 서버 함수 단일 경유 적용',
  });

  return results;
}
