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
    renderEvents(input = {}) {
      const state = input && typeof input === 'object' ? input : {};
      const status = state.status || 'unknown';
      const mode = state.mode || 'unknown';

      const container = makeEl('section', null, {
        'data-student-view': 'events',
        'data-status': status,
        'data-mode': mode,
      });

      const header = makeEl('div', null, { 'data-role': 'events-header' });
      header.appendChild(makeEl('strong', '접속 기록·XDR 경보'));
      header.appendChild(makeEl('span', ` [${getModeLabel(mode)}]`, { 'data-mode': mode }));
      container.appendChild(header);

      if (status === 'loading') {
        container.appendChild(makeEl('p', '기록을 불러오는 중', { 'data-field': 'events-loading' }));
        return container;
      }

      if (status === 'error') {
        const msg = state.error && state.error.message ? String(state.error.message) : '알 수 없는 오류';
        const isContractMismatch = (state.error && state.error.code === 'CONTRACT_MISMATCH')
          || msg.includes('CONTRACT_MISMATCH');
        const label = isContractMismatch
          ? `확인 불가(CONTRACT_MISMATCH): ${msg}`
          : `기록을 불러오지 못했습니다: ${msg}`;
        container.appendChild(makeEl('p', label, {
          role: 'alert',
          'data-field': 'events-error',
        }));
        return container;
      }

      if (status !== 'ok' || !Array.isArray(state.data)) {
        container.appendChild(makeEl('p', '확인 불가: 기록 데이터를 확인할 수 없습니다.', {
          role: 'alert',
          'data-field': 'events-error',
        }));
        return container;
      }

      if (state.data.length === 0) {
        container.appendChild(makeEl('p', '표시할 기록이 없습니다.', {
          'data-field': 'events-empty',
        }));
        return container;
      }

      // 원본 배열을 수정하지 않고 복사 후 at 기준 최신순 정렬
      const sortedEvents = [...state.data].sort((a, b) => {
        const ta = Date.parse(a && a.at ? a.at : '') || 0;
        const tb = Date.parse(b && b.at ? b.at : '') || 0;
        return tb - ta;
      });

      const kindLabelMap = {
        access: '접속(access)',
        xdr: 'XDR 경보(xdr)',
      };
      const accessLabelMap = {
        allowed: '허용(allowed)',
        denied: '거부(denied)',
        unknown: '확인 불가(unknown)',
      };
      const formatState = (val, map) => {
        const raw = typeof val === 'string' && val ? val : 'unknown';
        return map[raw] || `확인 불가(${raw})`;
      };

      const filterState = { kind: 'all', appId: 'all', access: 'all' };
      let selectedEventId = null;

      const uniqueKinds = [...new Set(sortedEvents.map((e) => (e && e.kind ? String(e.kind) : '')).filter(Boolean))];
      const uniqueApps = [...new Set(sortedEvents.map((e) => (e && e.appId ? String(e.appId) : '')).filter(Boolean))];
      const uniqueAccess = [...new Set(sortedEvents.map((e) => (e && e.state && e.state.access ? String(e.state.access) : 'unknown')))];

      const filterBar = makeEl('div', null, { 'data-role': 'events-filters' });

      const createFilter = (labelText, key, values, formatOption) => {
        const wrap = makeEl('label');
        wrap.appendChild(makeEl('span', `${labelText}: `));
        const select = makeEl('select', null, { 'aria-label': labelText, 'data-filter': key });
        const allOpt = makeEl('option', '전체(all)', { value: 'all' });
        select.appendChild(allOpt);
        for (const v of values) {
          select.appendChild(makeEl('option', formatOption(v), { value: v }));
        }
        select.addEventListener('change', () => {
          filterState[key] = select.value;
          selectedEventId = null;
          renderListAndDetail();
        });
        wrap.appendChild(select);
        return wrap;
      };

      filterBar.appendChild(createFilter('기록 종류', 'kind', uniqueKinds, (v) => kindLabelMap[v] || v));
      filterBar.appendChild(createFilter('업무 앱', 'appId', uniqueApps, (v) => v));
      filterBar.appendChild(createFilter('접속 상태', 'access', uniqueAccess, (v) => formatState(v, accessLabelMap)));
      container.appendChild(filterBar);

      const countEl = makeEl('p', '', { 'data-field': 'events-count' });
      const listEl = makeEl('ul', null, { 'data-role': 'events-list' });
      const detailHost = makeEl('div', null, { 'data-role': 'events-detail-host' });

      container.appendChild(countEl);
      container.appendChild(listEl);
      container.appendChild(detailHost);

      const renderDetail = (ev) => {
        while (detailHost.firstChild) detailHost.removeChild(detailHost.firstChild);
        if (!ev) return;

        const detail = makeEl('section', null, {
          'data-student-event-detail': ev.id || '',
          role: 'region',
          'aria-label': `${ev.id || ''} 상세`,
        });

        detail.appendChild(makeEl('h4', `상세 정보: ${ev.id || 'ID 없음'}`));
        detail.appendChild(makeEl('p', `업무 앱: ${ev.appId ? ev.appId : '앱 확인 불가'}`, { 'data-field': 'detail-app-id' }));

        const evState = ev.state && typeof ev.state === 'object' ? ev.state : {};
        const stateBox = makeEl('div', null, { 'data-field': 'detail-state' });
        stateBox.appendChild(makeEl('p', `접속 상태: ${formatState(evState.access, accessLabelMap)}`));
        stateBox.appendChild(makeEl('p', `세션 상태: ${getSessionStatusLabel(evState.session)}(${evState.session || 'unknown'})`));
        stateBox.appendChild(makeEl('p', `기기 상태: ${getDeviceStatusLabel(evState.device)}(${evState.device || 'unknown'})`));
        detail.appendChild(stateBox);

        const evidenceList = Array.isArray(ev.evidence) ? ev.evidence : [];
        detail.appendChild(makeEl('strong', '근거(evidence)'));
        if (evidenceList.length === 0) {
          detail.appendChild(makeEl('p', '근거 없음'));
        } else {
          const ul = makeEl('ul');
          for (const item of evidenceList) {
            ul.appendChild(makeEl('li', `[${item?.id || 'id 없음'}] ${item?.text || ''}`));
          }
          detail.appendChild(ul);
        }

        const rulesList = Array.isArray(ev.rules) ? ev.rules : [];
        detail.appendChild(makeEl('strong', '적용 규칙(rules)'));
        if (rulesList.length === 0) {
          detail.appendChild(makeEl('p', '적용 규칙 없음'));
        } else {
          const ul = makeEl('ul');
          for (const item of rulesList) {
            ul.appendChild(makeEl('li', `[${item?.id || 'id 없음'}] ${item?.text || ''}`));
          }
          detail.appendChild(ul);
        }

        const actionsList = Array.isArray(ev.supportedActions) ? ev.supportedActions : [];
        if (actionsList.length > 0) {
          const actionBox = makeEl('div', null, { 'data-field': 'detail-unsupported-actions' });
          actionBox.appendChild(makeEl('strong', '미지원 조치 안내'));
          actionBox.appendChild(makeEl('p', '조치 실행 연결은 준비 중입니다. 이 버튼은 어떤 요청도 전송하지 않습니다.'));
          for (const rawAction of actionsList) {
            const actionName = typeof rawAction === 'string'
              ? rawAction
              : (rawAction && (rawAction.id || rawAction.name || rawAction.action))
                ? String(rawAction.id || rawAction.name || rawAction.action)
                : '';
            if (!actionName) continue;
            const btnLabel = `${actionName} 미지원`;
            const btn = makeEl('button', btnLabel, {
              type: 'button',
              disabled: 'disabled',
              'aria-disabled': 'true',
              'aria-label': btnLabel,
            });
            actionBox.appendChild(btn);
          }
          detail.appendChild(actionBox);
        }

        detailHost.appendChild(detail);
      };

      const renderListAndDetail = () => {
        while (listEl.firstChild) listEl.removeChild(listEl.firstChild);

        const filtered = sortedEvents.filter((ev) => {
          const evKind = ev && ev.kind ? String(ev.kind) : '';
          const evApp = ev && ev.appId ? String(ev.appId) : '';
          const evAccess = ev && ev.state && ev.state.access ? String(ev.state.access) : 'unknown';

          if (filterState.kind !== 'all' && evKind !== filterState.kind) return false;
          if (filterState.appId !== 'all' && evApp !== filterState.appId) return false;
          if (filterState.access !== 'all' && evAccess !== filterState.access) return false;
          return true;
        });

        countEl.textContent = `표시 건수: ${filtered.length}건 (전체 ${sortedEvents.length}건)`;

        if (filtered.length === 0) {
          const emptyLi = makeEl('li', '조건에 맞는 기록이 없습니다.');
          listEl.appendChild(emptyLi);
          renderDetail(null);
          return;
        }

        let matchedSelected = null;
        for (const ev of filtered) {
          const evId = ev && ev.id ? String(ev.id) : '';
          const evKind = ev && ev.kind ? (kindLabelMap[ev.kind] || String(ev.kind)) : '확인 불가';
          const evApp = ev && ev.appId ? String(ev.appId) : '앱 확인 불가';
          const evAt = ev && ev.at ? String(ev.at) : '시각 없음';
          const evSummary = ev && ev.summary ? String(ev.summary) : '';

          const li = makeEl('li', null, { 'data-student-event-id': evId });
          li.appendChild(makeEl('span', `[${evId}] ${evAt} | ${evKind} | ${evApp} | ${evSummary} `));

          const detailBtn = makeEl('button', `${evId} 상세`, {
            type: 'button',
            'aria-label': `${evId} 상세`,
          });
          detailBtn.addEventListener('click', () => {
            selectedEventId = evId;
            renderDetail(ev);
          });
          li.appendChild(detailBtn);
          listEl.appendChild(li);

          if (selectedEventId && evId === selectedEventId) {
            matchedSelected = ev;
          }
        }

        renderDetail(matchedSelected);
      };

      renderListAndDetail();
      return container;
    },
    renderStatus(input = {}) {
      const state = input && typeof input === 'object' ? input : {};
      const mode = state.mode || 'unknown';
      const devicesState = state.devices && typeof state.devices === 'object'
        ? state.devices
        : { status: 'error', mode, error: { message: '기기 응답이 없습니다.' } };
      const sessionsState = state.sessions && typeof state.sessions === 'object'
        ? state.sessions
        : { status: 'error', mode, error: { message: '세션 응답이 없습니다.' } };
      const diagnosticsState = state.diagnostics && typeof state.diagnostics === 'object'
        ? state.diagnostics
        : { status: 'error', mode, error: { message: '진단 응답이 없습니다.' } };
      const notifications = Array.isArray(state.notifications) ? state.notifications : [];

      const container = makeEl('section', null, {
        'data-student-view': 'status',
        'data-mode': mode,
      });

      const header = makeEl('div', null, { 'data-role': 'status-header' });
      header.appendChild(makeEl('strong', '상태·알림·진단 정보'));
      header.appendChild(makeEl('span', ` [${getModeLabel(mode)}]`, { 'data-mode': mode }));
      container.appendChild(header);

      const isTimeoutMessage = (msg) => /timeout|시간s*초과/iu.test(String(msg || ''));
      const renderRetryGuide = (targetLabel, errObj) => {
        const rawMsg = errObj && errObj.message ? String(errObj.message) : '알 수 없는 오류';
        const timeoutTag = isTimeoutMessage(rawMsg) ? ' (시간 초과)' : '';
        const box = makeEl('div', null, { role: 'alert', 'data-field': 'status-error' });
        box.appendChild(makeEl('p', `${targetLabel} 불러오기 실패${timeoutTag}: ${rawMsg}`));
        box.appendChild(makeEl('p', '다시 시도는 위쪽 다시 불러오기 버튼을 직접 누르세요. 자동으로 다시 요청하지 않습니다.'));
        return box;
      };

      // 기기 상태
      const devicesSection = makeEl('section', null, {
        'data-section': 'status-devices',
        'data-status': devicesState.status || 'unknown',
      });
      devicesSection.appendChild(makeEl('h4', `등록 기기 [${getModeLabel(devicesState.mode || mode)}]`));
      if (devicesState.status === 'loading') {
        devicesSection.appendChild(makeEl('p', '불러오는 중', { 'data-field': 'devices-loading' }));
      } else if (devicesState.status === 'error') {
        devicesSection.appendChild(renderRetryGuide('등록 기기 목록', devicesState.error));
      } else if (devicesState.status === 'ok' && Array.isArray(devicesState.data)) {
        if (devicesState.data.length === 0) {
          devicesSection.appendChild(makeEl('p', '등록된 기기가 없습니다.', { 'data-field': 'devices-empty' }));
        } else {
          const ul = makeEl('ul');
          for (const d of devicesState.data) {
            const rawStatus = d && d.status ? String(d.status) : 'unknown';
            const labelText = d && d.label ? String(d.label) : '이름 없음';
            const idText = d && d.id ? String(d.id) : 'ID 없음';
            const prefix = isAbnormalDeviceStatus(rawStatus) ? '[주의] ' : '';
            ul.appendChild(makeEl('li', `${prefix}${labelText} (${idText}) - ${getDeviceStatusLabel(rawStatus)}(${rawStatus})`));
          }
          devicesSection.appendChild(ul);
        }
      } else {
        devicesSection.appendChild(makeEl('p', '확인 불가: 기기 정보를 확인할 수 없습니다.'));
      }
      container.appendChild(devicesSection);

      // 세션 상태 (현재 검증된 연결 1개 대상)
      const sessionsSection = makeEl('section', null, {
        'data-section': 'status-sessions',
        'data-status': sessionsState.status || 'unknown',
      });
      sessionsSection.appendChild(makeEl('h4', `현재 세션 연결 [${getModeLabel(sessionsState.mode || mode)}]`));
      sessionsSection.appendChild(makeEl('p', '현재 검증된 연결 1개만 표시합니다. 과거 세션 전체 목록이 아닙니다.', { 'data-field': 'sessions-scope' }));
      if (sessionsState.status === 'loading') {
        sessionsSection.appendChild(makeEl('p', '불러오는 중', { 'data-field': 'sessions-loading' }));
      } else if (sessionsState.status === 'error') {
        sessionsSection.appendChild(renderRetryGuide('현재 세션 정보', sessionsState.error));
      } else if (sessionsState.status === 'ok' && Array.isArray(sessionsState.data)) {
        if (sessionsState.data.length === 0) {
          sessionsSection.appendChild(makeEl('p', '현재 검증된 세션 연결이 없습니다.', { 'data-field': 'sessions-empty' }));
        } else {
          const ul = makeEl('ul');
          for (const s of sessionsState.data) {
            const rawStatus = s && s.status ? String(s.status) : 'unknown';
            const idText = s && s.id ? String(s.id) : 'ID 없음';
            const prefix = isAbnormalSessionStatus(rawStatus) ? '[주의] ' : '';
            ul.appendChild(makeEl('li', `${prefix}${idText} - ${getSessionStatusLabel(rawStatus)}(${rawStatus})`));
          }
          sessionsSection.appendChild(ul);
        }
      } else {
        sessionsSection.appendChild(makeEl('p', '확인 불가: 세션 정보를 확인할 수 없습니다.'));
      }
      container.appendChild(sessionsSection);

      // 알림(notifications)
      const notifSection = makeEl('section', null, { 'data-section': 'status-notifications' });
      notifSection.appendChild(makeEl('h4', '알림'));
      if (notifications.length === 0) {
        notifSection.appendChild(makeEl('p', '주의할 알림이 없습니다.', { 'data-field': 'notifications-empty' }));
      } else {
        const ul = makeEl('ul');
        for (const n of notifications) {
          const resource = n && n.resource ? String(n.resource) : 'unknown';
          const code = n && n.code ? String(n.code) : 'unknown';
          const message = n && n.message ? String(n.message) : '';
          ul.appendChild(makeEl('li', `[${resource}] (${code}) ${message}`));
        }
        notifSection.appendChild(ul);
      }
      container.appendChild(notifSection);

      // 진단 정보(diagnostics) — 제공 화면이 전달한 값만 표시, 안전한 6개 필드만 추출
      const diagSection = makeEl('section', null, {
        'data-section': 'status-diagnostics',
        'data-status': diagnosticsState.status || 'unknown',
      });
      diagSection.appendChild(makeEl('h4', `진단 정보 [${getModeLabel(diagnosticsState.mode || mode)}]`));

      const safeDiagLines = [];
      if (diagnosticsState.status === 'loading') {
        diagSection.appendChild(makeEl('p', '불러오는 중', { 'data-field': 'diagnostics-loading' }));
      } else if (diagnosticsState.status === 'error') {
        diagSection.appendChild(renderRetryGuide('진단 정보', diagnosticsState.error));
      } else if (diagnosticsState.status === 'ok' && diagnosticsState.data && typeof diagnosticsState.data === 'object') {
        const d = diagnosticsState.data;
        const engine = d.engine && typeof d.engine === 'object' ? d.engine : {};
        const fields = [
          ['requestId', d.requestId],
          ['component', d.component],
          ['version', d.version],
          ['checkedAt', d.checkedAt],
          ['engine.mode', engine.mode],
          ['engine.code', engine.code],
        ];
        const ul = makeEl('ul', null, { 'data-field': 'diagnostics-fields' });
        for (const [k, v] of fields) {
          const valText = v !== undefined && v !== null && String(v) !== '' ? String(v) : '확인 불가';
          const line = `${k}: ${valText}`;
          safeDiagLines.push(line);
          ul.appendChild(makeEl('li', line));
        }
        diagSection.appendChild(ul);
      } else {
        diagSection.appendChild(makeEl('p', '진단 정보가 없습니다.', { 'data-field': 'diagnostics-empty' }));
      }

      const copyStatusEl = makeEl('p', '도움 요청에 쓰도록 안전한 진단 항목만 복사합니다.', { 'data-field': 'copy-status' });
      const copyBtn = makeEl('button', '도움정보 복사', {
        type: 'button',
        'aria-label': '도움정보 복사',
      });
      copyBtn.addEventListener('click', async () => {
        const payload = safeDiagLines.length > 0
          ? safeDiagLines.join('
')
          : '표시 가능한 안전한 진단 정보가 없습니다.';
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(payload);
            copyStatusEl.textContent = '도움정보를 복사했습니다.';
          } else {
            copyStatusEl.textContent = '이 브라우저에서는 클립보드 복사를 사용할 수 없습니다.';
          }
        } catch {
          copyStatusEl.textContent = '도움정보 복사에 실패했습니다.';
        }
      });

      diagSection.appendChild(copyBtn);
      diagSection.appendChild(copyStatusEl);
      container.appendChild(diagSection);

      return container;
    },
    renderVulnerabilities(input = {}) {
      const state = input && typeof input === 'object' ? input : {};
      const status = state.status ? String(state.status) : 'idle';
      const mode = state.mode ? String(state.mode) : 'unknown';
      const data = state.data && typeof state.data === 'object' ? state.data : null;
      const error = state.error && typeof state.error === 'object' ? state.error : null;

      const container = makeEl('section', null, {
        'data-student-view': 'vulnerabilities',
        'data-status': status,
        'data-mode': mode,
      });

      container.appendChild(makeEl('strong', '사용 라이브러리 및 취약점 조회 결과(OSV)'));

      if (status === 'idle') {
        container.appendChild(makeEl('p', '조회 전(idle) — 아직 설치 패키지 취약점 조회를 실행하지 않았습니다.', { 'data-field': 'vuln-status-text' }));
        return container;
      }

      if (status === 'loading') {
        container.appendChild(makeEl('p', '조회 중(loading) — package-lock.json 기준 버전을 OSV와 대조하고 있습니다. 이전 결과 표는 표시되지 않습니다.', { 'data-field': 'vuln-status-text' }));
        return container;
      }

      if (status === 'error') {
        const code = error && error.code ? String(error.code) : 'UNKNOWN';
        const message = error && error.message ? String(error.message) : '상세 오류 안내가 없습니다.';
        const errBox = makeEl('div', null, { role: 'alert', 'data-field': 'vuln-error' });
        errBox.appendChild(makeEl('p', `조회 실패(error): ${message}`, { 'data-field': 'vuln-status-text' }));
        errBox.appendChild(makeEl('p', `오류 코드: ${code}`));
        errBox.appendChild(makeEl('p', '조회 실패는 취약점 없음이 아닙니다. 이전 결과 표는 표시되지 않으며, 다시 조회하려면 버튼을 직접 눌러 주세요.'));
        container.appendChild(errBox);
        return container;
      }

      if (status !== 'ok' || !data) {
        container.appendChild(makeEl('p', `확인 불가(${status}) — 조회 결과를 확인할 수 없습니다. 취약점 없음이 아닙니다.`, { 'data-field': 'vuln-status-text' }));
        return container;
      }

      const overallStatusMap = {
        complete: '모두 조회(complete)',
        partial: '일부 조회 실패(partial)',
        not_checked: '아직 조회 안 함(not_checked)',
        not_configured: '조회 준비 미완료(not_configured)',
        unverifiable: 'lock 파일 확인 불가(unverifiable)',
      };
      const rawOverallStatus = data.status ? String(data.status) : 'unverifiable';
      const overallLabel = overallStatusMap[rawOverallStatus] || `확인 불가(${rawOverallStatus})`;

      container.appendChild(makeEl('p', `전체 조회 상태: ${overallLabel}`, { 'data-field': 'vuln-overall-status' }));
      if (rawOverallStatus === 'not_configured') {
        container.appendChild(makeEl('p', '조회 대상 프로젝트 설정이 필요합니다. 이는 취약점 없음이 아닙니다.'));
      } else if (rawOverallStatus === 'not_checked') {
        container.appendChild(makeEl('p', '승인된 공개 조회 대상이 없거나 아직 조회하지 않았습니다. 이는 취약점 없음이 아닙니다.'));
      } else if (rawOverallStatus === 'partial') {
        container.appendChild(makeEl('p', '일부 패키지 조회에 실패했습니다. 이미 받은 취약점 ID는 지우지 않고 아래에 유지합니다.'));
      } else if (rawOverallStatus === 'unverifiable') {
        container.appendChild(makeEl('p', 'lock 파일을 확인할 수 없습니다. 이는 취약점 없음이 아닙니다.'));
      }

      const metaLines = [];
      if (data.lockfileVersion !== undefined && data.lockfileVersion !== null && String(data.lockfileVersion) !== '') {
        metaLines.push(`lockfileVersion: ${String(data.lockfileVersion)}`);
      }
      if (data.lockfileHash) {
        metaLines.push(`lockfileHash: ${String(data.lockfileHash)}`);
      }
      if (data.checkedAt) {
        metaLines.push(`checkedAt: ${String(data.checkedAt)}`);
      }
      if (metaLines.length > 0) {
        const metaUl = makeEl('ul', null, { 'data-field': 'vuln-meta' });
        for (const line of metaLines) {
          metaUl.appendChild(makeEl('li', line));
        }
        container.appendChild(metaUl);
      }

      const packages = Array.isArray(data.packages) ? data.packages : [];
      if (packages.length === 0) {
        container.appendChild(makeEl('p', '표시할 패키지 조회 결과가 없습니다.', { 'data-field': 'vuln-empty' }));
      } else {
        const list = makeEl('div', null, { 'data-field': 'vuln-packages' });
        for (const pkg of packages) {
          if (!pkg || typeof pkg !== 'object') continue;
          const pkgName = pkg.name ? String(pkg.name) : '이름 없음';
          const pkgVersion = pkg.version ? String(pkg.version) : '버전 확인 불가';
          const pkgStatus = pkg.status ? String(pkg.status) : 'unverifiable';
          const pkgSource = pkg.source ? String(pkg.source) : '확인 불가';
          const pkgCheckedAt = pkg.checkedAt ? String(pkg.checkedAt) : '확인 불가';
          const vulns = Array.isArray(pkg.vulnerabilities) ? pkg.vulnerabilities : [];

          let statusLabel = `조회 확인 불가(${pkgStatus})`;
          if (pkgStatus === 'known_vulnerabilities') {
            statusLabel = '알려진 항목 있음(known_vulnerabilities)';
          } else if (pkgStatus === 'none_found') {
            statusLabel = '알려진 항목 없음(none_found) — 조회 범위에서 알려진 항목이 없다는 뜻이며 전체 안전 보장은 아님';
          } else if (pkgStatus === 'unverifiable' && vulns.length > 0) {
            statusLabel = '일부 확인·전체 조회 확인 불가(unverifiable)';
          } else if (pkgStatus === 'unverifiable') {
            statusLabel = '조회 확인 불가(unverifiable) — 취약점 없음이 아님';
          }

          const row = makeEl('article', null, {
            'data-student-package-name': pkgName,
            'data-student-package-version': pkgVersion,
            'data-package-status': pkgStatus,
          });
          row.appendChild(makeEl('strong', `${pkgName}@${pkgVersion}`));
          row.appendChild(makeEl('p', `상태: ${statusLabel}`));
          row.appendChild(makeEl('p', `출처(source): ${pkgSource} · 확인 시각(checkedAt): ${pkgCheckedAt}`));

          if (vulns.length > 0) {
            const vUl = makeEl('ul', null, { 'data-field': 'package-vulnerabilities' });
            for (const v of vulns) {
              const vid = v && v.id ? String(v.id) : 'ID 없음';
              const vmod = v && v.modified ? String(v.modified) : '수정 시각 없음';
              vUl.appendChild(makeEl('li', `${vid} (modified: ${vmod})`));
            }
            row.appendChild(vUl);
          }

          list.appendChild(row);
        }
        container.appendChild(list);
      }

      container.appendChild(
        makeEl('p', 'OSV는 알려진 취약점 데이터베이스입니다. 조회 결과가 없다는 사실만으로 해당 패키지나 앱 전체가 안전하다고 보장할 수 없습니다.')
      );

      return container;
    },
    renderAiConnection(input = {}) {
      const state = input && typeof input === 'object' ? input : {};
      const status = state.status || 'idle';
      const mode = state.mode || 'unknown';
      const data = state.data && typeof state.data === 'object' ? state.data : null;
      const error = state.error && typeof state.error === 'object' ? state.error : null;
      const checkedAt = state.checkedAt ? String(state.checkedAt) : '';

      const container = makeEl('section', null, {
        'data-student-view': 'ai-connection',
        'data-status': String(status),
        'data-mode': String(mode),
      });

      const header = makeEl('div', null, { 'data-role': 'ai-connection-header' });
      header.appendChild(makeEl('strong', 'AI 연결 점검 상태'));
      container.appendChild(header);

      if (status === 'idle') {
        container.appendChild(makeEl('p', 'AI 연결 점검 전', { 'data-field': 'ai-status-text' }));
        container.appendChild(
          makeEl('p', '아직 현재 API 연결 점검을 실행하지 않았습니다. 이전 점검 결과는 표시되지 않으며, 점검은 버튼을 직접 눌러 시작합니다.')
        );
        return container;
      }

      if (status === 'loading') {
        container.appendChild(makeEl('p', 'AI 연결 점검 중', { 'data-field': 'ai-status-text' }));
        container.appendChild(
          makeEl('p', '앱 서버를 통해 연결 상태를 확인하고 있습니다. 취소하면 늦게 온 응답은 현재 결과로 반영하지 않습니다.')
        );
        return container;
      }

      if (status === 'ok') {
        const authType = data && data.audienceAuthorization === 'verified' ? 'verified' : 'test';
        const authLabel = authType === 'verified'
          ? '앱 권한 확인 후 점검(verified)'
          : '시험 연결 점검(test)';

        container.appendChild(makeEl('p', `연결 점검 완료 · ${authLabel}`, { 'data-field': 'ai-status-text' }));

        const ul = makeEl('ul', null, { 'data-field': 'ai-meta' });
        const modelCountText = data && typeof data.modelCount === 'number'
          ? String(data.modelCount)
          : '확인 불가';
        ul.appendChild(makeEl('li', `modelCount: ${modelCountText}`));
        ul.appendChild(makeEl('li', `checkedAt: ${checkedAt || '확인 불가'}`));
        if (data && data.help) {
          ul.appendChild(makeEl('li', `안내: ${String(data.help)}`));
        }
        container.appendChild(ul);

        container.appendChild(
          makeEl('p', '연결 점검만 완료했으며, 사건 설명은 아직 실행하지 않았습니다. 모델 목록 응답만으로 사건 설명이 완료된 것은 아닙니다.', { 'data-field': 'ai-explanation-notice' })
        );
        container.appendChild(
          makeEl('p', '자동으로 다시 점검하지 않습니다. 다시 점검하려면 사용자가 버튼을 직접 눌러 주세요.')
        );
        return container;
      }

      // status === 'error'
      const code = error && error.code ? String(error.code) : 'UNKNOWN';
      const upperCode = code.toUpperCase();
      const safeMessage = error && typeof error.message === 'string' && error.message.trim()
        ? error.message.trim()
        : '상세 오류 안내가 없습니다.';

      let category = '확인 불가';
      let guidance = '담당자에게 계정 연결과 앱 권한 확인을 요청하세요.';

      if (
        upperCode.includes('LOGIN_REQUIRED') ||
        upperCode.includes('PROVISIONING_PENDING') ||
        upperCode.includes('PENDING') ||
        upperCode.includes('UNVERIFIED')
      ) {
        category = '권한 준비 중·확인 불가';
        guidance = '학생 잘못이 아닙니다. 담당자에게 계정 연결과 앱 권한 확인을 요청하세요.';
      } else if (upperCode.includes('AUTH') || upperCode.includes('TOKEN') || upperCode.includes('UNAUTH')) {
        category = '인증 실패';
        guidance = '계정 연결을 다시 확인하고, 계속되면 담당자에게 확인을 요청하세요.';
      } else if (upperCode.includes('FORBIDDEN') || upperCode.includes('ACCESS') || upperCode.includes('DENIED') || upperCode.includes('PERMISSION')) {
        category = '접근 제한';
        guidance = '계정 연결을 다시 확인하고, 담당자에게 앱 권한 확인을 요청하세요.';
      } else if (upperCode.includes('QUOTA') || upperCode.includes('LIMIT') || upperCode.includes('BUDGET') || upperCode.includes('USAGE')) {
        category = '사용량·이용 한도';
        guidance = '반 사용량 또는 이용 한도를 초과했습니다. 담당자에게 확인을 요청하세요.';
      } else if (upperCode.includes('SESSION_CLOSED') || upperCode.includes('WINDOW') || upperCode.includes('HOURS') || upperCode.includes('TIME_RESTRICT')) {
        category = '이용 시간 아님';
        guidance = '현재 AI 이용 시간이 아닙니다. 이용 시간을 확인하세요.';
      } else if (upperCode.includes('RATE') || upperCode.includes('429') || upperCode.includes('TIMEOUT') || upperCode.includes('NETWORK') || upperCode.includes('FETCH')) {
        category = '요청 제한·시간 초과·네트워크';
        guidance = '잠시 뒤 직접 다시 점검 버튼을 눌러 주세요.';
      } else if (upperCode.includes('CANCEL') || upperCode.includes('ABORT')) {
        category = '취소';
        guidance = '취소됨. 이전 결과는 현재 결과가 아닙니다. 필요하면 직접 다시 점검하세요.';
      } else if (upperCode.includes('MODEL')) {
        category = '쓸 수 있는 모델 없음';
        guidance = '담당자에게 모델 허용 설정 확인을 요청하세요.';
      }

      const errBox = makeEl('div', null, { role: 'alert', 'data-field': 'ai-error' });
      errBox.appendChild(makeEl('strong', `AI 연결 점검 오류 · ${category}`));
      errBox.appendChild(makeEl('p', `오류 코드: ${code}`));
      errBox.appendChild(makeEl('p', `안내 메시지: ${safeMessage}`));
      errBox.appendChild(makeEl('p', `조치 안내: ${guidance}`));
      errBox.appendChild(makeEl('p', '자동으로 다시 점검하지 않습니다. 다시 점검은 사용자가 버튼을 직접 눌러야 합니다.'));
      container.appendChild(errBox);

      return container;
    },
    renderExplanation(input = {}) {
      const state = input && typeof input === 'object' ? input : {};
      const ev = state.event && typeof state.event === 'object' ? state.event : null;
      const explanation = state.explanation && typeof state.explanation === 'object' ? state.explanation : {};
      const checkedAt = state.checkedAt ? String(state.checkedAt) : '';
      const status = explanation.status || 'idle';

      const container = makeEl('section', null, {
        'data-student-view': 'explanation',
        'data-status': String(status),
      });

      // 1) error 상태는 event가 null이어도 먼저 표시 (data-student-explanation-event 미부착)
      if (status === 'error') {
        const err = explanation.error && typeof explanation.error === 'object' ? explanation.error : {};
        const code = err.code ? String(err.code) : 'UNKNOWN';
        const message = err.message ? String(err.message) : '근거 부족 또는 일시적 오류로 설명을 가져오지 못했습니다.';
        const errBox = makeEl('div', null, { role: 'alert', 'data-field': 'explanation-error' });
        errBox.appendChild(makeEl('strong', `AI 설명 실패: ${message}`));
        errBox.appendChild(makeEl('p', `오류 코드: ${code}`));
        if (/executed/iu.test(code) || /executed/iu.test(message)) {
          errBox.appendChild(makeEl('p', 'AI가 이미 실행했다고 답한 설명은 사용할 수 없습니다.'));
        }
        errBox.appendChild(makeEl('p', '보안 기록은 그대로입니다. AI 연결이 실패해도 업무 앱 판정과 보안 기록은 계속 동작합니다.'));
        container.appendChild(errBox);
        return container;
      }

      // 2) 오류가 아닌 상태에서 event가 null인 경우
      if (!ev || !ev.id) {
        container.appendChild(makeEl('strong', 'AI 사건 설명 대기 중'));
        container.appendChild(makeEl('p', '보안 기록에서 기록을 먼저 고르세요.'));
        return container;
      }

      // 3) 요청 중(loading)
      if (status === 'loading') {
        container.appendChild(makeEl('strong', '설명 요청 중'));
        container.appendChild(makeEl('p', `사건 ID: ${String(ev.id)}`));
        container.appendChild(makeEl('p', '선택한 보안 기록에 대한 AI 설명을 요청하고 있습니다. 다른 기록을 고르면 이전 결과는 지워집니다.'));
        return container;
      }

      // 4) 대기(idle 등)
      if (status !== 'ok') {
        container.appendChild(makeEl('strong', 'AI 사건 설명 대기 중'));
        container.appendChild(makeEl('p', '보안 기록에서 설명을 요청하면 이 영역에 표시됩니다.'));
        return container;
      }

      // 5) ok 검증: executed:true 차단 및 evidenceIds 대조
      const data = explanation.data && typeof explanation.data === 'object' ? explanation.data : {};
      if (data.executed === true) {
        const errBox = makeEl('div', null, { role: 'alert', 'data-field': 'explanation-error' });
        errBox.appendChild(makeEl('strong', 'AI 설명 실패: 실행됨으로 표시된 설명은 쓸 수 없습니다.'));
        errBox.appendChild(makeEl('p', 'AI 설명은 참고 정보이며, 보안 조치를 자동으로 실행하지 않습니다. 기록은 그대로입니다.'));
        container.appendChild(errBox);
        return container;
      }

      const eventEvidence = Array.isArray(ev.evidence) ? ev.evidence : [];
      const evidenceMap = new Map();
      for (const item of eventEvidence) {
        if (item && item.id) {
          const text = item.text ?? item.message ?? item.detail ?? item.summary ?? '';
          evidenceMap.set(String(item.id), String(text));
        }
      }

      const citedIds = Array.isArray(data.evidenceIds) ? data.evidenceIds.map((id) => String(id)).filter(Boolean) : [];
      if (citedIds.length === 0) {
        const errBox = makeEl('div', null, { role: 'alert', 'data-field': 'explanation-error' });
        errBox.appendChild(makeEl('strong', 'AI 설명 사용 불가: 인용된 근거가 충분하지 않습니다.'));
        errBox.appendChild(makeEl('p', '근거 ID가 비어 있어 이 설명을 성공으로 표시할 수 없습니다. 기록은 그대로입니다.'));
        const errCode = explanation.error && explanation.error.code ? String(explanation.error.code) : '';
        if (errCode) {
          errBox.appendChild(makeEl('p', `오류 코드: ${errCode}`));
        }
        container.appendChild(errBox);
        return container;
      }

      const missingIds = citedIds.filter((id) => !evidenceMap.has(id));
      if (missingIds.length > 0) {
        const errBox = makeEl('div', null, { role: 'alert', 'data-field': 'explanation-error' });
        errBox.appendChild(makeEl('strong', 'AI 설명 사용 불가: 근거가 맞지 않습니다.'));
        errBox.appendChild(makeEl('p', `선택한 사건의 근거에 없는 ID가 포함되어 있습니다: ${missingIds.join(', ')}`));
        const errCode = explanation.error && explanation.error.code ? String(explanation.error.code) : '';
        if (errCode) {
          errBox.appendChild(makeEl('p', `오류 코드: ${errCode}`));
        }
        errBox.appendChild(makeEl('p', '없는 근거 ID를 만들어 맞추지 않습니다. 기록은 그대로입니다.'));
        container.appendChild(errBox);
        return container;
      }

      // 6) 모든 검증 통과 시에만 data-student-explanation-event 부착
      container.setAttribute('data-student-explanation-event', String(ev.id));

      container.appendChild(makeEl('strong', 'AI 설명(참고용)'));
      container.appendChild(makeEl('p', `사건 ID: ${String(ev.id)}`, { 'data-field': 'explanation-event-id' }));
      container.appendChild(
        makeEl('p', data.summary ? String(data.summary) : '요약 정보 없음', { 'data-field': 'explanation-summary' })
      );
      if (checkedAt) {
        container.appendChild(makeEl('p', `확인 시각: ${checkedAt}`));
      }

      // 근거(evidenceIds)
      const evSection = makeEl('section', null, { 'data-section': 'explanation-evidence' });
      evSection.appendChild(makeEl('h4', '인용한 근거'));
      if (citedIds.length === 0) {
        evSection.appendChild(makeEl('p', '인용한 근거가 없습니다.'));
      } else {
        const evUl = makeEl('ul');
        for (const id of citedIds) {
          const evText = evidenceMap.get(id) || '근거 글 없음';
          evUl.appendChild(makeEl('li', `${id} — ${evText}`));
        }
        evSection.appendChild(evUl);
      }
      container.appendChild(evSection);

      // 규칙(rules)
      const ruleSection = makeEl('section', null, { 'data-section': 'explanation-rules' });
      ruleSection.appendChild(makeEl('h4', '관련 규칙'));
      const rules = Array.isArray(ev.rules) ? ev.rules : [];
      if (rules.length === 0) {
        ruleSection.appendChild(makeEl('p', '표시할 규칙이 없습니다.'));
      } else {
        const ruleUl = makeEl('ul');
        for (const r of rules) {
          const rid = r && r.id ? String(r.id) : '규칙 ID 없음';
          const rtext = r && r.text ? String(r.text) : '규칙 내용 없음';
          ruleUl.appendChild(makeEl('li', `${rid} — ${rtext}`));
        }
        ruleSection.appendChild(ruleUl);
      }
      container.appendChild(ruleSection);

      // 현재 상태 중 unknown 항목(접속·세션·기기)
      const stateSection = makeEl('section', null, { 'data-section': 'explanation-unknown-state' });
      stateSection.appendChild(makeEl('h4', '확인 불가 상태'));
      const evState = ev.state && typeof ev.state === 'object' ? ev.state : {};
      const stateLabels = [
        ['access', '접속'],
        ['session', '세션'],
        ['device', '기기'],
      ];
      const unknownItems = [];
      for (const [key, label] of stateLabels) {
        const val = evState[key];
        if (val === 'unknown' || val === undefined || val === null || val === '') {
          unknownItems.push(`${label}: 확인 불가(unknown)`);
        }
      }
      if (unknownItems.length === 0) {
        stateSection.appendChild(makeEl('p', '없음'));
      } else {
        const stUl = makeEl('ul');
        for (const line of unknownItems) {
          stUl.appendChild(makeEl('li', line));
        }
        stateSection.appendChild(stUl);
      }
      container.appendChild(stateSection);

      // 제안(proposals) — 실행 버튼 없음
      const propSection = makeEl('section', null, { 'data-section': 'explanation-proposals' });
      propSection.appendChild(makeEl('h4', '조치 제안'));
      const proposals = Array.isArray(data.proposals) ? data.proposals : [];
      const supportedActions = Array.isArray(ev.supportedActions) ? ev.supportedActions : [];
      if (proposals.length === 0) {
        const noPropReason = supportedActions.length === 0
          ? '연동 시스템이 지원하는 조치가 없어 제안이 없습니다(정상).'
          : 'AI가 제안한 조치가 없습니다.';
        propSection.appendChild(makeEl('p', noPropReason));
      } else {
        const propUl = makeEl('ul');
        for (const p of proposals) {
          const actionName = p && p.action ? String(p.action) : '조치 이름 없음';
          const reason = p && p.reason ? String(p.reason) : '사유 없음';
          propUl.appendChild(
            makeEl('li', `${actionName} — ${reason} (사람 확인이 필요하며 실행되지 않았습니다)`)
          );
        }
        propSection.appendChild(propUl);
      }
      container.appendChild(propSection);

      return container;
    },
    renderAction(input = {}) {
      const state = input && typeof input === 'object' ? input : {};
      const status = state.status ? String(state.status) : 'idle';
      const ev = state.event && typeof state.event === 'object' ? state.event : null;
      const actionId = state.actionId ? String(state.actionId) : '';
      const target = state.target && typeof state.target === 'object' ? state.target : null;
      const receipt = state.receipt && typeof state.receipt === 'object' ? state.receipt : null;
      const observation = state.observation && typeof state.observation === 'object' ? state.observation : null;
      const message = state.message ? String(state.message) : '';
      const confirmationExpiresAt = state.confirmationExpiresAt ? String(state.confirmationExpiresAt) : '';
      const error = state.error && typeof state.error === 'object' ? state.error : null;

      const isConfirmedSuccess = status === 'succeeded' && Boolean(observation && observation.effectApplied === true);
      const effectiveStatus = status === 'succeeded' && !isConfirmedSuccess ? 'unknown' : status;

      const containerAttrs = {
        'data-student-view': 'action',
        'data-status': effectiveStatus,
      };
      if (ev && ev.id) {
        containerAttrs['data-student-action-event'] = String(ev.id);
      }
      if (receipt && receipt.requestId) {
        containerAttrs['data-student-action-request'] = String(receipt.requestId);
      }

      const container = makeEl('section', null, containerAttrs);
      container.appendChild(makeEl('strong', '보안 조치 요청 상태 및 처리 결과'));

      if (effectiveStatus === 'idle') {
        container.appendChild(makeEl('p', '아직 미실행(idle) — 현재 요청된 보안 조치가 없습니다.', { 'data-field': 'action-status-text' }));
      } else if (effectiveStatus === 'loading') {
        container.appendChild(makeEl('p', '조치 준비 또는 결과 조회 중(loading) — 완료 아님.', { 'data-field': 'action-status-text' }));
      } else if (effectiveStatus === 'prepared') {
        container.appendChild(makeEl('p', '준비됨·미실행(prepared) — 아직 서버로 전달되지 않았습니다.', { 'data-field': 'action-status-text' }));
        if (confirmationExpiresAt) {
          container.appendChild(makeEl('p', `확인 기한: ${confirmationExpiresAt}`, { 'data-field': 'action-expires-at' }));
        }
        container.appendChild(makeEl('p', '제공 화면의 버튼으로 대상과 조치를 직접 확인한 뒤 집행하세요.'));
      } else if (effectiveStatus === 'executing') {
        container.appendChild(makeEl('p', '서버에 전달 중(executing) — 결과가 아직 없습니다(완료 아님).', { 'data-field': 'action-status-text' }));
      } else if (effectiveStatus === 'pending') {
        container.appendChild(makeEl('p', '서버 접수·처리 중(pending) — 서버가 받았다는 것(ACK)은 효과가 아니며 완료 아님.', { 'data-field': 'action-status-text' }));
      } else if (isConfirmedSuccess) {
        container.appendChild(makeEl('p', '효과 확인(succeeded)', { 'data-field': 'action-status-text' }));
        container.appendChild(makeEl('p', 'effectApplied: true', { 'data-field': 'action-effect-applied' }));
        const observedAt = observation && observation.observedAt ? String(observation.observedAt) : '확인 불가';
        container.appendChild(makeEl('p', `관측 시각: ${observedAt}`, { 'data-field': 'action-observed-at' }));
      } else if (effectiveStatus === 'denied') {
        container.appendChild(makeEl('p', `거절(denied)${message ? `: ${message}` : ''}`, { 'data-field': 'action-status-text' }));
      } else if (effectiveStatus === 'failed') {
        container.appendChild(makeEl('p', `실패(failed)${message ? `: ${message}` : ''}`, { 'data-field': 'action-status-text' }));
      } else if (effectiveStatus === 'unknown') {
        const reason = status === 'succeeded'
          ? '연동 시스템 효과 확인(effectApplied: true)이 없어 결과 불명(unknown)으로 처리합니다.'
          : '결과 불명(unknown)';
        container.appendChild(
          makeEl('p', `${reason} — 성공이나 효과 없음으로 판단하지 말고, 제공 화면에서 결과만 재조회하세요.`, { 'data-field': 'action-status-text' })
        );
      } else if (effectiveStatus === 'expired') {
        container.appendChild(makeEl('p', '확인 기한 지남(expired) — 다시 준비하세요.', { 'data-field': 'action-status-text' }));
      } else if (effectiveStatus === 'error') {
        const code = error && error.code ? String(error.code) : 'UNKNOWN';
        const errMsg = error && error.message ? String(error.message) : (message || '상세 오류 안내가 없습니다.');
        const errBox = makeEl('div', null, { role: 'alert', 'data-field': 'action-error' });
        errBox.appendChild(makeEl('p', '요청 처리 안 됨(error)', { 'data-field': 'action-status-text' }));
        errBox.appendChild(makeEl('p', `오류 코드: ${code}`));
        errBox.appendChild(makeEl('p', `오류 메시지: ${errMsg}`));
        container.appendChild(errBox);
      } else {
        container.appendChild(makeEl('p', `상태 확인 불가(${effectiveStatus}) — 결과만 재조회하세요.`, { 'data-field': 'action-status-text' }));
      }

      // 전달받은 메타데이터만 표시 (없는 값은 지어내지 않음)
      const metaItems = [];
      if (ev && ev.id) metaItems.push(`event.id: ${String(ev.id)}`);
      if (ev && Array.isArray(ev.evidence) && ev.evidence.length > 0) {
        const evIds = ev.evidence.map((item) => (item && item.id ? String(item.id) : '')).filter(Boolean);
        if (evIds.length > 0) metaItems.push(`근거 ID: ${evIds.join(', ')}`);
      }
      if (actionId) metaItems.push(`actionId: ${actionId}`);
      if (target && target.id) metaItems.push(`target.id: ${String(target.id)}`);
      if (target && target.generation !== undefined && target.generation !== null && String(target.generation) !== '') {
        metaItems.push(`target.generation: ${String(target.generation)}`);
      }
      if (receipt && receipt.requestId) metaItems.push(`receipt.requestId: ${String(receipt.requestId)}`);
      if (receipt && receipt.receiptId) metaItems.push(`receipt.receiptId: ${String(receipt.receiptId)}`);
      if (receipt && receipt.version !== undefined && receipt.version !== null && String(receipt.version) !== '') {
        metaItems.push(`receipt.version: ${String(receipt.version)}`);
      }

      if (metaItems.length > 0) {
        const ul = makeEl('ul', null, { 'data-field': 'action-meta' });
        for (const line of metaItems) {
          ul.appendChild(makeEl('li', line));
        }
        container.appendChild(ul);
      }

      container.appendChild(
        makeEl('p', '이 화면은 상태 표시 전용이며 버튼을 만들지 않습니다. 실제 확인·전달·결과 재조회·취소는 제공 화면 버튼을 사용하세요. 조치 화면 취소는 서버에 전달된 조치 효과를 되돌리지 않습니다.')
      );

      return container;
    },
  };
}
