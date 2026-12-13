import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createLoginVerifier } from '../src/verify-login.mjs';
import { issueDeviceApproval } from '../src/app-signature.mjs';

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

  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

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

  const payload = typeof request.body === 'string' ? JSON.parse(request.body || '{}') : (request.body ?? {});
  const deviceId = typeof payload.deviceId === 'string' ? payload.deviceId.trim() : '';

  const approval = issueDeviceApproval({
    secretKey: supabaseSecretKey,
    userId: principal.userId,
    deviceId,
  });

  if (!approval) {
    return response.status(400).json({
      approved: false,
      error: 'UNREGISTERED_OR_INVALID_DEVICE',
    });
  }

  return response.status(200).json(approval);
}
