import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../../src/verify-login.mjs';
import { verifySignedAppRequest } from '../../src/app-signature.mjs';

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
  if (!['GET', 'PUT', 'DELETE'].includes(request.method)) {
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

  const rawBodyText = (request.method === 'GET' || request.method === 'DELETE')
    ? ''
    : (typeof request.body === 'string' ? request.body : JSON.stringify(request.body ?? {}));

  const sigCheck = verifySignedAppRequest({
    request,
    secretKey: supabaseSecretKey,
    userId: principal.userId,
    rawBodyText,
  });
  if (!sigCheck.ok) {
    return response.status(sigCheck.status).json({ error: sigCheck.error });
  }

  const noteId = typeof request.query?.id === 'string' ? request.query.id.trim() : '';
  if (!noteId) {
    return response.status(400).json({ error: 'MISSING_NOTE_ID' });
  }

  const supabaseUrl = new URL(rawUrl).origin;
  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  const { data: existing, error: fetchError } = await supabase
    .from('notes')
    .select('id, owner_id, title, content')
    .eq('id', noteId)
    .maybeSingle();

  if (fetchError) {
    return response.status(502).json({ error: 'DATABASE_QUERY_FAILED' });
  }
  if (!existing) {
    return response.status(404).json({ error: 'NOTE_NOT_FOUND' });
  }
  if (existing.owner_id !== principal.userId) {
    return response.status(403).json({ error: 'FORBIDDEN_NOTE_OWNER' });
  }

  if (request.method === 'GET') {
    return response.status(200).json({
      id: String(existing.id),
      resourceId: `note:${existing.id}`,
      title: existing.title,
      body: existing.content,
    });
  }

  if (request.method === 'PUT') {
    const payload = typeof request.body === 'string' ? JSON.parse(request.body || '{}') : (request.body ?? {});
    if (payload.owner_id !== undefined && payload.owner_id !== principal.userId) {
      return response.status(403).json({ error: 'FORBIDDEN_OWNER_CHANGE' });
    }
    const title = typeof payload.title === 'string' ? payload.title.trim() : '';
    const bodyText = typeof payload.body === 'string'
      ? payload.body.trim()
      : (typeof payload.content === 'string' ? payload.content.trim() : '');

    if (!title || !bodyText) {
      return response.status(400).json({ error: 'INVALID_NOTE_PAYLOAD' });
    }

    const { data, error } = await supabase
      .from('notes')
      .update({ title, content: bodyText, owner_id: principal.userId })
      .eq('id', noteId)
      .eq('owner_id', principal.userId)
      .select('id, title, content')
      .maybeSingle();

    if (error) {
      return response.status(502).json({ error: 'DATABASE_UPDATE_FAILED' });
    }
    if (!data) {
      return response.status(404).json({ error: 'NOTE_NOT_FOUND' });
    }
    return response.status(200).json({
      id: String(data.id),
      resourceId: `note:${data.id}`,
      title: data.title,
      body: data.content,
    });
  }

  const { data, error } = await supabase
    .from('notes')
    .delete()
    .eq('id', noteId)
    .eq('owner_id', principal.userId)
    .select('id')
    .maybeSingle();

  if (error) {
    return response.status(502).json({ error: 'DATABASE_DELETE_FAILED' });
  }
  if (!data) {
    return response.status(404).json({ error: 'NOTE_NOT_FOUND' });
  }
  return response.status(200).json({ deleted: true, id: String(data.id) });
}
