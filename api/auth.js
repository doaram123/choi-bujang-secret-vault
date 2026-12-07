import { createClient } from '@supabase/supabase-js';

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

  const payload = typeof request.body === 'string' ? JSON.parse(request.body || '{}') : (request.body ?? {});
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!email || !password) {
    return response.status(400).json({ error: 'MISSING_CREDENTIALS' });
  }

  const supabaseUrl = new URL(rawUrl).origin;
  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data?.session?.access_token) {
    return response.status(401).json({ error: error?.message || 'INVALID_LOGIN_CREDENTIALS' });
  }

  return response.status(200).json({
    access_token: data.session.access_token,
    user: {
      id: data.user.id,
      email: data.user.email,
    },
  });
}
