import { createHmac, timingSafeEqual } from 'node:crypto';

const DEVICE_ID_RE = /^[0-9a-f]{16}$/iu;
const MAX_SKEW_MS = 5 * 60 * 1000;

function deriveDeviceSigningKey(secretKey, userId, deviceId) {
  return createHmac('sha256', secretKey)
    .update(`device-approval:${userId}:${deviceId}`, 'utf8')
    .digest('hex');
}

export function issueDeviceApproval({ secretKey, userId, deviceId }) {
  const normalizedDevice = String(deviceId ?? '').trim().toLowerCase();
  if (!DEVICE_ID_RE.test(normalizedDevice)) {
    return null;
  }
  const signingKey = deriveDeviceSigningKey(secretKey, userId, normalizedDevice);
  return {
    approved: true,
    deviceId: normalizedDevice,
    signingKey,
    policyNote: '서버 및 판정기 기기 등록 확인 완료 (설치 표시만으로 승인되지 않음)',
  };
}

export function verifySignedAppRequest({ request, secretKey, userId, rawBodyText = '' }) {
  const sigHeader = request.headers?.['x-app-signature'] ?? request.headers?.['X-App-Signature'];
  const tsHeader = request.headers?.['x-app-timestamp'] ?? request.headers?.['X-App-Timestamp'];
  const devHeader = request.headers?.['x-device-id'] ?? request.headers?.['X-Device-Id'];

  if (!sigHeader || !tsHeader || !devHeader) {
    return { ok: false, status: 403, error: 'APP_SIGNATURE_REQUIRED' };
  }

  const normalizedDevice = String(devHeader).trim().toLowerCase();
  if (!DEVICE_ID_RE.test(normalizedDevice)) {
    return { ok: false, status: 403, error: 'INVALID_DEVICE_ID' };
  }

  const tsNum = Number(tsHeader);
  if (!Number.isFinite(tsNum) || Math.abs(Date.now() - tsNum) > MAX_SKEW_MS) {
    return { ok: false, status: 403, error: 'EXPIRED_APP_TIMESTAMP' };
  }

  const method = String(request.method ?? 'GET').toUpperCase();
  const rawUrl = String(request.url ?? '/');
  const pathname = rawUrl.split('?')[0];
  const canonicalPayload = `${method}:${pathname}:${tsHeader}:${rawBodyText}`;

  const signingKey = deriveDeviceSigningKey(secretKey, userId, normalizedDevice);
  const expectedSig = createHmac('sha256', signingKey)
    .update(canonicalPayload, 'utf8')
    .digest('hex');

  const actualBuf = Buffer.from(String(sigHeader).trim().toLowerCase(), 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return { ok: false, status: 403, error: 'INVALID_APP_SIGNATURE' };
  }

  return { ok: true, deviceId: normalizedDevice };
}
