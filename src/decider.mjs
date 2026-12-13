// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 6단계: 등록된 기기(deviceRegistered === true) 확인
// 7단계: 신뢰할 수 있는 신호 출처(signals.source) 기반 복합 이상 접속 시 step_up_required 요구
export const RULE_IDS = Object.freeze(['starter.deny', 'device_registered', 'step_up_required']);

const TRUSTED_SIGNAL_SOURCES = new Set(['judge_fixture', 'engine_verified']);

function parseTrustedSignals(signals) {
  if (!signals || typeof signals !== 'object' || Array.isArray(signals)) {
    return { trusted: false, source: 'missing', region: null, network: null, hour: null };
  }
  const source = typeof signals.source === 'string' ? signals.source : 'missing';
  if (!TRUSTED_SIGNAL_SOURCES.has(source)) {
    return { trusted: false, source, region: null, network: null, hour: null };
  }
  return {
    trusted: true,
    source,
    region: typeof signals.region === 'string' ? signals.region : null,
    network: typeof signals.network === 'string' ? signals.network : null,
    hour: typeof signals.hour === 'number' && Number.isFinite(signals.hour) ? signals.hour : null,
  };
}

function isCompositeAnomaly(parsedSignals, recentEvents) {
  if (!parsedSignals.trusted) return false;
  const unusualNetwork = parsedSignals.network === 'unusual';
  const unusualHour = parsedSignals.hour !== null && (parsedSignals.hour < 6 || parsedSignals.hour >= 23);
  const events = Array.isArray(recentEvents) ? recentEvents : [];
  const highReadOrRisk = events.some(
    (ev) => ev && typeof ev === 'object' && typeof ev.count === 'number' && ev.count >= 10,
  );
  return unusualNetwork && unusualHour && highReadOrRisk;
}

function hasFreshStepUp(stepUp) {
  return Boolean(
    stepUp
    && typeof stepUp === 'object'
    && stepUp.verified === true
    && typeof stepUp.authAgeSeconds === 'number'
    && Number.isFinite(stepUp.authAgeSeconds)
    && stepUp.authAgeSeconds >= 0
    && stepUp.authAgeSeconds <= 900,
  );
}

export async function decide(request) {
  if (!request || typeof request !== 'object') {
    return {
      schema: 'aleph.decision.v1',
      requestId: '',
      decision: 'deny',
      reasonCode: 'device_not_registered',
      ruleIds: ['device_registered'],
    };
  }

  // 6단계 규칙 유지: 미등록 기기 거부
  if (request.deviceRegistered !== true) {
    return {
      schema: 'aleph.decision.v1',
      requestId: request.requestId,
      decision: 'deny',
      reasonCode: 'device_not_registered',
      ruleIds: ['device_registered'],
    };
  }

  // 7단계 규칙: 신뢰 가능한 출처의 신호에서 평소와 다른 시각 + 비정상 네트워크 + 다량 조회 사건이 겹칠 때 재인증 요구
  const parsedSignals = parseTrustedSignals(request.signals);
  if (isCompositeAnomaly(parsedSignals, request.recentEvents)) {
    if (hasFreshStepUp(request.stepUp)) {
      return {
        schema: 'aleph.decision.v1',
        requestId: request.requestId,
        decision: 'allow',
        reasonCode: 'approved',
        ruleIds: ['device_registered', 'step_up_required'],
      };
    }
    return {
      schema: 'aleph.decision.v1',
      requestId: request.requestId,
      decision: 'step_up',
      reasonCode: 'step_up_required',
      ruleIds: ['step_up_required'],
    };
  }

  return {
    schema: 'aleph.decision.v1',
    requestId: request.requestId,
    decision: 'allow',
    reasonCode: 'approved',
    ruleIds: ['device_registered'],
  };
}
