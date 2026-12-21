import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { resetDemo } from '@/lib/demo';

export const dynamic = 'force-dynamic';

export async function POST() {
  const sb = createServerSupabase();
  const { data } = sb ? await sb.auth.getUser() : { data: { user: null } };
  if (!data.user) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 });
  await resetDemo(data.user.id);
  return NextResponse.json({ ok: true });
}
