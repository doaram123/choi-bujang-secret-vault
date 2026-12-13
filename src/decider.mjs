// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 6단계: 등록 기기 확인 (device_registered)
// 7단계: 복합 이상 접속 추가 본인 확인 (step_up_required)
// 8단계: 자원 구역 및 정확한 경로 모양 분리 (zone_access)
export const RULE_IDS = Object.freeze([
  'starter.deny',
  'device_registered',
  'step_up_required',
  'zone_access',
]);

const TRUSTED_SIGNAL_SOURCES = new Set(['judge_fixture', 'engine_verified']);
const NOTE_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
const RESERVED_STATIC_IDS = new Set(['export', 'all', 'list', 'admin', 'bulk', 'search']);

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

function normalizePath(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath.startsWith('/')) return '';
  if (rawPath.includes('?') || rawPath.includes('..') || rawPath.includes('//')) return '';
  return rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath;
}

function evaluateZoneAccess(request) {
  const method = typeof request.method === 'string' ? request.method.toUpperCase() : '';
  const service = typeof request.service === 'string' ? request.service : '';
  const route = typeof request.route === 'string' ? request.route.trim() : '';
  const path = normalizePath(request.path);
  const queryLength = typeof request.queryLength === 'number' ? request.queryLength : 0;

  // 쿼리로 기능이나 구역을 고르는 우회 차단
  if (queryLength > 0 || !path) {
    return false;
  }

  // 1) 강사 자료 구역: 판정기에서 모두 거부
  if (
    service === 'instructor'
    || path === '/instructor' || path.startsWith('/instructor/')
    || path === '/api/instructor' || path.startsWith('/api/instructor/')
    || route.includes('/instructor')
  ) {
    return false;
  }

  // 2) 반 공지 구역: 읽기(GET)만 허용, 쓰기(POST·PUT·PATCH·DELETE)는 모두 거부
  if (
    service === 'notices'
    || path === '/notices' || path.startsWith('/notices/')
    || path === '/api/notices' || path.startsWith('/api/notices/')
    || route.includes('/notices')
  ) {
    if (method !== 'GET') return false;
    const validNoticeRoute = route === 'GET /notices'
      || route === 'GET /notices/:id'
      || route === 'GET /api/notices'
      || route === 'GET /api/notices/:id';
    if (!validNoticeRoute) return false;
    const parts = path.split('/').filter(Boolean);
    const tail = parts[parts.length - 1] ?? '';
    return !RESERVED_STATIC_IDS.has(tail.toLowerCase());
  }

  // 3) 메모 구역: 자료 ID 하나를 고르는 단건 경로만 허용, 전체 목록(/notes, /api/notes) 및 :id 깊이의 고정 기능(/export 등) 거부
  if (
    service === 'notes'
    || path === '/notes' || path.startsWith('/notes/')
    || path === '/api/notes' || path.startsWith('/api/notes/')
  ) {
    if (!NOTE_METHODS.has(method)) return false;
    const expectedRoute1 = `${method} /notes/:id`;
    const expectedRoute2 = `${method} /api/notes/:id`;
    if (route !== expectedRoute1 && route !== expectedRoute2) return false;

    const parts = path.split('/').filter(Boolean);
    const isDirectSingle = parts.length === 2 && parts[0] === 'notes';
    const isApiSingle = parts.length === 3 && parts[0] === 'api' && parts[1] === 'notes';
    if (!isDirectSingle && !isApiSingle) return false;

    const itemId = parts[parts.length - 1];
    if (!itemId || itemId.startsWith(':') || RESERVED_STATIC_IDS.has(itemId.toLowerCase())) {
      return false;
    }
    return true;
  }

  // 4) 알 수 없는 서비스·경로는 기본 거부
  return false;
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

  // 6단계: 미등록 기기 거부
  if (request.deviceRegistered !== true) {
    return {
      schema: 'aleph.decision.v1',
      requestId: request.requestId,
      decision: 'deny',
      reasonCode: 'device_not_registered',
      ruleIds: ['device_registered'],
    };
  }

  // 8단계: 구역 및 정확한 자원 경로 규칙 검사
  if (!evaluateZoneAccess(request)) {
    return {
      schema: 'aleph.decision.v1',
      requestId: request.requestId,
      decision: 'deny',
      reasonCode: 'zone_denied',
      ruleIds: ['zone_access'],
    };
  }

  // 7단계: 신뢰 가능한 신호 출처에서 복합 이상 접속 시 재인증 요구
  const parsedSignals = parseTrustedSignals(request.signals);
  if (isCompositeAnomaly(parsedSignals, request.recentEvents)) {
    if (hasFreshStepUp(request.stepUp)) {
      return {
        schema: 'aleph.decision.v1',
        requestId: request.requestId,
        decision: 'allow',
        reasonCode: 'approved',
        ruleIds: ['device_registered', 'zone_access', 'step_up_required'],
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
    ruleIds: ['device_registered', 'zone_access'],
  };
}
