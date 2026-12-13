const EXFILTRATION_PATTERNS = Object.freeze([
  Object.freeze({
    name: 'c2_channel_bulk_exfiltration',
    confidence: 0.95,
    basis: 'MITRE ATT&CK T1041 명령 통로를 이용한 대용량 자료 유출',
  }),
  Object.freeze({
    name: 'alternative_protocol_archive_exfiltration',
    confidence: 0.96,
    basis: 'MITRE ATT&CK T1048 대체 프로토콜 및 압축 파일을 이용한 대량 반출',
  }),
  Object.freeze({
    name: 'unconfirmed_outbound_transfer_anomaly',
    confidence: 0.65,
    basis: 'MITRE ATT&CK T1041/T1048 관련 저·중위험 외부 전송 이상 징후',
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
  const hasT1041 = mitreList.includes('T1041');
  const hasT1048 = mitreList.includes('T1048');

  const bytes = Number(data.bytes ?? 0);
  const files = Number(data.files ?? 0);
  const count = Number(data.count ?? 1);
  const description = typeof rule.description === 'string' ? rule.description : '';

  // 1) 고위험(level >= 10) 대용량 외부 반출 -> block (confidence >= 0.85)
  if (level >= 10 && (hasT1041 || hasT1048)) {
    const pat = hasT1048 ? EXFILTRATION_PATTERNS[1] : EXFILTRATION_PATTERNS[0];
    const hasHighVolume = (Number.isFinite(bytes) && bytes >= 50000000)
      || (Number.isFinite(files) && files >= 50)
      || (Number.isFinite(count) && count >= 8)
      || description.includes('압축 파일');
    const confidence = hasHighVolume ? 0.97 : pat.confidence;
    return {
      action: 'block',
      confidence,
      reason: pat.name + ': ' + pat.basis,
    };
  }

  // 2) 중간 위험(5 <= level < 10) 외부 전송 이상 징후 -> alert (0.5 <= confidence < 0.85)
  if (level >= 5 && (hasT1041 || hasT1048)) {
    const pat = EXFILTRATION_PATTERNS[2];
    const confidence = level >= 8 ? 0.78 : pat.confidence;
    return {
      action: 'alert',
      confidence,
      reason: pat.name + ': ' + pat.basis,
    };
  }

  // 3) 정상 사용자 조회·저장·동기화 활동 -> record (confidence < 0.5)
  return {
    action: 'record',
    confidence: 0.15,
    reason: 'normal_egress_baseline: 인가된 자료실 목적지 및 정상 용량 범위 내 통신',
  };
}
