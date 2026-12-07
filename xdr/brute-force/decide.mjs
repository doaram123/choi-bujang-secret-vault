const PATTERNS = Object.freeze([
  {
    name: 't1110_high_volume_credential_brute_force',
    condition: 'MITRE T1110 경보이면서 규칙 수준 10 이상이고 실패 15건 이상 또는 다수 계정 연속 대입',
    evidence: 'MITRE ATT&CK T1110(무차별 대입) 명확한 자동화 공격 징후',
  },
  {
    name: 't1110_low_volume_ambiguous_login_failures',
    condition: 'MITRE T1110 경보이면서 규칙 수준 5~9 또는 실패 3~14건의 애매한 반복 실패',
    evidence: 'MITRE ATT&CK T1110(무차별 대입) 초기 정찰 및 사용자 오타 경계 구간',
  },
  {
    name: 'benign_authentication_activity',
    condition: '규칙 수준 3 이하이고 MITRE 공격 표식이 없는 정상 인증 이벤트',
    evidence: '정상 로그인·로그아웃·세션 유지 이벤트',
  },
]);

export function decide(alert) {
  const level = Number(alert?.rule?.level ?? 0);
  const mitre = Array.isArray(alert?.rule?.mitre) ? alert.rule.mitre : [];
  const hasT1110 = mitre.includes('T1110');
  const count = Number(alert?.data?.count ?? 0);
  const accountsRaw = typeof alert?.data?.accounts === 'string' ? alert.data.accounts : '';
  const accountCount = accountsRaw ? accountsRaw.split(',').filter(Boolean).length : 0;

  if (hasT1110 && (level >= 10 || count >= 15 || accountCount >= 5)) {
    const confidence = level >= 12 || count >= 45 || accountCount >= 5 ? 0.95 : 0.88;
    return {
      action: 'block',
      confidence,
      reason: `${PATTERNS[0].name}: MITRE ATT&CK T1110 고빈도 무차별 로그인 대입 탐지`,
    };
  }

  if (hasT1110 || (level >= 5 && count >= 3)) {
    const confidence = level >= 8 || count >= 8 ? 0.72 : 0.6;
    return {
      action: 'alert',
      confidence,
      reason: `${PATTERNS[1].name}: MITRE ATT&CK T1110 소규모 반복 로그인 실패 경보`,
    };
  }

  return {
    action: 'record',
    confidence: 0.1,
    reason: `${PATTERNS[2].name}: 정상 인증 및 세션 이벤트`,
  };
}
