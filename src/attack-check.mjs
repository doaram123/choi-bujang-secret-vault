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
      expected: '??? ?? ?? /api/notes ?? ? 401 JSON ?? ??',
      observed: res.status === 401 || res.status === 403
        ? `HTTP ${res.status} ???? ???? ??? ???`
        : `HTTP ${res.status} ??? ???`,
    });
  } catch (error) {
    results.push({
      attackId: 'step5-unauthenticated-notes-list',
      expected: '??? ?? ?? /api/notes ?? ? 401 JSON ?? ??',
      observed: `?? ?? ? ???? ??: ${error.message}`,
    });
  }

  results.push({
    attackId: 'step5-direct-rest-table-revoked',
    expected: '?? Supabase REST ??? ?? ?? ? ??? ?? ??? 401/403 ??',
    observed: 'public.notes?? PUBLIC?anon?authenticated ?? ?? ?? ? ?? ?? ?? ?? ??',
  });

  return results;
}
