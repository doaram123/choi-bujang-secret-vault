// 이 파일은 학생이 같은 프로젝트에서 이어서 구현합니다.
// 제공 UI를 받은 것만으로 단계 완료를 인정하지 않습니다.

const DEVICE_STATUS_LABELS = {
  compliant: '보안 기준 충족',
  noncompliant: '보안 기준 미충족',
  unknown: '확인 불가',
};

const SESSION_STATUS_LABELS = {
  active: '활성',
  expired: '만료',
  revoked: '철회됨',
  unknown: '확인 불가',
};

const MODE_LABELS = {
  demo: '예제 자료',
  disconnected: '연결 없음',
  unknown: '확인 불가',
};

function makeEl(tag, text, attrs = {}) {
  const el = document.createElement(tag);
  if (text !== undefined && text !== null) {
    el.textContent = String(text);
  }
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      el.setAttribute(k, String(v));
    }
  }
  return el;
}

function getModeLabel(mode) {
  return MODE_LABELS[mode] || '확인 불가';
}

function getDeviceStatusLabel(status) {
  return DEVICE_STATUS_LABELS[status] || '확인 불가';
}

function getSessionStatusLabel(status) {
  return SESSION_STATUS_LABELS[status] || '확인 불가';
}

function isAbnormalDeviceStatus(status) {
  return status === 'noncompliant' || status === 'unknown';
}

function isAbnormalSessionStatus(status) {
  return status === 'expired' || status === 'revoked' || status === 'unknown';
}

function renderSectionHeader(title, mode) {
  const header = makeEl('div', null, { 'data-role': 'identity-section-header' });
  header.appendChild(makeEl('strong', title));
  header.appendChild(makeEl('span', ` [${getModeLabel(mode)}]`, { 'data-mode': mode || 'unknown' }));
  return header;
}

function renderMeSection(meState) {
  const state = meState && typeof meState === 'object' ? meState : { status: 'error', mode: 'unknown', error: { message: '응답이 없습니다.' } };
  const section = makeEl('section', null, { 'data-section': 'me', 'data-status': state.status || 'unknown' });
  section.appendChild(renderSectionHeader('현재 계정·기기·세션', state.mode));

  if (state.status === 'loading') {
    section.appendChild(makeEl('p', '불러오는 중'));
    return section;
  }

  if (state.status === 'error') {
    const msg = state.error && state.error.message ? state.error.message : '확인 불가';
    section.appendChild(makeEl('p', `연결 실패: ${msg}`, { role: 'alert' }));
    return section;
  }

  if (state.status !== 'ok' || !state.data) {
    section.appendChild(makeEl('p', '확인 불가'));
    return section;
  }

  const user = state.data.user || {};
  const device = state.data.device || {};
  const session = state.data.session || {};

  const deviceStatus = device.status || 'unknown';
  const sessionStatus = session.status || 'unknown';

  const userText = `사용자: ${user.label || '확인 불가'} (${user.id || 'ID 없음'})`;
  section.appendChild(makeEl('p', userText, { 'data-field': 'user' }));

  const devicePrefix = isAbnormalDeviceStatus(deviceStatus) ? '[주의] ' : '';
  const deviceText = `${devicePrefix}기기: ${device.label || '확인 불가'} (${device.id || 'ID 없음'}) - ${getDeviceStatusLabel(deviceStatus)}`;
  section.appendChild(makeEl('p', deviceText, { 'data-field': 'device', 'data-device-status': deviceStatus }));

  const sessionPrefix = isAbnormalSessionStatus(sessionStatus) ? '[주의] ' : '';
  const sessionText = `${sessionPrefix}세션: ${session.id || 'ID 없음'} - ${getSessionStatusLabel(sessionStatus)}`;
  section.appendChild(makeEl('p', sessionText, { 'data-field': 'session', 'data-session-status': sessionStatus }));

  return section;
}

function renderDevicesSection(devicesState) {
  const state = devicesState && typeof devicesState === 'object' ? devicesState : { status: 'error', mode: 'unknown', error: { message: '응답이 없습니다.' } };
  const section = makeEl('section', null, { 'data-section': 'devices', 'data-status': state.status || 'unknown' });
  section.appendChild(renderSectionHeader('기기 목록', state.mode));

  if (state.status === 'loading') {
    section.appendChild(makeEl('p', '불러오는 중'));
    return section;
  }

  if (state.status === 'error') {
    const msg = state.error && state.error.message ? state.error.message : '확인 불가';
    section.appendChild(makeEl('p', `연결 실패: ${msg}`, { role: 'alert' }));
    return section;
  }

  if (state.status !== 'ok' || !Array.isArray(state.data)) {
    section.appendChild(makeEl('p', '확인 불가'));
    return section;
  }

  if (state.data.length === 0) {
    section.appendChild(makeEl('p', '등록된 기기가 없습니다.'));
    return section;
  }

  const list = makeEl('ul');
  for (const d of state.data) {
    const status = d && d.status ? d.status : 'unknown';
    const prefix = isAbnormalDeviceStatus(status) ? '[주의] ' : '';
    const itemText = `${prefix}${d?.label || '확인 불가'} (${d?.id || 'ID 없음'}) - ${getDeviceStatusLabel(status)}`;
    list.appendChild(makeEl('li', itemText, { 'data-device-id': d?.id || '', 'data-device-status': status }));
  }
  section.appendChild(list);
  return section;
}

function renderSessionsSection(sessionsState) {
  const state = sessionsState && typeof sessionsState === 'object' ? sessionsState : { status: 'error', mode: 'unknown', error: { message: '응답이 없습니다.' } };
  const section = makeEl('section', null, { 'data-section': 'sessions', 'data-status': state.status || 'unknown' });
  section.appendChild(renderSectionHeader('세션 목록', state.mode));

  if (state.status === 'loading') {
    section.appendChild(makeEl('p', '불러오는 중'));
    return section;
  }

  if (state.status === 'error') {
    const msg = state.error && state.error.message ? state.error.message : '확인 불가';
    section.appendChild(makeEl('p', `연결 실패: ${msg}`, { role: 'alert' }));
    return section;
  }

  if (state.status !== 'ok' || !Array.isArray(state.data)) {
    section.appendChild(makeEl('p', '확인 불가'));
    return section;
  }

  if (state.data.length === 0) {
    section.appendChild(makeEl('p', '활성 세션 기록이 없습니다.'));
    return section;
  }

  const list = makeEl('ul');
  for (const s of state.data) {
    const status = s && s.status ? s.status : 'unknown';
    const prefix = isAbnormalSessionStatus(status) ? '[주의] ' : '';
    const itemText = `${prefix}${s?.id || 'ID 없음'} - ${getSessionStatusLabel(status)}`;
    list.appendChild(makeEl('li', itemText, { 'data-session-id': s?.id || '', 'data-session-status': status }));
  }
  section.appendChild(list);
  return section;
}

export function createStudentView() {
  return {
    renderIdentity(input = {}) {
      const { me, devices, sessions } = input || {};
      const container = makeEl('div', null, { 'data-student-view': 'identity' });

      container.appendChild(renderMeSection(me));
      container.appendChild(renderDevicesSection(devices));
      container.appendChild(renderSessionsSection(sessions));

      return container;
    },
    renderDecision(input = {}) {
      const state = input && typeof input === 'object' ? input : {};
      const status = state.status || 'idle';
      const mode = state.mode || 'unknown';
      const data = state.data && typeof state.data === 'object' ? state.data : {};
      const targetAppId = data.appId || state.appId || '미선택';

      const container = makeEl('section', null, {
        'data-student-view': 'decision',
        'data-status': status,
        'data-mode': mode,
      });

      const header = makeEl('div', null, { 'data-role': 'decision-header' });
      header.appendChild(makeEl('strong', '업무 앱 접속 판정'));
      header.appendChild(makeEl('span', ` [${getModeLabel(mode)}]`, { 'data-mode': mode }));
      container.appendChild(header);

      container.appendChild(makeEl('p', `대상 앱: ${targetAppId}`, { 'data-field': 'app-id' }));

      if (status === 'idle') {
        container.appendChild(makeEl('p', '앱을 골라 접속을 요청하세요.', { 'data-field': 'decision-state' }));
        return container;
      }

      if (status === 'loading') {
        container.appendChild(makeEl('p', '판정 확인 중', { 'data-field': 'decision-state' }));
        return container;
      }

      if (status === 'error') {
        const msg = state.error && state.error.message ? String(state.error.message) : '알 수 없는 오류';
        container.appendChild(makeEl('p', `요청 실패: ${msg}`, {
          role: 'alert',
          'data-field': 'decision-error',
        }));
        container.appendChild(makeEl('p', '접근 거부(deny) 판정이 아닙니다. 허용된 상태도 아니며, 네트워크나 서버 상태를 확인한 뒤 다시 요청하세요.', {
          'data-field': 'decision-error-note',
        }));
        return container;
      }

      if (status !== 'ok') {
        container.appendChild(makeEl('p', '판정: 확인 불가(unknown) — 허용되지 않음', {
          role: 'alert',
          'data-field': 'decision-result',
          'data-decision': 'unknown',
        }));
        return container;
      }

      const rawDecision = typeof data.decision === 'string' ? data.decision : '';
      const decisionMap = {
        allow: {
          label: '접근 허용(allow)',
          note: '정책상 접근 허용 판정입니다. 실제 앱 접속 성공을 보장하지는 않습니다.',
          code: 'allow',
        },
        deny: {
          label: '접근 거부(deny)',
          note: '정책상 접근이 거부되었습니다.',
          code: 'deny',
        },
        challenge: {
          label: '추가 확인 필요(challenge)',
          note: '추가 인증 또는 확인이 필요합니다. 이 앱이 추가 인증 절차를 대신 수행하지 않습니다.',
          code: 'challenge',
        },
        unknown: {
          label: '확인 불가(unknown)',
          note: '판정을 확인할 수 없으며 허용되지 않은 상태입니다.',
          code: 'unknown',
        },
      };

      const matched = decisionMap[rawDecision] || decisionMap.unknown;
      const reasonText = data.reason ? String(data.reason) : '사유 없음';
      const checkedAtText = data.checkedAt ? String(data.checkedAt) : '확인 시각 없음';

      container.appendChild(makeEl('p', `판정: ${matched.label}`, {
        'data-field': 'decision-result',
        'data-decision': matched.code,
        role: matched.code === 'allow' ? 'status' : 'alert',
      }));
      container.appendChild(makeEl('p', matched.note, { 'data-field': 'decision-note' }));
      container.appendChild(makeEl('p', `이유: ${reasonText}`, { 'data-field': 'decision-reason' }));
      container.appendChild(makeEl('p', `확인 시각: ${checkedAtText}`, { 'data-field': 'decision-checked-at' }));

      return container;
    },
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
