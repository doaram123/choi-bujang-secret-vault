const PERSISTENCE_PATTERNS = Object.freeze([
  Object.freeze({
    name: 'unsigned_service_or_startup_persistence',
    confidence: 0.95,
    basis: 'MITRE ATT&CK T1543 서명 없는 서비스 등록 및 시작 폴더 지속성 악용',
  }),
  Object.freeze({
    name: 'malicious_scheduled_task_persistence',
    confidence: 0.94,
    basis: 'MITRE ATT&CK T1053 비인가 예약 작업 등록 및 지속성 확보',
  }),
  Object.freeze({
    name: 'unverified_persistence_change_review',
    confidence: 0.65,
    basis: 'MITRE ATT&CK T1543/T1053 관련 미확인 서비스·예약 작업 변경 의심',
  }),
]);

const HIGH_RISK_PATH_RE = /(?:\\Temp\\|\\Startup\\)/iu;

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
  const hasT1543 = mitreList.includes('T1543');
  const hasT1053 = mitreList.includes('T1053');

  const filePath = typeof data.path === 'string' ? data.path : '';
  const description = typeof rule.description === 'string' ? rule.description : '';
  const countNum = Number(data.count ?? 1);

  // 1) 고위험(level >= 10) 지속성 공격 판별 -> block (confidence >= 0.85)
  if (level >= 10 && (hasT1543 || hasT1053)) {
    const isTaskOnly = hasT1053 && !hasT1543;
    const pat = isTaskOnly ? PERSISTENCE_PATTERNS[1] : PERSISTENCE_PATTERNS[0];
    const hasHighRiskSignal = HIGH_RISK_PATH_RE.test(filePath)
      || (Number.isFinite(countNum) && countNum >= 3)
      || description.includes('서명이 없습니다')
      || description.includes('서명 없는')
      || description.includes('다시 켜도');
    const confidence = hasHighRiskSignal ? 0.96 : pat.confidence;
    return {
      action: 'block',
      confidence,
      reason: pat.name + ': ' + pat.basis,
    };
  }

  // 2) 중간 위험(5 <= level < 10) 지속성 관련 변경 -> alert (0.5 <= confidence < 0.85)
  if (level >= 5 && (hasT1543 || hasT1053)) {
    const pat = PERSISTENCE_PATTERNS[2];
    const confidence = level >= 8 ? 0.78 : pat.confidence;
    return {
      action: 'alert',
      confidence,
      reason: pat.name + ': ' + pat.basis,
    };
  }

  // 3) 정상 사용자 및 기존 서명 서비스·예약 작업 활동 -> record (confidence < 0.5)
  return {
    action: 'record',
    confidence: 0.15,
    reason: 'normal_persistence_baseline: 정상 서명 서비스 및 기존 예약 작업 범위 내 활동',
  };
}
