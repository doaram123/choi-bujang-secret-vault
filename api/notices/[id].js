import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createLoginVerifier } from '../../src/verify-login.mjs';

const config = JSON.parse(readFileSync(join(process.cwd(), 'aleph.config.json'), 'utf8'));
const CLASS_NOTICES = Object.freeze([
  {
    id: 'notice-01',
    resourceId: 'notice:notice-01',
    zone: 'notices',
    title: '보안 실습 안내 공지',
    body: '모든 자료 요청은 구역별 권한과 소유자 검증을 거칩니다.',
  },
]);

let cachedVerifier = null;
function getVerifier(supabaseSecretKey) {
  if (!cachedVerifier) {
    cachedVerifier = createLoginVerifier({ config, supabaseSecretKey });
  }
  return cachedVerifier;
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');

  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!supabaseSecretKey) {
    return response.status(500).json({ error: 'SERVER_CONFIG_MISSING' });
  }

  let verifyLogin;
  try {
    verifyLogin = getVerifier(supabaseSecretKey);
  } catch {
    return response.status(500).json({ error: 'VERIFIER_CONFIG_ERROR' });
  }

  const authHeader = request.headers?.authorization ?? request.headers?.Authorization;
  const principal = await verifyLogin(authHeader);
  if (!principal) {
    return response.status(401).json({ error: 'UNAUTHORIZED' });
  }

  if (request.method !== 'GET') {
    return response.status(403).json({
      error: 'FORBIDDEN_NOTICE_WRITE',
      reason: '반 공지 구역은 일반 API 수정·삭제가 거부됩니다.',
    });
  }

  const noticeId = typeof request.query?.id === 'string' ? request.query.id.trim() : '';
  const found = CLASS_NOTICES.find((n) => n.id === noticeId);
  if (!found) {
    return response.status(404).json({ error: 'NOTICE_NOT_FOUND' });
  }

  return response.status(200).json(found);
}
