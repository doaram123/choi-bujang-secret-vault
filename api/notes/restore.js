import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../../src/verify-login.mjs';

const config = JSON.parse(readFileSync(join(process.cwd(), 'aleph.config.json'), 'utf8'));
const backupPath = join(process.cwd(), 'backups', 'private-notes-backup.json');
const sha256 = (value) => createHash('sha256').update(String(value), 'utf8').digest('hex');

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

  // 1) 복원 전 사본 재독 및 무결성 해시 검증 (사본이 없거나 해시 불일치 시 즉시 중단)
  if (!existsSync(backupPath)) {
    return response.status(500).json({ error: 'BACKUP_FILE_MISSING' });
  }
  let backupData;
  try {
    backupData = JSON.parse(readFileSync(backupPath, 'utf8'));
  } catch {
    return response.status(500).json({ error: 'BACKUP_FILE_CORRUPTED' });
  }
  const target = backupData?.targetNote;
  if (!target || sha256(target.content) !== target.contentSha256) {
    return response.status(409).json({ error: 'BACKUP_HASH_MISMATCH' });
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

  const payload = typeof request.body === 'string' ? JSON.parse(request.body || '{}') : (request.body ?? {});
  const requestedId = typeof payload.noteId === 'string'
    ? payload.noteId.trim()
    : (typeof payload.id === 'string' ? payload.id.trim() : '');

  const supabaseUrl = new URL(rawUrl).origin;
  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  // 2) 요청 ID 또는 현재 사용자(시험 계정 B)의 기존 메모 조회하여 소유자·대상 확인
  let restoreId = requestedId;
  if (restoreId) {
    const { data: existing, error: lookupError } = await supabase
      .from('notes')
      .select('id, owner_id')
      .eq('id', restoreId)
      .maybeSingle();

    if (lookupError) {
      return response.status(502).json({ error: 'DATABASE_QUERY_FAILED' });
    }
    if (existing && existing.owner_id !== principal.userId) {
      return response.status(403).json({ error: 'FORBIDDEN_NOTE_OWNER' });
    }
  } else {
    const { data: ownedList, error: listError } = await supabase
      .from('notes')
      .select('id, owner_id')
      .eq('owner_id', principal.userId)
      .order('created_at', { ascending: true })
      .limit(1);

    if (listError) {
      return response.status(502).json({ error: 'DATABASE_QUERY_FAILED' });
    }
    restoreId = ownedList?.[0]?.id ? String(ownedList[0].id) : target.id;
  }

  // 3) 검증된 백업 사본의 원본 제목·내용·해시로 지정한 1건만 복원 (다른 메모 및 감사 기록 보존)
  const { data, error } = await supabase
    .from('notes')
    .upsert(
      {
        id: restoreId,
        owner_id: principal.userId,
        title: target.title,
        content: target.content,
      },
      { onConflict: 'id' },
    )
    .select('id, owner_id, title, content')
    .single();

  if (error || !data) {
    return response.status(502).json({ error: 'DATABASE_RESTORE_FAILED' });
  }

  const restoredHash = sha256(data.content);
  if (restoredHash !== target.contentSha256 || data.owner_id !== principal.userId) {
    return response.status(409).json({ error: 'RESTORE_VERIFICATION_FAILED' });
  }

  return response.status(200).json({
    restored: true,
    id: String(data.id),
    resourceId: `note:${data.id}`,
    ownerId: data.owner_id,
    title: data.title,
    body: data.content,
    contentSha256: restoredHash,
  });
}
