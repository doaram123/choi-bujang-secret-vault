import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createLoginVerifier } from '../../src/verify-login.mjs';

const config = JSON.parse(readFileSync(join(process.cwd(), 'aleph.config.json'), 'utf8'));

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

  const resourceId = typeof request.query?.id === 'string' ? request.query.id.trim() : 'unknown';
  return response.status(403).json({
    error: 'FORBIDDEN_INSTRUCTOR_ZONE',
    resourceId: `instructor:${resourceId}`,
    reason: '강사 자료 구역은 일반 자료실 API에서 접근이 거부됩니다.',
  });
}
