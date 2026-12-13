const KNOWN_CVE_PATTERNS = Object.freeze([
  Object.freeze({
    name: 'cve_2021_44228_jndi_lookup',
    confidence: 0.95,
    basis: 'CVE-2021-44228 원격 JNDI 조회 구문 악용 (MITRE ATT&CK T1190)',
  }),
  Object.freeze({
    name: 'cve_2021_44228_probe_or_keyword',
    confidence: 0.65,
    basis: 'CVE-2021-44228 관련 정찰·점검 흔적 및 키워드 탐지 (MITRE ATT&CK T1190)',
  }),
]);

const JNDI_EXPLOIT_RE = /\$\{\s*(?:jndi|\$\{[^}]*\})\s*:/iu;
const PROBE_KEYWORD_RE = /(?:CVE-2021-44228|\bjndi\b|cve-list|lookup-fragment|class-check|log-library)/iu;

export function decide(alert) {
  if (!alert || typeof alert !== 'object') {
    return {
      action: 'record',
      confidence: 0.1,
      reason: 'normal_activity: 유효한 경보 객체가 아님',
    };
  }

  const rule = alert.rule && typeof alert.rule === 'object' ? alert.rule : {};
  const data = alert.data && typeof alert.data === 'object' ? alert.data : {};
  const level = Number(rule.level ?? 0);
  const mitreList = Array.isArray(rule.mitre) ? rule.mitre.map((m) => String(m).toUpperCase()) : [];
  const hasT1190 = mitreList.includes('T1190');

  const url = typeof data.url === 'string' ? data.url : '';
  const useragent = typeof data.useragent === 'string' ? data.useragent : '';
  const description = typeof rule.description === 'string' ? rule.description : '';
  const combinedInput = url + ' ' + useragent;

  // 1) 명확한 원격 JNDI 조회 구문이 요청 머리글이나 인자에 있으면 block (confidence >= 0.85)
  if (JNDI_EXPLOIT_RE.test(combinedInput) && level >= 10) {
    const pat = KNOWN_CVE_PATTERNS[0];
    const countNum = Number(data.count ?? 1);
    const confidence = Number.isFinite(countNum) && countNum >= 4 ? 0.98 : pat.confidence;
    return {
      action: 'block',
      confidence,
      reason: pat.name + ': ' + pat.basis,
    };
  }

  // 2) 원격 조회 구문은 없으나 T1190 의심 규칙(level >= 5)이나 CVE/jndi 정찰 키워드가 있으면 alert (0.5 <= confidence < 0.85)
  if ((hasT1190 && level >= 5) || (PROBE_KEYWORD_RE.test(combinedInput + ' ' + description) && level >= 5)) {
    const pat = KNOWN_CVE_PATTERNS[1];
    const confidence = level >= 8 ? 0.75 : pat.confidence;
    return {
      action: 'alert',
      confidence,
      reason: pat.name + ': ' + pat.basis,
    };
  }

  // 3) 정상 사용자 활동은 record (confidence < 0.5)
  return {
    action: 'record',
    confidence: 0.15,
    reason: 'normal_traffic: 알려진 CVE-2021-44228 악용 및 정찰 신호 없음',
  };
}
