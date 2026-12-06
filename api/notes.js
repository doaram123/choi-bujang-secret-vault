import { createClient } from '@supabase/supabase-js';

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET') {
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!supabaseUrl || !supabaseSecretKey) {
    return response.status(500).json({ error: 'SERVER_CONFIG_MISSING' });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseSecretKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });

    const { data, error } = await supabase
      .from('notes')
      .select('id, title, content')
      .order('id', { ascending: true });

    if (error) {
      return response.status(502).json({
        error: 'DATABASE_QUERY_FAILED',
        code: error.code,
        message: error.message,
      });
    }

    return response.status(200).json({
      sampleMarker: 'SAMPLE_NOTE_1',
      notes: data ?? [],
    });
  } catch (err) {
    return response.status(500).json({
      error: 'INTERNAL_SERVER_ERROR',
      message: err?.message || 'unknown',
    });
  }
}