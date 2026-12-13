// 9단계에서 학생이 채우는 탐지 함수입니다.
// 반 엔진이 검증한 사건의 at, method, identity.sub 세 값만 읽어 10분 내 120건 초과 GET 조회 폭주(burst_read)를 탐지합니다.
const TEN_MINUTES_MS = 10 * 60 * 1000;
const BURST_READ_THRESHOLD = 120;

export function detect(events) {
  if (!Array.isArray(events)) {
    throw new TypeError('invalid_detection_events');
  }

  const timestampsBySub = new Map();

  for (const event of events) {
    if (!event || typeof event !== 'object') continue;
    const method = typeof event.method === 'string' ? event.method.toUpperCase() : '';
    if (method !== 'GET') continue;

    const sub = typeof event.identity?.sub === 'string' ? event.identity.sub.trim() : '';
    if (!sub) continue;

    const atMs = typeof event.at === 'string' ? Date.parse(event.at) : Number.NaN;
    if (!Number.isFinite(atMs)) continue;

    let list = timestampsBySub.get(sub);
    if (!list) {
      list = [];
      timestampsBySub.set(sub, list);
    }
    list.push(atMs);
  }

  for (const [sub, times] of timestampsBySub.entries()) {
    if (times.length <= BURST_READ_THRESHOLD) continue;
    times.sort((a, b) => a - b);

    let left = 0;
    for (let right = 0; right < times.length; right += 1) {
      while (times[right] - times[left] > TEN_MINUTES_MS) {
        left += 1;
      }
      const windowCount = right - left + 1;
      if (windowCount > BURST_READ_THRESHOLD) {
        return {
          action: 'propose_revocation',
          reasonCode: 'burst_read',
          subject: sub,
        };
      }
    }
  }

  return { action: 'observe' };
}
