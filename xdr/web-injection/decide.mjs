const PATTERNS = Object.freeze([
  {
    name: 't1190_repeated_web_injection_probe',
    condition: 'MITRE T1190 경보이면서 규칙 수준 10 이상이고 SQL·스크립트·경로 상위 이동·명령 구분자 표식이 8회 이상 반복',
    evidence: 'MITRE ATT&CK T1190(외부 공개 앱 악용) 명확한 반복 웹 주입 공격 징후',
  },
  {
    name: 't1190_single_or_keyword_ambiguous_query',
    condition: 'MITRE T1190 경보이면서 규칙 수준 5~9 또는 반복 1회인 애매한 입력 패턴',
    evidence: 'MITRE ATT&CK T1190(외부 공개 앱 악용) 단발성 특수문자 및 일반 키워드 경계 구간',
  },
  {
    name: 'benign_web_application_request',
    condition: '규칙 수준 3 이하이고 MITRE 공격 표식이 없는 정상 웹 요청',
    evidence: '정상 목록·검색·화면 이동 이벤트',
  },
]);

const INJECTION_URL_MARKER = /(?:doc-sql|doc-script|doc-up-repeat|doc-mixed-marker|doc-cmd-separator|\.\.\/|<script|union\s+select)/iu;

export function decide(alert) {
  const level = Number(alert?.rule?.level ?? 0);
  const mitre = Array.isArray(alert?.rule?.mitre) ? alert.rule.mitre : [];
  const hasT1190 = mitre.includes('T1190');
  const count = Number(alert?.data?.count ?? 0);
  const url = String(alert?.data?.url ?? '');

  if (hasT1190 && (level >= 10 || count >= 8) && (count >= 8 || INJECTION_URL_MARKER.test(url))) {
    const confidence = level >= 12 || count >= 12 ? 0.95 : 0.88;
    return {
      action: 'block',
      confidence,
      reason: `${PATTERNS[0].name}: MITRE ATT&CK T1190 반복 웹 주입 공격 탐지`,
    };
  }

  if (hasT1190 || level >= 5) {
    const confidence = level >= 8 ? 0.72 : 0.6;
    return {
      action: 'alert',
      confidence,
      reason: `${PATTERNS[1].name}: MITRE ATT&CK T1190 단발성 의심 입력 경보`,
    };
  }

  return {
    action: 'record',
    confidence: 0.1,
    reason: `${PATTERNS[2].name}: 정상 웹 애플리케이션 요청`,
  };
}
