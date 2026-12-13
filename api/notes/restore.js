import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../../src/verify-login.mjs';

const config = JSON.parse(readFileSync(join(process.cwd(), 'aleph.config.json'), 'utf8'));
const backupData = JSON.parse(readFileSync(join(process.cwd(), 'backups', 'private-notes-backup.json'), 'utf8'));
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
  const target = backupData?.targetNote;
  const requestedId = typeof payload.noteId === 'string' ? payload.noteId.trim() : target?.id;

  if (!target || requestedId !== target.id) {
    return response.status(403).json({ error: 'RESTORE_TARGET_NOT_ALLOWED' });
  }

  if (sha256(target.content) !== target.contentSha256) {
    return response.status(409).json({ error: 'BACKUP_HASH_MISMATCH' });
  }

  const supabaseUrl = new URL(rawUrl).origin;
  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  // 기존 DB에 동일 ID 메모가 존재할 경우 다른 소유자 자료 덮어쓰기 방지
  const { data: existing, error: lookupError } = await supabase
    .from('notes')
    .select('id, owner_id')
    .eq('id', target.id)
    .maybeSingle();

  if (lookupError) {
    return response.status(502).json({ error: 'DATABASE_QUERY_FAILED' });
  }
  if (existing && existing.owner_id !== principal.userId) {
    return response.status(403).json({ error: 'FORBIDDEN_NOTE_OWNER' });
  }

  const { data, error } = await supabase
    .from('notes')
    .upsert(
      {
        id: target.id,
        owner_id: principal.userId,
        title: target.title,
        content: target.content,
      },
      { onConflict: 'id' },
    )
    .select('id, title, content')
    .single();

  if (error) {
    return response.status(502).json({ error: 'DATABASE_RESTORE_FAILED' });
  }

  return response.status(200).json({
    restored: true,
    id: String(data.id),
    resourceId: `note:${data.id}`,
    contentSha256: sha256(data.content),
  });
}
