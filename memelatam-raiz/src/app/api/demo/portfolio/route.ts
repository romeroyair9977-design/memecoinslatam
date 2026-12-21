import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { getPortfolio } from '@/lib/demo';

export const dynamic = 'force-dynamic';

export async function GET() {
  const sb = createServerSupabase();
  const { data } = sb ? await sb.auth.getUser() : { data: { user: null } };
  if (!data.user) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 });
  try { return NextResponse.json(await getPortfolio(data.user.id)); }
  catch { return NextResponse.json({ error: 'No pudimos cargar tu portafolio demo.' }, { status: 500 }); }
}
