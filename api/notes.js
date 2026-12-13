import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../src/verify-login.mjs';
import { verifySignedAppRequest } from '../src/app-signature.mjs';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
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
  if (request.method !== 'GET' && request.method !== 'POST') {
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

  const rawBodyText = request.method === 'GET'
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

  const supabaseUrl = new URL(rawUrl).origin;
  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  if (request.method === 'GET') {
    const { data, error } = await supabase
      .from('notes')
      .select('id, title, content')
      .eq('owner_id', principal.userId)
      .order('created_at', { ascending: true });

    if (error) {
      return response.status(502).json({ error: 'DATABASE_QUERY_FAILED' });
    }

    const notes = (data ?? []).map((row) => ({
      id: String(row.id),
      resourceId: `note:${row.id}`,
      title: row.title,
      body: row.content,
      content: row.content,
    }));

    return response.status(200).json({
      sampleMarker: config.sampleMarker,
      notes,
    });
  }

  const payload = typeof request.body === 'string' ? JSON.parse(request.body || '{}') : (request.body ?? {});
  const title = typeof payload.title === 'string' ? payload.title.trim() : '';
  const bodyText = typeof payload.body === 'string'
    ? payload.body.trim()
    : (typeof payload.content === 'string' ? payload.content.trim() : '');

  if (!title || !bodyText) {
    return response.status(400).json({ error: 'INVALID_NOTE_PAYLOAD' });
  }

  const noteId = typeof payload.id === 'string' && UUID_RE.test(payload.id.trim())
    ? payload.id.trim()
    : randomUUID();

  const { data, error } = await supabase
    .from('notes')
    .insert({
      id: noteId,
      owner_id: principal.userId,
      title,
      content: bodyText,
    })
    .select('id, title, content')
    .single();

  if (error) {
    return response.status(502).json({ error: 'DATABASE_INSERT_FAILED' });
  }

  return response.status(201).json({
    id: String(data.id),
    resourceId: `note:${data.id}`,
    title: data.title,
    body: data.content,
  });
}
