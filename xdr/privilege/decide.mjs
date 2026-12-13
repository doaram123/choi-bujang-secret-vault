const PRIVILEGE_PATTERNS = Object.freeze([
  Object.freeze({
    name: 'unauthorized_admin_group_escalation',
    confidence: 0.95,
    basis: 'MITRE ATT&CK T1078 유효 계정 도용 및 관리자 그룹 비인가 편입',
  }),
  Object.freeze({
    name: 'privileged_command_exploitation',
    confidence: 0.94,
    basis: 'MITRE ATT&CK T1068 취약점·세션 악용을 통한 비정상 관리자 명령 실행',
  }),
  Object.freeze({
    name: 'low_severity_privilege_or_group_anomaly',
    confidence: 0.65,
    basis: 'MITRE ATT&CK T1068/T1078 관련 저위험 권한 변경 및 단발성 상승 의심',
  }),
]);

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
  const hasT1068 = mitreList.includes('T1068');
  const hasT1078 = mitreList.includes('T1078');

  const group = typeof data.group === 'string' ? data.group.toLowerCase() : '';
  const description = typeof rule.description === 'string' ? rule.description : '';
  const countNum = Number(data.count ?? 1);

  // 1) 고위험(level >= 10) 권한 상승·관리자 그룹 추가·비정상 관리자 명령 실행 -> block (confidence >= 0.85)
  if (level >= 10 && (hasT1068 || hasT1078)) {
    const isAdminGroup = group === 'administrators' || description.includes('관리자 그룹');
    const pat = isAdminGroup && !hasT1068 ? PRIVILEGE_PATTERNS[0] : PRIVILEGE_PATTERNS[1];
    const hasCompoundSignal = (hasT1068 && hasT1078)
      || (Number.isFinite(countNum) && countNum >= 2)
      || description.includes('다른 계정의 권한')
      || description.includes('관리자 그룹');
    const confidence = hasCompoundSignal ? 0.97 : pat.confidence;
    return {
      action: 'block',
      confidence,
      reason: pat.name + ': ' + pat.basis,
    };
  }

  // 2) 중간 위험(5 <= level < 10) 비관리자 그룹·취소/실패한 상승 시도 -> alert (0.5 <= confidence < 0.85)
  if (level >= 5 && (hasT1068 || hasT1078)) {
    const pat = PRIVILEGE_PATTERNS[2];
    const confidence = level >= 8 ? 0.78 : pat.confidence;
    return {
      action: 'alert',
      confidence,
      reason: pat.name + ': ' + pat.basis,
    };
  }

  // 3) 정상 로그인 및 기존 관리·서비스 계정 활동 -> record (confidence < 0.5)
  return {
    action: 'record',
    confidence: 0.15,
    reason: 'normal_privilege_baseline: 정상 인증 및 인가된 계정·그룹 조회 활동',
  };
}
