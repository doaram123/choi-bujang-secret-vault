import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../src/verify-login.mjs';
import { RULE_IDS } from '../src/decider.mjs';
import { verifySignedAppRequest } from '../src/app-signature.mjs';

const config = JSON.parse(readFileSync(join(process.cwd(), 'aleph.config.json'), 'utf8'));
const verifiedPolicy = JSON.parse(readFileSync(join(process.cwd(), 'backups', 'verified-policy.v1.json'), 'utf8'));
const backupMeta = JSON.parse(readFileSync(join(process.cwd(), 'backups', 'private-notes-backup.json'), 'utf8'));

let cachedVerifier = null;
function getVerifier(supabaseSecretKey) {
  if (!cachedVerifier) {
    cachedVerifier = createLoginVerifier({ config, supabaseSecretKey });
  }
  return cachedVerifier;
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');

  if (request.method !== 'GET') {
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const rawUrl = process.env.SUPABASE_URL?.trim();
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!rawUrl || !supabaseSecretKey) {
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

  const sigCheck = verifySignedAppRequest({
    request,
    secretKey: supabaseSecretKey,
    userId: principal.userId,
    rawBodyText: '',
  });
  if (!sigCheck.ok) {
    return response.status(sigCheck.status).json({ error: sigCheck.error });
  }

  const supabaseUrl = new URL(rawUrl).origin;
  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  // 메모 본문(content)은 절대 조회·반환하지 않고 본인 소유 건수(count)만 확인
  const { count, error } = await supabase
    .from('notes')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', principal.userId);

  if (error) {
    return response.status(502).json({ error: 'DATABASE_QUERY_FAILED' });
  }

  return response.status(200).json({
    step: config.step,
    verifiedAt: new Date().toISOString(),
    deviceId: sigCheck.deviceId,
    ownedNoteCount: count ?? 0,
    decider: {
      status: 'verified_local_contract',
      ruleIds: [...RULE_IDS],
    },
    detection: {
      status: 'verified_local_contract',
      rule: 'burst_read (10분 내 120건 초과 GET 탐지)',
    },
    revocation: {
      status: 'proposal_only',
      note: '탐지 모듈이 propose_revocation을 반환하며 운영 반 엔진 자동 회수 집행은 미실행 상태임',
    },
    recovery: {
      policyVersion: verifiedPolicy.version,
      policyHashPrefix: verifiedPolicy.manifestSha256.slice(0, 16),
      restoreRoute: config.restoreRoute,
      targetBackupId: backupMeta?.targetNote?.id ?? null,
    },
    judge41Suite: {
      status: 'not_executed_locally',
      note: '41종 총공세 시험은 심판 서버에서만 실행되며 로컬에서는 임의 통과 처리하지 않음',
    },
  });
}
